/**
 * Tests for DamageCalculator's defense/blocking reduction model — the only
 * method with production callers (CombatSystem.calculateDamage). The former
 * vital-point/technique/critical/throw/healing calculators were removed as
 * dead code; see DamageCalculator.ts.
 *
 * @module systems/vitalpoint/DamageCalculator.test
 */
import { describe, expect, it } from "vitest";
import { DamageCalculator } from "./DamageCalculator";

describe("DamageCalculator", () => {
  describe("calculateDamageReduction", () => {
    it("should reduce damage based on defense", () => {
      const reducedDamage = DamageCalculator.calculateDamageReduction(
        100,
        50,
        false,
      );

      expect(reducedDamage).toBeLessThan(100);
    });

    it("should reduce damage more with higher defense", () => {
      const lowDefense = DamageCalculator.calculateDamageReduction(
        100,
        25,
        false,
      );
      const highDefense = DamageCalculator.calculateDamageReduction(
        100,
        100,
        false,
      );

      expect(highDefense).toBeLessThan(lowDefense);
    });

    it("should apply blocking multiplier", () => {
      const notBlocking = DamageCalculator.calculateDamageReduction(
        100,
        50,
        false,
      );
      const blocking = DamageCalculator.calculateDamageReduction(100, 50, true);

      expect(blocking).toBeLessThan(notBlocking);
      expect(blocking).toBe(notBlocking * 0.5);
    });

    it("should cap defense reduction at 80%", () => {
      const maxDefense = DamageCalculator.calculateDamageReduction(
        100,
        999,
        false,
      );

      // 100 * (1 - 0.8) = 20 minimum (allow floating point tolerance)
      expect(maxDefense).toBeGreaterThanOrEqual(19.9);
    });

    it("should ensure minimum damage of 1", () => {
      const reduced = DamageCalculator.calculateDamageReduction(2, 999, true);

      expect(reduced).toBeGreaterThanOrEqual(1);
    });

    it("should handle zero defense", () => {
      const result = DamageCalculator.calculateDamageReduction(100, 0, false);

      expect(result).toBe(100);
    });

    it("should handle very high incoming damage", () => {
      const result = DamageCalculator.calculateDamageReduction(9999, 50, false);

      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(9999);
    });
  });
});
