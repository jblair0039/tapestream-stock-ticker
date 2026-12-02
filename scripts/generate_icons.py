#!/usr/bin/env python3
"""
Generate Chrome Extension icons for C-SPAN Modern Stock Ticker.
Produces 16x16, 32x32, 48x48, and 128x128 PNG icons.
"""

import os
from PIL import Image, ImageDraw

def create_ticker_icon(size):
    # Create image with RGBA
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Outer rounded rectangle (dark slate / obsidian metallic background)
    corner_radius = max(2, int(size * 0.22))
    bg_color = (13, 17, 23, 255) # #0d1117
    border_color = (48, 54, 61, 255) # subtle border

    # Draw background box
    draw.rounded_rectangle(
        [(0, 0), (size - 1, size - 1)],
        radius=corner_radius,
        fill=bg_color,
        outline=border_color,
        width=max(1, int(size * 0.04))
    )

    # Draw stylized ticker elements:
    # A glowing upward green candlestick / bar, a red downward bar, and a cyan baseline
    pad = int(size * 0.18)
    w = size - 2 * pad
    h = size - 2 * pad

    # Baseline tape line (subtle cyan/slate)
    baseline_y = int(pad + h * 0.55)
    draw.line(
        [(pad, baseline_y), (pad + w, baseline_y)],
        fill=(56, 189, 248, 160), # cyan #38bdf8
        width=max(1, int(size * 0.04))
    )

    # Bar 1: Green up bar
    b1_x = int(pad + w * 0.15)
    b_width = max(2, int(w * 0.2))
    b1_top = int(pad + h * 0.15)
    b1_bottom = baseline_y
    draw.rectangle(
        [(b1_x, b1_top), (b1_x + b_width, b1_bottom)],
        fill=(16, 185, 129, 255) # emerald #10b981
    )
    # Wick on bar 1
    wick1_x = b1_x + b_width // 2
    draw.line(
        [(wick1_x, int(pad + h * 0.05)), (wick1_x, b1_bottom + int(h * 0.15))],
        fill=(52, 211, 153, 255),
        width=max(1, int(size * 0.03))
    )

    # Bar 2: Red down bar
    b2_x = int(pad + w * 0.55)
    b2_top = baseline_y
    b2_bottom = int(pad + h * 0.85)
    draw.rectangle(
        [(b2_x, b2_top), (b2_x + b_width, b2_bottom)],
        fill=(239, 68, 68, 255) # crimson #ef4444
    )
    # Wick on bar 2
    wick2_x = b2_x + b_width // 2
    draw.line(
        [(wick2_x, baseline_y - int(h * 0.12)), (wick2_x, int(pad + h * 0.95))],
        fill=(248, 113, 113, 255),
        width=max(1, int(size * 0.03))
    )

    # For larger sizes, draw subtle glowing arrow on top right
    if size >= 48:
        arrow_color = (0, 245, 155, 230)
        ax = pad + w - int(w * 0.18)
        ay = pad + int(h * 0.15)
        asize = int(w * 0.16)
        draw.polygon(
            [(ax, ay + asize), (ax + asize, ay + asize), (ax + asize // 2, ay)],
            fill=arrow_color
        )

    return img

if __name__ == '__main__':
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    icons_dir = os.path.join(base_dir, 'icons')
    os.makedirs(icons_dir, exist_ok=True)

    for s in [16, 32, 48, 128]:
        icon = create_ticker_icon(s)
        out_path = os.path.join(icons_dir, f'icon{s}.png')
        icon.save(out_path, 'PNG')
        print(f"Generated {out_path} ({s}x{s})")
