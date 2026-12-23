/**
 * Visual timing for attack techniques.
 *
 * Bridges the gap between combat data (duration) and skeletal animation
 * systems, providing frame-accurate presentation data for training mode.
 *
 * @category Systems/Animation
 * @korean 공격연출타이밍
 */

import {
  TARGET_ANIMATION_FPS,
  getAnimationDurationOrFallback,
} from "../systems/animation";
import { getAnimationHitTiming } from "../systems/animation/core/AnimationHitTiming";
import { getAnimationTypeForTechnique } from "../data/techniqueMappings";
import type { AnimationType } from "../systems/animation";

/**
 * Default fraction of the clip at which an unknown animation "lands"
 * (legacy behaviour for clips without a registered hit window).
 */
const DEFAULT_IMPACT_RATIO = 0.4;

/**
 * Peak contact time (seconds) for an attack clip name.
 *
 * Accepts either an `AnimationType` key directly or a technique ID
 * (e.g. `tae_wrist_lock`) whose declared combat type carries the hit window.
 * Returns `undefined` when neither resolves.
 */
function resolvePeakTimeSeconds(animationName: string): number | undefined {
  const direct = getAnimationHitTiming(animationName as AnimationType);
  if (direct) return direct.hitWindow.peakTime;
  const mappedType = getAnimationTypeForTechnique(animationName);
  if (mappedType) {
    const timing = getAnimationHitTiming(mappedType);
    if (timing) return timing.hitWindow.peakTime;
  }
  return undefined;
}

/**
 * Get visual timing information for an attack animation.
 *
 * `impactFrame` is aligned with the clip's authored hit-window peak
 * (`getAnimationHitTiming(...).hitWindow.peakTime`) — the same peak the
 * skeletal pose reaches — so visual impact, skeletal hit pose, and the
 * animation type's hit timing all agree on combat frames. Clips without a
 * registered hit window fall back to 40% of the clip duration.
 *
 * @param animationName - Animation name (AnimationType key or technique ID)
 * @returns Presentation timing information (duration seconds, impactFrame)
 * @example
 * ```ts
 * const presentation = getAttackPresentation('geon_heavenly_fist');
 * // { duration: 0.75, impactFrame: 15 } // peak at 0.25s * 60fps
 * ```
 * @korean 기술 연출 정보 가져오기
 */
export function getAttackPresentation(animationName: string) {
  const duration = getAnimationDurationOrFallback(animationName);
  const frames = Math.max(1, Math.round(duration * TARGET_ANIMATION_FPS));
  const peakTime = resolvePeakTimeSeconds(animationName);
  const impactFrame =
    peakTime !== undefined
      ? Math.min(frames, Math.max(1, Math.round(peakTime * TARGET_ANIMATION_FPS)))
      : Math.round(frames * DEFAULT_IMPACT_RATIO);
  return {
    duration,
    impactFrame,
  };
}
