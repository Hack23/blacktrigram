/**
 * Animation Mirroring Utility - Left/Right Stance Reflection
 *
 * Provides utilities to mirror skeletal animations for left/right foot forward stances.
 * This enables single animation definitions to work for both orthodox and southpaw fighters.
 *
 * This module is a thin compatibility layer over the canonical laterality
 * transform in `core/LateralityTransform` — the one implementation wired into
 * production through `GuardedMotion`. It previously carried its own bone-pair
 * map that omitted UPPER_ARM, FOREARM, THIGH, SHIN and every finger bone, so
 * those bones silently failed to swap sides; delegating here keeps a single,
 * correct mirror for every bone in the rig.
 *
 * @module systems/animation/utils/AnimationMirror
 * @korean 애니메이션반전유틸리티
 * @deprecated Prefer `applyLaterality` / `mirrorClip` from the animation core.
 */

import * as THREE from "three";
import type {
  AnimationKeyframe,
  BoneName,
  SkeletalAnimation,
} from "../../../types/skeletal";
import {
  mirrorAnimationKeyframe,
  mirrorBoneName,
  mirrorEuler,
  mirrorPosition as mirrorPositionShared,
} from "../core/LateralityTransform";

/**
 * Lead foot indicator for stance side
 *
 * Orthodox: Left foot forward (traditional right-handed stance)
 * Southpaw: Right foot forward (traditional left-handed stance)
 *
 * @korean 선발발
 */
export type LeadFoot = "left" | "right";

/**
 * Stance side for combat positioning
 *
 * @korean 자세방향
 */
export type StanceSide = "orthodox" | "southpaw";

/**
 * Get the mirrored bone name (left ↔ right) for any paired bone in the rig,
 * including arm/leg intermediate bones and finger bones.
 *
 * @param bone - Original bone name
 * @returns Mirrored bone name (or same if center bone)
 *
 * @korean 반전된뼈대이름가져오기
 */
export function getMirroredBone(bone: BoneName): BoneName {
  return mirrorBoneName(bone) as BoneName;
}

/**
 * Mirror a rotation for the opposite side (X preserved, Y/Z negated).
 *
 * @korean 회전반전
 */
export function mirrorRotation(
  rotation: THREE.Euler,
  _bone?: BoneName,
): THREE.Euler {
  return mirrorEuler(rotation);
}

/**
 * Mirror a position vector for the opposite side (X negated).
 *
 * @korean 위치반전
 */
export function mirrorPosition(position: THREE.Vector3): THREE.Vector3 {
  return mirrorPositionShared(position);
}

/**
 * Mirror a single animation keyframe (bones swapped, rotations/positions
 * mirrored, hand poses and highlights swapped sides).
 *
 * @korean 키프레임반전
 */
export function mirrorKeyframe(keyframe: AnimationKeyframe): AnimationKeyframe {
  return mirrorAnimationKeyframe(keyframe);
}

/**
 * Mirror an entire skeletal animation for the opposite stance side.
 *
 * @korean 애니메이션반전
 */
export function mirrorAnimation(
  animation: SkeletalAnimation,
  options: {
    readonly nameSuffix?: string;
    readonly koreanNameSuffix?: string;
  } = {},
): SkeletalAnimation {
  const { nameSuffix = "_mirrored", koreanNameSuffix = "(반전)" } = options;

  const mirroredKeyframes = animation.keyframes.map((kf) => mirrorKeyframe(kf));

  return {
    ...animation,
    name: `${animation.name}${nameSuffix}`,
    koreanName: `${animation.koreanName || animation.name}${koreanNameSuffix}`,
    keyframes: mirroredKeyframes,
  };
}

/**
 * Get animation for specified stance side
 *
 * If the animation is already in the correct stance, returns as-is.
 * If not, mirrors the animation.
 *
 * @param animation - Base animation (orthodox)
 * @param leadFoot - Which foot should be forward
 * @param cache - Optional cache for mirrored animations
 * @returns Animation for the specified stance
 *
 * @korean 자세별애니메이션가져오기
 */
export function getAnimationForStance(
  animation: SkeletalAnimation,
  leadFoot: LeadFoot,
  cache?: Map<string, SkeletalAnimation>,
): SkeletalAnimation {
  // Orthodox stance (left foot forward) - use original
  if (leadFoot === "left") {
    return animation;
  }

  // Southpaw stance (right foot forward) - need mirrored version
  const cacheKey = `${animation.name}_southpaw`;

  if (cache?.has(cacheKey)) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- checked with has() above
    return cache.get(cacheKey)!;
  }

  const mirrored = mirrorAnimation(animation, {
    nameSuffix: "_southpaw",
    koreanNameSuffix: "(사우스포)",
  });

  cache?.set(cacheKey, mirrored);

  return mirrored;
}

// ═══════════════════════════════════════════════════════════════════════════
// STANCE UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Convert lead foot to stance side
 *
 * @param leadFoot - Which foot is forward
 * @returns Stance side name
 *
 * @korean 선발발에서자세방향변환
 */
export function leadFootToStanceSide(leadFoot: LeadFoot): StanceSide {
  return leadFoot === "left" ? "orthodox" : "southpaw";
}

/**
 * Convert stance side to lead foot
 *
 * @param stanceSide - Stance side name
 * @returns Which foot is forward
 *
 * @korean 자세방향에서선발발변환
 */
export function stanceSideToLeadFoot(stanceSide: StanceSide): LeadFoot {
  return stanceSide === "orthodox" ? "left" : "right";
}

/**
 * Get the opposite lead foot
 *
 * @param leadFoot - Current lead foot
 * @returns Opposite lead foot
 *
 * @korean 반대선발발가져오기
 */
export function getOppositeLeadFoot(leadFoot: LeadFoot): LeadFoot {
  return leadFoot === "left" ? "right" : "left";
}

/**
 * Get the rear foot based on lead foot
 *
 * @param leadFoot - Which foot is forward
 * @returns Which foot is in the rear
 *
 * @korean 후발발가져오기
 */
export function getRearFoot(leadFoot: LeadFoot): LeadFoot {
  return getOppositeLeadFoot(leadFoot);
}
