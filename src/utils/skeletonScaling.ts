/**
 * Skeleton rig scaling based on physical attributes.
 *
 * **Korean**: 골격 크기 조정 (Skeleton Scaling)
 *
 * This module provides functions to scale the skeleton rig based on player
 * physical attributes, allowing each archetype to have anatomically accurate
 * body proportions that affect combat hitboxes, vital point positioning, and
 * visual representation.
 *
 * ## Visual Amplification System
 *
 * Raw physical attribute differences between archetypes are subtle (2-12%).
 * To create recognizable visual silhouettes in 3D, this system applies
 * amplification factors that enhance differences while maintaining realistic
 * proportions:
 *
 * - **Limb Scaling**: 2.5x amplification (subtle 5% difference → 12.5% visual)
 * - **Shoulder Width**: 1.15x additional amplification for silhouette distinction
 * - **Overall Height**: 1.5x amplification (kept subtle for realism)
 *
 * ### Expected Visual Silhouettes
 *
 * Each archetype has a distinct, recognizable body shape:
 *
 * - **해커 (Hacker)**: Compact, narrow shoulders (43cm), shortest limbs - SMALLEST
 * - **암살자 (Amsalja)**: Tall (186cm), lean, long limbs (102cm legs) - TALLEST
 * - **정보요원 (Jeongbo)**: Balanced, average proportions - BASELINE
 * - **무사 (Musa)**: Athletic military build (46cm shoulders) - TRADITIONAL
 * - **조직폭력배 (Jojik)**: Massive, widest shoulders (54cm), imposing - LARGEST
 *
 * ## Integration with Korean Anatomy
 *
 * The scaling system respects Korean martial arts anatomy principles:
 * - **Head vital points** (두부 급소) scale with head size
 * - **Neck vulnerability** (경부 취약성) affected by neck length
 * - **Torso vital points** (몸통 급소) distributed across torso length
 * - **Limb reach** (팔다리 거리) determined by arm/leg length
 * - **Shoulder defense** (어깨 방어) coverage from shoulder width
 *
 * @module utils/skeletonScaling
 * @category Combat System
 * @korean 골격조정
 */

import { PhysicalAttributes } from "@/types";



// VISUAL_AMPLIFICATION_FACTOR and amplifyScaling imported from bodyRenderingConstants


/**
 * Calculate body radius for hit distance calculation.
 *
 * **Korean**: 몸체 반경 계산 (Body Radius Calculation)
 *
 * When calculating hit distance, we measure center-to-center, but attacks
 * land on the target's body surface. This function calculates the effective
 * "depth" of a fighter's body from their center point based on their
 * physical attributes.
 *
 * The calculation uses torso depth derived from shoulder width, as broader
 * fighters have proportionally deeper torsos. This is more anatomically
 * accurate than using a fixed constant.
 *
 * Formula: shoulderWidth * 0.5 (torso depth ratio) / 100 (cm to meters)
 *
 * Example body radii:
 * - Hacker (43cm shoulders): 0.215m depth → 0.215m radius
 * - Musa (46cm shoulders): 0.23m depth → 0.23m radius
 * - Jojik (54cm shoulders): 0.27m depth → 0.27m radius
 *
 * @param attributes - Player's physical attributes
 * @returns Body radius in meters (distance from center to body surface)
 *
 * @example
 * ```typescript
 * const radius = calculateBodyRadius(JOJIK_PHYSICAL);
 * // Jojik has wide shoulders (54cm): returns 0.27m
 *
 * const hackerRadius = calculateBodyRadius(HACKER_PHYSICAL);
 * // Hacker is lean (43cm shoulders): returns 0.215m
 * ```
 *
 * @korean 몸체반경계산
 */
export function calculateBodyRadius(attributes: PhysicalAttributes): number {
  // Body depth is approximately half of shoulder width (anatomical ratio)
  // This matches calculateHitboxDimensions which uses shoulderWidth * 0.5
  const bodyDepthCm = attributes.shoulderWidth * 0.5;

  // Convert from centimeters to meters
  // The radius is the distance from center to body surface (half of total depth)
  // Since bodyDepthCm represents front-to-back depth, we use it directly as
  // the distance from center to front surface
  return bodyDepthCm / 100;
}
