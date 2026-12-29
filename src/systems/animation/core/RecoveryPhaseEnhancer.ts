/**
 * Recovery Phase Enhancement for Black Trigram Animations
 *
 * Implements realistic recovery animations following Korean martial arts principles:
 * - 균형회복 (Gyunhyeong Hoebog) - Balance restoration
 * - 자세복귀 (Jase Bokgwi) - Stance return
 * - 호흡조절 (Hoheup Jojoel) - Breath control during recovery
 * - 근육이완 (Geunryuk Ihwan) - Muscle relaxation after tension
 *
 * @module systems/animation/RecoveryPhaseEnhancer
 * @category Animation System
 * @korean 복귀애니메이션강화
 */

import * as THREE from "three";
import type {
  SkeletalAnimation,
} from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";
import {
  findPeakKeyframe,
  getAnimationHitTiming,
} from "./AnimationHitTiming";
import { getAnimationTypeForTechnique } from "@/data/techniqueMappings";
import type { AnimationType } from "../builders/MartialArtsConstants";

/**
 * Recovery phase configuration options
 *
 * **Korean**: 복귀 설정
 *
 * @category Animation
 * @korean 복귀설정
 */
export interface RecoveryPhaseConfig {
  /**
   * Duration of recovery phase in seconds (default: 0.2s = 200ms)
   * Recommended range: 0.15 - 0.25 seconds
   * **Korean**: 복귀 시간
   */
  readonly duration?: number;

  /**
   * Percentage of return in intermediate keyframe (default: 0.8 = 80%)
   * **Korean**: 중간 복귀 비율
   */
  readonly intermediateReturnPercent?: number;

  /**
   * Initial muscle tension level at peak technique (default: 1.0 = 100%)
   * **Korean**: 최대 근육 긴장도
   */
  readonly peakMuscleTension?: number;

  /**
   * Muscle tension at intermediate recovery (default: 0.4 = 40%)
   * **Korean**: 중간 근육 긴장도
   */
  readonly intermediateMuscleTension?: number;

  /**
   * Final muscle tension in relaxed state (default: 0.1 = 10%)
   * **Korean**: 최종 근육 긴장도
   */
  readonly finalMuscleTension?: number;

  /**
   * Whether to use ease-out interpolation (default: true)
   * **Korean**: 부드러운 감속 사용
   */
  readonly useEaseOut?: boolean;
}

/**
 * Validate recovery phase quality
 *
 * **Korean**: 복귀 단계 품질 검증
 *
 * Checks if an animation has proper recovery phase characteristics:
 * - Has at least 2 recovery keyframes
 * - Recovery duration between 150-250ms
 * - Uses ease-out interpolation
 * - Returns to neutral position
 *
 * @param animation - Animation to validate
 * @returns Validation result with details
 *
 * @korean 복귀품질검증
 */
interface RecoveryValidationResult {
  /** Whether animation has valid recovery phase */
  readonly isValid: boolean;
  /** Validation issues found */
  readonly issues: string[];
  /** Recovery duration in milliseconds */
  readonly recoveryDuration: number;
  /** Number of recovery keyframes */
  readonly recoveryKeyframes: number;
}

/**
 * Validate recovery phase in animation
 *
 * @param animation - Animation to validate
 * @returns Validation result
 *
 * @korean 복귀검증
 */
export function validateRecoveryPhase(
  animation: SkeletalAnimation
): RecoveryValidationResult {
  const issues: string[] = [];

  if (animation.keyframes.length < 3) {
    issues.push(
      "Animation has fewer than 3 keyframes (needs at least 3 for recovery)"
    );
    return {
      isValid: false,
      issues,
      recoveryDuration: 0,
      recoveryKeyframes: 0,
    };
  }

  // Recovery phase runs from the PEAK keyframe to the final keyframe.
  // The peak is located by declared hit timing (canonical clips stage
  // guard/load/chamber/launch/peak/rechamber/settle/neutral, so index
  // arithmetic like "third-to-last" silently lands on an early recovery
  // key); legacy enhanced clips without timing fall back to the
  // third-to-last key, where addRecoveryPhase appended its two keys.
  const lastKeyframe = animation.keyframes[animation.keyframes.length - 1];
  const byName = getAnimationHitTiming(animation.name as AnimationType);
  const mappedType = byName ? undefined : getAnimationTypeForTechnique(animation.name);
  const peakTime =
    byName?.hitWindow.peakTime ??
    (mappedType ? getAnimationHitTiming(mappedType)?.hitWindow.peakTime : undefined);
  const peakKeyframe =
    peakTime !== undefined
      ? findPeakKeyframe(animation.keyframes, peakTime)
      : animation.keyframes[animation.keyframes.length - 3];

  const recoveryDuration =
    (lastKeyframe.time - (peakKeyframe?.time ?? lastKeyframe.time)) * 1000; // ms
  const recoveryKeyframes = peakKeyframe
    ? animation.keyframes.length - 1 - animation.keyframes.indexOf(peakKeyframe)
    : 2;

  // Validate duration
  if (recoveryDuration < 150) {
    issues.push(
      `Recovery duration too short: ${recoveryDuration.toFixed(
        0
      )}ms (minimum: 150ms)`
    );
  }
  if (recoveryDuration > 250) {
    issues.push(
      `Recovery duration too long: ${recoveryDuration.toFixed(
        0
      )}ms (maximum: 250ms)`
    );
  }

  // Validate easing - both ease-out and ease-in are acceptable for recovery
  // ease-out is preferred but ease-in can also work for final deceleration
  const acceptableEasings = ["ease-out", "ease-in"];
  if (!acceptableEasings.includes(lastKeyframe.easing ?? "")) {
    issues.push(
      `Last keyframe should use ease-out or ease-in interpolation, found: ${lastKeyframe.easing}`
    );
  }

  // Canonical clips finish on their authored guard, not on a zero-rotation
  // rest skeleton. Compare orientations (rather than Euler components) so a
  // completed 2π spin is the same rendered guard without hiding a wrong pose.
  const firstKeyframe = animation.keyframes[0];
  const sameOrientation = (
    a: { x: number; y: number; z: number; order?: string },
    b: { x: number; y: number; z: number; order?: string },
  ) => {
    const qa = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(a.x, a.y, a.z, (a.order ?? "XYZ") as THREE.EulerOrder),
    );
    const qb = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(b.x, b.y, b.z, (b.order ?? "XYZ") as THREE.EulerOrder),
    );
    return Math.abs(qa.dot(qb)) >= 1 - 1e-6;
  };
  const samePosition = (
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
  ) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-6;
  const returnsToAuthoredGuard =
    animation.keyframes.length >= 5 &&
    firstKeyframe.boneRotations.size === lastKeyframe.boneRotations.size &&
    [...firstKeyframe.boneRotations].every(([bone, rotation]) => {
      const end = lastKeyframe.boneRotations.get(bone);
      return end ? sameOrientation(rotation, end) : false;
    }) &&
    [...firstKeyframe.bonePositions].every(([bone, position]) => {
      const end = lastKeyframe.bonePositions.get(bone);
      return end ? samePosition(position, end) : false;
    });

  // Legacy enhanced clips still use the neutral-zero convention. Accept that
  // convention too, including a whole-turn pelvis yaw (2π, 회전 발차기).
  const isNeutralRotation = (bone: string, rotation: { x: number; y: number; z: number }) => {
    const isFullTurn =
      bone === BoneName.PELVIS &&
      Math.abs(Math.abs(rotation.y) - Math.PI * 2) <= 0.05;
    if (Math.abs(rotation.x) > 0.01) return false;
    if (Math.abs(rotation.z) > 0.01) return false;
    if (Math.abs(rotation.y) <= 0.01) return true;
    return isFullTurn;
  };
  if (!returnsToAuthoredGuard) {
    let hasNonZeroRotation = false;
    lastKeyframe.boneRotations.forEach((rotation, bone) => {
      if (!isNeutralRotation(bone, rotation)) {
        hasNonZeroRotation = true;
      }
    });

    if (hasNonZeroRotation) {
      issues.push("Final keyframe should return to the authored guard or neutral position");
    }
  }

  return {
    isValid: issues.length === 0,
    issues,
    recoveryDuration,
    recoveryKeyframes,
  };
}

