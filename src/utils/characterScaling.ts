/**
 * Unified character scaling system for Black Trigram.
 *
 * **Korean**: 통합 캐릭터 스케일링 시스템
 *
 * This module provides a physics-first approach to character scaling where:
 * - All measurements are in METERS for consistency with arena and physics
 * - Physical attributes (in cm) are converted to meters
 * - All body part dimensions derive from physical attributes
 * - Scale factors are based on anatomical proportions
 *
 * ## Design Philosophy
 *
 * The scaling system ensures that:
 * 1. Characters appear correctly sized in arenas (6-14 meters wide)
 * 2. Reach calculations (arm/leg length) match visual representation
 * 3. Muscle and clothing scale proportionally with body dimensions
 * 4. Combat animations use realistic distances
 *
 * ## Unit Conventions
 * - Physical attributes: centimeters (totalHeight: 180 = 180cm)
 * - World space: meters (arena width: 10 = 10m)
 * - Character model: meters (height: 1.80 = 1.80m)
 *
 * @module utils/characterScaling
 * @category Character Rendering
 * @korean 캐릭터스케일링
 */

import type { PhysicalAttributes } from "@/types";

// ============================================================================
// REFERENCE ANATOMY (Based on average Korean adult male proportions)
// ============================================================================

/**
 * Reference body proportions as fractions of total height.
 * Based on canonical human anatomy (8-head proportion system).
 *
 * @korean 기준신체비율
 */
const BODY_PROPORTIONS = {
  /** Head is ~1/8 of total height */
  HEAD_HEIGHT_RATIO: 0.125,
  /** Neck is ~0.055 of total height */
  NECK_HEIGHT_RATIO: 0.055,
  /** Torso (spine) is ~0.33 of total height */
  TORSO_HEIGHT_RATIO: 0.33,
  /** Leg (hip to floor) is ~0.48 of total height */
  LEG_HEIGHT_RATIO: 0.48,
  /** Upper leg (thigh) is ~55% of total leg length */
  THIGH_LEG_RATIO: 0.55,
  /** Lower leg (shin) is ~45% of total leg length */
  SHIN_LEG_RATIO: 0.45,
  /** Upper arm is ~55% of total arm length */
  UPPER_ARM_RATIO: 0.55,
  /** Forearm is ~45% of total arm length */
  FOREARM_RATIO: 0.45,
  /** Hand is ~0.11 of total height (or ~10.5% of total height) */
  HAND_HEIGHT_RATIO: 0.105,
  /** Foot length is ~15% of total height */
  FOOT_LENGTH_RATIO: 0.15,
  /** Shoulder width is typically 23-25% of height for males */
  SHOULDER_WIDTH_RATIO: 0.255,
  /** Hip width is typically 16-18% of height */
  HIP_WIDTH_RATIO: 0.17,
  /** Torso depth is typically 10-12% of height */
  TORSO_DEPTH_RATIO: 0.11,
  /**
   * Clavicle bridge from the shoulder bone (already 70% out along the half
   * shoulder width) to the glenohumeral joint, as a fraction of the full
   * shoulder width (~12%: joints sit at 82% of the half width, so a 46 cm
   * biacromial shoulder puts the arm joints 43 cm apart).
   */
  SHOULDER_JOINT_RATIO: 0.12,
  /** Knee joint height above the floor as a fraction of stature (~51cm at 180cm). */
  kneeHeight: 0.285,
} as const;

/**
 * Bone length as fraction of total height.
 * These are anatomically accurate proportions for skeletal rig creation.
 *
 * @korean 뼈길이비율
 */
const BONE_HEIGHT_RATIOS = {
  // Head & Neck
  head: 0.125, // 22.5cm for 180cm person
  neck: 0.055, // 9.9cm for 180cm person

  // Spine (split into 3 segments)
  spineUpper: 0.11, // Upper thoracic
  spineMiddle: 0.11, // Middle thoracic
  spineLower: 0.11, // Lumbar

  // Shoulders (clavicle + shoulder joint)
  shoulder: 0.055, // Clavicle length

  // Arms (based on arm length from physical attributes)
  // Actual values calculated from physicalAttributes.armLength
  upperArm: 0.21, // ~38cm for 180cm (55% of arm)
  elbow: 0.025, // Elbow joint
  forearm: 0.17, // ~31cm for 180cm (45% of arm)
  wrist: 0.025, // Wrist joint
  hand: 0.105, // ~19cm for 180cm

  // Pelvis & Hips
  pelvis: 0.08, // Pelvis height
  hip: 0.05, // Hip joint

  // Legs (based on leg length from physical attributes)
  // Actual values calculated from physicalAttributes.legLength
  thigh: 0.265, // ~48cm for 180cm (55% of leg)
  knee: 0.025, // Knee joint
  shin: 0.22, // ~40cm for 180cm (45% of leg)
  foot: 0.05, // Ankle to ground
} as const;

// ============================================================================
// CONVERSION UTILITIES
// ============================================================================

/**
 * Convert centimeters to meters.
 *
 * @param cm - Value in centimeters
 * @returns Value in meters
 * @korean cm를미터로
 */
export function cmToMeters(cm: number): number {
  return cm / 100;
}

/**
 * Vertical distance from a fighter foot bone origin to the sole in the
 * rendered costume. Kept here so bind-pose anatomy and costume grounding use
 * the same measurement instead of maintaining two independent constants.
 */
export const FIGHTER_FOOT_SOLE_OFFSET_Y = 0.035;

/** Maximum vertical correction applied by the fighter costume mounter. */
export const FIGHTER_MAX_GROUND_CORRECTION_METERS = 0.24;

// ============================================================================
// SKELETON DIMENSIONS
// ============================================================================

/**
 * Calculate skeleton bone dimensions in meters based on physical attributes.
 *
 * Returns actual bone lengths that should be used in SkeletonRig creation.
 * All values are in meters and anatomically proportioned.
 *
 * @param attrs - Physical attributes (in centimeters)
 * @returns Bone dimensions in meters
 * @korean 골격치수계산
 */
export function calculateSkeletonDimensions(attrs: PhysicalAttributes): {
  readonly pelvisHeight: number;
  readonly spineLower: number;
  readonly spineMiddle: number;
  readonly spineUpper: number;
  readonly neck: number;
  readonly head: number;
  readonly shoulder: number;
  readonly upperArm: number;
  readonly elbow: number;
  readonly forearm: number;
  readonly wrist: number;
  readonly hand: number;
  readonly hip: number;
  readonly thigh: number;
  readonly knee: number;
  readonly shin: number;
  readonly foot: number;
  readonly totalHeight: number;
} {
  const totalHeightM = cmToMeters(attrs.totalHeight);
  const armLengthM = cmToMeters(attrs.armLength);
  const legLengthM = cmToMeters(attrs.legLength);
  const shoulderWidthM = cmToMeters(attrs.shoulderWidth);
  const neckLengthM = cmToMeters(attrs.neckLength);
  const headSizeM = cmToMeters(attrs.headSize);
  const torsoLengthM = cmToMeters(attrs.torsoLength);

  // Limb attributes are full segment lengths, and the rig chain also carries
  // joint bones (elbow, wrist, knee) plus the hand and the sole offset. The
  // joint bones and the hand come OUT of the arm length rather than being
  // bolted on top of it: adding them to 55/45 splits of the full attribute
  // made a 77 cm arm 1.05 m long (span 1.3× stature). The elbow and wrist
  // joints sit inside the limb, so the upper arm + forearm split the limb
  // that remains.
  const handLength = totalHeightM * BONE_HEIGHT_RATIOS.hand;
  const elbowLength = totalHeightM * BONE_HEIGHT_RATIOS.elbow;
  const wristLength = totalHeightM * BONE_HEIGHT_RATIOS.wrist;
  const armFill = Math.max(
    0.1,
    armLengthM - handLength - elbowLength - wristLength,
  );
  const upperArmLength = armFill * BODY_PROPORTIONS.UPPER_ARM_RATIO;
  const forearmLength = armFill * BODY_PROPORTIONS.FOREARM_RATIO;
  // Pelvis height = leg length + foot height (to have feet at Y=0)
  const pelvisHeight = legLengthM + 0.05; // 0.05m for foot/ankle height
  const hipLength = totalHeightM * BONE_HEIGHT_RATIOS.hip;
  const kneeLength = totalHeightM * BONE_HEIGHT_RATIOS.knee;
  // Knee height is 28.5% of stature (Drillis & Contini). Solving the thigh
  // and shin from that landmark keeps the knee at its anatomical height and
  // lands the sole exactly on the floor: the previous 55/45 thigh/shin split
  // of the full leg length ignored the hip drop, hip/knee joints and the
  // sole, putting the bind feet 13 cm below the floor — which the ground
  // correction then lifted the whole body by, rendering a 180 cm fighter
  // 2.0 m tall.
  const kneeHeight = totalHeightM * BODY_PROPORTIONS.kneeHeight;
  const thighOriginY = pelvisHeight - hipLength * 1.5;
  const thighLength = Math.max(0.05, thighOriginY - kneeHeight);
  const shinLength = Math.max(
    0.05,
    kneeHeight - kneeLength - FIGHTER_FOOT_SOLE_OFFSET_Y,
  );

  // Spine segments (divide torso into 3 parts)
  const spineSegment = torsoLengthM / 3;

  return {
    pelvisHeight,

    // Spine segments
    spineLower: spineSegment,
    spineMiddle: spineSegment,
    spineUpper: spineSegment,

    // Head & Neck (use actual values if available, or proportional)
    neck: neckLengthM || totalHeightM * BONE_HEIGHT_RATIOS.neck,
    head: headSizeM || totalHeightM * BONE_HEIGHT_RATIOS.head,

    // Shoulders: the shoulder bone already sits at 70% of the half shoulder
    // width; the clavicle only has to cross the remaining 12% out to the
    // glenohumeral joint. A quarter of the shoulder width put the arm joints
    // 5 cm outside the shoulders themselves (0.55 m between shoulder joints
    // on a 0.46 m shoulder width).
    shoulder: shoulderWidthM * BODY_PROPORTIONS.SHOULDER_JOINT_RATIO,

    // Arms
    upperArm: upperArmLength,
    elbow: totalHeightM * BONE_HEIGHT_RATIOS.elbow,
    forearm: forearmLength,
    wrist: totalHeightM * BONE_HEIGHT_RATIOS.wrist,
    hand: totalHeightM * BONE_HEIGHT_RATIOS.hand,

    // Pelvis & Hip
    hip: totalHeightM * BONE_HEIGHT_RATIOS.hip,

    // Legs
    thigh: thighLength,
    knee: totalHeightM * BONE_HEIGHT_RATIOS.knee,
    shin: shinLength,
    foot: 0.05, // Ankle height

    // Total for validation
    totalHeight: totalHeightM,
  };
}

// ============================================================================
// MUSCLE DIMENSIONS
// ============================================================================

// ============================================================================
// HAND & FOOT DIMENSIONS
// ============================================================================

// ============================================================================
// CLOTHING DIMENSIONS
// ============================================================================

// ============================================================================
// VISUAL SCALING (for render-time adjustments)
// ============================================================================

