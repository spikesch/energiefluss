# Copyright (C) 2026 spikesch
# SPDX-License-Identifier: GPL-3.0-or-later
# Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md

"""Turn generated sheets of glass weather figures into card assets.

Each source in dev/assets is a picture of figures on one flat dark-blue
background, laid out in a grid (see SOURCES; the prompt for the main sheet is
dev/assets/weather-prompt.md). Each cell used gets the background removed with
"colour to alpha" (as in glass_assets.py, so soft glass edges keep their
transparency; the background colour is measured along the cell's own edge),
is cropped to its figure and scaled.

Output: frontend/public/weather/<name>.png and frontend/src/weather-asset.ts.
A figure the card finds no picture for is drawn as glass vectors instead.

Run: python dev/weather_assets.py            (all)
     python dev/weather_assets.py sun cloud  (only these; the others keep their old picture)
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

from glass_assets import ASSETS, NOISE, PUBLIC, SRC_TS, colour_to_alpha

# file stem in dev/assets, columns, rows, the cells' names left to right and top to
# bottom (None: not used). Names are the card's (weather.ts, weather-glass.ts).
SOURCES = [
    # the main sheet: empty clouds, the falling things on their own
    ("weather-source", 4, 3, [
        "sun", "moon", "sunCloud", "moonCloud",
        "cloud", "rainCloud", "stormCloud", "windCloud",
        "drop", "flake", "hail", "bolt",
    ]),
    # a second sheet: most clouds there have their rain painted in; only the fog is used
    ("weather-source-2", 4, 3, [None] * 11 + ["fog"]),
    # the frozen cloud with icicles (hail)
    ("weather-ice", 1, 1, ["iceCloud"]),
    # night versions of the clouds: a crescent moon peeking out behind, a few stars
    # (dev/assets/weather-prompt.md, second prompt); the card takes "<name>Night" at night
    ("weather-night", 3, 2, [
        "cloudNight", "rainCloudNight", "stormCloudNight",
        "windCloudNight", "fogNight", "iceCloudNight",
    ]),
]
# longest side in px: figures are shown at about 60 px, the small falling things
# at about 4 px, the bolt at about 15 px
SIZE = {"drop": 48, "flake": 48, "hail": 48, "bolt": 96}
FIGURE_SIZE = 256
NAMES = [n for _, _, _, names in SOURCES for n in names if n]
OUT = PUBLIC / "weather"
MARGIN = 4  # px around the figure, in source pixels
EDGE = 0.03  # share of each cell's edge left out (a neighbour's glow reaching in)
EDGES = {"weather-night": 0.005}  # sheets whose figures reach further out (the wind swirls)
RIM = 6  # px along the cell's edge that the background colour is measured on


def find(stem: str) -> Path | None:
    for ext in ("png", "jpg", "jpeg", "webp"):
        p = ASSETS / f"{stem}.{ext}"
        if p.exists():
            return p
    return None


def cut(rgb: np.ndarray, name: str) -> None:
    rim = np.concatenate([rgb[:RIM].reshape(-1, 3), rgb[-RIM:].reshape(-1, 3), rgb[:, :RIM].reshape(-1, 3), rgb[:, -RIM:].reshape(-1, 3)])
    bg = np.median(rim, axis=0)
    rgba = colour_to_alpha(rgb, bg)
    a = rgba[..., 3].astype(float)
    rgba[..., 3] = np.clip((a - NOISE) * 255 / (255 - NOISE), 0, 255).astype(np.uint8)
    ys, xs = np.nonzero(rgba[..., 3] > 40)
    if not len(xs):
        print(f"  {name}: leer, übersprungen")
        return
    h, w = rgba.shape[:2]
    x0, x1 = max(xs.min() - MARGIN, 0), min(xs.max() + MARGIN, w - 1)
    y0, y1 = max(ys.min() - MARGIN, 0), min(ys.max() + MARGIN, h - 1)
    crop = Image.fromarray(rgba[y0 : y1 + 1, x0 : x1 + 1], "RGBA")
    k = SIZE.get(name, FIGURE_SIZE) / max(crop.size)
    out = crop.resize((max(1, round(crop.width * k)), max(1, round(crop.height * k))), Image.LANCZOS)
    out.save(OUT / f"{name}.png", optimize=True)
    touches = [s for s, hit in (("links", x0 == 0), ("rechts", x1 == w - 1), ("oben", y0 == 0), ("unten", y1 == h - 1)) if hit]
    warn = f"  ACHTUNG: reicht an den Zellrand ({', '.join(touches)})" if touches else ""
    print(f"  {name}: {out.width}x{out.height}, Hintergrund {bg.round()}{warn}")


def main(only: set[str]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for stem, cols, rows, names in SOURCES:
        src = find(stem)
        if not src:
            print(f"{stem}: fehlt, übersprungen")
            continue
        rgb = np.asarray(Image.open(src).convert("RGB")).astype(float)
        h, w = rgb.shape[:2]
        print(f"{src.name}: {w}x{h}")
        edge = EDGES.get(stem, EDGE)
        for i, name in enumerate(names):
            if not name or (only and name not in only):
                continue
            r, c = divmod(i, cols)
            cx0, cx1 = round(w * (c + edge) / cols), round(w * (c + 1 - edge) / cols)
            cy0, cy1 = round(h * (r + edge) / rows), round(h * (r + 1 - edge) / rows)
            cut(rgb[cy0:cy1, cx0:cx1], name)
    write_ts()


def write_ts() -> None:
    """weather-asset.ts from the pictures that are there."""
    names = [n for n in NAMES if (OUT / f"{n}.png").exists()]
    lines = [
        "// Copyright (C) 2026 spikesch",
        "// SPDX-License-Identifier: GPL-3.0-or-later",
        "// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md",
        "// Generated by dev/weather_assets.py - do not edit.",
        "// Glass weather pictures in frontend/public/weather/ (sun, cloud, raindrop ...).",
        "// A figure without a picture is drawn as glass vectors (see weather-glass.ts).",
    ]
    head = "export const WEATHER_IMAGES: Record<string, { file: string; width: number; height: number }> = {"
    if names:
        lines.append(head)
        for n in names:
            with Image.open(OUT / f"{n}.png") as im:
                lines.append(f'  {n}: {{ file: "{n}.png", width: {im.width}, height: {im.height} }},')
        lines.append("};")
    else:
        lines.append(head + "};")
    lines.append("")
    (SRC_TS / "weather-asset.ts").write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"frontend/src/weather-asset.ts: {len(names)} Bilder")


if __name__ == "__main__":
    main(set(sys.argv[1:]))
