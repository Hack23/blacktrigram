import { describe, it, expect } from "vitest";
import {
  getAnimationHitTiming,
  isWithinHitWindow,
  getCurrentReachMultiplier,
} from "./AnimationHitTiming";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";

describe("AnimationHitTiming", () => {

  describe("getAnimationHitTiming", () => {
    it("should return timing for jab", () => {
      // Act
      const timing = getAnimationHitTiming(AnimationType.JAB);

      // Assert
      expect(timing).toBeDefined();
      expect(timing!.animationType).toBe(AnimationType.JAB);
    });

    it("should return timing for cross", () => {
      // Act
      const timing = getAnimationHitTiming(AnimationType.CROSS);

      // Assert
      expect(timing).toBeDefined();
      expect(timing!.animationType).toBe(AnimationType.CROSS);
    });

    it("should return undefined for walk", () => {
      // Act
      const timing = getAnimationHitTiming(AnimationType.WALK);

      // Assert
      expect(timing).toBeUndefined();
    });

    it("should return undefined for idle", () => {
      // Act
      const timing = getAnimationHitTiming(AnimationType.IDLE);

      // Assert
      expect(timing).toBeUndefined();
    });

    it("should return timing for all punch types", () => {
      // Arrange
      const punchTypes = [
        AnimationType.JAB,
        AnimationType.CROSS,
        AnimationType.HOOK,
        AnimationType.UPPERCUT,
        AnimationType.OVERHAND,
        AnimationType.BACKFIST,
      ];

      // Act & Assert
      punchTypes.forEach((type) => {
        const timing = getAnimationHitTiming(type);
        expect(timing).toBeDefined();
      });
    });

    it("should return timing for all kick types", () => {
      // Arrange
      const kickTypes = [
        AnimationType.FRONT_KICK,
        AnimationType.ROUNDHOUSE_KICK,
        AnimationType.SIDE_KICK,
        AnimationType.BACK_KICK,
        AnimationType.AXE_KICK,
      ];

      // Act & Assert
      kickTypes.forEach((type) => {
        const timing = getAnimationHitTiming(type);
        expect(timing).toBeDefined();
      });
    });
  });

  describe("isWithinHitWindow", () => {
    it("should return true during jab hit window", () => {
      // Act
      const result = isWithinHitWindow(AnimationType.JAB, 0.15);

      // Assert - 0.15s is within jab's 0.10-0.25s window
      expect(result).toBe(true);
    });

    it("should return false before jab hit window", () => {
      // Act
      const result = isWithinHitWindow(AnimationType.JAB, 0.05);

      // Assert - 0.05s is before jab's 0.10s start
      expect(result).toBe(false);
    });

    it("should return false after jab hit window", () => {
      // Act
      const result = isWithinHitWindow(AnimationType.JAB, 0.30);

      // Assert - 0.30s is after jab's 0.25s end
      expect(result).toBe(false);
    });

    it("should return false for movement animations", () => {
      // Act
      const result = isWithinHitWindow(AnimationType.WALK, 0.5);

      // Assert
      expect(result).toBe(false);
    });

    it("should handle block with very short window", () => {
      // Act
      const inWindow = isWithinHitWindow(AnimationType.BLOCK, 0.05);
      const tooLate = isWithinHitWindow(AnimationType.BLOCK, 0.10);

      // Assert
      expect(inWindow).toBe(true);
      expect(tooLate).toBe(false);
    });
  });

  describe("getCurrentReachMultiplier", () => {
    it("should return 0 before hit window", () => {
      // Act
      const reach = getCurrentReachMultiplier(AnimationType.JAB, 0.05);

      // Assert
      expect(reach).toBe(0);
    });

    it("should return 0 after hit window", () => {
      // Act
      const reach = getCurrentReachMultiplier(AnimationType.JAB, 0.30);

      // Assert
      expect(reach).toBe(0);
    });

    it("should return 0 for movement animations", () => {
      // Act
      const reach = getCurrentReachMultiplier(AnimationType.WALK, 0.5);

      // Assert
      expect(reach).toBe(0);
    });

    it("should return max reach at the jab peak time", () => {
      // JAB window: start 0.10, peak 0.15, end 0.25, max 0.95.
      // At the peak normalized time is 0.5 and the peak factor is 1.
      expect(getCurrentReachMultiplier(AnimationType.JAB, 0.15)).toBeCloseTo(0.95, 10);
    });

    it("should taper symmetrically before and after the peak", () => {
      // t=0.125 -> normalized 0.25; t=0.20 -> normalized 0.75.
      // peakFactor = 1 - (2n-1)^2 = 0.75 on both sides -> 0.95 * 0.75.
      expect(getCurrentReachMultiplier(AnimationType.JAB, 0.125)).toBeCloseTo(0.7125, 10);
      expect(getCurrentReachMultiplier(AnimationType.JAB, 0.2)).toBeCloseTo(0.7125, 10);
    });

    it("should return max reach at the cross peak", () => {
      // CROSS window: peak 0.25, maxReachMultiplier 1.0.
      expect(getCurrentReachMultiplier(AnimationType.CROSS, 0.25)).toBeCloseTo(1.0, 10);
    });

  });

  describe("Edge Cases", () => {

    it("should handle negative time values", () => {
      // Act & Assert
      expect(isWithinHitWindow(AnimationType.JAB, -1)).toBe(false);
      expect(getCurrentReachMultiplier(AnimationType.JAB, -1)).toBe(0);
    });

    it("should handle very large time values", () => {
      // Act & Assert
      expect(isWithinHitWindow(AnimationType.JAB, 100)).toBe(false);
      expect(getCurrentReachMultiplier(AnimationType.JAB, 100)).toBe(0);
    });
  });

});
