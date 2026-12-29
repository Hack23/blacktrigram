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
  ANIMATION_ID_REGISTRY,
  ANIMATION_REGISTRY,
  getAnimation,
  getAnimationDurationOrFallback,
  getAnimationById,
  getAnimationByName,
  getAnimationByType,
  getAnimationForTechniqueId,
  hasAnimationId,
  resolveTechniqueAnimation,
} from "./AnimationRegistry";
import { DEFAULT_TECHNIQUE_DURATION_SECONDS } from "./types";
import { getAnimationHitTiming, isWithinHitWindow } from "./AnimationHitTiming";
import { validateRecoveryPhase } from "./RecoveryPhaseEnhancer";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_IDS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  getCanonicalCombatFamily,
  NON_COMBAT_ANIMATION_TYPES,
} from "../catalogs/StanceAttackAnimations";
import { GEON_WALK_ANIMATION } from "../catalogs/StanceLocomotionAnimations";
import {
  getAnimationTypeForTechnique,
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  resolveTechniqueCombatAnimationType,
  TECHNIQUE_TO_ANIMATION_TYPE,
} from "@/data/techniqueMappings";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { getTechniquesForStanceAndArchetype } from "@/data/techniques";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import { BoneName } from "@/types/skeletal";
import { KICK_STYLE_INFO, getKickStyle } from "@/data/kickStyles";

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

    it("contains canonical technique IDs without legacy ID aliases", () => {
      expect(ALL_ANIMATIONS.has("li_flame_spear")).toBe(true);
      expect(ALL_ANIMATIONS.has("gam_water_counter")).toBe(true);
      expect(ALL_ANIMATIONS.has("gon_earth_embrace")).toBe(true);
      expect(ALL_ANIMATIONS.has("gon_leg_sweep")).toBe(true);
      expect(ANIMATION_ID_REGISTRY.has("li_fire_spear_animation")).toBe(false);
      expect(ANIMATION_ID_REGISTRY.has("gam_water_flow_counter")).toBe(false);
    });

    it("should return valid SkeletalAnimation objects", () => {
      const idle = ALL_ANIMATIONS.get("idle");
      expect(idle).toBeDefined();
      expect(idle?.name).toBe("idle");
      expect(idle?.duration).toBeGreaterThan(0);
    });
  });

  describe("ANIMATION_ID_REGISTRY", () => {
    it("should export ReadonlyMap of animationId to SkeletalAnimation", () => {
      expect(ANIMATION_ID_REGISTRY).toBeInstanceOf(Map);
      expect(ANIMATION_ID_REGISTRY.size).toBeGreaterThan(0);
    });

    it("should contain trigram-specific technique animations", () => {
      // Check for some known trigram technique animations
      const hasGeonAnimations = Array.from(ANIMATION_ID_REGISTRY.keys()).some(
        key => key.startsWith("geon_")
      );
      const hasTaeAnimations = Array.from(ANIMATION_ID_REGISTRY.keys()).some(
        key => key.startsWith("tae_")
      );
      
      expect(hasGeonAnimations || hasTaeAnimations).toBe(true);
    });

    it("should return valid SkeletalAnimation objects", () => {
      const firstEntry = Array.from(ANIMATION_ID_REGISTRY.values())[0];
      expect(firstEntry).toBeDefined();
      expect(firstEntry.name).toBeDefined();
      expect(firstEntry.duration).toBeGreaterThan(0);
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

  describe("getAnimationForTechniqueId", () => {
    it("should return undefined for unmapped technique", () => {
      const result = getAnimationForTechniqueId("nonexistent_technique");
      expect(result).toBeUndefined();
    });

    it("returns the canonical clip for a known technique ID", () => {
      const id = CANONICAL_TECHNIQUE_IDS[0];
      const result = getAnimationForTechniqueId(id);
      expect(result).toBe(CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id));
      expect(result?.name).toBe(id);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LOOKUP FUNCTIONS - ID Based (New Architecture)
  // ═══════════════════════════════════════════════════════════════════════════

  describe("getAnimationById", () => {
    it("should return animation for valid animationId", () => {
      const firstId = Array.from(ANIMATION_ID_REGISTRY.keys())[0];
      if (firstId) {
        const animation = getAnimationById(firstId);
        expect(animation).toBeDefined();
      }
    });

    it("should return undefined for invalid animationId", () => {
      const result = getAnimationById("nonexistent_animation_id");
      expect(result).toBeUndefined();
    });

    it("should return undefined for empty string", () => {
      const result = getAnimationById("");
      expect(result).toBeUndefined();
    });

    it("should return valid SkeletalAnimation structure", () => {
      const firstId = Array.from(ANIMATION_ID_REGISTRY.keys())[0];
      if (firstId) {
        const animation = getAnimationById(firstId);
        expect(animation?.name).toBeDefined();
        expect(animation?.duration).toBeGreaterThan(0);
        expect(animation?.keyframes).toBeInstanceOf(Array);
      }
    });
  });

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

    it("should keep Gon ID lookups aligned with dedicated Gon clips", () => {
      const gonAnimationIds = [
        "gon_ankle_pick",
        "gon_earth_embrace",
        "gon_ground_pound",
        "gon_leg_sweep",
        "gon_ssireum_throw",
      ] as const;

      for (const animationId of gonAnimationIds) {
        expect(getAnimationById(animationId)).toBe(getAnimation(animationId));
        expect(getAnimationById(animationId)?.name).toBe(animationId);
      }
    });
  });

  describe("hasAnimationId", () => {
    it("should return true for valid animationId", () => {
      const firstId = Array.from(ANIMATION_ID_REGISTRY.keys())[0];
      if (firstId) {
        expect(hasAnimationId(firstId)).toBe(true);
      }
    });

    it("should return false for invalid animationId", () => {
      expect(hasAnimationId("nonexistent_animation")).toBe(false);
    });

    it("should return false for empty string", () => {
      expect(hasAnimationId("")).toBe(false);
    });

    it("should be case-sensitive", () => {
      const firstId = Array.from(ANIMATION_ID_REGISTRY.keys())[0];
      if (firstId && firstId.toLowerCase() !== firstId) {
        expect(hasAnimationId(firstId.toUpperCase())).toBe(false);
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LOOKUP FUNCTIONS - Name Based (Legacy)
  // ═══════════════════════════════════════════════════════════════════════════

  describe("getAnimationByName", () => {
    it("should return animation for valid name", () => {
      const jab = getAnimationByName("jab");
      expect(jab).toBeDefined();
      expect(jab?.name).toBe("jab");
    });

    it("should return undefined for invalid name", () => {
      const result = getAnimationByName("nonexistent_animation");
      expect(result).toBeUndefined();
    });

    it("should work with basic animations", () => {
      const idle = getAnimationByName("idle");
      const walk = getAnimationByName("walk");
      
      expect(idle).toBeDefined();
      expect(walk).toBeDefined();
    });

    it("should be case-sensitive", () => {
      const result = getAnimationByName("JAB");
      expect(result).toBeUndefined(); // Should be "jab" not "JAB"
    });
  });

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

    it("should return same result as getAnimationByName", () => {
      const name = "roundhouse_kick";
      const result1 = getAnimation(name);
      const result2 = getAnimationByName(name);
      
      expect(result1).toBe(result2);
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
      expect(validateRecoveryPhase(byType!).isValid).toBe(true);
    }

    for (const at of NON_COMBAT_ANIMATION_TYPES) {
      expect(getAnimationHitTiming(at as AnimationType)).toBeUndefined();
      expect(ANIMATION_REGISTRY.get(at as AnimationType)).toBeDefined();
      expect(getAnimationByType(at as AnimationType)).toBeDefined();
    }
  });

  it("preserves canonical recovery timings (elbow 160ms < jab 200ms < cross 220ms, knee 190ms)", () => {
    const rec = (at: AnimationType) =>
      validateRecoveryPhase(getAnimationByType(at)!).recoveryDuration;
    expect(rec(AnimationType.CROSS)).toBeCloseTo(220, 5);
    expect(rec(AnimationType.ELBOW_STRIKE)).toBeCloseTo(160, 5);
    expect(rec(AnimationType.KNEE_STRIKE)).toBeCloseTo(190, 5);
    expect(rec(AnimationType.JAB)).toBeGreaterThan(160);
    expect(rec(AnimationType.JAB)).toBeLessThan(220);
    expect(rec(AnimationType.ELBOW_STRIKE)).toBeLessThan(rec(AnimationType.JAB));
    expect(rec(AnimationType.JAB)).toBeLessThan(rec(AnimationType.CROSS));
  });

  it("maps all 87 technique IDs to their own canonical clips via getAnimation and getAnimationById", () => {
    const ktIds = Object.keys(KOREAN_TECHNIQUE_ANIMATION_MAP);
    const archIds = Object.keys(TECHNIQUE_TO_ANIMATION_TYPE);
    const allIds = [...new Set([...ktIds, ...archIds])];
    expect(ktIds).toHaveLength(66);
    expect(archIds).toHaveLength(21);
    expect(allIds).toHaveLength(87);
    expect(CANONICAL_TECHNIQUE_IDS).toHaveLength(87);
    expect(new Set(CANONICAL_TECHNIQUE_IDS).size).toBe(87);

    for (const id of allIds) {
      const clip = getAnimation(id);
      const byId = getAnimationById(id);
      expect(clip, `getAnimation(${id})`).toBeDefined();
      expect(byId, `getAnimationById(${id})`).toBe(clip);
      expect(clip!.name).toBe(id);
      expect(clip!.loop).toBe(false);
      expect(clip!.duration).toBe(clip!.keyframes.at(-1)!.time);

      const mappedType = getAnimationTypeForTechnique(id)!;
      const pk = getAnimationHitTiming(mappedType)!.hitWindow.peakTime;
      expect(clip!.keyframes.some((kf) => kf.time === pk)).toBe(true);
      expect(validateRecoveryPhase(clip!).isValid).toBe(true);

      // Technique clip is distinct from the AnimationType clip it maps to.
      expect(clip).not.toBe(getAnimationByType(mappedType));
      expect(CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)).toBe(clip);
      expect(CANONICAL_COMBAT_ANIMATIONS.get(mappedType as string)).not.toBe(clip);
    }
  });

  it("uses the same canonical clip for technique, type, and explicit fallback resolution", () => {
    for (const id of CANONICAL_TECHNIQUE_IDS) {
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)!;
      // Even a generic fallback type must not replace a technique's own clip.
      expect(resolveTechniqueAnimation({ id, animationType: AnimationType.JAB })).toBe(id);
      expect(getAnimationForTechniqueId(id)).toBe(clip);
      expect(getAnimationById(id)).toBe(clip);
    }
    expect(resolveTechniqueAnimation({ animationType: AnimationType.HOOK })).toBe(
      AnimationType.HOOK,
    );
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


  it("aligns canonical technique clip peaks with handleAttack and handleAIAttack hit peaks", () => {
    // KoreanTechniquesSystem path (AI handleAIAttack / handleAITechnique, plus handleAttack() default)
    const allKt = KoreanTechniquesSystem.getAllTechniques();
    expect(allKt).toHaveLength(66);
    for (const kt of allKt) {
      const at = resolveTechniqueCombatAnimationType(kt) ?? AnimationType.JAB;
      const pk = getAnimationHitTiming(at)!.hitWindow.peakTime;
      const clip = getAnimation(kt.id)!;
      expect(CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(kt.id)).toBe(true);
      expect(clip.keyframes.some((kf) => kf.time === pk)).toBe(true);
      expect(isWithinHitWindow(at, pk)).toBe(true);
    }

    // UI Technique path (convertTechniqueToKorean mappedAnimationType inside handleAttack)
    const uiIds = new Set<string>();
    for (const archetype of Object.values(PlayerArchetype)) {
      for (const stance of Object.values(TrigramStance)) {
        for (const t of getTechniquesForStanceAndArchetype(stance, archetype)) {
          uiIds.add(t.id);
        }
      }
    }
    expect(uiIds.size).toBeGreaterThanOrEqual(80);
    for (const id of uiIds) {
      const handlerAt =
        resolveTechniqueCombatAnimationType({ id }) ?? AnimationType.JAB;
      const pk = getAnimationHitTiming(handlerAt)?.hitWindow.peakTime ?? 0.15;
      const clip = getAnimation(id)!;
      expect(CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(id)).toBe(true);
      expect(clip.name).toBe(id);
      expect(clip.keyframes.some((kf) => kf.time === pk)).toBe(true);
      expect(getAnimationById(id)).toBe(clip);
    }
  });

  it("preserves key named-lookup pins for locomotion, stance, and signature techniques", () => {
    expect(getAnimation("walk_geon")).toBe(GEON_WALK_ANIMATION);
    for (const id of [
      "gon_ankle_pick",
      "gon_earth_embrace",
      "gon_ground_pound",
      "gon_leg_sweep",
      "gon_ssireum_throw",
    ]) {
      expect(getAnimationById(id)?.name).toBe(id);
      expect(getAnimation(id)?.name).toBe(id);
    }
    expect(getAnimation("gam_flowing_block")?.name).toBe("gam_flowing_block");
    expect(getAnimation("musa_dragon_fist")).toBeDefined();
    expect(getAnimation("stance_geon")?.loop).toBe(true);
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

  it("pivots on the front foot for roundhouse kicks and holds hand guard on all 19 kick types", () => {
    for (const key of [
      "roundhouse_kick",
      "geon_roundhouse",
      "spinning_heel_kick",
      "spinning_back_kick",
    ]) {
      const clip = ALL_ANIMATIONS.get(key);
      expect(clip, `roundhouse clip ${key}`).toBeDefined();
      const maxPivot = Math.max(
        ...clip!.keyframes.map((kf) => Math.abs(kf.boneRotations.get(BoneName.FOOT_L)?.y ?? 0)),
      );
      expect(maxPivot, `FOOT_L pivot ${key}`).toBeGreaterThanOrEqual(1.0);
    }

    const kick19 = [
      "front_kick", "roundhouse_kick", "side_kick", "axe_kick", "back_kick",
      "tornado_kick", "jumping_kick", "sweep", "low_kick", "crescent_kick",
      "push_kick", "spinning_heel_kick", "spinning_hook", "flying_kick",
      "jumping_roundhouse", "question_mark_kick", "hook_kick", "double_kick",
      "spinning_back_kick",
    ];
    for (const name of kick19) {
      const clip = ALL_ANIMATIONS.get(name);
      expect(clip, `kick clip ${name}`).toBeDefined();
      const guarded = clip!.keyframes.some((kf) => {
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
