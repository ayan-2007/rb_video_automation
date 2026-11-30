import crypto from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from '@remotion/install-whisper-cpp';
import { measureLoudness } from '../audio/mix';
import type { WordTimestamp } from '../captions/timing';
import {
  SPEAKER_CAPTION_COLORS,
  SPEAKER_VOICE_SPECS,
  type EpisodeScript,
  type MultiCharLipsyncFrame,
  type ResolvedCard,
  type ResolvedEpisode,
  type ResolvedLine,
  type ResolvedMark,
  type ResolvedScene,
  type RuleCounterEvent,
} from '../scenes/scripted/types';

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
  return Number.parseFloat(out) || 1.0;
}

/** Global pacing: 0.9 ≈ 0.23x slower than ep6 (user asked for slightly slower delivery). */
const PACE = 0.9;
/** When an episode sets "singleVoice", every line is spoken in that speaker's voice (consistent storyteller voice). */
let SINGLE_VOICE: string | undefined;

function synthesizeSingleVoiceRaw(text: string, edgeVoice: string, sapiVoice: string, rawWav: string, prosody: string[] = []): void {
  // Retry neural TTS hard: falling back to SAPI mid-episode makes a character's voice inconsistent.
  const mp3Temp = rawWav.replace(/\.wav$/, '.mp3');
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      if (fs.existsSync(mp3Temp)) fs.unlinkSync(mp3Temp);
      execFileSync('python', ['-m', 'edge_tts', '--voice', edgeVoice, ...prosody, '--text', text, '--write-media', mp3Temp], {
        stdio: 'pipe',
        timeout: 45000,
      });
      if (!fs.existsSync(mp3Temp) || fs.statSync(mp3Temp).size < 256) throw new Error('empty edge-tts output');
      execFileSync('ffmpeg', ['-y', '-i', mp3Temp, '-ar', '48000', '-ac', '1', rawWav], { stdio: 'pipe' });
      fs.unlinkSync(mp3Temp);
      return;
    } catch (err) {
      console.warn(`[tts] ${edgeVoice} attempt ${attempt} failed: ${(err as Error).message.slice(0, 120)}`);
      execFileSync('powershell', ['-NoProfile', '-Command', `Start-Sleep -Seconds ${attempt * 2}`], { stdio: 'pipe' });
    }
  }
  if (process.env.ALLOW_SAPI_FALLBACK !== '1') {
    throw new Error(`edge-tts failed 6x for "${text.slice(0, 40)}" — refusing robotic SAPI fallback (set ALLOW_SAPI_FALLBACK=1 to allow)`);
  }
  const safeText = text.replace(/'/g, "''");
  const psCmd = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; try { $s.SelectVoice('${sapiVoice}') } catch {}; $s.SetOutputToWaveFile('${rawWav.replace(/\\/g, '\\\\')}'); $s.Speak('${safeText}'); $s.Dispose()`;
  execFileSync('powershell', ['-NoProfile', '-Command', psCmd], { stdio: 'pipe' });
}

function processSingleVoiceWav(
  rawWav: string,
  outWav: string,
  speed: number,
  pitchSemitones: number,
  opts: { muffle?: boolean; reverb?: boolean; eq?: string }
): void {
  const pitchFactor = Math.pow(2, pitchSemitones / 12);
  // Thin, light voice: less chest/low-mid body, a touch more presence & air (NOT higher pitch).
  // Clean edges: gentle trims (keep soft consonants), 15ms lead-in pad, 12ms fade-in, 30ms fade-out.
  const shape = [
    `highpass=f=150:poles=2`,
    `lowpass=f=${opts.muffle ? 2200 : 15000}`,
    ...(Math.abs(speed - 1) > 0.001 || Math.abs(pitchSemitones) > 0.001 ? [`rubberband=tempo=${speed.toFixed(3)}:pitch=${pitchFactor.toFixed(4)}:pitchq=quality`] : []),
    opts.muffle
      ? `equalizer=f=900:t=q:w=1.0:g=-4.5`
      : `equalizer=f=230:t=q:w=1.1:g=-4.5,equalizer=f=500:t=q:w=1.4:g=-1.5,equalizer=f=3300:t=q:w=1.2:g=2.0,treble=g=1.5:f=8000`,
    `silenceremove=start_periods=1:start_duration=0.02:start_threshold=-52dB`,
    `areverse`,
    `silenceremove=start_periods=1:start_duration=0.02:start_threshold=-52dB`,
    `afade=t=in:d=0.03`,
    `areverse`,
    `afade=t=in:d=0.012`,
    `adelay=15`,
  ];
  if (opts.eq) shape.push(opts.eq);
  if (opts.reverb) shape.push(`aecho=0.82:0.78:55|115:0.32|0.18`);
  shape.push(`acompressor=threshold=-20dB:ratio=2:attack=12:release=120:makeup=2`);

  // Two-pass LINEAR loudness normalisation (single-pass loudnorm pumps on short clips)
  const shapedWav = outWav.replace(/\.wav$/, '_shaped.wav');
  execFileSync('ffmpeg', ['-y', '-i', rawWav, '-af', shape.join(','), '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', shapedWav], { stdio: 'pipe' });
  let measured = { input_i: '-20', input_tp: '-3', input_lra: '3', input_thresh: '-30', target_offset: '0' };
  try {
    const r = spawnSync('ffmpeg', ['-i', shapedWav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'], { encoding: 'utf-8' });
    const m = /\{[\s\S]*\}/.exec(r.stderr ?? '');
    if (m) measured = JSON.parse(m[0]);
  } catch {
    /* keep defaults */
  }
  const mi = Number.parseFloat(measured.input_i);
  const mtp = Number.parseFloat(measured.input_tp);
  // Clips shorter than the 400ms loudness gate measure -inf: fall back to peak-based gain (peak → -4 dBFS ≈ -14 LUFS for speech)
  const ln = !Number.isFinite(mi) || !Number.isFinite(Number.parseFloat(measured.target_offset))
    ? `volume=${(-4 - (Number.isFinite(mtp) ? mtp : -6)).toFixed(2)}dB`
    : `loudnorm=I=-14:TP=-1.5:LRA=7:linear=true:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}`;
  execFileSync('ffmpeg', ['-y', '-i', shapedWav, '-af', `${ln},alimiter=limit=0.89:attack=2:release=40`, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', outWav], { stdio: 'pipe' });
  if (fs.existsSync(shapedWav)) fs.unlinkSync(shapedWav);
}

function getOrSynthesizeLineWav(
  who: string,
  text: string,
  opts: { rateMul?: number; pitchAdd?: number; muffle?: boolean; reverb?: boolean },
  cacheDir: string
): string {
  const speakers = who.split('+');
  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify({ v: 'scripted_v11', spec: SPEAKER_VOICE_SPECS[SINGLE_VOICE ?? who.split('+')[0]], single: SINGLE_VOICE, who, text, ...opts }))
    .digest('hex')
    .slice(0, 12);

  const finalPath = path.join(cacheDir, `${who.replace(/\+/g, '_')}_${hash}.wav`);
  if (fs.existsSync(finalPath)) return finalPath;

  if (speakers.length === 1) {
    const sp = speakers[0];
    const spec = SPEAKER_VOICE_SPECS[SINGLE_VOICE ?? sp] ?? SPEAKER_VOICE_SPECS.narrator;
    const speed = Math.max(0.95, Math.min(1.7, spec.speed * PACE * (opts.rateMul ?? 1.0)));
    const pitch = spec.pitchSemitones + (opts.pitchAdd ?? 0);
    const rawPath = finalPath.replace(/\.wav$/, '_raw.wav');
    // NATURAL mode: speed + pitch come from the neural voice's own prosody (no rubberband artifacts).
    const ratePct = Math.round((speed - 1) * 100);
    const pitchHz = Math.round(pitch * 7);
    const prosody = [`--rate=${ratePct >= 0 ? '+' : ''}${ratePct}%`, `--pitch=${pitchHz >= 0 ? '+' : ''}${pitchHz}Hz`];
    synthesizeSingleVoiceRaw(text, spec.edgeVoice, spec.sapiVoice, rawPath, prosody);
    processSingleVoiceWav(rawPath, finalPath, 1.0, 0, {
      muffle: opts.muffle,
      reverb: opts.reverb ?? spec.reverb,
      eq: spec.eq,
    });
    if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath);
    return finalPath;
  }

  // Dual-speaker unison (e.g., Clara + Officer Pip saying "I'm sorry." together!)
  const partPaths = speakers.map((sp) =>
    getOrSynthesizeLineWav(sp, text, opts, cacheDir)
  );
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      partPaths[0],
      '-i',
      partPaths[1],
      '-filter_complex',
      '[0:a][1:a]amix=inputs=2:duration=longest:dropout_transition=0,loudnorm=I=-14:TP=-1.5:LRA=7[out]',
      '-map',
      '[out]',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      finalPath,
    ],
    { stdio: 'pipe' }
  );
  return finalPath;
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return 1;
  const g = clean.match(/[aeiouy]+/g);
  return Math.max(1, g ? g.length : 1);
}

function tokenizeScriptWords(text: string): string[] {
  return text
    .replace(/—/g, ' ')
    .replace(/\.\.\./g, '... ')
    .trim()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !/^[—–-]+$/.test(w));
}

function forcedAlignLine(
  text: string,
  startSec: number,
  endSec: number,
  speaker: string,
  color: string,
  lineId: string
): WordTimestamp[] {
  const rawWords = tokenizeScriptWords(text);
  if (rawWords.length === 0) return [];
  const weights = rawWords.map((w) =>
    Math.max(0.7, estimateSyllables(w) + (/[.!?;:]$/.test(w) ? 0.45 : /,$/.test(w) ? 0.2 : 0))
  );
  const totalW = weights.reduce((a, b) => a + b, 0);
  const dur = Math.max(0.18, endSec - startSec);
  let cur = startSec;
  return rawWords.map((w, i) => {
    const wd = (weights[i] / totalW) * dur;
    const item: WordTimestamp = {
      word: w,
      startSec: Number(cur.toFixed(3)),
      endSec: Number((cur + wd).toFixed(3)),
      speaker,
      color,
      lineId,
      emphasis: /[!?.]$/.test(w) && w.length >= 4,
      sentenceBreakAfter: /[.!?:]$/.test(w),
    };
    cur += wd;
    return item;
  });
}

async function alignLineWordsWithWhisper(
  lines: ResolvedLine[],
  whisperDir: string
): Promise<{ words: WordTimestamp[]; usedWhisper: boolean }> {
  const whisperVersion = '1.5.5';
  const modelName = 'tiny.en';
  let whisperReady = false;
  let usedWhisper = false;
  try {
    await installWhisperCpp({ to: whisperDir, version: whisperVersion });
    await downloadWhisperModel({ model: modelName, folder: whisperDir });
    whisperReady = true;
  } catch {
    whisperReady = false;
  }

  const allWords: WordTimestamp[] = [];
  for (const ln of lines) {
    if (ln.noCaption) continue;
    const color = SPEAKER_CAPTION_COLORS[ln.who] ?? '#FFFFFF';

    if (whisperReady && fs.existsSync(ln.audioFile)) {
      try {
        const wav16k = ln.audioFile.replace(/\.wav$/, '_16k.wav');
        execFileSync(
          'ffmpeg',
          ['-y', '-i', ln.audioFile, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav16k],
          { stdio: 'pipe' }
        );
        const wOut = await transcribe({
          model: modelName,
          whisperPath: whisperDir,
          whisperCppVersion: whisperVersion,
          inputPath: wav16k,
          tokenLevelTimestamps: true,
        });
        if (fs.existsSync(wav16k)) fs.unlinkSync(wav16k);
        const { captions } = toCaptions({ whisperCppOutput: wOut });
        const cleanCaps = captions.filter((c) => c.text.trim().length > 0);
        if (cleanCaps.length > 0) {
          usedWhisper = true;
          const wStart = ln.startSec + cleanCaps[0].startMs / 1000;
          const wEnd = Math.min(
            ln.endSec,
            Math.max(wStart + 0.2, ln.startSec + cleanCaps[cleanCaps.length - 1].endMs / 1000)
          );
          const scriptWords = tokenizeScriptWords(ln.text);
          const spans: Array<{ start: number; end: number }> = [];
          for (const c of cleanCaps) {
            const txt = c.text.trim();
            const s = ln.startSec + c.startMs / 1000;
            const e = Math.min(ln.endSec, Math.max(s + 0.05, ln.startSec + c.endMs / 1000));
            if (/^[.,!?;:'")]+$/.test(txt) && spans.length > 0) {
              spans[spans.length - 1].end = Math.max(spans[spans.length - 1].end, e);
            } else {
              spans.push({ start: s, end: e });
            }
          }
          if (spans.length === scriptWords.length) {
            for (let i = 0; i < scriptWords.length; i++) {
              const w = scriptWords[i];
              allWords.push({
                word: w,
                startSec: Number(spans[i].start.toFixed(3)),
                endSec: Number(spans[i].end.toFixed(3)),
                speaker: ln.who,
                color,
                lineId: ln.id,
                emphasis: /[!?.]$/.test(w) && w.length >= 4,
                sentenceBreakAfter: /[.!?:]$/.test(w),
              });
            }
          } else {
            allWords.push(...forcedAlignLine(ln.text, wStart, wEnd, ln.who, color, ln.id));
          }
          continue;
        }
      } catch {
        // Fallback cleanly to forced alignment for this line
      }
    }
    allWords.push(...forcedAlignLine(ln.text, ln.startSec, ln.endSec, ln.who, color, ln.id));
  }

  return { words: allWords, usedWhisper };
}

export async function buildEpisodeAudioAndTimeline(scriptPath: string): Promise<ResolvedEpisode> {
  const root = process.cwd();
  const script = JSON.parse(fs.readFileSync(scriptPath, 'utf-8')) as EpisodeScript & { singleVoice?: string };
  SINGLE_VOICE = script.singleVoice;
  const epCacheDir = path.join(root, 'cache', script.id);
  const voiceCacheDir = path.join(root, 'cache', 'voices_scripted');
  fs.mkdirSync(epCacheDir, { recursive: true });
  fs.mkdirSync(voiceCacheDir, { recursive: true });

  const fps = 30;
  let cursor = 0.0;

  const scenesMap: Record<string, ResolvedScene> = {};
  const sceneList: ResolvedScene[] = [];
  const linesMap: Record<string, ResolvedLine> = {};
  const lineList: ResolvedLine[] = [];
  const marksMap: Record<string, ResolvedMark> = {};
  const cards: ResolvedCard[] = [];
  const counterEvents: RuleCounterEvent[] = [];

  const musicChanges: Array<{ atSec: number; mood: string }> = [];
  const sfxEvents: Array<{
    n: string;
    atSec: number;
    dur?: number;
    gain?: number;
    pitch?: number;
    count?: number;
    step?: number;
  }> = [];

  // Pass 1: Synthesize all dialogue lines & compute exact timeline coordinates
  for (const sc of script.scenes) {
    const sceneStart = Number(cursor.toFixed(3));
    musicChanges.push({ atSec: sceneStart, mood: sc.music });

    // Defer bg lines until their anchor item is placed
    const pendingBg: Array<{
      item: (typeof sc.items)[number];
      wavPath: string;
      dur: number;
    }> = [];

    for (const item of sc.items) {
      if (item.t === 'line') {
        const who = item.who ?? 'narrator';
        const text = item.text ?? '';
        const wavPath = getOrSynthesizeLineWav(
          who,
          text,
          {
            rateMul: SINGLE_VOICE ? undefined : item.rate,
            pitchAdd: SINGLE_VOICE ? undefined : item.pitchAdd,
            muffle: SINGLE_VOICE ? undefined : item.muffle,
            reverb: SINGLE_VOICE ? undefined : item.reverb,
          },
          voiceCacheDir
        );
        const dur = getWavDurationSec(wavPath);

        if (item.bg) {
          pendingBg.push({ item, wavPath, dur });
          continue;
        }

        const preGap = item.pre ?? (cursor === sceneStart ? 0.15 : ((script as { lineGap?: number }).lineGap ?? 0.3));
        const lineStart = Number((cursor + preGap).toFixed(3));
        const lineEnd = Number((lineStart + dur).toFixed(3));

        if (item.musicOut) {
          musicChanges.push({ atSec: lineStart, mood: 'out' });
        } else if (item.music) {
          musicChanges.push({ atSec: lineStart, mood: item.music });
        }

        const resolvedLine: ResolvedLine = {
          id: item.id,
          sceneId: sc.id,
          who,
          speakers: who.split('+'),
          text,
          startSec: lineStart,
          endSec: lineEnd,
          audioFile: wavPath,
          card: item.card,
          noCaption: item.noCaption,
          gain: item.gain ?? 1.0,
          // music cuts to silence ~0.7s before this line (dramatic drop, from @elii.rbl reference)
          ...((item as any).drop ? { drop: true } : {}),
        };
        linesMap[item.id] = resolvedLine;
        lineList.push(resolvedLine);

        // Rule Title Card timing (exact spec: hold until narrator finishes + 10 frames, exit over 6 frames)
        if (item.card) {
          const ruleObj = script.rules.find((r) => r.n === item.card);
          if (ruleObj) {
            const cardStart = lineStart;
            const holdEnd = Number((lineEnd + 10 / fps).toFixed(3));
            const exitEnd = Number((holdEnd + 6 / fps).toFixed(3));
            cards.push({
              kind: 'rule',
              ruleNumber: ruleObj.n,
              label: `TOWN RULE #${ruleObj.n}`,
              text: ruleObj.card,
              keys: ruleObj.keys,
              startSec: cardStart,
              holdEndSec: holdEnd,
              exitEndSec: exitEnd,
            });
            counterEvents.push({
              count: ruleObj.n,
              atSec: Number((ruleObj.n === 1 ? Math.min(lineEnd, cardStart + 1.4) : cardStart).toFixed(3)),
            });
            // Riser (0.8s) into title_card_slam
            const riserStart = Math.max(0, cardStart - 0.8);
            const riserDur = Math.max(0.25, cardStart - riserStart);
            sfxEvents.push({ n: 'riser', atSec: riserStart, dur: riserDur, gain: 0.72 });
            sfxEvents.push({ n: 'title_card_slam', atSec: cardStart, gain: 0.92 });
            cursor = Math.max(lineEnd, exitEnd);
          } else {
            cursor = lineEnd;
          }
        } else {
          cursor = lineEnd;
        }

        // Item SFX
        if (item.sfx) {
          for (const cue of item.sfx) {
            const anchor = cue.from === 'end' ? lineEnd : lineStart;
            sfxEvents.push({
              n: cue.n,
              atSec: Math.max(0, Number((anchor + cue.at).toFixed(3))),
              dur: cue.dur,
              gain: cue.gain,
              pitch: cue.pitch,
              count: cue.count,
              step: cue.step,
            });
          }
        }
      } else {
        // Visual / action mark
        const markStart = Number(cursor.toFixed(3));
        const markDur = item.dur ?? 0.6;
        const markEnd = Number((markStart + markDur).toFixed(3));

        if (item.musicOut) {
          musicChanges.push({ atSec: markStart, mood: 'out' });
        } else if (item.music) {
          musicChanges.push({ atSec: markStart, mood: item.music });
        }

        const resolvedMark: ResolvedMark = {
          id: item.id,
          sceneId: sc.id,
          startSec: markStart,
          endSec: markEnd,
          finalCard: item.finalCard,
          music: item.music,
          musicOut: item.musicOut,
        };
        marksMap[item.id] = resolvedMark;

        if (item.finalCard) {
          cards.push({
            kind: 'final',
            label: 'TOWN RULE',
            text: script.finalRule.card,
            keys: script.finalRule.keys,
            startSec: markStart,
            holdEndSec: Number((markEnd - 6 / fps).toFixed(3)),
            exitEndSec: markEnd,
          });
          sfxEvents.push({ n: 'riser', atSec: Math.max(0, markStart - 0.8), dur: 0.8, gain: 0.68 });
          sfxEvents.push({ n: 'title_card_slam', atSec: markStart, gain: 0.92 });
        }

        if (item.sfx) {
          for (const cue of item.sfx) {
            const anchor = cue.from === 'end' ? markEnd : markStart;
            sfxEvents.push({
              n: cue.n,
              atSec: Math.max(0, Number((anchor + cue.at).toFixed(3))),
              dur: cue.dur,
              gain: cue.gain,
              pitch: cue.pitch,
              count: cue.count,
              step: cue.step,
            });
          }
        }

        cursor = markEnd;
      }
    }

    // Place background overlapping voice lines (like kid laughing during narration)
    for (const bg of pendingBg) {
      const anchor = linesMap[bg.item.bg!.with] ?? marksMap[bg.item.bg!.with];
      const baseT = anchor ? anchor.startSec : sceneStart;
      const s = Number((baseT + bg.item.bg!.at).toFixed(3));
      const e = Number((s + bg.dur).toFixed(3));
      const who = bg.item.who ?? 'toby';
      const rl: ResolvedLine = {
        id: bg.item.id,
        sceneId: sc.id,
        who,
        speakers: who.split('+'),
        text: bg.item.text ?? '',
        startSec: s,
        endSec: e,
        audioFile: bg.wavPath,
        noCaption: true,
        gain: bg.item.gain ?? 0.55,
        isBg: true,
      };
      linesMap[bg.item.id] = rl;
      lineList.push(rl);
    }

    const sceneEnd = Number((cursor + 0.08).toFixed(3));
    const sceneDur = Number((sceneEnd - sceneStart).toFixed(3));
    const rScene: ResolvedScene = {
      id: sc.id,
      startSec: sceneStart,
      endSec: sceneEnd,
      durationSec: sceneDur,
      music: sc.music,
    };
    scenesMap[sc.id] = rScene;
    sceneList.push(rScene);

    // Scene-level beds & SFX
    if (sc.beds) {
      for (const b of sc.beds) {
        sfxEvents.push({
          n: b.n,
          atSec: sceneStart,
          dur: b.dur === 'scene' ? sceneDur : b.dur,
          gain: b.gain ?? 0.35,
        });
      }
    }
    if (sc.sfx) {
      for (const cue of sc.sfx) {
        const anchor = cue.from === 'sceneEnd' ? sceneEnd : sceneStart;
        sfxEvents.push({
          n: cue.n,
          atSec: Math.max(0, Number((anchor + cue.at).toFixed(3))),
          dur: cue.dur,
          gain: cue.gain,
          pitch: cue.pitch,
          count: cue.count,
          step: cue.step,
        });
      }
    }

    cursor = sceneEnd;
  }

  const totalDurationSec = Number((cursor + 0.25).toFixed(3));
  const totalFrames = Math.ceil(totalDurationSec * fps);

  // Convert musicChanges into clean non-overlapping segments
  musicChanges.sort((a, b) => a.atSec - b.atSec);
  const musicSegments: Array<{ startSec: number; endSec: number; mood: string }> = [];
  for (let i = 0; i < musicChanges.length; i++) {
    const cur = musicChanges[i];
    const nextT = i + 1 < musicChanges.length ? musicChanges[i + 1].atSec : totalDurationSec;
    if (nextT - cur.atSec > 0.03) {
      musicSegments.push({ startSec: cur.atSec, endSec: nextT, mood: cur.mood });
    }
  }

  // Stage 3: Whisper word-level alignment
  console.log(`[audio:${script.id}] Aligning ${lineList.length} voice lines via Whisper...`);
  const whisperDir = path.join(root, 'cache', 'whisper.cpp');
  const { words, usedWhisper } = await alignLineWordsWithWhisper(lineList, whisperDir);

  // Stage 4: Mix master stereo WAV + EBU R128 -14 LUFS loudnorm
  const mixSpecPath = path.join(epCacheDir, 'mix_spec.json');
  const rawMasterPath = path.join(epCacheDir, 'master_raw.wav');
  const normMasterPath = path.join(epCacheDir, 'master_norm.wav');
  const publicAudioFileName = `${script.id}_master.wav`;
  const publicAudioPath = path.join(root, 'public', publicAudioFileName);

  fs.writeFileSync(
    mixSpecPath,
    JSON.stringify(
      {
        episodeId: script.id,
        seed: 42071 + script.number * 1337,
        totalDurationSec,
        mixStyle: (script as { mixStyle?: string }).mixStyle ?? 'elii',
        bed: (script as { bed?: unknown }).bed ?? null,
        lines: lineList,
        musicSegments,
        sfxEvents,
      },
      null,
      2
    ),
    'utf-8'
  );

  execFileSync('python', [path.join(root, 'audio', 'scripted_audio.py'), 'mix', mixSpecPath, rawMasterPath], {
    stdio: 'inherit',
  });

  // Two-pass EBU R128 loudness normalization to exact -14.0 LUFS / -1.5 dBTP
  const pass1Json = spawnSync('ffmpeg', ['-hide_banner', '-i', rawMasterPath, '-af', 'loudnorm=I=-11:TP=-1.0:LRA=7:print_format=json', '-f', 'null', '-'], { encoding: 'utf-8' }).stderr ?? '';
  const m = pass1Json.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  let loudFilter = 'loudnorm=I=-11:TP=-1.0:LRA=7';
  if (m) {
    try {
      const p = JSON.parse(m[0]) as Record<string, string>;
      // gain to target, then a true-peak-safe limiter (linear loudnorm gets capped by TP otherwise)
      const gain = -11 - parseFloat(p.input_i);
      loudFilter = `volume=${gain.toFixed(2)}dB,alimiter=limit=0.83:attack=3:release=60:level=false,aresample=192000,alimiter=limit=0.85:level=false,aresample=48000`;
    } catch {
      // single-pass fallback
    }
  }
  // iterate gain so the limited master lands on TARGET_LUFS (limiter eats ~1-2 dB).
  // Reference (@elii.rbl): -17 LUFS, LRA 1.9 -> heavy, even compression so every word lands at the same level.
  // per-episode "mixStyle": "classic" = louder -11 LUFS master, no bus compressor (Ep7/Ep8 style the user prefers)
  const STYLE = (script as { mixStyle?: string }).mixStyle;
  const CLASSIC = STYLE === 'classic';
  const TARGET_LUFS = CLASSIC ? -11 : STYLE === 'ref' ? -14 : -16; // 'ref' = user's reference video: -14.3 LUFS, LRA ~2
  const chain = (g: number) => `${CLASSIC ? '' : 'acompressor=threshold=-26dB:ratio=4:attack=8:release=180:knee=4,'}volume=${g.toFixed(2)}dB,alimiter=limit=0.83:attack=3:release=60:level=false,aresample=192000,alimiter=limit=0.85:level=false,aresample=48000`;
  const rawI = m ? parseFloat((JSON.parse(m[0]) as Record<string, string>).input_i) : -14;
  let g = TARGET_LUFS - rawI + (CLASSIC ? 0 : 6); // compressor removes ~6 dB before makeup
  for (let it = 0; it < 6; it++) {
    execFileSync('ffmpeg', ['-y', '-i', rawMasterPath, '-af', m ? chain(g) : loudFilter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', normMasterPath], { stdio: 'pipe' });
    const got = measureLoudness(normMasterPath).lufs;
    if (!m || Math.abs(got - TARGET_LUFS) < 0.25) break;
    g += (TARGET_LUFS - got) * 1.2;
  }
  fs.mkdirSync(path.dirname(publicAudioPath), { recursive: true });
  fs.copyFileSync(normMasterPath, publicAudioPath);
  const loud = measureLoudness(normMasterPath);

  // Build preliminary timeline JSON for multi-char lipsync
  const resolved: ResolvedEpisode = {
    id: script.id,
    number: script.number,
    title: script.title,
    rules: script.rules,
    finalRule: script.finalRule,
    fps,
    totalDurationSec,
    totalFrames,
    scenes: scenesMap,
    sceneList,
    lines: linesMap,
    lineList,
    marks: marksMap,
    cards,
    counterEvents,
    words,
    lipsyncFrames: [],
    audioFileName: publicAudioFileName,
  };

  const timelinePath = path.join(epCacheDir, 'resolved_episode.json');
  const lipsyncPath = path.join(epCacheDir, 'lipsync.json');
  fs.writeFileSync(timelinePath, JSON.stringify(resolved, null, 2), 'utf-8');

  execFileSync('python', [path.join(root, 'audio', 'scripted_audio.py'), 'lipsync', timelinePath, lipsyncPath], {
    stdio: 'inherit',
  });

  const lsJson = JSON.parse(fs.readFileSync(lipsyncPath, 'utf-8')) as {
    frames: MultiCharLipsyncFrame[];
  };
  resolved.lipsyncFrames = lsJson.frames;
  fs.writeFileSync(timelinePath, JSON.stringify(resolved, null, 2), 'utf-8');

  console.log(
    `[audio:${script.id}] DONE! duration=${totalDurationSec.toFixed(2)}s (${totalFrames}f), whisper=${usedWhisper}, I=${loud.lufs.toFixed(2)} LUFS, TP=${loud.truePeak.toFixed(2)} dBTP, hookStart=${lineList[0]?.startSec}s`
  );
  return resolved;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const files =
    args.length > 0
      ? args
      : [
          'story/episodes/ep1_cell_that_grew.json',
          'story/episodes/ep2_five_second_sorry.json',
          'story/episodes/ep3_laugh_that_lifts.json',
          'story/episodes/ep4_shadow_that_stayed.json',
        ];
  (async () => {
    for (const f of files) {
      await buildEpisodeAudioAndTimeline(path.resolve(process.cwd(), f));
    }
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
