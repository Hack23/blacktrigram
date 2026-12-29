/**
 * Movement clips used by animation states and visual fallbacks.
 *
 * The pivot clips are used for turns; duck and lean-back back the non-combat
 * AnimationType states. Other movement variants were not playback requests.
 *
 * @module systems/animation/MovementAnimations
 * @korean 이동애니메이션
 */

import type { SkeletalAnimation } from "@/types/skeletal";
import { MartialArtsAnimationBuilder } from "../builders/MartialArtsAnimationBuilder";

/** Left Pivot - 왼쪽피봇 */
export const MOVEMENT_PIVOT_LEFT_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("movement_pivot_left", "왼쪽피봇")
    .asMovement(0.28)
    .rotate(0.14)
    .recover(0.14)
    .build();

/** Right Pivot - 오른쪽피봇 */
export const MOVEMENT_PIVOT_RIGHT_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("movement_pivot_right", "오른쪽피봇")
    .asMovement(0.28)
    .rotate(0.14)
    .recover(0.14)
    .build();

/** Duck - 덕 */
export const MOVEMENT_DUCK_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("movement_duck", "덕")
    .asMovement(0.3)
    .duck(0.15)
    .recover(0.15)
    .build();

/** Lean Back - 린백 */
export const MOVEMENT_LEAN_BACK_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("movement_lean_back", "린백")
    .asMovement(0.28)
    .lean(0.14)
    .recover(0.14)
    .build();

/** The complete set of movement clips owned by this playback catalog. */
export const MOVEMENT_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> =
  new Map([
    ["movement_pivot_left", MOVEMENT_PIVOT_LEFT_ANIMATION],
    ["movement_pivot_right", MOVEMENT_PIVOT_RIGHT_ANIMATION],
    ["movement_duck", MOVEMENT_DUCK_ANIMATION],
    ["movement_lean_back", MOVEMENT_LEAN_BACK_ANIMATION],
  ]);
