/**
 * @module systems/trigram
 * @category Trigram System
 */

export * from "./KoreanCulture";
export {
  KoreanTechniquesSystem,
  DARK_OPS_TECHNIQUES,
  TRIGRAM_TECHNIQUES,
  DARK_OPS_ARCHETYPE_BONUSES,
} from "./KoreanTechniques";
export { StanceManager } from "./StanceManager";

export { STANCE_ADVANTAGE_MULTIPLIER, TrigramCalculator, STANCE_COUNTER_MAP } from "./TrigramCalculator";
export { TRIGRAM_DATA, TRIGRAM_STANCES_ORDER } from "./types";
export type { StanceLaterality, TrigramTransitionCost } from "./types";

// Export modular techniques selectively to avoid conflicts
export {
  GAN_TECHNIQUES,
  GEON_TECHNIQUES,
  GON_TECHNIQUES,
  JIN_TECHNIQUES,
  LI_TECHNIQUES,
  SON_TECHNIQUES,
  TAE_TECHNIQUES,
} from "./techniques/index";
