/**
 * Builder and pose utilities sub-package
 *
 * Fluent builders, keyframe helpers, phase applicators, and rig utilities
 * for constructing skeletal animations with integrated anatomy state.
 */

export {
  AnimationBuilder,
} from "./AnimationBuilder";

export * from "./MartialArtsAnimationBuilder";

export { KeyframeConfig } from "./KeyframeConfig";
export type { HandHighlightMode } from "./KeyframeConfig";
export {
  applyKeyframeToRig,
  getEasingFunction,
  getInterpolatedKeyframe,
  updateAnimation,
} from "./KeyframeInterpolation";

export {
  applyHandPoseToConfig,
  applyHandPoseToKeyframe,
} from "./HandPoseApplicator";
export type { HandPose } from "./HandPoseApplicator";

export {
  createInitialHandAnimationState,
  getHandPose,
  getTechniqueHandPose,
  updateHandAnimationState,
} from "./HandPoses";
export {
  selectHandPosePair,
} from "./HandPoseSelection";
export * from "./MartialArtsConstants";

export {
  DEFAULT_LEG_GEOMETRY,
  createHumanoidRig,
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "./SkeletonRig";
export type { LegGeometry } from "./SkeletonRig";
