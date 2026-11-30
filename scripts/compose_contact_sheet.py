"""
Composites all rendered Stage 0F World Kit tiles into a crisp, high-resolution,
cleanly labeled contact sheet saved to /output/world-kit.png.
"""

import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont


def load_font(size: int, bold: bool = True):
    candidates = (
        [
            "C:/Windows/Fonts/arialbd.ttf",
            "C:/Windows/Fonts/seguisb.ttf",
            "C:/Windows/Fonts/impact.ttf",
        ]
        if bold
        else [
            "C:/Windows/Fonts/arial.ttf",
            "C:/Windows/Fonts/segoeui.ttf",
        ]
    )
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def draw_section(canvas: Image.Image, draw: ImageDraw.ImageDraw, title: str, items: list, cols: int, start_y: int, margin: int, gap: int, tile_w: int, tile_h: int):
    sec_font = load_font(34, True)
    label_font = load_font(22, True)
    sub_font = load_font(17, False)

    # Section title bar
    draw.rounded_rectangle((margin, start_y, canvas.width - margin, start_y + 54), radius=10, fill="#1E2536")
    draw.rectangle((margin, start_y, margin + 10, start_y + 54), fill="#FFE14D")
    draw.text((margin + 26, start_y + 10), title, fill="#FFE14D", font=sec_font)

    y = start_y + 72
    caption_bar = 54
    for idx, item in enumerate(items):
        row = idx // cols
        col = idx % cols
        x = margin + col * (tile_w + gap)
        ty = y + row * (tile_h + caption_bar + gap)

        # Card frame
        draw.rounded_rectangle(
            (x - 3, ty - 3, x + tile_w + 3, ty + tile_h + caption_bar + 3),
            radius=10,
            fill="#1D2230",
            outline="#384359",
            width=2,
        )

        img = Image.open(item["path"]).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(img, (x, ty))

        # Label bar
        draw.rectangle((x, ty + tile_h, x + tile_w, ty + tile_h + caption_bar), fill="#151924")
        accent = item.get("accent", "#FFE14D")
        draw.ellipse((x + 12, ty + tile_h + 15, x + 28, ty + tile_h + 31), fill=accent)
        draw.text((x + 36, ty + tile_h + 7), item["label"], fill="#FFFFFF", font=label_font)
        if item.get("sublabel"):
            draw.text((x + 36, ty + tile_h + 32), item["sublabel"], fill="#9FB0C9", font=sub_font)

    rows = (len(items) + cols - 1) // cols
    return y + rows * (tile_h + caption_bar + gap) + 22


def main():
    manifest_path = sys.argv[1]
    out_path = sys.argv[2]

    with open(manifest_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    margin = 40
    gap = 18

    # 6-column grid width = 6 * 300 + 5 * 18 + 80 = 1970px
    # Locations: 4 cols -> tile_w = (1890 - 3*18)//4 = 459, tile_h = 340
    # Characters: 6 cols -> tile_w = 300, tile_h = 340
    # VFX: 6 cols -> tile_w = 300, tile_h = 340
    total_w = 1970
    header_h = 156

    loc_tile_w, loc_tile_h = 459, 340
    char_tile_w, char_tile_h = 300, 340
    vfx_tile_w, vfx_tile_h = 300, 340

    # Pre-calculate exact height
    loc_rows = (len(data["locations"]) + 3) // 4
    char_rows = (len(data["characters"]) + 5) // 6
    vfx_rows = (len(data["vfx"]) + 5) // 6

    total_h = (
        header_h
        + 72 + loc_rows * (loc_tile_h + 54 + gap) + 22
        + 72 + char_rows * (char_tile_h + 54 + gap) + 22
        + 72 + vfx_rows * (vfx_tile_h + 54 + gap) + 50
    )

    canvas = Image.new("RGB", (total_w, total_h), "#0E121B")
    draw = ImageDraw.Draw(canvas)

    # Header Banner with Bramblebrook Logo Badge + Palette Swatches
    draw.rectangle((0, 0, total_w, header_h), fill="#141A29")
    draw.rectangle((0, header_h - 4, total_w, header_h), fill="#FFE14D")

    title_font = load_font(42, True)
    sub_font = load_font(22, False)
    badge_font = load_font(18, True)

    # Emblem icon (clock + key)
    draw.ellipse((margin, 28, margin + 96, 124), fill="#FFE14D", outline="#FFFFFF", width=4)
    draw.ellipse((margin + 14, 42, margin + 82, 110), fill="#141A29")
    draw.line((margin + 48, 76, margin + 48, 52), fill="#FFE14D", width=5)
    draw.line((margin + 48, 76, margin + 68, 86), fill="#FF4757", width=5)

    draw.text((margin + 118, 34), "IN THIS TOWN...  |  BRAMBLEBROOK WORLD KIT (STAGE 0F)", fill="#FFFFFF", font=title_font)
    draw.text((margin + 118, 92), "8 Locations (Day / Sunset / Night)  •  11 Recurring Cast + Random NPC  •  12 Consequence VFX  •  16 Procedural Animations", fill="#9FB0C9", font=sub_font)

    # Color Palette Swatches on right side of header
    swatches = ["#FFE14D", "#1E8B8A", "#FF4757", "#6A8CB5", "#D4BC9C", "#4C7A3D", "#9E533B", "#2E353E"]
    sx = total_w - margin - len(swatches) * 34
    draw.text((sx, 36), "TOWN PALETTE", fill="#9FB0C9", font=badge_font)
    for i, col in enumerate(swatches):
        draw.rounded_rectangle((sx + i * 34, 68, sx + i * 34 + 28, 116), radius=5, fill=col, outline="#FFFFFF", width=1)

    cur_y = header_h + 26
    cur_y = draw_section(canvas, draw, "1. LOCATIONS (8 REUSABLE 3D SETS — DAY / SUNSET / NIGHT PRESETS)", data["locations"], 4, cur_y, margin, gap, loc_tile_w, loc_tile_h)
    cur_y = draw_section(canvas, draw, "2. CHARACTER CAST (11 RECURRING + SEEDED RANDOM NPC — LIVE PROCEDURAL POSES)", data["characters"], 6, cur_y, margin, gap, char_tile_w, char_tile_h)
    cur_y = draw_section(canvas, draw, "3. CONSEQUENCE VFX LIBRARY (12 PARAMETERIZED REAL-TIME 3D EFFECTS)", data["vfx"], 6, cur_y, margin, gap, vfx_tile_w, vfx_tile_h)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    canvas.save(out_path, format="PNG")
    print(f"[contact-sheet] Saved {out_path} ({total_w}x{total_h})")


if __name__ == "__main__":
    main()
