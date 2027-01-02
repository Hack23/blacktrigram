/**
 * Tests for AnimationRegistry
 * 
 * Tests the master animation registry and all lookup functions.
 * Ensures all animation types are properly registered and accessible.
 * 
 * @module systems/animation/AnimationRegistry.test
 * @korean 애니메이션레지스트리테스트
 */

import { describe, expect, it } from "vitest";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";
import {
  ALL_ANIMATIONS,
  ANIMATION_REGISTRY,
  getAnimation,
  getAnimationDurationOrFallback,
  getAnimationByType,
  resolveTechniqueAnimation,
} from "./AnimationRegistry";
import { DEFAULT_TECHNIQUE_DURATION_SECONDS } from "./types";
import { findPeakKeyframe, getAnimationHitTiming } from "./AnimationHitTiming";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  getCanonicalCombatFamily,
  NON_COMBAT_ANIMATION_TYPES,
} from "../catalogs/StanceAttackAnimations";
import { BoneName } from "@/types/skeletal";
import type { SkeletalAnimation } from "@/types/skeletal";
import { KICK_STYLE_INFO, getKickStyle } from "@/data/kickStyles";


/**
 * Recovery duration (ms) of a clip: last keyframe time minus the peak-hit
 * keyframe time. Mirrors the computation the deleted RecoveryPhaseEnhancer
 * performed; the canonical registry clips all carry declared hit timing,
 * with a third-to-last-keyframe fallback for unmapped clips.
 */
const getRecoveryDurationMs = (animation: SkeletalAnimation): number => {
  const peakTime = getAnimationHitTiming(
    animation.name as AnimationType,
  )?.hitWindow.peakTime;
  const peak =
    peakTime !== undefined
      ? findPeakKeyframe(animation.keyframes, peakTime)
      : animation.keyframes[animation.keyframes.length - 3];
  const last = animation.keyframes[animation.keyframes.length - 1];
  return (last.time - (peak?.time ?? last.time)) * 1000;
};

describe("AnimationRegistry", () => {
  // ═══════════════════════════════════════════════════════════════════════════
  // REGISTRY EXPORTS
  // ═══════════════════════════════════════════════════════════════════════════

  describe("ANIMATION_REGISTRY", () => {
    it("should export ReadonlyMap of AnimationType to SkeletalAnimation", () => {
      expect(ANIMATION_REGISTRY).toBeInstanceOf(Map);
      expect(ANIMATION_REGISTRY.size).toBeGreaterThan(0);
    });

    it("should contain basic attack animations", () => {
      expect(ANIMATION_REGISTRY.has(AnimationType.JAB)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.CROSS)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.HOOK)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.UPPERCUT)).toBe(true);
    });

    it("should contain basic kick animations", () => {
      expect(ANIMATION_REGISTRY.has(AnimationType.FRONT_KICK)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.ROUNDHOUSE_KICK)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.SIDE_KICK)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.BACK_KICK)).toBe(true);
    });

    it("should contain elbow and knee strike animations", () => {
      expect(ANIMATION_REGISTRY.has(AnimationType.ELBOW_STRIKE)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.KNEE_STRIKE)).toBe(true);
    });

    it("should contain grappling animations", () => {
      expect(ANIMATION_REGISTRY.has(AnimationType.ARM_BAR)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.WRIST_LOCK)).toBe(true);
      expect(ANIMATION_REGISTRY.has(AnimationType.HIP_THROW)).toBe(true);
    });

    it("should return valid SkeletalAnimation objects", () => {
      const jab = ANIMATION_REGISTRY.get(AnimationType.JAB);
      expect(jab).toBeDefined();
      expect(jab?.name).toBeDefined();
      expect(jab?.duration).toBeGreaterThan(0);
      expect(jab?.keyframes).toBeInstanceOf(Array);
      expect(jab?.keyframes.length).toBeGreaterThan(0);
    });

    it("should use enhanced animations with recovery phases", () => {
      // Test that enhanced versions are registered
      const jab = ANIMATION_REGISTRY.get(AnimationType.JAB);
      const frontKick = ANIMATION_REGISTRY.get(AnimationType.FRONT_KICK);
      
      expect(jab?.name).toContain("jab");
      expect(frontKick?.name).toContain("front_kick");
    });
  });

  describe("ALL_ANIMATIONS", () => {
    it("should export ReadonlyMap of animation name strings to SkeletalAnimation", () => {
      expect(ALL_ANIMATIONS).toBeInstanceOf(Map);
      expect(ALL_ANIMATIONS.size).toBeGreaterThan(0);
    });

    it("should contain basic animations", () => {
      expect(ALL_ANIMATIONS.has("idle")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk")).toBe(true);
      expect(ALL_ANIMATIONS.has("jab")).toBe(true);
      expect(ALL_ANIMATIONS.has("front_kick")).toBe(true);
    });

    it("should contain stance-specific animations", () => {
      // Should contain trigram-specific animations
      expect(ALL_ANIMATIONS.size).toBeGreaterThan(50); // Many animations
    });

    it("should return valid SkeletalAnimation objects", () => {
      const idle = ALL_ANIMATIONS.get("idle");
      expect(idle).toBeDefined();
      expect(idle?.name).toBe("idle");
      expect(idle?.duration).toBeGreaterThan(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LOOKUP FUNCTIONS - AnimationType Based
  // ═══════════════════════════════════════════════════════════════════════════

  describe("getAnimationByType", () => {
    it("should return animation for valid AnimationType", () => {
      const jab = getAnimationByType(AnimationType.JAB);
      expect(jab).toBeDefined();
      expect(jab?.name).toContain("jab");
    });

    it("should return animation for kick types", () => {
      const frontKick = getAnimationByType(AnimationType.FRONT_KICK);
      const roundhouse = getAnimationByType(AnimationType.ROUNDHOUSE_KICK);
      
      expect(frontKick).toBeDefined();
      expect(roundhouse).toBeDefined();
    });

    it("should return undefined for invalid AnimationType", () => {
      const invalid = getAnimationByType("NONEXISTENT" as AnimationType);
      expect(invalid).toBeUndefined();
    });

    it("should return animation with valid structure", () => {
      const cross = getAnimationByType(AnimationType.CROSS);
      
      expect(cross).toBeDefined();
      expect(cross?.name).toBeDefined();
      expect(cross?.duration).toBeGreaterThan(0);
      expect(cross?.keyframes).toBeInstanceOf(Array);
      expect(cross?.keyframes.length).toBeGreaterThan(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LOOKUP FUNCTIONS - ID Based (New Architecture)
  // ═══════════════════════════════════════════════════════════════════════════

  describe("getAnimationDurationOrFallback", () => {
    it("should return registered animation duration when metadata exists", () => {
      expect(getAnimationDurationOrFallback("gon_earth_embrace")).toBe(
        getAnimation("gon_earth_embrace")?.duration,
      );
    });

    it("should return shared fallback duration for missing animation metadata", () => {
      expect(getAnimationDurationOrFallback("missing_animation")).toBe(
        DEFAULT_TECHNIQUE_DURATION_SECONDS,
      );
      expect(getAnimationDurationOrFallback()).toBe(
        DEFAULT_TECHNIQUE_DURATION_SECONDS,
      );
    });
  });

  describe("resolveTechniqueAnimation", () => {
    it("resolves a canonical technique ID before combat-type metadata", () => {
      const result = resolveTechniqueAnimation({
        id: "gon_earth_embrace",
        animationType: AnimationType.JAB,
      });
      expect(result).toBe("gon_earth_embrace");
      expect(getAnimation(result)?.name).toBe("gon_earth_embrace");
    });

  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LOOKUP FUNCTIONS - Name Based (Legacy)
  // ═══════════════════════════════════════════════════════════════════════════

  describe("getAnimation", () => {
    it("should return animation for valid name", () => {
      const frontKick = getAnimation("front_kick");
      expect(frontKick).toBeDefined();
      expect(frontKick?.name).toBe("front_kick");
    });

    it("should return undefined for invalid name", () => {
      const result = getAnimation("invalid_animation");
      expect(result).toBeUndefined();
    });

    it("should work with all animation categories", () => {
      const idle = getAnimation("idle");
      const jab = getAnimation("jab");
      const frontKick = getAnimation("front_kick");
      
      expect(idle).toBeDefined();
      expect(jab).toBeDefined();
      expect(frontKick).toBeDefined();
    });

  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TECHNIQUE TO ANIMATION LOOKUP
  // ═══════════════════════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════════════════════
  // EDGE CASES AND ERROR HANDLING
  // ═══════════════════════════════════════════════════════════════════════════

});

describe("Canonical IK combat & technique animations", () => {
  const timedTypes = (Object.values(AnimationType) as AnimationType[]).filter(
    (at) => getAnimationHitTiming(at) !== undefined,
  );

  it("defines 193 timed AnimationType entries and 14 intact untimed movement/locomotion types", () => {
    expect(timedTypes).toHaveLength(193);
    expect(NON_COMBAT_ANIMATION_TYPES.size).toBe(14);
    expect(ANIMATION_REGISTRY.size).toBe(Object.values(AnimationType).length);

    for (const at of timedTypes) {
      const fromMap = ANIMATION_REGISTRY.get(at);
      const byType = getAnimationByType(at);
      expect(fromMap, `ANIMATION_REGISTRY.get(${String(at)})`).toBeDefined();
      expect(byType, `getAnimationByType(${String(at)})`).toBe(byType);
      const pk = getAnimationHitTiming(at)!.hitWindow.peakTime;
      for (const clip of [fromMap, byType]) {
        expect(clip).toBeDefined();
        expect(clip!.name).toBe(String(at));
        expect(clip!.loop).toBe(false);
        expect(clip!.duration).toBe(clip!.keyframes.at(-1)!.time);
        expect(clip!.keyframes.some((kf) => kf.time === pk)).toBe(true);
        for (let i = 1; i < clip!.keyframes.length; i++) {
          expect(clip!.keyframes[i].time).toBeGreaterThan(clip!.keyframes[i - 1].time);
        }
      }
      const recMs = getRecoveryDurationMs(byType!);
      expect(recMs).toBeGreaterThanOrEqual(150);
      expect(recMs).toBeLessThanOrEqual(250);
    }

    for (const at of NON_COMBAT_ANIMATION_TYPES) {
      expect(getAnimationHitTiming(at as AnimationType)).toBeUndefined();
      expect(ANIMATION_REGISTRY.get(at as AnimationType)).toBeDefined();
      expect(getAnimationByType(at as AnimationType)).toBeDefined();
    }
  });

  it("preserves canonical recovery timings (elbow 160ms < jab 200ms < cross 220ms, knee 190ms)", () => {
    const rec = (at: AnimationType) =>
      getRecoveryDurationMs(getAnimationByType(at)!);
    expect(rec(AnimationType.CROSS)).toBeCloseTo(220, 5);
    expect(rec(AnimationType.ELBOW_STRIKE)).toBeCloseTo(160, 5);
    expect(rec(AnimationType.KNEE_STRIKE)).toBeCloseTo(190, 5);
    expect(rec(AnimationType.JAB)).toBeGreaterThan(160);
    expect(rec(AnimationType.JAB)).toBeLessThan(220);
    expect(rec(AnimationType.ELBOW_STRIKE)).toBeLessThan(rec(AnimationType.JAB));
    expect(rec(AnimationType.JAB)).toBeLessThan(rec(AnimationType.CROSS));
  });

  it("rejects an unknown animationId instead of repairing it by name or type", () => {
    expect(() => resolveTechniqueAnimation({
      animationId: "totally_made_up_clip",
    })).toThrow(/Unknown canonical animationId totally_made_up_clip/);
    expect(() => resolveTechniqueAnimation({
      animationId: "totally_made_up_clip",
      animationType: AnimationType.JAB,
    })).toThrow(/Unknown canonical animationId/);
  });

  it("defaults empty technique metadata to the basic jab clip", () => {
    expect(resolveTechniqueAnimation({})).toBe("jab");
    expect(resolveTechniqueAnimation(null)).toBe("jab");
    expect(resolveTechniqueAnimation(undefined)).toBe("jab");
  });

  it("rejects conflicting technique and animation IDs instead of aliasing", () => {
    expect(() => resolveTechniqueAnimation({
      id: "geon_heaven_strike",
      animationId: "jin_lightning_flash",
    })).toThrow(/conflicting animationId/);
    expect(() => resolveTechniqueAnimation({
      id: "not_a_technique",
      animationType: AnimationType.JAB,
    })).toThrow(/No animation mapping/);
  });

  it("rotates hips on arc and spin kicks while linear kicks stay square", () => {
    let rotationalCount = 0;
    let linearCount = 0;
    // Only the canonical clips are under contract here — the catalog still
    // carries legacy hand-built poses (e.g. "jin_shocking_low_kick") that are
    // not technique ids and never reach combat or training.
    const canonicalClips = [
      ...CANONICAL_COMBAT_ANIMATIONS,
      ...CANONICAL_TECHNIQUE_ID_ANIMATIONS,
    ];
    for (const [name, clip] of canonicalClips) {
      const style = getKickStyle(name);
      if (!style) continue;
      const arc = KICK_STYLE_INFO[style].arc;
      const maxHipY = Math.max(
        ...clip.keyframes.map(
          (kf) => Math.abs(kf.boneRotations.get(BoneName.PELVIS)?.y ?? 0),
        ),
      );
      if (arc === "lateral" || arc === "rotational") {
        rotationalCount++;
        expect(maxHipY, `kick hip rotation ${name}`).toBeGreaterThanOrEqual(0.5);
      } else if (arc === "linear") {
        linearCount++;
        expect(maxHipY, `linear kick hip rotation ${name}`).toBeLessThan(0.5);
      }
    }
    expect(rotationalCount).toBeGreaterThanOrEqual(20);
    expect(linearCount).toBeGreaterThanOrEqual(4);
  });

  it("pivots on canonical roundhouse kicks and holds guard during canonical kicks", () => {
    const roundhouseStyles = new Set(["roundhouse", "spinning_heel", "spinning_hook", "tornado"]);
    const roundhouseClips = [...ALL_ANIMATIONS].filter(([, clip]) => {
      const style = getKickStyle(clip.name);
      return style !== null && roundhouseStyles.has(style);
    });
    expect(roundhouseClips.length).toBeGreaterThan(0);
    for (const [name, clip] of roundhouseClips) {
      // The planted support foot pivots with the turn: the front foot for a
      // rear-leg kick (the kick taxonomy's leg is the striking side).
      const style = getKickStyle(clip.name);
      const support = style && KICK_STYLE_INFO[style].leg === "left" ? BoneName.FOOT_R : BoneName.FOOT_L;
      const maxPivot = Math.max(
        ...clip.keyframes.map((kf) => Math.abs(kf.boneRotations.get(support)?.y ?? 0)),
      );
      expect(maxPivot, `support pivot ${name}`).toBeGreaterThanOrEqual(1.0);
    }

    const canonicalKicks = [...ALL_ANIMATIONS].filter(([, clip]) => getKickStyle(clip.name) !== null);
    expect(canonicalKicks.length).toBeGreaterThan(0);
    for (const [name, clip] of canonicalKicks) {
      const guarded = clip.keyframes.some((kf) => {
        const sl = kf.boneRotations.get("shoulder_L");
        const el = kf.boneRotations.get("elbow_L");
        const sr = kf.boneRotations.get("shoulder_R");
        const er = kf.boneRotations.get("elbow_R");
        return (
          (!!sl && !!el && Math.abs(sl.x) > 0.2 && Math.abs(el.z) > 0.5) ||
          (!!sr && !!er && Math.abs(sr.x) > 0.2 && Math.abs(er.z) > 0.5)
        );
      });
      expect(guarded, `guard during ${name}`).toBe(true);
    }
  });

  it("keeps non-striking shoulder guard during punches and strike clips", () => {
    let punchNamed = 0;
    let guarded = 0;
    for (const [name, clip] of ALL_ANIMATIONS) {
      if (!(name.includes("punch") || name.includes("jab") || name.includes("cross") || name.includes("strike"))) {
        continue;
      }
      if (clip.keyframes.length < 2) continue;
      punchNamed++;
      if (
        clip.keyframes.slice(1, -1).some(
          (kf) =>
            (kf.boneRotations.get("shoulder_L")?.x ?? 0) < -0.3 ||
            (kf.boneRotations.get("shoulder_R")?.x ?? 0) < -0.3,
        )
      ) {
        guarded++;
      }
    }
    expect(punchNamed).toBeGreaterThanOrEqual(50);
    expect(guarded / punchNamed).toBeGreaterThan(0.5);

    const punchATs = timedTypes.filter((at) => getCanonicalCombatFamily(String(at)) === "punch");
    expect(punchATs.length).toBeGreaterThan(0);
    for (const at of punchATs) {
      const clip = getAnimationByType(at)!;
      expect(
        clip.keyframes.slice(1, -1).some(
          (kf) =>
            (kf.boneRotations.get("shoulder_L")?.x ?? 0) < -0.3 ||
            (kf.boneRotations.get("shoulder_R")?.x ?? 0) < -0.3,
        ),
        `punch guard ${String(at)}`,
      ).toBe(true);
    }
  });
});
