/**
 * Experience points and level curve for career progression.
 *
 * **Korean**: 경험치 및 레벨 곡선
 *
 * Every completed fight grants experience derived from its outcome, the
 * awarded performance rating, the AI difficulty tier, and the rounds won.
 * Experience accumulates across matches into a single career level, so
 * consecutive fights are part of one continuous progression journey rather
 * than isolated encounters.
 *
 * @module systems/progression/xp
 * @category Progression
 * @korean 경험치
 */

import type { DifficultyTier } from "@/systems/ai/AdaptiveDifficulty";
import type { MatchProgressionInput } from "./types";

/** Maximum career level achievable (matches game-design level cap). */
export const MAX_PROGRESSION_LEVEL = 50;

/** Base experience for winning a fight. */
export const XP_WIN_BASE = 100;

/** Base experience for losing a fight (participation + learning). */
export const XP_LOSS_BASE = 40;

/** Extra experience per rating letter above C. */
export const XP_RATING_BONUS: Readonly<Record<"S" | "A" | "B" | "C", number>> = {
  S: 60,
  A: 40,
  B: 20,
  C: 0,
};

/** Extra experience per round won. */
export const XP_PER_ROUND_WON = 10;

/** Extra experience per difficulty tier above BEGINNER. */
export const XP_PER_DIFFICULTY_TIER = 15;

/**
 * Cumulative experience required to *reach* a given level.
 *
 * Level 1 starts at 0 XP; each level costs a bit more than the last so
 * early fights level the player quickly and later fights become milestones.
 *
 * @example
 * levelThreshold(1) === 0
 * levelThreshold(2) === 125
 * levelThreshold(3) === 300
 */
export function levelThreshold(level: number): number {
  const n = Math.max(1, Math.floor(level));
  const step = n - 1;
  return 100 * step + 25 * step * step;
}

/**
 * Level reached at a given cumulative experience total (capped at
 * {@link MAX_PROGRESSION_LEVEL}).
 */
export function levelForExperience(totalExperience: number): number {
  const xp = Math.max(0, Math.floor(totalExperience));
  let level = 1;
  while (
    level < MAX_PROGRESSION_LEVEL &&
    xp >= levelThreshold(level + 1)
  ) {
    level += 1;
  }
  return level;
}

/**
 * Progress towards the next level.
 */
export interface LevelProgress {
  /** Current level (1-50) */
  readonly level: number;
  /** Experience accumulated inside the current level */
  readonly experienceInLevel: number;
  /** Experience needed to advance from the current level */
  readonly experienceForNextLevel: number;
  /** Completion percentage (0-100) of the current level */
  readonly percentToNextLevel: number;
  /** Whether the level cap has been reached */
  readonly isMaxLevel: boolean;
}

/**
 * Calculate level progress for a cumulative experience total.
 */
export function getLevelProgress(totalExperience: number): LevelProgress {
  const xp = Math.max(0, Math.floor(totalExperience));
  const level = levelForExperience(xp);
  if (level >= MAX_PROGRESSION_LEVEL) {
    return {
      level,
      experienceInLevel: 0,
      experienceForNextLevel: 0,
      percentToNextLevel: 100,
      isMaxLevel: true,
    };
  }

  const currentFloor = levelThreshold(level);
  const nextFloor = levelThreshold(level + 1);
  const experienceForNextLevel = nextFloor - currentFloor;
  const experienceInLevel = Math.max(0, xp - currentFloor);
  const percentToNextLevel = Math.min(
    100,
    Math.round((experienceInLevel / experienceForNextLevel) * 100),
  );

  return {
    level,
    experienceInLevel,
    experienceForNextLevel,
    percentToNextLevel,
    isMaxLevel: false,
  };
}

/**
 * Experience awarded for a single completed match.
 *
 * Pure function of the match outcome, rating, rounds won, and difficulty.
 * Always a non-negative integer.
 */
export function calculateMatchExperience(input: MatchProgressionInput): number {
  const base = input.playerWon ? XP_WIN_BASE : XP_LOSS_BASE;
  const ratingBonus = XP_RATING_BONUS[input.rating] ?? 0;
  const roundsBonus = Math.max(0, input.playerRounds) * XP_PER_ROUND_WON;
  const difficultyBonus =
    Math.max(0, input.difficulty - 1) * XP_PER_DIFFICULTY_TIER;

  return Math.max(0, Math.round(base + ratingBonus + roundsBonus + difficultyBonus));
}

/**
 * Difficulty tier display label (for career screen / history rows).
 */
export function getDifficultyLabel(tier: DifficultyTier): {
  readonly korean: string;
  readonly english: string;
} {
  switch (tier) {
    case 1:
      return { korean: "초급", english: "Beginner" };
    case 2:
      return { korean: "견습", english: "Novice" };
    case 3:
      return { korean: "중급", english: "Intermediate" };
    case 4:
      return { korean: "상급", english: "Advanced" };
    case 5:
      return { korean: "달인", english: "Expert" };
    default:
      return { korean: "중급", english: "Intermediate" };
  }
}
