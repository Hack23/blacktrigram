/**
 * Integration test: Stance Animation Path
 *
 * Verifies the complete data flow from AnimationState to final animation keyframe.
 * This test traces the exact path that stance animations take through the system.
 *
 * @korean 자세애니메이션경로테스트
 */

import { describe, expect, it } from "vitest";
import { AnimationState } from "../../systems/animation/core/types";
import { animationStateToPlayerAnimation } from "../player3DHelpers";

describe("Stance Animation Path Integration", () => {
  describe("Step 1: AnimationState to PlayerAnimation mapping", () => {
    it("should map stance_guard_geon to stance_geon", () => {
      const result = animationStateToPlayerAnimation(
        AnimationState.STANCE_GUARD_GEON
      );
      expect(result).toBe("stance_geon");
    });

    it("should map all 8 stance guard states correctly", () => {
      const stances = [
        { state: AnimationState.STANCE_GUARD_GEON, expected: "stance_geon" },
        { state: AnimationState.STANCE_GUARD_TAE, expected: "stance_tae" },
        { state: AnimationState.STANCE_GUARD_LI, expected: "stance_li" },
        { state: AnimationState.STANCE_GUARD_JIN, expected: "stance_jin" },
        { state: AnimationState.STANCE_GUARD_SON, expected: "stance_son" },
        { state: AnimationState.STANCE_GUARD_GAM, expected: "stance_gam" },
        { state: AnimationState.STANCE_GUARD_GAN, expected: "stance_gan" },
        { state: AnimationState.STANCE_GUARD_GON, expected: "stance_gon" },
      ];

      for (const { state, expected } of stances) {
        const result = animationStateToPlayerAnimation(state);
        expect(result, `${state} should map to ${expected}`).toBe(expected);
      }
    });

    it("should preserve the dedicated stance side-switch state for playback", () => {
      const result = animationStateToPlayerAnimation(
        AnimationState.STANCE_SIDE_SWITCH
      );
      expect(result).toBe("stance_side_switch");
    });
  });

});
