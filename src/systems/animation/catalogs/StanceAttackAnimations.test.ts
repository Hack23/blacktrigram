import { describe, expect, it } from "vitest";
import { getAnimationTypeForTechnique } from "../../../data/techniqueMappings";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  CANONICAL_TECHNIQUE_IDS,
  getAttackAnimation,
} from "./StanceAttackAnimations";

describe("canonical stance attack catalogs", () => {
  it("owns every combat AnimationType exactly once", () => {
    expect(CANONICAL_COMBAT_ANIMATIONS.size).toBe(193);
    for (const [name, clip] of CANONICAL_COMBAT_ANIMATIONS) {
      expect(clip.name).toBe(name);
      const techniqueClip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(name);
      expect(getAttackAnimation(name)).toBe(techniqueClip ?? clip);
    }
  });

  it("owns a distinct same-ID clip for every canonical technique", () => {
    expect(CANONICAL_TECHNIQUE_IDS).toHaveLength(87);
    expect(new Set(CANONICAL_TECHNIQUE_IDS).size).toBe(87);
    for (const id of CANONICAL_TECHNIQUE_IDS) {
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id);
      expect(clip).toBeDefined();
      expect(clip?.name).toBe(id);
      expect(getAttackAnimation(id)).toBe(clip);
    }
  });

  it("keeps technique peaks aligned with their mapped combat timing", () => {
    for (const [id, clip] of CANONICAL_TECHNIQUE_ID_ANIMATIONS) {
      const type = getAnimationTypeForTechnique(id);
      const timing = type ? getAnimationHitTiming(type) : undefined;
      expect(timing, id).toBeDefined();
      // Peak key located by declared time (8-key staged timeline), never index.
      const peakTime = timing!.hitWindow.peakTime;
      const peakKey = clip.keyframes.reduce((a, b) =>
        Math.abs(b.time - peakTime) < Math.abs(a.time - peakTime) ? b : a,
      );
      expect(peakKey.time).toBeCloseTo(peakTime, 5);
      expect(clip.keyframes.at(-1)?.time).toBeCloseTo(clip.duration, 5);
    }
  });

  it("does not resolve unknown or obsolete aliases", () => {
    expect(getAttackAnimation("not_a_technique")).toBeUndefined();
    expect(getAttackAnimation("geon_bone_breaking_strike_1")).toBeUndefined();
  });
});
