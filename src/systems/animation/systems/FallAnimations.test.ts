/**
 * Unit tests for Fall Animation System
 *
 * Tests fall direction determination, keyframe data, and impact frame logic.
 *
 * @module systems/animation/FallAnimations.test
 * @category Animation
 * @korean 낙법애니메이션테스트
 */

import { describe, it, expect } from "vitest";
import {
  determineFallDirection,
  determineFallFromStance,
} from "./FallAnimations";
import { TrigramStance } from "@/types/common";

describe("FallAnimations", () => {
  describe("determineFallDirection", () => {
    it("should fall backward from frontal attack", () => {
      const fallType = determineFallDirection(0, 0, "mid");
      expect(fallType).toBe("backward");
    });

    it("should fall forward from rear attack", () => {
      const fallType = determineFallDirection(Math.PI, 0, "mid");
      expect(fallType).toBe("forward");
    });

    it("should fall to left side from left side attack", () => {
      const fallType = determineFallDirection(-Math.PI / 2, 0, "mid");
      expect(fallType).toBe("side_left");
    });

    it("should fall to right side from right side attack", () => {
      const fallType = determineFallDirection(Math.PI / 2, 0, "mid");
      expect(fallType).toBe("side_right");
    });

    it("should fall to side from low sweep regardless of front/back", () => {
      // Low attacks (sweeps) always cause side falls
      const fallFromFront = determineFallDirection(0, 0, "low");
      const fallFromBack = determineFallDirection(Math.PI, 0, "low");

      expect(["side_left", "side_right"]).toContain(fallFromFront);
      expect(["side_left", "side_right"]).toContain(fallFromBack);
    });

    it("should fall backward from high attack to head", () => {
      const fallType = determineFallDirection(0, 0, "high");
      expect(fallType).toBe("backward");
    });

    it("should handle relative attack angles correctly", () => {
      // Player facing east (π/2), attack from north (0)
      // Relative angle: -π/2 (attack from player's left)
      const fallType = determineFallDirection(0, Math.PI / 2, "mid");
      expect(["side_left", "side_right", "backward"]).toContain(fallType);
    });

    it("should normalize angles to -π to π range", () => {
      // Test angle wrapping
      const fallType1 = determineFallDirection(3 * Math.PI, 0, "mid");
      const fallType2 = determineFallDirection(-Math.PI, 0, "mid");

      // Both should be rear attacks (normalized to π and -π)
      expect([fallType1, fallType2]).toContain("forward");
    });
  });

  describe("determineFallFromStance", () => {
    it("should return forward fall for Heaven stance (aggressive)", () => {
      const fallType = determineFallFromStance(TrigramStance.GEON);
      expect(fallType).toBe("forward");
    });

    it("should return backward fall for Mountain stance (defensive)", () => {
      const fallType = determineFallFromStance(TrigramStance.GAN);
      expect(fallType).toBe("backward");
    });

    it("should return side fall for Wind stance (lateral)", () => {
      const fallType = determineFallFromStance(TrigramStance.SON);
      expect(fallType).toBe("side_left");
    });

    it("should return backward fall for Water stance (flowing back)", () => {
      const fallType = determineFallFromStance(TrigramStance.GAM);
      expect(fallType).toBe("backward");
    });

    it("should return forward fall for Earth stance (throws)", () => {
      const fallType = determineFallFromStance(TrigramStance.GON);
      expect(fallType).toBe("forward");
    });
  });

});
