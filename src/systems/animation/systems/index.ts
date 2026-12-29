/**
 * Runtime animation systems sub-package
 *
 * Facial expressions, head and body tracking, advanced joint movement helpers,
 * fall handling, and recovery visualizations.
 */

export {
  createDefaultFacialDamage,
  getExpressionFromCombatState,
} from "./FacialExpressions";

export {
  determineFallDirection,
  determineFallFromStance,
} from "./FallAnimations";

export {
  getHeadAngleRadians,
  isTurning,
  lockFacing,
  unlockFacing,
  updateFacingTowardOpponent,
} from "./BodyFacingSystem";

export type {
  KickHeight,
} from "./AdvancedJointMovements";

export * from "./MuscleActivation";
