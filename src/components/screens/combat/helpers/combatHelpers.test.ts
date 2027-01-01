/**
 * Unit tests for combatHelpers (STANCE_INDEX_MAP, calculateAccuracy,
 * ANNOUNCEMENT_FADE_OUT_DELAY)
 */

import { describe, expect, it } from "vitest";
import {
  ANNOUNCEMENT_FADE_OUT_DELAY,
  STANCE_INDEX_MAP,
  calculateAccuracy,
} from "./combatHelpers";
import { TRIGRAM_STANCES_ORDER } from "../../../../systems/trigram/types";
import { TrigramStance } from "../../../../types";
import type { PlayerState } from "../../../../systems/player";

function playerWith(stats: { hitsLanded?: number; misses?: number }): PlayerState {
  return stats as PlayerState;
}

describe("STANCE_INDEX_MAP", () => {
  it("maps every stance in TRIGRAM_STANCES_ORDER to its array index", () => {
    expect(STANCE_INDEX_MAP.size).toBe(TRIGRAM_STANCES_ORDER.length);

    TRIGRAM_STANCES_ORDER.forEach((stance, index) => {
      expect(STANCE_INDEX_MAP.get(stance)).toBe(index);
    });
  });

  it("pins the wheel order geon=0 … gon=7", () => {
    expect(STANCE_INDEX_MAP.get(TrigramStance.GEON)).toBe(0);
    expect(STANCE_INDEX_MAP.get(TrigramStance.TAE)).toBe(1);
    expect(STANCE_INDEX_MAP.get(TrigramStance.GON)).toBe(7);
  });

  it("returns undefined for an unknown stance", () => {
    expect(STANCE_INDEX_MAP.get("bogus" as TrigramStance)).toBeUndefined();
  });
});

describe("ANNOUNCEMENT_FADE_OUT_DELAY", () => {
  it("is the 300ms round-announcement fade delay", () => {
    expect(ANNOUNCEMENT_FADE_OUT_DELAY).toBe(300);
  });
});

describe("calculateAccuracy", () => {
  it("computes hits / (hits + misses) as a percentage", () => {
    expect(calculateAccuracy(playerWith({ hitsLanded: 3, misses: 1 }))).toBe(75);
    expect(calculateAccuracy(playerWith({ hitsLanded: 1, misses: 3 }))).toBe(25);
    expect(calculateAccuracy(playerWith({ hitsLanded: 2, misses: 3 }))).toBeCloseTo(40, 10);
  });

  it("is 100% when every tracked attempt landed", () => {
    expect(calculateAccuracy(playerWith({ hitsLanded: 5, misses: 0 }))).toBe(100);
  });

  it("is 0% when all attempts missed", () => {
    expect(calculateAccuracy(playerWith({ hitsLanded: 0, misses: 4 }))).toBe(0);
  });

  it("falls back to 100% for hits with no miss tracking field", () => {
    expect(calculateAccuracy(playerWith({ hitsLanded: 7 }))).toBe(100);
  });

  it("is 0% with no hits recorded at all", () => {
    expect(calculateAccuracy(playerWith({ hitsLanded: 0 }))).toBe(0);
    expect(calculateAccuracy(playerWith({}))).toBe(0);
  });

  it("treats missing hitsLanded as zero against recorded misses", () => {
    expect(calculateAccuracy(playerWith({ misses: 3 }))).toBe(0);
  });
});
