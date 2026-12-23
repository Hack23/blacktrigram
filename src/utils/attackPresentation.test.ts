/**
 * Tests for `getAttackPresentation` — training-mode impact timing.
 *
 * `impactFrame` must align with the clip's authored hit-window peak (the
 * frame at which the skeletal pose reaches maximum extension), so visual
 * impact, skeletal hit pose, and animation-type hit timing agree.
 *
 * @category Tests
 * @korean 공격연출타이밍테스트
 */

import { describe, expect, it } from "vitest";
import { getAttackPresentation } from "./attackPresentation";
import { getAnimationHitTiming } from "@/systems/animation/core/AnimationHitTiming";
import { getAnimationTypeForTechnique } from "@/data/techniqueMappings";
import type { AnimationType } from "@/systems/animation";

const TARGET_ANIMATION_FPS = 60;

/** Peak contact time for an AnimationType key or technique ID. */
function peakTimeFor(name: string): number {
  const mapped = getAnimationTypeForTechnique(name);
  const timing = getAnimationHitTiming((mapped ?? name) as AnimationType);
  if (!timing) throw new Error(`no hit timing registered for "${name}"`);
  return timing.hitWindow.peakTime;
}

describe("getAttackPresentation", () => {
  it("aligns impactFrame with the animation type's hit-window peak", () => {
    const presentation = getAttackPresentation("jab");
    expect(presentation.impactFrame).toBe(
      Math.round(peakTimeFor("jab") * TARGET_ANIMATION_FPS),
    );
  });

  it("resolves technique IDs through their declared combat type", () => {
    for (const id of [
      "geon_heavenly_fist",
      "tae_wrist_lock",
      "jin_tornado_kick",
      "gon_ground_pound",
      "son_flowing_push",
      "darkops_temple_strike",
    ]) {
      expect(
        getAnimationTypeForTechnique(id),
        `${id} should map to a combat AnimationType`,
      ).toBeTruthy();
      expect(getAttackPresentation(id).impactFrame).toBe(
        Math.round(peakTimeFor(id) * TARGET_ANIMATION_FPS),
      );
    }
  });

  it("matches the clip's peak keyframe time (pose peak == impact frame)", () => {
    for (const id of ["geon_heavenly_fist", "jin_tornado_kick", "tae_wrist_lock"]) {
      const { impactFrame } = getAttackPresentation(id);
      const peakTime = peakTimeFor(id);
      // Within one frame of the authored peak.
      expect(Math.abs(impactFrame / TARGET_ANIMATION_FPS - peakTime)).toBeLessThan(
        1 / TARGET_ANIMATION_FPS + 1e-9,
      );
    }
  });

  it("fires the tornado kick at its late peak, not mid-windup", () => {
    const { duration, impactFrame } = getAttackPresentation("jin_tornado_kick");
    const ratio = impactFrame / (duration * TARGET_ANIMATION_FPS);
    // Peak at 0.65s of a 0.851s clip — well past the old fixed 40%.
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.85);
  });

  it("falls back to 40% of duration for clips without a hit window", () => {
    const presentation = getAttackPresentation("unknown_clip_xyz");
    const frames = Math.max(
      1,
      Math.round(presentation.duration * TARGET_ANIMATION_FPS),
    );
    expect(presentation.impactFrame).toBe(Math.round(frames * 0.4));
  });

  it("always yields a frame within the clip", () => {
    for (const name of [
      "jab",
      "cross",
      "geon_heavenly_fist",
      "jin_tornado_kick",
      "unknown_clip_xyz",
    ]) {
      const { duration, impactFrame } = getAttackPresentation(name);
      const frames = Math.max(1, Math.round(duration * TARGET_ANIMATION_FPS));
      expect(impactFrame).toBeGreaterThanOrEqual(1);
      expect(impactFrame).toBeLessThanOrEqual(frames);
    }
  });
});
