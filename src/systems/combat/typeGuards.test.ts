/**
 * Tests for combat system type guards
 */

import { describe, expect, it } from "vitest";
import {
  PlayerArchetype,
  VitalPointCategory,
  VitalPointSeverity,
} from "../../types/common";
import { VitalPoint } from "../vitalpoint/types";
import { isVitalPoint } from "./typeGuards";

describe("Combat Type Guards", () => {


  describe("isVitalPoint", () => {
    const validVitalPoint: VitalPoint = {
      id: "test_vital_point",
      names: {
        korean: "백회",
        english: "Baihui",
        romanized: "Baekhe",
      },
      position: { x: 0, y: 0 },
      category: VitalPointCategory.NEUROLOGICAL,
      severity: VitalPointSeverity.CRITICAL,
      effects: [],
      description: {
        korean: "머리 꼭대기",
        english: "Top of head",
      },
      targetingDifficulty: 0.8,
      effectiveStances: [],
    };

    // Helper to create object with property omitted
    const omit = <T extends object, K extends keyof T>(
      obj: T,
      key: K,
    ): Omit<T, K> => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { [key]: _omitted, ...rest } = obj;
      return rest as Omit<T, K>;
    };

    it("should return true for valid VitalPoint objects", () => {
      expect(isVitalPoint(validVitalPoint)).toBe(true);
    });

    it("should return false for objects missing required properties", () => {
      expect(isVitalPoint(omit(validVitalPoint, "id"))).toBe(false);
      expect(isVitalPoint(omit(validVitalPoint, "category"))).toBe(false);
      expect(isVitalPoint(omit(validVitalPoint, "position"))).toBe(false);
      expect(isVitalPoint(omit(validVitalPoint, "effects"))).toBe(false);
    });

    it("should return false for objects with invalid property types", () => {
      const invalidId = { ...validVitalPoint, id: 123 };
      expect(isVitalPoint(invalidId)).toBe(false);

      const invalidCategory = { ...validVitalPoint, category: "invalid" };
      expect(isVitalPoint(invalidCategory)).toBe(false);

      const invalidPosition = { ...validVitalPoint, position: "not_an_object" };
      expect(isVitalPoint(invalidPosition)).toBe(false);

      const invalidEffects = { ...validVitalPoint, effects: "not_an_array" };
      expect(isVitalPoint(invalidEffects)).toBe(false);
    });

    it("should return false for non-object values", () => {
      expect(isVitalPoint(null)).toBe(false);
      expect(isVitalPoint(undefined)).toBe(false);
      expect(isVitalPoint("string")).toBe(false);
      expect(isVitalPoint(123)).toBe(false);
      expect(isVitalPoint([])).toBe(false);
      expect(isVitalPoint(true)).toBe(false);
    });

    it("should return false for empty objects", () => {
      expect(isVitalPoint({})).toBe(false);
    });
  });
});
