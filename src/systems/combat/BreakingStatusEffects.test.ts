/**
 * Tests for Breaking Status Effects Constants
 *
 * Validates that status effect IDs are properly defined and can be used
 * for type-safe status effect management.
 *
 * @module systems/combat/__tests__/BreakingStatusEffects.test
 */

import { describe, it, expect } from "vitest";
import {
  BREAKING_STATUS_EFFECT_IDS,
  type BreakingStatusEffectId,
} from "./BreakingStatusEffects";

describe("BreakingStatusEffects", () => {
  describe("BREAKING_STATUS_EFFECT_IDS", () => {
    it("should define all required status effect IDs", () => {
      expect(BREAKING_STATUS_EFFECT_IDS.PAIN).toBe("pain");
      expect(BREAKING_STATUS_EFFECT_IDS.SEVERE_INJURY).toBe("severe_injury");
      expect(BREAKING_STATUS_EFFECT_IDS.DISABLED_LIMB).toBe("disabled_limb");
      expect(BREAKING_STATUS_EFFECT_IDS.INJURED_LIMB).toBe("injured_limb");
      expect(BREAKING_STATUS_EFFECT_IDS.SPRAINED_JOINT).toBe("sprained_joint");
      expect(BREAKING_STATUS_EFFECT_IDS.IMPAIRED_MOBILITY).toBe(
        "impaired_mobility"
      );
      expect(BREAKING_STATUS_EFFECT_IDS.BLEEDING).toBe("bleeding");
    });

    it("should have all IDs as const values", () => {
      // Type check - this should compile without errors
      const pain: "pain" = BREAKING_STATUS_EFFECT_IDS.PAIN;
      expect(pain).toBe("pain");
    });

    it("should export exactly 7 status effect IDs", () => {
      const ids = Object.keys(BREAKING_STATUS_EFFECT_IDS);
      expect(ids).toHaveLength(7);
    });
  });



  describe("Type Safety", () => {
    it("should allow using constants as BreakingStatusEffectId type", () => {
      const pain: BreakingStatusEffectId = BREAKING_STATUS_EFFECT_IDS.PAIN;
      const bleeding: BreakingStatusEffectId =
        BREAKING_STATUS_EFFECT_IDS.BLEEDING;

      expect(pain).toBe("pain");
      expect(bleeding).toBe("bleeding");
    });

    it("should work in string arrays", () => {
      const effects: string[] = [
        BREAKING_STATUS_EFFECT_IDS.PAIN,
        BREAKING_STATUS_EFFECT_IDS.BLEEDING,
      ];

      expect(effects).toContain("pain");
      expect(effects).toContain("bleeding");
    });

    it("should work in readonly arrays", () => {
      const effects: readonly string[] = [
        BREAKING_STATUS_EFFECT_IDS.SEVERE_INJURY,
        BREAKING_STATUS_EFFECT_IDS.DISABLED_LIMB,
      ];

      expect(effects).toHaveLength(2);
      expect(effects[0]).toBe("severe_injury");
    });
  });

  describe("Integration with LimbExposureSystem", () => {
    it("should provide IDs compatible with StatusEffect.id field", () => {
      // StatusEffect.id is of type string
      const statusEffectId: string = BREAKING_STATUS_EFFECT_IDS.PAIN;
      expect(typeof statusEffectId).toBe("string");
    });

    it("should support building status effect ID arrays", () => {
      const statusEffects: string[] = [BREAKING_STATUS_EFFECT_IDS.PAIN];

      // Add more based on severity
      statusEffects.push(
        BREAKING_STATUS_EFFECT_IDS.SEVERE_INJURY,
        BREAKING_STATUS_EFFECT_IDS.DISABLED_LIMB
      );

      expect(statusEffects).toHaveLength(3);
      expect(statusEffects).toContain("pain");
      expect(statusEffects).toContain("severe_injury");
      expect(statusEffects).toContain("disabled_limb");
    });
  });
});
