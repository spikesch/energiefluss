// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
// "Wattrio Glas": same data, layout and editor as the classic card, drawn
// as 2.5D glass: glass slabs, glass tubes with glowing balls running through
// them, a glass house and pylon and batteries filled with moving liquid.
// Everything animated stays filter-free so the card stays light on the CPU.

import { css, svg, nothing, type PropertyValues, type SVGTemplateResult } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import {
  BATTERY_RIGHT,
  EnergieflussCard,
  VIEW_W,
  LOAD_PW,
  LOAD_X0,
  LOAD_X1,
  LOAD_XP,
  MIN_FLOW_W,
  STORE_H,
  rowCount,
  type LoadGroup,
} from "./energiefluss-card";
import {
  colourBalls,
  fitLabel,
  fmtCents,
  fmtEnergy,
  fmtPercent,
  fmtPower,
  num,
  pathLength,
  shortName,
  trainBalls,
  type BallKind,
} from "./format";
import { ICONS, iconFor, type IconName } from "./icons";
import { CAR_IMAGE } from "./car-asset";
import { INVERTER_IMAGE } from "./inverter-asset";
import { pickWeatherEntity, sceneFor, WEATHER_NAMES } from "./weather";
import { BOX_H as WX_BOX_H, BOX_W as WX_W, weatherDefs, weatherScene, weatherStyles } from "./weather-glass";
import { SOLAR_IMAGE } from "./solar-asset";

// blue, green and orange; red-orange only for backup
const GLASS = {
  solar: "#ffd43b", // yellow, clearly apart from the other sources
  battery: "#3ee08f",
  grid: "#4db2ff",
  home: "#2fd4b4",
  flexible: "#3f86ff",
  backup: "#ff6a3d",
  inverter: "#a8d4ff",
};

const RIM = "#cfeaff"; // bright glass edge

/** Balls and blobs in a muted tone of their colour: less saturated and a little
 *  darker, so the flow looks calm instead of fairground-bright. */
const BALL_SATURATION = 0.72;
const BALL_BRIGHTNESS = 0.93;
const BALL_GLOW = 0.6; // share of the full halo
function muted(colour: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(colour);
  if (!m) return colour;
  const n = parseInt(m[1], 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const luma = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const out = rgb.map((c) => Math.round(Math.min(255, Math.max(0, (luma + BALL_SATURATION * (c - luma)) * BALL_BRIGHTNESS))));
  return `#${out.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

type Seg = [number, number, number, number];

/** A ball running into a blob: when (s, repeating every period) and how big. */
interface Hit {
  at: number;
  period: number;
  big: boolean;
}

/** The timetable of one line: which train runs (its signature), since when
 *  (epoch, s) and how often it comes (period, s). */
interface TrainSlot {
  sig: string;
  epoch: number;
  period: number;
}

/** When the train in `slot` begins its next round after `now` (its epoch if it has not left yet). */
function nextRound(slot: TrainSlot, now: number): number {
  if (now <= slot.epoch) return slot.epoch;
  return slot.epoch + Math.ceil((now - slot.epoch) / slot.period) * slot.period;
}

/** One ball of a train: its route, size and timing. */
interface Ball {
  route: string;
  forward: boolean;
  r: number;
  begin: number; // s: when it starts at its route's start (forward) or end (backward)
  travel: number; // s on its route
  period: number; // s until the train comes again
}

// surface offsets of the sloshing liquid (left end, two control points, right end)
const LIQUID_SHAPES = [
  [0, -2.2, 2.2, 0],
  [1.6, 2.4, -1.8, -1.2],
  [-1.2, -1, 2, 1.4],
  [0.8, 2.2, -2.4, 0.4],
];
// Every line carries a calm train of balls at constant speed. Its balls count
// the power (see trainBalls): a big ball per 1000 W, a medium one per 100 W,
// a small one per 10 W.
const TRAIN_SPEED = 26; // px per second
const TRAIN_GAP = 2.5; // px of air between two balls
const TRAIN_PAUSE = 0.7; // s between two trains
const BAT_H = 72; // glass battery: cap at top, cylinder down to top + BAT_H
const BAT_STAGGER = 0.6; // share of the classic up/down offset between batteries
const FONT_SCALE = 0.7; // all text smaller than in the classic look
const BALL_BIG = 5.2;
const BALL_MEDIUM = 3.3;
const BALL_SMALL = 1.6;
const BALL_R: Record<BallKind, number> = { big: BALL_BIG, medium: BALL_MEDIUM, small: BALL_SMALL };
// a load list's trains run one after another: between the last wagon of one
// and the loco of the next there is room for two medium balls (with their air)
const LOAD_TRAIN_GAP = 2 * (2 * BALL_MEDIUM) + 3 * TRAIN_GAP;

// where trains end and new ones start: a mercury blob on the edge of each
// glass box, where its line to the inverter attaches (clear of the numbers)
// PV: flat string tiles in two rows, the PV total box right below them
// PV: a glass solar panel picture; the four string values sit on its quarters
const SOLAR_X = 6;
const SOLAR_Y = 0;
const SOLAR_W = 130;
const SOLAR_K = SOLAR_W / SOLAR_IMAGE.width; // card units per picture pixel
const SOLAR_URL = import.meta.url.replace(/[^/]*$/, "") + SOLAR_IMAGE.file;
// the weather: in the gap between the panel's top right corner and the page's glass
// wordmark, a little over the corner (both are glass); placed by hand on the test instance
const WX_X = 122.9;
const WX_Y = 0.8;
const WX_K = 1.23; // scale of the scene (drawn in its own units, see weather-glass.ts)
const WX_TEMP_GAP = 15; // baseline of the temperature below the scene's box
const WX_FIGURE_RIGHT = 41; // right edge of a typical figure in the scene's units (its box is wider)
const PANEL_FRAME = 0; // FACE is already the inner edge of the panel's glass frame
const LABEL_GAP = 3.5; // air around each label: to the frame and between labels
const LABEL_W = 44; // nominal label box, only used to pass its middle around
const LABEL_H = 18;
type Pt2 = [number, number];
// the panel's face in card units: top left, top right, bottom right, bottom left
const FACE = SOLAR_IMAGE.face.map(([x, y]) => [SOLAR_X + x * SOLAR_K, SOLAR_Y + y * SOLAR_K] as Pt2);
/** Point on the face at (u, v) in 0..1 (bilinear, follows the slight perspective). */
const onFace = (u: number, v: number): Pt2 => {
  const [tl, tr, br, bl] = FACE;
  const top = [tl[0] + (tr[0] - tl[0]) * u, tl[1] + (tr[1] - tl[1]) * u];
  const bottom = [bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u];
  return [top[0] + (bottom[0] - top[0]) * v, top[1] + (bottom[1] - top[1]) * v];
};
interface StringLabel {
  corners: Pt2[];
  middle: Pt2;
  size: Pt2;
}
/** The string labels as quadrilaterals on the face with an even gap to the frame and
 *  to each other, sized by the number of strings: 3-4 fill the quarters (top left, top
 *  right, bottom left, bottom right), 2 the left and right half, 1 the whole face. */
const labelsFor = (n: number): StringLabel[] => {
  const [tl, tr, , bl] = FACE;
  const w = Math.hypot(tr[0] - tl[0], tr[1] - tl[1]);
  const h = Math.hypot(bl[0] - tl[0], bl[1] - tl[1]);
  const eu = (PANEL_FRAME + LABEL_GAP) / w; // edge margin
  const ev = (PANEL_FRAME + LABEL_GAP) / h;
  const gu = LABEL_GAP / w; // half of it on each side of the middle
  const gv = LABEL_GAP / h;
  const halves = (e: number, g: number) => [
    [e, 0.5 - g / 2],
    [0.5 + g / 2, 1 - e],
  ];
  const us = n === 1 ? [[eu, 1 - eu]] : halves(eu, gu);
  const vs = n <= 2 ? [[ev, 1 - ev]] : halves(ev, gv);
  return vs.flatMap(([v0, v1]) =>
    us.map(([u0, u1]) => ({
      corners: [onFace(u0, v0), onFace(u1, v0), onFace(u1, v1), onFace(u0, v1)],
      middle: onFace((u0 + u1) / 2, (v0 + v1) / 2),
      size: [(u1 - u0) * w, (v1 - v0) * h] as Pt2,
    })),
  );
};
const PV_BOX_Y = 82;
// "PV gesamt" lies in the panel's plane right below its face: the face's own
// perspective (see onFace) continued downwards, so its edges slant and
// converge exactly like the face's; a little wider than the face
const PV_U: [number, number] = [-0.06, 1.06]; // left / right edge (face: 0..1)
const PV_V: [number, number] = [1.17, 1.62]; // top / bottom edge (face: 0..1)
/** Point on the PV box's place, (u, v) from its top left (0, 0) to its bottom right (1, 1). */
const onPvBox = (u: number, v: number): Pt2 =>
  onFace(PV_U[0] + (PV_U[1] - PV_U[0]) * u, PV_V[0] + (PV_V[1] - PV_V[0]) * v);
const unit = ([x, y]: Pt2): Pt2 => {
  const l = Math.hypot(x, y);
  return [x / l, y / l];
};
// The box is the usual glass box (see _panel), laid into that plane: its top
// edge on the face's perspective, its left side along the panel's left side.
const PV_TL = onPvBox(0, 0);
const PV_TR = onPvBox(1, 0);
const PV_BL = onPvBox(0, 1);
const PV_W = Math.hypot(PV_TR[0] - PV_TL[0], PV_TR[1] - PV_TL[1]);
const PV_H = Math.hypot(PV_BL[0] - PV_TL[0], PV_BL[1] - PV_TL[1]);
const PV_ACROSS = unit([PV_TR[0] - PV_TL[0], PV_TR[1] - PV_TL[1]]);
const PV_DOWN = unit([PV_BL[0] - PV_TL[0], PV_BL[1] - PV_TL[1]]);
/** Inset of the side values in the PV box. */
const PV_PAD = 5;
/** Rough text width: characters times average glyph width (about 0.54 em in the card's font). */
const textW = (s: string, size: number) => s.length * size * 0.54;
/** Point (x along, y down, card units) on the laid-in box. */
const onPvGlass = (x: number, y: number): Pt2 => [
  PV_TL[0] + PV_ACROSS[0] * x + PV_DOWN[0] * y,
  PV_TL[1] + PV_ACROSS[1] * x + PV_DOWN[1] * y,
];
// corners: top left, top right, bottom right, bottom left
const PV_QUAD: Pt2[] = [onPvGlass(0, 0), onPvGlass(PV_W, 0), onPvGlass(PV_W, PV_H), onPvGlass(0, PV_H)];
const PV_MID: [number, number] = onPvGlass(PV_W, PV_H / 2); // "PV gesamt", middle of its right edge
const HOUSE_Y = 58; // top of the house value box (higher than in the classic look)
// The house sits right beside the inverter, at the same height (unless the
// layout below lifts it): its line leaves the inverter's right side (the
// cooling fins, about the middle of the body) or, for a house higher up, its
// top connector.
const SIDE_HOUSE = true;
const INV_RIGHT: [number, number] = [185, 140]; // picture px: right side of the body, about its middle
const SIDE_GAP = 32; // air between the inverter's right side and the house box

// Where the blocks sit, as shifts (card units) from their basic places. Tried out
// with the mouse on the test instance (29.11.); the lines between them follow.
type BlockId = "house" | "inv" | "store" | "car" | "grid" | "pv" | "lists";
type Offsets = Record<BlockId, [number, number]>;
const LAYOUT: Offsets = {
  house: [-12, -73],
  inv: [-35, -32],
  store: [5, -15],
  car: [-6, 1],
  grid: [0, 0],
  pv: [0, 0],
  lists: [16, -1],
};
const GRID_SAG = 10; // how far the grid cable hangs below its lower end
// the wallbox line leaves the inverter's bottom left of the storage line (picture px)
const INV_WALLBOX: [number, number] = [66, INVERTER_IMAGE.bottom[1]];
const SIDE_MIN_DX = 30; // the house beside the inverter needs a little extra width (lanes before the lists)
// the storage box sits higher than in the classic look (smaller inverter)
const GLASS_STORE_Y = 196;

const LIQUID_SPLINES = "0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1";

const segs = (list: Seg[], dx = 0, dy = 0): string =>
  list.map(([a, b, c, d]) => `M ${a + dx} ${b + dy} L ${c + dx} ${d + dy}`).join(" ");

// Glass pylon in a 0..66 x -4..100 box: front frame, back frame shifted by (7, -4).
const PYLON_LEGS: Seg[] = [
  [22, 40, 8, 86],
  [34, 40, 48, 86],
  [24, 10, 22, 40],
  [32, 10, 34, 40],
  [24, 10, 28, 2],
  [32, 10, 28, 2],
];
const PYLON_ARMS: Seg[] = [
  [12, 12, 44, 12],
  [12, 12, 23.5, 17],
  [44, 12, 32.5, 17],
  [6, 24, 50, 24],
  [6, 24, 22.7, 30],
  [50, 24, 33.3, 30],
  [2, 36, 54, 36],
  [2, 36, 22, 40],
  [54, 36, 34, 40],
];
const PYLON_BRACES: Seg[] = [
  [23.9, 12, 32.9, 24],
  [32.1, 12, 23.1, 24],
  [23.1, 24, 33.7, 36],
  [32.9, 24, 22.3, 36],
  [22, 40, 34, 40],
  [15.9, 60, 40.1, 60],
  [22, 40, 40.1, 60],
  [34, 40, 15.9, 60],
  [15.9, 60, 48, 86],
  [40.1, 60, 8, 86],
];
const PYLON_DEPTH: Seg[] = [
  [8, 86, 15, 82],
  [48, 86, 55, 82],
  [22, 40, 29, 36],
  [34, 40, 41, 36],
  [28, 2, 35, -2],
];
const PYLON_INSULATORS: [number, number][] = [
  [12, 12],
  [44, 12],
  [6, 24],
  [50, 24],
  [2, 36],
  [54, 36],
];
// where the pylon sits in the card (its 0,0) and its scale
const PYLON_X = 10;
const PYLON_Y = 122;
const PYLON_S = 0.7;
const PYLON_S_NO_CAR = 1.084; // without a car the room below the grid tile is free: a bigger pylon
const PYLON_H = 100; // height of the pylon drawing (its own units)
// the pylon's hexagonal plate and the whole drawing with its shadow (its own units)
const PLATE_X0 = -2.5;
const PLATE_W = 68;
const PYLON_TOP = -4;
const PYLON_BOTTOM = 104;
const TILE_GAP = 4; // air between the pylon's shadow and the grid tile
// left column below the pylon: grid tile, then wallbox
const TILE_X = 8;
const TILE_W = 48;
const PANEL_GAP = 1.25; // air between two load group panels
// load names: room up to the power column (its widest text, e.g. "2,10 kW",
// plus a little air) and an estimate of the width of one character
const POWER_TEXT_W = 30;
const NAME_CHAR_W = 4; // at the normal name size (measured about 2.9, room for capitals)
const NAME_CHAR_W_SMALL = 3.2; // at the small two-line size
const TOTAL_H = 15; // the "Gesamt" box above the load groups
const GRID_TILE_Y = 196;
// Glass inverter picture: its top connector sits right below the house box,
// all lines start or end at the tips of its connectors.
const INV_SCALE = 0.24; // card units per picture pixel
const INV_TOP: [number, number] = [250, 116]; // where the top connector's tip goes
const INV_URL = import.meta.url.replace(/[^/]*$/, "") + INVERTER_IMAGE.file;
const invAt = ([x, y]: [number, number]): [number, number] => [
  INV_TOP[0] + (x - INVERTER_IMAGE.top[0]) * INV_SCALE,
  INV_TOP[1] + (y - INVERTER_IMAGE.top[1]) * INV_SCALE,
];
// connector tips in card units: PV, grid, wallbox on the left side
const INV_LEFT = INVERTER_IMAGE.left.map(invAt); // y of the left connectors (x: see _invAt)
// glass car picture below the grid tile (served next to this script)
const CAR_X = 6;
const CAR_W = 132;
const CAR_URL = import.meta.url.replace(/[^/]*$/, "") + CAR_IMAGE.file;
// height offsets (picture px) of the liquid surface's corners far-front,
// near-front, near-rear, far-rear: the surface tilts gently back and forth
const SLOSH = [
  [0, 0, 0, 0],
  [4, -1.5, -4, 1.5],
  [-1.5, 3, 1.5, -3],
  [-4, 1.5, 4, -1.5],
]; // vertical lane between the tiles and the batteries
const PYLON_NODES: [number, number][] = [
  [28, 2],
  [22, 40],
  [34, 40],
  [15.9, 60],
  [40.1, 60],
  [8, 86],
  [48, 86],
];

export class EnergieflussGlassCard extends EnergieflussCard {
  protected get _c() {
    return { ...GLASS, ...(this._config?.colours ?? {}) };
  }

  // inverter centred under the house; wallbox sits on the left below the pylon
  // the centre column (house, inverter) moves by _cx on a wider card
  protected get _cx(): number {
    return Math.round(this._dx / 2);
  }
  /** A point of the inverter picture (picture px) in card units. */
  protected _invAt(p: [number, number]): [number, number] {
    const [x, y] = invAt(p);
    const [ox, oy] = this._off.inv;
    return [x + this._cx + ox, y + oy];
  }
  /** Where the house line ends and the load trains start: the middle of the
   *  house box's bottom edge, or of its left edge when it sits beside the inverter. */
  protected get _houseMid(): [number, number] {
    const x = this._houseX;
    const y = this._houseY;
    return SIDE_HOUSE ? [x, y + 13] : [x + 35, y + 26];
  }

  protected get _houseX(): number {
    // placed by the inverter's resting place: moving the inverter leaves the house where it is
    const ox = this._off.house[0];
    if (!SIDE_HOUSE) return 215 + this._cx + ox;
    return Math.round(invAt(INV_RIGHT)[0] + this._cx + SIDE_GAP) + ox;
  }

  // the tube runs where the house trains run
  protected _houseLine(): string {
    return this._houseIn()!;
  }

  // beside the inverter: "Haus" and today's energy below the box
  protected _houseLabels(today: string): SVGTemplateResult {
    if (!SIDE_HOUSE) return super._houseLabels(today);
    return svg`<text x=${this._houseX + 35} y=${this._houseY + 37} text-anchor="middle" class="lbl"
      >Haus <tspan class="tiny val">${today}</tspan></text>`;
  }

  protected get _invX(): number {
    return this._invAt(INVERTER_IMAGE.left[0])[0];
  }
  protected get _solarX(): number {
    return 104;
  }
  protected get _houseY(): number {
    // beside the inverter the box's middle is on the height of the line out of its right side
    return (SIDE_HOUSE ? invAt(INV_RIGHT)[1] - 13 : HOUSE_Y) + this._off.house[1];
  }

  protected get _invY(): number {
    return INV_TOP[1] + this._off.inv[1];
  }
  protected get _invTop(): [number, number] {
    return this._invAt(INVERTER_IMAGE.top);
  }
  protected get _invBottom(): [number, number] {
    return this._invAt(INVERTER_IMAGE.bottom);
  }
  protected get _solarY(): number {
    return this._invAt(INVERTER_IMAGE.left[0])[1];
  }

  // the lists may be moved on their own
  protected get _lx(): number {
    return this._dx + this._off.lists[0];
  }
  protected get _viewW(): number {
    return VIEW_W + this._dx + Math.max(0, this._off.lists[0]);
  }

  // the PV block may be moved (it is drawn shifted, see _solar): the line to the
  // inverter is in its own units; if the inverter sits higher than the PV box,
  // the line goes round the box and its labels
  protected _pvLine(): string {
    const [ox, oy] = this._off.pv;
    const ex = this._invX - ox;
    const ey = this._solarY - oy;
    const [mx, my] = PV_MID;
    const f = (n: number) => n.toFixed(1);
    if (Math.abs(ey - my) < 0.5) return `M ${f(mx)} ${f(my)} H ${f(ex)}`;
    return `M ${f(mx)} ${f(my)} H ${f(this._leftLanes().pv - ox)} V ${f(ey)} H ${f(ex)}`;
  }

  /**
   * Vertical lanes of the three lines into the inverter's left side, between
   * the PV box and the inverter. The connectors are PV (top), grid, wallbox
   * (bottom); each line bends once, the upper the connector the further left
   * its lane, so no line crosses another.
   */
  private _leftLanes(): { pv: number } {
    const from = PV_MID[0] + this._off.pv[0];
    const to = this._invX;
    const span = Math.max(to - from, 12);
    return { pv: to - span * 0.75 };
  }

  /** The grid cable's start: the pylon's top right insulator (pylon coordinates, unshifted). */
  private get _gridStart(): [number, number] {
    const [ix, iy] = PYLON_INSULATORS[1];
    const { k, px, py } = this._leftCol();
    return [px + ix * k, py + (iy + 6) * k];
  }

  protected _solar(): SVGTemplateResult {
    const [ox, oy] = this._off.pv;
    this._ctx = [ox, oy];
    const out = svg`<g transform=${`translate(${ox} ${oy})`}>${super._solar()}${this._weather()}</g>`;
    this._ctx = [0, 0];
    return out;
  }
  /** The weather entity this card shows beside the panel (see weather.ts): the card's
   *  own setting first, then the one chosen when setting up Wattrio, else automatic. */
  private get _weatherEntity(): string | null {
    if (!this.hass) return null;
    const chosen = this._layout?.weather;
    const fromSetup = chosen === "none" ? false : chosen || undefined;
    return pickWeatherEntity(this._config?.weather_entity ?? fromSetup, this.hass.states);
  }

  /** Night: the sun is below the horizon (sun.sun), or the weather says so. */
  private _night(condition: string | undefined): boolean {
    const s = this.hass?.states["sun.sun"]?.state;
    return s ? s === "below_horizon" : condition === "clear-night";
  }

  /** Whether the weather scene is drawn (an entity with a known condition). */
  private get _weatherShown(): boolean {
    const id = this._weatherEntity;
    const condition = id ? this.hass!.states[id]?.state : undefined;
    return !!id && !!sceneFor(condition, this._night(condition));
  }

  /** A small animated glass weather scene right of the solar panel, the temperature below it. */
  private _weather(): SVGTemplateResult {
    const id = this._weatherEntity;
    const st = id ? this.hass!.states[id] : undefined;
    const condition = st?.state;
    const scene = sceneFor(condition, this._night(condition));
    if (!id || !scene) return svg``;
    const a = (st?.attributes ?? {}) as { temperature?: unknown; temperature_unit?: string };
    const t = typeof a.temperature === "number" ? a.temperature : Number.NaN;
    const temp = Number.isFinite(t) ? `${Math.round(t).toLocaleString(this._loc)} ${a.temperature_unit ?? "°C"}` : "";
    const name = WEATHER_NAMES[condition!] ?? condition!;
    const w = WX_W * WX_K;
    const tempY = WX_BOX_H * WX_K + WX_TEMP_GAP;
    return this._tap(id, svg`<g transform=${`translate(${WX_X} ${WX_Y})`}>
      <rect width=${w} height=${tempY} fill="transparent" />
      <g transform=${`scale(${WX_K})`}>${weatherScene(scene)}</g>
      ${temp ? svg`<text x=${w / 2} y=${tempY} text-anchor="middle" class="small">${temp}</text>` : nothing}
      <title>${temp ? `${name} · ${temp}` : name}</title>
    </g>`);
  }

  // redraw when the weather or day/night changes, too
  protected shouldUpdate(changed: PropertyValues): boolean {
    if (super.shouldUpdate(changed)) return true;
    const before = changed.get("hass") as { states: Record<string, unknown> } | undefined;
    const id = this._weatherEntity;
    if (!before || !this.hass) return false;
    return (!!id && before.states[id] !== this.hass.states[id]) || before.states["sun.sun"] !== this.hass.states["sun.sun"];
  }

  protected get _unmeasuredInList(): boolean {
    return true;
  }
  protected get _wallboxInList(): boolean {
    return false;
  }
  // backup pipes end at the glass shell of the battery cylinder (see _batteryWidget)
  protected _batteryOutX(cx: number, w: number): number {
    return cx + w / 2 - 2;
  }
  // storage area a bit to the right; with five batteries the backup lanes leave less room
  protected _batteryShift(n: number): number {
    return n >= 5 ? 6 : 14;
  }

  // as low as the content allows (aiming at about 16:9)
  protected get _minViewH(): number {
    return 300;
  }

  // always (at least) 16:9: when the content is taller, the card gets wider
  // instead and the extra room goes between the centre and the lists.
  // The height does not depend on it, so it is worked out once per render.
  // It goes by the folded lists: unfolding one keeps the card's size and scale.
  private _dxCache?: number;
  private _dxBusy = false;
  protected get _dx(): number {
    if (this._dxBusy || !this._layout) return 0;
    if (this._dxCache === undefined) {
      this._dxBusy = true;
      try {
        this._dxCache = Math.max(SIDE_HOUSE ? SIDE_MIN_DX : 0, Math.ceil((this._foldedViewH * 16) / 9) - VIEW_W);
      } finally {
        this._dxBusy = false;
      }
    }
    return this._dxCache;
  }

  // the glass battery ends at top + BAT_H (shadow below), little room below it
  protected get _batteryTail(): number {
    return BAT_H + 12;
  }

  // batteries closer together in height than in the classic look, and never
  // running into the glass car on the left (5 batteries get a bit narrower)
  // the storage block may be moved: its batteries move with it
  protected _displayBatteries() {
    const ox = this._off.store[0];
    const placed = this._placedBatteries();
    return ox ? placed.map((b) => ({ ...b, cx: b.cx + ox })) : placed;
  }

  private _placedBatteries() {
    const first = this._storeY + 50; // top of a raised battery
    const shown = super._displayBatteries().map((b) => ({ ...b, top: first + (b.top - first) * BAT_STAGGER }));
    if (!shown.length) return shown;
    // wider card (see _dx): the batteries spread into the extra room, the car
    // gets its own space on the left
    const dx = this._dx;
    if (dx > 0) {
      const n = shown.length;
      const left = this._layout?.wallbox ? CAR_X + CAR_W + 8 : Math.min(...shown.map((b) => b.cx - b.w / 2));
      const right = BATTERY_RIGHT + dx;
      const avail = right - left;
      const w = Math.min(54, (avail - 8 * (n - 1)) / n);
      // few batteries may stand further apart; four or five fill the room anyway
      const maxGap = n <= 2 ? 30 : n === 3 ? 24 : 16;
      const gap = n > 1 ? Math.min(maxGap, (avail - n * w) / (n - 1)) : 0;
      const block = n * w + (n - 1) * gap;
      // under the inverter where there is room (its storage line then drops
      // straight into the box), else as close to it as the room allows
      const under = this._invBottom[0] - this._off.store[0] - block / 2;
      const start = Math.min(Math.max(under, left), right - block);
      return shown.map((b, i) => ({ ...b, w, cx: start + w / 2 + i * (w + gap) }));
    }
    if (!this._layout?.wallbox) return shown;
    const minLeft = CAR_X + CAR_W + 4;
    if (Math.min(...shown.map((b) => b.cx - b.w / 2)) >= minLeft) return shown;
    const right = Math.max(...shown.map((b) => b.cx + b.w / 2));
    const gap = 4;
    const w = Math.min(shown[0].w, (right - minLeft - gap * (shown.length - 1)) / shown.length);
    return shown.map((b, i) => ({ ...b, w, cx: minLeft + w / 2 + i * (w + gap) }));
  }

  // denser lists: rows of 15 instead of 22
  /** The string labels for the configured number of strings. */
  private get _labels(): StringLabel[] {
    return labelsFor(Math.min(Math.max(this._layout?.solar.strings.length ?? 4, 1), 4));
  }

  // the string labels sit on the middles of their part of the panel
  protected get _stringPos(): number[][] {
    return this._labels.map(({ middle: [x, y] }) => [x - LABEL_W / 2, y - LABEL_H / 2]);
  }


  protected get _pvBoxY(): number {
    return PV_BOX_Y;
  }

  // as wide as the solar panel above it
  protected get _pvBox(): [number, number] {
    return [SOLAR_X, SOLAR_W];
  }

  // "PV gesamt" is the usual glass box laid into the panel's plane (see PV_QUAD),
  // read in the direction of flow: forecast rest on the left -> power now in the
  // middle -> today's yield on the right, with a small arrow between each
  protected _pvTotal(_bx: number, _by: number, _bw: number, total: number | null, today: number | null, rest: number | null): SVGTemplateResult {
    const L = this._layout!;
    const c = this._c.solar;
    const w = PV_W;
    const h = PV_H;
    const [ax, ay] = PV_ACROSS;
    const [dx, dy] = PV_DOWN;
    const [ox, oy] = PV_TL;
    const small = `font-size:${this._fs(9)}px`;
    const restTxt = fmtEnergy(rest, this._loc);
    const todayTxt = fmtEnergy(today, this._loc);
    const totalTxt = fmtPower(total, this._loc);
    const half = textW(totalTxt, this._fs(13)) / 2;
    // arrow (pointing right) in the middle of the gap between two texts; left out if it does not fit
    const arrow = (from: number, to: number) => {
      if (to - from < 5) return nothing;
      const x = (from + to) / 2;
      return svg`<path d=${`M${(x - 1.4).toFixed(1)} ${h / 2} h2.8 m-1.3 -1.3 l1.3 1.3 l-1.3 1.3`}
        fill="none" stroke=${c} stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" opacity="0.75" />`;
    };
    return svg`<g transform=${`matrix(${ax.toFixed(4)} ${ay.toFixed(4)} ${dx.toFixed(4)} ${dy.toFixed(4)} ${ox.toFixed(2)} ${oy.toFixed(2)})`}>
      ${this._tap(L.entities.solar_power, svg`${this._panel(0, 0, w, h, c)}
        <text x=${w / 2} y=${h / 2 + 4.6} text-anchor="middle" class="val" font-size=${this._fs(13)} font-weight="600"
          >${totalTxt}</text>`)}
      ${rest !== null
        ? svg`${this._tap(L.solar.forecast_remaining, svg`<text x=${PV_PAD} y=${h / 2 + 3} class="dim" style=${small}
            >${restTxt}</text>`)}${arrow(PV_PAD + textW(restTxt, this._fs(9)), w / 2 - half)}`
        : nothing}
      ${today !== null
        ? svg`${arrow(w / 2 + half, w - PV_PAD - textW(todayTxt, this._fs(9)))}${this._tap(L.solar.today, svg`<text x=${w - PV_PAD} y=${h / 2 + 3} text-anchor="end" class="small" fill=${c} style=${small}
            >${todayTxt}</text>`)}`
        : nothing}
    </g>`;
  }

  protected get _storeY(): number {
    return GLASS_STORE_Y + this._off.store[1];
  }

  protected get _rowH(): number {
    return 15;
  }

  protected _fs(size: number): number {
    return +(size * FONT_SCALE).toFixed(2);
  }

  // each group's feed is one pipe with its list's bracket and branches
  protected get _pipeTrunk(): boolean {
    return true;
  }

  // no "heute" / "24 h" above the load lists
  protected get _periodLabel(): boolean {
    return false;
  }

  // glass pipes run right up to each load's symbol
  protected get _rowEntryX(): number {
    return (LOAD_X0 + this._lx) - 1;
  }

  protected _branch(d: string, colour: string, kind: "row" | "child"): SVGTemplateResult {
    return svg`<g class=${`pipe ${kind}`}>
      <path d=${d} class="rim" />
      <path d=${d} class="bore" />
      <path d=${d} class="tint" stroke=${colour} />
      <path d=${d} class="shine" />
    </g>`;
  }

  // the rows keep their order by today's energy, so the trains do not reshuffle
  protected get _rowsByEnergy(): boolean {
    return true;
  }

  // long lists: only the biggest daily consumers, the rest folds away
  protected _listLimit(title: string): number | null {
    return title === "Grundlast" ? 8 : title === "Zusätzlich" ? 3 : null;
  }

  protected get _idleByEnergy(): boolean {
    return true;
  }

  // a group's glass panel reaches 19 above its first row and 3 below its last;
  // the gap keeps PANEL_GAP of air between two panels
  protected get _groupGap(): number {
    return 16 + PANEL_GAP;
  }

  // -- a timetable for the trains ---------------------------------------------
  // Every line (and every load list, whose trains leave the house together)
  // runs its train round after round: start (its epoch), ride, wait, start
  // again every `period` s. When the power changes, the train gets other balls
  // and another rhythm. Changing a running animation makes balls jump, and
  // starting the new train right away looks restless with sensors that change
  // every few seconds. So a running train always finishes its round: its
  // balls ride on as ghosts (also those still waiting to leave in this round),
  // and the new train leaves when the next round would have begun.
  private _seen = new Map<string, { colour: string; b: Ball; epoch: number; ctx: [number, number] }>();
  private _lastSeen = new Map<string, { colour: string; b: Ball; epoch: number; ctx: [number, number] }>();
  private _routeIdx = new Map<string, number>();
  private _ghosts: {
    id: number;
    ctx: [number, number];
    colour: string;
    route: string;
    forward: boolean;
    r: number;
    from: number;
    dur: number;
    start: number;
    until: number;
  }[] = [];
  private _ghostId = 0;
  /** Where the blocks sit (see LAYOUT). */
  private readonly _off: Offsets = LAYOUT;
  /** Shift of the block being drawn (its balls ride in its own units). */
  private _ctx: [number, number] = [0, 0];
  private _lines = new Map<string, TrainSlot>();
  private _nextLines = new Map<string, TrainSlot>();
  private _now = 0;

  protected render() {
    this._lastSeen = this._seen;
    this._seen = new Map();
    this._routeIdx = new Map();
    this._now = (this.renderRoot?.querySelector("svg") as SVGSVGElement | null)?.getCurrentTime() ?? 0;
    this._nextLines = new Map();
    this._dxCache = undefined;
    const out = super.render();
    // a line without a train right now keeps its timetable until its round is
    // over: if it comes back soon, it waits for that instead of starting at once
    for (const [id, slot] of this._lines) {
      if (!this._nextLines.has(id) && nextRound(slot, this._now) > this._now) this._nextLines.set(id, slot);
    }
    this._lines = this._nextLines;
    return out;
  }

  /** Start time of the train `sig` on line `id`: the same as before while the
   *  train stays the same; a changed train leaves when the running one's round
   *  is over (or takes the slot of one that has not left yet). */
  private _epoch(id: string, sig: string, period: number): number {
    const drawn = this._nextLines.get(id);
    if (drawn?.sig === sig) return drawn.epoch;
    const prev = drawn ?? this._lines.get(id);
    const now = this._now;
    let epoch: number;
    if (!prev) epoch = now > 0 ? Math.ceil(now * 20) / 20 : 0;
    else if (prev.sig === sig || prev.epoch >= now) epoch = prev.epoch;
    else epoch = nextRound(prev, now);
    this._nextLines.set(id, { sig, epoch, period });
    return epoch;
  }

  /** Epoch of the train on `route` with this rhythm (balls, drops and bubbles share it). */
  private _lineEpoch(route: string, forward: boolean, period: number, travel: number): number {
    return this._epoch(route, `${forward ? ">" : "<"}${period.toFixed(3)}|${travel.toFixed(3)}`, period);
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    const svgEl = this.renderRoot.querySelector("svg") as SVGSVGElement | null;
    if (!svgEl || !this._lastSeen.size) return;
    const t = svgEl.getCurrentTime();
    let added = false;
    for (const [key, { colour, b, epoch, ctx }] of this._lastSeen) {
      const now = this._seen.get(key)?.b;
      const same = now && now.begin === b.begin && now.period === b.period && now.travel === b.travel && now.forward === b.forward;
      if (same || t < epoch) continue; // unchanged, or its train has not left yet
      // where the old train's round is: this ball is on its way, still waiting
      // to leave in this round, or already through
      const round = (t - epoch) % b.period;
      const offset = b.begin - epoch;
      let from = 0;
      let wait = 0;
      if (round < offset) wait = offset - round;
      else if (round < offset + b.travel) from = (round - offset) / b.travel;
      else continue;
      const dur = b.travel * (1 - from);
      const id = ++this._ghostId;
      this._ghosts.push({ id, ctx, colour, route: b.route, forward: b.forward, r: b.r, from, dur, start: t + wait, until: performance.now() + (wait + dur) * 1000 });
      setTimeout(() => this.requestUpdate(), (wait + dur) * 1000 + 50);
      added = true;
    }
    this._lastSeen = new Map();
    if (added) this.requestUpdate();
  }

  protected _overlay(): SVGTemplateResult {
    const now = performance.now();
    this._ghosts = this._ghosts.filter((g) => g.until > now);
    // keyed: a ghost keeps its own element (a reused one would jump to another ghost's place)
    return svg`${repeat(
      this._ghosts,
      (g) => g.id,
      (g) => {
        const dur = `${g.dur.toFixed(2)}s`;
        const begin = `${g.start.toFixed(2)}s`;
        const points = g.forward ? `${g.from.toFixed(4)};1` : `${(1 - g.from).toFixed(4)};0`;
        // hidden until it leaves (a waiting ghost leaves later), gone once it arrives
        const orb = this._orb(
          g.r,
          g.colour,
          svg`<animateMotion dur=${dur} begin=${begin} fill="freeze" calcMode="linear" rotate="auto" keyPoints=${points}
              keyTimes="0;1" path=${g.route} />
            <animate attributeName="opacity" dur=${dur} begin=${begin} fill="freeze" calcMode="discrete" values="1;0"
              keyTimes="0;1" />`,
          true,
        );
        const [cx, cy] = g.ctx;
        return cx || cy ? svg`<g transform=${`translate(${cx} ${cy})`}>${orb}</g>` : orb;
      },
    )}`;
  }

  /** Gradients for glass, shadows, liquid and the halos of the balls. */
  protected _defs(): SVGTemplateResult {
    const c = this._c;
    return svg`<defs>
      <linearGradient id="ef-slab" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.16" />
        <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.05" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0.03" />
      </linearGradient>
      <linearGradient id="ef-sheen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.26" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="ef-tube" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.04" />
        <stop offset="0.14" stop-color="#ffffff" stop-opacity="0.32" />
        <stop offset="0.26" stop-color="#ffffff" stop-opacity="0.05" />
        <stop offset="0.82" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="0.93" stop-color="#ffffff" stop-opacity="0.14" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0.02" />
      </linearGradient>
      <linearGradient id="ef-liquid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#b8ffd8" stop-opacity="0.95" />
        <stop offset="0.12" stop-color=${c.battery} stop-opacity="0.85" />
        <stop offset="1" stop-color="#0f7a45" stop-opacity="0.9" />
      </linearGradient>
      <radialGradient id="ef-ball" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.55" />
        <stop offset="0.55" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="1" stop-color="#000000" stop-opacity="0.25" />
      </radialGradient>
      <linearGradient id="ef-title" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="0.45" stop-color="#d8efff" stop-opacity="0.55" />
        <stop offset="0.55" stop-color="#a8d4ff" stop-opacity="0.3" />
        <stop offset="1" stop-color="#cfeaff" stop-opacity="0.6" />
      </linearGradient>
      <radialGradient id="ef-shadow">
        <stop offset="0" stop-color="#00060f" stop-opacity="0.55" />
        <stop offset="1" stop-color="#00060f" stop-opacity="0" />
      </radialGradient>
      ${Object.entries(c).map(
        ([k, v]) => svg`<radialGradient id=${`ef-halo-${k}`}>
          <stop offset="0" stop-color=${muted(v)} stop-opacity=${0.55 * BALL_GLOW} />
          <stop offset="0.45" stop-color=${muted(v)} stop-opacity=${0.18 * BALL_GLOW} />
          <stop offset="1" stop-color=${muted(v)} stop-opacity="0" />
        </radialGradient>`,
      )}
      ${weatherDefs}
    </defs>`;
  }

  // -- lines and balls ---------------------------------------------------------
  /** Glass tube: bright rim, dark bore tinted with the flow colour, a sheen line. */
  protected _flow(d: string, colour: string, power: number | null, forward: boolean, dot = true): SVGTemplateResult {
    const active = power !== null && Math.abs(power) >= MIN_FLOW_W;
    return svg`<g class="tube">
        <path d=${d} class="rim" />
        <path d=${d} class="bore" />
        <path d=${d} class="tint" stroke=${colour} stroke-opacity=${active ? 0.24 : 0.08} />
        <path d=${d} class="shine" />
      </g>
      ${dot ? this._dot(d, colour, power, forward) : nothing}`;
  }

  /** The train on path `d`: radius and start time of each ball, travel time and period. */
  protected _trainOf(d: string, power: number) {
    const radii = trainBalls(power).map((k) => BALL_R[k]);
    // balls follow each other with a little air between them
    const begins: number[] = [];
    let pos = 0;
    radii.forEach((r, i) => {
      if (i) pos += radii[i - 1] + r + TRAIN_GAP;
      begins.push(pos / TRAIN_SPEED);
    });
    const travel = pathLength(d) / TRAIN_SPEED;
    const period = travel + (begins[begins.length - 1] ?? 0) + TRAIN_PAUSE;
    return { radii, begins, travel, period };
  }

  /**
   * Lines without their own train logic (everything except the load lists)
   * get a train of balls instead of one ball whose speed or size shows the power.
   */
  protected _dot(
    d: string,
    colour: string,
    power: number | null,
    forward = true,
    r = 3.2,
    train?: { period: number; begin: number; travel: number; radius?: number; group?: { id: string; sig: string } },
  ): SVGTemplateResult {
    if (train) {
      if (power === null || Math.abs(power) < MIN_FLOW_W) return svg``;
      return this._ball(
        colour,
        { route: d, forward, r: train.radius ?? r, begin: train.begin, travel: train.travel, period: train.period },
        train.group,
      );
    }
    if (power === null || Math.abs(power) < MIN_FLOW_W) return svg``;
    const { radii, travel, period, begins } = this._trainOf(d, power);
    return svg`${begins.map((b, i) =>
      this._ball(colour, { route: d, forward, r: radii[i], begin: b, travel, period }),
    )}`;
  }

  /** One ball riding its route once per period. */
  // `group`: balls of several routes that leave together (a list's trains) share one timetable
  protected _ball(colour: string, ball: Ball, group?: { id: string; sig: string }): SVGTemplateResult {
    const epoch = group
      ? this._epoch(group.id, group.sig, ball.period)
      : this._lineEpoch(ball.route, ball.forward, ball.period, ball.travel);
    const b = { ...ball, begin: ball.begin + epoch };
    // remember it: if it is gone (or runs differently) after the next update, it rides its way to the end
    const n = this._routeIdx.get(b.route) ?? 0;
    this._routeIdx.set(b.route, n + 1);
    this._seen.set(`${b.forward ? ">" : "<"}${b.route}#${n}`, { colour, b, epoch, ctx: this._ctx });
    const k = (b.travel / b.period).toFixed(4);
    const dur = `${b.period.toFixed(2)}s`;
    const begin = `${b.begin.toFixed(2)}s`;
    // a new rhythm or route gets new animation elements (changing running ones makes them jump)
    return keyed(
      `${begin}|${dur}|${k}|${b.forward}|${b.route}`,
      this._orb(
        b.r,
        colour,
        svg`<animateMotion dur=${dur} begin=${begin} repeatCount="indefinite" calcMode="linear" rotate="auto"
            keyPoints=${b.forward ? "0;1;1" : "1;0;0"} keyTimes=${`0;${k};1`} path=${b.route} />
          <animate attributeName="opacity" dur=${dur} begin=${begin} repeatCount="indefinite" calcMode="discrete"
            values="1;0" keyTimes=${`0;${k}`} />`,
        true,
      ),
    ) as unknown as SVGTemplateResult;
  }

  /**
   * Where lines meet in a glass box, the trains are counted anew: the strings'
   * trains end inside the PV total box and the box sends one train with the
   * total PV power to the inverter; the storage box sends one train with the
   * total battery power to or from the inverter and one per battery.
   */
  protected _trainDots(
    kind: "pv" | "battery",
    colour: string,
    items: { route: string; w: number | null; forward: boolean }[],
  ): SVGTemplateResult {
    // power leaving a battery is green, like the battery itself
    const tint = (forward: boolean) => (kind === "battery" && !forward ? this._c.battery : colour);
    // charging batteries get balls in the colours of where the power comes from
    const ride = (route: string, w: number | null, forward: boolean) =>
      kind === "battery" && forward ? this._mixedTrain(route, w) : this._dot(route, tint(forward), w, forward);
    const own = items.map((it) => ride(it.route, it.w, it.forward));
    if (kind === "pv") {
      const out = this._pvLine();
      const total = this._own("solar_power");
      // every string's train ends in the blob
      const hits = items.flatMap((it) => this._arrivals(it.route, it.w));
      return svg`${own}${this._dot(out, colour, total, true)}${this._blob(PV_MID, colour, total, hits)}`;
    }
    // sum of what the batteries exchange with the house (see _lineFlow)
    const total = items.reduce<number | null>((s, it) => (it.w === null ? s : (s ?? 0) + it.w), null);
    const { x: bx, path: feed } = this._storeFeed();
    const sy = this._storeY;
    const charging = (total ?? 0) > 0;
    // into the blob: the feed while charging, every discharging battery's train
    const hits = [
      ...(charging ? this._arrivals(feed, total) : []),
      ...items.filter((it) => !it.forward).flatMap((it) => this._arrivals(it.route, it.w)),
    ];
    return svg`${own}${ride(feed, total, charging)}${this._blob([bx, sy], tint(charging), Math.abs(total ?? 0), hits)}`;
  }

  /** When the balls of a train on `route` finish their way (at its end, or at its
   *  start for a train running backwards). */
  protected _arrivals(route: string, w: number | null): Hit[] {
    if (w === null || Math.abs(w) < MIN_FLOW_W) return [];
    const { radii, begins, travel, period } = this._trainOf(route, w);
    const epoch = this._lineEpoch(route, w > 0, period, travel);
    return begins.map((b, i) => ({ at: epoch + b + travel, period, big: radii[i] === BALL_BIG }));
  }

  /**
   * A drop of mercury where trains meet: its size shows the power that flows
   * through, it wobbles all the time and swells for a moment whenever a ball
   * runs into it (additive animations, one per arriving ball).
   */
  protected _blob([x, y]: [number, number], colour: string, watts: number | null, hits: Hit[]): SVGTemplateResult {
    if (watts === null || Math.abs(watts) < MIN_FLOW_W) return svg``;
    const R = 2.2 + 1.6 * Math.sqrt(Math.min(Math.abs(watts), 8000) / 1000);
    const key = Object.entries(this._c).find(([, v]) => v === colour)?.[0];
    const bump = (h: Hit, axis: "rx" | "ry") => {
      const d = (h.big ? 1.4 : 0.6) * (axis === "rx" ? 1.15 : 0.85);
      const k1 = Math.min(0.2, 0.12 / h.period);
      const k2 = Math.min(0.6, 0.55 / h.period);
      return svg`<animate attributeName=${axis} additive="sum" dur=${`${h.period.toFixed(2)}s`}
        begin=${`${h.at.toFixed(2)}s`} repeatCount="indefinite" values=${`0;${d};0;0`}
        keyTimes=${`0;${k1.toFixed(4)};${k2.toFixed(4)};1`} />`;
    };
    const wobble = (axis: "rx" | "ry", dur: number, phase: number) => {
      const a = axis === "rx" ? [1, 1.1, 0.94, 1] : [1, 0.92, 1.07, 1];
      return svg`<animate attributeName=${axis} dur=${`${dur}s`} begin=${`${phase}s`} repeatCount="indefinite"
        calcMode="spline" keyTimes="0;0.33;0.66;1" keySplines=${"0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"}
        values=${a.map((f) => (R * f).toFixed(2)).join(";")} />`;
    };
    return svg`<g class="orb blob">
      <circle class="halo" cx=${x} cy=${y} r=${R * 2.6} fill=${key ? `url(#ef-halo-${key})` : muted(colour)} fill-opacity=${key ? nothing : 0.2 * BALL_GLOW} />
      <ellipse class="body" cx=${x} cy=${y} rx=${R} ry=${R} fill=${muted(colour)}>
        ${wobble("rx", 1.7, 0)}${wobble("ry", 1.7, 0)}
        ${hits.map((h) => svg`${bump(h, "rx")}${bump(h, "ry")}`)}
      </ellipse>
      <ellipse cx=${x} cy=${y} rx=${R} ry=${R} fill="url(#ef-ball)">
        ${wobble("rx", 1.7, 0)}${wobble("ry", 1.7, 0)}
        ${hits.map((h) => svg`${bump(h, "rx")}${bump(h, "ry")}`)}
      </ellipse>
      <ellipse class="sheen" cx=${x - R * 0.32} cy=${y - R * 0.38} rx=${R * 0.4} ry=${R * 0.24} fill="#ffffff" fill-opacity="0.6" />
    </g>`;
  }

  // the house power runs into a blob in the house box; the load trains leave it
  protected _houseJunction(watts: number | null): SVGTemplateResult {
    return this._blob(this._houseMid, this._c.home, watts, this._arrivals(this._houseIn()!, watts));
  }

  /**
   * The page's name in glass letters, top middle: in the middle of the card, or
   * left of the house symbol if that stands there; with the weather beside the
   * solar panel, halfway between the weather and the house symbol.
   */
  protected _heading(text: string): SVGTemplateResult {
    const size = this._fs(16);
    const half = text.length * size * 0.36; // about half its width
    const houseLeft = this._houseX + 10 + 4 * 0.9; // left wall of the glass house (see _houseIcon)
    const x = this._weatherShown
      ? (this._off.pv[0] + WX_X + WX_FIGURE_RIGHT * WX_K + houseLeft) / 2
      : Math.min(this._viewW / 2, this._houseX + 10 - half - 6);
    return svg`<text x=${x.toFixed(1)} y=${(size + 4).toFixed(1)} text-anchor="middle" class="heading"
      font-size=${size} font-weight="700" letter-spacing="1.2">${text}</text>`;
  }

  /** Glowing glass ball: soft halo, coloured body, white core and a sheen. */
  protected _orb(radius: number, colour: string, motion: SVGTemplateResult, hidden = false): SVGTemplateResult {
    const r = radius;
    const key = Object.entries(this._c).find(([, v]) => v === colour)?.[0];
    return svg`<g class="orb" opacity=${hidden ? "0" : nothing}>
      ${motion}
      <circle class="halo" r=${r * 2.8} fill=${key ? `url(#ef-halo-${key})` : muted(colour)} fill-opacity=${key ? nothing : 0.18 * BALL_GLOW} />
      <circle class="body" r=${r} fill=${muted(colour)} />
      <circle r=${r} fill="url(#ef-ball)" />
      <circle class="sheen" cx=${-0.3 * r} cy=${-0.35 * r} r=${r * 0.38} fill="#ffffff" fill-opacity="0.6" />
    </g>`;
  }

  // -- glass building blocks -----------------------------------------------------
  /** A glass slab: drop shadow, tinted body, frosted gradient and a top sheen. */
  protected _panel(x: number, y: number, w: number, h: number, colour: string): SVGTemplateResult {
    const r = Math.min(7, h / 3);
    return svg`<g>
      <rect x=${x + 1} y=${y + 2.5} width=${w} height=${h} rx=${r} fill="#020a14" fill-opacity="0.32" />
      <rect x=${x} y=${y} width=${w} height=${h} rx=${r} fill=${colour} fill-opacity="0.1" />
      <rect x=${x} y=${y} width=${w} height=${h} rx=${r} fill="url(#ef-slab)" stroke=${colour} stroke-opacity="0.55"
        stroke-width="0.9" />
      <rect x=${x + 1.5} y=${y + 1.2} width=${w - 3} height=${Math.min(h * 0.42, 12)} rx=${Math.max(1, r - 1)}
        fill="url(#ef-sheen)" />
    </g>`;
  }

  /** A Tabler line icon at (x, y), `size` px. */
  protected _line(name: IconName, x: number, y: number, size: number, colour: string): SVGTemplateResult {
    return svg`<g transform=${`translate(${x} ${y}) scale(${size / 24})`} fill="none" stroke=${colour} stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round">${ICONS[name].map((d) => svg`<path d=${d} />`)}</g>`;
  }

  // -- sections ------------------------------------------------------------------
  protected _solarIcon(): SVGTemplateResult {
    return svg``;
  }

  /** The glass solar panel picture below the string labels. */
  protected _solarBack(): SVGTemplateResult {
    return svg`<image href=${SOLAR_URL} x=${SOLAR_X} y=${SOLAR_Y} width=${SOLAR_W}
      height=${(SOLAR_IMAGE.height * SOLAR_K).toFixed(1)} />`;
  }

  /** One PV string: a glass label filling its part of the panel, lying in the
   *  panel's plane, with the same gap to the frame and to its neighbours. A single
   *  string has no label: its numbers sit right on the glass panel. */
  protected _stringTile(x: number, y: number, entity: string, c: string): SVGTemplateResult {
    const mx = x + LABEL_W / 2;
    const my = y + LABEL_H / 2;
    const labels = this._labels;
    const single = labels.length === 1;
    const label = labels.reduce((a, b) =>
      Math.hypot(b.middle[0] - mx, b.middle[1] - my) < Math.hypot(a.middle[0] - mx, a.middle[1] - my) ? b : a,
    );
    const pts = label.corners.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
    const [ax, ay] = SOLAR_IMAGE.across;
    const [dx, dy] = SOLAR_IMAGE.down;
    // bigger parts of the panel get bigger numbers; the text block stays centred
    const value = labels.length === 1 ? 17 : labels.length === 2 ? 14 : 12;
    const name = labels.length === 1 ? 9 : labels.length === 2 ? 8 : 7.5;
    const vy = value * 0.35;
    return svg`
      ${single
        ? nothing
        : svg`<polygon points=${pts} fill="#020a14" fill-opacity="0.35" transform="translate(0.8 1.6)" />
          <polygon points=${pts} fill=${c} fill-opacity="0.12" />
          <polygon points=${pts} fill="url(#ef-slab)" stroke=${c} stroke-opacity="0.6" stroke-width="0.8"
            stroke-linejoin="round" />`}
      <g transform=${`matrix(${ax} ${ay} ${dx} ${dy} ${mx.toFixed(1)} ${my.toFixed(1)})`}
        style=${single ? "filter: drop-shadow(0 1px 1.5px rgba(0, 6, 15, 0.8))" : nothing}>
        <text x="0" y=${vy} text-anchor="middle" class="val" font-size=${this._fs(value)} font-weight="600"
          >${fmtPower(this._w(entity), this._loc)}</text>
        <text x="0" y=${vy + name + 3} text-anchor="middle" class="tiny" style=${`font-size:${this._fs(name)}px`}
          >${shortName(this._name(entity), labels.length === 4 || labels.length === 3 ? 16 : 22)}</text>
      </g>`;
  }


  /** The glass inverter picture, placed by its connectors. */
  protected _inverter(): SVGTemplateResult {
    const [x, y] = this._invAt([0, 0]);
    return svg`<image href=${INV_URL} x=${x.toFixed(1)} y=${y.toFixed(1)}
      width=${(INVERTER_IMAGE.width * INV_SCALE).toFixed(1)} height=${(INVERTER_IMAGE.height * INV_SCALE).toFixed(1)} />`;
  }

  /** Glass cylinder with a moving liquid level; name, SoC, kWh, power, status inside. */
  protected _batteryWidget(
    name: string,
    cx: number,
    top: number,
    w: number,
    p: number | null,
    s: number | null,
    label: string,
    c: string,
    capacity: number | null = null,
    eta: { hours: number; full: boolean; power: number } | null = null,
  ): SVGTemplateResult {
    const x0 = cx - w / 2 + 2;
    const x1 = cx + w / 2 - 2;
    const rx = (x1 - x0) / 2;
    const ry = 3.5;
    const yt = top + 8;
    const yb = top + BAT_H;
    const fill = Math.max(0, Math.min(100, s ?? 0));
    const lvl = yb + ry - (yb + ry - yt) * (fill / 100);
    const id = `ef-bat-${Math.round(cx)}-${Math.round(top)}`;
    const body = `M ${x0} ${yt} V ${yb} A ${rx} ${ry} 0 0 0 ${x1} ${yb} V ${yt} A ${rx} ${ry} 0 0 0 ${x0} ${yt} Z`;
    const moving = p !== null && Math.abs(p) >= MIN_FLOW_W;
    // drops fall in / bubbles rise into the line by what flows on the battery's line
    const flow = this._lineFlow(name, p);
    const charging = flow !== null && flow > MIN_FLOW_W;
    const t = moving ? 3.4 : 5.5;
    // While it discharges, bubbles rise to the cap just as a ball of the
    // outgoing train starts there, so they drive on into the line (see
    // _riseIntoLine). Backup trains start inside the battery themselves
    // (see _batteryLead), so they rise like bubbles and leave through the shell.
    const discharging = flow !== null && flow < -MIN_FLOW_W;
    const small = w < 54;
    const stored = capacity && s !== null ? fmtEnergy((capacity * s) / 100, this._loc) : "";
    return svg`<g>
      <ellipse cx=${cx} cy=${yb + 4} rx=${rx + 8} ry="6" fill="url(#ef-shadow)" />
      <clipPath id=${id}><path d=${body} /></clipPath>
      <path d=${body} fill=${c} fill-opacity="0.07" />
      ${fill > 0
        ? svg`<g clip-path=${`url(#${id})`}>
            ${this._liquid(x0, x1, lvl, yb + ry + 2, c, t)}
          </g>`
        : nothing}
      ${charging ? svg`<g clip-path=${`url(#${id})`}>${this._splash(cx, yt, lvl, rx, c, flow!, top)}</g>` : nothing}
      <path d=${body} fill="url(#ef-tube)" stroke=${RIM} stroke-opacity="0.55" stroke-width="0.9" />
      ${discharging ? this._riseIntoLine(cx, yb, top, this._c.battery, flow!) : nothing}
      <ellipse cx=${cx} cy=${yt} rx=${rx} ry=${ry} fill=${c} fill-opacity="0.12" stroke="#e6f6ff" stroke-opacity="0.7"
        stroke-width="0.8" />
      <rect x=${cx - 6} y=${top + 3} width="12" height=${yt - top - 3} fill=${c} fill-opacity="0.28" stroke=${RIM}
        stroke-opacity="0.6" stroke-width="0.7" />
      <ellipse cx=${cx} cy=${top + 3} rx="6" ry="1.8" fill="#e6f6ff" fill-opacity="0.45" />
      <text x=${cx} y=${top + 20} text-anchor="middle" class="bt" font-size=${this._fs(7.5)}>${shortName(name, small ? 9 : 11)}</text>
      <text x=${cx} y=${top + 33} text-anchor="middle" class="bt" font-size=${this._fs(13)} font-weight="600">${fmtPercent(s, this._loc)}</text>
      <text x=${cx} y=${top + 43} text-anchor="middle" class="bt" font-size=${this._fs(8)}>${stored}</text>
      <text x=${cx} y=${top + 53} text-anchor="middle" class="bt" font-size=${this._fs(8.5)}>${fmtPower(p === null ? null : Math.abs(p), this._loc)}</text>
      <text x=${cx} y=${top + 62} text-anchor="middle" class="bt" font-size=${this._fs(7.5)}
        >${eta ? svg`${this._etaText(eta, small)}<title>${this._etaTip(eta)}</title>` : label}</text>
    </g>`;
  }

  /**
   * Liquid like a phone's charging animation: one soft surface that slowly
   * sloshes between a few shapes (no repeating waves), a lighter layer behind
   * it and a bright rim. Every shape has the same commands so SMIL can morph
   * between them. Fills x0..x1 from `lvl` down to `bottom`; clip it outside.
   */
  protected _liquid(x0: number, x1: number, lvl: number, bottom: number, c: string, t: number): SVGTemplateResult {
    const bw = x1 - x0;
    const surface = ([a, b, c2, d]: number[], y: number) =>
      `M ${x0 - 1} ${(y + a).toFixed(2)} C ${(x0 + bw * 0.35).toFixed(2)} ${(y + b).toFixed(2)} ${(x1 - bw * 0.35).toFixed(2)} ${(y + c2).toFixed(2)} ${x1 + 1} ${(y + d).toFixed(2)}`;
    const shape = (k: number, y: number, closed: boolean) =>
      surface(LIQUID_SHAPES[k], y) + (closed ? ` V ${bottom} H ${x0 - 1} Z` : "");
    const morph = (y: number, closed: boolean, order: number[], dur: number) => svg`<path d=${shape(order[0], y, closed)}>
        <animate attributeName="d" dur=${`${dur.toFixed(1)}s`} repeatCount="indefinite" calcMode="spline"
          keyTimes="0;0.25;0.5;0.75;1" keySplines=${LIQUID_SPLINES}
          values=${[...order, order[0]].map((k) => shape(k, y, closed)).join(";")} />
      </path>`;
    return svg`
      <g fill=${c} fill-opacity="0.35">${morph(lvl - 1, true, [2, 3, 0, 1], t * 1.3)}</g>
      <g fill="url(#ef-liquid)">${morph(lvl, true, [0, 1, 2, 3], t)}</g>
      <g fill="none" stroke="#e9fff3" stroke-opacity="0.55" stroke-width="0.8">${morph(lvl, false, [0, 1, 2, 3], t)}</g>`;
  }

  // load list trains count the power in balls as well, big ones in front
  protected _wagonBalls(watts: number, colour: string, source?: string): { r: number; colour: string }[] {
    const kinds = trainBalls(watts);
    const tints = colour === this._c.backup ? this._tints(kinds, this._backupShares(source)) : this._tints(kinds);
    return kinds.map((k, i) => ({ r: BALL_R[k], colour: tints[i] }));
  }

  // the house makes up one train for a list: every ball already belongs to
  // one load and turns off at its station (wagons, in the colours of their source)
  protected get _wagonLists(): boolean {
    return true;
  }

  protected get _feedAsOne(): boolean {
    return false;
  }

  // between two loads' trains there is room for two (medium) balls
  protected get _loadTrainGap(): number {
    return LOAD_TRAIN_GAP;
  }

  // on the shared feed of a list the balls are consolidated (big ones per
  // full 1000 W of the whole group); they split up at the bracket
  protected _feedTrain(d: string, watts: number, colour: string, source?: string): SVGTemplateResult {
    if (watts < MIN_FLOW_W) return svg``;
    const balls = this._wagonBalls(watts, colour, source);
    const { begins, travel, period } = this._trainOf(d, watts);
    return svg`${balls.map((b, i) =>
      this._ball(b.colour, { route: d, forward: true, r: b.r, begin: begins[i], travel, period }),
    )}`;
  }

  /**
   * Where a battery's backup loads get their power: from the battery (green);
   * a backup-only battery passes power from the house through as well, that
   * part has the house's colours (input up to its output, the rest from the cells).
   */
  protected _backupShares(source?: string): number[] {
    const bat = this._layout?.batteries.find((b) => b.name === source);
    if (!bat?.backup_only) return [0, 1, 0];
    const input = Math.max(this._w(bat.charge) ?? 0, 0);
    const output = Math.max(this._w(bat.discharge) ?? 0, 0);
    const through = output > 0 ? Math.min(input, output) / output : 0;
    const house = this._houseShares();
    return [house[0] * through, house[1] * through + (1 - through), house[2] * through];
  }

  /** Colours for a train's balls by source shares (PV, battery, grid); default: the house's mix. */
  protected _tints(kinds: BallKind[], shares = this._houseShares()): string[] {
    const palette = [this._c.solar, this._c.battery, this._c.grid];
    return colourBalls(kinds, shares).map((i) => palette[i]);
  }

  /** A train whose balls show where the power comes from (PV, battery, grid). */
  protected _mixedTrain(d: string, watts: number | null, forward = true): SVGTemplateResult {
    if (watts === null || Math.abs(watts) < MIN_FLOW_W) return svg``;
    const { radii, begins, travel, period } = this._trainOf(d, watts);
    const tints = this._tints(trainBalls(watts));
    return svg`${begins.map((b, i) => this._ball(tints[i], { route: d, forward, r: radii[i], begin: b, travel, period }))}`;
  }

  protected _houseDots(d: string, _colour: string, watts: number | null): SVGTemplateResult {
    return this._mixedTrain(d, watts);
  }

  protected get _wagonSpeed(): number {
    return TRAIN_SPEED;
  }

  /** A battery's own line: from the blob in the storage box to the battery's cap. */
  protected _route(cx: number, top: number, charging = true): string {
    // round the outside of the storage box, like at the PV box and the house,
    // always clockwise, so trains into and out of batteries never meet: into a
    // battery along the top edge to the right end, down, along the bottom edge
    // to its line; out of a battery (the same route ridden backwards) along the
    // bottom edge to the left end, up, along the top edge to the inverter
    const sy = this._storeY;
    const fx = this._storeFeed().x;
    const bats = this._displayBatteries();
    const end = charging
      ? Math.max(...bats.map((b) => b.cx + b.w / 2))
      : Math.min(...bats.map((b) => b.cx - b.w / 2));
    const f = (n: number) => n.toFixed(1);
    return `M ${f(fx)} ${sy} H ${f(end)} V ${sy + STORE_H} H ${f(cx)} V ${top}`;
  }

  protected _batteryRoute(cx: number, top: number, charging = true): string | null {
    return this._route(cx, top, charging);
  }

  // Trains run into the glass boxes and new ones leave them: each PV string
  // into the middle of "PV gesamt", the house power from the inverter into
  // the middle of the house box, the load trains from there; backup trains
  // start at the bottom of their battery and leave through its shell.
  protected _stringRoute(x: number, y: number): string | null {
    const mx = x + LABEL_W / 2;
    const p = (q: Pt2) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    const [tl, tr, br, bl] = PV_QUAD;
    // where the string's line meets the box's top edge
    const u = Math.min(Math.max((mx - tl[0]) / (tr[0] - tl[0]), 0.04), 0.96);
    const top = onPvGlass(u * PV_W, 0);
    // the strings on the left half of the panel go round the bottom of the box,
    // the others over its top, so the trains share the way into its junction
    const left = mx < (FACE[0][0] + FACE[1][0]) / 2 - 1;
    return left
      ? `M ${mx} ${y + LABEL_H / 2} L ${p(top)} L ${p(tl)} L ${p(bl)} L ${p(br)} L ${p(PV_MID)}`
      : `M ${mx} ${y + LABEL_H / 2} L ${p(top)} L ${p(tr)} L ${p(PV_MID)}`;
  }

  protected _houseIn(): string | null {
    const [bx, by] = this._houseMid;
    const f = (n: number) => n.toFixed(1);
    if (SIDE_HOUSE) {
      // a house higher than the inverter: up out of its top connector, then right
      const [tx, ty] = this._invTop;
      if (by < ty - 4 && bx > tx + 10) return `M ${f(tx)} ${f(ty)} V ${f(by)} H ${f(bx)}`;
      const [rx, ry] = this._invAt(INV_RIGHT);
      if (Math.abs(ry - by) < 0.5) return `M ${f(rx)} ${f(ry)} H ${f(bx)}`;
      const mid = (rx + bx) / 2;
      return `M ${f(rx)} ${f(ry)} H ${f(mid)} V ${f(by)} H ${f(bx)}`;
    }
    const [tx, ty] = this._invTop;
    if (Math.abs(tx - bx) < 0.5) return `M ${f(tx)} ${f(ty)} V ${f(by)}`;
    const mid = (ty + by) / 2;
    return `M ${f(tx)} ${f(ty)} V ${f(mid)} H ${f(bx)} V ${f(by)}`;
  }

  protected _houseLead(y: number): string | null {
    // along an edge of the box, then along its right side to the list's trunk:
    // beside the inverter the trains for the upper half leave along the top
    // edge, the others along the bottom edge
    const [mx, my] = this._houseMid;
    const x = this._houseX;
    const top = this._houseY;
    const bottom = top + 26;
    const edge = SIDE_HOUSE && y < top + 13 ? top : bottom;
    const turn = my === edge ? "" : ` V ${edge}`;
    return `M ${mx} ${my}${turn} H ${x + 66} V ${y} H ${x + 70}`;
  }

  protected _batteryLead(cx: number, top: number, w: number, y: number): string | null {
    return `M ${cx} ${top + BAT_H - 2} V ${y} H ${this._batteryOutX(cx, w)}`;
  }

  /**
   * Bubbles of a discharging battery: each rises from the bottom to the cap
   * and arrives just when a ball of the outgoing train starts there, so it
   * looks as if the bubble drives on into the line.
   */
  protected _riseIntoLine(cx: number, yb: number, top: number, c: string, p: number): SVGTemplateResult {
    const capY = top + 3;
    const route = this._route(cx, top, false);
    const { radii, begins, period, travel } = this._trainOf(route, p);
    // the outgoing train runs backwards on the battery's line (see _trainDots)
    const epoch = this._lineEpoch(route, false, period, travel);
    return svg`${begins.map((b, i) => {
      const r = radii[i];
      const rise = Math.min(period * 0.8, (yb - capY) / TRAIN_SPEED);
      const k = (rise / period).toFixed(4);
      const dur = `${period.toFixed(2)}s`;
      const begin = `${(epoch + b - rise).toFixed(2)}s`;
      return svg`<circle cx=${cx} cy=${yb} r=${r} fill=${c} stroke="#ffffff" stroke-opacity="0.75" stroke-width="0.5"
        opacity="0">
        <animate attributeName="cy" dur=${dur} begin=${begin} repeatCount="indefinite" values=${`${yb};${capY};${capY}`}
          keyTimes=${`0;${k};1`} />
        <animate attributeName="r" dur=${dur} begin=${begin} repeatCount="indefinite"
          values=${`${r * 0.45};${r};${r}`} keyTimes=${`0;${k};1`} />
        <animate attributeName="opacity" dur=${dur} begin=${begin} repeatCount="indefinite" calcMode="discrete"
          values="0.9;0" keyTimes=${`0;${k}`} />
      </circle>`;
    })}`;
  }

  /**
   * A drop falls into the liquid each time a ball of the train arrives at the
   * battery, then a ripple spreads and two droplets jump. Uses the train's own
   * timing, so it stays in step with the arriving balls.
   */
  protected _splash(cx: number, yt: number, lvl: number, rx: number, c: string, p: number, top: number): SVGTemplateResult {
    const route = this._route(cx, top, true);
    const { travel, period, begins } = this._trainOf(route, p);
    // in step with the charging train on the battery's line
    const epoch = this._lineEpoch(route, true, period, travel);
    // each drop has the colour of the ball it comes from
    const tints = this._tints(trainBalls(p));
    return svg`${begins.map((b, i) => this._splashOnce(cx, yt, lvl, rx, tints[i] ?? c, period, epoch + b + travel))}`;
  }

  /** One drop with ripple, repeating every `period` s from `start` s on. */
  protected _splashOnce(cx: number, yt: number, lvl: number, rx: number, c: string, period: number, start: number): SVGTemplateResult {
    const fall = Math.min(0.45, period * 0.35);
    const k1 = fall / period;
    const k2 = Math.min(0.97, k1 + 0.6 / period);
    const km = k1 + (k2 - k1) * 0.4;
    const k1e = k1 + 0.001;
    const f = (n: number) => n.toFixed(3);
    const dur = `${period.toFixed(2)}s`;
    const begin = `${start.toFixed(2)}s`;
    const timed = (attr: string, values: string, keyTimes: string, spline = false) => svg`<animate attributeName=${attr}
      dur=${dur} begin=${begin} repeatCount="indefinite" values=${values} keyTimes=${keyTimes}
      calcMode=${spline ? "spline" : "linear"} keySplines=${spline ? "0.55 0 1 0.6;0 0 1 1" : nothing} />`;
    return svg`
      <ellipse cx=${cx} cy=${yt} rx="1.5" ry="2.1" fill=${c} stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.4" opacity="0">
        ${timed("cy", `${yt + 1};${lvl - 1};${lvl - 1}`, `0;${f(k1)};1`, true)}
        ${timed("opacity", "1;1;0;0", `0;${f(k1)};${f(k1e)};1`)}
      </ellipse>
      <ellipse cx=${cx} cy=${lvl} rx="1" ry="0.5" fill="none" stroke="#e9fff3" stroke-width="0.8" opacity="0">
        ${timed("rx", `1;1;${f(rx * 0.75)};${f(rx * 0.75)}`, `0;${f(k1)};${f(k2)};1`)}
        ${timed("ry", `0.5;0.5;2;2`, `0;${f(k1)};${f(k2)};1`)}
        ${timed("opacity", "0;0;0.9;0;0", `0;${f(k1)};${f(k1e)};${f(k2)};1`)}
      </ellipse>
      ${[-1, 1].map(
        (side) => svg`<circle cx=${cx + side * 3} cy=${lvl} r="0.9" fill=${c} stroke="#ffffff" stroke-opacity="0.6" stroke-width="0.3"
          opacity="0">
          ${timed("cy", `${lvl};${lvl};${lvl - 6};${lvl};${lvl}`, `0;${f(k1)};${f(km)};${f(k2)};1`)}
          ${timed("cx", `${cx};${cx};${cx + side * 3};${cx + side * 5};${cx + side * 5}`, `0;${f(k1)};${f(km)};${f(k2)};1`)}
          ${timed("opacity", "0;0;1;0;0", `0;${f(k1)};${f(k1e)};${f(k2)};1`)}
        </circle>`,
      )}`;
  }

  /** 2.5D glass house: gable front, side wall, roof, chimney and warm windows. */
  protected _houseIcon(c: string): SVGTemplateResult {
    const warm = this._c.solar;
    // bigger glass house, its bottom just above the house value box
    return svg`<g transform=${`translate(${this._houseX + 10} ${this._houseY - 51}) scale(0.9)`}>
      <ellipse cx="28" cy="50" rx="30" ry="5" fill="url(#ef-shadow)" />
      <polygon points="4,28 14,18 42,6 32,16" fill=${c} fill-opacity="0.08" stroke=${RIM} stroke-opacity="0.3" stroke-width="0.7" />
      <polygon points="24,52 52,40 52,24 24,36" fill=${c} fill-opacity="0.12" stroke=${RIM} stroke-opacity="0.6" stroke-width="0.8" />
      <polygon points="24,52 52,40 52,24 24,36" fill="url(#ef-slab)" />
      <polygon points="4,44 24,52 24,36 14,18 4,28" fill=${c} fill-opacity="0.2" stroke=${RIM} stroke-opacity="0.75" stroke-width="0.9" />
      <polygon points="4,44 24,52 24,36 14,18 4,28" fill="url(#ef-slab)" />
      <polygon points="24,36 52,24 42,6 14,18" fill=${c} fill-opacity="0.28" stroke=${RIM} stroke-opacity="0.75" stroke-width="0.9" />
      <polygon points="24,36 52,24 42,6 14,18" fill="url(#ef-sheen)" />
      <polygon points="36.6,15 39.4,13.8 39.4,5.8 36.6,7" fill=${c} fill-opacity="0.35" stroke=${RIM} stroke-opacity="0.7" stroke-width="0.7" />
      <polygon points="28.2,43.2 35.2,40.2 35.2,32.2 28.2,35.2" fill=${warm} fill-opacity="0.5" stroke=${warm} stroke-opacity="0.8" stroke-width="0.6" />
      <polygon points="40.8,37.8 47.8,34.8 47.8,26.8 40.8,29.8" fill=${warm} fill-opacity="0.5" stroke=${warm} stroke-opacity="0.8" stroke-width="0.6" />
      <polygon points="12,47.2 17,49.2 17,37.2 12,35.2" fill=${c} fill-opacity="0.4" stroke=${RIM} stroke-opacity="0.7" stroke-width="0.6" />
      <ellipse cx="14" cy="28" rx="2.2" ry="2.6" fill=${warm} fill-opacity="0.45" stroke=${warm} stroke-opacity="0.7" stroke-width="0.5" />
      <path d="M 14 18 L 42 6" stroke="#ffffff" stroke-opacity="0.95" stroke-width="1.2" stroke-linecap="round" />
      <path d="M 4 28 V 44 M 24 36 V 52" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.8" />
    </g>`;
  }

  /**
   * Left column as in the glass concept: a free-standing glass pylon with one
   * glass cable into the inverter, the grid tile below it and the wallbox
   * below that.
   */
  // pale on the dark glass: present, but not loud
  protected _priceColour(exporting: boolean): string {
    return exporting ? "#86d69a" : "#f08a84";
  }

  protected _grid(): SVGTemplateResult {
    const c = this._c.grid;
    const inv = this._invX;
    const { grid, exporting, cents, label, power, imp, exp } = this._gridData();
    // one hanging cable from the top right insulator (pylon coordinates) into the inverter
    const [sx, sy] = this._gridStart;
    // the grid block may be moved: the cable's end is in its own units
    const [gx, gy] = this._off.grid;
    const [px0, py0] = this._invAt(INVERTER_IMAGE.left[2]);
    const ex = px0 - gx;
    const ey = py0 - gy;
    // a hanging cable: it sags a little below the lower of its two ends
    const f = (n: number) => n.toFixed(1);
    const sag = Math.max(sy, ey) + GRID_SAG;
    const cable = `M ${f(sx)} ${f(sy)} Q ${f((sx + ex) / 2)} ${f(sag)} ${f(ex)} ${f(ey)}`;
    const price = cents !== null ? fmtCents(cents, this._loc) : "";
    // today's import / export inside the tile; the current direction is highlighted
    const rows = [
      // the grid is on the left: import flows right into the house, feed-in left
      { arrow: "→", kwh: imp, name: "Bez.", active: label === "Bezug" },
      { arrow: "←", kwh: exp, name: "Einsp.", active: label === "Einspeisung" },
    ].filter((r) => r.kwh !== null);
    const y = GRID_TILE_Y; // the tile in its usual units, placed by tileAt (see _leftCol)
    const { ts, tx, ty } = this._leftCol();
    const tileAt = `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${ts.toFixed(4)}) translate(${-TILE_X} ${-GRID_TILE_Y})`;
    // power, then the price in its own line, then today's import / export (compact)
    const sep = y + (cents !== null ? 23 : 15);
    const h = this._gridTileH();
    void inv;
    this._ctx = [gx, gy];
    const block = svg`<g transform=${`translate(${gx} ${gy})`}>
      ${this._pylon(c)}
      ${exporting
        ? // fed-in power comes from PV and the batteries: their colours, never the grid's blue
          svg`${this._flow(cable, c, grid, false, false)}${this._mixedTrain(cable, grid, false)}`
        : this._flow(cable, c, grid, true)}
      <g transform=${tileAt}>
      ${this._tap(this._layout!.entities.grid_power, this._panel(TILE_X, y, TILE_W, h, c))}
      <text x=${TILE_X + TILE_W / 2} y=${y + 11} text-anchor="middle" class="val" font-size=${this._fs(11.5)} font-weight="600"
        >${power}</text>
      ${cents !== null
        ? svg`<text x=${TILE_X + TILE_W / 2} y=${y + 19.5} text-anchor="middle" class="price" fill=${this._priceColour(exporting)}
            style=${`font-size:${this._fs(8.5)}px`}>${price}</text>`
        : nothing}
      ${rows.length
        ? svg`<line x1=${TILE_X + 3} x2=${TILE_X + TILE_W - 3} y1=${sep} y2=${sep} class="sep" stroke=${c} />`
        : nothing}
      ${rows.map(
        (r, i) => svg`<text x=${TILE_X + 3} y=${sep + 8 + i * 8.5} class=${r.active ? "val" : "dim"} style=${`font-size:${this._fs(7.8)}px`}
          ><tspan fill=${r.active ? c : nothing}>${r.arrow}</tspan> ${fmtEnergy(r.kwh, this._loc)}<tspan
          class=${r.active ? "" : "tiny"} style=${`font-size:${this._fs(7.5)}px`} fill=${r.active ? c : nothing}> ${r.name}</tspan></text>`,
      )}
      </g>
    </g>`;
    const [cx0, cy0] = this._off.car;
    this._ctx = [cx0, cy0];
    const car = svg`<g transform=${`translate(${cx0} ${cy0})`}>${this._wallbox(this._carTop())}</g>`;
    this._ctx = [0, 0];
    return svg`${block}${car}`;
  }

  /**
   * The pylon and the grid tile below it, as one column. The tile is always as
   * wide as the pylon's plate and sits right below it. With a car they keep
   * their usual place; without one the pylon is bigger and the column stands in
   * the middle of the free room: between the card's left edge and the storage,
   * between the PV box and the bottom of the batteries.
   */
  private _leftCol(): { k: number; px: number; py: number; ts: number; tx: number; ty: number } {
    const tileH = this._gridTileH();
    const place = (k: number, px: number, py: number) => {
      const ts = (PLATE_W * k) / TILE_W;
      return { k, px, py, ts, tx: px + PLATE_X0 * k, ty: py + PYLON_BOTTOM * k + TILE_GAP };
    };
    if (this._layout?.wallbox) return place(PYLON_S, PYLON_X, PYLON_Y);
    const k = PYLON_S_NO_CAR;
    const w = PLATE_W * k;
    const h = (PYLON_BOTTOM - PYLON_TOP) * k + TILE_GAP + tileH * ((PLATE_W * k) / TILE_W);
    const bats = this._displayBatteries();
    // free room: right up to the storage (or a bit before the inverter)
    const right = bats.length
      ? Math.min(...bats.map((b) => b.cx - b.w / 2)) - 6
      : this._invX - 30;
    const top = Math.max(...PV_QUAD.map(([, y]) => y)) + this._off.pv[1];
    const bottom = bats.length ? Math.max(...bats.map((b) => b.top)) + BAT_H + 4 : top + h + 24;
    const x0 = Math.max(4, (right - w) / 2);
    const y0 = top + Math.max(4, (bottom - top - h) / 2);
    return place(k, x0 - PLATE_X0 * k, y0 - PYLON_TOP * k);
  }

  /** Scale of the pylon (see _leftCol). */
  private get _pylonS(): number {
    return this._leftCol().k;
  }

  /** Top of the grid tile (see _leftCol). */
  private get _gridTileY(): number {
    return this._leftCol().ty;
  }

  /** Height of the grid tile: power, the price if there is one, today's import / export. */
  protected _gridTileH(): number {
    const { cents, imp, exp } = this._gridData();
    const rows = (imp !== null ? 1 : 0) + (exp !== null ? 1 : 0);
    return (cents !== null ? 23 : 15) + (rows ? rows * 8.5 + 3 : 0);
  }

  /** Height of the car picture in card units. */
  protected get _carH(): number {
    return CAR_IMAGE.height * (CAR_W / CAR_IMAGE.width);
  }

  // the car hangs below the grid tile: without batteries (or with few lists)
  // it may reach further down than anything else, the card grows with it
  protected get _viewH(): number {
    let h = super._viewH;
    if (this._layout?.wallbox) h = Math.max(h, this._carTop() + this._carH + this._off.car[1] + 4);
    // moved blocks: the card reaches down to the lowest of them
    return Math.max(
      h,
      PV_BOX_Y + 30 + this._off.pv[1],
      this._gridTileY + this._gridTileH() * this._leftCol().ts + this._off.grid[1] + 4,
      this._invAt([0, INVERTER_IMAGE.height])[1] + 2,
      this._houseY + 42,
    );
  }

  /** Top of the car picture: its plate ends flush with the lowest battery, but
   *  never higher than just below the grid tile. */
  protected _carTop(min = GRID_TILE_Y + this._gridTileH() + 8): number {
    const bats = this._displayBatteries();
    if (!bats.length) return min;
    const bottom = Math.max(...bats.map((b) => b.top)) + BAT_H + 3.5; // cylinder bottom, see _batteryWidget
    return Math.max(min, bottom - this._carH);
  }

  /**
   * Wallbox below the grid tile: the glass car picture (car, glass plate and
   * wallbox) with sloshing liquid inside the car body up to its state of
   * charge; power and today's energy are written on the plate along its front
   * edges. Fed from the inverter's left side into the wallbox.
   */
  protected _wallbox(top: number): SVGTemplateResult {
    const wb = this._layout?.wallbox;
    if (!wb) return svg``;
    const c = wb.flexible ? this._c.flexible : this._c.home;
    const w = this._w(wb.power);
    const soc = num(this._s(wb.soc ?? undefined));
    const today = this._today(wb.today);
    const idle = w === null || Math.abs(w) < MIN_FLOW_W;
    const charging = !idle && (w ?? 0) > 0;

    // picture pixels -> card units
    const k = CAR_W / CAR_IMAGE.width;
    const at = ([x, y]: [number, number]): [number, number] => [CAR_X + x * k, top + y * k];
    // The liquid is a box standing on the car's floor (its sides parallel to the
    // car's length and width), as high as the state of charge, cut to the car
    // body. Its top is the liquid surface; it sloshes by lifting and lowering
    // its four corners a little. All of it is drawn in picture pixels.
    const fill = soc === null ? null : Math.max(0, Math.min(100, soc)) / 100;
    const h = (fill ?? 0) * CAR_IMAGE.liquidHeight;
    const [ff, nf, nr, fr] = CAR_IMAGE.floorQuad;
    const up = ([x, y]: [number, number], d: number) => `${x.toFixed(1)},${(y - d).toFixed(1)}`;
    const pts = (o: number[]) => {
      const [a, b, c2, d] = o.map((v) => Math.max(0, h + v));
      return {
        body: [up(ff, 0), up(nf, 0), up(nr, 0), up(nr, c2), up(fr, d), up(ff, a)].join(" "),
        surface: [up(ff, a), up(nf, b), up(nr, c2), up(fr, d)].join(" "),
        edge: [up(ff, a), up(nf, b), up(nr, c2)].join(" "),
      };
    };
    const frames = SLOSH.map((o) => pts(o));
    const t = charging ? 3.4 : 5.5;
    const morph = (key: "body" | "surface" | "edge") => svg`<animate attributeName="points" dur=${`${t}s`}
      repeatCount="indefinite" calcMode="spline" keyTimes="0;0.25;0.5;0.75;1" keySplines=${LIQUID_SPLINES}
      values=${[...frames, frames[0]].map((f) => f[key]).join(";")} />`;
    const id = `ef-car-${Math.round(top)}`;
    const toCard = `translate(${CAR_X} ${top}) scale(${k.toFixed(5)})`;

    // feed: out of the inverter, then straight down into the wallbox
    // in the car's own units: it may be moved
    const [ox, oy] = this._off.car;
    const [px0, py0] = this._invAt(INV_WALLBOX);
    const [wx, wy] = at(CAR_IMAGE.wallboxTop);
    // straight down out of the inverter's bottom, left above the storage box
    // (below the grid cable), then down into the wallbox
    const cableLow = this._gridStart[1] + this._off.grid[1] + GRID_SAG;
    const across = (Math.max(cableLow, py0 + 8) + this._storeY) / 2 - oy;
    const f = (n: number) => n.toFixed(1);
    const feed = `M ${f(px0 - ox)} ${f(py0 - oy)} V ${f(across)} H ${f(wx)} V ${f(wy)}`;

    const [px, py] = at(CAR_IMAGE.powerText);
    const [ex, ey] = at(CAR_IMAGE.energyText);
    const angle = CAR_IMAGE.edgeAngle;
    // percentage in the middle of the liquid's near side
    const [sx, sy] = at([(nf[0] + nr[0]) / 2, (nf[1] + nr[1]) / 2 - Math.max(h / 2, 14)]);

    return svg`
      ${this._flow(feed, c, w, true, false)}
      ${this._mixedTrain(feed, w)}
      <g class="tap" data-entity=${wb.power}>
        <title>${wb.name} · ${wb.flexible ? "Zusatzverbraucher" : "Grundlast"}</title>
        <image href=${CAR_URL} x=${CAR_X} y=${top} width=${CAR_W} height=${(CAR_IMAGE.height * k).toFixed(1)} />
        ${fill
          ? svg`<g transform=${toCard}>
              <clipPath id=${id}><polygon points=${CAR_IMAGE.tank} /></clipPath>
              <g clip-path=${`url(#${id})`} opacity="0.7">
                <polygon points=${frames[0].body} fill="url(#ef-liquid)">${morph("body")}</polygon>
                <polygon points=${frames[0].surface} fill="#c8ffe0" fill-opacity="0.45">${morph("surface")}</polygon>
                <polyline points=${frames[0].edge} fill="none" stroke="#e9fff3" stroke-opacity="0.85" stroke-width="2.4"
                  stroke-linejoin="round">${morph("edge")}</polyline>
              </g>
            </g>`
          : nothing}
        ${soc !== null
          ? svg`<text x=${sx.toFixed(1)} y=${sy.toFixed(1)} text-anchor="middle" class="bt" font-size=${this._fs(9)}
              font-weight="600">${fmtPercent(soc, this._loc)}</text>`
          : nothing}
        <text transform=${`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${angle})`} class=${idle ? "dim" : "val"}
          style=${`font-size:${this._fs(11)}px`} font-weight="600">${fmtPower(w, this._loc)}</text>
        <text transform=${`translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${-angle})`} class="dim"
          style=${`font-size:${this._fs(11)}px`}>${fmtEnergy(today, this._loc)}</text>
      </g>`;
  }

  /** Free-standing pylon of glass rods on a hexagonal glass plate. */
  protected _pylon(c: string): SVGTemplateResult {
    const front = segs([...PYLON_LEGS, ...PYLON_ARMS, ...PYLON_BRACES]);
    const back = segs([...PYLON_LEGS, ...PYLON_ARMS], 7, -4);
    const depth = segs(PYLON_DEPTH);
    const hex = "65.5,84 48.5,92.7 14.5,92.7 -2.5,84 14.5,75.3 48.5,75.3";
    const hexSide = "65.5,84 65.5,87 48.5,95.7 14.5,95.7 -2.5,87 -2.5,84 14.5,92.7 48.5,92.7";
    const { k, px, py } = this._leftCol();
    return svg`<g transform=${`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${k})`}>
      <ellipse cx="31.5" cy="97" rx="40" ry="7" fill="url(#ef-shadow)" />
      <polygon points=${hexSide} fill=${c} fill-opacity="0.3" stroke=${RIM} stroke-opacity="0.4" stroke-width="0.6" />
      <polygon points=${hex} fill=${c} fill-opacity="0.14" stroke=${RIM} stroke-opacity="0.65" stroke-width="0.8" />
      <polygon points=${hex} fill="url(#ef-slab)" />
      <path d=${back} fill="none" stroke=${c} stroke-opacity="0.22" stroke-width="2.6" stroke-linecap="round" />
      <path d=${back} fill="none" stroke=${RIM} stroke-opacity="0.4" stroke-width="0.7" stroke-linecap="round" />
      <path d=${depth} fill="none" stroke=${RIM} stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round" />
      <path d=${front} fill="none" stroke=${c} stroke-opacity="0.35" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
      <path d=${front} fill="none" stroke="#e6f6ff" stroke-opacity="0.9" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" />
      ${PYLON_INSULATORS.map(
        ([x, y]) => svg`
          <path d=${`M ${x} ${y} V ${y + 6}`} stroke=${RIM} stroke-opacity="0.8" stroke-width="0.8" />
          <circle cx=${x} cy=${y + 2.5} r="1.4" fill=${c} /><circle cx=${x} cy=${y + 5} r="1.4" fill=${c} />
          <circle cx=${x} cy=${y + 3.7} r="0.6" fill="#ffffff" />`,
      )}
      ${PYLON_NODES.map(([x, y]) => svg`<circle cx=${x} cy=${y} r="1.3" fill="#ffffff" fill-opacity="0.85" />`)}
    </g>`;
  }

  // -- load groups -------------------------------------------------------------
  /** Each group sits on its own tinted glass slab. */
  // a small "Gesamt" box above all load groups: every consumer incl. backup loads
  protected get _groupsTop(): number {
    return 22 + TOTAL_H + PANEL_GAP + this._off.lists[1];
  }

  protected _listsHeader(total: number | null): SVGTemplateResult {
    const x = (LOAD_X0 + this._lx) - 12;
    const y = 4 + this._off.lists[1];
    const c = this._c.home;
    const today = this._totalToday;
    return this._tap(this._layout?.entities.home_power, svg`
      ${this._panel(x, y, (LOAD_X1 + this._lx) + 3 - x, TOTAL_H, c)}
      <text x=${(LOAD_X0 + this._lx) - 6} y=${y + TOTAL_H * 0.68} class="small grp" fill=${c}>Gesamt</text>
      <text x=${(LOAD_XP + this._lx) - 1} y=${y + TOTAL_H * 0.68} text-anchor="end" class="val" style=${`font-size:${this._fs(10)}px`}
        font-weight="600">${fmtPower(total, this._loc)}</text>
      <text x=${(LOAD_X1 + this._lx) - 1} y=${y + TOTAL_H * 0.68} text-anchor="end" class="dim" style=${`font-size:${this._fs(9)}px`}
        >${fmtEnergy(today, this._loc)}</text>`);
  }

  protected _groupPanel(g: LoadGroup): SVGTemplateResult {
    const x = (LOAD_X0 + this._lx) - 12;
    const top = g.titleY - 13;
    const bottom = g.y0 + g.rows * this._rowH + 3;
    return this._panel(x, top, (LOAD_X1 + this._lx) + 3 - x, bottom - top, g.colour);
  }

  protected _groupIcon(): SVGTemplateResult {
    return svg``;
  }

  protected _groupTitle(
    y: number,
    colour: string,
    title: string,
    power: number | null,
    loads: { today: string | null }[],
  ): SVGTemplateResult {
    const today = loads.reduce<number | null>((sum, l) => {
      const v = this._today(l.today);
      return v === null ? sum : (sum ?? 0) + v;
    }, null);
    return svg`
      <text x=${(LOAD_X0 + this._lx) - 6} y=${y} class="small grp" fill=${colour}>${title}</text>
      <text x=${(LOAD_XP + this._lx) - 1} y=${y} text-anchor="end" class="small" style=${`font-size:${this._fs(8)}px`} fill=${colour}>${fmtPower(power, this._loc)}</text>
      <text x=${(LOAD_X1 + this._lx) - 1} y=${y} text-anchor="end" class="small" style=${`font-size:${this._fs(8)}px`} fill=${colour}>${fmtEnergy(today, this._loc)}</text>`;
  }

  /** Line icon chosen from the name, then the name (wrapped if long). */
  protected _nameBox(name: string, y: number, colour: string, tooltip = name, indent = 0): SVGTemplateResult {
    const R = this._rowH;
    const ICON = 9;
    const ix = (LOAD_X0 + this._lx) + indent;
    const nx = ix + ICON + 3;
    // the numbers are plain right-aligned text: the name may run up to them
    const avail = (LOAD_XP + this._lx) - POWER_TEXT_W - nx;
    const { lines, small } = fitLabel(name, Math.floor(avail / NAME_CHAR_W), Math.floor(avail / NAME_CHAR_W_SMALL));
    return svg`<g>
      <title>${tooltip}</title>
      ${this._line(iconFor(name), ix, y + (R - ICON) / 2, ICON, colour)}
      ${small && lines.length > 1
        ? svg`<text x=${nx} y=${y + R / 2 - 1.5} class="name" font-size=${this._fs(7.5)}>${lines[0]}</text>
              <text x=${nx} y=${y + R / 2 + 5.5} class="name" font-size=${this._fs(7.5)}>${lines[1]}</text>`
        : svg`<text x=${nx} y=${y + R / 2 + (small ? 2.2 : 3)} class="name" font-size=${this._fs(small ? 7.5 : 9.5)}
            >${lines[0]}</text>`}
    </g>`;
  }

  /** Plain right-aligned numbers: the group slab is the glass. */
  protected _valueCell(
    x: number,
    y: number,
    w: number,
    h: number,
    _colour: string,
    text: string,
    size: number,
    kind: "power" | "energy",
  ): SVGTemplateResult {
    return svg`<text x=${x + w - 1} y=${y + h / 2 + size * 0.36} text-anchor="end" class=${kind === "power" ? "val" : "dim"}
      font-size=${this._fs(size + 0.5)}>${text}</text>`;
  }

  static styles = [
    EnergieflussCard.styles,
    weatherStyles,
    css`
      ha-card {
        --ef-pad: 10px;
        padding: var(--ef-pad);
        border-radius: 22px;
        border: 1px solid rgba(160, 215, 255, 0.14);
        background:
          radial-gradient(38% 30% at 18% 12%, rgba(255, 212, 59, 0.18), transparent 70%),
          radial-gradient(34% 32% at 10% 62%, rgba(62, 224, 143, 0.16), transparent 70%),
          radial-gradient(30% 26% at 62% 2%, rgba(62, 224, 143, 0.14), transparent 70%),
          radial-gradient(40% 36% at 42% 95%, rgba(62, 224, 143, 0.1), transparent 70%),
          radial-gradient(60% 50% at 96% 50%, rgba(77, 178, 255, 0.12), transparent 70%),
          linear-gradient(165deg, #0d2a47 0%, #0b3150 45%, #0a2440 100%);
        box-shadow:
          0 14px 40px rgba(0, 10, 25, 0.55),
          inset 0 1px 0 rgba(255, 255, 255, 0.08);
        color: #eaf6ff;
      }
      .val,
      .name,
      .big,
      .soc,
      .tiny.val {
        fill: #eef7ff;
      }
      .lbl,
      .small,
      .tiny {
        fill: rgba(214, 236, 255, 0.66);
      }
      /* the classic look's text classes at FONT_SCALE (0.8) */
      .lbl,
      .small {
        font-size: 8px;
      }
      .tiny {
        font-size: 6.4px;
      }
      .soc {
        font-size: 10.4px;
      }
      .big {
        font-size: 12.8px;
      }
      .dim {
        fill: rgba(214, 236, 255, 0.72);
      }
      .tube path {
        fill: none;
        stroke-linejoin: round;
        stroke-linecap: round;
      }
      .tube .rim {
        stroke: #bfe6ff;
        stroke-opacity: 0.3;
        stroke-width: 6.2;
      }
      .tube .bore {
        stroke: #0b2a46;
        stroke-opacity: 0.92;
        stroke-width: 4.4;
      }
      .tube .tint {
        stroke-width: 4.4;
      }
      .tube .shine {
        stroke: #ffffff;
        stroke-opacity: 0.22;
        stroke-width: 0.8;
      }
      /* the pipes inside the load lists: thinner glass tubes */
      .pipe path {
        fill: none;
        stroke-linejoin: round;
        stroke-linecap: round;
      }
      .pipe .rim {
        stroke: #bfe6ff;
        stroke-opacity: 0.28;
        stroke-width: 4.6;
      }
      .pipe .bore {
        stroke: #0b2a46;
        stroke-opacity: 0.9;
        stroke-width: 3;
      }
      .pipe .tint {
        stroke-width: 3;
        stroke-opacity: 0.22;
      }
      .pipe .shine {
        stroke: #ffffff;
        stroke-opacity: 0.2;
        stroke-width: 0.6;
      }
      .pipe.child .rim {
        stroke-width: 3.6;
      }
      .pipe.child .bore,
      .pipe.child .tint {
        stroke-width: 2.2;
      }
      .heading {
        opacity: 0.5;
        fill: url(#ef-title);
        stroke: #cfeaff;
        stroke-opacity: 0.5;
        stroke-width: 0.5px;
        paint-order: stroke;
        filter: drop-shadow(0 1px 1.5px rgba(0, 6, 15, 0.75));
      }
      .bt {
        fill: #f2fff8;
        paint-order: stroke;
        stroke: rgba(3, 28, 22, 0.55);
        stroke-width: 2px;
        stroke-linejoin: round;
      }
      line.sep {
        stroke-width: 0.6;
        stroke-opacity: 0.35;
      }
      .msg {
        color: rgba(214, 236, 255, 0.7);
      }
      /* the part of an unfolded list below the card: the card's glass goes on */
      .spill {
        left: calc(-1 * var(--ef-pad) - 1px);
        right: calc(-1 * var(--ef-pad) - 1px);
        border: 1px solid rgba(160, 215, 255, 0.14);
        border-top: none;
        border-radius: 0 0 22px 22px;
        background: linear-gradient(180deg, #0a2440 0%, #0b2a47 100%);
        box-shadow: 0 14px 40px rgba(0, 10, 25, 0.55);
      }
    `,
  ];
}

if (!customElements.get("energiefluss-glass-card")) {
  customElements.define("energiefluss-glass-card", EnergieflussGlassCard);
}

window.customCards = window.customCards ?? [];
if (!window.customCards.some((c) => c.type === "energiefluss-glass-card")) {
  window.customCards.push({
    type: "energiefluss-glass-card",
    name: "Wattrio Energiefluss Glas",
    description: "Wattrio: Energiefluss im 2.5D-Glas-Look mit Glasrohren und leuchtenden Kugelzügen – gleiche Daten wie Wattrio Klassik.",
    preview: true,
  });
}
