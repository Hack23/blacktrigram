/**
 * Match statistics analysis - performance score, rating, breakdown, and
 * builder.
 *
 * **Korean**: 경기 통계 분석 (성능 점수, 등급, 세부 분석)
 *
 * Single source of truth for how a match is graded and summarised:
 *  - the end-screen rating, breakdown, and career progression all agree;
 *  - every value is derived from the fighters' real tracked statistics
 *    instead of hard-coded placeholders;
 *  - the rating scale is calibrated so all four bands (S/A/B/C) are
 *    genuinely reachable in normal play.
 *
 * Previously the end screen had two independent, mutually inconsistent
 * formulas (one for the rating letter, one for the category breakdown),
 * both computed from static placeholder stats, so the rating was almost
 * always "B" and the numbers disagreed between screens.
 *
 * @module systems/combat/matchStats
 * @category Combat Statistics
 * @korean 경기통계분석
 */

import {
  PERFORMANCE_RATING_THRESHOLDS,
  type PerformanceRatingKey,
} from "@/types/constants";
import type { PlayerMatchStats, PlayerState } from "../player";
import type { MatchStatistics } from "./types";

/**
 * Minimum vital-point quality (0-1) for a landed vital strike to count as
 * a "Perfect Strike" (완벽한 타격).
 *
 * Measured against the real strike geometry of every technique × archetype:
 * landed vital hits (rolled `quality > 0.02`) are the rare, accurate ones;
 * this threshold selects the cleanest third of those, so perfect strikes
 * are a meaningful subset of vital hits rather than a synonym for critical
 * hits (the previous, incorrect definition).
 */
export const PERFECT_STRIKE_QUALITY_THRESHOLD = 0.7;

/**
 * Numeric scores for the four performance categories (each 0-100).
 */
export interface PerformanceCategoryScores {
  readonly offense: number;
  readonly defense: number;
  readonly technique: number;
  readonly efficiency: number;
}

/**
 * Weighted score breakdown for a single player's match performance.
 *
 * `total` is the sum of the weighted components, capped at 100.
 */
export interface PerformanceScoreBreakdown {
  /** Hit accuracy contribution (0-20) */
  readonly accuracy: number;
  /** Damage differential contribution (0-25) */
  readonly damage: number;
  /** Precision (perfect + vital strikes) contribution (0-25) */
  readonly precision: number;
  /** Fight tempo contribution (0-10) */
  readonly speed: number;
  /** Victory / rounds won contribution (0-20) */
  readonly result: number;
  /** Overall combat score (0-100) */
  readonly total: number;
}

/**
 * Maximum points contributed by each scoring component (sum = 100).
 */
export const PERFORMANCE_SCORE_WEIGHTS = {
  accuracy: 20,
  damage: 25,
  precision: 25,
  speed: 10,
  result: 20,
} as const;

/**
 * Damage ratio (damage dealt ÷ damage taken) that earns full damage marks.
 */
const MAX_DAMAGE_RATIO_FOR_SCORE = 2.5;

/**
 * Precision points per event. A perfect strike is a dead-on vital strike,
 * so it is worth more than a regular vital hit.
 */
const PRECISION_PERFECT_STRIKE_POINTS = 4;
const PRECISION_VITAL_HIT_POINTS = 3;

/**
 * Accuracy (0-1) from a player's match stats.
 *
 * Uses `hitsLanded / (hitsLanded + misses)` when the player threw at least
 * one strike. Legacy fixtures without miss tracking fall back to 100% when
 * the player landed hits and 0% when they never attacked.
 */
export function calculateHitAccuracy(stats: PlayerMatchStats): number {
  const hits = stats.hitsLanded ?? 0;
  const misses = stats.misses ?? 0;
  const attempts = hits + misses;
  if (attempts > 0) {
    return hits / attempts;
  }
  return hits > 0 ? 1 : 0;
}

/**
 * Ratio of damage dealt to damage taken, bounded for scoring purposes.
 * A flawless fight (no damage taken) is worth the full scoring ratio.
 */
export function calculateDamageRatio(stats: PlayerMatchStats): number {
  const dealt = stats.totalDamageDealt ?? 0;
  const taken = stats.totalDamageReceived ?? 0;
  if (taken > 0) {
    return dealt / taken;
  }
  return dealt > 0 ? MAX_DAMAGE_RATIO_FOR_SCORE : 0;
}

/**
 * Calculate the weighted performance score breakdown for a player.
 *
 * Calibration examples (all real reachable match outcomes):
 *  - flawless 2-0 win, ~55s, 90% accuracy, 3:1 damage, 3 perfect strikes: S
 *  - dominant 2-0 win, ~70s, 85% accuracy, 2:1 damage: A
 *  - narrow 2-1 win, ~120s, 75% accuracy: B
 *  - loss: C (unless the player was outstanding and lost narrowly → B)
 *
 * @param stats - The player's match statistics
 * @param matchDurationSeconds - Match duration in seconds
 */
export function calculatePerformanceBreakdown(
  stats: PlayerMatchStats,
  matchDurationSeconds: number,
): PerformanceScoreBreakdown {
  const accuracy =
    calculateHitAccuracy(stats) * PERFORMANCE_SCORE_WEIGHTS.accuracy;

  const damageRatio = calculateDamageRatio(stats);
  const damage =
    Math.min(damageRatio / MAX_DAMAGE_RATIO_FOR_SCORE, 1) *
    PERFORMANCE_SCORE_WEIGHTS.damage;

  const precisionRaw =
    (stats.perfectStrikes ?? 0) * PRECISION_PERFECT_STRIKE_POINTS +
    (stats.vitalPointHits ?? 0) * PRECISION_VITAL_HIT_POINTS;
  const precision = Math.min(
    precisionRaw,
    PERFORMANCE_SCORE_WEIGHTS.precision,
  );

  const duration = Math.max(0, matchDurationSeconds);
  const speed =
    duration <= 0 || duration < 75
      ? PERFORMANCE_SCORE_WEIGHTS.speed
      : duration < 150
        ? PERFORMANCE_SCORE_WEIGHTS.speed * 0.7
        : PERFORMANCE_SCORE_WEIGHTS.speed * 0.4;

  const wins = stats.wins ?? 0;
  const roundsWon = stats.roundsWon ?? (wins > 0 ? 2 : 0);
  const result = wins > 0
    ? Math.min(
        PERFORMANCE_SCORE_WEIGHTS.result,
        10 + roundsWon * 3,
      )
    : 0;

  const total = Math.min(
    Math.round(accuracy + damage + precision + speed + result),
    100,
  );

  return { accuracy, damage, precision, speed, result, total };
}

/**
 * Overall combat score (0-100) for a player.
 */
export function calculatePerformanceScore(
  stats: PlayerMatchStats,
  matchDurationSeconds: number,
): number {
  return calculatePerformanceBreakdown(stats, matchDurationSeconds).total;
}

/**
 * Convert a numeric score (0-100) to a rating letter using the shared
 * threshold table.
 */
export function getPerformanceRating(score: number): PerformanceRatingKey {
  if (score >= PERFORMANCE_RATING_THRESHOLDS.S.minScore) return "S";
  if (score >= PERFORMANCE_RATING_THRESHOLDS.A.minScore) return "A";
  if (score >= PERFORMANCE_RATING_THRESHOLDS.B.minScore) return "B";
  return "C";
}

/**
 * Category-level performance scores used by the detailed breakdown.
 *
 * Every category is normalised to the player's own match data so that
 * outstanding play reads near 100% and poor play reads low, regardless of
 * how long the fight lasted.
 */
export function calculateCategoryScores(
  stats: PlayerMatchStats,
  score: number,
  matchDurationSeconds: number,
): PerformanceCategoryScores {
  const accuracy01 = calculateHitAccuracy(stats);
  const hits = stats.hitsLanded ?? 0;

  // Offense: accuracy blended with damage output (150 damage ≈ full marks).
  const damageOutput = Math.min((stats.totalDamageDealt ?? 0) / 150, 1) * 100;
  const offense = clampPercent(accuracy01 * 60 + damageOutput * 0.4);

  // Defense: damage avoided, plus clean parries.
  const taken = stats.totalDamageReceived ?? 0;
  const parryBonus = Math.min(25, (stats.perfectBlocks ?? 0) * 5);
  const defense =
    taken === 0 ? 100 : clampPercent(100 - Math.min(75, taken / 3) + parryBonus);

  // Technique: shares of landed hits that were perfect/vital, plus variety.
  const uniqueTechniques = new Set(stats.techniques ?? []).size;
  const precisionShare =
    hits > 0
      ? ((stats.perfectStrikes ?? 0) * 2 + (stats.vitalPointHits ?? 0) * 2.5) /
        hits
      : 0;
  const varietyBonus = Math.min(20, uniqueTechniques * 4);
  const technique = clampPercent(precisionShare * 80 + varietyBonus);

  // Efficiency: the overall combat score, rewarded for decisive pace.
  const paceBonus =
    matchDurationSeconds <= 0
      ? 0
      : Math.max(0, Math.min(20, (180 - matchDurationSeconds) / 9));
  const efficiency = clampPercent(score * 0.85 + paceBonus);

  return { offense, defense, technique, efficiency };
}

/**
 * Overall effectiveness (0-100) shown on the breakdown summary card.
 */
export function calculateCombatEffectiveness(
  scores: PerformanceCategoryScores,
): number {
  return Math.round(
    (scores.offense + scores.defense + scores.technique + scores.efficiency) /
      4,
  );
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Input required to build real match statistics from engine state.
 */
export interface MatchStatisticsInput {
  /** Final state of both fighters (cumulative match statistics on board) */
  readonly players: readonly [PlayerState, PlayerState];
  /** Rounds won by each side */
  readonly roundsWon: { readonly player1: number; readonly player2: number };
  /** Number of rounds actually played */
  readonly roundsPlayed: number;
  /** Maximum rounds configured for the match */
  readonly maxRounds: number;
  /** Total match duration in seconds */
  readonly durationSeconds: number;
  /** Winner index (0 = player 1 / human, 1 = player 2 / AI) */
  readonly winner: 0 | 1;
  /** Remaining round time (seconds) when the match ended */
  readonly timeRemaining?: number;
  /** Lifetime matches played including this one (career) */
  readonly totalMatches?: number;
  /** Human player's current career win streak including this match */
  readonly humanWinStreak?: number;
  /** Opponent's win streak (AI has no career streak → 0) */
  readonly opponentWinStreak?: number;
}

/**
 * Build a player's match statistics from their live engine state.
 */
export function createPlayerMatchStats(
  player: PlayerState,
  options: {
    readonly isWinner: boolean;
    readonly roundsWon: number;
    readonly matchDurationSeconds: number;
    readonly consecutiveWins: number;
    readonly techniques?: readonly string[];
  },
): PlayerMatchStats {
  return {
    wins: options.isWinner ? 1 : 0,
    losses: options.isWinner ? 0 : 1,
    hitsTaken: player.hitsTaken ?? 0,
    hitsLanded: player.hitsLanded ?? 0,
    totalDamageDealt: player.totalDamageDealt ?? 0,
    totalDamageReceived: player.totalDamageReceived ?? 0,
    techniques: [...(options.techniques ?? player.techniquesUsed ?? [])],
    perfectStrikes: player.perfectStrikes ?? 0,
    vitalPointHits: player.vitalPointHits ?? 0,
    consecutiveWins: options.consecutiveWins,
    matchDuration: options.matchDurationSeconds,
    misses: player.misses ?? 0,
    criticalHits: player.criticalHits ?? 0,
    perfectBlocks: player.perfectBlocks ?? 0,
    maxCombo: player.maxCombo ?? 0,
    combosExecuted: player.combosExecuted ?? 0,
    roundsWon: options.roundsWon,
  };
}

/**
 * Build complete, internally consistent match statistics from the final
 * engine state of both fighters.
 *
 * Consistency guarantees (the exact inconsistencies visible in the old
 * placeholder end screen are impossible here):
 *  - each player's damage dealt equals the opponent's damage taken because
 *    both are produced by the same engine resolution;
 *  - the top-level fields summarise the human player (player 1), matching
 *    `player1` row-for-row (so the rating card's "Perfect" and the details'
 *    "Player 1 Perfect Strikes" always show the same number);
 *  - `finalScore` is each fighter's graded combat score (0-100) and
 *    `roundsWon` is the round tally, so the two are never confused.
 */
export function buildMatchStatistics(
  input: MatchStatisticsInput,
): MatchStatistics {
  const [player1State, player2State] = input.players;
  const duration = Math.max(0, Math.round(input.durationSeconds));
  const player1Won = input.winner === 0;

  const player1 = createPlayerMatchStats(player1State, {
    isWinner: player1Won,
    roundsWon: input.roundsWon.player1,
    matchDurationSeconds: duration,
    consecutiveWins: player1Won ? (input.humanWinStreak ?? 1) : 0,
  });
  const player2 = createPlayerMatchStats(player2State, {
    isWinner: !player1Won,
    roundsWon: input.roundsWon.player2,
    matchDurationSeconds: duration,
    consecutiveWins: input.opponentWinStreak ?? 0,
  });

  return {
    totalDamageDealt: player1.totalDamageDealt,
    totalDamageTaken: player1.totalDamageReceived,
    criticalHits: player1.criticalHits ?? 0,
    vitalPointHits: player1.vitalPointHits,
    techniquesUsed: player1.techniques.length,
    perfectStrikes: player1.perfectStrikes,
    consecutiveWins: player1.consecutiveWins,
    matchDuration: duration,
    totalMatches: input.totalMatches ?? 1,
    maxRounds: input.maxRounds,
    winner: input.winner,
    totalRounds: input.roundsPlayed,
    currentRound: input.roundsPlayed,
    timeRemaining: Math.max(0, Math.round(input.timeRemaining ?? 0)),
    combatEvents: [],
    finalScore: {
      player1: calculatePerformanceScore(player1, duration),
      player2: calculatePerformanceScore(player2, duration),
    },
    roundsWon: {
      player1: input.roundsWon.player1,
      player2: input.roundsWon.player2,
    },
    player1,
    player2,
  };
}
