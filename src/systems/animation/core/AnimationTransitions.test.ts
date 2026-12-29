/**
 * Unit tests for AnimationTransitions system
 *
 * Tests transition rules and validation logic.
 */

import { describe, expect, it } from "vitest";
import {
  getValidTransitions,
  isTransitionAllowed,
} from "./AnimationTransitions";
import { AnimationState } from "./types";

describe("AnimationTransitions", () => {
  describe("isTransitionAllowed", () => {
    it("should allow same state transitions", () => {
      const states: AnimationState[] = [
        AnimationState.IDLE,
        AnimationState.WALK,
        AnimationState.RUN,
        AnimationState.ATTACK,
        AnimationState.DEFEND,
        AnimationState.HIT,
        AnimationState.STANCE_CHANGE,
        AnimationState.KO,
      ];

      states.forEach((state) => {
        expect(isTransitionAllowed(state, state)).toBe(true);
      });
    });

    it("should allow valid transitions from idle", () => {
      expect(
        isTransitionAllowed(AnimationState.IDLE, AnimationState.WALK),
      ).toBe(true);
      expect(isTransitionAllowed(AnimationState.IDLE, AnimationState.RUN)).toBe(
        true,
      );
      expect(
        isTransitionAllowed(AnimationState.IDLE, AnimationState.ATTACK),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.IDLE, AnimationState.DEFEND),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.IDLE, AnimationState.STANCE_CHANGE),
      ).toBe(true);
      expect(
        isTransitionAllowed(
          AnimationState.IDLE,
          AnimationState.STANCE_SIDE_SWITCH,
        ),
      ).toBe(true);
      expect(isTransitionAllowed(AnimationState.IDLE, AnimationState.HIT)).toBe(
        true,
      );
      expect(isTransitionAllowed(AnimationState.IDLE, AnimationState.KO)).toBe(
        true,
      );
    });

    it("should allow valid transitions from walk", () => {
      expect(
        isTransitionAllowed(AnimationState.WALK, AnimationState.IDLE),
      ).toBe(true);
      expect(isTransitionAllowed(AnimationState.WALK, AnimationState.RUN)).toBe(
        true,
      );
      expect(
        isTransitionAllowed(AnimationState.WALK, AnimationState.ATTACK),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.WALK, AnimationState.DEFEND),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.WALK, AnimationState.STANCE_CHANGE),
      ).toBe(true);
      expect(
        isTransitionAllowed(
          AnimationState.WALK,
          AnimationState.STANCE_SIDE_SWITCH,
        ),
      ).toBe(true);
      expect(isTransitionAllowed(AnimationState.WALK, AnimationState.HIT)).toBe(
        true,
      );
      expect(isTransitionAllowed(AnimationState.WALK, AnimationState.KO)).toBe(
        true,
      );
    });

    it("should allow valid transitions from attack", () => {
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.IDLE),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.HIT),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.KO),
      ).toBe(true);
    });

    it("should not allow invalid transitions from attack", () => {
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.WALK),
      ).toBe(false);
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.RUN),
      ).toBe(false);
      expect(
        isTransitionAllowed(AnimationState.ATTACK, AnimationState.DEFEND),
      ).toBe(false);
      expect(
        isTransitionAllowed(
          AnimationState.ATTACK,
          AnimationState.STANCE_CHANGE,
        ),
      ).toBe(false);
    });

    it("should allow valid transitions from hit", () => {
      expect(isTransitionAllowed(AnimationState.HIT, AnimationState.IDLE)).toBe(
        true,
      );
      expect(isTransitionAllowed(AnimationState.HIT, AnimationState.HIT)).toBe(
        true,
      );
      expect(isTransitionAllowed(AnimationState.HIT, AnimationState.KO)).toBe(
        true,
      );
    });

    it("should not allow transitions from ko (terminal state)", () => {
      expect(isTransitionAllowed(AnimationState.KO, AnimationState.IDLE)).toBe(
        false,
      );
      expect(isTransitionAllowed(AnimationState.KO, AnimationState.WALK)).toBe(
        false,
      );
      expect(
        isTransitionAllowed(AnimationState.KO, AnimationState.ATTACK),
      ).toBe(false);
      expect(isTransitionAllowed(AnimationState.KO, AnimationState.HIT)).toBe(
        false,
      );
    });

    it("should allow defend to transition back to idle or to hit", () => {
      expect(
        isTransitionAllowed(AnimationState.DEFEND, AnimationState.IDLE),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.DEFEND, AnimationState.WALK),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.DEFEND, AnimationState.HIT),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.DEFEND, AnimationState.KO),
      ).toBe(true);
    });

    it("should allow stance_change to transition back to idle or to hit", () => {
      expect(
        isTransitionAllowed(AnimationState.STANCE_CHANGE, AnimationState.IDLE),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.STANCE_CHANGE, AnimationState.HIT),
      ).toBe(true);
      expect(
        isTransitionAllowed(AnimationState.STANCE_CHANGE, AnimationState.KO),
      ).toBe(true);
    });

    it("should allow stance side switch from locomotion and back to idle", () => {
      expect(
        isTransitionAllowed(
          AnimationState.IDLE,
          AnimationState.STANCE_SIDE_SWITCH,
        ),
      ).toBe(true);
      expect(
        isTransitionAllowed(
          AnimationState.WALK,
          AnimationState.STANCE_SIDE_SWITCH,
        ),
      ).toBe(true);
      expect(
        isTransitionAllowed(
          AnimationState.RUN,
          AnimationState.STANCE_SIDE_SWITCH,
        ),
      ).toBe(true);
      expect(
        isTransitionAllowed(
          AnimationState.STANCE_SIDE_SWITCH,
          AnimationState.IDLE,
        ),
      ).toBe(true);
    });
  });

  describe("getValidTransitions", () => {
    it("should return all valid transitions from idle", () => {
      const valid = getValidTransitions(AnimationState.IDLE);
      expect(valid).toContain(AnimationState.WALK);
      expect(valid).toContain(AnimationState.RUN);
      expect(valid).toContain(AnimationState.ATTACK);
      expect(valid).toContain(AnimationState.DEFEND);
      expect(valid).toContain(AnimationState.STANCE_CHANGE);
      expect(valid).toContain(AnimationState.STANCE_SIDE_SWITCH);
      expect(valid).toContain(AnimationState.HIT);
      expect(valid).toContain(AnimationState.KO);
      expect(valid.length).toBeGreaterThan(0);
    });

    it("should return limited transitions from attack", () => {
      const valid = getValidTransitions(AnimationState.ATTACK);
      expect(valid).toContain(AnimationState.IDLE);
      expect(valid).toContain(AnimationState.HIT);
      expect(valid).toContain(AnimationState.KO);
      expect(valid).not.toContain(AnimationState.WALK);
      expect(valid).not.toContain(AnimationState.RUN);
    });

    it("should return empty array for ko (terminal state)", () => {
      const valid = getValidTransitions(AnimationState.KO);
      expect(valid).toEqual([]);
    });

    it("should return valid transitions from walk", () => {
      const valid = getValidTransitions(AnimationState.WALK);
      expect(valid.length).toBeGreaterThan(0);
      expect(valid).toContain(AnimationState.IDLE);
      expect(valid).toContain(AnimationState.RUN);
    });
  });

});
