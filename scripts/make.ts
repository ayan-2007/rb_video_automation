import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { buildEpisodeAudioMix } from '../audio/mix';
import { generateEpisodeVoices } from '../audio/voice';
import { exportCharacters } from '../blender/export';
import { generateWordTimestamps } from '../captions/timing';
import { PIPELINE_CONFIG } from '../config/config';
import type { LipsyncFrameData } from '../scenes/components/BlockyCharacter';
import { generateStoryboard, recordEpisodeInBible } from '../story/generate_story';
import { runQaGate } from './qa';
import { saveScorecard, scoreEpisodeVideo } from './score_video';

async function main() {
  const args = process.argv.slice(2);
  let optionalRule = '';
  let qaPreview = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--qa-preview') {
      qaPreview = true;
    } else if (!args[i].startsWith('--')) {
      optionalRule = optionalRule ? `${optionalRule} ${args[i]}` : args[i];
    }
  }

  const root = process.cwd();
  const fallbacks: string[] = [];

  // Stage 0 check: run Blender .glb export when host Blender works; fallback to beveled RoundedBoxGeometry
  const charRes = exportCharacters();
  if (!charRes.usedBlender && charRes.fallbackReason) {
    fallbacks.push(charRes.fallbackReason);
  }

  // Stage 1: Single-Rule TPP Storyboard + Critique
  console.log('[stage 1] Generating & critiquing single-rule TPP storyboard...');
  const storyboard = generateStoryboard(optionalRule);
  const episodeCacheDir = path.join(root, 'cache', storyboard.episodeId);
  fs.mkdirSync(episodeCacheDir, { recursive: true });

  // Stage 2: Consistent High-Pitched Fast TPP Narrator Voice
  console.log('[stage 2] Generating consistent fast high-pitched TPP narration...');
  const voiceReport = generateEpisodeVoices(storyboard);
  fallbacks.push(voiceReport.fallbackUsed);

  const storyboardPath = path.join(episodeCacheDir, 'storyboard.json');
  fs.writeFileSync(storyboardPath, JSON.stringify(storyboard, null, 2), 'utf-8');

  // Stage 3: Word-Level Timestamps (Whisper + Clean Script Alignment)
  console.log('[stage 3] Extracting Whisper-anchored word-level timestamps...');
  const timing = await generateWordTimestamps(storyboard, episodeCacheDir);
  if (!timing.usedWhisper && timing.fallbackReason) {
    fallbacks.push(timing.fallbackReason);
  }

  // Stage 3B: Per-Frame Phoneme & Audio-RMS Lip-Sync + 4x3 Anti-Aliased Face Atlases
  console.log('[stage 3b] Generating per-frame phoneme lip-sync & 2048x1536 face atlases...');
  const lipsyncPath = path.join(episodeCacheDir, 'lipsync.json');
  const atlasDir = path.join(root, 'public', 'textures', 'atlases');
  execFileSync(
    'python',
    [
      path.join(root, 'audio', 'lipsync.py'),
      storyboardPath,
      timing.outputPath,
      path.join(root, PIPELINE_CONFIG.paths.castFile),
      lipsyncPath,
      atlasDir,
    ],
    { stdio: 'inherit' }
  );
  const lipsyncJson = JSON.parse(fs.readFileSync(lipsyncPath, 'utf-8')) as {
    frames: LipsyncFrameData[];
  };

  // Stage 4: Procedural Story-Arc Music + SFX + Ducked Master Mix
  console.log('[stage 4] Synthesizing procedural music, SFX & ducked master mix...');
  const audioMix = buildEpisodeAudioMix(storyboard, episodeCacheDir);
  console.log(
    `[stage 4] Master mix ready: ${audioMix.measuredLufs.toFixed(2)} LUFS, ${audioMix.measuredTruePeak.toFixed(2)} dBTP`
  );

  // Stage 5-6: Remotion 1080x1920 30fps Render
  console.log('[stage 5-6] Bundling & rendering vertical 1080x1920 MP4...');
  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  const totalFrames = Math.ceil((storyboard.totalDurationSec ?? 58) * PIPELINE_CONFIG.video.fps);
  const inputProps = {
    storyboard,
    words: timing.words,
    lipsyncFrames: lipsyncJson.frames,
    audioFileName: audioMix.publicAudioFileName,
  } as Record<string, unknown>;

  const outFileName = qaPreview
    ? `${storyboard.episodeId}_preview.mp4`
    : `${storyboard.episodeId}.mp4`;
  const outputPath = path.join(root, 'output', outFileName);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  let chosenGl: 'angle' | 'swangle' = PIPELINE_CONFIG.video.glRenderer;
  const doRender = async (gl: 'angle' | 'swangle') => {
    const comp = await selectComposition({
      serveUrl,
      id: 'EpisodeVideo',
      inputProps,
      chromiumOptions: { gl },
    });
    await renderMedia({
      composition: {
        ...comp,
        durationInFrames: totalFrames,
      },
      serveUrl,
      codec: PIPELINE_CONFIG.video.codec,
      audioCodec: PIPELINE_CONFIG.video.audioCodec,
      crf: PIPELINE_CONFIG.video.crf,
      pixelFormat: PIPELINE_CONFIG.video.pixelFormat,
      scale: qaPreview ? PIPELINE_CONFIG.video.qaPreviewScale : 1,
      outputLocation: outputPath,
      inputProps,
      chromiumOptions: { gl },
      onProgress: ({ progress }) => {
        if (Math.round(progress * 100) % 10 === 0) {
          process.stdout.write(`\r[render] ${Math.round(progress * 100)}%`);
        }
      },
    });
    console.log('');
  };

  try {
    await doRender(chosenGl);
  } catch (err) {
    console.warn(`[render] --gl=${chosenGl} failed, falling back to swangle...`);
    chosenGl = 'swangle';
    fallbacks.push(`WebGL --gl=angle failed -> rendered with --gl=swangle (${String(err)}).`);
    await doRender('swangle');
  }

  // Stage 7: Full QA Gate + 100-Point Curated Video Quality Scorecard
  console.log('[stage 7] Running full QA Gate & 100-Point Quality Scorer...');
  const qa = runQaGate(outputPath, storyboard, timing.words, episodeCacheDir);
  for (const c of qa.checks) {
    console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`);
  }

  const narratorCfg = PIPELINE_CONFIG.characters.narrator.voice;
  const lipsyncStatesUsed = new Set(lipsyncJson.frames.map((f) => f.mouth)).size;
  const scorecard = scoreEpisodeVideo({
    storyboard,
    words: timing.words,
    qa,
    usedBlenderGlb: charRes.usedBlender,
    usedWhisper: timing.usedWhisper,
    narratorSpeed: narratorCfg.speed,
    narratorPitchSt: narratorCfg.pitchSemitones,
    lipsyncStatesUsed,
  });
  const scorePath = saveScorecard(scorecard, episodeCacheDir);

  console.log(`\n=== VIDEO QUALITY SCORECARD: ${scorecard.totalScore}/100 (Grade ${scorecard.grade}) ===`);
  for (const cat of scorecard.categories) {
    console.log(`  - ${cat.name}: ${cat.score}/${cat.maxPoints} — ${cat.rationale}`);
  }

  recordEpisodeInBible(storyboard);

  // Copy QA grid and quality scorecard beside the final MP4 in /output for effortless review!
  const outGridPath = path.join(root, 'output', `${storyboard.episodeId}_grid.png`);
  const outScorePath = path.join(root, 'output', `${storyboard.episodeId}_score.json`);
  if (fs.existsSync(qa.qaStripPath)) fs.copyFileSync(qa.qaStripPath, outGridPath);
  if (fs.existsSync(scorePath)) fs.copyFileSync(scorePath, outScorePath);

  const summaryPath = path.join(episodeCacheDir, 'run_report.json');
  fs.writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        videoPath: outputPath,
        storyboardPath,
        qaGridPath: qa.qaStripPath,
        scorePath,
        qualityScore: scorecard,
        qaPassed: qa.passed,
        qaChecks: qa.checks,
        fallbacks,
        glRenderer: chosenGl,
      },
      null,
      2
    ),
    'utf-8'
  );

  if (!qa.passed) {
    console.error('[stage 7] QA GATE FAILED! Inspect report:', summaryPath);
    process.exit(1);
  }

  console.log(`[DONE] Episode ready: ${outputPath}`);
  console.log(`[DONE] QA frame grid: ${qa.qaStripPath}`);
  console.log(`[DONE] Quality scorecard: ${scorePath}`);
}

main().catch((err) => {
  console.error('[make] FATAL:', err);
  process.exit(1);
});
