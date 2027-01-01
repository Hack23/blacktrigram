/**
 * @module systems/ai
 * @category AI Systems
 * AI combat systems for Korean martial arts
 */

export * from "./AIPersonality";
export { getNextComboTechnique, AIComboSystem } from "./ComboSystem";
export { DifficultyTier, AdaptiveDifficulty, interpolateDifficultyParameters } from "./AdaptiveDifficulty";
export type { DifficultyParameters } from "./AdaptiveDifficulty";
export { AIDecisionTree, AIActionType } from "./DecisionTree";
export type { AIDecision, CombatContext, VulnerabilityContext } from "./DecisionTree";
export * from "./seededRandom";

export { getSignatureMove, shouldExecuteSignatureMove, enforceArchetypeBehavior } from "./ArchetypeEnforcer";
