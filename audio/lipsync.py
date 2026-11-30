"""
Per-Frame Phoneme & Audio-RMS Lip-Sync Generator + High-Res Expressive Face Atlas.

1. Generates a crisp 4x3 (2048x1536) anti-aliased Cartoon Face Sprite Atlas PNG
   for each character (12 cells, 512x512 each):
     Row 0: closed_smile, closed_neutral, talk_A, talk_O
     Row 1: talk_E, talk_M, shock, scared
     Row 2: blink_smile, blink_neutral, angry, laugh_open
   Blender maps UV offsets cleanly onto the character's smooth rounded face mesh!

2. Computes exact frame-by-frame lip-sync (30fps) combining:
   - Whisper word-level timestamps & character-position vowel/consonant phonemes
   - Actual vocal WAV RMS energy per frame so mouth closes cleanly during pauses!
"""

import json
import math
import os
import sys
import wave
import numpy as np
from PIL import Image, ImageDraw

CELL_SIZE = 512
ATLAS_COLS = 4
ATLAS_ROWS = 3

FACE_CELLS = {
    "closed_smile": (0, 0),
    "closed_neutral": (1, 0),
    "talk_A": (2, 0),
    "talk_O": (3, 0),
    "talk_E": (0, 1),
    "talk_M": (1, 1),
    "shock": (2, 1),
    "scared": (3, 1),
    "blink_smile": (0, 2),
    "blink_neutral": (1, 2),
    "angry": (2, 2),
    "laugh_open": (3, 2),
}


def draw_face_cell(skin_hex: str, state: str, is_dark_visor: bool = False) -> Image.Image:
    # Draw at 2x (1024x1024) on a TRANSPARENT RGBA canvas so the face decal prints
    # seamlessly onto Blender's 3D-shaded rounded head with ZERO rectangular seams!
    S = 1024
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if is_dark_visor:
        d.rectangle((0, 0, S, S), fill=(20, 23, 34, 255))
        if "blink" in state:
            d.rounded_rectangle((260, 440, 440, 472), radius=12, fill="#FFE169")
            d.rounded_rectangle((584, 440, 764, 472), radius=12, fill="#FFE169")
        else:
            d.polygon([(260, 410), (452, 446), (424, 504), (272, 480)], fill="#FFE169")
            d.polygon([(764, 410), (572, 446), (600, 504), (752, 480)], fill="#FFE169")
        return img.resize((CELL_SIZE, CELL_SIZE), Image.Resampling.LANCZOS)

    # Soft warm rosy cheeks on friendly states
    if state in ("closed_smile", "laugh_open", "talk_A", "talk_E", "talk_O", "blink_smile"):
        cheek_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        cd = ImageDraw.Draw(cheek_layer)
        cd.ellipse((132, 520, 290, 614), fill=(238, 108, 98, 92))
        cd.ellipse((734, 520, 892, 614), fill=(238, 108, 98, 92))
        img = Image.alpha_composite(img, cheek_layer)
        d = ImageDraw.Draw(img)

    # --- EYES (bold expressive studio toy eyes!) ---
    if state in ("blink_smile", "blink_neutral"):
        d.line((258, 434, 424, 434), fill="#14161D", width=32)
        d.line((600, 434, 766, 434), fill="#14161D", width=32)
    elif state == "laugh_open":
        d.arc((248, 352, 432, 502), 195, 345, fill="#14161D", width=34)
        d.arc((592, 352, 776, 502), 195, 345, fill="#14161D", width=34)
    else:
        ew = 68 if state in ("shock", "scared") else 60
        eh = 104 if state in ("shock", "scared") else 88
        cx_l, cx_r, cy = 342, 682, 420
        d.ellipse((cx_l - ew, cy - eh, cx_l + ew, cy + eh), fill="#14161D")
        d.ellipse((cx_r - ew, cy - eh, cx_r + ew, cy + eh), fill="#14161D")
        # Dual crisp anime/toy catchlights
        d.ellipse((cx_l - 34, cy - 62, cx_l + 8, cy - 20), fill="#FFFFFF")
        d.ellipse((cx_r - 34, cy - 62, cx_r + 8, cy - 20), fill="#FFFFFF")
        d.ellipse((cx_l + 12, cy + 18, cx_l + 32, cy + 38), fill="#FFFFFF")
        d.ellipse((cx_r + 12, cy + 18, cx_r + 32, cy + 38), fill="#FFFFFF")

    # --- EYEBROWS ---
    brow_col = "#2A1E16"
    if state == "angry":
        d.line((240, 266, 434, 326), fill=brow_col, width=34)
        d.line((784, 266, 590, 326), fill=brow_col, width=34)
    elif state in ("shock", "scared"):
        d.arc((252, 212, 432, 316), 195, 345, fill=brow_col, width=28)
        d.arc((592, 212, 772, 316), 195, 345, fill=brow_col, width=28)
    elif state in ("talk_A", "talk_O", "talk_E", "laugh_open"):
        d.arc((260, 250, 424, 328), 200, 340, fill=brow_col, width=26)
        d.arc((600, 250, 764, 328), 200, 340, fill=brow_col, width=26)
    else:
        d.arc((264, 270, 420, 336), 200, 340, fill=brow_col, width=24)
        d.arc((604, 270, 760, 336), 200, 340, fill=brow_col, width=24)

    # --- MOUTH (LARGE EXPRESSIVE PHONEME-ACCURATE SHAPES!) ---
    if state in ("closed_smile", "blink_smile"):
        d.arc((362, 540, 662, 708), 15, 165, fill="#14161D", width=32)
    elif state in ("closed_neutral", "blink_neutral"):
        d.arc((400, 586, 624, 676), 18, 162, fill="#14161D", width=26)
    elif state == "talk_M":
        # Pressed lips for M / B / P
        d.rounded_rectangle((396, 620, 628, 654), radius=16, fill="#14161D")
    elif state == "talk_A":
        # Open talking A/I mouth with upper teeth & pink tongue
        d.rounded_rectangle((378, 562, 646, 776), radius=76, fill="#14161D")
        d.rounded_rectangle((408, 574, 616, 620), radius=14, fill="#FFFFFF")
        d.ellipse((428, 682, 596, 762), fill="#E35359")
    elif state == "talk_O":
        # Round O / U / W mouth
        d.ellipse((426, 568, 598, 764), fill="#14161D")
        d.ellipse((458, 684, 566, 748), fill="#E35359")
    elif state == "talk_E":
        # Wide bright E / S / T smiling mouth with crisp teeth
        d.rounded_rectangle((344, 576, 680, 710), radius=54, fill="#14161D")
        d.rounded_rectangle((370, 588, 654, 640), radius=16, fill="#FFFFFF")
        d.ellipse((430, 652, 594, 702), fill="#E35359")
    elif state == "shock":
        # Tall startled O gasp
        d.ellipse((410, 552, 614, 796), fill="#14161D")
        d.ellipse((452, 696, 572, 778), fill="#E35359")
    elif state == "scared":
        # Nervous clenched teeth
        d.rounded_rectangle((342, 588, 682, 722), radius=40, fill="#14161D")
        d.rounded_rectangle((368, 604, 656, 646), radius=12, fill="#FFFFFF")
        d.rounded_rectangle((368, 666, 656, 706), radius=12, fill="#FFFFFF")
    elif state == "angry":
        d.arc((372, 614, 652, 760), 195, 345, fill="#14161D", width=34)
    elif state == "laugh_open":
        d.pieslice((344, 536, 680, 804), 0, 180, fill="#14161D")
        d.rectangle((380, 544, 644, 590), fill="#FFFFFF")
        d.chord((406, 668, 618, 792), 0, 180, fill="#E35359")

    return img.resize((CELL_SIZE, CELL_SIZE), Image.Resampling.LANCZOS)


def generate_face_atlas(skin_hex: str, out_path: str, is_dark_visor: bool = False):
    atlas = Image.new("RGBA", (CELL_SIZE * ATLAS_COLS, CELL_SIZE * ATLAS_ROWS), (0, 0, 0, 0))
    for state, (col, row) in FACE_CELLS.items():
        cell = draw_face_cell(skin_hex, state, is_dark_visor)
        atlas.paste(cell, (col * CELL_SIZE, row * CELL_SIZE))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    atlas.save(out_path)


def read_wav_mono(path: str):
    with wave.open(path, "rb") as wf:
        sr = wf.getframerate()
        nch = wf.getnchannels()
        raw = wf.readframes(wf.getnframes())
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return sr, data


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


def build_lipsync_and_atlases(storyboard_path: str, captions_path: str, cast_path: str, out_lipsync_path: str, atlas_dir: str):
    with open(storyboard_path, "r", encoding="utf-8") as f:
        sb = json.load(f)
    with open(captions_path, "r", encoding="utf-8") as f:
        words = json.load(f)
    with open(cast_path, "r", encoding="utf-8") as f:
        cast = json.load(f)

    # 1. Generate crisp 4x3 face atlases for every cast character
    os.makedirs(atlas_dir, exist_ok=True)
    for ch in cast["characters"]:
        app = ch.get("appearance")
        if not app:
            continue
        out_png = os.path.join(atlas_dir, f"{ch['id']}_atlas.png")
        generate_face_atlas(
            app["skinColor"],
            out_png,
            is_dark_visor=(app.get("accessory") == "gold_visor"),
        )

    # 2. Build frame-level vocal RMS array from every dialogue WAV
    fps = 30
    total_sec = float(sb.get("totalDurationSec", 60.0))
    total_frames = int(math.ceil(total_sec * fps))
    frame_energy = np.zeros(total_frames, dtype=np.float32)

    for sc in sb["scenes"]:
        for line in sc["dialogue"]:
            wav_p = line.get("audioFile")
            if not wav_p or not os.path.exists(wav_p):
                continue
            sr, samples = read_wav_mono(wav_p)
            start_s = float(line.get("startSec", 0.0))
            step = int(sr / fps)
            n_lf = int(len(samples) / step)
            for k in range(n_lf):
                f_idx = int(round(start_s * fps)) + k
                if 0 <= f_idx < total_frames:
                    seg = samples[k * step : (k + 1) * step]
                    rms = float(np.sqrt(np.mean(seg * seg))) if len(seg) else 0.0
                    frame_energy[f_idx] = max(frame_energy[f_idx], min(1.0, rms * 4.2))

    # Smooth vocal envelope over ~0.43s (13 frames) for calm, weighted body language
    # (prevents high-frequency shivering/jitter while speaking!)
    kernel_size = 13
    pad_k = kernel_size // 2
    gauss_x = np.linspace(-2.0, 2.0, kernel_size)
    gauss_k = np.exp(-0.5 * gauss_x * gauss_x)
    gauss_k /= np.sum(gauss_k)
    smooth_body_energy = np.convolve(np.pad(frame_energy, (pad_k, pad_k), mode="edge"), gauss_k, mode="valid")

    # 3. Map every frame to exact phoneme mouth shape synced to Whisper words + audio RMS,
    # holding phonemes cleanly for >= 3 frames (no rapid chatter!)
    frames_out = []
    last_mouth = "closed_smile"
    hold_counter = 0

    for f_idx in range(total_frames):
        t = f_idx / fps
        energy = float(frame_energy[f_idx])
        body_e = float(smooth_body_energy[f_idx])

        # Natural blink every ~3.4s for 3 frames
        blink_phase = (f_idx + 17) % 102
        is_blink = blink_phase < 3

        active_word = None
        for w in words:
            if float(w["startSec"]) <= t <= float(w["endSec"]):
                active_word = w
                break

        if active_word and (energy > 0.06 or body_e > 0.14):
            clean = "".join(c for c in active_word["word"] if c.isalpha())
            if clean:
                w_dur = max(0.06, float(active_word["endSec"]) - float(active_word["startSec"]))
                prog = max(0.0, min(0.999, (t - float(active_word["startSec"])) / w_dur))
                ch = clean[int(prog * len(clean))]
                target_mouth = phoneme_for_char(ch)
            else:
                target_mouth = "talk_A"
            is_speaking = True
            # Hold active phoneme at least 3 frames (~100ms) for smooth studio animation!
            if target_mouth != last_mouth and hold_counter >= 3:
                last_mouth = target_mouth
                hold_counter = 0
            elif not last_mouth.startswith("talk_"):
                last_mouth = target_mouth
                hold_counter = 0
            else:
                hold_counter += 1
            mouth = last_mouth
        else:
            mouth = "blink_smile" if is_blink else "closed_smile"
            last_mouth = mouth
            hold_counter = 3
            is_speaking = False

        frames_out.append({
            "frame": f_idx,
            "mouth": mouth,
            "energy": round(energy, 3),
            "bodyEnergy": round(body_e, 3),
            "speaking": is_speaking,
            "blink": is_blink,
        })

    os.makedirs(os.path.dirname(out_lipsync_path), exist_ok=True)
    with open(out_lipsync_path, "w", encoding="utf-8") as f:
        json.dump({"fps": fps, "totalFrames": total_frames, "cells": FACE_CELLS, "frames": frames_out}, f)

    print(f"[lipsync] Generated {total_frames} phoneme-synced frames + {len(cast['characters'])} face atlases -> {out_lipsync_path}")


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "--atlases-only":
        with open(sys.argv[2], "r", encoding="utf-8") as f:
            cast = json.load(f)
        out_dir = sys.argv[3]
        os.makedirs(out_dir, exist_ok=True)
        count = 0
        for ch in cast["characters"]:
            app = ch.get("appearance")
            if not app:
                continue
            generate_face_atlas(
                app["skinColor"],
                os.path.join(out_dir, f"{ch['id']}_atlas.png"),
                is_dark_visor=(app.get("accessory") == "gold_visor"),
            )
            count += 1
        print(f"[lipsync] Generated {count} transparent 4x3 face atlases -> {out_dir}")
    else:
        build_lipsync_and_atlases(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
