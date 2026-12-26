/**
 * Tests for Limb Exposure System
 *
 * Validates counter-attack opportunity detection against the live
 * and breaking technique mechanics.
 *
 * @module systems/combat/__tests__/LimbExposureSystem.test
 */

import { calculateCounterOpportunity } from "./LimbExposureSystem";
import type { KoreanTechnique } from "../vitalpoint/types";
import { TrigramStance } from "../../types/common";

/**
 * Create a test technique with exposure configuration
 */
function createTestTechnique(
  overrides: Partial<KoreanTechnique> = {}
): KoreanTechnique {
  return {
    id: "test_technique",
    name: {
      korean: "테스트 기술",
      english: "Test Technique",
      romanized: "Test",
    },
    koreanName: "테스트 기술",
    englishName: "Test Technique",
    romanized: "Test",
    description: {
      korean: "테스트용",
      english: "For testing",
    },
    stance: TrigramStance.GEON,
    type: "strike",
    damageType: "blunt",
    damage: 30,
    kiCost: 15,
    staminaCost: 20,
    accuracy: 0.8,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.95,
      exposureWindow: {
        exposedLimb: "right_arm",
        startTime: 0.4,
        duration: 300,
        vulnerabilityMultiplier: 1.5,
        allowsBreaking: false,
      },
    },
    executionTime: 800,
    recoveryTime: 1200,
    critChance: 0.1,
    critMultiplier: 1.5,
    category: "medium",
    range: "short",
    ...overrides,
  };
}

describe("LimbExposureSystem", () => {
  describe("calculateCounterOpportunity", () => {
    it("should return undefined when no exposure window is defined", () => {
      const technique = createTestTechnique({
        reachConfig: {
          bodyPart: "arm",
          techniqueType: "punch",
          baseExtension: 0.9,
          // No exposureWindow
        },
      });

      const result = calculateCounterOpportunity(technique, 400);
      expect(result).toBeUndefined();
    });

    it("should return undefined when current time is before exposure window", () => {
      const technique = createTestTechnique();
      const beforeWindow = technique.executionTime * 0.4 - 100;

      const result = calculateCounterOpportunity(technique, beforeWindow);
      expect(result).toBeUndefined();
    });

    it("should return undefined when current time is after exposure window", () => {
      const technique = createTestTechnique();
      const afterWindow = technique.executionTime * 0.4 + 400;

      const result = calculateCounterOpportunity(technique, afterWindow);
      expect(result).toBeUndefined();
    });

    it("should return counter opportunity during exposure window", () => {
      const technique = createTestTechnique();
      const duringWindow = technique.executionTime * 0.4 + 100;

      const result = calculateCounterOpportunity(technique, duringWindow);

      expect(result).toBeDefined();
      expect(result?.exposedLimb).toBe("right_arm");
      expect(result?.vulnerabilityMultiplier).toBe(1.5);
      expect(result?.allowsBreaking).toBe(false);
      expect(result?.windowStart).toBe(320); // 800 * 0.4
      expect(result?.windowDuration).toBe(300);
    });

    it("should recommend breaking techniques for kick exposures", () => {
      const kickTechnique = createTestTechnique({
        reachConfig: {
          bodyPart: "leg",
          techniqueType: "kick",
          baseExtension: 1.1,
          exposureWindow: {
            exposedLimb: "right_leg",
            startTime: 0.5,
            duration: 400,
            vulnerabilityMultiplier: 2.2,
            allowsBreaking: true,
          },
        },
      });

      const result = calculateCounterOpportunity(
        kickTechnique,
        kickTechnique.executionTime * 0.5 + 100
      );

      expect(result).toBeDefined();
      // Real library techniques targeting the leg/ankle region
      expect(result?.recommendedCounters).toContain("gon_leg_sweep");
      expect(result?.recommendedCounters).toContain("gon_ankle_pick");
    });

    it("should recommend joint locks for arm exposures with breaking", () => {
      const punchTechnique = createTestTechnique({
        reachConfig: {
          bodyPart: "arm",
          techniqueType: "punch",
          baseExtension: 0.95,
          exposureWindow: {
            exposedLimb: "right_arm",
            startTime: 0.4,
            duration: 300,
            vulnerabilityMultiplier: 1.8,
            allowsBreaking: true,
          },
        },
      });

      const result = calculateCounterOpportunity(
        punchTechnique,
        punchTechnique.executionTime * 0.4 + 100
      );

      expect(result).toBeDefined();
      // Real library techniques targeting the arm region (JOINT ranked first)
      expect(result?.recommendedCounters).toContain("tae_arm_bar");
      expect(result?.recommendedCounters).toContain("tae_elbow_lock");
    });
  });
});
