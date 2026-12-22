/**
 * Canonical Pose IK Helpers
 *
 * Pure pose-to-keyframe conversion using analytic two-bone inverse kinematics
 * for arms and legs on the reference MUSA scaled humanoid skeleton.
 *
 * Internal IK math uses self-contained scalar quaternion/vector arithmetic so
 * clips can be authored at module initialization without requiring scene-graph
 * three.js objects; output keyframes carry standard `THREE.Euler` rotations and
 * a single `THREE.Vector3` pelvis offset.
 *
 * IMPORTANT CONVENTIONS:
 * - All target positions (`leftHand`, `rightHand`, `leftFoot`, `rightFoot`) are in
 *   fighter-local space with ground at Y = 0 and forward along +Z. Foot origins
 *   sit at Y ≈ 0.035 when the sole rests on the ground.
 * - Only `PELVIS` ever receives a `bonePositions` offset; limb positions come from
 *   rotations on HIP_*, KNEE_*, FOOT_*, SHOULDER_*, UPPER_ARM_*, ELBOW_*.
 * - Every keyframe produced for the same clip must key the same bone set so
 *   `SkeletalPosePlayback` never interpolates an unkeyed channel toward rest
 *   inside the clip's duration.
 *
 * @module systems/animation/builders/CanonicalPoseIK
 * @korean 표준자세역욤학
 */

import { Euler, Vector3 } from "three";
import { BoneName, type AnimationKeyframe } from "@/types/skeletal";

export type Vec3Tuple = readonly [number, number, number];
export type KeyframeEasing = NonNullable<AnimationKeyframe["easing"]>;

interface V3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Q {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
const tupleToV3 = (t: Vec3Tuple): V3 => v3(t[0], t[1], t[2]);
const addV3 = (a: V3, b: V3): V3 => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const subV3 = (a: V3, b: V3): V3 => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const scaleV3 = (a: V3, s: number): V3 => v3(a.x * s, a.y * s, a.z * s);
const dotV3 = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const lenSqV3 = (a: V3): number => a.x * a.x + a.y * a.y + a.z * a.z;
const lenV3 = (a: V3): number => Math.sqrt(lenSqV3(a));

function normV3(a: V3): V3 {
  const l = lenV3(a);
  return l > 0 ? scaleV3(a, 1 / l) : v3(0, 0, 0);
}

/** Multiply two quaternions (applies b first, then a). */
function mulQ(a: Q, b: Q): Q {
  const { x: ax, y: ay, z: az, w: aw } = a;
  const { x: bx, y: by, z: bz, w: bw } = b;
  return {
    x: ax * bw + aw * bx + ay * bz - az * by,
    y: ay * bw + aw * by + az * bx - ax * bz,
    z: az * bw + aw * bz + ax * by - ay * bx,
    w: aw * bw - ax * bx - ay * by - az * bz,
  };
}

/** Inverse of a unit quaternion (conjugate). */
function invQ(q: Q): Q {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function normQ(q: Q): Q {
  const l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
  return l > 0 ? { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l } : { x: 0, y: 0, z: 0, w: 1 };
}

/** Euler XYZ (radians) -> quaternion, matching THREE.Quaternion.setFromEuler. */
function eulerToQuat(v: Vec3Tuple): Q {
  const [x, y, z] = v;
  const c1 = Math.cos(x / 2);
  const c2 = Math.cos(y / 2);
  const c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2);
  const s2 = Math.sin(y / 2);
  const s3 = Math.sin(z / 2);
  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  };
}

/** Rotate vector by unit quaternion, matching THREE.Vector3.applyQuaternion. */
function applyQuat(v: V3, q: Q): V3 {
  const { x, y, z } = v;
  const { x: qx, y: qy, z: qz, w: qw } = q;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return v3(
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  );
}

/** Shortest-arc quaternion, matching THREE.Quaternion.setFromUnitVectors. */
function quatFromUnitVectors(from: V3, to: V3): Q {
  let r = dotV3(from, to) + 1;
  let x: number;
  let y: number;
  let z: number;
  if (r < 1e-8) {
    r = 0;
    if (Math.abs(from.x) > Math.abs(from.z)) {
      x = -from.y;
      y = from.x;
      z = 0;
    } else {
      x = 0;
      y = -from.z;
      z = from.y;
    }
  } else {
    x = from.y * to.z - from.z * to.y;
    y = from.z * to.x - from.x * to.z;
    z = from.x * to.y - from.y * to.x;
  }
  return normQ({ x, y, z, w: r });
}

/** Unit quaternion -> Euler XYZ tuple, matching THREE.Euler.setFromQuaternion('XYZ'). */
function quatToEulerTuple(q: Q): Vec3Tuple {
  const { x, y, z, w } = q;
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;

  const m11 = 1 - (yy + zz);
  const m12 = xy - wz;
  const m13 = xz + wy;
  const m22 = 1 - (xx + zz);
  const m23 = yz - wx;
  const m32 = yz + wx;
  const m33 = 1 - (xx + yy);

  const ey = Math.asin(clamp(m13, -1, 1));
  let ex: number;
  let ez: number;
  if (Math.abs(m13) < 0.9999999) {
    ex = Math.atan2(-m23, m33);
    ez = Math.atan2(-m12, m11);
  } else {
    ex = Math.atan2(m32, m22);
    ez = 0;
  }
  return [ex, ey, ez];
}

function toEuler(v: Vec3Tuple): Euler {
  return new Euler(v[0], v[1], v[2], "XYZ");
}

/** Reference rig rest offsets (MUSA scaled humanoid, from createScaledHumanoidRig). */
const REST = {
  pelvis: v3(0, 1.01, 0),
  spineLower: v3(0, 0.09833333333333333, 0),
  spineMiddle: v3(0, 0.19666666666666666, 0),
  spineUpper: v3(0, 0.19666666666666666, 0),
  shoulderL: v3(-0.161, 0.033, 0),
  shoulderR: v3(0.161, 0.033, 0),
  upperArmL: v3(-0.115, 0, 0),
  upperArmR: v3(0.115, 0, 0),
} as const;

/** Humerus length (UPPER_ARM origin → ELBOW origin) in meters. */
const L1_ARM = 0.4235;
/** Forearm + wrist + hand offset sum along local X (ELBOW origin → HAND origin). */
const L2_ARM = 0.4365;
/** Hip-to-knee vertical span in HIP frame (THIGH 0.09 + KNEE 0.528). */
const L1_LEG = 0.618;
/** Knee-to-foot local vector in KNEE frame (SHIN 0.045 + FOOT 0.432 along -Y, +0.025 Z). */
const L2_LEG_VEC = v3(0, -0.477, 0.025);
const L2_LEG = lenV3(L2_LEG_VEC);
const BIND_SHIN_DIR = normV3(L2_LEG_VEC);
/** Ground height of FOOT_* bone origin for a flat sole at Y = 0. */
export const GROUND_FOOT_Y = 0.035;

export interface CanonicalPose {
  /** Pelvis offset from rest height (default [0, -0.03, 0]). */
  readonly pelvisOffset?: Vec3Tuple;
  readonly pelvisRot?: Vec3Tuple;
  readonly spineLowerRot?: Vec3Tuple;
  readonly spineMiddleRot?: Vec3Tuple;
  readonly spineUpperRot?: Vec3Tuple;
  readonly headRot?: Vec3Tuple;
  /** Target position of HAND_L origin in fighter space (ground Y = 0, forward +Z). */
  readonly leftHand: Vec3Tuple;
  /** Target position of HAND_R origin in fighter space. */
  readonly rightHand: Vec3Tuple;
  /** Local Euler XYZ rotation applied to SHOULDER_L (parent of UPPER_ARM_L). */
  readonly shoulderLRot?: Vec3Tuple;
  readonly shoulderRRot?: Vec3Tuple;
  /** Elbow pole direction in fighter-local frame (direction elbow points toward). */
  readonly leftElbowPole?: Vec3Tuple;
  readonly rightElbowPole?: Vec3Tuple;
  /** Target position of FOOT_L origin in fighter space (planted ground Y = 0.035). */
  readonly leftFoot: Vec3Tuple;
  /** Target position of FOOT_R origin in fighter space. */
  readonly rightFoot: Vec3Tuple;
  /** Foot yaw angle (radians around +Y) in pelvis frame. */
  readonly leftFootYaw?: number;
  readonly rightFootYaw?: number;
  /** Explicit bone Euler overrides applied after IK (never bonePositions). */
  readonly overrides?: ReadonlyArray<readonly [string, Vec3Tuple]>;
  readonly leftHandPose?: string;
  readonly rightHandPose?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function solveTwoBoneBend(
  targetVec: V3,
  l1: number,
  l2: number,
  minReach: number,
): { u: V3; d: number; a: number; h: number } {
  const rawLen = lenV3(targetVec);
  const u = rawLen > 1e-6 ? scaleV3(targetVec, 1 / rawLen) : v3(0, 0, 1);
  const d = clamp(rawLen, minReach, l1 + l2 - 0.012);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { u, d, a, h };
}

/**
 * Solve arm chain given spine/torso quaternions.
 * Returns local Euler rotations for UPPER_ARM and ELBOW.
 */
function solveArm(options: {
  sideSign: -1 | 1;
  pelvisPos: V3;
  qPelvis: Q;
  qSL: Q;
  qSM: Q;
  qSU: Q;
  qShoulder: Q;
  shoulderRest: V3;
  upperArmRest: V3;
  handTarget: V3;
  poleDirection: V3;
}): { upperArm: Euler; elbow: Euler } {
  const s = options.sideSign;
  // World-space chain: pelvis -> spine_lower -> spine_middle -> spine_upper -> shoulder
  const qPelSL = mulQ(options.qPelvis, options.qSL);
  const pSL = addV3(options.pelvisPos, applyQuat(REST.spineLower, options.qPelvis));
  const pSM = addV3(pSL, applyQuat(REST.spineMiddle, qPelSL));
  const qPelSLM = mulQ(qPelSL, options.qSM);
  const pSU = addV3(pSM, applyQuat(REST.spineUpper, qPelSLM));
  const qTorso = mulQ(qPelSLM, options.qSU);
  const pShoulder = addV3(pSU, applyQuat(options.shoulderRest, qTorso));
  // SHOULDER_* local rotation is on SHOULDER bone; UPPER_ARM is its child.
  const qUpperParent = mulQ(qTorso, options.qShoulder);
  const pHumerusOrigin = addV3(pShoulder, applyQuat(options.upperArmRest, qUpperParent));

  // Express target in SHOULDER bone's local frame (parent frame of UPPER_ARM).
  const invUpperParent = invQ(qUpperParent);
  const targetInShoulder = applyQuat(subV3(options.handTarget, pHumerusOrigin), invUpperParent);
  const poleInShoulder = applyQuat(options.poleDirection, invUpperParent);

  const { u, d, a, h } = solveTwoBoneBend(
    targetInShoulder,
    L1_ARM,
    L2_ARM,
    0.22,
  );
  const perpRaw = addV3(poleInShoulder, scaleV3(u, -dotV3(poleInShoulder, u)));
  const perp = normV3(lenSqV3(perpRaw) < 1e-8 ? v3(0, -1, 0) : perpRaw);

  const elbowOffset = addV3(scaleV3(u, a), scaleV3(perp, h));
  const bindArmDir = v3(s, 0, 0);
  const qU = quatFromUnitVectors(bindArmDir, normV3(elbowOffset));

  const reachTarget = scaleV3(u, d);
  const forearmVec = subV3(reachTarget, elbowOffset);
  const foreDirInHumerus =
    lenSqV3(forearmVec) > 1e-10
      ? applyQuat(normV3(forearmVec), invQ(qU))
      : v3(s, 0, 0);

  const qE = quatFromUnitVectors(bindArmDir, foreDirInHumerus);
  return { upperArm: toEuler(quatToEulerTuple(qU)), elbow: toEuler(quatToEulerTuple(qE)) };
}

/**
 * Solve leg chain relative to pelvis. HIP rotation carries thigh+knee offset;
 * KNEE rotation aims the shin so FOOT origin lands on target; FOOT stays level.
 */
function solveLeg(options: {
  sideSign: -1 | 1;
  hipRest: V3;
  footTarget: V3;
  pelvisPos: V3;
  qPelvis: Q;
  footYaw: number;
}): { hip: Euler; knee: Euler; foot: Euler } {
  const s = options.sideSign;
  const pHipWorld = addV3(options.pelvisPos, applyQuat(options.hipRest, options.qPelvis));
  const invPelvis = invQ(options.qPelvis);
  // Vector from hip joint to foot target expressed in pelvis frame.
  const toFoot = applyQuat(subV3(options.footTarget, pHipWorld), invPelvis);

  const polePelvis = normV3(v3(s * 0.12, 0.15, 1));
  const { u, d, a, h } = solveTwoBoneBend(
    toFoot,
    L1_LEG,
    L2_LEG,
    0.35,
  );
  const perpRaw = addV3(polePelvis, scaleV3(u, -dotV3(polePelvis, u)));
  const perp = normV3(lenSqV3(perpRaw) < 1e-8 ? v3(s, 0, 0) : perpRaw);

  const kneeFromHip = addV3(scaleV3(u, a), scaleV3(perp, h));
  const qHip = quatFromUnitVectors(v3(0, -1, 0), normV3(kneeFromHip));

  const shinDirPelvisRaw = subV3(scaleV3(u, d), kneeFromHip);
  const shinDirPelvis = normV3(lenSqV3(shinDirPelvisRaw) < 1e-10 ? v3(0, -1, 0) : shinDirPelvisRaw);
  const shinDirInHip = applyQuat(shinDirPelvis, invQ(qHip));
  const qKnee = quatFromUnitVectors(BIND_SHIN_DIR, shinDirInHip);

  const qHipKnee = mulQ(qHip, qKnee);
  const qDesiredFoot = eulerToQuat([0, options.footYaw, 0]);
  const qFoot = mulQ(invQ(qHipKnee), qDesiredFoot);

  return {
    hip: toEuler(quatToEulerTuple(qHip)),
    knee: toEuler(quatToEulerTuple(qKnee)),
    foot: toEuler(quatToEulerTuple(qFoot)),
  };
}

/** Default left-lead martial arts guard in fighter space (forward = +Z). */
export const DEFAULT_GUARD_POSE: CanonicalPose = {
  pelvisOffset: [0, -0.03, 0],
  pelvisRot: [0.08, 0.22, 0],
  spineLowerRot: [0.04, 0.04, 0],
  spineMiddleRot: [0.03, 0.04, 0],
  spineUpperRot: [0.06, 0.08, 0],
  headRot: [-0.06, -0.08, 0],
  leftHand: [-0.14, 1.42, 0.38],
  rightHand: [0.14, 1.45, 0.32],
  shoulderLRot: [-0.5, 0, -0.05],
  shoulderRRot: [-0.5, 0, 0.05],
  leftFoot: [-0.22, GROUND_FOOT_Y, 0.15],
  rightFoot: [0.23, GROUND_FOOT_Y, -0.15],
  leftFootYaw: 0.1,
  rightFootYaw: -0.12,
};

/**
 * Convert a target pose into an `AnimationKeyframe` with IK-driven limb rotations.
 * All keyframes of a clip should use `CanonicalPoseIK.toKeyframe` so they share
 * the exact same bone key set.
 */
export function canonicalPoseToKeyframe(
  time: number,
  partial: CanonicalPose,
  easing: KeyframeEasing = "ease-out",
): AnimationKeyframe {
  const pelvisOffset = partial.pelvisOffset ?? [0, -0.03, 0];
  const pelvisRotTuple = partial.pelvisRot ?? [0.08, 0.22, 0];
  const slTuple = partial.spineLowerRot ?? [0.04, 0.04, 0];
  const smTuple = partial.spineMiddleRot ?? [0.03, 0.04, 0];
  const suTuple = partial.spineUpperRot ?? [0.06, 0.08, 0];
  const headTuple = partial.headRot ?? [-0.06, -0.08, 0];
  const shLTuple = partial.shoulderLRot ?? [-0.5, 0, -0.05];
  const shRTuple = partial.shoulderRRot ?? [-0.5, 0, 0.05];

  const qPelvis = eulerToQuat(pelvisRotTuple);
  const qSL = eulerToQuat(slTuple);
  const qSM = eulerToQuat(smTuple);
  const qSU = eulerToQuat(suTuple);
  const pelvisPos = addV3(REST.pelvis, tupleToV3(pelvisOffset));

  const leftArm = solveArm({
    sideSign: -1,
    pelvisPos,
    qPelvis,
    qSL,
    qSM,
    qSU,
    qShoulder: eulerToQuat(shLTuple),
    shoulderRest: REST.shoulderL,
    upperArmRest: REST.upperArmL,
    handTarget: tupleToV3(partial.leftHand),
    poleDirection: tupleToV3(partial.leftElbowPole ?? [-0.45, -1, -0.15]),
  });
  const rightArm = solveArm({
    sideSign: 1,
    pelvisPos,
    qPelvis,
    qSL,
    qSM,
    qSU,
    qShoulder: eulerToQuat(shRTuple),
    shoulderRest: REST.shoulderR,
    upperArmRest: REST.upperArmR,
    handTarget: tupleToV3(partial.rightHand),
    poleDirection: tupleToV3(partial.rightElbowPole ?? [0.45, -1, -0.15]),
  });

  const leftLeg = solveLeg({
    sideSign: -1,
    hipRest: v3(-0.161, -0.045, 0),
    footTarget: tupleToV3(partial.leftFoot),
    pelvisPos,
    qPelvis,
    footYaw: partial.leftFootYaw ?? 0.1,
  });
  const rightLeg = solveLeg({
    sideSign: 1,
    hipRest: v3(0.161, -0.045, 0),
    footTarget: tupleToV3(partial.rightFoot),
    pelvisPos,
    qPelvis,
    footYaw: partial.rightFootYaw ?? -0.12,
  });

  const boneRotations = new Map<string, Euler>([
    [BoneName.PELVIS, toEuler(pelvisRotTuple)],
    [BoneName.SPINE_LOWER, toEuler(slTuple)],
    [BoneName.SPINE_MIDDLE, toEuler(smTuple)],
    [BoneName.SPINE_UPPER, toEuler(suTuple)],
    [BoneName.HEAD, toEuler(headTuple)],
    [BoneName.SHOULDER_L, toEuler(shLTuple)],
    [BoneName.UPPER_ARM_L, leftArm.upperArm],
    [BoneName.ELBOW_L, leftArm.elbow],
    [BoneName.WRIST_L, new Euler(0, 0, 0, "XYZ")],
    [BoneName.SHOULDER_R, toEuler(shRTuple)],
    [BoneName.UPPER_ARM_R, rightArm.upperArm],
    [BoneName.ELBOW_R, rightArm.elbow],
    [BoneName.WRIST_R, new Euler(0, 0, 0, "XYZ")],
    [BoneName.HIP_L, leftLeg.hip],
    [BoneName.KNEE_L, leftLeg.knee],
    [BoneName.FOOT_L, leftLeg.foot],
    [BoneName.HIP_R, rightLeg.hip],
    [BoneName.KNEE_R, rightLeg.knee],
    [BoneName.FOOT_R, rightLeg.foot],
  ]);

  for (const [bone, rot] of partial.overrides ?? []) {
    boneRotations.set(bone, toEuler(rot));
  }

  // Only PELVIS has a position track (offset from rest); feet stay at restPosition.
  const bonePositions = new Map<string, Vector3>([
    [BoneName.PELVIS, new Vector3(pelvisOffset[0], pelvisOffset[1], pelvisOffset[2])],
  ]);

  return {
    time,
    boneRotations,
    bonePositions,
    easing,
    ...(partial.leftHandPose ? { leftHandPose: partial.leftHandPose } : {}),
    ...(partial.rightHandPose ? { rightHandPose: partial.rightHandPose } : {}),
  };
}

export const CanonicalPoseIK = {
  toKeyframe: canonicalPoseToKeyframe,
  DEFAULT_GUARD_POSE,
  GROUND_FOOT_Y,
} as const;

export default CanonicalPoseIK;
