/**
 * Custom React hooks for Black Trigram (흑괘)
 *
 * Provides reusable hooks for combat mechanics, animations, input handling,
 * layout management, and performance optimization.
 *
 * @module hooks
 * @category Hooks
 */

export * from "./useActionFeedback";
export * from "./useBalanceAnimations";
export * from "./useCombatInputRouter";
export * from "./useCombatTimer";
export { useHUDLayout } from "./useHUDLayout";
export * from "./useHandPoseTransitions";
export * from "./useKeyboardControls";
export * from "./useMatchCountdown";
export * from "./useMuscleActivation";
export * from "./usePlayerAnimation";
export * from "./usePrefersReducedMotion";

export * from "./useRoundTransition";
export * from "./useSkeletalAnimation";
export { useTechniqueSelection } from "./useTechniqueSelection";

export * from "./useTouchControls";
export * from "./useWebGLContextLossHandler";
export * from "./useWindowSize";
export * from "./useStreamedTexture";
