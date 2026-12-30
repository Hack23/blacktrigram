/**
 * Unit tests for PhysicalReachCalculator
 *
 * Tests biomechanics-accurate reach calculations including:
 * - Body pivot contribution for kicks (0.25m)
 * - Archetype-specific limb lengths
 * - Animation timing and reach multipliers
 * - Stance modifiers from Eight Trigrams
 */

import { PhysicalAttributes } from "@/types";
import { TrigramStance } from "@/types/common";
import { describe, expect, it } from "vitest";
import { AnimationType } from "../animation";
import {
  PhysicalReachCalculator,
  physicalReachCalculator,
} from "./PhysicalReachCalculator";
import {
  getStrikeProfile,
  scaleStrikeReach,
} from "../animation/core/StrikeProfile";

describe("PhysicalReachCalculator", () => {
  const calculator = new PhysicalReachCalculator();

  // Test archetype physical attributes (matching canonical data)
  const AMSALJA_PHYSICAL: PhysicalAttributes = {
    weight: 75,
    legLength: 102, // cm - longest legs
    armLength: 82, // cm - longest arms
    muscleMass: 30, // kg - lean functional muscle
    fatMass: 10, // kg - 13% body fat
    age: 28, // years - peak agility
    totalHeight: 186, // cm - tall for reach
    torsoLength: 58, // cm - compact torso
    headSize: 22, // cm - normal profile
    neckLength: 11, // cm - longer for evasion
    shoulderWidth: 44, // cm - lean athletic
    walkSpeed: 6.5, // m/s - fastest
    runSpeed: 11.0, // m/s - fastest sprint
    acceleration: 15.0, // m/s² - highest explosiveness
  };

  const HACKER_PHYSICAL: PhysicalAttributes = {
    weight: 72,
    legLength: 92, // cm - standard proportions
    armLength: 73, // cm - average reach
    muscleMass: 28, // kg - moderate for tech worker
    fatMass: 15, // kg - 21% body fat
    age: 26, // years - young digital native
    totalHeight: 175, // cm - average height
    torsoLength: 57, // cm - average
    headSize: 22, // cm - average
    neckLength: 10, // cm - average
    shoulderWidth: 43, // cm - average span
    walkSpeed: 5.5, // m/s - average movement
    runSpeed: 8.5, // m/s - moderate sprint
    acceleration: 10.0, // m/s² - moderate explosiveness
  };

  describe("FK-measured reach (canonical clips)", () => {
    // Effective reach at the declared peak must equal the striker's
    // FK-measured reach (limb-scaled) — the clip is the ground truth, not
    // limb×multiplier estimates. GEON stance factor at half strength = 1.05.
    const expectFkParity = (
      type: AnimationType,
      attrs: PhysicalAttributes,
      stance: TrigramStance = TrigramStance.GEON,
      stanceFactor = 1.05,
    ) => {
      const profile = getStrikeProfile(type);
      expect(profile, `${type} should have a strike profile`).toBeDefined();
      const result = calculator.calculateReach(
        attrs,
        type,
        profile!.declaredPeakTime,
        stance,
      );
      const expected = scaleStrikeReach(profile!, attrs) * stanceFactor;
      expect(result.effectiveReach).toBeCloseTo(expected, 5);
      // measured non-limb contribution (shoulder offset / hip rotation)
      expect(result.bodyPivotContribution).toBeCloseTo(
        Math.max(0, scaleStrikeReach(profile!, attrs) - result.baseLimbLength),
        5,
      );
      return result;
    };

    it("matches measured striker reach at peak for kicks", () => {
      const result = expectFkParity(
        AnimationType.ROUNDHOUSE_KICK,
        AMSALJA_PHYSICAL,
      );
      expect(result.baseLimbLength).toBe(1.02);
    });

    it("matches measured striker reach at peak for front kicks", () => {
      expectFkParity(AnimationType.FRONT_KICK, AMSALJA_PHYSICAL);
    });

    it("matches measured striker reach at peak for knee strikes", () => {
      expectFkParity(AnimationType.KNEE_STRIKE, AMSALJA_PHYSICAL);
    });

    it("matches measured striker reach at peak for punches", () => {
      const result = expectFkParity(AnimationType.JAB, AMSALJA_PHYSICAL);
      expect(result.baseLimbLength).toBe(0.82); // Arm length in meters
    });

    it("matches measured striker reach at peak for crosses and hooks", () => {
      expectFkParity(AnimationType.CROSS, AMSALJA_PHYSICAL);
      expectFkParity(AnimationType.HOOK, AMSALJA_PHYSICAL);
    });
  });

  describe("Archetype Physical Differences", () => {
    it("should calculate different reaches for different archetypes (kicks)", () => {
      const amsaljaKick = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.GEON,
      );

      const hackerKick = calculator.calculateReach(
        HACKER_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.GEON,
      );

      // Amsalja has 102cm legs vs Hacker's 92cm legs
      expect(amsaljaKick.effectiveReach).toBeGreaterThan(
        hackerKick.effectiveReach,
      );
      expect(amsaljaKick.baseLimbLength).toBe(1.02);
      expect(hackerKick.baseLimbLength).toBe(0.92);
    });

    it("should calculate different reaches for different archetypes (punches)", () => {
      const amsaljaJab = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.JAB,
        0.15,
        TrigramStance.GEON,
      );

      const hackerJab = calculator.calculateReach(
        HACKER_PHYSICAL,
        AnimationType.JAB,
        0.15,
        TrigramStance.GEON,
      );

      // Amsalja has 82cm arms vs Hacker's 73cm arms
      expect(amsaljaJab.effectiveReach).toBeGreaterThan(
        hackerJab.effectiveReach,
      );
      expect(amsaljaJab.baseLimbLength).toBe(0.82);
      expect(hackerJab.baseLimbLength).toBe(0.73);
    });
  });

  describe("Stance Modifiers", () => {
    it("should apply Li (Fire) stance 1.2x reach modifier", () => {
      const taeKick = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.TAE, // Lake stance - 1.0x (neutral)
      );

      const liKick = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.LI,
      );

      // Li stance should increase reach
      expect(liKick.stanceModifier).toBe(1.2);
      expect(taeKick.stanceModifier).toBe(1.0);
      expect(liKick.effectiveReach).toBeGreaterThan(taeKick.effectiveReach);
      // Stance deviation is applied at half strength over FK-measured reach:
      // Li 1.2 -> 1.10, Tae 1.0 -> 1.0, so Li reaches 10% farther than Tae.
      expect(liKick.effectiveReach / taeKick.effectiveReach).toBeCloseTo(
        1.1,
        2,
      );
    });

    it("should apply Gan (Mountain) stance 0.9x reach modifier", () => {
      const taeKick = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.TAE, // Lake stance - 1.0x (neutral)
      );

      const ganKick = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.GAN,
      );

      // Gan stance should decrease reach by 10%
      expect(ganKick.stanceModifier).toBe(0.9);
      expect(ganKick.effectiveReach).toBeLessThan(taeKick.effectiveReach);
    });
  });

  describe("Documented Examples", () => {
    it("Amsalja roundhouse kick (Li stance): FK reach at halved stance factor", () => {
      const profile = getStrikeProfile(AnimationType.ROUNDHOUSE_KICK)!;
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        profile.declaredPeakTime,
        TrigramStance.LI,
      );

      expect(result.baseLimbLength).toBe(1.02); // 102cm → 1.02m
      expect(result.stanceModifier).toBe(1.2); // Li stance (reported raw)
      // FK-measured striker reach, limb-scaled, ×1.10 (halved Li factor).
      // The rendered foot reach is ~0.8 m for this build — the legacy
      // limb×multiplier estimate claimed ~1.60 m (phantom hits in air).
      expect(result.effectiveReach).toBeCloseTo(
        scaleStrikeReach(profile, AMSALJA_PHYSICAL) * 1.1,
        5,
      );
      expect(result.effectiveReach).toBeGreaterThan(0.6);
      // Upper bound includes the 0.18 m forward drive a rear-leg kick carries
      // into its strike (KICK_FORWARD_TRAVEL): the root-measured reach grows
      // with the body that travels, so the old 1.15 m ceiling no longer holds.
      expect(result.effectiveReach).toBeLessThan(1.25);
    });

    it("Amsalja jab: FK fist reach, not limb+guessed-offset", () => {
      const profile = getStrikeProfile(AnimationType.JAB)!;
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.JAB,
        profile.declaredPeakTime,
        TrigramStance.GEON,
      );

      expect(result.baseLimbLength).toBe(0.82); // 82cm → 0.82m
      expect(result.effectiveReach).toBeCloseTo(
        scaleStrikeReach(profile, AMSALJA_PHYSICAL) * 1.05,
        5,
      );
      expect(result.effectiveReach).toBeGreaterThan(0.55);
      // Extended jab (elbow ~150° at contact): FK fist reach on the
      // longest-limb archetype legitimately exceeds the old bent-jab cap;
      // the punch<kick hierarchy is pinned in calculateMaxReach below.
      expect(result.effectiveReach).toBeLessThan(1.3);
    });
  });

  describe("calculateMaxReach", () => {
    it("should return maximum possible reach for a technique", () => {
      const profile = getStrikeProfile(AnimationType.ROUNDHOUSE_KICK)!;
      const maxReach = calculator.calculateMaxReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        TrigramStance.LI,
      );

      // Max reach = FK reach at declared peak (halved Li factor 1.10)
      expect(maxReach).toBeCloseTo(
        scaleStrikeReach(profile, AMSALJA_PHYSICAL) * 1.1,
        5,
      );
      expect(maxReach).toBeGreaterThan(0.6);
    });

    it("should return lower max reach for punches than kicks", () => {
      // FK truth: a linear side kick's foot extends farther than a jab's
      // fist. (Roundhouse is not used here: its foot is mid-rotation at the
      // declared peak, so its horizontal reach under-reads by design.)
      const kickReach = calculator.calculateMaxReach(
        AMSALJA_PHYSICAL,
        AnimationType.SIDE_KICK,
        TrigramStance.GEON,
      );

      const punchReach = calculator.calculateMaxReach(
        AMSALJA_PHYSICAL,
        AnimationType.JAB,
        TrigramStance.GEON,
      );

      expect(kickReach).toBeGreaterThan(punchReach);
    });
  });

  describe("Edge Cases", () => {
    it("should handle chamber phase with minimal reach", () => {
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.05, // Very early in chamber - some extension starting
        TrigramStance.GEON,
      );

      // At early chamber, should have minimal reach
      expect(result.effectiveReach).toBeGreaterThanOrEqual(0);
      expect(result.effectiveReach).toBeLessThan(
        (result.baseLimbLength + result.bodyPivotContribution) * 0.5, // Less than half full extension
      );
    });

    it("should handle retraction phase", () => {
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.6, // Late in animation - retraction
        TrigramStance.GEON,
      );

      // Retraction should have lower reach than peak
      const peakResult = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32, // Peak
        TrigramStance.GEON,
      );

      expect(result.effectiveReach).toBeLessThan(peakResult.effectiveReach);
    });

    it("should handle extreme stance modifiers", () => {
      // Even with extreme modifiers, reach should remain positive
      const result = calculator.calculateReach(
        HACKER_PHYSICAL,
        AnimationType.JAB,
        0.15,
        TrigramStance.GAN, // 0.9x modifier
      );

      expect(result.effectiveReach).toBeGreaterThan(0);
      expect(result.effectiveReach).toBeLessThan(2.0); // Reasonable upper bound
    });
  });

  describe("Singleton Instance", () => {
    it("should export a singleton instance", () => {
      expect(physicalReachCalculator).toBeInstanceOf(PhysicalReachCalculator);
    });

    it("should produce consistent results across calls", () => {
      const result1 = physicalReachCalculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.LI,
      );

      const result2 = physicalReachCalculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        0.32,
        TrigramStance.LI,
      );

      expect(result1.effectiveReach).toBe(result2.effectiveReach);
    });
  });

  describe("Real-World Validation", () => {
    // Reach ranges are the FK-measured striker reaches of the rendered
    // clips (limb-scaled per archetype). A striking foot ~0.9 m from the
    // fighter's root cannot connect at 1.4 m — those legacy expectations
    // encoded phantom hits.
    it("produces FK-truth kick reach values", () => {
      const profile = getStrikeProfile(AnimationType.ROUNDHOUSE_KICK)!;
      for (const attrs of [HACKER_PHYSICAL, AMSALJA_PHYSICAL]) {
        const result = calculator.calculateReach(
          attrs,
          AnimationType.ROUNDHOUSE_KICK,
          profile.declaredPeakTime,
          TrigramStance.GEON,
        );
        expect(result.effectiveReach).toBeCloseTo(
          scaleStrikeReach(profile, attrs) * 1.05,
          5,
        );
        expect(result.effectiveReach).toBeGreaterThan(0.55);
        // Same forward-travel allowance as above (see KICK_FORWARD_TRAVEL).
        expect(result.effectiveReach).toBeLessThan(1.25);
      }
    });

    it("produces FK-truth punch reach values", () => {
      const profile = getStrikeProfile(AnimationType.JAB)!;
      for (const attrs of [HACKER_PHYSICAL, AMSALJA_PHYSICAL]) {
        const result = calculator.calculateReach(
          attrs,
          AnimationType.JAB,
          profile.declaredPeakTime,
          TrigramStance.GEON,
        );
        expect(result.effectiveReach).toBeCloseTo(
          scaleStrikeReach(profile, attrs) * 1.05,
          5,
        );
        expect(result.effectiveReach).toBeGreaterThan(0.45);
        // Extended jab (elbow ~150° at contact): FK fist reach on the
      // longest-limb archetype legitimately exceeds the old bent-jab cap;
      // the punch<kick hierarchy is pinned in calculateMaxReach below.
      expect(result.effectiveReach).toBeLessThan(1.3);
      }
    });

    it("longer limbs reach farther (archetype scaling preserved)", () => {
      const profile = getStrikeProfile(AnimationType.JAB)!;
      const amsalja = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.JAB,
        profile.declaredPeakTime,
        TrigramStance.GEON,
      );
      const hacker = calculator.calculateReach(
        HACKER_PHYSICAL,
        AnimationType.JAB,
        profile.declaredPeakTime,
        TrigramStance.GEON,
      );
      expect(amsalja.effectiveReach).toBeGreaterThan(hacker.effectiveReach);
      // ratio follows arm-length ratio (82/73) exactly under limb scaling
      expect(amsalja.effectiveReach / hacker.effectiveReach).toBeCloseTo(
        82 / 73,
        5,
      );
    });
  });

  describe("Hybrid Reach System (baseExtension)", () => {
    // FK-measured profiles supersede authored baseExtension guesses: when a
    // canonical clip has been measured, its real striker reach wins and
    // baseExtension is echoed for reporting only. The legacy
    // limb×max(baseExtension, multiplier) formula remains as the fallback
    // for animations without a measured profile.
    it("measured reach ignores baseExtension inflation (front kick)", () => {
      const profile = getStrikeProfile(AnimationType.FRONT_KICK)!;
      const reachConfig = {
        bodyPart: "leg" as const,
        techniqueType: "kick" as const,
        baseExtension: 1.05,
      };
      const withConfig = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.FRONT_KICK,
        profile.declaredPeakTime,
        TrigramStance.GEON,
        reachConfig,
      );
      const withoutConfig = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.FRONT_KICK,
        profile.declaredPeakTime,
        TrigramStance.GEON,
      );
      expect(withConfig.baseExtension).toBe(1.05);
      expect(withConfig.effectiveReach).toBeCloseTo(
        withoutConfig.effectiveReach,
        5,
      );
      expect(withConfig.effectiveReach).toBeCloseTo(
        scaleStrikeReach(profile, AMSALJA_PHYSICAL) * 1.05,
        5,
      );
    });

    it("measured reach ignores undersized baseExtension too", () => {
      const profile = getStrikeProfile(AnimationType.ROUNDHOUSE_KICK)!;
      const reachConfig = {
        bodyPart: "leg" as const,
        techniqueType: "kick" as const,
        baseExtension: 0.8,
      };
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.ROUNDHOUSE_KICK,
        profile.declaredPeakTime,
        TrigramStance.GEON,
        reachConfig,
      );
      expect(result.effectiveReach).toBeCloseTo(
        scaleStrikeReach(profile, AMSALJA_PHYSICAL) * 1.05,
        5,
      );
    });

    it("legacy fallback honors baseExtension for profile-less animations", () => {
      // WALK has no hit timing and no strike profile -> legacy formula.
      expect(getStrikeProfile(AnimationType.WALK)).toBeUndefined();
      const reachConfig = {
        bodyPart: "arm" as const,
        techniqueType: "punch" as const,
        baseExtension: 1.05,
      };
      const result = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.WALK,
        0.5,
        TrigramStance.GEON,
        reachConfig,
      );
      expect(result.finalExtensionMultiplier).toBeCloseTo(1.05, 5);
      // (arm 0.82 + punch pivot 0.32) x 1.05 x stance 1.1 (legacy full modifier)
      expect(result.effectiveReach).toBeCloseTo((0.82 + 0.32) * 1.05 * 1.1, 5);
    });

    it("front kick max reach is the measured reach, config-independent", () => {
      const profile = getStrikeProfile(AnimationType.FRONT_KICK)!;
      const musaPhysical: PhysicalAttributes = {
        weight: 80,
        legLength: 95,
        armLength: 75,
        muscleMass: 35,
        fatMass: 12,
        age: 30,
        totalHeight: 180,
        torsoLength: 60,
        headSize: 23,
        neckLength: 11,
        shoulderWidth: 46,
        walkSpeed: 1.8,
        runSpeed: 3.42,
        acceleration: 30.0,
      };
      const withConfig = calculator.calculateMaxReach(
        musaPhysical,
        AnimationType.FRONT_KICK,
        TrigramStance.GEON,
        {
          bodyPart: "leg" as const,
          techniqueType: "kick" as const,
          baseExtension: 1.05,
        },
      );
      const withoutConfig = calculator.calculateMaxReach(
        musaPhysical,
        AnimationType.FRONT_KICK,
        TrigramStance.GEON,
      );
      expect(withConfig).toBeCloseTo(withoutConfig, 5);
      expect(withConfig).toBeCloseTo(
        scaleStrikeReach(profile, musaPhysical) * 1.05,
        5,
      );
    });

    it("should maintain reach curve with baseExtension (no phantom hits)", () => {
      // This test verifies that baseExtension doesn't force full reach at the
      // start/end of hit window - reach should still ramp up/down with animation
      const reachConfig = {
        bodyPart: "leg" as const,
        techniqueType: "kick" as const,
        baseExtension: 1.05,
      };

      // FRONT_KICK timing: start=0.15, peak=0.27, end=0.4, maxReachMultiplier=1.0
      // With baseExtension 1.05, peak extension becomes max(1.05, 1.0) = 1.05

      // At start of hit window (0.15s) - reach should be near zero
      const startResult = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.FRONT_KICK,
        0.15, // Start time
        TrigramStance.GEON,
        reachConfig,
      );

      // At peak (0.27s) - reach should be maximum
      const peakResult = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.FRONT_KICK,
        0.27, // Peak time
        TrigramStance.GEON,
        reachConfig,
      );

      // At end of hit window (0.4s) - reach should be near zero again
      const endResult = calculator.calculateReach(
        AMSALJA_PHYSICAL,
        AnimationType.FRONT_KICK,
        0.4, // End time
        TrigramStance.GEON,
        reachConfig,
      );

      // Verify reach curve: start and end should be much less than peak
      expect(startResult.effectiveReach).toBeLessThan(peakResult.effectiveReach * 0.5);
      expect(endResult.effectiveReach).toBeLessThan(peakResult.effectiveReach * 0.5);
      
      // Peak should use the designed baseExtension
      expect(peakResult.finalExtensionMultiplier).toBeCloseTo(1.05, 2);
      
      // Start and end should have reduced extension due to curve factor
      expect(startResult.finalExtensionMultiplier).toBeLessThan(1.05);
      expect(endResult.finalExtensionMultiplier).toBeLessThan(1.05);
    });
  });
});
