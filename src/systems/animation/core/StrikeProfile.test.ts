/**
 * Unit tests for StrikeProfile measurement and scaling.
 *
 * These cover the pure classification/scaling helpers and the cached
 * profile lookups' guard paths. The measurement algorithm itself is
 * exercised end-to-end by PhysicalReachCalculator.test.ts; here we pin
 * the parts that file does not: preferredStrikerBones from declared
 * reach config, limb-aware reach scaling, and the knee/elbow candidacy
 * restriction in getStrikeProfile.
 *
 * @module systems/animation/core/StrikeProfile.test
 * @category Tests
 * @korean 타격프로파일테스트
 */

import { describe, expect, it } from "vitest";
import type { PhysicalReachConfig } from "@/types";
import { TrigramStance } from "@/types/common";
import { BoneName } from "@/types/skeletal";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";
import { DEFAULT_BODY_ATTRIBUTES } from "@/systems/vitalpoint/VitalPointBodyMapping";
import {
  getStrikeProfile,
  getTechniqueStrikeProfile,
  preferredStrikerBones,
  scaleStrikeHeight,
  scaleStrikeReach,
  STRIKER_BONES,
  type StrikeProfile,
} from "./StrikeProfile";

const reachConfig = (partial: Partial<PhysicalReachConfig>): PhysicalReachConfig =>
  partial as PhysicalReachConfig;

const fakeProfile = (overrides: Partial<StrikeProfile> = {}): StrikeProfile => ({
  animationType: AnimationType.JAB,
  declaredPeakTime: 0.2,
  measuredPeakTime: 0.2,
  strikerBone: BoneName.HAND_R,
  heightAtPeak: 1.4,
  reachAtPeak: 0.8,
  forwardAtPeak: 0.75,
  heightAtMaxReach: 1.42,
  extensionFractionAtPeak: 0.95,
  duration: 0.5,
  ...overrides,
});

describe("preferredStrikerBones", () => {
  it("returns the knees for a knee techniqueType", () => {
    expect(preferredStrikerBones(reachConfig({ techniqueType: "knee" }))).toEqual([
      BoneName.KNEE_L,
      BoneName.KNEE_R,
    ]);
  });

  it("returns the elbows for an elbow techniqueType", () => {
    expect(preferredStrikerBones(reachConfig({ techniqueType: "elbow" }))).toEqual([
      BoneName.ELBOW_L,
      BoneName.ELBOW_R,
    ]);
  });

  it("returns the feet for a leg bodyPart without a knee/elbow type", () => {
    expect(preferredStrikerBones(reachConfig({ bodyPart: "leg" }))).toEqual([
      BoneName.FOOT_L,
      BoneName.FOOT_R,
    ]);
  });

  it("defaults to the hands for hand techniques and missing config", () => {
    const hands = [BoneName.HAND_L, BoneName.HAND_R];
    expect(preferredStrikerBones(reachConfig({ techniqueType: "punch" }))).toEqual(hands);
    expect(preferredStrikerBones(reachConfig({ bodyPart: "arm" }))).toEqual(hands);
    expect(preferredStrikerBones(undefined)).toEqual(hands);
  });

  it("prioritizes techniqueType over bodyPart when both are declared", () => {
    expect(
      preferredStrikerBones(reachConfig({ techniqueType: "knee", bodyPart: "leg" })),
    ).toEqual([BoneName.KNEE_L, BoneName.KNEE_R]);
  });

  it("exposes all eight end-effector striker bones", () => {
    expect(STRIKER_BONES).toHaveLength(8);
    expect(STRIKER_BONES).toContain(BoneName.HAND_R);
    expect(STRIKER_BONES).toContain(BoneName.KNEE_L);
  });
});

describe("scaleStrikeHeight / scaleStrikeReach", () => {
  it("is the identity for the reference build", () => {
    const profile = fakeProfile();
    expect(scaleStrikeHeight(profile, DEFAULT_BODY_ATTRIBUTES)).toBeCloseTo(
      profile.heightAtPeak,
      10,
    );
    expect(scaleStrikeReach(profile, DEFAULT_BODY_ATTRIBUTES)).toBeCloseTo(
      profile.reachAtPeak,
      10,
    );
  });

  it("scales height by the total-height ratio", () => {
    const taller = {
      ...DEFAULT_BODY_ATTRIBUTES,
      totalHeight: DEFAULT_BODY_ATTRIBUTES.totalHeight * 1.1,
    };
    expect(scaleStrikeHeight(fakeProfile(), taller)).toBeCloseTo(1.4 * 1.1, 10);
  });

  it("scales an arm striker's reach by arm length, not leg length", () => {
    const longArms = {
      ...DEFAULT_BODY_ATTRIBUTES,
      armLength: DEFAULT_BODY_ATTRIBUTES.armLength * 1.25,
      legLength: DEFAULT_BODY_ATTRIBUTES.legLength * 0.5,
    };
    expect(scaleStrikeReach(fakeProfile(), longArms)).toBeCloseTo(0.8 * 1.25, 10);
  });

  it("scales a leg striker's reach by leg length, not arm length", () => {
    const longLegs = {
      ...DEFAULT_BODY_ATTRIBUTES,
      armLength: DEFAULT_BODY_ATTRIBUTES.armLength * 0.5,
      legLength: DEFAULT_BODY_ATTRIBUTES.legLength * 1.2,
    };
    const kick = fakeProfile({ strikerBone: BoneName.FOOT_R });
    expect(scaleStrikeReach(kick, longLegs)).toBeCloseTo(0.8 * 1.2, 10);
  });

  it("treats elbow strikers as arm limb and knee strikers as leg limb", () => {
    const build = {
      ...DEFAULT_BODY_ATTRIBUTES,
      armLength: DEFAULT_BODY_ATTRIBUTES.armLength * 2,
      legLength: DEFAULT_BODY_ATTRIBUTES.legLength * 2,
    };
    // Same ratio, different limb reference: both double, but verify the
    // branch selection via asymmetric builds instead.
    const asymmetric = {
      ...DEFAULT_BODY_ATTRIBUTES,
      armLength: DEFAULT_BODY_ATTRIBUTES.armLength * 3,
      legLength: DEFAULT_BODY_ATTRIBUTES.legLength * 0.25,
    };
    expect(build.armLength).toBeGreaterThan(0);
    expect(
      scaleStrikeReach(fakeProfile({ strikerBone: BoneName.ELBOW_L }), asymmetric),
    ).toBeCloseTo(0.8 * 3, 10);
    expect(
      scaleStrikeReach(fakeProfile({ strikerBone: BoneName.KNEE_R }), asymmetric),
    ).toBeCloseTo(0.8 * 0.25, 10);
  });
});

describe("getStrikeProfile", () => {
  it("returns undefined for animation types without a canonical combat clip", () => {
    expect(getStrikeProfile(AnimationType.WALK)).toBeUndefined();
    // Cached undefined is returned on the second call too.
    expect(getStrikeProfile(AnimationType.WALK)).toBeUndefined();
  });

  it("measures a finite profile for a jab and caches it", () => {
    const profile = getStrikeProfile(AnimationType.JAB);
    expect(profile).toBeDefined();
    if (!profile) return;
    expect(profile.animationType).toBe(AnimationType.JAB);
    expect(Number.isFinite(profile.reachAtPeak)).toBe(true);
    expect(Number.isFinite(profile.heightAtPeak)).toBe(true);
    expect(profile.duration).toBeGreaterThan(0);
    // Same object identity: second call is the cache hit.
    expect(getStrikeProfile(AnimationType.JAB)).toBe(profile);
  });

  it("restricts knee-strike candidacy to the knee bones", () => {
    const profile = getStrikeProfile(AnimationType.KNEE_STRIKE);
    expect(profile).toBeDefined();
    if (!profile) return;
    expect([BoneName.KNEE_L, BoneName.KNEE_R]).toContain(profile.strikerBone);
  });

  it("restricts elbow-strike candidacy to the elbow bones", () => {
    const profile = getStrikeProfile(AnimationType.ELBOW_STRIKE);
    expect(profile).toBeDefined();
    if (!profile) return;
    expect([BoneName.ELBOW_L, BoneName.ELBOW_R]).toContain(profile.strikerBone);
  });
});

describe("getTechniqueStrikeProfile", () => {
  it("returns undefined for an unknown technique id (and caches it)", () => {
    expect(
      getTechniqueStrikeProfile(
        "not_a_real_technique",
        TrigramStance.GEON,
        AnimationType.JAB,
      ),
    ).toBeUndefined();
    expect(
      getTechniqueStrikeProfile(
        "not_a_real_technique",
        TrigramStance.GEON,
        AnimationType.JAB,
      ),
    ).toBeUndefined();
  });

  it("returns undefined when the animation type has no hit timing, without poisoning later valid queries", () => {
    // Regression: the cache key must include animationType. A timing-less
    // query caches undefined; a later query with a timed type for the same
    // technique/stance/bones must still measure a real profile.
    expect(
      getTechniqueStrikeProfile(
        "jin_lightning_flash",
        TrigramStance.GEON,
        AnimationType.WALK,
      ),
    ).toBeUndefined();
    expect(
      getTechniqueStrikeProfile(
        "jin_lightning_flash",
        TrigramStance.GEON,
        AnimationType.JAB,
      ),
    ).toBeDefined();
  });

  it("measures a profile for a canonical technique id and caches it", () => {
    const first = getTechniqueStrikeProfile(
      "jin_lightning_flash",
      TrigramStance.GEON,
      AnimationType.JAB,
    );
    expect(first).toBeDefined();
    if (!first) return;
    expect(Number.isFinite(first.reachAtPeak)).toBe(true);
    expect(
      getTechniqueStrikeProfile(
        "jin_lightning_flash",
        TrigramStance.GEON,
        AnimationType.JAB,
      ),
    ).toBe(first);
  });
});
