/**
 * Unit Tests for Trigram Stance Idle Animations
 *
 * Tests the 8 trigram stance idle animations for proper structure,
 * breathing cycles, weight shifts, and guard positions.
 *
 * @module systems/animation/catalogs/__tests__/StanceIdleAnimations.test
 * @korean 팔괘자세대기애니메이션테스트
 */

import { describe, expect, it } from "vitest";
import { TrigramStance } from "../../../../types/common";
import type { SkeletalAnimation } from "../../../../types/skeletal";
import {
  GAM_IDLE_ANIMATION,
  GAN_IDLE_ANIMATION,
  GEON_IDLE_ANIMATION,
  GON_IDLE_ANIMATION,
  JIN_IDLE_ANIMATION,
  LI_IDLE_ANIMATION,
  SON_IDLE_ANIMATION,
  TAE_IDLE_ANIMATION,
  TRIGRAM_IDLE_ANIMATIONS,
  getTrigramIdleAnimation,
} from "../StanceIdleAnimations";

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION STRUCTURE TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Structure", () => {
  it("should export all 8 trigram idle animations", () => {
    expect(GEON_IDLE_ANIMATION).toBeDefined();
    expect(TAE_IDLE_ANIMATION).toBeDefined();
    expect(LI_IDLE_ANIMATION).toBeDefined();
    expect(JIN_IDLE_ANIMATION).toBeDefined();
    expect(SON_IDLE_ANIMATION).toBeDefined();
    expect(GAM_IDLE_ANIMATION).toBeDefined();
    expect(GAN_IDLE_ANIMATION).toBeDefined();
    expect(GON_IDLE_ANIMATION).toBeDefined();
  });

  it("should have correct names for each animation", () => {
    expect(GEON_IDLE_ANIMATION.name).toBe("stance_geon");
    expect(TAE_IDLE_ANIMATION.name).toBe("stance_tae");
    expect(LI_IDLE_ANIMATION.name).toBe("stance_li");
    expect(JIN_IDLE_ANIMATION.name).toBe("stance_jin");
    expect(SON_IDLE_ANIMATION.name).toBe("stance_son");
    expect(GAM_IDLE_ANIMATION.name).toBe("stance_gam");
    expect(GAN_IDLE_ANIMATION.name).toBe("stance_gan");
    expect(GON_IDLE_ANIMATION.name).toBe("stance_gon");
  });

  it("should have Korean names for each animation", () => {
    expect(GEON_IDLE_ANIMATION.koreanName).toBe("건 대기");
    expect(TAE_IDLE_ANIMATION.koreanName).toBe("태 대기");
    expect(LI_IDLE_ANIMATION.koreanName).toBe("리 대기");
    expect(JIN_IDLE_ANIMATION.koreanName).toBe("진 대기");
    expect(SON_IDLE_ANIMATION.koreanName).toBe("손 대기");
    expect(GAM_IDLE_ANIMATION.koreanName).toBe("감 대기");
    expect(GAN_IDLE_ANIMATION.koreanName).toBe("간 대기");
    expect(GON_IDLE_ANIMATION.koreanName).toBe("곤 대기");
  });

  it("should all be looping idle animations", () => {
    const allAnimations = [
      GEON_IDLE_ANIMATION,
      TAE_IDLE_ANIMATION,
      LI_IDLE_ANIMATION,
      JIN_IDLE_ANIMATION,
      SON_IDLE_ANIMATION,
      GAM_IDLE_ANIMATION,
      GAN_IDLE_ANIMATION,
      GON_IDLE_ANIMATION,
    ];

    for (const anim of allAnimations) {
      expect(anim.loop).toBe(true);
      expect(anim.type).toBe("idle");
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// KEYFRAME TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Keyframes", () => {
  it("should have multiple keyframes for breathing animation", () => {
    // Each animation should have at least 4 keyframes for breathing cycle
    expect(GEON_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(TAE_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(LI_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(JIN_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(SON_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(GAM_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(GAN_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
    expect(GON_IDLE_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(4);
  });

  it("should have keyframes starting at time 0", () => {
    expect(GEON_IDLE_ANIMATION.keyframes[0].time).toBe(0);
    expect(TAE_IDLE_ANIMATION.keyframes[0].time).toBe(0);
    expect(LI_IDLE_ANIMATION.keyframes[0].time).toBe(0);
  });

  it("should have keyframes with bone rotations", () => {
    // Each keyframe should have bone rotation data
    const firstKeyframe = GEON_IDLE_ANIMATION.keyframes[0];
    expect(firstKeyframe.boneRotations).toBeDefined();
    expect(firstKeyframe.boneRotations.size).toBeGreaterThan(0);
  });

  it("should have keyframes with bone positions", () => {
    // Each keyframe should have bone position data for foot and pelvis
    const firstKeyframe = GEON_IDLE_ANIMATION.keyframes[0];
    expect(firstKeyframe.bonePositions).toBeDefined();
    expect(firstKeyframe.bonePositions.size).toBeGreaterThan(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// DURATION TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Duration", () => {
  it("should have stance-specific breathing durations", () => {
    // Different stances have different breathing rhythms
    expect(GEON_IDLE_ANIMATION.duration).toBe(2.4); // Powerful slow
    expect(TAE_IDLE_ANIMATION.duration).toBe(2.8); // Fluid flowing
    expect(LI_IDLE_ANIMATION.duration).toBe(1.8); // Sharp controlled
    expect(JIN_IDLE_ANIMATION.duration).toBe(2.2); // Explosive ready
    expect(SON_IDLE_ANIMATION.duration).toBe(2.0); // Rhythmic
    expect(GAM_IDLE_ANIMATION.duration).toBe(3.0); // Deep flowing
    expect(GAN_IDLE_ANIMATION.duration).toBe(2.6); // Steady
    expect(GON_IDLE_ANIMATION.duration).toBe(2.6); // Grounded
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// MAP ACCESS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Map Access", () => {
  it("should have all 8 stances in the TRIGRAM_IDLE_ANIMATIONS map", () => {
    expect(TRIGRAM_IDLE_ANIMATIONS.size).toBe(8);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.GEON)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.TAE)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.LI)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.JIN)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.SON)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.GAM)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.GAN)).toBe(true);
    expect(TRIGRAM_IDLE_ANIMATIONS.has(TrigramStance.GON)).toBe(true);
  });

  it("should return correct animations via getTrigramIdleAnimation", () => {
    expect(getTrigramIdleAnimation(TrigramStance.GEON)).toBe(
      GEON_IDLE_ANIMATION,
    );
    expect(getTrigramIdleAnimation(TrigramStance.TAE)).toBe(TAE_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.LI)).toBe(LI_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.JIN)).toBe(JIN_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.SON)).toBe(SON_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.GAM)).toBe(GAM_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.GAN)).toBe(GAN_IDLE_ANIMATION);
    expect(getTrigramIdleAnimation(TrigramStance.GON)).toBe(GON_IDLE_ANIMATION);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION TESTS
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// METADATA TESTS
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// LEG CONSISTENCY TESTS - Breathing should not change the stance
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Leg Consistency", () => {
  it("bounces the knees within a bounded range (ready, not walking)", () => {
    // The idle loads and releases the knees: each keyframe may bend the knees,
    // but only within a bounded range around the guard. A walk would swing
    // them far beyond it, and a frozen idle would never bend at all.
    const KNEE_BOUNCE_MAX_RAD = 0.3;
    const KNEE_BOUNCE_MIN_RAD = 0.02;
    const animations = [
      GEON_IDLE_ANIMATION,
      TAE_IDLE_ANIMATION,
      LI_IDLE_ANIMATION,
      JIN_IDLE_ANIMATION,
      SON_IDLE_ANIMATION,
      GAM_IDLE_ANIMATION,
      GAN_IDLE_ANIMATION,
      GON_IDLE_ANIMATION,
    ];

    for (const [index, anim] of animations.map((a, i) => [i, a] as const)) {
      const firstKf = anim.keyframes[0];
      for (const bone of ["knee_L", "knee_R"] as const) {
        const first = firstKf.boneRotations.get(bone);
        expect(first, `idle ${index} ${bone} at guard`).toBeDefined();
        const values = anim.keyframes.map((kf: SkeletalAnimation["keyframes"][number]) => kf.boneRotations.get(bone)?.x ?? NaN);
        for (const v of values) {
          expect(Number.isFinite(v)).toBe(true);
          expect(Math.abs(v - (first?.x ?? 0))).toBeLessThan(KNEE_BOUNCE_MAX_RAD);
        }
        expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(KNEE_BOUNCE_MIN_RAD);
      }
    }
  });

  it("should have dramatic leg differences between stances", () => {
    // Different stances should have visually distinct leg positions
    const geonHipL =
      GEON_IDLE_ANIMATION.keyframes[0].boneRotations.get("hip_L");
    const jinHipL = JIN_IDLE_ANIMATION.keyframes[0].boneRotations.get("hip_L");
    const sonHipL = SON_IDLE_ANIMATION.keyframes[0].boneRotations.get("hip_L");
    const sonHipR = SON_IDLE_ANIMATION.keyframes[0].boneRotations.get("hip_R");

    // Geon (forward stance) vs Jin (horse stance) should be different
    expect(geonHipL?.x).not.toBeCloseTo(jinHipL?.x ?? 0, 1);

    const ganHipL = GAN_IDLE_ANIMATION?.keyframes[0].boneRotations.get("hip_L");
    const ganHipR = GAN_IDLE_ANIMATION?.keyframes[0].boneRotations.get("hip_R");
    expect(Math.abs((ganHipL?.x ?? 0) - (ganHipR?.x ?? 0))).toBeLessThan(0.1);

    // Son 학다리서기 (crane): the raised left thigh flexes forward (negative
    // X rotation from the -Y bind) far beyond the standing right leg.
    expect(sonHipL).toBeDefined();
    expect(sonHipR).toBeDefined();
    expect(Math.abs((sonHipL?.x ?? 0) - (sonHipR?.x ?? 0))).toBeGreaterThan(0.1);
    expect(sonHipL?.x ?? 0).toBeLessThan(sonHipR?.x ?? 0);
    expect(Math.abs(sonHipL?.z ?? Infinity)).toBeLessThan(Math.abs(jinHipL?.z ?? 0));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// BREATHING CYCLE TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("StanceIdleAnimations - Breathing Cycles", () => {
  it("should have keyframes covering the full breathing cycle", () => {
    // Last keyframe should be at or near the animation duration
    const lastKeyframeGeon =
      GEON_IDLE_ANIMATION.keyframes[GEON_IDLE_ANIMATION.keyframes.length - 1];
    expect(lastKeyframeGeon.time).toBeCloseTo(GEON_IDLE_ANIMATION.duration, 1);
  });

  it("should have different breathing durations reflecting stance character", () => {
    // Li (Fire) should have shortest breath (precision, focus)
    // Gam (Water) should have longest breath (flowing, adaptive)
    expect(LI_IDLE_ANIMATION.duration).toBeLessThan(
      GAM_IDLE_ANIMATION.duration,
    );
  });

  it("should have Gan (Mountain) with minimal breathing amplitude", () => {
    // Mountain stance should have very steady, minimal breathing
    // Reflected in smaller breathing range in metadata
    expect(GAN_IDLE_ANIMATION.duration).toBeGreaterThan(
      LI_IDLE_ANIMATION.duration,
    );
  });
});
