/**
 * Integration Tests for Limb Exposure and Counter-Attack System
 *
 * Tests the complete flow from technique execution through limb exposure
 * detection to counter-attack opportunity and AI decision-making.
 *
 * @module systems/combat/__tests__/LimbExposureIntegration.test
 */

import { describe, it, expect } from "vitest";
import { calculateCounterOpportunity } from "./LimbExposureSystem";
import type { KoreanTechnique } from "../vitalpoint/types";
import { TrigramStance } from "../../types/common";

/**
 * Create a test technique with full exposure configuration
 */
function createKickTechnique(): KoreanTechnique {
  return {
    id: "test_roundhouse_kick",
    name: {
      korean: "돌려차기",
      english: "Roundhouse Kick",
      romanized: "dolryeo-chagi",
    },
    koreanName: "돌려차기",
    englishName: "Roundhouse Kick",
    romanized: "dolryeo-chagi",
    description: {
      korean: "강력한 회전 발차기",
      english: "Powerful spinning kick",
    },
    stance: TrigramStance.GEON,
    type: "kick",
    damageType: "blunt",
    damage: 35,
    kiCost: 20,
    staminaCost: 25,
    accuracy: 0.78,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.1,
      exposureWindow: {
        exposedLimb: "right_leg",
        startTime: 0.5,
        duration: 350,
        vulnerabilityMultiplier: 2.0,
        allowsBreaking: true,
      },
    },
    executionTime: 800,
    recoveryTime: 1100,
    critChance: 0.18,
    critMultiplier: 1.8,
    category: "heavy",
    range: "medium",
  };
}

describe("LimbExposureSystem Integration", () => {
  describe("Complete Attack-Counter Flow", () => {
    it("should detect exposure during kick and enable counter", () => {
      const kickTechnique = createKickTechnique();

      // Attacker starts kick
      const windUpTime = 200; // Before exposure window
      let opportunity = calculateCounterOpportunity(
        kickTechnique,
        windUpTime
      );
      expect(opportunity).toBeUndefined(); // Too early

      // Mid-kick - peak extension
      const peakTime = 500; // 800 * 0.5 + 100ms = within window
      opportunity = calculateCounterOpportunity(kickTechnique, peakTime);
      expect(opportunity).toBeDefined();
      expect(opportunity?.exposedLimb).toBe("right_leg");
      expect(opportunity?.allowsBreaking).toBe(true);
      expect(opportunity?.vulnerabilityMultiplier).toBe(2.0);

      // Recovery phase - window closed
      const recoveryTime = 900; // After exposure window
      opportunity = calculateCounterOpportunity(kickTechnique, recoveryTime);
      expect(opportunity).toBeUndefined();
    });

  });


  describe("Edge Cases", () => {
    it("should handle technique without exposure window gracefully", () => {
      const technique: KoreanTechnique = {
        ...createKickTechnique(),
        reachConfig: {
          bodyPart: "arm",
          techniqueType: "punch",
          baseExtension: 0.9,
          // No exposureWindow defined
        },
      };

      const opportunity = calculateCounterOpportunity(technique, 400);
      expect(opportunity).toBeUndefined();
    });

  });
});
