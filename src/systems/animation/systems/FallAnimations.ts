/**
 * Fall Animation System for Black Trigram
 *
 * Implements realistic fall down animations for knockdowns, leg sweeps,
 * and loss of consciousness events. Based on Korean martial arts falling
 * techniques (낙법 - Nakbeop).
 *
 * @module systems/animation/FallAnimations
 * @category Animation
 * @korean 낙법애니메이션
 */

import { TrigramStance } from "@/types/common";
import type { FallType } from "../core/types";

/**
 * Determines fall direction from attack vector and player facing
 *
 * Calculates which direction the player should fall based on:
 * - Attack vector (direction of incoming force)
 * - Player facing direction (from stance)
 * - Attack impact point (high/low)
 *
 * Korean terminology:
 * - 전방낙법 (Jeonbang Nakbeop): Forward fall from rear attacks
 * - 후방낙법 (Hubang Nakbeop): Backward fall from frontal attacks
 * - 측방낙법 (Cheukbang Nakbeop): Side fall from lateral attacks
 *
 * @param attackAngle - Angle of attack in radians (0 = from front)
 * @param playerFacing - Player facing angle in radians
 * @param attackHeight - Attack height: 'high', 'mid', or 'low'
 * @returns Fall type to use for animation
 *
 * @example
 * ```typescript
 * // Attack from behind while facing forward
 * const fallType = determineFallDirection(Math.PI, 0, 'mid');
 * // Returns: 'forward' (pushed forward)
 *
 * // Attack from front while facing forward
 * const fallType = determineFallDirection(0, 0, 'mid');
 * // Returns: 'backward' (pushed backward)
 *
 * // Attack from left side
 * const fallType = determineFallDirection(-Math.PI/2, 0, 'mid');
 * // Returns: 'side_left'
 * ```
 *
 * @korean 낙법방향결정
 */
export function determineFallDirection(
  attackAngle: number,
  playerFacing: number,
  attackHeight: "high" | "mid" | "low" = "mid",
): FallType {
  // Calculate relative attack angle (attack direction relative to player facing)
  let relativeAngle = attackAngle - playerFacing;

  // Normalize to -π to π range
  while (relativeAngle > Math.PI) relativeAngle -= 2 * Math.PI;
  while (relativeAngle < -Math.PI) relativeAngle += 2 * Math.PI;

  const absAngle = Math.abs(relativeAngle);

  // Leg sweeps always cause side falls (more realistic for sweeps)
  if (attackHeight === "low") {
    // Determine which side based on angle
    // Use a small threshold to avoid edge case at exactly 0
    // Threshold represents the angle within which we consider the sweep "frontal"
    // 0.01 radians ≈ 0.57 degrees - small enough to only catch near-perfect frontal sweeps
    // while still allowing accurate left/right determination for most angles
    const SWEEP_ANGLE_THRESHOLD = 0.01;
    if (Math.abs(relativeAngle) < SWEEP_ANGLE_THRESHOLD) {
      // For perfectly frontal sweeps, default to right side fall
      return "side_right";
    }
    if (relativeAngle < 0) {
      return "side_left";
    } else {
      return "side_right";
    }
  }

  // High attacks to head often cause backward falls
  if (attackHeight === "high" && absAngle < Math.PI / 3) {
    return "backward";
  }

  // Determine fall direction based on attack angle
  // Front quadrant (±45°): Backward fall
  if (absAngle < Math.PI / 4) {
    return "backward";
  }

  // Rear quadrant (±45° from back): Forward fall
  if (absAngle > (3 * Math.PI) / 4) {
    return "forward";
  }

  // Side quadrants: Side falls
  if (relativeAngle < 0) {
    return "side_left";
  } else {
    return "side_right";
  }
}

/**
 * Determines fall direction from current trigram stance
 *
 * Some stances have inherent instability in certain directions.
 * This function returns likely fall directions when balance is lost.
 *
 * Korean stances and fall tendencies:
 * - 건 (Heaven): Forward bias - aggressive stance
 * - 태 (Lake): Backward bias - fluid retreating
 * - 리 (Fire): Forward bias - aggressive advance
 * - 진 (Thunder): Backward bias - explosive preparation
 * - 손 (Wind): Side bias - lateral movement
 * - 감 (Water): Backward bias - defensive flow
 * - 간 (Mountain): Backward bias - solid defense
 * - 곤 (Earth): Forward bias - grounding takedowns
 *
 * @param stance - Current trigram stance
 * @param defaultFall - Default fall type if stance doesn't suggest direction
 * @returns Likely fall direction for the stance
 *
 * @korean 자세낙법방향
 */
export function determineFallFromStance(
  stance: TrigramStance,
  defaultFall: FallType = "backward",
): FallType {
  const stanceFallBias: Record<TrigramStance, FallType> = {
    [TrigramStance.GEON]: "forward", // Heaven - aggressive forward
    [TrigramStance.TAE]: "backward", // Lake - fluid retreat
    [TrigramStance.LI]: "forward", // Fire - aggressive strike
    [TrigramStance.JIN]: "backward", // Thunder - explosive back
    [TrigramStance.SON]: "side_left", // Wind - lateral pressure
    [TrigramStance.GAM]: "backward", // Water - flowing back
    [TrigramStance.GAN]: "backward", // Mountain - defensive back
    [TrigramStance.GON]: "forward", // Earth - forward throws
  };

  return stanceFallBias[stance] ?? defaultFall;
}

