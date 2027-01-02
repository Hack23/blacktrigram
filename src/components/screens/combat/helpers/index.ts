/**
 * @module components/combat/helpers
 * @category Combat Utilities
 */

export { AnimationUpdater } from "./AnimationUpdater";
export type { AnimationUpdaterProps } from "./AnimationUpdater";
export {
  STANCE_INDEX_MAP,
  ANNOUNCEMENT_FADE_OUT_DELAY,
  calculateAccuracy,
  createMatchStatsResetUpdates,
  createRoundResetUpdates,
  getMatchWinner,
  incrementMatchScore,
  resolveTimeUpWinner,
} from "./combatHelpers";
export type { MatchScore } from "./combatHelpers";
