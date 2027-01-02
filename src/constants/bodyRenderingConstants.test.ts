/**
 * Tests for bodyRenderingConstants pure calculations.
 *
 * These cover the formulas BoneRenderer (bone thickness) and the
 * BodySurface/BoneClothing layers actually execute. Earlier component
 * tests re-derived the bone formula locally (without amplification or
 * clamping) instead of importing it, so a regression in the real
 * implementation could not fail them.
 *
 * @module constants/bodyRenderingConstants.test
 * @category Tests
 * @korean 신체렌더링상수테스트
 */

import { describe, expect, it } from "vitest";
import {
  MIN_MUSCLE_SCALE,
  MUSCLE_AMPLIFICATION_BASE,
  MUSCLE_AMPLIFICATION_EXPONENT,
  MUSCLE_GEOMETRY_NORMALIZATION,
  REFERENCE_MUSCLE_MASS,
  REFERENCE_PHYSICAL_ATTRIBUTES,
  calculateBodyThickness,
  calculateBoneThickness,
} from "./bodyRenderingConstants";

describe("calculateBoneThickness", () => {
  it("returns 1.0 at the reference masses", () => {
    expect(calculateBoneThickness(35, 12)).toBeCloseTo(1.0, 10);
  });

  it("applies 1.5x amplification to the deviation", () => {
    // Musa-like (38kg/12kg): raw = sqrt(38/35)*0.7 + 0.3 ≈ 1.0296,
    // amplified = 1 + 0.0296*1.5 ≈ 1.0444.
    expect(calculateBoneThickness(38, 12)).toBeCloseTo(1.0444, 3);
    // Amsalja-like (32kg/9kg): raw ≈ 0.9291, amplified ≈ 0.8937.
    expect(calculateBoneThickness(32, 9)).toBeCloseTo(0.8937, 3);
  });

  it("clamps extreme inputs to [0.75, 1.3]", () => {
    expect(calculateBoneThickness(200, 200)).toBe(1.3);
    expect(calculateBoneThickness(1, 0.5)).toBe(0.75);
  });

  it("is monotonically increasing in muscle mass", () => {
    const values = [28, 35, 42, 48].map((m) => calculateBoneThickness(m, 12));
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  it("falls back to reference contributions for unusable input instead of propagating NaN", () => {
    // sqrt(negative ratio) used to yield NaN that survived Math.max/Math.min.
    expect(calculateBoneThickness(NaN, 12)).toBeCloseTo(1.0, 10);
    expect(calculateBoneThickness(35, NaN)).toBeCloseTo(1.0, 10);
    expect(calculateBoneThickness(-10, -5)).toBeCloseTo(1.0, 10);
    expect(calculateBoneThickness(Infinity, Infinity)).toBeCloseTo(1.0, 10);
    expect(calculateBoneThickness(0, 0)).toBeCloseTo(1.0, 10);
  });

  it("always returns a finite value within the clamp range", () => {
    for (const [m, f] of [
      [NaN, NaN],
      [-1, 1000],
      [1000, -1],
      [35, 12],
    ] as const) {
      const result = calculateBoneThickness(m, f);
      expect(Number.isFinite(result)).toBe(true);
      expect(result).toBeGreaterThanOrEqual(0.75);
      expect(result).toBeLessThanOrEqual(1.3);
    }
  });
});

describe("calculateBodyThickness", () => {
  it("returns 0.85 at the reference masses", () => {
    // 0.85 + 0 + 0 — the historical BodySurface/BoneClothing baseline.
    expect(calculateBodyThickness(35, 12)).toBeCloseTo(0.85, 10);
  });

  it("scales linearly at 0.15 per muscle ratio and 0.2 per fat ratio", () => {
    // Double reference muscle: 0.85 + 1.0*0.15 = 1.0
    expect(calculateBodyThickness(70, 12)).toBeCloseTo(1.0, 10);
    // Double reference fat: 0.85 + 1.0*0.2 = 1.05
    expect(calculateBodyThickness(35, 24)).toBeCloseTo(1.05, 10);
  });

  it("clamps to [0.75, 1.2]", () => {
    expect(calculateBodyThickness(500, 500)).toBe(1.2);
    expect(calculateBodyThickness(1, 1)).toBe(0.75);
  });

  it("falls back to reference contributions for unusable input", () => {
    expect(calculateBodyThickness(NaN, NaN)).toBeCloseTo(0.85, 10);
    expect(calculateBodyThickness(-5, -5)).toBeCloseTo(0.85, 10);
  });
});

describe("exported rendering constants", () => {
  it("keeps the reference attribute defaults consistent with the formula references", () => {
    expect(REFERENCE_PHYSICAL_ATTRIBUTES.muscleMass).toBe(REFERENCE_MUSCLE_MASS);
    expect(REFERENCE_PHYSICAL_ATTRIBUTES.fatMass).toBe(12);
    // All consumers (BodySurface, BoneClothing, BoneRenderer) share these
    // denominators; BoneClothing previously drifted to armLength 62.
    expect(REFERENCE_PHYSICAL_ATTRIBUTES).toEqual({
      muscleMass: 35,
      fatMass: 12,
      shoulderWidth: 45,
      torsoLength: 59,
      armLength: 77,
      legLength: 96,
    });
  });

  it("keeps muscle normalization and amplification at their tuned values", () => {
    expect(MUSCLE_GEOMETRY_NORMALIZATION).toBe(1.0);
    expect(MUSCLE_AMPLIFICATION_BASE).toBe(0.8);
    expect(MUSCLE_AMPLIFICATION_EXPONENT).toBe(1.0);
    expect(MIN_MUSCLE_SCALE).toBe(0.82);
  });
});
