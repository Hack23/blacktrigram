/**
 * Tests for Animation System Types
 * 
 * Tests enums, constants, and type guard functions in the animation type system.
 * Validates AnimationState, AnimationPriority, and utility functions.
 * 
 * @module systems/animation/types.test
 * @korean 애니메이션타입테스트
 */

import { describe, expect, it } from "vitest";
import {
  AnimationPriority,
  AnimationState,
  isFallState,
  STEP_PRIORITY,
} from "./types";

describe("Animation System Types", () => {
  // ═══════════════════════════════════════════════════════════════════════════
  // ANIMATION STATE ENUM
  // ═══════════════════════════════════════════════════════════════════════════

  describe("AnimationState Enum", () => {
    it("should have basic movement states", () => {
      expect(AnimationState.IDLE).toBe("idle");
      expect(AnimationState.WALK).toBe("walk");
      expect(AnimationState.RUN).toBe("run");
    });

    it("should have combat action states", () => {
      expect(AnimationState.ATTACK).toBe("attack");
      expect(AnimationState.DEFEND).toBe("defend");
      expect(AnimationState.HIT).toBe("hit");
      expect(AnimationState.KO).toBe("ko");
    });

    it("should have defensive animation states", () => {
      expect(AnimationState.DEFEND_BLOCK_SUCCESS).toBe("defend_block_success");
      expect(AnimationState.DEFEND_PARRY).toBe("defend_parry");
      expect(AnimationState.DEFEND_GUARD_BREAK).toBe("defend_guard_break");
      expect(AnimationState.DEFEND_RECOVERY).toBe("defend_recovery");
    });

    it("should have stance transition states", () => {
      expect(AnimationState.STANCE_CHANGE).toBe("stance_change");
      expect(AnimationState.STANCE_SIDE_SWITCH).toBe("stance_side_switch");
    });

    it("should have all eight trigram stance guard states", () => {
      expect(AnimationState.STANCE_GUARD_GEON).toBe("stance_guard_geon");
      expect(AnimationState.STANCE_GUARD_TAE).toBe("stance_guard_tae");
      expect(AnimationState.STANCE_GUARD_LI).toBe("stance_guard_li");
      expect(AnimationState.STANCE_GUARD_JIN).toBe("stance_guard_jin");
      expect(AnimationState.STANCE_GUARD_SON).toBe("stance_guard_son");
      expect(AnimationState.STANCE_GUARD_GAM).toBe("stance_guard_gam");
      expect(AnimationState.STANCE_GUARD_GAN).toBe("stance_guard_gan");
      expect(AnimationState.STANCE_GUARD_GON).toBe("stance_guard_gon");
    });

    it("should have tactical step movement states", () => {
      expect(AnimationState.STEP_FORWARD).toBe("step_forward");
      expect(AnimationState.STEP_BACK).toBe("step_back");
      expect(AnimationState.STEP_LEFT).toBe("step_left");
      expect(AnimationState.STEP_RIGHT).toBe("step_right");
      expect(AnimationState.STEP_FORWARD_LEFT).toBe("step_forward_left");
      expect(AnimationState.STEP_FORWARD_RIGHT).toBe("step_forward_right");
      expect(AnimationState.STEP_BACK_LEFT).toBe("step_back_left");
      expect(AnimationState.STEP_BACK_RIGHT).toBe("step_back_right");
    });

    it("should have footwork pattern states", () => {
      expect(AnimationState.FOOTWORK_CIRCULAR_LEFT).toBe("footwork_circular_left");
      expect(AnimationState.FOOTWORK_CIRCULAR_RIGHT).toBe("footwork_circular_right");
      expect(AnimationState.FOOTWORK_PIVOT_LEFT).toBe("footwork_pivot_left");
      expect(AnimationState.FOOTWORK_PIVOT_RIGHT).toBe("footwork_pivot_right");
      expect(AnimationState.FOOTWORK_SLIDE_FORWARD).toBe("footwork_slide_forward");
      expect(AnimationState.FOOTWORK_SLIDE_BACK).toBe("footwork_slide_back");
      expect(AnimationState.FOOTWORK_SLIDE_LEFT).toBe("footwork_slide_left");
      expect(AnimationState.FOOTWORK_SLIDE_RIGHT).toBe("footwork_slide_right");
      expect(AnimationState.FOOTWORK_SHUFFLE).toBe("footwork_shuffle");
    });

    it("should have fall animation states", () => {
      expect(AnimationState.FALL_FORWARD).toBe("fall_forward");
      expect(AnimationState.FALL_BACKWARD).toBe("fall_backward");
      expect(AnimationState.FALL_SIDE_LEFT).toBe("fall_side_left");
      expect(AnimationState.FALL_SIDE_RIGHT).toBe("fall_side_right");
    });

    it("should have ground position states", () => {
      expect(AnimationState.GROUND_PRONE).toBe("ground_prone");
      expect(AnimationState.GROUND_SUPINE).toBe("ground_supine");
      expect(AnimationState.GROUND_SIDE_LEFT).toBe("ground_side_left");
      expect(AnimationState.GROUND_SIDE_RIGHT).toBe("ground_side_right");
    });

    it("should have turn animation states", () => {
      expect(AnimationState.TURN_LEFT).toBe("turn_left");
      expect(AnimationState.TURN_RIGHT).toBe("turn_right");
    });

    it("should have recovery animation states", () => {
      expect(AnimationState.RECOVERY_PRONE_STANDUP).toBe("recovery_prone_standup");
      expect(AnimationState.RECOVERY_SUPINE_STANDUP).toBe("recovery_supine_standup");
      expect(AnimationState.RECOVERY_ROLL).toBe("recovery_roll");
      expect(AnimationState.RECOVERY_DEFENSIVE).toBe("recovery_defensive");
    });

    it("should have grappling animation states", () => {
      expect(AnimationState.GRAPPLE_ENTRY).toBe("grapple_entry");
      expect(AnimationState.GRAPPLE_CONTROL).toBe("grapple_control");
      expect(AnimationState.GRAPPLE_STRUGGLE).toBe("grapple_struggle");
      expect(AnimationState.GRAPPLE_ESCAPE).toBe("grapple_escape");
    });

    it("should use lowercase string values", () => {
      const allStates = Object.values(AnimationState);
      allStates.forEach(state => {
        expect(state).toBe(state.toLowerCase());
      });
    });

    it("should use snake_case naming", () => {
      const allStates = Object.values(AnimationState);
      allStates.forEach(state => {
        // Should only contain lowercase letters, numbers, and underscores
        expect(state).toMatch(/^[a-z0-9_]+$/);
      });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // ANIMATION PRIORITY ENUM
  // ═══════════════════════════════════════════════════════════════════════════

  describe("AnimationPriority Enum", () => {
    it("should have all priority levels", () => {
      expect(AnimationPriority.IDLE).toBeDefined();
      expect(AnimationPriority.WALK).toBeDefined();
      expect(AnimationPriority.RUN).toBeDefined();
      expect(AnimationPriority.STANCE_CHANGE).toBeDefined();
      expect(AnimationPriority.DEFEND).toBeDefined();
      expect(AnimationPriority.ATTACK).toBeDefined();
      expect(AnimationPriority.HIT).toBeDefined();
      expect(AnimationPriority.KO).toBeDefined();
      expect(AnimationPriority.FALL).toBeDefined();
      expect(AnimationPriority.RECOVERY).toBeDefined();
    });

    it("should have correct priority order", () => {
      expect(AnimationPriority.IDLE).toBe(0);
      expect(AnimationPriority.WALK).toBe(1);
      expect(AnimationPriority.RUN).toBe(2);
      expect(AnimationPriority.STANCE_CHANGE).toBe(3);
      expect(AnimationPriority.DEFEND).toBe(4);
      expect(AnimationPriority.ATTACK).toBe(5);
      expect(AnimationPriority.HIT).toBe(6);
      expect(AnimationPriority.KO).toBe(7);
      expect(AnimationPriority.FALL).toBe(8);
      expect(AnimationPriority.RECOVERY).toBe(9);
    });

    it("should have ascending priority values", () => {
      expect(AnimationPriority.IDLE).toBeLessThan(AnimationPriority.WALK);
      expect(AnimationPriority.WALK).toBeLessThan(AnimationPriority.RUN);
      expect(AnimationPriority.RUN).toBeLessThan(AnimationPriority.STANCE_CHANGE);
      expect(AnimationPriority.STANCE_CHANGE).toBeLessThan(AnimationPriority.DEFEND);
      expect(AnimationPriority.DEFEND).toBeLessThan(AnimationPriority.ATTACK);
      expect(AnimationPriority.ATTACK).toBeLessThan(AnimationPriority.HIT);
      expect(AnimationPriority.HIT).toBeLessThan(AnimationPriority.KO);
      expect(AnimationPriority.KO).toBeLessThan(AnimationPriority.FALL);
      expect(AnimationPriority.FALL).toBeLessThan(AnimationPriority.RECOVERY);
    });

    it("should have recovery as highest priority", () => {
      const allPriorities = Object.values(AnimationPriority).filter(
        v => typeof v === "number"
      ) as number[];
      const maxPriority = Math.max(...allPriorities);
      expect(AnimationPriority.RECOVERY).toBe(maxPriority);
    });

    it("should have idle as lowest priority", () => {
      const allPriorities = Object.values(AnimationPriority).filter(
        v => typeof v === "number"
      ) as number[];
      const minPriority = Math.min(...allPriorities);
      expect(AnimationPriority.IDLE).toBe(minPriority);
    });
  });

  describe("STEP_PRIORITY Constant", () => {
    it("should equal ATTACK priority", () => {
      expect(STEP_PRIORITY).toBe(AnimationPriority.ATTACK);
    });

    it("should be priority level 5", () => {
      expect(STEP_PRIORITY).toBe(5);
    });

    it("should indicate non-interruptible nature", () => {
      // Steps are non-interruptible, same as attacks
      expect(STEP_PRIORITY).toBeGreaterThan(AnimationPriority.DEFEND);
      expect(STEP_PRIORITY).toBeLessThan(AnimationPriority.HIT);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TYPE GUARD FUNCTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════════════════════
  // STATE CATEGORY CHECKERS
  // ═══════════════════════════════════════════════════════════════════════════

  describe("isFallState", () => {
    it("should return true for all fall animations", () => {
      expect(isFallState(AnimationState.FALL_FORWARD)).toBe(true);
      expect(isFallState(AnimationState.FALL_BACKWARD)).toBe(true);
      expect(isFallState(AnimationState.FALL_SIDE_LEFT)).toBe(true);
      expect(isFallState(AnimationState.FALL_SIDE_RIGHT)).toBe(true);
    });

    it("should return false for non-fall states", () => {
      expect(isFallState(AnimationState.GROUND_PRONE)).toBe(false);
      expect(isFallState(AnimationState.RECOVERY_ROLL)).toBe(false);
      expect(isFallState(AnimationState.HIT)).toBe(false);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // INTEGRATION TESTS
  // ═══════════════════════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════════════════════
  // EDGE CASES
  // ═══════════════════════════════════════════════════════════════════════════

});
