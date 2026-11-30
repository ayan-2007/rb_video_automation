"""
Stage 4 Offline Sound Design & Procedural Multi-Layer Music Engine (Python + NumPy/SciPy).

Implements:
1. Full 16-SFX parameterized synthesis library:
   whoosh, pop, jump, impact, glitch, jumpscare_sting, coin, fail, click,
   riser, drone, bruh, title_card_slam, shrink, float, freeze (icy shimmer + 0.3s silence cut)
2. Seeded procedural multi-layer music synthesizer with 6 mood presets:
   spooky, tense, funny, sad, epic, mystery
   (chord pads + bass + swung velocity-varied arps + drums + motif lead +
    rule-reveal risers + twist bass drop)
3. Master audio mixer:
   - Places all processed dialogue WAV lines at exact timestamps
   - Ducks music smoothly by 8-12 dB under speech using an envelope follower
   - Layers punchy SFX cues
   - Exports stereo 48kHz WAV ready for FFmpeg final EBU R128 -14 LUFS loudnorm
"""

import json
import math
import os
import sys
import wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def lowpass(sig: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    nyq = 0.5 * SR
    norm = max(0.001, min(0.99, cutoff_hz / nyq))
    b, a = butter(order, norm, btype="low")
    return lfilter(b, a, sig)


def highpass(sig: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    nyq = 0.5 * SR
    norm = max(0.001, min(0.99, cutoff_hz / nyq))
    b, a = butter(order, norm, btype="high")
    return lfilter(b, a, sig)


def bandpass(sig: np.ndarray, lo_hz: float, hi_hz: float, order: int = 2) -> np.ndarray:
    nyq = 0.5 * SR
    lo = max(0.001, min(0.98, lo_hz / nyq))
    hi = max(lo + 0.005, min(0.99, hi_hz / nyq))
    b, a = butter(order, [lo, hi], btype="band")
    return lfilter(b, a, sig)


def read_wav_mono(path: str) -> np.ndarray:
    with wave.open(path, "rb") as wf:
        n_ch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    if sampwidth == 2:
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    elif sampwidth == 4:
        data = np.frombuffer(raw, dtype=np.int32).astype(np.float64) / 2147483648.0
    else:
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    if n_ch > 1:
        data = data.reshape(-1, n_ch).mean(axis=1)
    return data


def write_wav_stereo(path: str, stereo: np.ndarray):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(stereo, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


# =============================================================================
# 1. PARAMETERIZED SFX LIBRARY (16 EFFECTS)
# =============================================================================

def synth_sfx(sfx_type: str, rng: np.random.Generator, duration_override: float = None) -> np.ndarray:
    if sfx_type == "whoosh":
        dur = duration_override or 0.42
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        noise = rng.normal(0, 1, len(t))
        env = np.sin(np.pi * t / dur) ** 1.4
        # Sweeping filtered air + sub body
        sig = bandpass(noise, 320, 2600) * env * 0.7 + np.sin(2 * np.pi * (140 + 180 * t / dur) * t) * env * 0.25
        return sig

    if sfx_type == "pop":
        dur = duration_override or 0.14
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freq = 280 * np.exp(10.0 * t)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        env = np.exp(-32.0 * t)
        return np.sin(phase) * env * 0.9

    if sfx_type == "jump":
        dur = duration_override or 0.28
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freq = 220 + 620 * (t / dur) ** 0.75
        phase = 2 * np.pi * np.cumsum(freq) / SR
        env = np.exp(-6.5 * t) * (1 - np.exp(-120 * t))
        return (np.sin(phase) + 0.3 * np.sin(2 * phase)) * env * 0.75

    if sfx_type == "impact":
        dur = duration_override or 0.55
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sub_f = 135 * np.exp(-9.0 * t) + 36
        sub = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * np.exp(-5.5 * t)
        punch = lowpass(rng.normal(0, 1, len(t)), 1400) * np.exp(-26.0 * t)
        return np.tanh((sub * 1.1 + punch * 0.9) * 1.4) * 0.9

    if sfx_type == "title_card_slam":
        dur = duration_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sub_f = 155 * np.exp(-10.0 * t) + 42
        sub = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * np.exp(-4.5 * t)
        metallic = (np.sin(2 * np.pi * 620 * t) + 0.6 * np.sin(2 * np.pi * 930 * t)) * np.exp(-14.0 * t)
        crack = bandpass(rng.normal(0, 1, len(t)), 600, 4200) * np.exp(-32.0 * t)
        return np.tanh((sub * 1.2 + metallic * 0.45 + crack * 0.85) * 1.35) * 0.92

    if sfx_type == "glitch":
        dur = duration_override or 0.38
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0
        while pos < n:
            chunk = int(SR * rng.uniform(0.015, 0.045))
            end = min(n, pos + chunk)
            tt = np.arange(end - pos) / SR
            f = rng.choice([220, 440, 880, 1320, 1760, 620, 980])
            wave_seg = np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + rng.normal(0, 0.25, len(tt))
            out[pos:end] = wave_seg * rng.uniform(0.35, 0.9)
            pos = end
        t = np.linspace(0, dur, n, endpoint=False)
        return out * np.exp(-3.2 * t) * 0.72

    if sfx_type == "jumpscare_sting":
        dur = duration_override or 0.95
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        # Dissonant brass/string tritone cluster + sub hit
        freqs = [110.0, 155.56, 233.08, 466.16, 659.25]
        cluster = sum(np.tanh(2.5 * np.sin(2 * np.pi * f * t)) for f in freqs) / len(freqs)
        env = (1 - np.exp(-90 * t)) * np.exp(-2.8 * t)
        sub = np.sin(2 * np.pi * (85 * np.exp(-5 * t) + 38) * t) * np.exp(-3.5 * t)
        return np.tanh((cluster * 0.9 + sub * 0.8) * env * 1.6) * 0.88

    if sfx_type == "coin":
        dur = duration_override or 0.45
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        split = int(0.09 * SR)
        sig = np.zeros_like(t)
        sig[:split] = np.sin(2 * np.pi * 987.77 * t[:split]) * np.exp(-6 * t[:split])
        t2 = t[split:] - t[split]
        sig[split:] = (np.sin(2 * np.pi * 1318.51 * t2) + 0.35 * np.sin(2 * np.pi * 2637.0 * t2)) * np.exp(-7.5 * t2)
        return sig * 0.72

    if sfx_type == "fail":
        dur = duration_override or 0.72
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        # Comedic descending wah-wah trombone
        freq = np.where(t < 0.24, 311.1, np.where(t < 0.48, 293.66, 261.63 * np.exp(-0.55 * (t - 0.48))))
        phase = 2 * np.pi * np.cumsum(freq) / SR
        saw = 2.0 * ((phase / (2 * np.pi)) % 1.0) - 1.0
        sig = lowpass(saw, 1100) * (1 - np.exp(-60 * t)) * np.exp(-2.2 * t)
        return sig * 0.75

    if sfx_type == "click":
        dur = duration_override or 0.06
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        raw = (np.sin(2 * np.pi * 2200 * t) + 0.5 * rng.normal(0, 1, len(t))) * np.exp(-95 * t)
        peak = np.max(np.abs(raw)) or 1.0
        return (raw / peak) * 0.82

    if sfx_type == "riser":
        dur = duration_override or 1.15
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        prog = t / dur
        freq = 160 * (2.0 ** (2.6 * prog))
        phase = 2 * np.pi * np.cumsum(freq) / SR
        noise = bandpass(rng.normal(0, 1, len(t)), 500, 3800) * (prog ** 2)
        tone = np.sin(phase) * (prog ** 1.6)
        env = np.where(prog > 0.96, (1 - prog) / 0.04, 1.0)
        return (tone * 0.55 + noise * 0.45) * env * 0.78

    if sfx_type == "drone":
        dur = duration_override or 1.8
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * t / dur) ** 0.8
        sig = (
            np.sin(2 * np.pi * 55.0 * t) * 0.6
            + np.sin(2 * np.pi * 82.41 * t) * 0.35
            + np.sin(2 * np.pi * 110.5 * t) * 0.2
        )
        return lowpass(sig, 420) * env * 0.72

    if sfx_type == "bruh":
        dur = duration_override or 0.48
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        # Comedic low brassy "bruh" pitch drop + percussive rim knock
        freq = 128 * np.exp(-1.1 * t) + 64
        phase = 2 * np.pi * np.cumsum(freq) / SR
        formant = lowpass(np.tanh(2.4 * np.sin(phase)), 650)
        env = (1 - np.exp(-80 * t)) * np.exp(-3.8 * t)
        return formant * env * 0.88

    if sfx_type == "shrink":
        # Descending comedic-magical sweep
        dur = duration_override or 0.68
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freq = 1380 * np.exp(-3.2 * t) + 140
        wobble = 1.0 + 0.06 * np.sin(2 * np.pi * 24 * t)
        phase = 2 * np.pi * np.cumsum(freq * wobble) / SR
        env = (1 - np.exp(-80 * t)) * np.exp(-2.6 * t)
        return (np.sin(phase) + 0.35 * np.sin(2 * phase)) * env * 0.82

    if sfx_type == "float":
        # Rising sparkling magical chimes
        dur = duration_override or 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
        sig = np.zeros_like(t)
        for idx, hz in enumerate(notes):
            start = int(idx * 0.10 * SR)
            if start < len(t):
                tt = t[start:] - t[start]
                sig[start:] += np.sin(2 * np.pi * hz * tt) * np.exp(-5.0 * tt) * 0.42
        sweep_f = 340 * (2.0 ** (1.4 * t / dur))
        sig += np.sin(2 * np.pi * np.cumsum(sweep_f) / SR) * np.sin(np.pi * t / dur) * 0.25
        return sig * 0.82

    if sfx_type == "freeze":
        # High icy crystal shimmer followed by a crisp 0.3s silence cut handled in mixer
        dur = duration_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        chimes = (
            np.sin(2 * np.pi * 2400 * t)
            + 0.7 * np.sin(2 * np.pi * 3120 * t)
            + 0.5 * np.sin(2 * np.pi * 4180 * t)
        )
        shimmer = highpass(rng.normal(0, 1, len(t)), 5500) * 0.5
        env = (1 - np.exp(-120 * t)) * np.exp(-4.2 * t)
        return (chimes * 0.32 + shimmer * 0.45) * env * 0.85

    if sfx_type == "chime_magic":
        # Warm romantic/nostalgic harp & celesta rising shimmer
        dur = duration_override or 0.95
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]
        sig = np.zeros_like(t)
        for idx, hz in enumerate(notes):
            start = int(idx * 0.085 * SR)
            if start < len(t):
                tt = t[start:] - t[start]
                sig[start:] += (
                    np.sin(2 * np.pi * hz * tt) + 0.25 * np.sin(4 * np.pi * hz * tt)
                ) * np.exp(-4.5 * tt) * 0.34
        return sig * 0.85

    if sfx_type == "thunder":
        # Cozy comic low raincloud thunder rumble
        dur = duration_override or 0.92
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        noise = lowpass(rng.normal(0, 1, len(t)), 240)
        crack = bandpass(rng.normal(0, 1, len(t)), 300, 1600) * np.exp(-16 * t) * 0.45
        env = (1 - np.exp(-35 * t)) * np.exp(-2.6 * t) * (1.0 + 0.35 * np.sin(2 * np.pi * 7.5 * t))
        return np.tanh((noise * 1.4 + crack) * env * 1.3) * 0.82

    if sfx_type == "cell_grind":
        # Heavy stone jail wall sliding inward with metallic clank
        dur = duration_override or 0.82
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        rumble = lowpass(rng.normal(0, 1, len(t)), 320) * np.sin(np.pi * t / dur) ** 0.7
        scrape = bandpass(rng.normal(0, 1, len(t)), 420, 1450) * np.sin(np.pi * t / dur) * 0.42
        clank_t = max(0, int(0.68 * SR))
        sig = rumble * 0.95 + scrape
        if clank_t < len(t):
            tt = t[clank_t:] - t[clank_t]
            sig[clank_t:] += (
                np.sin(2 * np.pi * 165 * tt) + 0.5 * np.sin(2 * np.pi * 412 * tt)
            ) * np.exp(-18 * tt) * 0.75
        return np.tanh(sig * 1.2) * 0.85

    return synth_sfx("pop", rng)


# =============================================================================
# 2. PROCEDURAL MULTI-LAYER MUSIC SYNTHESIZER (6 MOOD PRESETS)
# =============================================================================

def synth_music_bed(total_sec: float, scenes: list, presets: dict, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n_samples = int(math.ceil(total_sec * SR))
    left = np.zeros(n_samples, dtype=np.float64)
    right = np.zeros(n_samples, dtype=np.float64)

    for sc in scenes:
        mood = sc["musicMood"]
        preset = presets.get(mood, presets["mystery"])
        start_s = float(sc["startSec"])
        end_s = float(sc["endSec"])
        dur_s = max(0.5, end_s - start_s)

        seg_n = int(round(dur_s * SR))
        s0 = int(round(start_s * SR))
        if s0 >= n_samples:
            continue
        seg_n = min(seg_n, n_samples - s0)
        if seg_n <= 0:
            continue

        bpm = preset["bpm"]
        step_sec = 60.0 / bpm / 4.0  # 16th-note grid
        bar_sec = 60.0 / bpm * 4.0
        root = preset["rootMidi"]
        scale = preset["scale"]
        prog = preset["progression"]
        swing = preset["swing"]

        seg_l = np.zeros(seg_n, dtype=np.float64)
        seg_r = np.zeros(seg_n, dtype=np.float64)

        def degree_to_midi(deg: int, octave_shift: int = 0) -> int:
            oct_off = deg // len(scale)
            idx = deg % len(scale)
            return root + scale[idx] + 12 * (oct_off + octave_shift)

        # LAYER 1: Scene-tailored harmonic bed (Rhodes for funny/mystery, tense strings for tense, eerie drone for spooky, soaring brass for epic!)
        n_bars = int(math.ceil(dur_s / bar_sec))
        for b in range(n_bars):
            chord = prog[b % len(prog)]
            b0 = int(b * bar_sec * SR)
            b1 = min(seg_n, int((b + 1) * bar_sec * SR))
            if b1 <= b0:
                continue
            tt = np.arange(b1 - b0) / SR
            pad_l = np.zeros_like(tt)
            pad_r = np.zeros_like(tt)
            if mood == "epic":
                # Triumphant warm brass/string swell
                env = np.minimum(1.0, tt / 0.18) * np.minimum(1.0, (tt[-1] - tt + 0.001) / 0.14)
                for idx_n, deg in enumerate(chord):
                    hz = midi_to_hz(degree_to_midi(deg, 0))
                    saw_l = 2.0 * (((hz * 0.996 * tt) % 1.0)) - 1.0
                    saw_r = 2.0 * (((hz * 1.004 * tt) % 1.0)) - 1.0
                    pad_l += lowpass(saw_l, 2600)
                    pad_r += lowpass(saw_r, 2600)
                scale_g = (preset["padGain"] * 1.45) / max(1, len(chord))
                seg_l[b0:b1] += pad_l * env * scale_g
                seg_r[b0:b1] += pad_r * env * scale_g
            elif mood == "tense":
                # Urgent pulsing suspense strings
                pulse = 0.65 + 0.35 * np.sin(2 * np.pi * (bpm / 30.0) * tt)
                env = np.minimum(1.0, tt / 0.10) * np.minimum(1.0, (tt[-1] - tt + 0.001) / 0.10) * pulse
                for deg in chord:
                    hz = midi_to_hz(degree_to_midi(deg, 0))
                    pad_l += np.tanh(1.8 * np.sin(2 * np.pi * (hz * 0.996) * tt))
                    pad_r += np.tanh(1.8 * np.sin(2 * np.pi * (hz * 1.004) * tt))
                scale_g = (preset["padGain"] * 1.35) / max(1, len(chord))
                seg_l[b0:b1] += lowpass(pad_l, 1600) * env * scale_g
                seg_r[b0:b1] += lowpass(pad_r, 1600) * env * scale_g
            elif mood == "spooky":
                # Hollow eerie dark organ / haunting drone
                env = np.minimum(1.0, tt / 0.25) * np.minimum(1.0, (tt[-1] - tt + 0.001) / 0.22)
                vib = 1.0 + 0.008 * np.sin(2 * np.pi * 5.2 * tt)
                for deg in chord:
                    hz = midi_to_hz(degree_to_midi(deg, -1))
                    pad_l += np.sin(2 * np.pi * hz * vib * tt) + 0.3 * np.sin(2 * np.pi * hz * 3.0 * tt)
                    pad_r += np.sin(2 * np.pi * (hz * 1.004) * vib * tt) + 0.3 * np.sin(2 * np.pi * hz * 3.0 * tt)
                scale_g = (preset["padGain"] * 1.4) / max(1, len(chord))
                seg_l[b0:b1] += lowpass(pad_l, 1100) * env * scale_g
                seg_r[b0:b1] += lowpass(pad_r, 1100) * env * scale_g
            elif mood in ("romantic", "nostalgic"):
                # Lush warm celesta + gentle heart-tugging acoustic string pad
                env = np.minimum(1.0, tt / 0.24) * np.minimum(1.0, (tt[-1] - tt + 0.001) / 0.22)
                for idx_n, deg in enumerate(chord):
                    hz = midi_to_hz(degree_to_midi(deg, 0))
                    vibrato = 1.0 + 0.003 * np.sin(2 * np.pi * 4.2 * tt + idx_n)
                    # Silky warm fundamental + airy octave bell shimmer
                    w_l = np.sin(2 * np.pi * (hz * 0.998) * vibrato * tt) + 0.22 * np.sin(4 * np.pi * hz * tt) * np.exp(-1.4 * tt)
                    w_r = np.sin(2 * np.pi * (hz * 1.002) * vibrato * tt) + 0.22 * np.sin(4 * np.pi * hz * tt) * np.exp(-1.4 * tt)
                    pad_l += w_l
                    pad_r += w_r
                scale_g = (preset["padGain"] * 1.42) / max(1, len(chord))
                seg_l[b0:b1] += lowpass(pad_l, 2400) * env * scale_g
                seg_r[b0:b1] += lowpass(pad_r, 2400) * env * scale_g
            else:
                # Warm Rhodes electric piano for funny / mystery / sad
                env = (1.0 - np.exp(-38.0 * tt)) * np.exp(-0.95 * tt) * np.minimum(1.0, (tt[-1] - tt + 0.001) / 0.14)
                for idx_n, deg in enumerate(chord):
                    hz = midi_to_hz(degree_to_midi(deg, 0))
                    tine = np.sin(2 * np.pi * hz * 3.0 * tt) * np.exp(-14.0 * tt) * 0.18
                    trem = 1.0 + 0.06 * np.sin(2 * np.pi * 4.5 * tt + idx_n)
                    pad_l += (np.sin(2 * np.pi * (hz * 0.998) * tt) + 0.28 * np.sin(4 * np.pi * hz * tt) + tine) * trem
                    pad_r += (np.sin(2 * np.pi * (hz * 1.002) * tt) + 0.28 * np.sin(4 * np.pi * hz * tt) + tine) * trem
                scale_g = (preset["padGain"] * 1.25) / max(1, len(chord))
                seg_l[b0:b1] += lowpass(pad_l, 2200) * env * scale_g
                seg_r[b0:b1] += lowpass(pad_r, 2200) * env * scale_g

        # LAYER 2, 3, 4, 5: 16th-note Bass, Swung Arpeggio, Drums, and Motif Lead
        n_steps = int(math.ceil(dur_s / step_sec))
        for st in range(n_steps):
            bar_idx = st // 16
            step_in_bar = st % 16
            chord = prog[bar_idx % len(prog)]

            # Apply swing to off-beat 16ths
            swing_off = (swing * step_sec) if (step_in_bar % 2 == 1) else 0.0
            t_pos = st * step_sec + swing_off
            idx0 = int(t_pos * SR)
            if idx0 >= seg_n:
                break

            vel = float(rng.uniform(0.78, 1.05))

            # LAYER 2: Punchy Bass on syncopated beats (0, 6, 8, 14)
            if step_in_bar in (0, 6, 8, 14):
                note_len = min(seg_n - idx0, int(step_sec * 2.2 * SR))
                tt = np.arange(note_len) / SR
                hz = midi_to_hz(degree_to_midi(chord[0], -1))
                bass = np.tanh(1.8 * np.sin(2 * np.pi * hz * tt) + 0.5 * np.sin(4 * np.pi * hz * tt))
                env = (1 - np.exp(-90 * tt)) * np.exp(-6.5 * tt)
                v = bass * env * preset["bassGain"] * vel
                seg_l[idx0 : idx0 + note_len] += v
                seg_r[idx0 : idx0 + note_len] += v

            # LAYER 3: Swung Arpeggio (8th or 16th steps with velocity variation)
            if step_in_bar % 2 == 0 or rng.random() < 0.45:
                note_len = min(seg_n - idx0, int(step_sec * 1.45 * SR))
                tt = np.arange(note_len) / SR
                deg = chord[(st + bar_idx) % len(chord)]
                hz = midi_to_hz(degree_to_midi(deg, 1))
                arp = (np.sin(2 * np.pi * hz * tt) + 0.35 * np.sin(4 * np.pi * hz * tt))
                env = (1 - np.exp(-140 * tt)) * np.exp(-11.0 * tt)
                pan = 0.32 if (st % 2 == 0) else 0.68
                v = arp * env * preset["arpGain"] * vel
                seg_l[idx0 : idx0 + note_len] += v * (1.0 - pan * 0.4)
                seg_r[idx0 : idx0 + note_len] += v * (0.6 + pan * 0.4)

            # LAYER 4: Synthesized Drums (Kick, Snare, Swung Hi-Hat)
            dg = preset["drumGain"]
            # Kick on 0, 8 (and 10 for tense/epic)
            if step_in_bar in (0, 8) or (mood in ("tense", "epic") and step_in_bar == 10):
                klen = min(seg_n - idx0, int(0.18 * SR))
                tt = np.arange(klen) / SR
                kf = 145 * np.exp(-26 * tt) + 46
                kick = np.sin(2 * np.pi * np.cumsum(kf) / SR) * np.exp(-14 * tt) * dg * 0.85 * vel
                seg_l[idx0 : idx0 + klen] += kick
                seg_r[idx0 : idx0 + klen] += kick
            # Snare on 4, 12
            if step_in_bar in (4, 12):
                slen = min(seg_n - idx0, int(0.14 * SR))
                tt = np.arange(slen) / SR
                sn = (bandpass(rng.normal(0, 1, slen), 900, 6000) * 0.7 + np.sin(2 * np.pi * 185 * tt) * 0.45) * np.exp(-24 * tt)
                sn *= dg * 0.52 * vel
                seg_l[idx0 : idx0 + slen] += sn
                seg_r[idx0 : idx0 + slen] += sn
            # Hi-hat
            hat_mod = max(1, 4 // max(1, preset["hihatDensity"]))
            if step_in_bar % hat_mod == 0:
                hlen = min(seg_n - idx0, int(0.05 * SR))
                tt = np.arange(hlen) / SR
                hat = highpass(rng.normal(0, 1, hlen), 6800) * np.exp(-65 * tt) * dg * 0.22 * vel
                seg_l[idx0 : idx0 + hlen] += hat * 0.85
                seg_r[idx0 : idx0 + hlen] += hat * 1.15

            # LAYER 5: Catchy Wooden Marimba / Kalimba Story Motif Lead
            if step_in_bar in (0, 3, 6, 10, 12, 14) and preset["leadGain"] > 0:
                llen = min(seg_n - idx0, int(step_sec * 2.4 * SR))
                tt = np.arange(llen) / SR
                motif_map = {0: 0, 3: 1, 6: 2, 10: 1, 12: 2, 14: 0}
                deg = chord[motif_map[step_in_bar] % len(chord)]
                hz = midi_to_hz(degree_to_midi(deg, 2))
                # Woody marimba harmonic (fundamental + 4th harmonic click)
                lead = (
                    np.sin(2 * np.pi * hz * tt) * np.exp(-9.5 * tt)
                    + 0.28 * np.sin(2 * np.pi * (hz * 4.0) * tt) * np.exp(-36.0 * tt)
                ) * (1 - np.exp(-160 * tt))
                v = lead * preset["leadGain"] * vel * 0.85
                seg_l[idx0 : idx0 + llen] += v * 1.08
                seg_r[idx0 : idx0 + llen] += v * 0.92

        # Crossfade edges cleanly (60ms)
        fade = min(int(0.06 * SR), seg_n // 4)
        if fade > 0:
            ramp = np.linspace(0, 1, fade)
            seg_l[:fade] *= ramp
            seg_r[:fade] *= ramp
            seg_l[-fade:] *= ramp[::-1]
            seg_r[-fade:] *= ramp[::-1]

        # Twist bass drop enhancement!
        if sc.get("phase") == "twist":
            drop_len = min(seg_n, int(0.75 * SR))
            tt = np.arange(drop_len) / SR
            df = 130 * np.exp(-4.5 * tt) + 38
            drop = np.sin(2 * np.pi * np.cumsum(df) / SR) * np.exp(-2.8 * tt) * 0.55
            seg_l[:drop_len] += drop
            seg_r[:drop_len] += drop

        left[s0 : s0 + seg_n] += seg_l
        right[s0 : s0 + seg_n] += seg_r

    return np.stack([left, right], axis=1)


# =============================================================================
# 3. MASTER MIXER (DIALOGUE + DUCKED MUSIC + SFX + FREEZE SILENCE CUT)
# =============================================================================

def mix_episode(spec_path: str, out_wav: str):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    total_sec = float(spec["totalDurationSec"])
    n_samples = int(math.ceil(total_sec * SR))
    seed = int(spec.get("seed", 42071))
    rng = np.random.default_rng(seed)

    # 1. Dialogue track
    dialogue = np.zeros(n_samples, dtype=np.float64)
    speech_mask = np.zeros(n_samples, dtype=np.float64)

    for line in spec["dialogueLines"]:
        wav_path = line["audioFile"]
        if not os.path.exists(wav_path):
            continue
        samples = read_wav_mono(wav_path)
        s0 = int(round(float(line["startSec"]) * SR))
        s1 = min(n_samples, s0 + len(samples))
        if s1 > s0:
            dialogue[s0:s1] += samples[: s1 - s0]
            # Mark active speech region for smooth music ducking
            pad_pre = max(0, s0 - int(0.06 * SR))
            pad_post = min(n_samples, s1 + int(0.18 * SR))
            speech_mask[pad_pre:pad_post] = 1.0

    # Smooth ducking envelope (8-12 dB attenuation under speech)
    win = int(0.14 * SR)
    kernel = np.ones(win) / win
    smooth_speech = np.convolve(speech_mask, kernel, mode="same")
    smooth_speech = np.clip(smooth_speech, 0.0, 1.0)

    base_music_lin = 10.0 ** (float(spec["mixConfig"]["musicBaseGainDb"]) / 20.0)
    duck_lin = 10.0 ** (float(spec["mixConfig"]["musicDuckDb"]) / 20.0)
    music_gain_curve = base_music_lin * (1.0 - smooth_speech * (1.0 - duck_lin))

    # 2. Procedural music bed
    music = synth_music_bed(total_sec, spec["scenes"], spec["musicPresets"], seed)
    music[:, 0] *= music_gain_curve
    music[:, 1] *= music_gain_curve

    # 3. SFX track + optional freeze 0.3s silence cut
    sfx_l = np.zeros(n_samples, dtype=np.float64)
    sfx_r = np.zeros(n_samples, dtype=np.float64)
    sfx_base_lin = 10.0 ** (float(spec["mixConfig"]["sfxBaseGainDb"]) / 20.0)

    freeze_cuts = []
    for cue in spec["sfxCues"]:
        c_type = cue["type"]
        c_time = float(cue["timeSec"])
        c_gain = float(cue.get("gain", 1.0)) * sfx_base_lin
        sig = synth_sfx(c_type, rng) * c_gain
        s0 = int(round(c_time * SR))
        s1 = min(n_samples, s0 + len(sig))
        if s1 > s0:
            sfx_l[s0:s1] += sig[: s1 - s0]
            sfx_r[s0:s1] += sig[: s1 - s0]
        if c_type == "freeze":
            freeze_cuts.append(c_time + 0.35)

    # Apply brief 0.28s music dip right after freeze shimmer (keeping under 0.4s max silence gap!)
    for cut_t in freeze_cuts:
        c0 = int(round(cut_t * SR))
        c1 = min(n_samples, c0 + int(0.28 * SR))
        if c1 > c0:
            music[c0:c1, :] *= 0.08

    # Optional intro sting SFX only if brand sting is enabled (disabled when video starts directly in 3D!)
    if spec.get("useIntroSting", False):
        sting_whoosh = synth_sfx("whoosh", rng, 0.55) * sfx_base_lin * 0.9
        w0 = int(0.05 * SR)
        sfx_l[w0 : w0 + len(sting_whoosh)] += sting_whoosh
        sfx_r[w0 : w0 + len(sting_whoosh)] += sting_whoosh

    # Combine master stereo (dialogue centered & dominant)
    master = np.zeros((n_samples, 2), dtype=np.float64)
    master[:, 0] = dialogue * 1.05 + music[:, 0] + sfx_l
    master[:, 1] = dialogue * 1.05 + music[:, 1] + sfx_r

    # Soft brickwall safety limiter before FFmpeg final loudnorm
    peak = np.max(np.abs(master))
    if peak > 0.92:
        master = np.tanh(master * (0.92 / peak) * 1.15) * 0.92

    write_wav_stereo(out_wav, master)
    print(f"[audio-mix] Rendered {out_wav} ({total_sec:.2f}s, {len(spec['sfxCues'])} SFX cues)")


if __name__ == "__main__":
    mix_episode(sys.argv[1], sys.argv[2])
