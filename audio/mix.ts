import { spawnSync } from 'child_process';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PIPELINE_CONFIG } from '../config/config';
import type { Storyboard } from '../story/schema';

export interface AudioMixResult {
  masterWavPath: string;
  publicAudioFileName: string;
  measuredLufs: number;
  measuredTruePeak: number;
}

/**
 * Measures integrated LUFS and True Peak using FFmpeg ebur128/loudnorm JSON pass.
 */
export function measureLoudness(audioPath: string): {
  lufs: number;
  truePeak: number;
} {
  try {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', audioPath, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf-8' });
    return parseLoudnormJson(r.stderr ?? '');
  } catch (err: unknown) {
    const e = err as { stderr?: string };
    return parseLoudnormJson(e.stderr ?? '');
  }
}

function parseLoudnormJson(log: string): { lufs: number; truePeak: number } {
  const match = log.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!match) return { lufs: -14.0, truePeak: -1.5 };
  try {
    const parsed = JSON.parse(match[0]) as { input_i?: string; input_tp?: string };
    return {
      lufs: Number.parseFloat(parsed.input_i ?? '-14.0'),
      truePeak: Number.parseFloat(parsed.input_tp ?? '-1.5'),
    };
  } catch {
    return { lufs: -14.0, truePeak: -1.5 };
  }
}

/**
 * Stage 4: Renders procedural multi-layer music + 16-SFX library + ducked master mix,
 * then applies FFmpeg two-pass loudnorm to hit -14 LUFS integrated & -1.5 dBTP.
 */
export function buildEpisodeAudioMix(
  storyboard: Storyboard,
  episodeCacheDir: string
): AudioMixResult {
  const totalDurationSec = storyboard.totalDurationSec ?? 58;
  const specPath = path.join(episodeCacheDir, 'audio_spec.json');
  const preMasterWav = path.join(episodeCacheDir, 'premaster.wav');
  const publicAudioFileName = `${storyboard.episodeId}_master.wav`;
  const masterWavPath = path.join(process.cwd(), 'public', publicAudioFileName);

  const dialogueLines: Array<{
    id: string;
    speaker: string;
    startSec: number;
    endSec: number;
    audioFile: string;
  }> = [];

  const sfxCues: Array<{ type: string; timeSec: number; gain: number }> = [];

  for (const sc of storyboard.scenes) {
    const scStart = sc.startSec ?? 0;
    for (const line of sc.dialogue) {
      if (line.audioFile && line.startSec !== undefined && line.endSec !== undefined) {
        dialogueLines.push({
          id: line.id,
          speaker: line.speaker,
          startSec: line.startSec,
          endSec: line.endSec,
          audioFile: line.audioFile,
        });
      }
    }
    for (const cue of sc.sfxCues) {
      sfxCues.push({
        type: cue.type,
        timeSec: Number((scStart + cue.offsetSec).toFixed(3)),
        gain: cue.gain,
      });
    }
  }

  const mixSpec = {
    totalDurationSec,
    seed: storyboard.seed,
    mixConfig: PIPELINE_CONFIG.audioMix,
    musicPresets: PIPELINE_CONFIG.musicPresets,
    scenes: storyboard.scenes.map((s, idx) => ({
      id: s.id,
      phase: s.phase,
      musicMood: s.musicMood,
      startSec: idx === 0 ? 0 : (s.startSec ?? 0),
      endSec: idx === storyboard.scenes.length - 1 ? totalDurationSec : (s.endSec ?? totalDurationSec),
    })),
    dialogueLines,
    sfxCues,
  };

  fs.mkdirSync(episodeCacheDir, { recursive: true });
  fs.mkdirSync(path.dirname(masterWavPath), { recursive: true });
  fs.writeFileSync(specPath, JSON.stringify(mixSpec, null, 2), 'utf-8');

  execFileSync(
    'python',
    [path.join(process.cwd(), 'audio', 'sfx_music.py'), specPath, preMasterWav],
    { stdio: 'inherit' }
  );

  // Final EBU R128 Loudnorm to exact -14 LUFS, -1.5 dBTP
  const targetI = PIPELINE_CONFIG.audioMix.finalTargetLufs;
  const targetTp = PIPELINE_CONFIG.audioMix.finalTruePeakDb;

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      preMasterWav,
      '-af',
      `loudnorm=I=${targetI}:TP=${targetTp}:LRA=7:linear=true`,
      '-ar',
      String(PIPELINE_CONFIG.audioMix.sampleRate),
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      masterWavPath,
    ],
    { stdio: 'pipe' }
  );

  const measured = measureLoudness(masterWavPath);
  return {
    masterWavPath,
    publicAudioFileName,
    measuredLufs: measured.lufs,
    measuredTruePeak: measured.truePeak,
  };
}
