/**
 * Builder and pose utilities sub-package
 *
 * Fluent builders, keyframe helpers, phase applicators, and rig utilities
 * for constructing skeletal animations with integrated anatomy state.
 */

export {
  AnimationBuilder,
  AnimationPatternHelpers,
  AnimationPresets,
  BoneRotationHelpers,
  KeyframeFactories,
} from "./AnimationBuilder";

export * from "./MartialArtsAnimationBuilder";

export { KeyframeConfig } from "./KeyframeConfig";
export type { HandHighlightMode } from "./KeyframeConfig";
export {
  applyKeyframeToRig,
  blendKeyframes,
  easeIn,
  easeInOut,
  easeLinear,
  easeOut,
  findSurroundingKeyframes,
  getEasingFunction,
  getInterpolatedKeyframe,
  interpolatePosition,
  interpolateRotation,
  updateAnimation,
} from "./KeyframeInterpolation";

export {
  applyHandPoseToConfig,
  applyHandPoseToKeyframe,
} from "./HandPoseApplicator";
export type { HandPose, HandSelection } from "./HandPoseApplicator";

export {
  applyKickPhaseToConfig,
  getKickPhase,
  getKneePhase,
} from "./KickPhaseApplicator";
export type {
  KickPhase,
  KickPhaseName,
  KneePhaseName,
  KickSide,
} from "./KickPhaseApplicator";

export {
  applyMartialPoseToConfig,
  applyMartialPoseToKeyframe,
  getMartialPose,
} from "./MartialPoseApplicator";
export type { MartialPose, MartialPoseName } from "./MartialPoseApplicator";

export {
  applyPunchPhaseToConfig,
  getPunchPhase,
  getElbowPhase,
} from "./PunchPhaseApplicator";
export type {
  PunchPhase,
  PunchPhaseName,
  ElbowPhaseName,
  PunchSide,
} from "./PunchPhaseApplicator";

export {
  TECHNIQUE_HAND_POSES,
  createInitialHandAnimationState,
  getHandPose,
  getTechniqueHandPose,
  updateHandAnimationState,
} from "./HandPoses";
export {
  getGuardHandPoses,
  selectHandPosePair,
} from "./HandPoseSelection";
export type {
  HandPoseSelection,
  HandPoseSelectionOptions,
} from "./HandPoseSelection";
export * from "./KoreanGuardPositions";
export * from "./MartialArtsConstants";

export {
  BONE_CHAINS,
  DEFAULT_LEG_GEOMETRY,
  JOINT_CONSTRAINTS,
  TORSO_CONSTRAINTS,
  applyJointConstraint,
  calculateHipRotationPowerModifier,
  createBone,
  createHandBones,
  createHumanoidRig,
  createHumanoidRigWithHands,
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getBoneWorldRotation,
  getLegGeometryForAttributes,
  resetBoneToRestPose,
  resetRigToRestPose,
} from "./SkeletonRig";
export type { LegGeometry } from "./SkeletonRig";
