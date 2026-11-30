"""Objective video scorecard. Scores an episode mp4 (0-100) against the Ep6 benchmark.

Usage:  python scripts/score_video.py output/ep7.mp4 [--ref output/ep6_dont_turn_around.mp4] [--timeline cache/<id>/resolved_episode.json]

VISUAL (sampled every 0.5s):
  exposure      mean luminance inside the benchmark band
  highlights    % clipped pixels (>0.97) — washed-out / blown frames
  colour        Hasler-Susstrunk colourfulness vs benchmark
  contrast      RMS luminance contrast vs benchmark
  sharpness     Laplacian variance vs benchmark (no mush / haze)
HARD FAILS (any one blocks delivery):
  dead frame    near-uniform frame (camera inside geometry / empty shot)
  occluder      one flat colour covers > 70% of frame -> flagged for visual review
AUDIO:
  loudness      integrated LUFS within 0.5 of target, true peak <= -1.0 dBTP
  voice/music   speech windows vs music-only windows >= 9 dB
  pauses        median gap between lines 0.18-0.6 s (natural breathing, no run-on)
Pass = score >= 85 and no hard fails.
"""
import json, subprocess, sys, os, re
import numpy as np

def frames(path, step=0.5, w=270, h=480):
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip())
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'fps={1/step},scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    arr = np.frombuffer(p.stdout, np.uint8)
    n = arr.size // (w * h * 3)
    return arr[: n * w * h * 3].reshape(n, h, w, 3).astype(np.float32) / 255.0, dur

def frame_stats(f):
    # ignore the caption band (rows 55%-80%) so captions don't skew metrics
    h = f.shape[0]
    g = np.concatenate([f[: int(h * 0.55)], f[int(h * 0.8):]], 0)
    lum = 0.2126 * g[..., 0] + 0.7152 * g[..., 1] + 0.0722 * g[..., 2]
    rg = g[..., 0] - g[..., 1]
    yb = 0.5 * (g[..., 0] + g[..., 1]) - g[..., 2]
    colourful = np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
    lap = lum[1:-1, 1:-1] * 4 - lum[:-2, 1:-1] - lum[2:, 1:-1] - lum[1:-1, :-2] - lum[1:-1, 2:]
    q = (g * 7).astype(np.int32)
    keys = q[..., 0] * 64 + q[..., 1] * 8 + q[..., 2]
    dom = np.bincount(keys.ravel(), minlength=512).max() / keys.size
    return dict(lum=float(lum.mean()), clip=float((lum > 0.97).mean()), col=float(colourful), con=float(lum.std()),
                sharp=float(lap.var() * 1000), dom=float(dom), std=float(lum.std()))

def band_score(v, lo, hi, soft):
    if lo <= v <= hi:
        return 10.0
    d = (lo - v) if v < lo else (v - hi)
    return max(0.0, 10.0 - 10.0 * d / soft)

def loudness(path):
    p = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'\{[\s\S]*\}', p.stderr)
    j = json.loads(m.group(0))
    return float(j['input_i']), float(j['input_tp'])

def audio_pcm(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.int16).astype(np.float32) / 32768.0

def main():
    args = sys.argv[1:]
    path = args[0]
    ref = args[args.index('--ref') + 1] if '--ref' in args else os.path.join('output', 'ep6_dont_turn_around.mp4')
    tl = args[args.index('--timeline') + 1] if '--timeline' in args else None
    target_lufs = float(args[args.index('--lufs') + 1]) if '--lufs' in args else -11.0

    F, dur = frames(path)
    R, _ = frames(ref)
    S = [frame_stats(f) for f in F]
    RS = [frame_stats(f) for f in R]
    med = lambda L, k: float(np.median([x[k] for x in L]))
    q = lambda L, k, p: float(np.percentile([x[k] for x in L], p))

    rows = []
    # exposure: per-frame inside benchmark's 10-90 percentile band (+15% headroom)
    lo, hi = q(RS, 'lum', 10) * 0.85, q(RS, 'lum', 90) * 1.15
    if '--day' in args:
        lo, hi = 0.22, 0.5  # daylight: brighter than a night benchmark, but never washed out
    rows.append(('exposure', np.mean([band_score(s['lum'], lo, hi, 0.12) for s in S]), 20, f'band {lo:.2f}-{hi:.2f}, median {med(S,"lum"):.2f}'))
    rows.append(('highlights', np.mean([band_score(s['clip'], 0, 0.02, 0.08) for s in S]), 10, f'median clipped {med(S,"clip")*100:.1f}%'))
    rc = med(RS, 'col')
    rows.append(('colour', band_score(med(S, 'col'), rc * 0.9, rc * 1.6, rc * 0.5), 20, f'colourfulness {med(S,"col"):.3f} vs ref {rc:.3f}'))
    rk = med(RS, 'con')
    rows.append(('contrast', band_score(med(S, 'con'), rk * 0.8, rk * 1.4, rk * 0.5), 10, f'rms {med(S,"con"):.3f} vs ref {rk:.3f}'))
    rsh = med(RS, 'sharp')
    rows.append(('sharpness', band_score(med(S, 'sharp'), rsh * 0.7, rsh * 10, rsh * 0.5), 10, f'lapvar {med(S,"sharp"):.2f} vs ref {rsh:.2f}'))

    hard, warn = [], []
    for i, s in enumerate(S):
        t = i * 0.5
        if t < 0.4 or t > dur - 0.9:
            continue  # fade in / out
        if s['std'] < 0.035:
            hard.append(f'dead frame @ {t:.1f}s (std {s["std"]:.3f})')
        if s['dom'] > 0.7:
            warn.append(f'occluder @ {t:.1f}s ({s["dom"]*100:.0f}% one colour)')

    I, TP = loudness(path)
    rows.append(('loudness', min(band_score(I, target_lufs - 0.5, target_lufs + 0.5, 2.0), band_score(TP, -9, -1.0, 1.0)), 10, f'I={I:.2f} LUFS TP={TP:.2f}'))

    if tl and os.path.exists(tl):
        e = json.load(open(tl, encoding='utf-8'))
        L = sorted(e['lines'].values(), key=lambda x: x['startSec'])
        gaps = [b['startSec'] - a['endSec'] for a, b in zip(L, L[1:]) if 0 <= b['startSec'] - a['endSec'] < 2]
        mg = float(np.median(gaps)) if gaps else 0
        rows.append(('pauses', band_score(mg, 0.18, 0.6, 0.2), 5, f'median gap {mg:.2f}s'))
        pcm = audio_pcm(path)
        def rms_db(a, b):
            seg = pcm[int(a * 16000): int(b * 16000)]
            return 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9) if seg.size else -90
        sp = np.mean([rms_db(l['startSec'] + 0.1, l['endSec'] - 0.1) for l in L if l['endSec'] - l['startSec'] > 0.5])
        mus = [rms_db(a['endSec'] + 0.04, b['startSec'] - 0.04) for a, b in zip(L, L[1:]) if b['startSec'] - a['endSec'] > 0.25]
        mm = np.mean(mus) if mus else sp - 20
        # roblox-in-this-town skill targets: lively narrator 3.5-4.7 words/s, no pause > 0.8 s, median pitch 170-213 Hz
        W = e.get('words') or []
        nw = len(W) if W else sum(len(l.get('text', '').split()) for l in L)
        talk = sum(l['endSec'] - l['startSec'] for l in L)
        wps = nw / max(talk, 1e-3)
        wo = nw / dur  # overall words/s incl. pauses + montages
        if '--wps' in args:  # overall band, e.g. --wps 2.2,3.0 for the elii first-person style
            a_, b_ = map(float, args[args.index('--wps') + 1].split(','))
            rows.append(('pace', band_score(wo, a_, b_, 0.6), 5, f'{wo:.2f} words/s overall ({wps:.2f} in-line), longest pause {max(gaps) if gaps else 0:.2f}s'))
        else:
            rows.append(('pace', band_score(wps, 3.5, 4.7, 0.8), 5, f'{wps:.2f} words/s, longest pause {max(gaps) if gaps else 0:.2f}s'))
        if gaps and max(gaps) > 0.8:
            warn.append(f'pause {max(gaps):.2f}s > 0.8s')
        f0 = []
        for l in L:
            seg = pcm[int(l['startSec'] * 16000): int(l['endSec'] * 16000)]
            for i in range(0, seg.size - 640, 320):
                fr = seg[i:i + 640] - seg[i:i + 640].mean()
                if np.sqrt(np.mean(fr ** 2)) < 0.02: continue
                ac = np.correlate(fr, fr, 'full')[639:]
                lo_, hi_ = 16000 // 400, 16000 // 70
                k = lo_ + int(np.argmax(ac[lo_:hi_]))
                if ac[k] > 0.5 * ac[0]: f0.append(16000 / k)
        hz = float(np.median(f0)) if f0 else 0
        rows.append(('pitch', band_score(hz, 165, 215, 40), 5, f'narrator median f0 {hz:.0f} Hz (skill: 170-213)'))
        rows.append(('voice/music', band_score(sp - mm, 9, 30, 6), 5, f'speech {sp:.1f} dB vs music-only {mm:.1f} dB (+{sp-mm:.1f})'))

    tot_w = sum(r[2] for r in rows)
    score = sum(r[1] * r[2] for r in rows) / tot_w * 10
    print(f'\n=== SCORECARD {os.path.basename(path)} ===')
    for name, sc, w, det in rows:
        print(f'  {name:12s} {sc:5.1f}/10  (w{w:>2})  {det}')
    for h in warn:
        print(f'  [CHECK BY EYE] {h}')
    for h in hard:
        print(f'  [HARD FAIL] {h}')
    ok = score >= 85 and not hard
    print(f'  TOTAL {score:.1f}/100  ->  {"PASS" if ok else "FAIL"}\n')
    sys.exit(0 if ok else 1)

if __name__ == '__main__':
    main()
