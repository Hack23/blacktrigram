/**
 * Technique data integrity — cross-field invariants for all 66 techniques
 * (51 trigram stance + 15 Dark Ops).
 *
 * Guards the technique → animation pipeline at the data layer: identity
 * mapping, bilingual text, numeric sanity, stance/reach consistency, and the
 * combat adapter chain that schedules damage at the animation's hit peak.
 *
 * @module systems/trigram/techniqueDataIntegrity.test
 * @category Tests
 * @korean 기법데이터무결성테스트
 */

import { describe, expect, it } from "vitest";
import { KoreanTechniquesSystem } from "./KoreanTechniques";
import {
  getAnimationTypeForTechnique,
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  TECHNIQUE_TO_ANIMATION_TYPE,
} from "@/data/techniqueMappings";
import { convertTechniqueToKorean } from "@/data/techniqueCombatAdapter";
import {
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  getCanonicalCombatFamily,
} from "@/systems/animation/catalogs/StanceAttackAnimations";
import { ALL_ANIMATIONS } from "@/systems/animation/core/AnimationRegistry";
import { getAnimationHitTiming } from "@/systems/animation/core/AnimationHitTiming";
import type { Technique } from "@/types";

const PLACEHOLDER_PATTERN = /TBD|TODO|FIXME|XXX|\?\?\?|lorem|placeholder|임시/i;

const techniques = KoreanTechniquesSystem.getAllTechniques();

describe("technique identity and animation mapping", () => {
  it("has unique IDs, Korean names, and English names", () => {
    const dupes = (values: string[]): string[] => {
      const seen = new Set<string>();
      const repeated = new Set<string>();
      for (const value of values) {
        if (seen.has(value)) repeated.add(value);
        seen.add(value);
      }
      return [...repeated];
    };
    expect(dupes(techniques.map((t) => t.id))).toEqual([]);
    expect(dupes(techniques.map((t) => t.koreanName))).toEqual([]);
    expect(dupes(techniques.map((t) => t.englishName))).toEqual([]);
  });

  it("maps animationId 1-1 onto the technique ID", () => {
    const mismatches = techniques
      .filter((t) => t.animationId !== t.id)
      .map((t) => `${t.id} -> ${t.animationId}`);
    expect(mismatches).toEqual([]);
  });

  it("declares an animationCategory for every technique", () => {
    const missing = techniques
      .filter((t) => !t.animationCategory)
      .map((t) => t.id);
    expect(missing).toEqual([]);
  });

  it("has a mapped combat AnimationType that equals the legacy animationType", () => {
    const problems: string[] = [];
    for (const t of techniques) {
      const mapped = getAnimationTypeForTechnique(t.id);
      if (!mapped) {
        problems.push(`${t.id}: no mapped AnimationType`);
        continue;
      }
      if (t.animationType && String(t.animationType) !== String(mapped)) {
        problems.push(
          `${t.id}: legacy=${t.animationType} mapped=${mapped}`,
        );
      }
    }
    expect(problems).toEqual([]);
  });

  it("registers a hit window and a registry clip for every mapped AnimationType", () => {
    const problems: string[] = [];
    for (const t of techniques) {
      const mapped = getAnimationTypeForTechnique(t.id);
      if (!mapped) continue;
      if (!getAnimationHitTiming(mapped)) {
        problems.push(`${t.id}: no hit timing for ${mapped}`);
      }
      if (!ALL_ANIMATIONS.get(String(mapped))) {
        problems.push(`${t.id}: no registry clip for ${mapped}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("keeps the KOREAN and archetype type maps conflict-free", () => {
    const conflicts = Object.entries(TECHNIQUE_TO_ANIMATION_TYPE)
      .filter(([id, type]) => {
        const korean = KOREAN_TECHNIQUE_ANIMATION_MAP[
          id as keyof typeof KOREAN_TECHNIQUE_ANIMATION_MAP
        ];
        return korean !== undefined && String(korean) !== String(type);
      })
      .map(([id]) => id);
    expect(conflicts).toEqual([]);
  });

  it("resolves the same combat AnimationType through convertTechniqueToKorean", () => {
    // useCombatActions schedules damage from convertTechniqueToKorean(...).animationType;
    // it must equal the mapped type so damage lands on the canonical clip's peak.
    const problems: string[] = [];
    for (const t of techniques) {
      const mapped = getAnimationTypeForTechnique(t.id);
      if (!mapped) continue;
      const converted = convertTechniqueToKorean(
        t as unknown as Technique,
        t.stance,
      );
      if (String(converted.animationType) !== String(mapped)) {
        problems.push(`${t.id}: adapter=${converted.animationType} mapped=${mapped}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("technique text sanity", () => {
  it("has non-empty bilingual names and descriptions without placeholder text", () => {
    const problems: string[] = [];
    for (const t of techniques) {
      const fields: Array<[string, string | undefined]> = [
        ["koreanName", t.koreanName],
        ["englishName", t.englishName],
        ["romanized", t.romanized],
        ["name.korean", t.name.korean],
        ["name.english", t.name.english],
        ["name.romanized", t.name.romanized],
        ["description.korean", t.description.korean],
        ["description.english", t.description.english],
      ];
      for (const [field, value] of fields) {
        if (!value || !value.trim()) {
          problems.push(`${t.id}.${field}: empty`);
        } else if (PLACEHOLDER_PATTERN.test(value)) {
          problems.push(`${t.id}.${field}: placeholder "${value}"`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("keeps the name object and the flat name fields in sync", () => {
    const problems = techniques
      .filter(
        (t) =>
          t.name.korean !== t.koreanName ||
          t.name.english !== t.englishName ||
          t.name.romanized !== t.romanized,
      )
      .map((t) => t.id);
    expect(problems).toEqual([]);
  });
});

describe("technique numeric sanity", () => {
  it("keeps combat values inside gameplay bounds", () => {
    const problems: string[] = [];
    for (const t of techniques) {
      const checks: Array<[string, boolean]> = [
        ["damage", t.damage >= 1 && t.damage <= 100],
        ["accuracy", t.accuracy > 0 && t.accuracy <= 1],
        ["critChance", t.critChance >= 0 && t.critChance <= 1],
        ["critMultiplier", t.critMultiplier >= 1],
        ["kiCost", t.kiCost > 0],
        ["staminaCost", t.staminaCost > 0],
        ["executionTime", t.executionTime > 0],
        ["recoveryTime", t.recoveryTime >= t.executionTime],
        [
          "animationSpeed",
          t.animationSpeed !== undefined &&
            t.animationSpeed >= 0.5 &&
            t.animationSpeed <= 2,
        ],
      ];
      for (const [field, ok] of checks) {
        if (!ok) problems.push(`${t.id}.${field}=${String((t as never)[field])}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("covers all 66 techniques (51 stance + 15 Dark Ops)", () => {
    expect(techniques.length).toBe(66);
    expect(techniques.filter((t) => t.id.startsWith("darkops_")).length).toBe(15);
  });
});

describe("technique stance and reach consistency", () => {
  it("matches the ID prefix to the declared stance (except Dark Ops)", () => {
    const problems = techniques
      .filter((t) => !t.id.startsWith("darkops_"))
      .filter((t) => t.id.split("_")[0] !== String(t.stance).toLowerCase())
      .map((t) => `${t.id} stance=${t.stance}`);
    expect(problems).toEqual([]);
  });

  it("pairs reach bodyPart with the canonical biomechanical family", () => {
    const problems: string[] = [];
    for (const t of techniques) {
      if (!t.reachConfig) {
        problems.push(`${t.id}: missing reachConfig`);
        continue;
      }
      const family = getCanonicalCombatFamily(t.id);
      const legFamily = family === "kick" || family === "low_kick" || family === "knee";
      const isLeg = t.reachConfig.bodyPart === "leg";
      if (legFamily !== isLeg) {
        problems.push(
          `${t.id}: family=${family} bodyPart=${t.reachConfig.bodyPart}`,
        );
      }
      const ext = t.reachConfig.baseExtension;
      if (!(ext >= 0.4 && ext <= 1.3)) {
        problems.push(`${t.id}: baseExtension=${ext}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("keeps declared CombatAttackType consistent with the rendered family", () => {
    const allowed: Record<string, string[]> = {
      THROW: ["throw", "grapple", "low_kick"],
      KICK: ["kick", "low_kick"],
      GRAPPLE: ["grapple", "throw"],
      PUNCH: ["punch", "pressure", "elbow"],
    };
    const problems: string[] = [];
    for (const t of techniques) {
      const expected = allowed[String(t.type)];
      if (!expected) continue;
      const family = getCanonicalCombatFamily(t.id);
      if (!expected.includes(family)) {
        problems.push(`${t.id}: type=${t.type} family=${family}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("resolves every technique to a registered canonical clip by its own ID", () => {
    // Both screens play CANONICAL_TECHNIQUE_ID_ANIMATIONS[id]; the clip must exist.
    const missing = techniques
      .filter((t) => !CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(t.id))
      .map((t) => t.id);
    expect(missing).toEqual([]);
  });
});
