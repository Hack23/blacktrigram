/**
 * Unit tests for combatHelpers (STANCE_INDEX_MAP, calculateAccuracy,
 * ANNOUNCEMENT_FADE_OUT_DELAY)
 */

import { describe, expect, it } from "vitest";
import {
  ANNOUNCEMENT_FADE_OUT_DELAY,
  STANCE_INDEX_MAP,
  calculateAccuracy,
  createMatchStatsResetUpdates,
  createRoundResetUpdates,
  getMatchWinner,
  incrementMatchScore,
  resolveTimeUpWinner,
} from "./combatHelpers";
import { TRIGRAM_STANCES_ORDER } from "../../../../systems/trigram/types";
import { CombatState, TrigramStance } from "../../../../types";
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

describe("createRoundResetUpdates", () => {
  it("falls back to 100 pools for an unknown player", () => {
    const updates = createRoundResetUpdates(undefined);
    expect(updates.health).toBe(100);
    expect(updates.stamina).toBe(100);
    expect(updates.ki).toBe(100);
    expect(updates.consciousness).toBe(100);
    expect(updates.pain).toBe(0);
    expect(updates.balance).toBe(100);
    expect(updates.combatState).toBe(CombatState.IDLE);
    expect(updates.isStunned).toBe(false);
    expect(updates.isBlocking).toBe(false);
    expect(updates.bodyPartHealth).toBeUndefined();
  });

  it("uses the fighter's own maxima and copies body-part health", () => {
    const bodyPartMaxHealth = { head: 30, torso: 60 };
    const player = {
      maxHealth: 120,
      maxStamina: 110,
      maxKi: 90,
      bodyPartMaxHealth,
    } as unknown as PlayerState;
    const updates = createRoundResetUpdates(player);
    expect(updates.health).toBe(120);
    expect(updates.stamina).toBe(110);
    expect(updates.ki).toBe(90);
    expect(updates.bodyPartHealth).toEqual(bodyPartMaxHealth);
    // Copy, not alias: mutating the result must not corrupt the template.
    expect(updates.bodyPartHealth).not.toBe(bodyPartMaxHealth);
  });
});

describe("createMatchStatsResetUpdates", () => {
  it("zeroes every cumulative counter with a fresh techniques list", () => {
    const updates = createMatchStatsResetUpdates();
    expect(updates).toMatchObject({
      totalDamageDealt: 0,
      totalDamageReceived: 0,
      hitsLanded: 0,
      hitsTaken: 0,
      misses: 0,
      criticalHits: 0,
      perfectStrikes: 0,
      vitalPointHits: 0,
      perfectBlocks: 0,
      comboCount: 0,
      maxCombo: 0,
      combosExecuted: 0,
    });
    expect(updates.techniquesUsed).toEqual([]);
    // Fresh array identity per call (updates are spread into live state).
    expect(createMatchStatsResetUpdates().techniquesUsed).not.toBe(
      updates.techniquesUsed,
    );
  });
});

describe("incrementMatchScore / getMatchWinner", () => {
  it("credits only the round winner and does not mutate the input", () => {
    const score = { player1: 1, player2: 0 };
    expect(incrementMatchScore(score, 0)).toEqual({ player1: 2, player2: 0 });
    expect(incrementMatchScore(score, 1)).toEqual({ player1: 1, player2: 1 });
    expect(score).toEqual({ player1: 1, player2: 0 });
  });

  it("is undecided below the threshold and decided at it", () => {
    expect(getMatchWinner({ player1: 1, player2: 1 })).toBeNull();
    expect(getMatchWinner({ player1: 2, player2: 0 })).toBe(0);
    expect(getMatchWinner({ player1: 0, player2: 2 })).toBe(1);
    expect(getMatchWinner({ player1: 2, player2: 1 }, 3)).toBeNull();
    expect(getMatchWinner({ player1: 3, player2: 1 }, 3)).toBe(0);
  });

  it("prefers player 1 when both somehow qualify", () => {
    expect(getMatchWinner({ player1: 2, player2: 2 })).toBe(0);
  });
});

describe("resolveTimeUpWinner", () => {
  it("awards the round to the healthier fighter, draws on equality", () => {
    expect(resolveTimeUpWinner(80, 40)).toBe(0);
    expect(resolveTimeUpWinner(40, 80)).toBe(1);
    expect(resolveTimeUpWinner(50, 50)).toBeNull();
    expect(resolveTimeUpWinner(0, 0)).toBeNull();
  });
});
});
