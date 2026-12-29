/**
 * Tests for Stance Idle Animations Module
 *
 * Validates idle stance animations for different trigrams
 *
 * @module systems/animation/__tests__/StanceIdleAnimations
 * @korean 자세대기애니메이션테스트
 */

import { describe, expect, it } from "vitest";
import {
  GAM_IDLE_ANIMATION,
  GAN_IDLE_ANIMATION,
  GEON_IDLE_ANIMATION,
  GON_IDLE_ANIMATION,
  JIN_IDLE_ANIMATION,
  LI_IDLE_ANIMATION,
  SON_IDLE_ANIMATION,
  TAE_IDLE_ANIMATION,
  TRIGRAM_IDLE_ANIMATIONS,
} from "./StanceIdleAnimations";

describe("StanceIdleAnimations", () => {
  describe("Individual Trigram Idle Animations", () => {
    const allAnimations = [
      GEON_IDLE_ANIMATION,
      TAE_IDLE_ANIMATION,
      LI_IDLE_ANIMATION,
      JIN_IDLE_ANIMATION,
      SON_IDLE_ANIMATION,
      GAM_IDLE_ANIMATION,
      GAN_IDLE_ANIMATION,
      GON_IDLE_ANIMATION,
    ];

    it("should all be defined", () => {
      allAnimations.forEach((animation) => {
        expect(animation).toBeDefined();
      });
    });

    it("should all have Korean names", () => {
      allAnimations.forEach((animation) => {
        expect(animation.koreanName).toBeDefined();
        expect(typeof animation.koreanName).toBe("string");
      });
    });

    it("should all be looping", () => {
      allAnimations.forEach((animation) => {
        expect(animation.loop).toBe(true);
      });
    });

    it("should have valid durations", () => {
      allAnimations.forEach((animation) => {
        expect(animation.duration).toBeGreaterThan(0);
        expect(typeof animation.duration).toBe("number");
      });
    });
  });

  describe("TRIGRAM_IDLE_ANIMATIONS Map", () => {
    it("should be defined and be a Map", () => {
      expect(TRIGRAM_IDLE_ANIMATIONS).toBeDefined();
      expect(TRIGRAM_IDLE_ANIMATIONS).toBeInstanceOf(Map);
    });

    it("should contain all 8 trigram idle animations", () => {
      expect(TRIGRAM_IDLE_ANIMATIONS.size).toBe(8);
    });
  });

});
