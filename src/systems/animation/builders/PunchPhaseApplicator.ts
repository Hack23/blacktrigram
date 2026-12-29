/**
 * Punch Phase Application Utilities
 *
 * Applies punch/elbow phases from `PUNCH_PHASES` / `ELBOW_PHASES` to a
 * keyframe. Phases are authored in RIGHT-arm convention for the T-pose
 * SkeletonRig (arms along ±X at rest):
 * - Shoulder Y-negative swings the right arm forward (+Z); Z-negative
 *   lowers it, Z-positive raises it. Elbow flexion is Z-positive.
 * - Mirroring to the left arm negates Y and Z (sagittal mirror); the X
 *   roll keeps its sign because the left upper arm points along -X.
 * - Torso Yaw: negative Y drives the RIGHT side forward. Left punches
 *   negate spine/pelvis Y so the left_ip side drives forward instead.
 *
 * The previous applicator mirrored the wrong axes (it treated phases
 * as left-authored and flipped the punching arm backward — FK audit
 * measured the striking hand BEHIND the fighter at peak extension).
 *
 * @module systems/animation/PunchPhaseApplicator
 * @korean 주먹단계적용기
 */

import { BoneName } from "@/types/skeletal";
import type { HandHighlightMode, KeyframeConfig } from "./KeyframeConfig";
import { ELBOW_PHASES, PUNCH_PHASES } from "./MartialArtsConstants";

/**
 * Phase shape shared by punch and elbow phases (right-side authored).
 * `opposite*` fields, when present, are LEFT-arm values (the hikite /
 * guard arm while the right arm strikes).
 */
export interface PunchPhase {
  readonly shoulder: readonly [number, number, number];
  readonly elbow: readonly [number, number, number];
  readonly wrist?: readonly [number, number, number];
  readonly spineY?: number;
  readonly pelvisY?: number;
  readonly oppositeShoulder?: readonly [number, number, number];
  readonly oppositeElbow?: readonly [number, number, number];
  readonly oppositeWrist?: readonly [number, number, number];
}

/** Phase name keys */
export type PunchPhaseName = keyof typeof PUNCH_PHASES;

/** Elbow phase name keys */
export type ElbowPhaseName = keyof typeof ELBOW_PHASES;

/** Punch hand side */
export type PunchSide = "left" | "right";

type Vec3 = readonly [number, number, number];

/** Sagittal mirror for a left-side bone rotation: (x, -y, -z). */
function mirror(v: Vec3): Vec3 {
  return [v[0], -v[1], -v[2]];
}

/**
 * Apply a punch/elbow phase to a KeyframeConfig.
 *
 * @param kf - KeyframeConfig to apply phase to
 * @param phase - Phase data (right-authored)
 * @param hand - Striking hand ("left" | "right", default right)
 * @param options - Wrist/spine inclusion and anatomy (hand pose) options
 */
export function applyPunchPhaseToConfig(
  kf: KeyframeConfig,
  phase: PunchPhase,
  hand: PunchSide = "right",
  options: {
    readonly includeWrist?: boolean;
    readonly includeSpineMiddle?: boolean;
    readonly includeOppositeArm?: boolean;
    readonly handPose?: string;
    readonly handHighlightMode?: HandHighlightMode;
    readonly oppositeHandPose?: string;
  } = {},
): void {
  const {
    includeWrist = false,
    includeSpineMiddle = false,
    includeOppositeArm = true,
    handPose,
    handHighlightMode,
    oppositeHandPose,
  } = options;

  const isRight = hand === "right";
  const shoulderBone = isRight ? BoneName.SHOULDER_R : BoneName.SHOULDER_L;
  const elbowBone = isRight ? BoneName.ELBOW_R : BoneName.ELBOW_L;
  const wristBone = isRight ? BoneName.WRIST_R : BoneName.WRIST_L;
  const oppositeShoulderBone = isRight
    ? BoneName.SHOULDER_L
    : BoneName.SHOULDER_R;
  const oppositeElbowBone = isRight ? BoneName.ELBOW_L : BoneName.ELBOW_R;
  const oppositeWristBone = isRight ? BoneName.WRIST_L : BoneName.WRIST_R;

  // Phases are right-authored: mirror only when striking with the left.
  const m = (v: Vec3): Vec3 => (isRight ? v : mirror(v));

  const [sx, sy, sz] = m(phase.shoulder);
  kf.rotate(shoulderBone, sx, sy, sz);
  const [ex, ey, ez] = m(phase.elbow);
  kf.rotate(elbowBone, ex, ey, ez);
  if (includeWrist && phase.wrist) {
    const [wx, wy, wz] = m(phase.wrist);
    kf.rotate(wristBone, wx, wy, wz);
  }

  // Opposite (hikite/guard) arm: authored as LEFT-arm values. Striking
  // right keeps them verbatim; striking left mirrors them onto the right.
  if (includeOppositeArm) {
    const om = (v: Vec3): Vec3 => (isRight ? v : mirror(v));
    if (phase.oppositeShoulder) {
      const [x, y, z] = om(phase.oppositeShoulder);
      kf.rotate(oppositeShoulderBone, x, y, z);
    }
    if (phase.oppositeElbow) {
      const [x, y, z] = om(phase.oppositeElbow);
      kf.rotate(oppositeElbowBone, x, y, z);
    }
    if (includeWrist && phase.oppositeWrist) {
      const [x, y, z] = om(phase.oppositeWrist);
      kf.rotate(oppositeWristBone, x, y, z);
    }
  }

  // Torso yaw: authored negative-Y = right side forward. Left strikes
  // negate so the left side drives forward instead. Spine middle
  // carries a reduced share so a phase's spineY is the TOTAL upper-
  // spine contribution budget, not a per-bone stack.
  const yawFlip = isRight ? 1 : -1;
  if (phase.spineY !== undefined) {
    kf.rotate(BoneName.SPINE_UPPER, 0, phase.spineY * yawFlip, 0);
    if (includeSpineMiddle) {
      kf.rotate(BoneName.SPINE_MIDDLE, 0, phase.spineY * 0.7 * yawFlip, 0);
    }
  }
  if (phase.pelvisY !== undefined) {
    kf.rotate(BoneName.PELVIS, 0, phase.pelvisY * yawFlip, 0);
  }

  if (handPose) {
    if (isRight) kf.setRightHandPose(handPose, handHighlightMode);
    else kf.setLeftHandPose(handPose, handHighlightMode);
  }
  if (oppositeHandPose) {
    if (isRight) kf.setLeftHandPose(oppositeHandPose);
    else kf.setRightHandPose(oppositeHandPose);
  }
}

/**
 * Get a punch phase by name
 *
 * @param phaseName - Name of the phase from PUNCH_PHASES
 * @returns The punch phase data
 */
export function getPunchPhase(phaseName: PunchPhaseName): PunchPhase {
  return PUNCH_PHASES[phaseName];
}

/**
 * Get an elbow phase by name
 *
 * @param phaseName - Name of the phase from ELBOW_PHASES
 * @returns The elbow phase data
 */
export function getElbowPhase(phaseName: ElbowPhaseName): PunchPhase {
  return ELBOW_PHASES[phaseName];
}
