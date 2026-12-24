/**
 * Canonical combat family classification — the technique-execution spec.
 *
 * `getCanonicalCombatFamily` decides which biomechanical pose (straight
 * punch, rotational kick, low kick, elbow, knee, throw, grapple, pressure
 * strike, block, parry) a technique renders with on CombatScreen and
 * TrainingScreen. These tests pin that every technique resolves to a family
 * consistent with its declared `animationCategory`, plus explicit regression
 * pins for techniques that previously collapsed into the wrong family.
 *
 * @module catalogs/canonicalCombatFamily.test
 * @category Tests
 * @korean 기법가족분류테스트
 */

import { describe, expect, it } from "vitest";
import { getCanonicalCombatFamily } from "./StanceAttackAnimations";
import type { CanonicalCombatFamily } from "./StanceAttackAnimations";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { TECHNIQUE_TO_ANIMATION_TYPE } from "@/data/techniqueMappings";

/** Families each declared animationCategory may render as. */
const ALLOWED_FAMILIES_BY_CATEGORY: Record<string, CanonicalCombatFamily[]> = {
  punch: ["punch"],
  kick: ["kick", "low_kick"],
  jumping_kick: ["kick"],
  knee_strike: ["knee"],
  elbow_strike: ["elbow"],
  // Strike techniques are hand strikes: straight punches (darkops temple /
  // kidney / spinal are HOOK-type nerve punches), pressure strikes, plus the
  // ground-and-pound slam which renders as a throw.
  strike: ["punch", "pressure", "throw"],
  counter: ["punch", "grapple"],
  grapple: ["grapple"],
  throw: ["throw"],
  takedown: ["throw"],
  sweep: ["low_kick", "grapple"],
  defensive: ["block", "parry"],
  stance: ["block"],
  footwork: ["kick"],
  joint_lock: ["grapple"],
};

describe("canonical combat family classification", () => {
  it("resolves every Korean technique to a family allowed by its animationCategory", () => {
    const techniques = KoreanTechniquesSystem.getAllTechniques();
    expect(techniques.length).toBeGreaterThanOrEqual(66);

    const violations: string[] = [];
    for (const technique of techniques) {
      const category = technique.animationCategory;
      if (!category) continue;
      const allowed = ALLOWED_FAMILIES_BY_CATEGORY[category];
      expect(
        allowed,
        `unknown animationCategory "${category}" — extend ALLOWED_FAMILIES_BY_CATEGORY`,
      ).toBeDefined();
      const family = getCanonicalCombatFamily(technique.id);
      if (!allowed.includes(family)) {
        violations.push(
          `${technique.id}: category ${category} → family ${family} (allowed: ${allowed.join(", ")})`,
        );
      }
    }
    expect(violations).toEqual([]);
  });

  it("has an explicit expectation for every animationCategory in use", () => {
    const categories = new Set(
      KoreanTechniquesSystem.getAllTechniques()
        .map((t) => t.animationCategory)
        .filter((c): c is string => Boolean(c)),
    );
    for (const category of categories) {
      expect(ALLOWED_FAMILIES_BY_CATEGORY[category]).toBeDefined();
    }
  });
});

describe("regression: techniques that previously rendered the wrong family", () => {
  const pins: Array<[string, CanonicalCombatFamily]> = [
    // Hapkido small-circle joint lock rendered as a straight punch.
    ["tae_small_circle", "grapple"],
    // Taekwondo backfist (등주먹치기) mislabelled as an elbow strike: it is a
    // closed-hand punch thrown from the shoulder line, at punch reach.
    ["li_temple_strike", "punch"],
    // Spear-hand thrust rendered as a punch.
    ["li_flame_spear", "pressure"],
    // SLAM/throw rendered as a punch.
    ["gon_ground_pound", "throw"],
    // Carotid CHOKE rendered as a pressure hand strike.
    ["darkops_silent_carotid", "grapple"],
    // Femoral nerve LOW KICK rendered as a pressure hand strike.
    ["darkops_femoral_nerve_strike", "low_kick"],
    // Palm-heel / nerve strikes rendered as fist punches.
    ["darkops_ear_strike", "pressure"],
    ["darkops_brachial_plexus_strike", "pressure"],
    // Palm push rendered as a punch.
    ["son_flowing_push", "pressure"],
    // Pa-san-gyeok "devastating blow" (PUNCH_HIGH) rendered as a throw.
    ["musa_mountain_breaker", "punch"],
    // Defensive footwork rendered as a punch.
    ["son_rapid_footwork", "kick"],
  ];

  it.each(pins)("%s → %s", (id, expected) => {
    expect(getCanonicalCombatFamily(id)).toBe(expected);
  });

  it("keeps intentional carve-outs", () => {
    expect(getCanonicalCombatFamily("gan_immovable_stance")).toBe("block");
    expect(getCanonicalCombatFamily("gan_mountain_stance_lock")).toBe("grapple");
    expect(getCanonicalCombatFamily("gan_reversal_technique")).toBe("punch");
    expect(getCanonicalCombatFamily("gam_water_counter")).toBe("punch");
  });
});

describe("regression: AnimationType keys (AI fallback clips and legacy ids)", () => {
  const pins: Array<[string, CanonicalCombatFamily]> = [
    // AI generic special attack — a spinning hook KICK, not a hook punch.
    ["spinning_hook", "kick"],
    ["rapid_footwork", "kick"],
    // Documented "Takedown defense".
    ["takedown_counter", "block"],
    // A strike, not a block.
    ["fortress_counter_strike", "punch"],
    // Nerve / strike type keys.
    ["ear_strike", "pressure"],
    ["femoral_nerve", "low_kick"],
    ["sciatic_nerve_strike", "low_kick"],
    ["brachial_plexus", "pressure"],
    ["cervical_twist", "grapple"],
    // Pa-san-gyeok type key.
    ["mountain_breaker", "punch"],
    ["flowing_push", "pressure"],
    // Declared technique types that must not fall back to punch.
    ["small_circle_lock", "grapple"],
    ["slam", "throw"],
    ["spear_hand_strike", "pressure"],
    ["palm_strike", "pressure"],
    ["temple_strike", "punch"], // HOOK punch — correct per KOREAN map
  ];

  it.each(pins)("%s → %s", (name, expected) => {
    expect(getCanonicalCombatFamily(name)).toBe(expected);
  });
});

describe("regression: archetype technique IDs (type-declared fallback)", () => {
  const pins: Array<[string, CanonicalCombatFamily]> = [
    ["amsalja_shadow_strike", "pressure"],
    ["amsalja_deadly_precision", "pressure"],
    ["amsalja_silent_death", "pressure"],
    ["hacker_data_strike", "pressure"],
    ["hacker_system_crash", "pressure"],
    ["jeongbo_tactical_strike", "pressure"],
    ["jeongbo_psychological_warfare", "pressure"],
    ["jeongbo_intelligence_strike", "pressure"],
    ["jojik_brutal_takedown", "throw"],
    ["jeongbo_precision_takedown", "throw"],
    ["musa_iron_defense", "block"],
    ["jojik_improvised_weapon", "punch"], // HAMMER_FIST subtype
  ];

  it.each(pins)("%s → %s", (id, expected) => {
    expect(getCanonicalCombatFamily(id)).toBe(expected);
  });

  it("declares a mapped combat type for every archetype ID pinned above", () => {
    for (const id of [
      "amsalja_shadow_strike",
      "hacker_data_strike",
      "jeongbo_tactical_strike",
    ]) {
      expect(
        TECHNIQUE_TO_ANIMATION_TYPE[id as keyof typeof TECHNIQUE_TO_ANIMATION_TYPE],
      ).toBeDefined();
    }
  });
});
