/**
 * Meta-progression subsystem - career profile, match history, XP levels.
 *
 * **Korean**: 메타 진행 시스템
 *
 * @module systems/progression
 * @category Progression
 * @korean 진행시스템
 */

export type {
  ArchetypeRecord,
  MatchProgressionInput,
  CareerStats,
  ProgressionProfile,
  MatchProgressionResult,
  MatchHistoryEntry,
} from "./types";
export { calculateMatchExperience, getLevelProgress, levelForExperience } from "./xp";
export {
  recordMatchInStore,
  subscribeProgression,
  getProgressionSnapshot,
  summarizeProfile,
} from "./store";
export type { ProgressionSummary } from "./store";
