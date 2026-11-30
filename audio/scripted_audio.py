"""
Scripted 4-Episode Audio Engine (Python + NumPy/SciPy):
1. Complete 55+ bespoke SFX synthesis engine (high-detail acoustic/FM/noise modeling)
2. Bright, high-energy, emotionally nuanced multi-mood procedural soundtrack engine
   (22 bespoke story moods: sparkling celesta/piano/strings, brisk high-speed playful
   marimba/pizzicato/arcade beats, poignant solo cello, music box, warm orchestral swell)
3. Envelope-following speech ducking (-10 dB under dialogue), subtle stereo width,
   soft limiting, and 48kHz stereo WAV export ready for two-pass EBU R128 loudnorm
4. Per-character 30fps phoneme lip-sync generator (every speaking character animates
   independently, including simultaneous unison dialogue!)
"""

import json
import math
import os
import sys
import wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def lowpass(sig: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    if len(sig) < 16:
        return sig
    norm = max(0.001, min(0.985, cutoff / (0.5 * SR)))
    b, a = butter(order, norm, btype="low")
    return lfilter(b, a, sig)


def highpass(sig: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    if len(sig) < 16:
        return sig
    norm = max(0.001, min(0.985, cutoff / (0.5 * SR)))
    b, a = butter(order, norm, btype="high")
    return lfilter(b, a, sig)


def bandpass(sig: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    if len(sig) < 16:
        return sig
    lo_n = max(0.001, min(0.97, lo / (0.5 * SR)))
    hi_n = max(lo_n + 0.005, min(0.985, hi / (0.5 * SR)))
    b, a = butter(order, [lo_n, hi_n], btype="band")
    return lfilter(b, a, sig)


def read_wav_mono(path: str) -> np.ndarray:
    with wave.open(path, "rb") as wf:
        nch = wf.getnchannels()
        sw = wf.getsampwidth()
        raw = wf.readframes(wf.getnframes())
    if sw == 2:
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    elif sw == 4:
        data = np.frombuffer(raw, dtype=np.int32).astype(np.float64) / 2147483648.0
    else:
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return data


def write_wav_stereo(path: str, stereo: np.ndarray):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(stereo, -0.97, 0.97)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def bell_tone(t: np.ndarray, f0: float, decay: float = 5.0) -> np.ndarray:
    """Crystalline celesta/chime FM bell tone."""
    sig = (
        0.55 * np.sin(2 * np.pi * f0 * t) * np.exp(-decay * t)
        + 0.25 * np.sin(2 * np.pi * f0 * 2.0 * t) * np.exp(-decay * 1.4 * t)
        + 0.14 * np.sin(2 * np.pi * f0 * 3.01 * t) * np.exp(-decay * 2.2 * t)
        + 0.08 * np.sin(2 * np.pi * f0 * 5.42 * t) * np.exp(-decay * 3.8 * t)
    )
    attack = 1.0 - np.exp(-320.0 * t)
    return sig * attack


def piano_tone(t: np.ndarray, f0: float, decay: float = 2.6, bright: float = 1.0) -> np.ndarray:
    """Warm felt-piano harmonic note with soft hammer attack."""
    sig = (
        0.58 * np.sin(2 * np.pi * f0 * t) * np.exp(-decay * 0.85 * t)
        + 0.28 * np.sin(2 * np.pi * f0 * 2.002 * t) * np.exp(-decay * 1.3 * t)
        + 0.12 * bright * np.sin(2 * np.pi * f0 * 3.005 * t) * np.exp(-decay * 2.0 * t)
        + 0.06 * bright * np.sin(2 * np.pi * f0 * 4.01 * t) * np.exp(-decay * 2.9 * t)
    )
    attack = 1.0 - np.exp(-160.0 * t)
    return sig * attack


def pizz_tone(t: np.ndarray, f0: float) -> np.ndarray:
    """Crisp playful plucked string / marimba pop."""
    sig = (
        0.65 * np.sin(2 * np.pi * f0 * t) * np.exp(-13.0 * t)
        + 0.25 * np.sin(2 * np.pi * f0 * 2.0 * t) * np.exp(-22.0 * t)
        + 0.12 * np.sin(2 * np.pi * f0 * 3.0 * t) * np.exp(-35.0 * t)
    )
    return sig * (1.0 - np.exp(-420.0 * t))


def synth_sfx(name: str, rng: np.random.Generator, dur_override=None, pitch: float = 1.0, count: int = 8, step: float = 0.06) -> np.ndarray:
    p = max(0.35, min(2.5, float(pitch)))

    if name == "riser":
        dur = dur_override or 0.80
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        u = t / dur
        f = (220.0 + 1350.0 * (u ** 2.3)) * p
        ph = 2 * np.pi * np.cumsum(f) / SR
        noise = bandpass(rng.normal(0, 1, len(t)), 700, 5200) * (u ** 2.1)
        tone = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * (u ** 1.7)
        return (tone * 0.50 + noise * 0.40) * (1.0 - np.exp(-20 * t)) * 0.85

    if name in ("title_card_slam", "slam"):
        dur = dur_override or 0.62
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sub_f = (165.0 * np.exp(-11.0 * t) + 46.0) * p
        sub = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * np.exp(-5.0 * t)
        ring = bell_tone(t, 660.0 * p, 9.0) * 0.45
        crack = bandpass(rng.normal(0, 1, len(t)), 650, 4800) * np.exp(-30.0 * t)
        return np.tanh((sub * 1.15 + ring + crack * 0.85) * 1.3) * 0.90

    if name in ("whip", "whoosh"):
        dur = dur_override or 0.34
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * t / dur) ** 1.3
        noise = bandpass(rng.normal(0, 1, len(t)), 450 * p, 3400 * p)
        sw = np.sin(2 * np.pi * np.cumsum((180 + 420 * (t / dur)) * p) / SR)
        return (noise * 0.68 + sw * 0.25) * env * 0.85

    if name in ("whoosh_down", "swoosh_up"):
        dur = dur_override or 0.38
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        u = t / dur
        env = np.sin(np.pi * u) ** 1.2
        f = (920 - 680 * u) * p if name == "whoosh_down" else (240 + 780 * u) * p
        sw = np.sin(2 * np.pi * np.cumsum(f) / SR)
        noise = bandpass(rng.normal(0, 1, len(t)), 500, 3600)
        return (sw * 0.48 + noise * 0.45) * env * 0.85

    if name == "zoom_punch":
        dur = dur_override or 0.36
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (140 + 680 * (t / dur) ** 1.6) * p
        sw = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur)
        thump = np.sin(2 * np.pi * 88 * t) * np.exp(-14 * np.abs(t - dur * 0.72))
        return np.tanh((sw * 0.6 + thump * 0.9) * 1.2) * 0.85

    if name == "rewind":
        dur = dur_override or 0.35
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        u = t / dur
        f = (1600 - 1150 * u + 220 * np.sin(2 * np.pi * 24 * t)) * p
        sw = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u)
        noise = bandpass(rng.normal(0, 1, len(t)), 900, 4600) * np.sin(np.pi * u)
        return (sw * 0.45 + noise * 0.42) * 0.85

    if name in ("tick", "clock_tick"):
        dur = dur_override or 0.09
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        click = (np.sin(2 * np.pi * 1950 * p * t) + 0.6 * np.sin(2 * np.pi * 3400 * p * t)) * np.exp(-85 * t)
        wood = bandpass(rng.normal(0, 1, len(t)), 1400, 4200) * np.exp(-110 * t)
        return (click * 0.6 + wood * 0.5) * 0.85

    if name == "tick_bed":
        dur = dur_override or 4.0
        n = int(SR * dur)
        out = np.zeros(n)
        interval = 0.45
        pos = 0.05
        idx = 0
        while pos < dur - 0.1:
            tk = synth_sfx("clock_tick", rng, pitch=1.08 if idx % 2 == 0 else 0.92)
            s = int(pos * SR)
            e = min(n, s + len(tk))
            out[s:e] += tk[: e - s] * 0.55
            pos += interval
            idx += 1
        return out

    if name in ("wind", "wind_soft"):
        dur = dur_override or 3.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        n = rng.normal(0, 1, len(t))
        w = bandpass(n, 220, 950 if name == "wind" else 680)
        mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.45 * t + 0.7)
        fade = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.25)
        return w * mod * fade * (0.35 if name == "wind" else 0.22)

    if name in ("footsteps", "footsteps_slow", "footsteps_run", "footsteps_soft"):
        dur = dur_override or 2.0
        n = int(SR * dur)
        out = np.zeros(n)
        step_dt = 0.34 if name == "footsteps" else (0.55 if name == "footsteps_slow" else (0.19 if name == "footsteps_run" else 0.30))
        gain_mul = 0.35 if name == "footsteps_soft" else 0.65
        pos = 0.06
        while pos < dur - 0.08:
            st = np.linspace(0, 0.09, int(SR * 0.09), endpoint=False)
            thud = np.sin(2 * np.pi * (110 + 30 * rng.random()) * st) * np.exp(-42 * st)
            grit = bandpass(rng.normal(0, 1, len(st)), 600, 2600) * np.exp(-65 * st)
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(st))
            out[s_i:e_i] += (thud * 0.55 + grit * 0.45)[: e_i - s_i] * gain_mul
            pos += step_dt * (0.94 + 0.12 * rng.random())
        return out

    if name == "arcade":
        dur = dur_override or 6.0
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0.08
        notes = [523, 659, 784, 1046, 880, 1175, 1318]
        while pos < dur - 0.15:
            b_dur = 0.07
            bt = np.linspace(0, b_dur, int(SR * b_dur), endpoint=False)
            f = rng.choice(notes) * p
            bleep = np.sign(np.sin(2 * np.pi * f * bt)) * 0.22 * np.exp(-18 * bt)
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(bt))
            out[s_i:e_i] += bleep[: e_i - s_i]
            pos += 0.14 + 0.18 * rng.random()
        return lowpass(out, 4200)

    if name == "button_mash":
        dur = dur_override or 2.2
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0.05
        while pos < dur - 0.06:
            bt = np.linspace(0, 0.04, int(SR * 0.04), endpoint=False)
            clk = bandpass(rng.normal(0, 1, len(bt)), 1800, 5600) * np.exp(-120 * bt)
            blip = np.sin(2 * np.pi * rng.choice([880, 1046, 1318]) * bt) * np.exp(-45 * bt) * 0.25
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(bt))
            out[s_i:e_i] += (clk * 0.55 + blip)[: e_i - s_i]
            pos += 0.10 + 0.07 * rng.random()
        return out * 0.7

    if name == "watch_alarm":
        dur = dur_override or 0.72
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        beeps = ((t % 0.16) < 0.09).astype(np.float64)
        tone = (np.sin(2 * np.pi * 2480 * p * t) + 0.4 * np.sin(2 * np.pi * 4960 * p * t)) * beeps
        return tone * 0.55 * (1.0 - np.exp(-60 * t))

    if name == "gong":
        dur = dur_override or 2.2
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freqs = [110, 168, 241, 319, 462, 625]
        sig = np.zeros_like(t)
        for i, f in enumerate(freqs):
            sig += np.sin(2 * np.pi * f * p * t) * np.exp(-(1.3 + i * 0.45) * t) / (1 + i * 0.45)
        hit = lowpass(rng.normal(0, 1, len(t)), 1600) * np.exp(-28 * t) * 0.5
        return np.tanh((sig * 0.8 + hit) * 1.2) * 0.85

    if name == "chime_seq":
        cnt = int(count)
        st = float(step)
        dur = cnt * st + 0.75
        n = int(SR * dur)
        out = np.zeros(n)
        scale = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98]
        for i in range(cnt):
            s_i = int(i * st * SR)
            nt = np.linspace(0, 0.65, int(SR * 0.65), endpoint=False)
            f0 = midi_to_hz(scale[i % len(scale)]) * p
            tone = bell_tone(nt, f0, 6.2) * 0.45
            e_i = min(n, s_i + len(tone))
            out[s_i:e_i] += tone[: e_i - s_i]
        return np.tanh(out * 1.1) * 0.85

    if name == "static":
        dur = dur_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        n = bandpass(rng.normal(0, 1, len(t)), 900, 7200)
        env = np.exp(-3.5 * t) * (1.0 - np.exp(-150 * t))
        return n * env * 0.55

    if name == "bar_clank":
        dur = dur_override or 0.45
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        m = bell_tone(t, 420 * p, 9.5) + bell_tone(t, 615 * p, 12.0) * 0.6
        hit = bandpass(rng.normal(0, 1, len(t)), 900, 4200) * np.exp(-45 * t)
        return np.tanh((m * 0.7 + hit * 0.6) * 1.3) * 0.82

    if name == "glitch":
        dur = dur_override or 0.34
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0
        while pos < n:
            ch = int(SR * rng.uniform(0.014, 0.04))
            end = min(n, pos + ch)
            tt = np.arange(end - pos) / SR
            f = rng.choice([330, 520, 880, 1320, 1760]) * p
            out[pos:end] = np.sign(np.sin(2 * np.pi * f * tt)) * 0.38 + rng.normal(0, 0.16, end - pos)
            pos = end
        return out * np.exp(-3.2 * np.linspace(0, 1, n)) * 0.8

    if name in ("metal_hum", "lamp_hum"):
        dur = dur_override or 4.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 120.0 if name == "lamp_hum" else 164.0
        sig = (
            0.5 * np.sin(2 * np.pi * f0 * t)
            + 0.25 * np.sin(2 * np.pi * f0 * 2.0 * t)
            + 0.12 * np.sin(2 * np.pi * f0 * 3.0 * t)
        ) * (0.85 + 0.15 * np.sin(2 * np.pi * 2.5 * t))
        fade = np.minimum(1.0, t / 0.2) * np.minimum(1.0, (dur - t) / 0.2)
        return sig * fade * 0.22

    if name == "bar_rattle":
        dur = dur_override or 0.72
        n = int(SR * dur)
        out = np.zeros(n)
        for off in [0.0, 0.16, 0.31, 0.48]:
            s_i = int(off * SR)
            ck = synth_sfx("bar_clank", rng, dur_override=0.22, pitch=0.9 + 0.25 * rng.random())
            e_i = min(n, s_i + len(ck))
            out[s_i:e_i] += ck[: e_i - s_i] * 0.65
        return out

    if name == "door_creak":
        dur = dur_override or 0.58
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (260 + 180 * np.sin(2 * np.pi * 4.5 * t) + 120 * (t / dur)) * p
        ph = 2 * np.pi * np.cumsum(f) / SR
        sig = bandpass(np.sin(ph) + 0.6 * np.sin(2.03 * ph) + 0.35 * np.sin(3.07 * ph), 320, 2200)
        return sig * np.sin(np.pi * t / dur) * 0.48

    if name == "barrier_thud":
        dur = dur_override or 0.42
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sub = np.sin(2 * np.pi * np.cumsum(115 * np.exp(-9 * t) + 45) / SR) * np.exp(-7 * t)
        shimmer = bell_tone(t, 980 * p, 12.0) * 0.45
        return np.tanh((sub * 0.85 + shimmer) * 1.2) * 0.85

    if name == "church_bell":
        dur = dur_override or 2.8
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return (bell_tone(t, 293.66 * p, 1.3) + 0.45 * bell_tone(t, 587.33 * p, 1.8)) * 0.72

    if name == "heartbeat":
        dur = dur_override or 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        b1 = np.sin(2 * np.pi * 62 * t) * np.exp(-18 * t)
        t2 = np.maximum(0.0, t - 0.26)
        b2 = (t >= 0.26) * np.sin(2 * np.pi * 54 * t2) * np.exp(-20 * t2) * 0.78
        return (b1 + b2) * 0.95

    if name == "cloth":
        dur = dur_override or 0.35
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return bandpass(rng.normal(0, 1, len(t)), 500, 2400) * np.sin(np.pi * t / dur) * 0.38

    if name == "candle_pop":
        dur = dur_override or 0.28
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        pop = np.sin(2 * np.pi * (420 + 780 * np.exp(-35 * t)) * t) * np.exp(-42 * t)
        chime = bell_tone(t, 1175 * p, 10.0) * 0.45
        puff = bandpass(rng.normal(0, 1, len(t)), 800, 3800) * np.exp(-24 * t) * 0.35
        return (pop * 0.45 + chime + puff) * 0.8

    if name == "warm_glow":
        dur = dur_override or 1.4
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * t / dur) ** 0.8
        sig = sum(bell_tone(t, midi_to_hz(m) * p, 2.0) for m in [72, 76, 79, 84]) / 3.2
        return sig * env * 0.75

    if name == "breath_blow":
        dur = dur_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * (t / dur) ** 0.75) ** 1.3
        air = bandpass(rng.normal(0, 1, len(t)), 520, 2900)
        return air * env * 0.62

    if name == "bell_cluster":
        dur = dur_override or 1.8
        n = int(SR * dur)
        out = np.zeros(n)
        notes = [76, 79, 83, 86, 88, 91, 95, 98]
        for i, m in enumerate(notes):
            s_i = int(i * 0.075 * SR)
            nt = np.linspace(0, 1.15, int(SR * 1.15), endpoint=False)
            tone = bell_tone(nt, midi_to_hz(m) * p, 3.2) * 0.34
            e_i = min(n, s_i + len(tone))
            out[s_i:e_i] += tone[: e_i - s_i]
        return np.tanh(out * 1.1) * 0.85

    if name == "sparkle_up":
        dur = dur_override or 1.25
        n = int(SR * dur)
        out = np.zeros(n)
        for i in range(10):
            s_i = int(i * 0.085 * SR)
            nt = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
            f0 = midi_to_hz(79 + i * 2) * p
            tone = bell_tone(nt, f0, 8.5) * 0.28
            e_i = min(n, s_i + len(tone))
            out[s_i:e_i] += tone[: e_i - s_i]
        return out * 0.85

    if name == "shimmer_flash":
        dur = dur_override or 0.48
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        tone = (bell_tone(t, 1318 * p, 6.0) + bell_tone(t, 1760 * p, 7.0)) * 0.45
        air = bandpass(rng.normal(0, 1, len(t)), 2400, 8500) * np.exp(-9 * t) * 0.35
        return (tone + air) * 0.78

    if name in ("bell_note", "soft_bell", "warm_chime"):
        dur = dur_override or 1.5
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 880.0 * p if name == "warm_chime" else (784.0 * p if name == "soft_bell" else 659.25 * p)
        return (bell_tone(t, f0, 2.4) + 0.35 * bell_tone(t, f0 * 1.5, 3.0)) * 0.75

    if name == "icy_shimmer":
        dur = dur_override or 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freqs = [1568, 2093, 2637, 3136, 3520]
        sh = sum(np.sin(2 * np.pi * f * p * t) * np.exp(-(3.2 + 0.7 * i) * t) for i, f in enumerate(freqs)) / 4.2
        frost = bandpass(rng.normal(0, 1, len(t)), 3200, 9600) * np.exp(-7.5 * t) * 0.42
        return (sh * 0.65 + frost) * (1.0 - np.exp(-140 * t)) * 0.88

    if name == "box_rattle":
        dur = dur_override or 0.48
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        pulses = sum(np.exp(-60 * np.abs(t - c)) for c in [0.08, 0.20, 0.34])
        return bandpass(rng.normal(0, 1, len(t)), 400, 1800) * pulses * 0.55

    if name == "dun":
        dur = dur_override or 0.58
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 146.83 * p
        sig = (
            np.sin(2 * np.pi * f0 * t)
            + 0.6 * np.sin(2 * np.pi * f0 * 1.5 * t)
            + 0.45 * np.sin(2 * np.pi * f0 * 2.0 * t)
            + 0.3 * np.sin(2 * np.pi * f0 * 3.0 * t)
        ) * np.exp(-5.5 * t) * (1.0 - np.exp(-180 * t))
        return np.tanh(sig * 1.25) * 0.78

    if name in ("thud_soft", "thump_soft"):
        dur = dur_override or 0.25
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return np.sin(2 * np.pi * np.cumsum(120 * np.exp(-14 * t) + 52) / SR) * np.exp(-12 * t) * 0.8

    if name == "bell_jingle":
        dur = dur_override or 0.65
        n = int(SR * dur)
        out = np.zeros(n)
        for i, f in enumerate([1760, 2093, 2637, 2349]):
            s_i = int(i * 0.08 * SR)
            nt = np.linspace(0, 0.35, int(SR * 0.35), endpoint=False)
            e_i = min(n, s_i + len(nt))
            out[s_i:e_i] += bell_tone(nt, f * p, 9.5)[: e_i - s_i] * 0.38
        return out

    if name == "wobble":
        dur = dur_override or 0.45
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (320 + 95 * np.sin(2 * np.pi * 14 * t)) * p
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) * 0.55

    if name == "cake_slide":
        dur = dur_override or 0.45
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (620 - 340 * (t / dur)) * p
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bandpass(rng.normal(0, 1, len(t)), 700, 2600) * 0.35) * np.sin(np.pi * t / dur) * 0.7

    if name == "slide_whoosh":
        dur = dur_override or 0.32
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (360 + 980 * np.sin(np.pi * t / dur)) * p
        sw = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.45
        air = bandpass(rng.normal(0, 1, len(t)), 800, 4200) * 0.45
        return (sw + air) * np.sin(np.pi * t / dur) * 0.85

    if name == "ding":
        dur = dur_override or 0.72
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return (bell_tone(t, 1318.5 * p, 5.2) + 0.5 * bell_tone(t, 1975.5 * p, 6.2)) * 0.78

    if name in ("unfreeze_pop", "pop"):
        dur = dur_override or 0.16
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (260 * np.exp(11.5 * t)) * p
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-26 * t) * 0.88

    if name == "typewriter":
        dur = dur_override or 1.0
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0.02
        while pos < dur - 0.03:
            ct = np.linspace(0, 0.025, int(SR * 0.025), endpoint=False)
            clk = bandpass(rng.normal(0, 1, len(ct)), 2200, 7500) * np.exp(-160 * ct)
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(ct))
            out[s_i:e_i] += clk[: e_i - s_i] * 0.65
            pos += 1.0 / 24.0
        return out

    if name == "plank_slide":
        dur = dur_override or 0.9
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        scrape = bandpass(rng.normal(0, 1, len(t)), 280, 1450)
        mod = 0.65 + 0.35 * np.sin(2 * np.pi * 6.5 * t)
        return scrape * mod * np.sin(np.pi * t / dur) * 0.55

    if name == "boop":
        dur = dur_override or 0.15
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (520 + 260 * (t / dur)) * p
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-18 * t) * (1.0 - np.exp(-220 * t)) * 0.78

    if name == "float_chime":
        dur = dur_override or 0.75
        n = int(SR * dur)
        out = np.zeros(n)
        for i, m in enumerate([76, 80, 83, 88]):
            s_i = int(i * 0.07 * SR)
            nt = np.linspace(0, 0.48, int(SR * 0.48), endpoint=False)
            e_i = min(n, s_i + len(nt))
            out[s_i:e_i] += bell_tone(nt, midi_to_hz(m) * p, 6.0)[: e_i - s_i] * 0.38
        return out

    if name == "birds":
        dur = dur_override or 5.0
        n = int(SR * dur)
        out = np.zeros(n)
        pos = 0.25
        while pos < dur - 0.3:
            ct = np.linspace(0, 0.14, int(SR * 0.14), endpoint=False)
            base_f = 2400 + 1200 * rng.random()
            f = base_f + 750 * np.sin(2 * np.pi * 16 * ct)
            chirp = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * ct / 0.14) ** 1.5
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(ct))
            out[s_i:e_i] += chirp[: e_i - s_i] * 0.24
            pos += 0.75 + 0.9 * rng.random()
        return out

    if name == "rimshot":
        dur = dur_override or 0.55
        n = int(SR * dur)
        out = np.zeros(n)
        for off, f, g in [(0.0, 220, 0.7), (0.14, 185, 0.65)]:
            s_i = int(off * SR)
            dt = np.linspace(0, 0.12, int(SR * 0.12), endpoint=False)
            sn = (np.sin(2 * np.pi * f * dt) * np.exp(-26 * dt) + bandpass(rng.normal(0, 1, len(dt)), 1200, 6000) * np.exp(-32 * dt) * 0.6) * g
            out[s_i : s_i + len(dt)] += sn
        s_i = int(0.28 * SR)
        ct = np.linspace(0, 0.26, int(SR * 0.26), endpoint=False)
        cym = highpass(rng.normal(0, 1, len(ct)), 4500) * np.exp(-9 * ct) * 0.45
        e_i = min(n, s_i + len(ct))
        out[s_i:e_i] += cym[: e_i - s_i]
        return out * 0.85

    if name == "boing":
        dur = dur_override or 0.42
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (190 + 360 * (1.0 - np.exp(-8 * t)) + 75 * np.sin(2 * np.pi * 18 * t)) * p
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-5.2 * t) * 0.85

    if name == "string_sting":
        dur = dur_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sig = (
            np.sin(2 * np.pi * 622.25 * p * t)
            + 0.8 * np.sin(2 * np.pi * 659.25 * p * t)
            + 0.5 * np.sin(2 * np.pi * 1244.5 * p * t)
        ) * np.exp(-4.2 * t) * (1.0 - np.exp(-120 * t))
        return np.tanh(sig * 0.8) * 0.72

    if name == "bench_creak":
        dur = dur_override or 0.55
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (150 + 45 * np.sin(2 * np.pi * 7 * t)) * p
        return bandpass(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 180, 950) * np.sin(np.pi * t / dur) * 0.42

    if name == "dust_puff":
        dur = dur_override or 0.35
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return lowpass(rng.normal(0, 1, len(t)), 900) * np.exp(-9 * t) * (1.0 - np.exp(-90 * t)) * 0.48

    if name == "rope_pull":
        dur = dur_override or 0.32
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return bandpass(rng.normal(0, 1, len(t)), 550, 2100) * np.sin(np.pi * t / dur) ** 1.4 * 0.45

    if name == "release":
        dur = dur_override or 1.4
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * t / dur) ** 0.7
        chord = sum(piano_tone(t, midi_to_hz(m) * p, 1.8) for m in [60, 64, 67, 72, 76]) / 3.8
        return chord * env * 0.82

    if name == "tear_chime":
        dur = dur_override or 0.55
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return bell_tone(t, 1567.98 * p, 7.5) * 0.65

    if name in ("wind_chime", "wind_chime_bed"):
        dur = dur_override or 2.6
        n = int(SR * dur)
        out = np.zeros(n)
        pent = [81, 84, 86, 88, 91, 93, 96]
        pos = 0.08
        while pos < dur - 0.5:
            nt = np.linspace(0, 0.9, int(SR * 0.9), endpoint=False)
            f0 = midi_to_hz(rng.choice(pent)) * p
            s_i = int(pos * SR)
            e_i = min(n, s_i + len(nt))
            out[s_i:e_i] += bell_tone(nt, f0, 4.2)[: e_i - s_i] * 0.26
            pos += 0.24 + 0.32 * rng.random()
        return out

    if name == "quiet_sob":
        dur = dur_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.sin(np.pi * t / dur) ** 1.6 * (0.6 + 0.4 * np.sin(2 * np.pi * 6.5 * t))
        air = bandpass(rng.normal(0, 1, len(t)), 650, 2100) * 0.35
        tone = np.sin(2 * np.pi * (460 - 70 * (t / dur)) * t) * 0.16
        return (air + tone) * env * 0.55

    if name == "sticky_stretch":
        dur = dur_override or 0.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (165 + 480 * (t / dur) ** 1.4 + 35 * np.sin(2 * np.pi * 22 * t)) * p
        sig = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.45 * np.sin(4 * np.pi * np.cumsum(f) / SR)
        return lowpass(sig, 1800) * np.sin(np.pi * t / dur) * 0.68

    if name == "record_stop":
        dur = dur_override or 0.35
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = (920 * np.exp(-6.5 * t) + 85) * p
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.65 + bandpass(rng.normal(0, 1, len(t)), 900, 3200) * 0.25) * np.exp(-3.5 * t) * 0.78

    if name == "fail_sting":
        dur = dur_override or 0.55
        n = int(SR * dur)
        out = np.zeros(n)
        for idx, f in enumerate([392.0, 349.2]):
            s_i = int(idx * 0.22 * SR)
            nt = np.linspace(0, 0.28, int(SR * 0.28), endpoint=False)
            w = (np.sin(2 * np.pi * f * p * nt) + 0.35 * np.sin(2 * np.pi * f * 2 * p * nt)) * np.exp(-6.5 * nt)
            e_i = min(n, s_i + len(nt))
            out[s_i:e_i] += w[: e_i - s_i] * 0.55
        return out

    if name == "paper_flap":
        dur = dur_override or 0.22
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        return bandpass(rng.normal(0, 1, len(t)), 450, 2600) * np.sin(np.pi * t / dur) ** 1.8 * 0.52

    if name == "lamp_flicker":
        dur = dur_override or 0.20
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        buzz = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.28
        zap = bandpass(rng.normal(0, 1, len(t)), 2400, 8200) * np.exp(-26 * t) * 0.65
        return (buzz * np.exp(-10 * t) + zap) * 0.68

    if name == "piano_note":
        dur = dur_override or 1.65
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 261.63 * p
        return (piano_tone(t, f0, 1.9, 0.8) + 0.35 * piano_tone(t, f0 * 0.5, 1.6, 0.6)) * 0.72

    if name == "shadow_click":
        dur = dur_override or 0.32
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        clk = np.sin(2 * np.pi * 1450 * p * t) * np.exp(-65 * t) * 0.7
        glow = bell_tone(t, 880 * p, 7.0) * 0.55
        return (clk + glow) * 0.85

    if name == "hollow_note":
        dur = dur_override or 1.9
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 329.63 * p
        sig = (
            np.sin(2 * np.pi * f0 * t) * np.exp(-1.5 * t)
            + 0.22 * np.sin(2 * np.pi * f0 * 3.0 * t) * np.exp(-2.8 * t)
        ) * (1.0 - np.exp(-18 * t))
        return sig * 0.65

    # Clean fallback chime
    dur = dur_override or 0.3
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    return bell_tone(t, 880 * p, 7.0) * 0.45


# =============================================================================
# 2. PROCEDURAL MULTI-MOOD SOUNDTRACK ENGINE (HIGH-ENERGY + EMOTIONAL ARC)
# =============================================================================

MOOD_SPECS = {
    "mystery": {
        "bpm": 138, "root": 69, "scale": [0, 2, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]],
        "style": "celesta_pad", "gain": 0.85,
    },
    "playful": {
        "bpm": 166, "root": 72, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
        "style": "playful_bounce", "gain": 0.90,
    },
    "playful_arcade": {
        "bpm": 176, "root": 72, "scale": [0, 2, 4, 7, 9, 12],
        "chords": [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
        "style": "arcade_chip", "gain": 0.90,
    },
    "drone": {
        "bpm": 96, "root": 57, "scale": [0, 1, 3, 5, 7, 8, 10],
        "chords": [[0, 4], [0, 3], [0, 4], [0, 2]],
        "style": "dark_drone", "gain": 0.72,
    },
    "sad_piano": {
        "bpm": 116, "root": 69, "scale": [0, 2, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]],
        "style": "tender_piano", "gain": 0.85,
    },
    "warm_swell": {
        "bpm": 124, "root": 72, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]],
        "style": "orchestral_warm", "gain": 0.98,
    },
    "eerie": {
        "bpm": 118, "root": 66, "scale": [0, 2, 3, 6, 7, 8, 11],
        "chords": [[0, 2, 4], [3, 5, 7], [0, 2, 4], [6, 8, 10]],
        "style": "eerie_glass", "gain": 0.78,
    },
    "funny_fast": {
        "bpm": 182, "root": 74, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [4, 6, 8], [3, 5, 7], [4, 6, 8]],
        "style": "comedy_chase", "gain": 0.94,
    },
    "sad_strings": {
        "bpm": 112, "root": 67, "scale": [0, 2, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
        "style": "strings_tender", "gain": 0.84,
    },
    "piano_soft": {
        "bpm": 108, "root": 72, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
        "style": "tender_piano", "gain": 0.72,
    },
    "hush": {
        "bpm": 104, "root": 72, "scale": [0, 2, 4, 7, 9],
        "chords": [[0, 2, 4], [0, 2, 4], [3, 5, 7], [0, 2, 4]],
        "style": "hush_shimmer", "gain": 0.52,
    },
    "wonder_light": {
        "bpm": 158, "root": 74, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [4, 6, 8], [3, 5, 7], [0, 2, 4]],
        "style": "wonder_sparkle", "gain": 0.92,
    },
    "tense": {
        "bpm": 164, "root": 67, "scale": [0, 1, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [0, 2, 4], [5, 7, 9], [4, 6, 8]],
        "style": "tense_pulse", "gain": 0.92,
    },
    "cello_solo": {
        "bpm": 102, "root": 57, "scale": [0, 2, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]],
        "style": "cello_solo", "gain": 0.82,
    },
    "funny_outro": {
        "bpm": 168, "root": 74, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
        "style": "playful_bounce", "gain": 0.90,
    },
    "pizzicato": {
        "bpm": 152, "root": 72, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
        "style": "pizz_tiptoe", "gain": 0.84,
    },
    "panic_playful": {
        "bpm": 176, "root": 71, "scale": [0, 2, 3, 5, 7, 8, 11],
        "chords": [[0, 2, 4], [4, 6, 8], [0, 2, 4], [5, 7, 9]],
        "style": "comedy_chase", "gain": 0.92,
    },
    "worried_trill": {
        "bpm": 152, "root": 69, "scale": [0, 2, 3, 5, 7, 8, 10],
        "chords": [[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]],
        "style": "tense_pulse", "gain": 0.84,
    },
    "music_box": {
        "bpm": 134, "root": 79, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
        "style": "music_box", "gain": 0.88,
    },
    "keeper_drone": {
        "bpm": 96, "root": 55, "scale": [0, 2, 3, 6, 7, 8, 11],
        "chords": [[0, 4], [0, 3], [0, 4], [0, 2]],
        "style": "dark_drone", "gain": 0.72,
    },
    "music_box_full": {
        "bpm": 134, "root": 76, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
        "style": "orchestral_warm", "gain": 0.94,
    },
    "warm_haunting": {
        "bpm": 116, "root": 72, "scale": [0, 2, 4, 5, 7, 9, 11],
        "chords": [[0, 2, 4], [5, 7, 9], [3, 5, 7], [0, 2, 4]],
        "style": "eerie_glass", "gain": 0.82,
    },
    "out": {
        "bpm": 100, "root": 69, "scale": [0, 2, 4, 7, 9],
        "chords": [[0, 4]],
        "style": "room_hush", "gain": 0.16,
    },
}


# =============================================================================
# 2b. CINEMATIC SCORE (cine_*) — film-trailer suspense / climax / emotional moods.
#     Low register strings, sub heartbeats, drums, felt piano, convolution reverb.
#     No bells / music boxes / pizzicato: nothing that sounds like a kids' channel.
# =============================================================================

def _saw(f: float, t: np.ndarray, nh: int = 9, detune: float = 0.0) -> np.ndarray:
    ph = 2 * np.pi * f * (1.0 + detune) * t
    return sum(np.sin(k * ph) / k for k in range(1, nh + 1))


def _reverb(x: np.ndarray, decay: float = 2.4, mix: float = 0.32, seed: int = 7) -> np.ndarray:
    from scipy.signal import fftconvolve
    r = np.random.default_rng(seed)
    ln = int(SR * decay)
    ir = r.normal(0, 1, ln) * np.exp(-6.9 * np.arange(ln) / ln)
    ir = lowpass(ir, 4200)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = fftconvolve(x, ir)[: len(x)]
    return x * (1 - mix) + wet * mix


def _strings(t, notes, att=1.2, cutoff=1500.0, trem=0.0, gain=1.0):
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    for m in notes:
        f = midi_to_hz(m)
        for d, pl, pr in ((-0.0045, 1.0, 0.45), (0.0, 0.75, 0.75), (0.0045, 0.45, 1.0)):
            vib = 0.0025 * np.sin(2 * np.pi * 5.1 * t + d * 900)
            s = _saw(f, t, 8, d + vib)
            L += s * pl
            R += s * pr
    env = np.minimum(1.0, t / max(0.05, att))
    if trem > 0:
        env = env * (0.55 + 0.45 * np.sin(2 * np.pi * trem * t) ** 2)
    k = gain / max(1, len(notes))
    return lowpass(L, cutoff) * env * k, lowpass(R, cutoff) * env * k


def _thump(dur, f0=55.0, decay=9.0, amp=1.0):
    tt = np.arange(int(SR * dur)) / SR
    ph = 2 * np.pi * np.cumsum(f0 + 70 * np.exp(-30 * tt)) / SR
    return np.sin(ph) * np.exp(-decay * tt) * amp


def _add(buf, sig, at):
    s = int(at * SR)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(sig))
    buf[s:e] += sig[: e - s]


XFADE = 0.3  # music segment crossfade (s); segments overlap by exactly this much


def render_cine(mood: str, dur: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * dur))
    t = np.arange(n) / SR
    L = np.zeros(n)
    R = np.zeros(n)
    root = 38  # D2

    if mood in ("cine_suspense", "cine_build"):
        # Low D drone + fifth, slow-swelling; glassy high tremolo minor-second cluster
        a, b = _strings(t, [root, root + 7, root + 12], att=1.6, cutoff=900, gain=0.55)
        L += a; R += b
        a, b = _strings(t, [root + 36, root + 37], att=2.0, cutoff=5200, trem=6.5, gain=0.07)
        L += a; R += b
        wind = bandpass(rng.normal(0, 1, n), 250, 1400) * (0.025 + 0.02 * np.sin(2 * np.pi * 0.13 * t) ** 2)
        L += wind; R += np.roll(wind, 311)
        bpm = 66 if mood == "cine_suspense" else 92
        beat = 60.0 / bpm
        k = 0
        while k * beat < dur:
            amp = 0.55 if mood == "cine_suspense" else 0.55 + 0.4 * (k * beat / max(1.0, dur))
            th = _thump(0.35, 48, 11, amp)
            _add(L, th, k * beat); _add(R, th, k * beat)
            th2 = _thump(0.3, 44, 13, amp * 0.6)
            _add(L, th2, k * beat + 0.22); _add(R, th2, k * beat + 0.22)
            k += 1
        if mood == "cine_build":
            # Driving staccato low-string ostinato (minor 2nd), growing, + noise riser
            step = 60.0 / 132 / 2
            j = 0
            while j * step < dur:
                m = root + 12 + (1 if (j // 4) % 2 else 0) + (12 if j % 8 == 7 else 0)
                tt = np.arange(int(SR * 0.16)) / SR
                s = lowpass(_saw(midi_to_hz(m), tt, 7), 1800) * np.exp(-14 * tt) * (0.10 + 0.22 * (j * step / max(1.0, dur)))
                _add(L, s * (1.0 if j % 2 else 0.7), j * step); _add(R, s * (0.7 if j % 2 else 1.0), j * step)
                j += 1
            ramp = np.clip((t - dur * 0.45) / max(0.1, dur * 0.55), 0, 1) ** 2
            riser = highpass(rng.normal(0, 1, n), 1800) * ramp * 0.07
            L += riser; R += np.roll(riser, 97)

    elif mood == "cine_void":
        # Breath-held silence: sub drone + air only
        sub = np.sin(2 * np.pi * midi_to_hz(root - 12) * t) * 0.10 * np.minimum(1, t / 0.4)
        air = bandpass(rng.normal(0, 1, n), 300, 1100) * 0.02
        L += sub + air; R += sub + np.roll(air, 211)

    elif mood == "cine_climax":
        a, b = _strings(t, [root, root + 7, root + 12, root + 15, root + 19, root + 24], att=0.4, cutoff=2600, gain=0.9)
        L += a; R += b
        brass = lowpass(_saw(midi_to_hz(root + 12), t, 10), 800) * np.minimum(1, t / 0.3) * 0.12
        L += brass; R += brass
        beat = 60.0 / 100
        k = 0
        while k * beat < dur:
            hit = _thump(0.6, 62, 7, 0.9 if k % 4 == 0 else 0.55)
            _add(L, hit, k * beat); _add(R, hit, k * beat)
            if k % 2 == 1:
                tt = np.arange(int(SR * 0.18)) / SR
                tom = bandpass(rng.normal(0, 1, len(tt)), 120, 700) * np.exp(-18 * tt) * 0.35
                _add(L, tom, k * beat + beat * 0.5); _add(R, tom, k * beat + beat * 0.5)
            k += 1

    elif mood in ("cine_emotional", "cine_swell", "cine_dawn"):
        # Felt piano arpeggios over long strings. emotional = D minor, swell/dawn = F major lift
        if mood == "cine_emotional":
            prog = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]  # Dm Bb F C
        else:
            prog = [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]]  # F C Dm Bb
        bpm = 72
        beat = 60.0 / bpm
        bar = beat * 4
        nb = int(math.ceil(dur / bar))
        for bi in range(nb):
            ch = prog[bi % len(prog)]
            s_i = int(bi * bar * SR)
            e_i = min(n, int((bi + 1) * bar * SR + 0.4 * SR))
            if e_i <= s_i:
                continue
            bt = np.arange(e_i - s_i) / SR
            sg = 0.32 if mood == "cine_emotional" else 0.5 + 0.12 * bi
            a, b = _strings(bt, [ch[0] - 12] + ch, att=0.9, cutoff=1900 if mood != "cine_emotional" else 1300, gain=sg)
            fade = np.minimum(1.0, (len(bt) / SR - bt) / 0.4)
            L[s_i:e_i] += a * fade; R[s_i:e_i] += b * fade
            pat = [0, 1, 2, 1] if mood == "cine_emotional" else [0, 1, 2, 3]
            for q in range(4):
                at = bi * bar + q * beat
                if at >= dur:
                    break
                notes = ch + [ch[0] + 12]
                m = notes[pat[q]] + 12
                tt = np.arange(int(SR * min(2.0, dur - at + 0.01))) / SR
                p = piano_tone(tt, midi_to_hz(m), 1.4, 0.55) * 0.22
                _add(L, p * 0.9, at); _add(R, p * 1.1, at)
                if q == 0:
                    bp = piano_tone(tt, midi_to_hz(ch[0] - 12), 1.1, 0.4) * 0.2
                    _add(L, bp, at); _add(R, bp, at)

    L = _reverb(L, 2.6, 0.34, seed + 1)
    R = _reverb(R, 2.6, 0.34, seed + 2)
    st = np.stack([L, R], axis=1)
    rms = np.sqrt(np.mean(st ** 2)) + 1e-9
    target = {"cine_void": 0.025, "cine_climax": 0.11, "cine_swell": 0.095}.get(mood, 0.08)
    st *= target / rms
    st = np.tanh(st * 1.4) / 1.4
    fade_n = min(n // 3, int(XFADE * SR))
    if fade_n > 0:
        ramp = np.sin(np.linspace(0.0, np.pi / 2, fade_n))[:, None]  # equal-power
        st[:fade_n] *= ramp
        st[-fade_n:] *= ramp[::-1]
    return st


def scale_note(root: int, scale: list, deg: int) -> int:
    L = len(scale)
    return root + 12 * (deg // L) + scale[deg % L]


def render_music_segment(mood: str, dur: float, seed: int) -> np.ndarray:
    if mood.startswith("cine_"):
        return render_cine(mood, dur, seed)
    spec = MOOD_SPECS.get(mood, MOOD_SPECS["mystery"])
    rng = np.random.default_rng(seed)
    n = max(1, int(SR * dur))
    L = np.zeros(n, dtype=np.float64)
    R = np.zeros(n, dtype=np.float64)

    style = spec["style"]
    bpm = spec["bpm"]
    beat_sec = 60.0 / bpm
    root = spec["root"]
    scale = spec["scale"]
    chords = spec["chords"]

    t_all = np.arange(n, dtype=np.float64) / SR

    if style == "room_hush":
        # Ultra-gentle atmospheric room air so dramatic silence feels hushed without dead digital zero
        air = bandpass(rng.normal(0, 1, n), 180, 900) * 0.045
        hum = np.sin(2 * np.pi * midi_to_hz(root - 12) * t_all) * 0.025
        L += air + hum
        R += np.roll(air, 173) + hum
        return np.stack([L, R], axis=1)

    # 1. Warm Stereo Pad / String Bed (for pad/orchestral/eerie/drone/cello styles)
    bar_sec = beat_sec * 4.0
    n_bars = max(1, int(math.ceil(dur / bar_sec)))
    for b_idx in range(n_bars):
        s_i = int(b_idx * bar_sec * SR)
        e_i = min(n, int((b_idx + 1) * bar_sec * SR))
        if e_i <= s_i:
            continue
        seg_len = e_i - s_i
        bt = np.arange(seg_len) / SR
        ch = chords[b_idx % len(chords)]
        env = np.minimum(1.0, bt / 0.18) * np.minimum(1.0, (seg_len / SR - bt) / 0.20)

        if style in ("celesta_pad", "dark_drone", "eerie_glass", "hush_shimmer", "orchestral_warm", "strings_tender", "wonder_sparkle"):
            pad_l = np.zeros(seg_len)
            pad_r = np.zeros(seg_len)
            for k, deg in enumerate(ch):
                m = scale_note(root - 12, scale, deg)
                f = midi_to_hz(m)
                vib = 1.0 + 0.003 * np.sin(2 * np.pi * (4.5 + k * 0.4) * bt)
                ph_l = 2 * np.pi * np.cumsum(f * 0.9985 * vib) / SR
                ph_r = 2 * np.pi * np.cumsum(f * 1.0015 * vib) / SR
                w_l = np.sin(ph_l) + 0.35 * np.sin(2 * ph_l) + 0.15 * np.sin(3 * ph_l)
                w_r = np.sin(ph_r) + 0.35 * np.sin(2 * ph_r) + 0.15 * np.sin(3 * ph_r)
                pad_l += w_l
                pad_r += w_r
            pad_gain = 0.24 if style in ("orchestral_warm", "strings_tender") else (0.18 if style in ("dark_drone", "eerie_glass") else 0.13)
            swell = (0.7 + 0.45 * (b_idx / max(1, n_bars))) if style == "orchestral_warm" else 1.0
            L[s_i:e_i] += lowpass(pad_l, 2200) * env * pad_gain * swell / max(1, len(ch))
            R[s_i:e_i] += lowpass(pad_r, 2200) * env * pad_gain * swell / max(1, len(ch))

        if style == "cello_solo":
            # Expressive warm cello bowed tone
            m = scale_note(root, scale, ch[0])
            f = midi_to_hz(m)
            vib = 1.0 + 0.008 * np.sin(2 * np.pi * 5.2 * bt) * np.minimum(1.0, bt / 0.4)
            ph = 2 * np.pi * np.cumsum(f * vib) / SR
            cello = (0.6 * np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.1 * np.sin(4 * ph))
            cello = lowpass(cello, 1450) * env * 0.26
            L[s_i:e_i] += cello * 0.95
            R[s_i:e_i] += cello * 1.05

    # 2. Rhythmic Melodic Layer (Bright High-Pitched Arps / Piano / Music Box / Pizzicato / Chase)
    subdiv = 0.5 if style in ("playful_bounce", "comedy_chase", "arcade_chip", "tense_pulse", "wonder_sparkle", "music_box", "pizz_tiptoe") else 1.0
    step_sec = beat_sec * subdiv
    n_steps = int(math.ceil(dur / step_sec))

    for st_idx in range(n_steps):
        t0 = st_idx * step_sec
        s_i = int(t0 * SR)
        if s_i >= n:
            break
        bar_i = int(t0 / bar_sec)
        ch = chords[bar_i % len(chords)]

        if style in ("playful_bounce", "comedy_chase", "pizz_tiptoe"):
            # Bouncy bass + bright high-pitched marimba/pizzicato arpeggio + snappy drums
            deg = ch[st_idx % len(ch)] + (7 if (st_idx % 4 == 3) else 0)
            note_m = scale_note(root, scale, deg)
            nd = min(0.28, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            sig = pizz_tone(nt, midi_to_hz(note_m)) * 0.26
            pan = 0.35 + 0.3 * ((st_idx % 2))
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * (1.0 - pan * 0.4)
            R[s_i:e_i] += sig * (0.6 + pan * 0.4)

            if st_idx % 2 == 0:
                bm = scale_note(root - 24, scale, ch[0] if st_idx % 4 == 0 else ch[-1])
                bd = min(0.24, (n - s_i) / SR)
                bt = np.arange(int(bd * SR)) / SR
                bsig = np.sin(2 * np.pi * midi_to_hz(bm) * bt) * np.exp(-9 * bt) * 0.24
                L[s_i : s_i + len(bt)] += bsig
                R[s_i : s_i + len(bt)] += bsig
            # Snappy light kick / hi-hat on playful & chase beats
            if style != "pizz_tiptoe":
                if st_idx % 4 == 0:
                    kd = min(0.12, (n - s_i) / SR)
                    kt = np.arange(int(kd * SR)) / SR
                    kick = np.sin(2 * np.pi * np.cumsum(135 * np.exp(-28 * kt) + 48) / SR) * np.exp(-18 * kt) * 0.22
                    L[s_i : s_i + len(kt)] += kick
                    R[s_i : s_i + len(kt)] += kick
                elif st_idx % 2 == 1:
                    hd = min(0.04, (n - s_i) / SR)
                    ht = np.arange(int(hd * SR)) / SR
                    hh = highpass(rng.normal(0, 1, len(ht)), 6800) * np.exp(-95 * ht) * 0.11
                    L[s_i : s_i + len(ht)] += hh
                    R[s_i : s_i + len(ht)] += hh

        elif style == "arcade_chip":
            deg = ch[(st_idx * 2) % len(ch)] + (7 if st_idx % 3 == 0 else 0)
            note_m = scale_note(root, scale, deg)
            nd = min(0.18, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            f = midi_to_hz(note_m)
            sq = (np.sign(np.sin(2 * np.pi * f * nt)) * 0.5 + np.sin(2 * np.pi * f * 2 * nt) * 0.3) * np.exp(-14 * nt)
            sig = lowpass(sq, 3800) * 0.19
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * (0.9 if st_idx % 2 == 0 else 0.65)
            R[s_i:e_i] += sig * (0.65 if st_idx % 2 == 0 else 0.9)
            if st_idx % 2 == 0:
                bm = scale_note(root - 24, scale, ch[0])
                bt = np.arange(int(min(0.18, (n - s_i) / SR) * SR)) / SR
                bs = np.sin(2 * np.pi * midi_to_hz(bm) * bt) * np.exp(-10 * bt) * 0.24
                L[s_i : s_i + len(bt)] += bs
                R[s_i : s_i + len(bt)] += bs

        elif style in ("celesta_pad", "wonder_sparkle", "music_box", "hush_shimmer"):
            pattern = [0, 1, 2, 1, 2, 0, 2, 1]
            deg = ch[pattern[st_idx % len(pattern)] % len(ch)]
            oct_shift = 12 if (style in ("wonder_sparkle", "music_box") and st_idx % 4 == 2) else 0
            note_m = scale_note(root + oct_shift, scale, deg)
            nd = min(0.75, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            g = 0.24 if style in ("music_box", "wonder_sparkle") else (0.16 if style == "celesta_pad" else 0.11)
            sig = bell_tone(nt, midi_to_hz(note_m), 4.6 if style == "music_box" else 5.5) * g
            pan = 0.25 + 0.5 * ((st_idx % 3) / 2.0)
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * (1.1 - pan * 0.45)
            R[s_i:e_i] += sig * (0.65 + pan * 0.45)

        elif style == "tender_piano":
            deg = ch[st_idx % len(ch)]
            note_m = scale_note(root, scale, deg)
            nd = min(1.3, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            sig = piano_tone(nt, midi_to_hz(note_m), 2.1, 0.9) * 0.24
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * 0.95
            R[s_i:e_i] += sig * 1.05
            if st_idx % 4 == 0:
                bm = scale_note(root - 24, scale, ch[0])
                bs = piano_tone(nt, midi_to_hz(bm), 1.6, 0.5) * 0.20
                L[s_i:e_i] += bs
                R[s_i:e_i] += bs

        elif style == "orchestral_warm":
            # Sparkling piano/bell melody atop soaring strings
            deg = ch[st_idx % len(ch)] + (7 if st_idx % 4 == 2 else 0)
            note_m = scale_note(root, scale, deg)
            nd = min(1.0, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            sig = (piano_tone(nt, midi_to_hz(note_m), 2.4) * 0.16 + bell_tone(nt, midi_to_hz(note_m + 12), 4.8) * 0.10)
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * (0.85 if st_idx % 2 == 0 else 1.05)
            R[s_i:e_i] += sig * (1.05 if st_idx % 2 == 0 else 0.85)

        elif style == "tense_pulse":
            deg = ch[st_idx % len(ch)]
            note_m = scale_note(root, scale, deg)
            nd = min(0.18, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            sig = pizz_tone(nt, midi_to_hz(note_m)) * 0.22
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * (1.0 if st_idx % 2 == 0 else 0.7)
            R[s_i:e_i] += sig * (0.7 if st_idx % 2 == 0 else 1.0)
            if st_idx % 2 == 0:
                bm = scale_note(root - 24, scale, ch[0])
                bs = np.sin(2 * np.pi * midi_to_hz(bm) * nt) * np.exp(-12 * nt) * 0.26
                L[s_i:e_i] += bs
                R[s_i:e_i] += bs

        elif style == "eerie_glass" and st_idx % 2 == 0:
            deg = ch[(st_idx // 2) % len(ch)]
            note_m = scale_note(root + 12, scale, deg)
            nd = min(1.1, (n - s_i) / SR)
            nt = np.arange(int(nd * SR)) / SR
            sig = bell_tone(nt, midi_to_hz(note_m), 3.4) * 0.14
            e_i = s_i + len(nt)
            L[s_i:e_i] += sig * 0.85
            R[s_i:e_i] += sig * 1.15

    stereo = np.stack([L, R], axis=1) * spec["gain"]
    # Gentle fade in/out edges for seamless crossfades
    fade_n = min(n // 4, int(0.18 * SR))
    if fade_n > 0:
        ramp = np.linspace(0.0, 1.0, fade_n)[:, None]
        stereo[:fade_n] *= ramp
        stereo[-fade_n:] *= ramp[::-1]
    return stereo


# =============================================================================
# 3. MASTER EPISODE MIXER + MULTI-CHARACTER LIPSYNC
# =============================================================================

def mix_scripted_episode(spec_path: str, out_wav: str):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    total_sec = float(spec["totalDurationSec"])
    n_total = int(math.ceil(total_sec * SR))
    seed = int(spec.get("seed", 42071))
    rng = np.random.default_rng(seed)

    # 1. Dialogue track (mono placed centered with slight airy polish) + speech mask for ducking
    voice_bus = np.zeros((n_total, 2), dtype=np.float64)
    speech_env = np.zeros(n_total, dtype=np.float64)

    for ln in spec["lines"]:
        wav_p = ln["audioFile"]
        if not os.path.exists(wav_p):
            continue
        samples = read_wav_mono(wav_p)
        s_i = int(round(float(ln["startSec"]) * SR))
        gain = float(ln.get("gain", 1.0))
        if s_i < 0:
            samples = samples[-s_i:]
            s_i = 0
        e_i = min(n_total, s_i + len(samples))
        if e_i <= s_i:
            continue
        seg = samples[: e_i - s_i] * gain
        voice_bus[s_i:e_i, 0] += seg
        voice_bus[s_i:e_i, 1] += seg
        if not ln.get("isBg", False):
            speech_env[s_i:e_i] = np.maximum(speech_env[s_i:e_i], np.abs(seg))

    # Smooth ducking envelope (~120ms window)
    from scipy.ndimage import maximum_filter1d
    win = int(0.05 * SR)
    def _movavg(x, w):
        c = np.cumsum(np.concatenate([np.zeros(w // 2 + 1), x, np.full(w - w // 2, x[-1] if len(x) else 0.0)]))
        return (c[w:w + len(x)] - c[:len(x)]) / w
    smooth_sp = _movavg(speech_env, win)
    talking = (smooth_sp > 0.012).astype(np.float64)
    # Hold 450ms so music doesn't swell back up between words / short line gaps
    talking = maximum_filter1d(talking, size=int(0.45 * SR))
    # Reference mix (@elii.rbl, 1.3M plays): bed sits ~25 dB under narration, full only in voice-free montages
    classic = spec.get("mixStyle") == "classic"
    duck_factor = 1.0 - (0.65 if classic else 0.82) * talking  # classic ~-9 dB, elii ~-15 dB under speech
    win2 = int(0.22 * SR)
    duck_smooth = _movavg(duck_factor, win2)

    # 2. Music bed across mood segments with smooth crossfades
    music_bus = np.zeros((n_total, 2), dtype=np.float64)
    for idx, seg in enumerate(spec["musicSegments"]):
        t0 = max(0.0, float(seg["startSec"]))
        t1 = min(total_sec, float(seg["endSec"]))
        if t1 - t0 < 0.05:
            continue
        pad_pre = XFADE / 2 if t0 > XFADE / 2 else 0.0
        pad_post = XFADE / 2 if t1 + XFADE / 2 < total_sec else 0.0
        seg_dur = (t1 - t0) + pad_pre + pad_post
        m_sig = render_music_segment(seg["mood"], seg_dur, seed + idx * 97)
        s_i = int(round((t0 - pad_pre) * SR))
        e_i = min(n_total, s_i + len(m_sig))
        if e_i > s_i:
            music_bus[s_i:e_i] += m_sig[: e_i - s_i]

    bed = spec.get("bed")
    if bed:
        # User's reference music stem. Calm/tense moods loop the steady bed region; cine_climax uses the action section;
        # cine_void stays silent. Level is calibrated against OUR voice: bed sits underDb under speech, ducks duckDb.
        import soundfile as _sf
        from scipy.signal import resample_poly as _rp
        src, ssr = _sf.read(bed["file"], always_2d=True)
        if ssr != SR:
            src = np.stack([_rp(src[:, c], SR, ssr) for c in range(2)], axis=1)
        regions = bed.get("regions", {"bed": [5.0, 205.0], "climax": [212.0, 245.0]})
        music_bus = np.zeros((n_total, 2), dtype=np.float64)
        xf = int(0.35 * SR)
        cursor = {k: int(v[0] * SR) for k, v in regions.items()}
        for seg in spec["musicSegments"]:
            mood = seg["mood"]
            if mood == "cine_void":
                continue
            key = "climax" if mood == "cine_climax" and "climax" in regions else "bed"
            a, b = int(regions[key][0] * SR), int(regions[key][1] * SR)
            s_i = max(0, int(round(float(seg["startSec"]) * SR)) - xf // 2)
            e_i = min(n_total, int(round(float(seg["endSec"]) * SR)) + xf // 2)
            out = np.zeros((e_i - s_i, 2)); pos, c = 0, cursor[key]
            while pos < len(out):
                take = min(len(out) - pos, b - c)
                out[pos:pos + take] = src[c:c + take]
                pos += take; c += take
                if c >= b: c = a
            cursor[key] = c
            env = np.ones(len(out)); k = min(xf, len(out) // 2)
            env[:k] = np.linspace(0, 1, k); env[-k:] = np.linspace(1, 0, k)
            music_bus[s_i:e_i] += out * env[:, None]
        duck_db = float(bed.get("duckDb", 11.6))
        bed_duck = _movavg(1.0 - (1.0 - 10 ** (-duck_db / 20)) * talking, win2)
        music_bus *= bed_duck[:, None]
        sp = talking > 0.5
        if sp.any():
            v_rms = np.sqrt(np.mean(voice_bus[sp] ** 2)) + 1e-9
            m_rms = np.sqrt(np.mean(music_bus[sp] ** 2)) + 1e-9
            music_bus *= (v_rms / m_rms) * 10 ** (-float(bed.get("underDb", 12.2)) / 20)
        print(f"[scripted_audio] reference bed: {bed['file']} under={bed.get('underDb', 12.2)}dB duck={duck_db}dB")
    else:
        music_gain = 10.0 ** (-11.0 / 20.0)
        music_bus *= music_gain * duck_smooth[:, None]
    # Dark bed: almost no energy above ~2 kHz so it never competes with the voice
    if bed:
        pass  # reference stem is already dark; keep its own EQ
    elif not classic:
        music_bus = np.stack([lowpass(music_bus[:, 0], 2200), lowpass(music_bus[:, 1], 2200)], axis=1)
    else:
        music_bus *= 0.8  # light bed
    # Drops: line.drop=true -> music cuts to silence 0.7s before the line, returns as it starts
    gate = np.ones(n_total)
    fade_n = int(0.06 * SR)
    for ln in spec["lines"]:
        if not ln.get("drop"):
            continue
        s_i = int(round(float(ln["startSec"]) * SR))
        g0 = max(0, s_i - int(0.7 * SR))
        if s_i <= g0:
            continue
        gate[g0:s_i] = 0.0
        a0 = max(0, g0 - fade_n)
        gate[a0:g0] = np.minimum(gate[a0:g0], np.linspace(1, 0, g0 - a0))
        e1 = min(n_total, s_i + fade_n * 4)
        gate[s_i:e1] = np.minimum(gate[s_i:e1], np.linspace(0, 1, e1 - s_i))
    music_bus *= gate[:, None]

    # 3. SFX + ambient beds
    sfx_bus = np.zeros((n_total, 2), dtype=np.float64)
    sfx_base_gain = 10.0 ** (-4.0 / 20.0)
    for idx, cue in enumerate(spec["sfxEvents"]):
        t0 = float(cue["atSec"])
        if t0 < 0:
            t0 = 0.0
        dur_ov = cue.get("dur")
        pitch = float(cue.get("pitch", 1.0))
        gain = float(cue.get("gain", 1.0))
        cnt = int(cue.get("count", 8))
        stp = float(cue.get("step", 0.06))
        sig = synth_sfx(cue["n"], rng, dur_override=dur_ov, pitch=pitch, count=cnt, step=stp)
        s_i = int(round(t0 * SR))
        e_i = min(n_total, s_i + len(sig))
        if e_i <= s_i:
            continue
        seg = sig[: e_i - s_i] * gain * sfx_base_gain
        # Slight stereo variation for immersive space
        pan = 0.45 + 0.10 * math.sin(idx * 1.9)
        sfx_bus[s_i:e_i, 0] += seg * (1.0 - pan * 0.2)
        sfx_bus[s_i:e_i, 1] += seg * (0.8 + pan * 0.2)

    # Subtle continuous ultra-quiet warm room air (-36 dB) to prevent dead-zero gaps
    air_bed = bandpass(rng.normal(0, 1, n_total), 160, 1100) * 0.012
    air_stereo = np.stack([air_bed, np.roll(air_bed, 211)], axis=1)

    sfx_duck = 1.0 - 0.35 * (1.0 - duck_smooth) / 0.55
    master = voice_bus * 1.05 + music_bus + sfx_bus * sfx_duck[:, None] + air_stereo
    # Clean linear headroom (loudnorm + limiter happen downstream) — no tanh crunch on voice peaks
    peak = float(np.max(np.abs(master))) + 1e-9
    if peak > 0.95:
        master *= 0.95 / peak
    write_wav_stereo(out_wav, master)
    print(f"[scripted_audio] Mixed {total_sec:.2f}s stereo master -> {out_wav}")


def phoneme_for_char(ch: str) -> str:
    c = ch.lower()
    if c in ("m", "b", "p"):
        return "talk_M"
    if c in ("o", "u", "w", "q"):
        return "talk_O"
    if c in ("a", "i", "y"):
        return "talk_A"
    if c in ("e", "s", "z", "t", "d", "n", "l", "r", "c", "k", "f", "v"):
        return "talk_E"
    return "talk_A"


def build_multi_lipsync(timeline_path: str, out_lipsync_path: str):
    with open(timeline_path, "r", encoding="utf-8") as f:
        tl = json.load(f)

    fps = int(tl.get("fps", 30))
    total_sec = float(tl["totalDurationSec"])
    total_frames = int(math.ceil(total_sec * fps))
    words = tl.get("words", [])
    lines = tl.get("lineList", [])

    # Discover all non-narrator speaking characters
    char_ids = sorted({sp for ln in lines for sp in ln.get("speakers", []) if sp != "narrator"})

    # Compute per-character vocal RMS arrays
    char_energy = {cid: np.zeros(total_frames, dtype=np.float32) for cid in char_ids}
    for ln in lines:
        wav_p = ln.get("audioFile")
        if not wav_p or not os.path.exists(wav_p):
            continue
        samples = read_wav_mono(wav_p)
        start_s = float(ln["startSec"])
        step = int(SR / fps)
        n_lf = int(len(samples) / step)
        speakers = [sp for sp in ln.get("speakers", []) if sp in char_energy]
        for k in range(n_lf):
            f_idx = int(round(start_s * fps)) + k
            if 0 <= f_idx < total_frames:
                seg = samples[k * step : (k + 1) * step]
                rms = float(np.sqrt(np.mean(seg * seg))) if len(seg) else 0.0
                val = min(1.0, rms * 4.5)
                for sp in speakers:
                    char_energy[sp][f_idx] = max(char_energy[sp][f_idx], val)

    # Smooth body energy per character
    kernel_size = 11
    pad_k = kernel_size // 2
    gx = np.linspace(-2.0, 2.0, kernel_size)
    gk = np.exp(-0.5 * gx * gx)
    gk /= np.sum(gk)
    char_body = {
        cid: np.convolve(np.pad(arr, (pad_k, pad_k), mode="edge"), gk, mode="valid")
        for cid, arr in char_energy.items()
    }

    # Index words by speaker
    words_by_char = {cid: [] for cid in char_ids}
    for w in words:
        sp_raw = w.get("speaker", "")
        for sp in sp_raw.split("+"):
            if sp in words_by_char:
                words_by_char[sp].append(w)

    # Also track bg lines (like laughs) that have no captions
    bg_lines_by_char = {cid: [] for cid in char_ids}
    for ln in lines:
        if ln.get("noCaption") or ln.get("isBg"):
            for sp in ln.get("speakers", []):
                if sp in bg_lines_by_char:
                    bg_lines_by_char[sp].append(ln)

    last_mouth = {cid: "closed_smile" for cid in char_ids}
    hold_cnt = {cid: 0 for cid in char_ids}
    frames_out = []

    for f_idx in range(total_frames):
        t = f_idx / fps
        frame_chars = {}
        for c_i, cid in enumerate(char_ids):
            e = float(char_energy[cid][f_idx])
            be = float(char_body[cid][f_idx])
            # Natural blink every ~3.1s staggered per character
            blink = ((f_idx + 17 + c_i * 29) % 93) < 3

            active_w = None
            for w in words_by_char[cid]:
                if float(w["startSec"]) <= t <= float(w["endSec"]):
                    active_w = w
                    break

            in_bg_laugh = any(float(ln["startSec"]) <= t <= float(ln["endSec"]) for ln in bg_lines_by_char[cid])

            if in_bg_laugh and e > 0.05:
                mouth = "laugh_open" if (f_idx % 6) < 4 else "talk_A"
                speaking = True
                last_mouth[cid] = mouth
            elif active_w and (e > 0.05 or be > 0.12):
                clean = "".join(c for c in active_w["word"] if c.isalpha())
                if clean:
                    wd = max(0.05, float(active_w["endSec"]) - float(active_w["startSec"]))
                    prog = max(0.0, min(0.999, (t - float(active_w["startSec"])) / wd))
                    target = phoneme_for_char(clean[int(prog * len(clean))])
                else:
                    target = "talk_A"
                speaking = True
                if target != last_mouth[cid] and hold_cnt[cid] >= 2:
                    last_mouth[cid] = target
                    hold_cnt[cid] = 0
                elif not last_mouth[cid].startswith("talk_"):
                    last_mouth[cid] = target
                    hold_cnt[cid] = 0
                else:
                    hold_cnt[cid] += 1
                mouth = last_mouth[cid]
            else:
                mouth = "blink_smile" if blink else "closed_smile"
                last_mouth[cid] = mouth
                hold_cnt[cid] = 2
                speaking = False

            frame_chars[cid] = {
                "mouth": mouth,
                "energy": round(e, 3),
                "bodyEnergy": round(be, 3),
                "speaking": speaking,
                "blink": blink,
            }

        frames_out.append({"frame": f_idx, "chars": frame_chars})

    os.makedirs(os.path.dirname(out_lipsync_path), exist_ok=True)
    with open(out_lipsync_path, "w", encoding="utf-8") as f:
        json.dump({"fps": fps, "totalFrames": total_frames, "frames": frames_out}, f)
    print(f"[scripted_audio] Multi-char lipsync ready ({total_frames} frames, chars={char_ids}) -> {out_lipsync_path}")


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "mix":
        mix_scripted_episode(sys.argv[2], sys.argv[3])
    elif mode == "lipsync":
        build_multi_lipsync(sys.argv[2], sys.argv[3])
    else:
        raise SystemExit(f"Unknown mode: {mode}")
