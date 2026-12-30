/**
 * Where each stance guard puts its feet.
 *
 * Idle guards, steps and side switches share this placement, so a fighter
 * always lands exactly in the guard they left.
 *
 * The placement is derived from the guard pose's own biomechanics instead of
 * a schematic formula:
 * - `stanceWidth` / `stanceDepth` are the authored foot spacing in meters
 *   (total distance between the feet), so half of each puts a foot down.
 * - `pelvisHeight` is the authored vertical drop in meters and is applied in
 *   full: a deep horse stance (주춤서기, Juchum Seogi) must sit low with bent
 *   knees, not stand tall on straight, splayed legs.
 * - Weight distribution commits the pelvis over the weighted foot — forward
 *   over the front foot (앞서기), back over the rear foot (뒷발서기) — instead
 *   of hovering midway between the feet.
 * - A raised leg in the pose (손 Son's 학다리서기, Hakdari Seogi crane leg)
 *   stays raised, tucked under its knee, with the pelvis over the standing
 *   leg. Attack clips use {@link getGroundedGuardFootPlacement} instead:
 *   strikes are thrown from two planted feet even in Taekyon — the cocked
 *   leg comes down as a light trailing ready foot for the technique's
 *   duration, and the crane only returns at the settle keyframes.
 *
 * @module systems/animation/catalogs/GuardFootPlacement
 * @category Animation
 * @korean 방어자세발위치
 */

import type { StanceGuardPose } from "@/types/skeletal";
import {
  DEFAULT_LEG_GEOMETRY,
  GROUND_FOOT_Y,
  type LegGeometry,
  type LegTargets,
} from "../builders/SkeletonRig";

/**
 * These measurements describe the default leg the IK actually solves
 * against (`DEFAULT_LEG_GEOMETRY`), read from it so they can never drift
 * away from the rig again: the old hard-coded 1.1 m pelvis / 1.04 m reach
 * were written for the previous over-long skeleton and let guards request
 * targets the leg could not reach, so IK clamped them and feet slid.
 */
const HIP_HALF_WIDTH = DEFAULT_LEG_GEOMETRY.hipHalfWidth;
/** Rest pelvis height of the rig; offsets are relative to it. */
const REST_PELVIS_Y = DEFAULT_LEG_GEOMETRY.pelvisRestY;
/** Hip joint drop below the pelvis origin in the rig's bind pose. */
const HIP_DROP = DEFAULT_LEG_GEOMETRY.hipDrop;
/** Soft ready base matching `DEFAULT_GUARD_POSE`: knees bent, never locked. */
const GUARD_PELVIS_Y = -0.03;
/** Leg reach with the knee still softly bent (~5° shy of straight). */
const MAX_LEG_REACH = (geometry: LegGeometry) => (geometry.l1 + geometry.l2) * 0.95;
const MAX_REACH = MAX_LEG_REACH(DEFAULT_LEG_GEOMETRY);
/** Foot yaw clamp (radians) so toes-out never winds past a natural stance. */
const MAX_FOOT_YAW = 0.6;
/** A leg flexed past these pose angles is a raised (chambered/crane) leg. */
const RAISED_HIP_FLEXION = 1.0;
const RAISED_KNEE_FLEXION = 1.8;
/**
 * Tucked foot height/forward reach of a raised leg, in meters. Kept well
 * outside the leg solver's minimum reach so the tucked foot still tracks its
 * target while a step carries the body past it.
 */
const RAISED_FOOT_Y = 0.38;
const RAISED_FOOT_Z = 0.24;
/**
 * Lateral weight shift over the standing leg in a crane stance.
 *
 * Floored at 8 cm so the pelvis visibly commits over the support foot even
 * on the narrowest hips; the proportional term alone shrank the shift to
 * 4.5 cm once the hip joints moved to their anatomical spacing.
 */
const craneShift = (sign: -1 | 1): number =>
  sign * Math.max(0.08, HIP_HALF_WIDTH * 0.75);

type Vec3 = LegTargets["leftFoot"];

/**
 * Locomotion envelope for gaits: a fighter cannot walk or run while holding
 * the deepest/widest guard geometry verbatim — 곤 Gon's 1.35 m horse stance
 * would split-step at every stride and its pelvis drop (-0.51 m) overreaches
 * the leg solver mid-swing. Gaits therefore clamp the guard placement to a
 * traveling envelope: deep guards rise to a walking crouch, extreme widths
 * narrow, and the narrowest guard (간 Gan) widens to a stable traveling base.
 * Steps and idles still use the verbatim guard placement.
 */
const GAIT_MAX_HALF_WIDTH = 0.36;
const GAIT_MIN_HALF_WIDTH = 0.13;
const GAIT_MAX_HALF_DEPTH = 0.3;
const GAIT_MIN_PELVIS_Y = -0.28;

/** Guard placement clamped to the locomotion envelope (see above). */
export function getGaitFootPlacement(
  pose: StanceGuardPose,
  sink = 0,
): LegTargets {
  const full = getGuardFootPlacement(pose, sink);
  const clampFoot = (foot: Vec3): Vec3 => [
    Math.sign(foot[0]) *
      clamp(Math.abs(foot[0]), GAIT_MIN_HALF_WIDTH, GAIT_MAX_HALF_WIDTH),
    foot[1],
    clamp(foot[2], -GAIT_MAX_HALF_DEPTH, GAIT_MAX_HALF_DEPTH),
  ];
  return {
    ...full,
    pelvisOffset: [
      full.pelvisOffset[0],
      Math.max(full.pelvisOffset[1], GAIT_MIN_PELVIS_Y),
      clamp(full.pelvisOffset[2], -GAIT_MAX_HALF_DEPTH, GAIT_MAX_HALF_DEPTH),
    ],
    leftFoot: clampFoot(full.leftFoot),
    rightFoot: clampFoot(full.rightFoot),
  };
}

/** Share of weight on the front foot when a pose gives only the coarse enum. */
const WEIGHT_FRONT_SHARE: Readonly<Record<StanceGuardPose["weight"], number>> = {
  forward: 0.65,
  neutral: 0.5,
  back: 0.35,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const isRaisedLeg = (leg: StanceGuardPose["leftLeg"]): boolean =>
  leg.hip.x >= RAISED_HIP_FLEXION && leg.knee.x >= RAISED_KNEE_FLEXION;

/** Hip-to-foot distance for a planted foot, approximated without pelvis tilt. */
function legReach(
  foot: Vec3,
  pelvis: readonly [number, number, number],
  sideSign: -1 | 1,
): number {
  const dx = foot[0] - (pelvis[0] + sideSign * HIP_HALF_WIDTH);
  const dy = REST_PELVIS_Y + pelvis[1] - HIP_DROP - foot[1];
  const dz = foot[2] - pelvis[2];
  return Math.hypot(dx, dy, dz);
}

/**
 * Resolve the foot targets of a guard pose.
 *
 * `stanceDepth` is signed: a mirrored pose (see `mirrorGuardPose`) carries a
 * negative depth so its front foot lands on the other side, and the pelvis
 * weight share follows the front foot either way.
 *
 * @param pose - Stance guard pose
 * @param sink - Extra pelvis drop in meters; the planted feet bend the knees
 * @korean 방어자세발위치계산
 */
export function getGuardFootPlacement(
  pose: StanceGuardPose,
  sink = 0,
): LegTargets {
  const halfWidth = pose.stanceWidth > 0.01 ? pose.stanceWidth / 2 : HIP_HALF_WIDTH;
  const halfDepth = clamp((pose.stanceDepth ?? 0) / 2, -0.45, 0.45);
  // `pelvisHeight` is documented as the full vertical drop in meters.
  let pelvisY = GUARD_PELVIS_Y + (pose.pelvisHeight ?? 0) - sink;

  const leftRaised = isRaisedLeg(pose.leftLeg);
  const rightRaised = isRaisedLeg(pose.rightLeg);

  const plantedFoot = (sideSign: -1 | 1): Vec3 => [
    sideSign * halfWidth,
    GROUND_FOOT_Y,
    sideSign < 0 ? -halfDepth : halfDepth,
  ];
  const raisedFoot = (sideSign: -1 | 1): Vec3 => [
    sideSign * HIP_HALF_WIDTH * 0.55,
    RAISED_FOOT_Y,
    RAISED_FOOT_Z,
  ];

  const leftFoot: Vec3 = leftRaised ? raisedFoot(-1) : plantedFoot(-1);
  const rightFoot: Vec3 = rightRaised ? raisedFoot(1) : plantedFoot(1);

  // Commit the pelvis over the weighted foot. With one leg raised the
  // standing leg carries everything, so the pelvis moves over it both
  // laterally and in depth.
  const frontShare = clamp(
    pose.weightFrontShare ?? WEIGHT_FRONT_SHARE[pose.weight],
    0.05,
    0.95,
  );
  const frontZ = Math.max(leftFoot[2], rightFoot[2]);
  const backZ = Math.min(leftFoot[2], rightFoot[2]);
  let pelvisX = 0;
  let pelvisZ = backZ + frontShare * (frontZ - backZ);
  if (leftRaised !== rightRaised) {
    const standingSign = leftRaised ? 1 : -1;
    const standing = standingSign < 0 ? leftFoot : rightFoot;
    pelvisX = craneShift(standingSign);
    pelvisZ = standing[2] * 0.6;
  }

  // Never ask a planted leg to straighten past a soft knee: if an authored
  // width/depth would overreach at this pelvis height, sink until it bends.
  for (let attempt = 0; attempt < 4; attempt++) {
    const pelvis: readonly [number, number, number] = [pelvisX, pelvisY, pelvisZ];
    const over = Math.max(
      leftRaised ? 0 : legReach(leftFoot, pelvis, -1) - MAX_REACH,
      rightRaised ? 0 : legReach(rightFoot, pelvis, 1) - MAX_REACH,
    );
    if (over <= 0) break;
    pelvisY -= over * 0.85;
  }

  return {
    pelvisOffset: [pelvisX, pelvisY, pelvisZ],
    pelvisRot: [
      pose.pelvis.x * 0.55,
      pose.pelvis.y * 0.45,
      pose.pelvis.z * 0.35,
    ],
    leftFoot,
    rightFoot,
    leftFootYaw: clamp(pose.leftLeg.ankle.y, -MAX_FOOT_YAW, MAX_FOOT_YAW),
    rightFootYaw: clamp(pose.rightLeg.ankle.y, -MAX_FOOT_YAW, MAX_FOOT_YAW),
  };
}

/**
 * Guard placement for attack clips: identical to {@link getGuardFootPlacement}
 * except a raised (crane) leg is grounded as a light trailing ready foot.
 *
 * Son's 학다리서기 is a ready/idle posture — a fighter does not throw a palm
 * thrust standing on one leg with the other tucked 0.38 m in the air.
 * Rebuilding attack leg chains from the verbatim placement (`plantInStance`)
 * did exactly that for every Son punch/kick, breaking ground contact through
 * the whole technique. The grounded foot mirrors the standing foot across
 * the centre (point-symmetric stagger) and the pelvis re-centres over both
 * feet by the pose's weight share. Guards without a raised leg are unchanged.
 *
 * @korean 공격시리지않는발위치
 */
export function getGroundedGuardFootPlacement(
  pose: StanceGuardPose,
  sink = 0,
): LegTargets {
  const full = getGuardFootPlacement(pose, sink);
  const leftRaised = isRaisedLeg(pose.leftLeg);
  const rightRaised = isRaisedLeg(pose.rightLeg);
  if (leftRaised === rightRaised) return full;

  const standing = leftRaised ? full.rightFoot : full.leftFoot;
  const grounded: Vec3 = [-standing[0], GROUND_FOOT_Y, -standing[2]];
  const leftFoot = leftRaised ? grounded : full.leftFoot;
  const rightFoot = rightRaised ? grounded : full.rightFoot;

  const frontShare = clamp(
    pose.weightFrontShare ?? WEIGHT_FRONT_SHARE[pose.weight],
    0.05,
    0.95,
  );
  const frontZ = Math.max(leftFoot[2], rightFoot[2]);
  const backZ = Math.min(leftFoot[2], rightFoot[2]);

  return {
    ...full,
    pelvisOffset: [
      0,
      full.pelvisOffset[1],
      backZ + frontShare * (frontZ - backZ),
    ],
    leftFoot,
    rightFoot,
  };
}
