import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { measureLoudness } from '../audio/mix';
import { PIPELINE_CONFIG } from '../config/config';
import type { ResolvedEpisode } from '../scenes/scripted/types';
import { buildEpisodeAudioAndTimeline } from './build_episode_audio';

const EPISODES = [
  { num: 1, id: 'ep1_cell_that_grew', script: 'story/episodes/ep1_cell_that_grew.json', outName: 'ep1_the_cell_that_grew.mp4' },
  { num: 2, id: 'ep2_five_second_sorry', script: 'story/episodes/ep2_five_second_sorry.json', outName: 'ep2_the_five_second_sorry.mp4' },
  { num: 3, id: 'ep3_laugh_that_lifts', script: 'story/episodes/ep3_laugh_that_lifts.json', outName: 'ep3_the_laugh_that_lifts.mp4' },
  { num: 4, id: 'ep4_shadow_that_stayed', script: 'story/episodes/ep4_shadow_that_stayed.json', outName: 'ep4_the_shadow_that_stayed.mp4' },
  { num: 5, id: 'ep5_color_of_remembering', script: 'story/episodes/ep5_color_of_remembering.json', outName: 'ep5_the_color_of_remembering.mp4' },
  { num: 6, id: 'ep6_dont_turn_around', script: 'story/episodes/ep6_dont_turn_around.json', outName: 'ep6_dont_turn_around.mp4' },
  { num: 7, id: 'ep7_ten_second_gap', script: 'story/episodes/ep7_ten_second_gap.json', outName: 'ep7_the_ten_second_gap.mp4' },
  { num: 8, id: 'ep8_stage_100', script: 'story/episodes/ep8_stage_100.json', outName: 'ep8_stage_100.mp4' },
  { num: 9, id: 'ep9_last_light', script: 'story/episodes/ep9_last_light.json', outName: 'ep9_the_last_light.mp4' },
  { num: 10, id: 'ep10_reflection', script: 'story/episodes/ep10_reflection.json', outName: 'ep10_the_reflection_that_smiled.mp4' },
  { num: 11, id: 'ep11_midnight_train', script: 'story/episodes/ep11_midnight_train.json', outName: 'ep11_the_midnight_train.mp4' },
];

function probeVideo(videoPath: string) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
    { encoding: 'utf-8' }
  );
  const parsed = JSON.parse(raw) as {
    format: { duration?: string };
    streams: Array<{ codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string }>;
  };
  const v = parsed.streams.find((s) => s.codec_type === 'video');
  const a = parsed.streams.find((s) => s.codec_type === 'audio');
  let fps = 30;
  if (v?.r_frame_rate) {
    const [n, d] = v.r_frame_rate.split('/').map(Number);
    if (n && d) fps = n / d;
  }
  return {
    durationSec: Number.parseFloat(parsed.format.duration ?? '0'),
    width: v?.width ?? 0,
    height: v?.height ?? 0,
    videoCodec: v?.codec_name ?? '',
    audioCodec: a?.codec_name ?? '',
    fps,
  };
}

function runSilenceDetect(videoPath: string): number {
  let stderr = '';
  try {
    execFileSync(
      'ffmpeg',
      ['-i', videoPath, '-af', 'silencedetect=noise=-42dB:d=0.4', '-f', 'null', '-'],
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
  } catch (err: unknown) {
    stderr = (err as { stderr?: string }).stderr ?? '';
  }
  const matches = [...stderr.matchAll(/silence_duration:\s*([0-9.]+)/g)];
  let maxGap = 0;
  for (const m of matches) {
    maxGap = Math.max(maxGap, Number.parseFloat(m[1]));
  }
  return maxGap;
}

function makeContactSheet(framePaths: string[], outPng: string) {
  execFileSync(
    'python',
    [
      '-c',
      `
import sys, os, math
from PIL import Image, ImageDraw
paths = sys.argv[2:]
cols = 6
rows = math.ceil(len(paths) / cols)
tw, th = 270, 480
grid = Image.new("RGB", (cols * tw, rows * th), "#0A0D18")
draw = ImageDraw.Draw(grid)
for idx, p in enumerate(paths):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    x, y = (idx % cols) * tw, (idx // cols) * th
    grid.paste(im, (x, y))
    draw.rectangle((x, y, x + 150, y + 28), fill="#000000")
    draw.text((x + 6, y + 6), os.path.basename(p).replace("frame_", ""), fill="#FFD93D")
grid.save(sys.argv[1])
`,
      outPng,
      ...framePaths,
    ],
    { stdio: 'pipe' }
  );
}

function runScriptedQa(videoPath: string, ep: ResolvedEpisode, epCacheDir: string) {
  const meta = probeVideo(videoPath);
  const loud = measureLoudness(videoPath);
  const maxSilence = runSilenceDetect(videoPath);
  const firstLineStart = ep.lineList[0]?.startSec ?? 99;

  // Caption sync drift check
  let maxSyncDriftFrames = 0;
  for (const ln of ep.lineList) {
    const lWords = ep.words.filter((w) => w.lineId === ln.id);
    if (lWords.length > 0) {
      const early = Math.max(0, ln.startSec - lWords[0].startSec);
      const late = Math.max(0, lWords[lWords.length - 1].endSec - ln.endSec);
      maxSyncDriftFrames = Math.max(maxSyncDriftFrames, Math.max(early, late) * 30);
    }
  }

  const checks = [
    {
      name: 'Format (1080x1920 30fps H.264/AAC)',
      pass:
        meta.width === 1080 &&
        meta.height === 1920 &&
        Math.round(meta.fps) === 30 &&
        meta.videoCodec === 'h264' &&
        meta.audioCodec === 'aac',
      detail: `${meta.width}x${meta.height} @ ${meta.fps.toFixed(1)}fps, v=${meta.videoCodec}, a=${meta.audioCodec}`,
    },
    {
      name: 'Duration (45-75s)',
      pass: meta.durationSec >= 45 && meta.durationSec <= 75,
      detail: `${meta.durationSec.toFixed(2)}s`,
    },
    {
      name: 'Loudness (-16 or classic -11 LUFS +/-1 & no clipping)',
      pass: [-16, -14, -11].some((x) => Math.abs(loud.lufs - x) <= 1.0) && loud.truePeak <= -0.5,
      detail: `I=${loud.lufs.toFixed(2)} LUFS, TP=${loud.truePeak.toFixed(2)} dBTP`,
    },
    {
      name: 'No Silence Gap > 0.4s',
      pass: maxSilence <= 0.4,
      detail: `max gap=${maxSilence.toFixed(2)}s`,
    },
    {
      name: 'Hook Spoken Within 2s',
      pass: firstLineStart <= 2.0,
      detail: `first line at ${firstLineStart.toFixed(2)}s`,
    },
    {
      name: 'Rule Structure (single-rule or 3 cards + final)',
      pass: ep.cards.length === 0 ? ep.rules.length >= 1 : ep.cards.filter((c) => c.kind === 'rule').length === 3 && ep.cards.some((c) => c.kind === 'final'),
      detail: `${ep.cards.length} cards (3 rules + final rule)`,
    },
    {
      name: 'Audio/Caption Sync <= 2 frames',
      pass: maxSyncDriftFrames <= 2.0,
      detail: `max drift=${maxSyncDriftFrames.toFixed(2)}f`,
    },
  ];

  // Extract QA frames every 2.2s + every rule card
  const framesDir = path.join(epCacheDir, 'qa_frames');
  fs.mkdirSync(framesDir, { recursive: true });
  const times = new Set<number>();
  for (let t = 0.6; t < meta.durationSec - 0.2; t += 2.2) {
    times.add(Number(t.toFixed(2)));
  }
  for (const c of ep.cards) {
    times.add(Number(Math.min(meta.durationSec - 0.2, c.startSec + 0.5).toFixed(2)));
  }
  const sorted = [...times].sort((a, b) => a - b);
  const extracted: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const outPng = path.join(framesDir, `frame_${String(i).padStart(2, '0')}_${sorted[i].toFixed(1)}s.png`);
    execFileSync('ffmpeg', ['-y', '-ss', String(sorted[i]), '-i', videoPath, '-frames:v', '1', '-q:v', '2', outPng], {
      stdio: 'pipe',
    });
    extracted.push(outPng);
  }
  const gridPath = path.join(process.cwd(), 'output', `${ep.id}_qa_grid.png`);
  makeContactSheet(extracted, gridPath);

  const passed = checks.every((c) => c.pass);
  console.log(`\n=== QA GATE [${ep.id}] ${passed ? 'PASSED' : 'FAILED'} ===`);
  for (const c of checks) {
    console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`);
  }
  console.log(`  QA Grid: ${gridPath}`);
  return { passed, checks, gridPath, durationSec: meta.durationSec };
}

function updateTownBible(ep: ResolvedEpisode) {
  const townPath = path.join(process.cwd(), PIPELINE_CONFIG.paths.townBible);
  const town = JSON.parse(fs.readFileSync(townPath, 'utf-8')) as {
    pastRules: string[];
    episodes: Array<{
      episodeId: string;
      title: string;
      startingRule: string;
      rules: string[];
      createdAt: string;
    }>;
  };

  const allEpRules = [...ep.rules.map((r) => r.text), ep.finalRule.text];
  for (const r of allEpRules) {
    if (!town.pastRules.includes(r)) {
      town.pastRules.push(r);
    }
  }
  const existingIdx = town.episodes.findIndex((e) => e.episodeId === ep.id);
  const record = {
    episodeId: ep.id,
    title: `In This Town — ${ep.title}`,
    startingRule: ep.rules[0]?.text ?? '',
    rules: allEpRules,
    createdAt: new Date().toISOString(),
  };
  if (existingIdx >= 0) town.episodes[existingIdx] = record;
  else town.episodes.push(record);

  fs.writeFileSync(townPath, JSON.stringify(town, null, 2), 'utf-8');
  console.log(`[town.json] Recorded ${allEpRules.length} rules & episode ${ep.id}`);
}

async function main() {
  const args = process.argv.slice(2);
  const stillsOnly = args.includes('--stills');
  const rebuildAudio = args.includes('--rebuild-audio');
  const epArg = args.find((a) => a.startsWith('--ep='));
  const targetNums = epArg
    ? epArg
        .slice(5)
        .split(',')
        .map((x) => Number.parseInt(x, 10))
    : [1, 2, 3, 4];

  const root = process.cwd();
  console.log('[render_scripted] Bundling Remotion project...');
  let serveUrl = await bundle({ entryPoint: path.join(root, 'scenes', 'index.ts') });

  for (const epMeta of EPISODES) {
    if (!targetNums.includes(epMeta.num)) continue;

    const epCacheDir = path.join(root, 'cache', epMeta.id);
    const timelinePath = path.join(epCacheDir, 'resolved_episode.json');
    let episode: ResolvedEpisode;
    if (rebuildAudio || !fs.existsSync(timelinePath)) {
      episode = await buildEpisodeAudioAndTimeline(path.join(root, epMeta.script));
      // New master WAV landed in /public after the first bundle — re-bundle so Remotion can serve it
      serveUrl = await bundle({ entryPoint: path.join(root, 'scenes', 'index.ts') });
    } else {
      episode = JSON.parse(fs.readFileSync(timelinePath, 'utf-8')) as ResolvedEpisode;
    }

    const inputProps = { episode } as Record<string, unknown>;
    const comp = await selectComposition({
      serveUrl,
      id: 'ScriptedEpisode',
      inputProps,
      chromiumOptions: { gl: 'angle' },
    });

    if (stillsOnly) {
      // Render 12 representative keyframes across S1..S7 + rule cards into a contact sheet for rapid visual verification!
      const stillsDir = path.join(epCacheDir, 'stills_verify');
      fs.mkdirSync(stillsDir, { recursive: true });
      const sampleFrames: number[] = [];
      for (const sc of episode.sceneList) {
        sampleFrames.push(Math.min(episode.totalFrames - 2, Math.round((sc.startSec + sc.durationSec * 0.35) * 30)));
        sampleFrames.push(Math.min(episode.totalFrames - 2, Math.round((sc.startSec + sc.durationSec * 0.78) * 30)));
      }
      const atArg = args.find((x) => x.startsWith('--at='));
      if (atArg) { sampleFrames.length = 0; for (const v of atArg.slice(5).split(',')) sampleFrames.push(Math.round(Number.parseFloat(v) * 30)); }
      if (args.includes('--nofx')) inputProps.noFX = true;
      const uniqueFrames = Array.from(new Set(sampleFrames)).sort((a, b) => a - b);
      const outPaths: string[] = [];
      for (let i = 0; i < uniqueFrames.length; i++) {
        const f = uniqueFrames[i];
        const outPng = path.join(stillsDir, `frame_${String(i).padStart(2, '0')}_${(f / 30).toFixed(1)}s.png`);
        await renderStill({
          composition: { ...comp, durationInFrames: episode.totalFrames },
          serveUrl,
          frame: f,
          output: outPng,
          inputProps,
          scale: 0.5,
          chromiumOptions: { gl: 'angle' },
        });
        outPaths.push(outPng);
        process.stdout.write(`\r[stills:${epMeta.id}] ${i + 1}/${uniqueFrames.length}`);
      }
      console.log('');
      const gridOut = path.join(epCacheDir, 'stills_grid.png');
      makeContactSheet(outPaths, gridOut);
      console.log(`[stills:${epMeta.id}] Contact sheet ready -> ${gridOut}`);
      continue;
    }

    const outputPath = path.join(root, 'output', epMeta.outName);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    console.log(
      `\n[render:${epMeta.id}] Rendering ${episode.totalFrames} frames (${episode.totalDurationSec.toFixed(2)}s) -> ${outputPath}`
    );
    await renderMedia({
      composition: { ...comp, durationInFrames: episode.totalFrames },
      serveUrl,
      codec: 'h264',
      audioCodec: 'aac',
      crf: 18,
      pixelFormat: 'yuv420p',
      outputLocation: outputPath,
      inputProps,
      chromiumOptions: { gl: 'angle' },
      onProgress: ({ progress }) => {
        const pct = Math.round(progress * 100);
        if (pct % 5 === 0) process.stdout.write(`\r[render:${epMeta.id}] ${pct}%`);
      },
    });
    console.log('');

    const qa = runScriptedQa(outputPath, episode, epCacheDir);
    updateTownBible(episode);
    if (!qa.passed) {
      throw new Error(`QA failed for ${epMeta.id}`);
    }
  }
}

main().catch((err) => {
  console.error('[render_scripted] FATAL:', err);
  process.exit(1);
});
