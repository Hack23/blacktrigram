/**
 * Tests for the persistent career progression store.
 *
 * Covers XP curve, match recording, history cap, archetype records,
 * persistence/validation resilience, and the reactive store.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PlayerArchetype } from "@/types/common";
import {
  applyMatchToProfile,
  createEmptyProfile,
  loadProgressionProfile,
  PROGRESSION_STORAGE_KEY,
  recordMatchInStore,
  resetProgressionCache,
  sanitizeProfile,
  saveProgressionProfile,
  setProgressionStorage,
  summarizeProfile,
  subscribeProgression,
  type ProgressionStorage,
} from "./store";
import {
  calculateMatchExperience,
  getLevelProgress,
  levelForExperience,
  levelThreshold,
  MAX_PROGRESSION_LEVEL,
  XP_LOSS_BASE,
  XP_RATING_BONUS,
  XP_WIN_BASE,
} from "./xp";
import type { MatchProgressionInput } from "./types";

function makeInput(
  overrides: Partial<MatchProgressionInput> = {},
): MatchProgressionInput {
  return {
    playerWon: true,
    playerRounds: 2,
    opponentRounds: 0,
    durationSeconds: 90,
    score: 78,
    rating: "A",
    damageDealt: 140,
    damageTaken: 60,
    playerArchetype: PlayerArchetype.MUSA,
    opponentArchetype: PlayerArchetype.AMSALJA,
    difficulty: 3,
    ...overrides,
  };
}

function memoryStorage(): ProgressionStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe("xp - level curve", () => {
  it("starts at level 1 with zero experience", () => {
    expect(levelThreshold(1)).toBe(0);
    expect(levelForExperience(0)).toBe(1);
  });

  it("increases monotonically", () => {
    expect(levelThreshold(2)).toBeGreaterThan(levelThreshold(1));
    expect(levelThreshold(3)).toBeGreaterThan(levelThreshold(2));
  });

  it("maps experience to levels consistently", () => {
    expect(levelForExperience(levelThreshold(2) - 1)).toBe(1);
    expect(levelForExperience(levelThreshold(2))).toBe(2);
    expect(levelForExperience(levelThreshold(5))).toBe(5);
  });

  it("caps at the maximum level", () => {
    expect(levelForExperience(1_000_000)).toBe(MAX_PROGRESSION_LEVEL);
  });

  it("computes level progress percentages", () => {
    const progress = getLevelProgress(levelThreshold(2) + 10);
    expect(progress.level).toBe(2);
    expect(progress.experienceInLevel).toBe(10);
    expect(progress.percentToNextLevel).toBeGreaterThanOrEqual(0);
    expect(progress.percentToNextLevel).toBeLessThanOrEqual(100);
  });

  it("reports max-level progress cleanly", () => {
    const progress = getLevelProgress(levelThreshold(MAX_PROGRESSION_LEVEL));
    expect(progress.isMaxLevel).toBe(true);
    expect(progress.percentToNextLevel).toBe(100);
  });
});

describe("xp - match award", () => {
  it("awards more for a win than a loss", () => {
    const win = calculateMatchExperience(makeInput({ playerWon: true }));
    const loss = calculateMatchExperience(makeInput({ playerWon: false }));
    expect(win).toBeGreaterThan(loss);
  });

  it("includes the rating bonus", () => {
    const s = calculateMatchExperience(makeInput({ rating: "S" }));
    const c = calculateMatchExperience(makeInput({ rating: "C" }));
    expect(s - c).toBe(XP_RATING_BONUS.S - XP_RATING_BONUS.C);
  });

  it("scales with difficulty and rounds won", () => {
    const easy = calculateMatchExperience(makeInput({ difficulty: 1 }));
    const hard = calculateMatchExperience(makeInput({ difficulty: 5 }));
    expect(hard).toBeGreaterThan(easy);

    const sweep = calculateMatchExperience(makeInput({ playerRounds: 2 }));
    const close = calculateMatchExperience(makeInput({ playerRounds: 1 }));
    expect(sweep).toBeGreaterThan(close);
  });

  it("always returns a non-negative integer", () => {
    const xp = calculateMatchExperience(
      makeInput({ rating: "C", playerRounds: -1 }),
    );
    expect(Number.isInteger(xp)).toBe(true);
    expect(xp).toBeGreaterThanOrEqual(0);
    // A loss with no rounds still awards at least the loss base.
    expect(
      calculateMatchExperience(
        makeInput({ playerWon: false, rating: "C", playerRounds: 0 }),
      ),
    ).toBeGreaterThanOrEqual(XP_LOSS_BASE);
  });

  it("uses the documented win base for the simplest case", () => {
    const xp = calculateMatchExperience(
      makeInput({
        playerWon: true,
        rating: "C",
        playerRounds: 0,
        difficulty: 1,
      }),
    );
    expect(xp).toBe(XP_WIN_BASE);
  });
});

describe("store - applyMatchToProfile", () => {
  it("records a win: totals, streak, history, archetype", () => {
    const result = applyMatchToProfile(
      createEmptyProfile(),
      makeInput(),
      1_000,
    );

    expect(result.profile.stats.totalFights).toBe(1);
    expect(result.profile.stats.totalWins).toBe(1);
    expect(result.profile.stats.totalLosses).toBe(0);
    expect(result.profile.stats.currentWinStreak).toBe(1);
    expect(result.profile.stats.bestWinStreak).toBe(1);
    expect(result.profile.stats.bestCombatScore).toBe(78);
    expect(result.profile.stats.totalRoundsWon).toBe(2);
    expect(result.entry.outcome).toBe("win");
    expect(result.entry.rating).toBe("A");
    expect(result.profile.history[0]).toEqual(result.entry);
    expect(result.profile.archetypes[PlayerArchetype.MUSA]).toMatchObject({
      fights: 1,
      wins: 1,
      losses: 0,
      bestScore: 78,
    });
  });

  it("records a loss and resets the win streak", () => {
    let profile = createEmptyProfile();
    profile = applyMatchToProfile(profile, makeInput(), 1_000).profile;
    const result = applyMatchToProfile(
      profile,
      makeInput({
        playerWon: false,
        playerRounds: 0,
        opponentRounds: 2,
        rating: "C",
      }),
      2_000,
    );

    expect(result.profile.stats.totalFights).toBe(2);
    expect(result.profile.stats.totalWins).toBe(1);
    expect(result.profile.stats.totalLosses).toBe(1);
    expect(result.profile.stats.currentWinStreak).toBe(0);
    expect(result.profile.stats.bestWinStreak).toBe(1);
    expect(result.entry.outcome).toBe("loss");
    expect(result.profile.archetypes[PlayerArchetype.MUSA]).toMatchObject({
      fights: 2,
      wins: 1,
      losses: 1,
    });
  });

  it("tracks best streak across a win/loss sequence", () => {
    let profile = createEmptyProfile();
    for (let i = 0; i < 3; i++) {
      profile = applyMatchToProfile(profile, makeInput(), 1_000 + i).profile;
    }
    expect(profile.stats.currentWinStreak).toBe(3);
    expect(profile.stats.bestWinStreak).toBe(3);
    profile = applyMatchToProfile(
      profile,
      makeInput({ playerWon: false }),
      5_000,
    ).profile;
    expect(profile.stats.currentWinStreak).toBe(0);
    expect(profile.stats.bestWinStreak).toBe(3);
  });

  it("detects level-ups from accumulated experience", () => {
    let profile = createEmptyProfile();
    let leveled = false;
    for (let i = 0; i < 6; i++) {
      const result = applyMatchToProfile(profile, makeInput(), 1_000 + i);
      profile = result.profile;
      if (result.leveledUp) leveled = true;
    }
    expect(leveled).toBe(true);
    expect(levelForExperience(profile.stats.totalExperience)).toBeGreaterThan(
      1,
    );
  });

  it("keeps newest-first history and caps its length", () => {
    let profile = createEmptyProfile();
    for (let i = 0; i < 70; i++) {
      profile = applyMatchToProfile(profile, makeInput(), 1_000 + i).profile;
    }
    expect(profile.history.length).toBeLessThanOrEqual(50);
    expect(profile.history[0].timestamp).toBeGreaterThan(
      profile.history[1].timestamp,
    );
  });

  it("is pure: does not mutate the input profile", () => {
    const empty = createEmptyProfile();
    const snapshot = JSON.stringify(empty);
    applyMatchToProfile(empty, makeInput(), 1_000);
    expect(JSON.stringify(empty)).toBe(snapshot);
  });

  it("tracks per-archetype records independently", () => {
    let profile = createEmptyProfile();
    profile = applyMatchToProfile(profile, makeInput(), 1_000).profile;
    profile = applyMatchToProfile(
      profile,
      makeInput({ playerArchetype: PlayerArchetype.HACKER, score: 91 }),
      2_000,
    ).profile;
    expect(profile.archetypes[PlayerArchetype.MUSA]?.fights).toBe(1);
    expect(profile.archetypes[PlayerArchetype.HACKER]?.fights).toBe(1);
    expect(profile.archetypes[PlayerArchetype.HACKER]?.bestScore).toBe(91);
  });
});

describe("store - summary", () => {
  it("derives win rate, most used archetype, sorted records", () => {
    let profile = createEmptyProfile();
    profile = applyMatchToProfile(profile, makeInput(), 1_000).profile;
    profile = applyMatchToProfile(profile, makeInput(), 2_000).profile;
    profile = applyMatchToProfile(
      profile,
      makeInput({ playerWon: false, playerArchetype: PlayerArchetype.HACKER }),
      3_000,
    ).profile;

    const summary = summarizeProfile(profile);
    expect(summary.winRate).toBeCloseTo(2 / 3);
    expect(summary.mostUsedArchetype).toBe(PlayerArchetype.MUSA);
    expect(summary.archetypeRecords[0].fights).toBeGreaterThanOrEqual(
      summary.archetypeRecords[1].fights,
    );
    expect(summary.level).toBeGreaterThanOrEqual(1);
  });

  it("handles an empty profile", () => {
    const summary = summarizeProfile(createEmptyProfile());
    expect(summary.winRate).toBe(0);
    expect(summary.mostUsedArchetype).toBeNull();
    expect(summary.archetypeRecords).toEqual([]);
  });
});

describe("store - persistence and validation", () => {
  it("round-trips a profile through storage", () => {
    const storage = memoryStorage();
    const result = applyMatchToProfile(createEmptyProfile(), makeInput());
    expect(saveProgressionProfile(result.profile, storage)).toBe(true);
    const loaded = loadProgressionProfile(storage);
    expect(loaded.stats.totalFights).toBe(1);
    expect(loaded.history.length).toBe(1);
  });

  it("returns an empty profile when storage is empty", () => {
    const storage = memoryStorage();
    expect(loadProgressionProfile(storage).stats.totalFights).toBe(0);
  });

  it("survives corrupted JSON", () => {
    const storage = memoryStorage();
    storage.data.set(PROGRESSION_STORAGE_KEY, "{not valid json");
    expect(() => loadProgressionProfile(storage)).not.toThrow();
    expect(loadProgressionProfile(storage).stats.totalFights).toBe(0);
  });

  it("works with no storage available", () => {
    expect(loadProgressionProfile(null).stats.totalFights).toBe(0);
    expect(saveProgressionProfile(createEmptyProfile(), null)).toBe(false);
  });

  it("sanitizes malformed fields", () => {
    const sanitized = sanitizeProfile({
      stats: { totalFights: "many", totalWins: -4, totalExperience: NaN },
      history: [
        { id: 123, outcome: "weird", playerArchetype: "unknown" },
        {
          id: "ok",
          timestamp: 500,
          outcome: "win",
          playerArchetype: PlayerArchetype.MUSA,
          opponentArchetype: PlayerArchetype.AMSALJA,
          playerRounds: 2,
          opponentRounds: 0,
          durationSeconds: 70,
          rating: "Z",
          score: 999,
          damageDealt: 10,
          damageTaken: 5,
          xpEarned: 40,
        },
      ],
      archetypes: { not_an_archetype: { fights: 3 } },
    });
    expect(sanitized.stats.totalFights).toBe(0);
    expect(sanitized.stats.totalWins).toBe(0);
    expect(sanitized.stats.totalExperience).toBe(0);
    expect(sanitized.history).toHaveLength(1);
    expect(sanitized.history[0].rating).toBe("C");
    expect(sanitized.history[0].score).toBe(100);
    expect(Object.keys(sanitized.archetypes)).toHaveLength(0);
  });

  it("does not throw on arbitrary non-object payloads", () => {
    expect(sanitizeProfile(null).stats.totalFights).toBe(0);
    expect(sanitizeProfile("broken").stats.totalFights).toBe(0);
    expect(sanitizeProfile(42).stats.totalFights).toBe(0);
  });
});

describe("store - reactive store", () => {
  beforeEach(() => {
    setProgressionStorage(memoryStorage());
    resetProgressionCache();
  });

  afterEach(() => {
    setProgressionStorage(undefined);
    resetProgressionCache();
  });

  it("persists and notifies subscribers on recordMatchInStore", () => {
    let notifications = 0;
    const unsubscribe = subscribeProgression(() => {
      notifications += 1;
    });

    const result = recordMatchInStore(makeInput(), 1_000);
    expect(result.profile.stats.totalFights).toBe(1);
    expect(notifications).toBe(1);

    unsubscribe();
    recordMatchInStore(makeInput(), 2_000);
    expect(notifications).toBe(1);
  });

  it("accumulates across recordMatch calls", () => {
    recordMatchInStore(makeInput(), 1_000);
    const second = recordMatchInStore(
      makeInput({ playerWon: false }),
      2_000,
    );
    expect(second.profile.stats.totalFights).toBe(2);
    expect(second.profile.history).toHaveLength(2);
  });

  it("updates subscribers when storage is swapped", () => {
    let notifications = 0;
    subscribeProgression(() => {
      notifications += 1;
    });
    setProgressionStorage(memoryStorage());
    expect(notifications).toBe(1);
  });
});
