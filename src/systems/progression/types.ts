/**
 * Meta-progression types - career record, match history, and experience.
 *
 * **Korean**: 메타 진행 데이터 (경력, 경기 기록, 경험치)
 *
 * Combat previously ended the moment the end screen closed: nothing was
 * remembered about how many fights the player had, who they fought, which
 * archetype they used, or how their skill developed between combats. These
 * types describe the persistent career profile that lives in `localStorage`
 * and is updated after every fight, so each combat now contributes to a
 * single continuous progression journey.
 *
 * @module systems/progression/types
 * @category Progression
 * @korean 진행타입
 */

import type { DifficultyTier } from "@/systems/ai/AdaptiveDifficulty";
import type { PerformanceRatingKey } from "@/types/constants";
import type { PlayerArchetype } from "@/types/common";

/**
 * Outcome of a single completed combat, recorded in the career history.
 *
 * **Korean**: 경기 결과
 */
export interface MatchHistoryEntry {
  /** Stable identifier for this recorded match */
  readonly id: string;
  /** When the match ended (epoch milliseconds) */
  readonly timestamp: number;
  /** Whether the human player (player 1) won the match */
  readonly outcome: "win" | "loss";
  /** Archetype the human player used */
  readonly playerArchetype: PlayerArchetype;
  /** Archetype the opponent used */
  readonly opponentArchetype: PlayerArchetype;
  /** Rounds won by the human player */
  readonly playerRounds: number;
  /** Rounds won by the opponent */
  readonly opponentRounds: number;
  /** Total match duration in seconds */
  readonly durationSeconds: number;
  /** Performance rating letter awarded for the match (S/A/B/C) */
  readonly rating: MatchRating;
  /** Numeric combat score (0-100) */
  readonly score: number;
  /** Damage dealt by the human player */
  readonly damageDealt: number;
  /** Damage taken by the human player */
  readonly damageTaken: number;
  /** Experience points earned from the match */
  readonly xpEarned: number;
}

/**
 * Performance rating letters, from strongest to weakest.
 */
export type MatchRating = PerformanceRatingKey;

/**
 * Aggregated per-archetype usage and effectiveness record.
 *
 * **Korean**: 원형별 사용 기록
 */
export interface ArchetypeRecord {
  /** Archetype this record describes */
  readonly archetype: PlayerArchetype;
  /** Fights played with this archetype */
  readonly fights: number;
  /** Wins achieved with this archetype */
  readonly wins: number;
  /** Losses suffered with this archetype */
  readonly losses: number;
  /** Experience points accumulated with this archetype */
  readonly experience: number;
  /** Rounds won with this archetype */
  readonly roundsWon: number;
  /** Rounds lost with this archetype */
  readonly roundsLost: number;
  /** Best combat score achieved with this archetype */
  readonly bestScore: number;
}

/**
 * Career totals accumulated across every fight.
 *
 * **Korean**: 경력 통계
 */
export interface CareerStats {
  /** Total fights played (wins + losses) */
  readonly totalFights: number;
  /** Total fight victories */
  readonly totalWins: number;
  /** Total fight defeats */
  readonly totalLosses: number;
  /** Current consecutive victory streak */
  readonly currentWinStreak: number;
  /** Longest consecutive victory streak ever achieved */
  readonly bestWinStreak: number;
  /** Cumulative experience points */
  readonly totalExperience: number;
  /** Cumulative rounds won */
  readonly totalRoundsWon: number;
  /** Cumulative rounds lost */
  readonly totalRoundsLost: number;
  /** Best combat score ever achieved */
  readonly bestCombatScore: number;
}

/**
 * Persistent career profile stored between sessions.
 *
 * **Korean**: 진행 프로필
 */
export interface ProgressionProfile {
  /** Schema version for forward-compatible migrations */
  readonly version: number;
  /** Career totals */
  readonly stats: CareerStats;
  /** Recent match history, newest first */
  readonly history: readonly MatchHistoryEntry[];
  /** Per-archetype usage records */
  readonly archetypes: Partial<Record<PlayerArchetype, ArchetypeRecord>>;
}

/**
 * Input used to derive experience, rating, and a history entry for a match.
 */
export interface MatchProgressionInput {
  /** Whether the human player won */
  readonly playerWon: boolean;
  /** Rounds won by the human player */
  readonly playerRounds: number;
  /** Rounds won by the opponent */
  readonly opponentRounds: number;
  /** Match duration in seconds */
  readonly durationSeconds: number;
  /** Combat score (0-100) for the human player */
  readonly score: number;
  /** Performance rating letter */
  readonly rating: MatchRating;
  /** Damage dealt by the human player */
  readonly damageDealt: number;
  /** Damage taken by the human player */
  readonly damageTaken: number;
  /** Archetype used by the human player */
  readonly playerArchetype: PlayerArchetype;
  /** Archetype used by the opponent */
  readonly opponentArchetype: PlayerArchetype;
  /** AI difficulty tier fought against */
  readonly difficulty: DifficultyTier;
}

/**
 * Result of recording a match into the progression profile.
 */
export interface MatchProgressionResult {
  /** The updated profile */
  readonly profile: ProgressionProfile;
  /** The newly created history entry */
  readonly entry: MatchHistoryEntry;
  /** Experience points earned from the match */
  readonly xpEarned: number;
  /** Lifetime experience total after the match */
  readonly totalExperience: number;
  /** Whether the player levelled up during this match */
  readonly leveledUp: boolean;
  /** Level before the match */
  readonly previousLevel: number;
  /** Level after the match */
  readonly level: number;
}
