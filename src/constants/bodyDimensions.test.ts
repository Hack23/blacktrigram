/**
 * Tests for bodyDimensions constants and the clothing radius helper.
 *
 * @module constants/bodyDimensions.test
 * @category Tests
 * @korean 신체치수테스트
 */

import { describe, expect, it } from "vitest";
import {
  BICEP_RADIUS,
  CLOTHING_THICKNESS_FITTED,
  QUAD_RADIUS,
  calculateClothingRadius,
} from "./bodyDimensions";

describe("calculateClothingRadius", () => {
  it("adds fabric thickness onto the thickness-scaled body radius", () => {
    expect(calculateClothingRadius(0.1, 1, 0.015)).toBeCloseTo(0.115, 10);
    expect(calculateClothingRadius(BICEP_RADIUS, 1.2, CLOTHING_THICKNESS_FITTED)).toBeCloseTo(
      BICEP_RADIUS * 1.2 + CLOTHING_THICKNESS_FITTED,
      10,
    );
  });

  it("never returns a negative radius", () => {
    expect(calculateClothingRadius(QUAD_RADIUS, -2, 0.01)).toBe(0);
    expect(calculateClothingRadius(-0.5, 1, 0)).toBe(0);
  });

  it("degrades unusable inputs instead of propagating NaN into geometry", () => {
    expect(calculateClothingRadius(NaN, 1, 0.02)).toBeCloseTo(0.02, 10);
    expect(calculateClothingRadius(0.1, NaN, 0.02)).toBeCloseTo(0.12, 10);
    expect(calculateClothingRadius(0.1, 1, NaN)).toBeCloseTo(0.1, 10);
    expect(calculateClothingRadius(Infinity, Infinity, Infinity)).toBe(0);
  });
});
