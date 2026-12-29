/**
 * Trigram Guard Pose Map
 *
 * Direct access to the canonical per-stance guard poses (arms, legs,
 * torso, pelvis) from `catalogs/StanceGuardPoses`, keyed by trigram
 * stance. Consumers apply the pose values themselves (locomotion
 * blending, hand-pose selection); the former apply-to-config helpers
 * were removed when their only caller (a builder guard method) was
 * deleted as unused.
 *
 * @module systems/animation/builders/TrigramGuardApplicator
 * @korean 팔괘방어자세맵
 */

import { TrigramStance } from "@/types/common";
import type { StanceGuardPose } from "@/types/skeletal";
import {
  GAM_WATER_GUARD_POSE,
  GAN_MOUNTAIN_GUARD_POSE,
  GEON_HIGH_GUARD_POSE,
  GON_EARTH_GUARD_POSE,
  JIN_THUNDER_GUARD_POSE,
  LI_FIRE_GUARD_POSE,
  SON_WIND_GUARD_POSE,
  TAE_FLUID_GUARD_POSE,
} from "../catalogs/StanceGuardPoses";

// ═══════════════════════════════════════════════════════════════════════════
// DIRECT GUARD POSE ACCESS MAP (For performance in locomotion)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Direct access to guard poses by trigram stance name
 * Avoids repeated function calls in animation loops
 *
 * @korean 방어자세직접접근맵
 */
export const TRIGRAM_GUARD_POSES: Readonly<
  Record<TrigramStance, StanceGuardPose>
> = {
  [TrigramStance.GEON]: GEON_HIGH_GUARD_POSE,
  [TrigramStance.TAE]: TAE_FLUID_GUARD_POSE,
  [TrigramStance.LI]: LI_FIRE_GUARD_POSE,
  [TrigramStance.JIN]: JIN_THUNDER_GUARD_POSE,
  [TrigramStance.SON]: SON_WIND_GUARD_POSE,
  [TrigramStance.GAM]: GAM_WATER_GUARD_POSE,
  [TrigramStance.GAN]: GAN_MOUNTAIN_GUARD_POSE,
  [TrigramStance.GON]: GON_EARTH_GUARD_POSE,
} as const;
