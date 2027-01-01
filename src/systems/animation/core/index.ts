/**
 * Core animation sub-package
 *
 * Foundations for the animation system: types, priorities, transitions,
 * registries, hit timing, optimization, laterality, and stance mappings.
 */

export * from "./types";

export {
  canInterrupt,
} from "./AnimationPriority";

export {
  getStanceTransition,
  getValidTransitions,
  isTransitionAllowed,
  TRIGRAM_STANCES_ORDER,
} from "./AnimationTransitions";

export * from "./AnimationStateMachine";

export {
  ALL_ANIMATIONS,
  ANIMATION_REGISTRY,
  getAnimation,
  getAnimationByType,
  getAnimationDurationOrFallback,
  resolveTechniqueAnimation,
} from "./AnimationRegistry";

export {
  getAnimationHitTiming,
  getCurrentReachMultiplier,
  isWithinHitWindow,
} from "./AnimationHitTiming";

export {
  performanceMonitor,
} from "./AnimationOptimizations";

export {
  applyLaterality,
  mirrorAnimationKeyframe,
  mirrorBoneName,
  mirrorEuler,
  mirrorPosition,
} from "./LateralityTransform";

