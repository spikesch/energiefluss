// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
// A small animated weather scene in the glass look, drawn in its own box of
// BOX_W x BOX_H card units (the falling drops reach a little below it). Each
// figure is a glass picture from weather-asset.ts if there is one, else glass
// vectors in the card's style. Only CSS transforms and opacity move, no filters.
// Like the balls in the tubes it always moves (also with "reduce motion" set): the
// whole scene floats gently up and down, as the figures in the rain app do.

import { css, svg, nothing, type SVGTemplateResult } from "lit";
import { WEATHER_IMAGES } from "./weather-asset";
import type { WeatherFall, WeatherScene } from "./weather";

export const BOX_W = 46;
export const BOX_H = 30;
const BASE_URL = import.meta.url.replace(/[^/]*$/, "") + "weather/";

// Tabler's cloud outline (24 x 24 box; spans x 2..21.5, y 5.5..18)
const CLOUD =
  "M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773" +
  "c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487z";
const CLOUD_MID_X = 11.75;
const CLOUD_BOTTOM = 18;

type Tint = "light" | "rain" | "storm" | "mist";
const TINTS: Record<Tint, { fill: string; alpha: number; rim: string; rimAlpha: number }> = {
  light: { fill: "#cfe6ff", alpha: 0.16, rim: "#dff1ff", rimAlpha: 0.75 },
  rain: { fill: "#86a9d6", alpha: 0.26, rim: "#c6defa", rimAlpha: 0.7 },
  storm: { fill: "#46587a", alpha: 0.5, rim: "#b2c6e4", rimAlpha: 0.65 },
  mist: { fill: "#dbe9ff", alpha: 0.1, rim: "#e6f2ff", rimAlpha: 0.35 },
};

/** A glass picture centred on (cx, cy), fitted into w x h; null if there is none. */
function pic(name: string, cx: number, cy: number, w: number, h: number, cls = ""): SVGTemplateResult | null {
  const p = WEATHER_IMAGES[name];
  if (!p) return null;
  const k = Math.min(w / p.width, h / p.height);
  const iw = p.width * k;
  const ih = p.height * k;
  return svg`<image class=${cls || nothing} href=${BASE_URL + p.file} x=${(cx - iw / 2).toFixed(2)} y=${(cy - ih / 2).toFixed(2)}
    width=${iw.toFixed(2)} height=${ih.toFixed(2)} />`;
}

/** Glass cloud, its middle at x = cx, its bottom at y = bottom, `k` times Tabler's size. Frosted:
 *  what is behind it (the sun, another cloud) does not show through. */
function cloud(cx: number, bottom: number, k: number, tint: Tint, flicker = false): SVGTemplateResult {
  const t = TINTS[tint];
  const tx = cx - CLOUD_MID_X * k;
  const ty = bottom - CLOUD_BOTTOM * k;
  return svg`<g class="wx-drift"><g transform=${`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k})`}>
    <path d=${CLOUD} transform="translate(.35 .8)" fill="#020a14" fill-opacity="0.28" />
    <path d=${CLOUD} fill="#0c2c4a" fill-opacity="0.82" />
    <path d=${CLOUD} fill=${t.fill} fill-opacity=${t.alpha} />
    <path d=${CLOUD} fill="url(#ef-slab)" stroke=${t.rim} stroke-opacity=${t.rimAlpha} stroke-width=${(0.85 / k).toFixed(3)}
      stroke-linejoin="round" />
    ${flicker ? svg`<path class="wx-flicker" d=${CLOUD} fill="#fff6cf" />` : nothing}
    <ellipse cx="10.6" cy="7.4" rx="2.6" ry="1.05" transform="rotate(-18 10.6 7.4)" fill="#ffffff" fill-opacity="0.32" />
    <ellipse cx="4.6" cy="10.6" rx="1.4" ry=".6" transform="rotate(-30 4.6 10.6)" fill="#ffffff" fill-opacity="0.22" />
  </g></g>`;
}

/** Glass sun with slowly turning rays and a breathing halo. */
function sun(cx: number, cy: number, r: number): SVGTemplateResult {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return svg`<line x1=${(cx + c * r * 1.32).toFixed(2)} y1=${(cy + s * r * 1.32).toFixed(2)}
      x2=${(cx + c * r * 1.68).toFixed(2)} y2=${(cy + s * r * 1.68).toFixed(2)} />`;
  });
  return svg`<g>
    <circle class="wx-pulse" cx=${cx} cy=${cy} r=${r * 2.3} fill="url(#ef-wx-sun)" />
    <g class="wx-spin" stroke="#ffd43b" stroke-opacity="0.85" stroke-width=${(r * 0.13).toFixed(2)} stroke-linecap="round">${rays}</g>
    <circle cx=${cx} cy=${cy} r=${r} fill="#ffd43b" fill-opacity="0.38" stroke="#fff1b0" stroke-opacity="0.9" stroke-width=".7" />
    <circle cx=${cx} cy=${cy} r=${r} fill="url(#ef-ball)" />
    <circle cx=${cx - 0.32 * r} cy=${cy - 0.36 * r} r=${r * 0.3} fill="#ffffff" fill-opacity="0.55" />
  </g>`;
}

/** Glass crescent moon, opening to the right. */
function moon(cx: number, cy: number, r: number): SVGTemplateResult {
  const k = r / 7;
  const d = "M2 -6.7A7 7 0 1 0 2 6.7A5.6 5.6 0 1 1 2 -6.7Z";
  return svg`<g>
    <circle class="wx-pulse" cx=${cx - r * 0.25} cy=${cy} r=${r * 2.1} fill="url(#ef-wx-moon)" />
    <g transform=${`translate(${cx} ${cy}) rotate(-18) scale(${k.toFixed(3)})`}>
      <path d=${d} fill="#dbe9ff" fill-opacity="0.32" stroke="#eef6ff" stroke-opacity="0.9" stroke-width=${(0.7 / k).toFixed(3)} />
      <path d=${d} fill="url(#ef-ball)" />
      <ellipse cx="-4.6" cy="-2.6" rx="1.1" ry="2" transform="rotate(30 -4.6 -2.6)" fill="#ffffff" fill-opacity="0.4" />
    </g>
  </g>`;
}

const SPARKLE = "M0 -1.6L.32 -.32L1.6 0L.32 .32L0 1.6L-.32 .32L-1.6 0L-.32 -.32Z";
function stars(points: [number, number, number][]): SVGTemplateResult {
  return svg`${points.map(
    ([x, y, delay]) => svg`<g transform=${`translate(${x} ${y})`}><path class="wx-twinkle" d=${SPARKLE} fill="#eaf6ff"
      style=${`animation-delay:${delay}s`} /></g>`,
  )}`;
}

// what falls: start x, delay (s); all start just below the cloud
const DROP = "M0 -1.7C.5 -.7 .95 -.05 .95 .45A.95 .95 0 0 1 -.95 .45C-.95 -.05 -.5 -.7 0 -1.7Z";
const LANES: Record<WeatherFall, [number, number][]> = {
  rain: [[14, 0], [19.5, 0.55], [25, 0.25], [30.5, 0.8], [17, 0.95], [28, 0.4]],
  pour: [[12, 0], [15.5, 0.3], [19, 0.12], [22.5, 0.45], [26, 0.2], [29.5, 0.55], [33, 0.05], [17, 0.6], [27, 0.35]],
  snow: [[14, 0], [20, 1.1], [26, 0.5], [31, 1.7], [17, 2.2], [29, 2.8]],
  sleet: [[14, 0], [19.5, 0.9], [25, 0.3], [30.5, 1.3], [22, 1.8]],
  hail: [[14, 0], [19, 0.35], [24, 0.15], [29, 0.5], [33, 0.25]],
};
const DURATION: Record<WeatherFall, number> = { rain: 1.15, pour: 0.7, snow: 3.4, sleet: 1.6, hail: 0.75 };

function particle(kind: "drop" | "flake" | "hail"): SVGTemplateResult {
  const p = pic(kind, 0, 0, 3.2, 3.2);
  if (p) return p;
  if (kind === "drop")
    return svg`<path d=${DROP} fill="#9fd4ff" fill-opacity="0.6" stroke="#dcf2ff" stroke-opacity="0.85" stroke-width=".3" />`;
  if (kind === "hail")
    return svg`<circle r=".9" fill="#e4f4ff" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.8" stroke-width=".3" />`;
  return svg`<g stroke="#eef8ff" stroke-opacity="0.95" stroke-width=".38" stroke-linecap="round">
    <line x1="-1.3" y1="0" x2="1.3" y2="0" /><line x1="-.65" y1="-1.13" x2=".65" y2="1.13" /><line x1="-.65" y1="1.13" x2=".65" y2="-1.13" />
  </g>`;
}

function falling(kind: WeatherFall, top: number): SVGTemplateResult {
  const dur = DURATION[kind];
  return svg`${LANES[kind].map(([x, delay], i) => {
    const shape = kind === "snow" || (kind === "sleet" && i % 2) ? "flake" : kind === "hail" ? "hail" : "drop";
    const cls = shape === "flake" ? "wx-snow" : kind === "pour" ? "wx-fall wx-slant" : "wx-fall";
    return svg`<g transform=${`translate(${x} ${top})`}><g class=${cls}
      style=${`animation-duration:${dur}s;animation-delay:${(-delay * dur * 1.3).toFixed(2)}s`}>${particle(shape)}</g></g>`;
  })}`;
}

function bolt(): SVGTemplateResult {
  return svg`<g class="wx-flash">
    <circle cx="23" cy="29" r="9" fill="url(#ef-wx-bolt)" />
    ${pic("bolt", 23, 29.5, 8, 11) ??
    svg`<path d="M24.6 21.5L19.6 30.2H23.2L20.8 37.2L28.4 27.4H24.6L27 21.5Z" fill="#ffe066" fill-opacity="0.9"
      stroke="#fff7c2" stroke-opacity="0.9" stroke-width=".45" stroke-linejoin="round" />`}
  </g>`;
}

function wind(): SVGTemplateResult {
  const gusts = [
    ["M3 12H24C28 12 29.5 8 26.5 6.8", 0],
    ["M7 18.5H34C38 18.5 39.5 22.5 36.5 23.6", 0.9],
    ["M1 24H20", 1.7],
  ] as const;
  return svg`<g fill="none" stroke="#d5ecff" stroke-opacity="0.8" stroke-width=".9" stroke-linecap="round">
    ${gusts.map(([d, delay]) => svg`<path class="wx-gust" d=${d} pathLength="60" style=${`animation-delay:-${delay}s`} />`)}
  </g>`;
}

/** The picture for the figure: at night a cloud's night picture (moon behind it), if there is one. */
function picName(scene: WeatherScene): string {
  const night = `${scene.body}Night`;
  return scene.night && WEATHER_IMAGES[night] ? night : scene.body;
}

/** The figure itself (without what falls from it). */
function body(scene: WeatherScene): SVGTemplateResult {
  const img = pic(picName(scene), BOX_W / 2, BOX_H / 2, BOX_W, BOX_H, "wx-drift");
  if (img) return img;
  const mid = BOX_W / 2;
  switch (scene.body) {
    case "sun":
      return sun(mid, 15, 7.5);
    case "moon":
      return moon(mid + 1, 15, 8.5);
    case "sunCloud":
      return svg`${sun(mid - 6, 11, 6)}${cloud(mid + 3, 27, 1.3, "light")}`;
    case "moonCloud":
      return svg`${moon(mid - 5, 10.5, 6.8)}${cloud(mid + 3, 27, 1.3, "light")}`;
    case "cloud":
      if (scene.fall) return cloud(mid, 26, 1.5, "light");
      return svg`${cloud(mid + 6, 18, 0.85, "light")}${cloud(mid - 1, 26, 1.45, "light")}`;
    case "rainCloud":
    case "iceCloud":
      return cloud(mid, 26, 1.5, "rain");
    case "windCloud":
      return cloud(mid, 24, 1.45, "light");
    case "stormCloud":
      return cloud(mid, 25, 1.5, "storm", scene.flash);
    case "fog":
      return svg`${cloud(mid, 20, 1.3, "mist")}
        ${[[18, 30, 0], [22, 22, 1], [26, 27, 0]].map(
          ([y, w, odd]) => svg`<rect class=${odd ? "wx-slide wx-back" : "wx-slide"} x=${(mid - w / 2).toFixed(1)} y=${y} width=${w}
            height="1.8" rx=".9" fill="#dbeaff" fill-opacity="0.16" stroke="#e6f2ff" stroke-opacity="0.4" stroke-width=".35" />`,
        )}`;
  }
}

/** The whole scene in its BOX_W x BOX_H box. */
export function weatherScene(scene: WeatherScene): SVGTemplateResult {
  // the pictures' clouds reach down to the box's bottom; the drawn ones end a little above it
  const top = WEATHER_IMAGES[picName(scene)] ? 28.5 : scene.body === "stormCloud" ? 26.5 : 27.5;
  return svg`<g class="wx">
    ${scene.stars ? stars([[6, 7, 0], [40, 13, 1.2], [37, 27, 2.1], [8, 24, 0.6]]) : nothing}
    ${scene.flash ? bolt() : nothing}
    ${body(scene)}
    ${scene.fall ? falling(scene.fall, top) : nothing}
    ${scene.wind && !WEATHER_IMAGES[picName(scene)] ? wind() : nothing /* the picture blows by itself */}
  </g>`;
}

/** Gradients the scene uses (besides the card's ef-slab and ef-ball). */
export const weatherDefs = svg`
  <radialGradient id="ef-wx-sun">
    <stop offset="0" stop-color="#ffd43b" stop-opacity="0.5" />
    <stop offset="0.45" stop-color="#ffc533" stop-opacity="0.16" />
    <stop offset="1" stop-color="#ffc533" stop-opacity="0" />
  </radialGradient>
  <radialGradient id="ef-wx-moon">
    <stop offset="0" stop-color="#a9c8ff" stop-opacity="0.38" />
    <stop offset="0.5" stop-color="#a9c8ff" stop-opacity="0.1" />
    <stop offset="1" stop-color="#a9c8ff" stop-opacity="0" />
  </radialGradient>
  <radialGradient id="ef-wx-bolt">
    <stop offset="0" stop-color="#fff2a8" stop-opacity="0.55" />
    <stop offset="1" stop-color="#ffe066" stop-opacity="0" />
  </radialGradient>`;

export const weatherStyles = css`
  .wx {
    animation: wx-float 4.2s ease-in-out infinite;
  }
  .wx .wx-drift,
  .wx .wx-spin,
  .wx .wx-pulse,
  .wx .wx-twinkle,
  .wx .wx-flash,
  .wx .wx-flicker,
  .wx .wx-slide {
    transform-box: fill-box;
    transform-origin: center;
  }
  .wx-drift {
    animation: wx-drift 7s ease-in-out infinite alternate;
  }
  .wx-spin {
    animation: wx-spin 40s linear infinite;
  }
  .wx-pulse {
    animation: wx-pulse 4.5s ease-in-out infinite alternate;
  }
  .wx-twinkle {
    animation: wx-twinkle 3.2s ease-in-out infinite;
  }
  /* before an animation starts: a little below the cloud */
  .wx-fall,
  .wx-snow {
    transform: translateY(3.5px);
  }
  .wx-fall {
    opacity: 0.9;
    animation: wx-fall 1s linear infinite;
  }
  .wx-slant {
    animation-name: wx-slant;
  }
  .wx-snow {
    opacity: 0.9;
    animation: wx-snow 3s linear infinite;
  }
  .wx-flash {
    opacity: 0.85;
    animation: wx-flash 5s linear infinite;
  }
  .wx-flicker {
    opacity: 0;
    animation: wx-flicker 5s linear infinite;
  }
  .wx-gust {
    stroke-dasharray: 16 44;
    stroke-dashoffset: 0;
    animation: wx-gust 2.6s ease-in-out infinite;
  }
  .wx-slide {
    animation: wx-slide 6s ease-in-out infinite alternate;
  }
  .wx-back {
    animation-direction: alternate-reverse;
  }
  @keyframes wx-float {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(0.6px, -2.2px); }
  }
  @keyframes wx-drift {
    from { transform: translateX(-0.8px); }
    to { transform: translateX(0.8px); }
  }
  @keyframes wx-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes wx-pulse {
    from { opacity: 0.75; transform: scale(0.94); }
    to { opacity: 1; transform: scale(1.06); }
  }
  @keyframes wx-twinkle {
    0%, 100% { opacity: 0.25; transform: scale(0.6); }
    50% { opacity: 1; transform: scale(1); }
  }
  @keyframes wx-fall {
    0% { transform: translateY(0); opacity: 0; }
    15% { opacity: 0.95; }
    75% { opacity: 0.9; }
    100% { transform: translateY(10px); opacity: 0; }
  }
  @keyframes wx-slant {
    0% { transform: translate(0, 0) rotate(12deg); opacity: 0; }
    15% { opacity: 0.95; }
    75% { opacity: 0.9; }
    100% { transform: translate(-2.2px, 10px) rotate(12deg); opacity: 0; }
  }
  @keyframes wx-snow {
    0% { transform: translate(0, 0) rotate(0deg); opacity: 0; }
    15% { opacity: 0.95; }
    50% { transform: translate(1.2px, 5px) rotate(90deg); }
    80% { opacity: 0.9; }
    100% { transform: translate(-0.6px, 10px) rotate(180deg); opacity: 0; }
  }
  @keyframes wx-flash {
    0%, 84%, 100% { opacity: 0; }
    86% { opacity: 1; }
    88% { opacity: 0.25; }
    90% { opacity: 1; }
    95% { opacity: 0; }
  }
  @keyframes wx-flicker {
    0%, 84%, 100% { opacity: 0; }
    86% { opacity: 0.3; }
    88% { opacity: 0.05; }
    90% { opacity: 0.25; }
    95% { opacity: 0; }
  }
  @keyframes wx-gust {
    0% { stroke-dashoffset: 16; opacity: 0; }
    20% { opacity: 1; }
    80% { opacity: 1; }
    100% { stroke-dashoffset: -60; opacity: 0; }
  }
  @keyframes wx-slide {
    from { transform: translateX(-1.8px); }
    to { transform: translateX(1.8px); }
  }
`;
