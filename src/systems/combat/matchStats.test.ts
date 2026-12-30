/**
 * Tests for the shared match-statistics grading module.
 *
 * Verifies:
 *  - the rating scale is reachable across all four bands (no more "always B")
 *  - every component derives from real stats (no hardcoded placeholders)
 *  - builders produce internally consistent match statistics
 *  - the old always-B placeholder statistics now grade differently
 */

import { describe, expect, it } from "vitest";
import type { PlayerMatchStats, PlayerState } from "../player";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import { PlayerArchetype } from "@/types/common";
import {
  buildMatchStatistics,
  calculateCategoryScores,
  calculateCombatEffectiveness,
  calculateDamageRatio,
  calculateHitAccuracy,
  calculatePerformanceBreakdown,
  calculatePerformanceScore,
  getPerformanceRating,
  PERFECT_STRIKE_QUALITY_THRESHOLD,
  PERFORMANCE_SCORE_WEIGHTS,
} from "./matchStats";

function makePlayerStats(
  overrides: Partial<PlayerMatchStats> = {},
): PlayerMatchStats {
  return {
    wins: 1,
    losses: 0,
    hitsTaken: 5,
    hitsLanded: 10,
    totalDamageDealt: 100,
    totalDamageReceived: 50,
    techniques: ["tech_a"],
    perfectStrikes: 1,
    vitalPointHits: 1,
    consecutiveWins: 1,
    matchDuration: 90,
    misses: 2,
    criticalHits: 1,
    perfectBlocks: 0,
    maxCombo: 3,
    combosExecuted: 1,
    roundsWon: 2,
    ...overrides,
  };
}

describe("matchStats - accuracy", () => {
  it("uses hits / (hits + misses)", () => {
    expect(
      calculateHitAccuracy(makePlayerStats({ hitsLanded: 8, misses: 2 })),
    ).toBeCloseTo(0.8);
  });

  it("falls back to 1 when hits exist without miss tracking", () => {
    expect(
      calculateHitAccuracy(
        makePlayerStats({ hitsLanded: 4, misses: undefined }),
      ),
    ).toBe(1);
  });

  it("returns 0 when the player never attacked", () => {
    expect(
      calculateHitAccuracy(
        makePlayerStats({ hitsLanded: 0, misses: 0 }),
      ),
    ).toBe(0);
  });
});

describe("matchStats - damage ratio", () => {
  it("is dealt / taken when damage was taken", () => {
    expect(
      calculateDamageRatio(
        makePlayerStats({ totalDamageDealt: 120, totalDamageReceived: 60 }),
      ),
    ).toBe(2);
  });

  it("rewards a flawless fight (no damage taken)", () => {
    expect(
      calculateDamageRatio(
        makePlayerStats({ totalDamageDealt: 120, totalDamageReceived: 0 }),
      ),
    ).toBeGreaterThan(2);
  });

  it("is 0 when nothing was dealt or taken", () => {
    expect(
      calculateDamageRatio(
        makePlayerStats({ totalDamageDealt: 0, totalDamageReceived: 0 }),
      ),
    ).toBe(0);
  });
});

describe("matchStats - performance score", () => {
  it("weights sum to 100", () => {
    const sum = Object.values(PERFORMANCE_SCORE_WEIGHTS).reduce(
      (a, b) => a + b,
      0,
    );
    expect(sum).toBe(100);
  });

  it("never exceeds 100", () => {
    const stats = makePlayerStats({
      hitsLanded: 50,
      misses: 0,
      totalDamageDealt: 400,
      totalDamageReceived: 10,
      perfectStrikes: 20,
      vitalPointHits: 20,
      roundsWon: 2,
    });
    expect(calculatePerformanceScore(stats, 30)).toBeLessThanOrEqual(100);
  });

  it("is never negative", () => {
    const stats = makePlayerStats({
      wins: 0,
      losses: 1,
      hitsLanded: 0,
      misses: 10,
      totalDamageDealt: 0,
      totalDamageReceived: 150,
      perfectStrikes: 0,
      vitalPointHits: 0,
      roundsWon: 0,
    });
    expect(calculatePerformanceScore(stats, 200)).toBeGreaterThanOrEqual(0);
  });

  it("gives a decisive, accurate, dominant win an A or S", () => {
    const stats = makePlayerStats({
      hitsLanded: 18,
      misses: 2,
      totalDamageDealt: 260,
      totalDamageReceived: 90,
      perfectStrikes: 3,
      vitalPointHits: 3,
      roundsWon: 2,
    });
    const score = calculatePerformanceScore(stats, 60);
    expect(["S", "A"]).toContain(getPerformanceRating(score));
    expect(score).toBeGreaterThan(75);
  });

  it("gives a narrow win a middling score (A/B, not capped at 'always B')", () => {
    const stats = makePlayerStats({
      hitsLanded: 8,
      misses: 6,
      totalDamageDealt: 110,
      totalDamageReceived: 120,
      perfectStrikes: 0,
      vitalPointHits: 0,
      roundsWon: 2,
    });
    const score = calculatePerformanceScore(stats, 150);
    const rating = getPerformanceRating(score);
    expect(["A", "B", "C"]).toContain(rating);
    // Should not be pinned at exactly the old cap of 61.
    expect(score).not.toBe(61);
  });

  it("gives a lopsided defeat a C", () => {
    const stats = makePlayerStats({
      wins: 0,
      losses: 1,
      hitsLanded: 2,
      misses: 8,
      totalDamageDealt: 20,
      totalDamageReceived: 150,
      perfectStrikes: 0,
      vitalPointHits: 0,
      roundsWon: 0,
    });
    expect(getPerformanceRating(calculatePerformanceScore(stats, 200))).toBe(
      "C",
    );
  });

  it("rewards a flawless pace for fast finishes", () => {
    const stats = makePlayerStats();
    const fast = calculatePerformanceBreakdown(stats, 45);
    const medium = calculatePerformanceBreakdown(stats, 100);
    const slow = calculatePerformanceBreakdown(stats, 200);
    expect(fast.speed).toBeGreaterThan(medium.speed);
    expect(medium.speed).toBeGreaterThan(slow.speed);
  });
});

describe("matchStats - rating thresholds", () => {
  it("maps scores to S / A / B / C using the shared thresholds", () => {
    expect(getPerformanceRating(95)).toBe("S");
    expect(getPerformanceRating(90)).toBe("S");
    expect(getPerformanceRating(80)).toBe("A");
    expect(getPerformanceRating(75)).toBe("A");
    expect(getPerformanceRating(65)).toBe("B");
    expect(getPerformanceRating(60)).toBe("B");
    expect(getPerformanceRating(30)).toBe("C");
    expect(getPerformanceRating(0)).toBe("C");
  });
});

describe("matchStats - category breakdown", () => {
  it("normalises every category to 0-100", () => {
    const stats = makePlayerStats({
      hitsLanded: 30,
      misses: 0,
      totalDamageDealt: 500,
      totalDamageReceived: 0,
      perfectStrikes: 12,
      vitalPointHits: 12,
      techniques: ["a", "b", "c", "d", "e", "f"],
    });
    const score = calculatePerformanceScore(stats, 30);
    const scores = calculateCategoryScores(stats, score, 30);
    for (const value of Object.values(scores)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it("computes an effectiveness average (0-100)", () => {
    const scores = { offense: 80, defense: 60, technique: 70, efficiency: 90 };
    expect(calculateCombatEffectiveness(scores)).toBe(75);
  });

  it("rewards clean parries in defense", () => {
    const base = makePlayerStats({ totalDamageReceived: 40, perfectBlocks: 0 });
    const score = calculatePerformanceScore(base, 90);
    const withoutParries = calculateCategoryScores(base, score, 90);
    const withParries = calculateCategoryScores(
      makePlayerStats({ totalDamageReceived: 40, perfectBlocks: 4 }),
      score,
      90,
    );
    expect(withParries.defense).toBeGreaterThan(withoutParries.defense);
  });
});

describe("matchStats - buildMatchStatistics", () => {
  const p1 = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
  const p2 = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

  it("builds statistics from real fighter state (no placeholders)", () => {
    const stats = buildMatchStatistics({
      players: [
        {
          ...p1,
          hitsLanded: 4,
          misses: 1,
          totalDamageDealt: 77,
          totalDamageReceived: 33,
          vitalPointHits: 2,
          perfectStrikes: 1,
          criticalHits: 3,
          perfectBlocks: 2,
          techniquesUsed: ["tech_one", "tech_two", "tech_one"],
        },
        {
          ...p2,
          hitsLanded: 2,
          misses: 3,
          totalDamageDealt: 33,
          totalDamageReceived: 77,
          vitalPointHits: 1,
          perfectStrikes: 0,
          criticalHits: 1,
          techniquesUsed: ["ai_tech"],
        },
      ],
      roundsWon: { player1: 2, player2: 0 },
      roundsPlayed: 2,
      maxRounds: 3,
      durationSeconds: 63.4,
      winner: 0,
      timeRemaining: 0,
      totalMatches: 4,
      humanWinStreak: 2,
    });

    expect(stats.matchDuration).toBe(63);
    expect(stats.player1.totalDamageDealt).toBe(77);
    expect(stats.player1.totalDamageReceived).toBe(33);
    expect(stats.player1.hitsLanded).toBe(4);
    expect(stats.player1.misses).toBe(1);
    expect(stats.player1.vitalPointHits).toBe(2);
    expect(stats.player1.perfectStrikes).toBe(1);
    expect(stats.player1.criticalHits).toBe(3);
    expect(stats.player1.perfectBlocks).toBe(2);
    expect(stats.player1.techniques).toEqual([
      "tech_one",
      "tech_two",
      "tech_one",
    ]);
    expect(stats.player1.wins).toBe(1);
    expect(stats.player1.roundsWon).toBe(2);
    expect(stats.player2.losses).toBe(1);
    expect(stats.winner).toBe(0);
    expect(stats.roundsWon).toEqual({ player1: 2, player2: 0 });
    expect(stats.totalRounds).toBe(2);
    expect(stats.currentRound).toBe(2);
    expect(stats.maxRounds).toBe(3);
    expect(stats.totalMatches).toBe(4);
    expect(stats.consecutiveWins).toBe(2);
  });

  it("keeps player damage symmetric (dealt == opponent's taken)", () => {
    const stats = buildMatchStatistics({
      players: [
        { ...p1, totalDamageDealt: 88, totalDamageReceived: 42 },
        { ...p2, totalDamageDealt: 42, totalDamageReceived: 88 },
      ],
      roundsWon: { player1: 1, player2: 2 },
      roundsPlayed: 3,
      maxRounds: 3,
      durationSeconds: 140,
      winner: 1,
      timeRemaining: 0,
    });

    expect(stats.player1.totalDamageDealt).toBe(
      stats.player2.totalDamageReceived,
    );
    expect(stats.player1.totalDamageReceived).toBe(
      stats.player2.totalDamageDealt,
    );
    expect(stats.player1.losses).toBe(1);
    expect(stats.player2.wins).toBe(1);
  });

  it("exposes top-level fields consistent with player 1", () => {
    const stats = buildMatchStatistics({
      players: [
        {
          ...p1,
          totalDamageDealt: 60,
          totalDamageReceived: 25,
          criticalHits: 4,
          vitalPointHits: 3,
          perfectStrikes: 2,
          techniquesUsed: ["a", "b"],
        },
        p2,
      ],
      roundsWon: { player1: 2, player2: 1 },
      roundsPlayed: 3,
      maxRounds: 3,
      durationSeconds: 95,
      winner: 0,
      timeRemaining: 0,
    });

    expect(stats.totalDamageDealt).toBe(stats.player1.totalDamageDealt);
    expect(stats.totalDamageTaken).toBe(stats.player1.totalDamageReceived);
    expect(stats.criticalHits).toBe(4);
    expect(stats.vitalPointHits).toBe(3);
    expect(stats.perfectStrikes).toBe(2);
    expect(stats.techniquesUsed).toBe(2);
    expect(stats.finalScore.player1).toBe(
      calculatePerformanceScore(stats.player1, stats.matchDuration),
    );
  });

  it("grades the player's real performance (not the placeholder score 61)", () => {
    const dominant = buildMatchStatistics({
      players: [
        {
          ...p1,
          hitsLanded: 20,
          misses: 2,
          totalDamageDealt: 240,
          totalDamageReceived: 70,
          perfectStrikes: 4,
          vitalPointHits: 5,
        },
        p2,
      ],
      roundsWon: { player1: 2, player2: 0 },
      roundsPlayed: 2,
      maxRounds: 3,
      durationSeconds: 55,
      winner: 0,
      timeRemaining: 0,
    });
    const dominantScore = calculatePerformanceScore(
      dominant.player1,
      dominant.matchDuration,
    );
    expect(getPerformanceRating(dominantScore)).not.toBe("C");
    expect(dominantScore).toBeGreaterThan(75);
  });
});

describe("matchStats - perfect strike threshold", () => {
  it("is a sensible quality threshold (0-1)", () => {
    expect(PERFECT_STRIKE_QUALITY_THRESHOLD).toBeGreaterThan(0.5);
    expect(PERFECT_STRIKE_QUALITY_THRESHOLD).toBeLessThanOrEqual(0.9);
  });
});

describe("matchStats - uses real defaults for a fresh fighter", () => {
  it("does not fabricate stats for a player who never fought", () => {
    const fresh = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const stats = buildMatchStatistics({
      players: [fresh, createPlayerFromArchetype(PlayerArchetype.HACKER, 1)],
      roundsWon: { player1: 0, player2: 0 },
      roundsPlayed: 1,
      maxRounds: 3,
      durationSeconds: 0,
      winner: 0,
      timeRemaining: 180,
    });
    expect(stats.player1.totalDamageDealt).toBe(0);
    expect(stats.player1.hitsLanded).toBe(0);
    expect(stats.player1.criticalHits).toBe(0);
    expect(stats.player1.vitalPointHits).toBe(0);
    expect(stats.player1.perfectStrikes).toBe(0);
    expect(stats.player1.techniques).toEqual([]);
  });
});

// Narrow local type usage check so unused imports stay meaningful.
export type _PlayerStateRef = PlayerState;
