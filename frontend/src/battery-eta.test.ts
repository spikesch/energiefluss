// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
import { describe, expect, it } from "vitest";
import { batteryEta, fmtDuration, pruneSamples, timeWeightedMean } from "./battery-eta";

const MIN = 60_000;

describe("timeWeightedMean", () => {
  it("weights every reading by how long it held", () => {
    // 1000 W for 7.5 min, then 2000 W for 2.5 min
    const s = [
      { t: 0, w: 1000 },
      { t: 7.5 * MIN, w: 2000 },
    ];
    expect(timeWeightedMean(s, 0, 10 * MIN)).toBeCloseTo(1250);
  });
  it("counts a reading from before the window from the window's start on", () => {
    const s = [
      { t: -30 * MIN, w: 500 },
      { t: 5 * MIN, w: 1500 },
    ];
    expect(timeWeightedMean(s, 0, 10 * MIN)).toBeCloseTo(1000);
  });
  it("knows nothing without a reading before the end", () => {
    expect(timeWeightedMean([], 0, 10 * MIN)).toBeNull();
    expect(timeWeightedMean([{ t: 11 * MIN, w: 1 }], 0, 10 * MIN)).toBeNull();
  });
});

describe("pruneSamples", () => {
  it("keeps the window and the last reading before it", () => {
    const s = [1, 2, 3, 12, 15].map((m) => ({ t: m * MIN, w: m }));
    expect(pruneSamples(s, 20 * MIN).map((x) => x.w)).toEqual([3, 12, 15]);
  });
  it("keeps the last reading when all are old", () => {
    const s = [1, 2].map((m) => ({ t: m * MIN, w: m }));
    expect(pruneSamples(s, 60 * MIN).map((x) => x.w)).toEqual([2]);
  });
});

describe("batteryEta", () => {
  it("mixes 70 % of the power now with 30 % of the mean", () => {
    // 10 kWh, 50 % -> 5 kWh to go; 0.7 * 1000 + 0.3 * 2000 = 1300 W
    const eta = batteryEta(1000, 2000, 50, 10)!;
    expect(eta.full).toBe(true);
    expect(eta.power).toBeCloseTo(1300);
    expect(eta.hours).toBeCloseTo(5 / 1.3);
  });
  it("counts down to empty while discharging", () => {
    const eta = batteryEta(-500, null, 20, 10)!;
    expect(eta.full).toBe(false);
    expect(eta.hours).toBeCloseTo(4);
  });
  it("has no time while resting, without capacity, or when the mix points the other way", () => {
    expect(batteryEta(2, 0, 50, 10)).toBeNull();
    expect(batteryEta(1000, 0, 50, null)).toBeNull();
    expect(batteryEta(100, -2000, 50, 10)).toBeNull();
    expect(batteryEta(1000, 1000, 100, 10)).toBeNull();
  });
});

describe("fmtDuration", () => {
  it("shows minutes, hours or days", () => {
    expect(fmtDuration(0.25)).toBe("15 min");
    expect(fmtDuration(2 + 5 / 60)).toBe("2:05 h");
    expect(fmtDuration(28)).toBe("1 T 4 h");
    expect(fmtDuration(28, "en")).toBe("1 d 4 h");
  });
});
