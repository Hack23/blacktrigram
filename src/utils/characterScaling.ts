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

  // Calculate arm segments based on actual arm length
  const upperArmLength = armLengthM * BODY_PROPORTIONS.UPPER_ARM_RATIO;
  const forearmLength = armLengthM * BODY_PROPORTIONS.FOREARM_RATIO;

  // Calculate leg segments based on actual leg length
  const thighLength = legLengthM * BODY_PROPORTIONS.THIGH_LEG_RATIO;
  const shinLength = legLengthM * BODY_PROPORTIONS.SHIN_LEG_RATIO;

  // Spine segments (divide torso into 3 parts)
  const spineSegment = torsoLengthM / 3;

  return {
    // Pelvis height = leg length + foot height (to have feet at Y=0)
    pelvisHeight: legLengthM + 0.05, // 0.05m for foot/ankle height

    // Spine segments
    spineLower: spineSegment,
    spineMiddle: spineSegment,
    spineUpper: spineSegment,

    // Head & Neck (use actual values if available, or proportional)
    neck: neckLengthM || totalHeightM * BONE_HEIGHT_RATIOS.neck,
    head: headSizeM || totalHeightM * BONE_HEIGHT_RATIOS.head,

    // Shoulders
    shoulder: shoulderWidthM * 0.25, // Clavicle is ~25% of shoulder width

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

