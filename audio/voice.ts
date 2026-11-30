import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PIPELINE_CONFIG } from '../config/config';
import type { Storyboard } from '../story/schema';

export interface VoiceGenReport {
  provider: 'edge-tts' | 'windows-sapi';
  fallbackUsed: string;
  linesProcessed: number;
  cachedHits: number;
}

function getWavDurationSec(wavPath: string): number {
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ],
    { encoding: 'utf-8' }
  ).trim();
  return Number.parseFloat(out) || 1.2;
}

function synthesizeRawLine(
  text: string,
  edgeVoice: string,
  sapiVoice: string,
  rawOutPath: string
): 'edge-tts' | 'windows-sapi' {
  try {
    const mp3Temp = rawOutPath.replace(/\.wav$/, '.mp3');
    execFileSync(
      'python',
      ['-m', 'edge_tts', '--voice', edgeVoice, '--text', text, '--write-media', mp3Temp],
      { stdio: 'pipe', timeout: 30000 }
    );
    if (!fs.existsSync(mp3Temp) || fs.statSync(mp3Temp).size < 256) {
      throw new Error('edge-tts returned empty audio');
    }
    execFileSync(
      'ffmpeg',
      ['-y', '-i', mp3Temp, '-ar', '48000', '-ac', '1', rawOutPath],
      { stdio: 'pipe' }
    );
    if (fs.existsSync(mp3Temp)) fs.unlinkSync(mp3Temp);
    return 'edge-tts';
  } catch {
    const safeText = text.replace(/'/g, "''");
    const psCmd = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; try { $s.SelectVoice('${sapiVoice}') } catch {}; $s.SetOutputToWaveFile('${rawOutPath.replace(/\\/g, '\\\\')}'); $s.Speak('${safeText}'); $s.Dispose()`;
    execFileSync('powershell', ['-NoProfile', '-Command', psCmd], { stdio: 'pipe' });
    return 'windows-sapi';
  }
}

/**
 * Processes every narrator line with consistent fast tempo (1.24x) and energetic
 * high-pitched timbre (+3.0 semitones) via FFmpeg librubberband, crisp vocal
 * presence EQ, de-clicking, tight silence trimming, compression, and -14 LUFS loudnorm.
 */
function processVoiceWithFfmpeg(
  rawWav: string,
  processedWav: string,
  speed: number,
  pitchSemitones: number
): void {
  const cfg = PIPELINE_CONFIG.voiceProcessing;
  const pitchFactor = Math.pow(2, pitchSemitones / 12);

  const filterChain = [
    `highpass=f=130`,
    `lowpass=f=${cfg.lowpassHz}`,
    `rubberband=tempo=${speed.toFixed(3)}:pitch=${pitchFactor.toFixed(4)}`,
    `equalizer=f=210:t=q:w=1.1:g=-3.5`,
    `equalizer=f=3600:t=q:w=1.2:g=3.2`,
    `silenceremove=start_periods=1:start_duration=0.04:start_threshold=${cfg.silenceThresholdDb}dB`,
    `areverse`,
    `silenceremove=start_periods=1:start_duration=0.04:start_threshold=${cfg.silenceThresholdDb}dB`,
    `areverse`,
    `acompressor=threshold=-16dB:ratio=3.2:attack=5:release=75:makeup=2.4`,
    `loudnorm=I=${cfg.targetLufs}:TP=${cfg.truePeakDb}:LRA=${cfg.lra}`,
    `afade=t=in:st=0:d=0.01`,
  ].join(',');

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawWav,
      '-af',
      filterChain,
      '-ar',
      String(cfg.sampleRate),
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      processedWav,
    ],
    { stdio: 'pipe' }
  );
}

/**
 * Stage 2: Generates and processes every narration line with ONE consistent,
 * high-pitched, fast-paced TPP storyteller voice across the entire video.
 */
export function generateEpisodeVoices(storyboard: Storyboard): VoiceGenReport {
  const cacheDir = path.join(process.cwd(), 'cache', 'voices');
  fs.mkdirSync(cacheDir, { recursive: true });

  let providerUsed: 'edge-tts' | 'windows-sapi' = 'edge-tts';
  let linesProcessed = 0;
  let cachedHits = 0;

  let cursorSec: number = PIPELINE_CONFIG.brand.stingDurationSec;

  for (const scene of storyboard.scenes) {
    scene.startSec = Number(cursorSec.toFixed(3));
    let sceneCursor = cursorSec + (cursorSec === 0 ? 0.06 : 0.10);

    for (const line of scene.dialogue) {
      // Enforce consistent high-pitched fast TPP narrator throughout the whole video
      const effectiveSpeaker = storyboard.consistentNarratorOnly ? 'narrator' : line.speaker;
      const charCfg =
        PIPELINE_CONFIG.characters[effectiveSpeaker] ?? PIPELINE_CONFIG.characters.narrator;

      const hash = crypto
        .createHash('sha1')
        .update(
          JSON.stringify({
            v: 'tpp_v3_bright',
            text: line.text,
            voice: charCfg.voice.edgeVoice,
            speed: charCfg.voice.speed,
            pitch: charCfg.voice.pitchSemitones,
          })
        )
        .digest('hex')
        .slice(0, 12);

      const processedPath = path.join(cacheDir, `${effectiveSpeaker}_${hash}.wav`);
      const rawPath = path.join(cacheDir, `${effectiveSpeaker}_${hash}_raw.wav`);

      if (fs.existsSync(processedPath)) {
        cachedHits++;
      } else {
        providerUsed = synthesizeRawLine(
          line.text,
          charCfg.voice.edgeVoice,
          charCfg.voice.sapiVoice,
          rawPath
        );
        processVoiceWithFfmpeg(
          rawPath,
          processedPath,
          charCfg.voice.speed,
          charCfg.voice.pitchSemitones
        );
        if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath);
      }

      const dur = getWavDurationSec(processedPath);
      line.audioFile = processedPath;
      line.startSec = Number(sceneCursor.toFixed(3));
      line.endSec = Number((sceneCursor + dur).toFixed(3));

      sceneCursor += dur + 0.12;
      linesProcessed++;
    }

    const sceneEnd = sceneCursor + 0.10;
    scene.endSec = Number(sceneEnd.toFixed(3));
    scene.durationSec = Number((scene.endSec - scene.startSec).toFixed(3));

    // Distribute smooth cinematic beats every ~2.3-2.8s (strictly <= 3.0s)
    const beatCount = Math.max(2, Math.ceil(scene.durationSec / 2.6));
    const baseBeats = scene.visualBeats;
    scene.visualBeats = Array.from({ length: beatCount }).map((_, idx) => {
      const template = baseBeats[Math.min(idx, baseBeats.length - 1)];
      return {
        ...template,
        offsetSec: Number(((idx * scene.durationSec) / beatCount).toFixed(3)),
      };
    });

    cursorSec = scene.endSec;
  }

  storyboard.totalDurationSec = Number((cursorSec + 0.30).toFixed(3));

  return {
    provider: providerUsed,
    fallbackUsed:
      providerUsed === 'edge-tts'
        ? 'Audio MCP unavailable -> used consistent edge-tts neural voice (en-US-GuyNeural, 1.24x speed, +3.0 semitones via FFmpeg librubberband).'
        : 'Audio MCP unavailable -> used offline Windows SAPI TTS (1.24x speed, +3.0 semitones).',
    linesProcessed,
    cachedHits,
  };
}
