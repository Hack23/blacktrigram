/**
 * Korean punch-style taxonomy tests (주먹 유형).
 *
 * Pins the single source of truth behind punch differentiation:
 * 1. every style carries hangul + Revised Romanization + English, its source
 *    art, family, working hand, hand shape, arc, and a bilingual principle;
 * 2. every hand strike that has a punch style resolves to a real technique ID
 *    (no stale keys), and every style covers at least one technique;
 * 3. technique IDs win over generic `AnimationType` keys;
 * 4. each style authors a full windup/impact/retract pose whose hand targets
 *    differ from every other style's.
 *
 * @module data/punchStyles.test
 * @category Tests
 * @korean 주먹유형테스트
 */

import { describe, expect, it } from "vitest";
import {
  PUNCH_STYLE_BY_ANIMATION_KEY,
  PUNCH_STYLE_BY_TECHNIQUE_ID,
  PUNCH_STYLE_INFO,
  PUNCH_STYLES,
  PunchStyle,
  getPunchFamily,
  getPunchStyle,
  getPunchStyleLabel,
  getTechniqueIdsForPunchStyle,
} from "./punchStyles";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import {
  MUSA_TECHNIQUES,
  AMSALJA_TECHNIQUES,
  HACKER_TECHNIQUES,
  JEONGBO_YOWON_TECHNIQUES,
  JOJIK_POKRYEOKBAE_TECHNIQUES,
} from "./techniques";
import { HAND_POSES } from "@/systems/animation/builders/HandPoses";
import type { HandPoseType } from "@/types/hand-animation";
import { PUNCH_STYLE_MECHANICS } from "@/systems/animation/catalogs/StanceAttackAnimations";

const ARCHETYPE_TECHNIQUES = [
  ...MUSA_TECHNIQUES,
  ...AMSALJA_TECHNIQUES,
  ...HACKER_TECHNIQUES,
  ...JEONGBO_YOWON_TECHNIQUES,
  ...JOJIK_POKRYEOKBAE_TECHNIQUES,
];

const ALL_TECHNIQUE_IDS = new Set([
  ...KoreanTechniquesSystem.getAllTechniques().map((t) => t.id),
  ...ARCHETYPE_TECHNIQUES.map((t) => t.id),
]);

describe("Korean punch-style taxonomy", () => {
  it("declares all sixteen styles once", () => {
    expect(PUNCH_STYLES).toHaveLength(16);
    expect(new Set(PUNCH_STYLES).size).toBe(16);
    expect(Object.keys(PUNCH_STYLE_INFO)).toHaveLength(16);
  });

  it("documents every style bilingually and anatomically", () => {
    for (const style of PUNCH_STYLES) {
      const info = PUNCH_STYLE_INFO[style];
      expect(info.korean, `${style} hangul`).toMatch(/[가-힣]/);
      expect(info.romanized, `${style} romanization`).toMatch(/^[a-z-]+$/i);
      expect(info.english.length, `${style} english`).toBeGreaterThan(2);
      expect(info.sourceArt, `${style} source art`).toBeTruthy();
      expect(["punch", "pressure"]).toContain(info.family);
      expect(["left", "right", "both"]).toContain(info.hand);
      expect([
        "linear",
        "arc",
        "lateral",
        "rising",
        "descending",
        "rotational",
        "pressing",
      ]).toContain(info.arc);
      expect(info.principle.korean, `${style} principle ko`).toMatch(/[가-힣]/);
      expect(info.principle.english.length).toBeGreaterThan(10);
    }
  });

  it("uses only hand shapes that exist in the hand-pose rig", () => {
    for (const style of PUNCH_STYLES) {
      const pose = PUNCH_STYLE_INFO[style].handPose;
      expect(Object.keys(HAND_POSES), `${style} handPose ${pose}`).toContain(
        pose,
      );
      // Typed access proves the field is a HandPoseType, not a loose string.
      expect(HAND_POSES[pose as HandPoseType]).toBeDefined();
    }
  });

  it("authors a full windup / impact / retract pose per style", () => {
    for (const style of PUNCH_STYLES) {
      const mechanics = PUNCH_STYLE_MECHANICS[style];
      expect(mechanics, `${style} mechanics`).toBeDefined();
      for (const phase of ["windup", "peak", "retract"] as const) {
        const pose = mechanics[phase];
        expect(
          Object.keys(pose).length,
          `${style} ${phase} pose`,
        ).toBeGreaterThan(0);
      }
      // Every phase must place both hands so IK always has a target.
      const peakHands = mechanics.peak;
      expect(peakHands.rightHand ?? mechanics.windup.rightHand).toBeDefined();
      expect(peakHands.leftHand ?? mechanics.windup.leftHand).toBeDefined();
    }
  });

  it("keeps every style's impact pose mechanically distinct", () => {
    const fingerprints = new Map<string, PunchStyle>();
    const collisions: string[] = [];
    for (const style of PUNCH_STYLES) {
      const peak = PUNCH_STYLE_MECHANICS[style].peak;
      const fp = JSON.stringify([
        peak.rightHand,
        peak.leftHand,
        peak.pelvisRot,
        peak.rightElbowPole,
        peak.leftElbowPole,
        peak.spineUpperRot,
      ]);
      const prev = fingerprints.get(fp);
      if (prev) collisions.push(`${prev} == ${style}`);
      else fingerprints.set(fp, style);
    }
    expect(collisions).toEqual([]);
  });
});

describe("punch-style technique map", () => {
  it("maps only real technique IDs", () => {
    const stale = Object.keys(PUNCH_STYLE_BY_TECHNIQUE_ID).filter(
      (id) => !ALL_TECHNIQUE_IDS.has(id),
    );
    expect(stale).toEqual([]);
  });

  it("covers every hand strike that lands with the hand", () => {
    // Reach configs of locks, throws, chokes, and blocks also use the arm, so
    // filter to categories whose strike really lands with the hand.
    const NON_STRIKING_CATEGORIES = new Set([
      "grapple",
      "throw",
      "takedown",
      "sweep",
      "joint_lock",
      "defensive",
      "stance",
      "footwork",
    ]);
    const handStrikes = KoreanTechniquesSystem.getAllTechniques().filter(
      (t) =>
        t.reachConfig?.techniqueType === "punch" &&
        !NON_STRIKING_CATEGORIES.has(t.animationCategory ?? ""),
    );
    expect(handStrikes.length).toBeGreaterThanOrEqual(25);
    const missing = handStrikes
      .filter((t) => !PUNCH_STYLE_BY_TECHNIQUE_ID[t.id])
      .map((t) => t.id);
    // `gan_reversal_technique` is a standing reversal and `gon_ground_pound`
    // is a slam: both stay on the punch *family* only for rendering fallbacks
    // and deliberately have no punch style.
    expect(missing).toEqual(["gan_reversal_technique", "gon_ground_pound"]);
  });

  it("gives every style a technique or a generic animation key", () => {
    const genericStyles = new Set(Object.values(PUNCH_STYLE_BY_ANIMATION_KEY));
    const empty = PUNCH_STYLES.filter(
      (style) =>
        getTechniqueIdsForPunchStyle(style).length === 0 &&
        !genericStyles.has(style),
    );
    expect(empty).toEqual([]);
  });

  it("keeps the reverse straight on the generic cross key", () => {
    // 반대정권지르기 has no authored Korean technique yet; it is reachable
    // through the `cross` AnimationType used by AI fallbacks.
    expect(getTechniqueIdsForPunchStyle(PunchStyle.CROSS)).toEqual([]);
    expect(PUNCH_STYLE_BY_ANIMATION_KEY.cross).toBe(PunchStyle.CROSS);
  });

  it("resolves technique IDs before generic animation keys", () => {
    // `jab` is a generic key, `musa_thunder_strike` is an ID.
    expect(getPunchStyle("jab")).toBe(PunchStyle.STRAIGHT);
    expect(getPunchStyle("musa_thunder_strike")).toBe(PunchStyle.STRAIGHT);
    expect(getPunchStyle("tae_flowing_strikes")).toBe(PunchStyle.KNIFE_HAND);
    expect(getPunchStyle("nope_not_a_technique")).toBeUndefined();
    expect(getPunchStyle(undefined)).toBeUndefined();
  });

  it("covers the generic AnimationType keys the runtime can fall back to", () => {
    for (const key of [
      "jab",
      "cross",
      "hook",
      "uppercut",
      "overhand",
      "backfist",
      "hammer_fist",
      "palm_strike",
      "spear_hand_strike",
      "nerve_strike",
      "pressure_point_strike",
      "flowing_push",
      "rapid_barrage",
    ]) {
      expect(PUNCH_STYLE_BY_ANIMATION_KEY[key], key).toBeDefined();
    }
  });

  it("exposes family and bilingual labels", () => {
    expect(getPunchFamily("geon_palm_strike")).toBe("pressure");
    expect(getPunchFamily("geon_heavenly_fist")).toBe("punch");
    expect(getPunchStyleLabel(PunchStyle.HOOK)).toEqual({
      korean: "갈고리주먹",
      romanized: "galgori-jumeok",
      english: "Hook Punch",
    });
  });
});
