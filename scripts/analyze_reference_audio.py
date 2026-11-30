"""Measure a reference voiceover + music bed (from Demucs stems) so our mix can copy its exact numbers.

Usage: python scripts/analyze_reference_audio.py <vocals.wav> <no_vocals.wav> <full_mix.wav> [our_voice.wav ...]
Prints JSON: voice f0 (median/p10/p90), words/s (whisper.cpp), pause stats, spectral centroid + 1/3-octave EQ curve,
LUFS of voice / music / mix, music-under-voice dB (during speech) and music level in gaps.
"""
import json, os, re, subprocess, sys
import numpy as np
import librosa

SR = 22050

def lufs(path):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    j = json.loads(re.search(r'\{[\s\S]*\}', p.stderr).group(0))
    return float(j['input_i']), float(j['input_lra']), float(j['input_tp'])

def speech_mask(y, hop=512):
    rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
    db = 20 * np.log10(rms + 1e-9)
    thr = np.percentile(db, 95) - 28
    m = db > thr
    # close tiny gaps (<120ms) and drop blips (<80ms)
    k = int(0.12 * SR / hop)
    for i in range(len(m)):
        if not m[i] and m[max(0, i - k):i].any() and m[i:i + k].any():
            m[i] = True
    return m, hop

def segments(m, hop):
    segs, s = [], None
    for i, v in enumerate(m):
        if v and s is None: s = i
        if not v and s is not None:
            segs.append((s * hop / SR, i * hop / SR)); s = None
    if s is not None: segs.append((s * hop / SR, len(m) * hop / SR))
    return [x for x in segs if x[1] - x[0] > 0.08]

def third_octave(y):
    S = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2 if len(y) < 2 ** 22 else None
    if S is None:
        spec = np.abs(librosa.stft(y, n_fft=4096)) ** 2
        S = spec.mean(axis=1); freqs = librosa.fft_frequencies(sr=SR, n_fft=4096)
    else:
        freqs = np.fft.rfftfreq(len(y), 1 / SR)
    centres = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000]
    out = {}
    for c in centres:
        lo, hi = c / 2 ** (1 / 6), c * 2 ** (1 / 6)
        sel = (freqs >= lo) & (freqs < hi)
        out[c] = float(10 * np.log10(S[sel].mean() + 1e-20)) if sel.any() else -200.0
    ref = out[1000]
    return {k: round(v - ref, 1) for k, v in out.items()}

def whisper_words(wav):
    exe = os.path.join('cache', 'whisper.cpp', 'main.exe')
    model = os.path.join('cache', 'whisper.cpp', 'ggml-tiny.en.bin')
    tmp = os.path.join('cache', 'tmp', 'ref16k.wav')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ar', '16000', '-ac', '1', tmp])
    p = subprocess.run([exe, '-m', model, '-f', tmp, '-nt'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
    return len(re.findall(r"[A-Za-z0-9']+", p.stdout))

def voice_stats(path, count_words=True):
    y, _ = librosa.load(path, sr=SR, mono=True)
    m, hop = speech_mask(y)
    segs = segments(m, hop)
    talk = sum(b - a for a, b in segs)
    gaps = [b[0] - a[1] for a, b in zip(segs, segs[1:])]
    sp = np.concatenate([y[int(a * SR):int(b * SR)] for a, b in segs]) if segs else y
    f0, vf, _ = librosa.pyin(sp[: SR * 120], fmin=70, fmax=500, sr=SR, frame_length=1024)
    f0 = f0[vf & ~np.isnan(f0)]
    cent = librosa.feature.spectral_centroid(y=sp[: SR * 120], sr=SR)[0]
    words = whisper_words(path) if count_words else None
    dur = len(y) / SR
    return dict(
        duration=round(dur, 2), talk_sec=round(talk, 2),
        f0_median=round(float(np.median(f0)), 1), f0_p10=round(float(np.percentile(f0, 10)), 1), f0_p90=round(float(np.percentile(f0, 90)), 1),
        centroid_hz=round(float(np.median(cent)), 0),
        words=words, wps_overall=round(words / dur, 2) if words else None, wps_talking=round(words / talk, 2) if words else None,
        gap_median=round(float(np.median(gaps)), 3) if gaps else 0, gap_p90=round(float(np.percentile(gaps, 90)), 3) if gaps else 0,
        gaps_over_0_8=int(sum(g > 0.8 for g in gaps)),
        eq_third_octave_rel_1k=third_octave(sp[: SR * 120]),
    ), m, hop

def main():
    voc, mus, mix = sys.argv[1:4]
    res = {}
    v, m, hop = voice_stats(voc)
    res['voice'] = v
    res['loudness'] = {'voice_lufs': lufs(voc)[0], 'music_lufs': lufs(mus)[0], 'mix_lufs_lra_tp': lufs(mix)}
    ym, _ = librosa.load(mus, sr=SR, mono=True)
    yv, _ = librosa.load(voc, sr=SR, mono=True)
    n = min(len(ym), len(yv)); ym, yv = ym[:n], yv[:n]
    frames = np.arange(len(m)) * hop
    def rms_db(y, sel):
        idx = np.concatenate([np.arange(f, min(f + hop, n)) for f, s in zip(frames, sel) if s and f < n])
        return float(20 * np.log10(np.sqrt(np.mean(y[idx] ** 2)) + 1e-9))
    talking, silent = m, ~m
    res['levels_db'] = {
        'voice_while_talking': round(rms_db(yv, talking), 1),
        'music_while_talking': round(rms_db(ym, talking), 1),
        'music_in_gaps': round(rms_db(ym, silent), 1),
    }
    res['levels_db']['music_under_voice_db'] = round(res['levels_db']['voice_while_talking'] - res['levels_db']['music_while_talking'], 1)
    res['levels_db']['music_duck_db'] = round(res['levels_db']['music_in_gaps'] - res['levels_db']['music_while_talking'], 1)
    res['music_eq_rel_1k'] = third_octave(ym[: SR * 120])
    for extra in sys.argv[4:]:
        res['ours:' + os.path.basename(extra)] = voice_stats(extra, count_words=False)[0]
    print(json.dumps(res, indent=1))

if __name__ == '__main__':
    main()
