import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from '@remotion/install-whisper-cpp';
import { PIPELINE_CONFIG } from '../config/config';
import type { Storyboard } from '../story/schema';

export interface WordTimestamp {
  word: string;
  startSec: number;
  endSec: number;
  speaker: string;
  color: string;
  lineId: string;
  emphasis?: boolean;
  sentenceBreakAfter?: boolean;
}

export interface TimingResult {
  usedWhisper: boolean;
  fallbackReason?: string;
  words: WordTimestamp[];
  outputPath: string;
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return 1;
  const groups = clean.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function tokenizeScriptWords(text: string): string[] {
  // Split cleanly on spaces and em-dashes so no two words ever fuse together
  return text
    .replace(/—/g, ' ')
    .replace(/\.\.\./g, '... ')
    .trim()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !/^[—–-]+$/.test(w));
}

function isEmphasized(word: string, emphasisList: string[]): boolean {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return false;
  return emphasisList.some((e) => e.toLowerCase().replace(/[^a-z0-9]/g, '') === clean);
}

function forcedAlignLine(
  text: string,
  startSec: number,
  endSec: number,
  speaker: string,
  color: string,
  lineId: string,
  emphasisWords: string[]
): WordTimestamp[] {
  const rawWords = tokenizeScriptWords(text);
  if (rawWords.length === 0) return [];

  const weights = rawWords.map((w) => {
    const base = estimateSyllables(w) + (/[.!?;:]$/.test(w) ? 0.55 : /,$/.test(w) ? 0.25 : 0);
    return Math.max(0.75, base);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const dur = Math.max(0.2, endSec - startSec);

  let cur = startSec;
  return rawWords.map((w, i) => {
    const wDur = (weights[i] / totalWeight) * dur;
    const item: WordTimestamp = {
      word: w,
      startSec: Number(cur.toFixed(3)),
      endSec: Number((cur + wDur).toFixed(3)),
      speaker,
      color,
      lineId,
      emphasis: isEmphasized(w, emphasisWords),
      sentenceBreakAfter: /[.!?:]$/.test(w),
    };
    cur += wDur;
    return item;
  });
}

/**
 * Stage 3: Uses @remotion/install-whisper-cpp to detect exact acoustic speech
 * timing spans per line, then maps our clean ground-truth script tokens onto
 * those exact Whisper spans so captions have ZERO typos, ZERO fused words,
 * and sub-frame audio synchronization.
 */
export async function generateWordTimestamps(
  storyboard: Storyboard,
  episodeCacheDir: string
): Promise<TimingResult> {
  const outPath = path.join(episodeCacheDir, 'captions.json');
  const whisperDir = path.join(process.cwd(), 'cache', 'whisper.cpp');
  const whisperVersion = '1.5.5';
  const modelName = 'tiny.en';

  let usedWhisper = false;
  let fallbackReason: string | undefined;
  const allWords: WordTimestamp[] = [];

  let whisperReady = false;
  try {
    await installWhisperCpp({ to: whisperDir, version: whisperVersion });
    await downloadWhisperModel({ model: modelName, folder: whisperDir });
    whisperReady = true;
  } catch (err) {
    fallbackReason = `Whisper.cpp setup unavailable (${err instanceof Error ? err.message : String(err)}); used forced alignment from exact per-line WAV durations.`;
  }

  for (const scene of storyboard.scenes) {
    for (const line of scene.dialogue) {
      const charCfg = PIPELINE_CONFIG.characters.narrator;
      const startSec = line.startSec ?? 0;
      const endSec = line.endSec ?? startSec + 1.5;
      const emphasisWords = line.emphasisWords ?? [];

      if (whisperReady && line.audioFile && fs.existsSync(line.audioFile)) {
        try {
          const wav16k = line.audioFile.replace(/\.wav$/, '_16k.wav');
          execFileSync(
            'ffmpeg',
            ['-y', '-i', line.audioFile, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav16k],
            { stdio: 'pipe' }
          );

          const whisperOutput = await transcribe({
            model: modelName,
            whisperPath: whisperDir,
            whisperCppVersion: whisperVersion,
            inputPath: wav16k,
            tokenLevelTimestamps: true,
          });
          if (fs.existsSync(wav16k)) fs.unlinkSync(wav16k);

          const { captions } = toCaptions({ whisperCppOutput: whisperOutput });
          const cleanCaps = captions.filter((c) => c.text.trim().length > 0);
          if (cleanCaps.length > 0) {
            usedWhisper = true;
            const wStart = startSec + cleanCaps[0].startMs / 1000;
            const wEnd = Math.min(
              endSec,
              Math.max(wStart + 0.25, startSec + cleanCaps[cleanCaps.length - 1].endMs / 1000)
            );
            const scriptWords = tokenizeScriptWords(line.text);

            const whisperWordSpans: Array<{ start: number; end: number }> = [];
            for (const c of cleanCaps) {
              const txt = c.text.trim();
              const s = startSec + c.startMs / 1000;
              const e = Math.min(endSec, Math.max(s + 0.05, startSec + c.endMs / 1000));
              if (/^[.,!?;:'")]+$/.test(txt) && whisperWordSpans.length > 0) {
                whisperWordSpans[whisperWordSpans.length - 1].end = Math.max(
                  whisperWordSpans[whisperWordSpans.length - 1].end,
                  e
                );
              } else {
                whisperWordSpans.push({ start: s, end: e });
              }
            }

            if (whisperWordSpans.length === scriptWords.length) {
              for (let idx = 0; idx < scriptWords.length; idx++) {
                const w = scriptWords[idx];
                allWords.push({
                  word: w,
                  startSec: Number(whisperWordSpans[idx].start.toFixed(3)),
                  endSec: Number(whisperWordSpans[idx].end.toFixed(3)),
                  speaker: line.speaker,
                  color: charCfg.captionColor,
                  lineId: line.id,
                  emphasis: isEmphasized(w, emphasisWords),
                  sentenceBreakAfter: /[.!?:]$/.test(w),
                });
              }
            } else {
              // Map script words smoothly across Whisper's detected acoustic span [wStart, wEnd]
              allWords.push(
                ...forcedAlignLine(
                  line.text,
                  wStart,
                  wEnd,
                  line.speaker,
                  charCfg.captionColor,
                  line.id,
                  emphasisWords
                )
              );
            }
            continue;
          }
        } catch (err) {
          whisperReady = false;
          fallbackReason = `Whisper transcription failed (${err instanceof Error ? err.message : String(err)}); used forced alignment from exact per-line WAV durations.`;
        }
      }

      allWords.push(
        ...forcedAlignLine(
          line.text,
          startSec,
          endSec,
          line.speaker,
          charCfg.captionColor,
          line.id,
          emphasisWords
        )
      );
    }
  }

  fs.mkdirSync(episodeCacheDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(allWords, null, 2), 'utf-8');

  return {
    usedWhisper,
    fallbackReason,
    words: allWords,
    outputPath: outPath,
  };
}
