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
import { mirrorPosition as mirrorPositionShared } from "../core/LateralityTransform";

/**
 * Mirror a position vector for the opposite side (X negated).
 *
 * @korean 위치반전
 */
export function mirrorPosition(position: THREE.Vector3): THREE.Vector3 {
  return mirrorPositionShared(position);
}

// ═══════════════════════════════════════════════════════════════════════════
// STANCE UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

