// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
// How long a battery needs until it is full or empty (unit-tested in
// battery-eta.test.ts). The power that counts is a mix of the power right now
// and the mean of the last minutes, so one short spike does not make the time
// jump, but a lasting change shows at once.

/** One reading of a power sensor: since `t` (ms) it said `w` (+ = charging). */
export interface PowerSample {
  t: number;
  w: number;
}

/** Window of the mean in ms (10 min). */
export const ETA_WINDOW = 10 * 60 * 1000;
/** Weight of the power right now; the mean of the window gets the rest. */
export const ETA_NOW_WEIGHT = 0.7;
/** Below this the battery rests: no time. */
const MIN_W = 5;
/** Longer than this is no useful time any more. */
const MAX_HOURS = 99;

/**
 * Time-weighted mean of a sensor between `from` and `to` (ms): every reading
 * holds until the next one. Readings before `from` count from `from` on; null
 * if no reading is known before `to`.
 */
export function timeWeightedMean(samples: PowerSample[], from: number, to: number): number | null {
  const sorted = samples.filter((s) => s.t < to).sort((a, b) => a.t - b.t);
  if (!sorted.length || to <= from) return null;
  let sum = 0;
  let span = 0;
  sorted.forEach((s, i) => {
    const start = Math.max(s.t, from);
    const end = Math.min(i + 1 < sorted.length ? sorted[i + 1].t : to, to);
    if (end > start) {
      sum += s.w * (end - start);
      span += end - start;
    }
  });
  return span > 0 ? sum / span : sorted[sorted.length - 1].w;
}

/** Keeps the readings a mean over the window ending at `now` still needs:
 *  those in the window and the last one before it. */
export function pruneSamples(samples: PowerSample[], now: number, window = ETA_WINDOW): PowerSample[] {
  const from = now - window;
  const sorted = [...samples].sort((a, b) => a.t - b.t);
  const firstIn = sorted.findIndex((s) => s.t >= from);
  if (firstIn === -1) return sorted.slice(-1);
  return sorted.slice(Math.max(0, firstIn - 1));
}

/**
 * Hours until the battery is full (charging) or empty (discharging): the
 * energy still to go over the mixed power (70 % now, 30 % mean of the
 * window). Null while it rests, when something is unknown, when the mixed
 * power points the other way than the power right now, or beyond MAX_HOURS.
 */
export function batteryEta(
  now: number | null,
  mean: number | null,
  soc: number | null,
  capacityKwh: number | null,
): { hours: number; full: boolean; power: number } | null {
  if (now === null || soc === null || !capacityKwh || capacityKwh <= 0) return null;
  if (Math.abs(now) < MIN_W) return null;
  const mixed = mean === null ? now : ETA_NOW_WEIGHT * now + (1 - ETA_NOW_WEIGHT) * mean;
  const full = now > 0;
  if (full ? mixed < MIN_W : mixed > -MIN_W) return null;
  const share = Math.max(0, Math.min(100, soc));
  const kwhLeft = (capacityKwh * (full ? 100 - share : share)) / 100;
  if (kwhLeft <= 0) return null;
  const hours = kwhLeft / (Math.abs(mixed) / 1000);
  return hours > MAX_HOURS ? null : { hours, full, power: mixed };
}

/** "45 min", "2:05 h", "1 T 4 h" (locale aware for the day word). */
export function fmtDuration(hours: number, locale = "de"): string {
  const mins = Math.max(1, Math.round(hours * 60));
  if (mins < 60) return `${mins} min`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")} h`;
  const h = Math.round(mins / 60);
  const day = locale.startsWith("de") ? "T" : "d";
  return `${Math.floor(h / 24)} ${day} ${h % 24} h`;
}
