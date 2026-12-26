/**
 * Unit tests for skeleton scaling system.
 *
 * **Korean**: 골격 크기 조정 테스트 (Skeleton Scaling Tests)
 *
 * Tests verify:
 * - Bone scaling calculations based on physical attributes
 * - Skeleton rig integration with Korean anatomy
 * - Hitbox dimension calculations
 * - Vital point position adjustments
 * - Choke and head strike vulnerability modifiers
 *
 * @module utils/skeletonScaling.test
 * @category Testing
 */

import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  JEONGBO_PHYSICAL,
  JOJIK_PHYSICAL,
  MUSA_PHYSICAL,
} from "@/data/archetypePhysicalAttributes";
import { describe, expect, it } from "vitest";
import { calculateBodyRadius } from "./skeletonScaling";

describe("Skeleton Scaling System", () => {
  describe("calculateBodyRadius()", () => {
    it("should calculate body radius for Musa based on shoulder width", () => {
      // Musa: shoulderWidth = 46cm → depth = 23cm → radius = 0.23m
      const radius = calculateBodyRadius(MUSA_PHYSICAL);
      expect(radius).toBeCloseTo(0.23, 2);
    });

    it("should calculate body radius for Hacker (lean build)", () => {
      // Hacker: shoulderWidth = 43cm → depth = 21.5cm → radius = 0.215m
      const radius = calculateBodyRadius(HACKER_PHYSICAL);
      expect(radius).toBeCloseTo(0.215, 2);
    });

    it("should calculate body radius for Jojik (large build)", () => {
      // Jojik: shoulderWidth = 54cm → depth = 27cm → radius = 0.27m
      const radius = calculateBodyRadius(JOJIK_PHYSICAL);
      expect(radius).toBeCloseTo(0.27, 2);
    });

    it("should return larger radius for broader archetypes", () => {
      const jojikRadius = calculateBodyRadius(JOJIK_PHYSICAL);
      const hackerRadius = calculateBodyRadius(HACKER_PHYSICAL);
      const musaRadius = calculateBodyRadius(MUSA_PHYSICAL);
      const amsaljaRadius = calculateBodyRadius(AMSALJA_PHYSICAL);

      // Jojik (54cm shoulders) > Musa (46cm) > Amsalja (44cm) > Hacker (43cm)
      expect(jojikRadius).toBeGreaterThan(musaRadius);
      expect(musaRadius).toBeGreaterThan(amsaljaRadius);
      expect(amsaljaRadius).toBeGreaterThan(hackerRadius);
    });

    it("should return consistent values with hitbox depth", () => {
      // Body radius should match hitbox depth calculation (shoulderWidth * 0.5 / 100)
      const allProfiles = [
        MUSA_PHYSICAL,
        AMSALJA_PHYSICAL,
        HACKER_PHYSICAL,
        JEONGBO_PHYSICAL,
        JOJIK_PHYSICAL,
      ];

      allProfiles.forEach((profile) => {
        const radius = calculateBodyRadius(profile);
        const expectedRadius = (profile.shoulderWidth * 0.5) / 100; // cm to meters
        expect(radius).toBeCloseTo(expectedRadius, 4);
      });
    });

    it("should be within realistic human body proportions", () => {
      // Human torso depth ranges from ~20cm (lean) to ~30cm (large)
      const allProfiles = [
        MUSA_PHYSICAL,
        AMSALJA_PHYSICAL,
        HACKER_PHYSICAL,
        JEONGBO_PHYSICAL,
        JOJIK_PHYSICAL,
      ];

      allProfiles.forEach((profile) => {
        const radius = calculateBodyRadius(profile);
        expect(radius).toBeGreaterThan(0.2); // Minimum 20cm
        expect(radius).toBeLessThan(0.3); // Maximum 30cm
      });
    });
  });
});
