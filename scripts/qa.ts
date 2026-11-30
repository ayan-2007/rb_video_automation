import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { measureLoudness } from '../audio/mix';
import type { WordTimestamp } from '../captions/timing';
import { PIPELINE_CONFIG } from '../config/config';
import { critiqueStoryboard, type Storyboard } from '../story/schema';

export interface QaGateReport {
  passed: boolean;
  checks: Array<{ name: string; pass: boolean; detail: string }>;
  extractedFrames: string[];
  qaStripPath: string;
}

function runSilenceDetect(videoPath: string): number {
  let stderr = '';
  try {
    execFileSync(
      'ffmpeg',
      [
        '-i',
        videoPath,
        '-af',
        `silencedetect=noise=-42dB:d=${PIPELINE_CONFIG.qa.maxSilenceGapSec}`,
        '-f',
        'null',
        '-',
      ],
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
  } catch (err: unknown) {
    stderr = (err as { stderr?: string }).stderr ?? '';
  }

  const matches = [...stderr.matchAll(/silence_duration:\s*([0-9.]+)/g)];
  let maxGap = 0;
  for (const m of matches) {
    const d = Number.parseFloat(m[1]);
    if (d > maxGap) maxGap = d;
  }
  return maxGap;
}

function probeVideo(videoPath: string): {
  durationSec: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string;
  fps: number;
} {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
    { encoding: 'utf-8' }
  );
  const parsed = JSON.parse(raw) as {
    format: { duration?: string };
    streams: Array<{
      codec_type: string;
      codec_name: string;
      width?: number;
      height?: number;
      r_frame_rate?: string;
    }>;
  };
  const v = parsed.streams.find((s) => s.codec_type === 'video');
  const a = parsed.streams.find((s) => s.codec_type === 'audio');
  let fps = 30;
  if (v?.r_frame_rate) {
    const [num, den] = v.r_frame_rate.split('/').map(Number);
    if (num && den) fps = num / den;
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

/**
 * Stage 7 Automated QA Gate:
 * Verifies duration, resolution/codecs, loudness (-14 LUFS +/-1), clipping,
 * silence gaps <= 0.4s, hook deadline <= 2.0s, visual beat interval <= 3.0s,
 * caption sync tolerance <= 2 frames, retention checklist, AND extracts frames
 * every 2s + at every rule reveal for visual inspection!
 */
export function runQaGate(
  videoPath: string,
  storyboard: Storyboard,
  words: WordTimestamp[],
  episodeCacheDir: string
): QaGateReport {
  const checks: Array<{ name: string; pass: boolean; detail: string }> = [];
  const meta = probeVideo(videoPath);
  const loud = measureLoudness(videoPath);
  const maxSilence = runSilenceDetect(videoPath);
  const retention = critiqueStoryboard(storyboard);

  checks.push({
    name: 'Format & Specs (1080x1920 30fps H.264/AAC)',
    pass:
      meta.width === 1080 &&
      meta.height === 1920 &&
      Math.round(meta.fps) === 30 &&
      meta.videoCodec === 'h264' &&
      meta.audioCodec === 'aac',
    detail: `${meta.width}x${meta.height} @ ${meta.fps.toFixed(1)}fps, v=${meta.videoCodec}, a=${meta.audioCodec}`,
  });

  checks.push({
    name: 'Duration (45-75s)',
    pass:
      meta.durationSec >= PIPELINE_CONFIG.qa.minDurationSec &&
      meta.durationSec <= PIPELINE_CONFIG.qa.maxDurationSec,
    detail: `${meta.durationSec.toFixed(2)}s`,
  });

  const lufsDiff = Math.abs(loud.lufs - PIPELINE_CONFIG.qa.targetLufs);
  checks.push({
    name: 'Loudness (-14 LUFS +/-1 & no clipping)',
    pass: lufsDiff <= PIPELINE_CONFIG.qa.lufsTolerance && loud.truePeak <= PIPELINE_CONFIG.qa.maxTruePeakDb,
    detail: `I=${loud.lufs.toFixed(2)} LUFS, TP=${loud.truePeak.toFixed(2)} dBTP`,
  });

  checks.push({
    name: 'No Silence Gap > 0.4s',
    pass: maxSilence <= PIPELINE_CONFIG.qa.maxSilenceGapSec,
    detail: `max detected silence gap = ${maxSilence.toFixed(2)}s`,
  });

  const firstLineStart = storyboard.scenes[0]?.dialogue[0]?.startSec ?? 99;
  checks.push({
    name: 'Hook Lands Within First 2s',
    pass: firstLineStart <= PIPELINE_CONFIG.qa.hookDeadlineSec,
    detail: `first spoken word at ${firstLineStart.toFixed(2)}s`,
  });

  // Check visual beat cadence <= 3.0s
  let maxBeat = 0;
  for (const sc of storyboard.scenes) {
    const offs = [...sc.visualBeats.map((b) => b.offsetSec), sc.durationSec].sort((a, b) => a - b);
    for (let i = 1; i < offs.length; i++) {
      maxBeat = Math.max(maxBeat, offs[i] - offs[i - 1]);
    }
  }
  checks.push({
    name: 'Visual Beat Interval <= 3.0s',
    pass: maxBeat <= PIPELINE_CONFIG.qa.maxVisualBeatIntervalSec,
    detail: `max interval = ${maxBeat.toFixed(2)}s`,
  });

  // Caption sync: every word timestamp stays aligned within 2 frames of its dialogue window
  let maxSyncDriftFrames = 0;
  for (const sc of storyboard.scenes) {
    for (const line of sc.dialogue) {
      const lineWords = words.filter((w) => w.lineId === line.id);
      if (lineWords.length > 0 && line.startSec !== undefined && line.endSec !== undefined) {
        const earlyOverflow = Math.max(0, line.startSec - lineWords[0].startSec);
        const lateOverflow = Math.max(0, lineWords[lineWords.length - 1].endSec - line.endSec);
        const driftFrames = Math.max(earlyOverflow, lateOverflow) * PIPELINE_CONFIG.video.fps;
        maxSyncDriftFrames = Math.max(maxSyncDriftFrames, driftFrames);
      }
    }
  }
  checks.push({
    name: 'Audio/Caption Sync <= 2 frames',
    pass: maxSyncDriftFrames <= PIPELINE_CONFIG.qa.syncToleranceFrames,
    detail: `max drift = ${maxSyncDriftFrames.toFixed(2)} frames`,
  });

  checks.push({
    name: 'Retention Checklist & Ending Present',
    pass: retention.passed,
    detail: retention.passed ? 'All retention checks passed' : retention.issues.join('; '),
  });

  // Extract frames every 2s AND at every rule reveal
  const framesDir = path.join(episodeCacheDir, 'qa_frames');
  fs.mkdirSync(framesDir, { recursive: true });
  const sampleTimes = new Set<number>();
  for (let t = 0.7; t < meta.durationSec; t += 2.0) {
    sampleTimes.add(Number(t.toFixed(2)));
  }
  for (const sc of storyboard.scenes) {
    if (sc.ruleNumber && sc.startSec !== undefined) {
      sampleTimes.add(Number((sc.startSec + 0.65).toFixed(2)));
    }
  }

  const sortedTimes = [...sampleTimes].sort((a, b) => a - b);
  const extractedFrames: string[] = [];
  for (let i = 0; i < sortedTimes.length; i++) {
    const t = sortedTimes[i];
    const outPng = path.join(framesDir, `frame_${String(i).padStart(2, '0')}_${t.toFixed(1)}s.png`);
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', String(t), '-i', videoPath, '-frames:v', '1', '-q:v', '2', outPng],
      { stdio: 'pipe' }
    );
    extractedFrames.push(outPng);
  }

  // Composite extracted QA frames into a single grid image for rapid visual audit
  const qaStripPath = path.join(episodeCacheDir, 'qa_frames_grid.png');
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
grid = Image.new("RGB", (cols * tw, rows * th), "#0E121B")
draw = ImageDraw.Draw(grid)
for idx, p in enumerate(paths):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    x, y = (idx % cols) * tw, (idx // cols) * th
    grid.paste(im, (x, y))
    draw.rectangle((x, y, x + 135, y + 28), fill="#000000")
    draw.text((x + 6, y + 6), os.path.basename(p).replace("frame_", ""), fill="#FFE14D")
grid.save(sys.argv[1])
`,
      qaStripPath,
      ...extractedFrames,
    ],
    { stdio: 'pipe' }
  );

  return {
    passed: checks.every((c) => c.pass),
    checks,
    extractedFrames,
    qaStripPath,
  };
}
