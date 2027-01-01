/**
 * @module systems/combat
 * @category Combat System
 */

export type { MatchStatistics, CombatSystemInterface, CombatResult } from "./types";

export type { ShockPainEffect } from "./PainResponseSystem";
export { BalanceSystem } from "./BalanceSystem";
export type { BalancePlayerState } from "./BalanceSystem";
export * from "./painConsciousnessUtils";
export { DEFAULT_GRAPPLE_CONFIG, GrappleSystem } from "./GrappleSystem";
export * from "./LimbExposureSystem";

export {
  calculateCombatEffectiveness,
  calculateCategoryScores,
  calculatePerformanceScore,
  getPerformanceRating,
  buildMatchStatistics,
  PERFECT_STRIKE_QUALITY_THRESHOLD,
} from "./matchStats";
