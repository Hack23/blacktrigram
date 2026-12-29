/**
 * Unit tests for FacialExpressions system
 * 
 * Tests facial expression calculation from combat state,
 * expression transitions, and facial damage tracking.
 */

import { describe, it, expect } from "vitest";
import {
  getExpressionFromCombatState,
  createDefaultFacialDamage,
} from "./FacialExpressions";
import {
  FacialExpression,
} from "@/types/facial";

describe("FacialExpressions", () => {
  describe("getExpressionFromCombatState", () => {
    it("should return DEFEATED when consciousness < 20", () => {
      const expression = getExpressionFromCombatState(
        50, // health
        100, // maxHealth
        50, // stamina
        30, // pain
        15, // consciousness (low)
        false, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.DEFEATED);
    });

    it("should return PAINED when just hit", () => {
      const expression = getExpressionFromCombatState(
        70, // health
        100, // maxHealth
        60, // stamina
        60, // pain (ignored - reserved for future intensity calculation)
        100, // consciousness
        true, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.PAINED);
    });

    it("should return EXHAUSTED when stamina < 30", () => {
      const expression = getExpressionFromCombatState(
        80, // health
        100, // maxHealth
        25, // stamina (low)
        20, // pain
        100, // consciousness
        false, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.EXHAUSTED);
    });

    it("should return VICTORIOUS when just landed a hit", () => {
      const expression = getExpressionFromCombatState(
        85, // health
        100, // maxHealth
        70, // stamina
        10, // pain
        100, // consciousness
        false, // justHit
        true // justLanded
      );
      expect(expression).toBe(FacialExpression.VICTORIOUS);
    });

    it("should return FOCUSED when high resources", () => {
      const expression = getExpressionFromCombatState(
        90, // health (high)
        100, // maxHealth
        80, // stamina (high)
        5, // pain (low)
        100, // consciousness
        false, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.FOCUSED);
    });

    it("should return NEUTRAL as default state", () => {
      const expression = getExpressionFromCombatState(
        50, // health (medium)
        100, // maxHealth
        50, // stamina (medium)
        30, // pain (medium)
        100, // consciousness
        false, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.NEUTRAL);
    });

    it("should prioritize PAINED over EXHAUSTED", () => {
      const expression = getExpressionFromCombatState(
        50, // health
        100, // maxHealth
        20, // stamina (low)
        70, // pain (high)
        100, // consciousness
        true, // justHit
        false // justLanded
      );
      expect(expression).toBe(FacialExpression.PAINED);
    });
  });

  describe("createDefaultFacialDamage", () => {
    it("should create zero-damage state", () => {
      const damage = createDefaultFacialDamage();
      
      expect(damage.leftEyeSwelling).toBe(0);
      expect(damage.rightEyeSwelling).toBe(0);
      expect(damage.mouthBleeding).toBe(0);
      expect(damage.noseBleeding).toBe(0);
      expect(damage.leftCheekBruise).toBe(0);
      expect(damage.rightCheekBruise).toBe(0);
      expect(damage.foreheadBruise).toBe(0);
      expect(damage.jawBruise).toBe(0);
      expect(damage.totalFacialDamage).toBe(0);
    });
  });
});
