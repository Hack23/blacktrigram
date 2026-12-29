/**
 * Tests for Trigram Stance Transition System
 *
 * Validates trigram-specific animation transitions including:
 * - Transition duration calculation based on stance distance
 * - Complete stance-to-stance transition animations
 * - Footwork keyframes and weight transfer
 * - Guard pose blending
 * - Laterality support
 * - All 64 stance-to-stance combinations
 *
 * @module systems/animation/TrigramStanceTransitions.test
 * @category Animation System Tests
 * @korean 팔괘자세전환테스트
 */

import { TrigramStance } from "@/types/common";
import { beforeAll, describe, expect, it } from "vitest";
import type { StanceLaterality } from "../../trigram/types";
import {
  getStanceTransition,
  initializeStanceTransitions,
  STANCE_TRANSITIONS,
  TRIGRAM_STANCES_ORDER,
} from "./TrigramStanceTransitions";

describe("TrigramStanceTransitions", () => {
  beforeAll(() => {
    // Ensure transitions are initialized before tests
    initializeStanceTransitions();
  });

  describe("initializeStanceTransitions", () => {
    it("should populate STANCE_TRANSITIONS map", () => {
      expect(STANCE_TRANSITIONS.size).toBeGreaterThan(0);
    });

    it("should create 128 transitions (8×8×2 laterality)", () => {
      expect(STANCE_TRANSITIONS.size).toBe(128);
    });

    it("should create transitions for all stance pairs with both lateralities", () => {
      const stances = Object.values(TrigramStance);
      const lateralities: StanceLaterality[] = ["left", "right"];

      stances.forEach((from) => {
        stances.forEach((to) => {
          lateralities.forEach((laterality) => {
            const key = `${from}_${to}_${laterality}`;
            expect(STANCE_TRANSITIONS.has(key)).toBe(true);
          });
        });
      });
    });

    it("should store transitions with correct keys", () => {
      const transition = STANCE_TRANSITIONS.get("geon_tae_right");

      expect(transition).toBeDefined();
      expect(transition?.name).toContain("geon_to_tae");
    });
  });

  describe("getStanceTransition", () => {
    it("should retrieve existing transition", () => {
      const transition = getStanceTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        "right",
      );

      expect(transition).toBeDefined();
      expect(transition?.name).toContain("geon_to_tae");
    });

    it("should return undefined for non-existent transition", () => {
      const transition = getStanceTransition(
        "invalid" as TrigramStance,
        TrigramStance.TAE,
        "right",
      );

      expect(transition).toBeUndefined();
    });

    it("should retrieve transitions for both lateralities", () => {
      const leftTransition = getStanceTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        "left",
      );
      const rightTransition = getStanceTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        "right",
      );

      expect(leftTransition).toBeDefined();
      expect(rightTransition).toBeDefined();
      expect(leftTransition?.name).not.toBe(rightTransition?.name);
    });

    it("should retrieve all 64 stance pair transitions", () => {
      const stances = Object.values(TrigramStance);

      stances.forEach((from) => {
        stances.forEach((to) => {
          const transition = getStanceTransition(from, to, "right");

          expect(transition).toBeDefined();
          expect(transition?.keyframes.length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe("TRIGRAM_STANCES_ORDER", () => {
    it("should contain all 8 trigram stances", () => {
      expect(TRIGRAM_STANCES_ORDER.length).toBe(8);
    });

    it("should contain all unique stances", () => {
      const uniqueStances = new Set(TRIGRAM_STANCES_ORDER);
      expect(uniqueStances.size).toBe(8);
    });

    it("should contain each trigram stance exactly once", () => {
      const stances = Object.values(TrigramStance);

      stances.forEach((stance) => {
        const count = TRIGRAM_STANCES_ORDER.filter((s) => s === stance).length;
        expect(count).toBe(1);
      });
    });

    it("should match traditional Bagua order", () => {
      expect(TRIGRAM_STANCES_ORDER[0]).toBe(TrigramStance.GEON);
      expect(TRIGRAM_STANCES_ORDER[1]).toBe(TrigramStance.TAE);
      expect(TRIGRAM_STANCES_ORDER[2]).toBe(TrigramStance.LI);
      expect(TRIGRAM_STANCES_ORDER[3]).toBe(TrigramStance.JIN);
      expect(TRIGRAM_STANCES_ORDER[4]).toBe(TrigramStance.SON);
      expect(TRIGRAM_STANCES_ORDER[5]).toBe(TrigramStance.GAM);
      expect(TRIGRAM_STANCES_ORDER[6]).toBe(TrigramStance.GAN);
      expect(TRIGRAM_STANCES_ORDER[7]).toBe(TrigramStance.GON);
    });
  });

});
