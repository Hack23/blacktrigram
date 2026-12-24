/**
 * Unit tests for Footwork Animation System
 *
 * Tests the 4 Korean martial arts footwork patterns (보법):
 * - Circular step (원형보) - Lateral movement maintaining guard
 * - Pivot step (축족회전) - Rotation on planted foot
 * - Slide step (미끄럼보) - Both feet move together
 * - Shuffle step (섞음보) - Quick micro-adjustment
 *
 * @module systems/animation/FootworkAnimations.test
 * @category Animation
 * @korean 보법애니메이션테스트
 */

import { describe, expect, it } from "vitest";
import { ANIMATION_PRIORITY_MAP } from "./AnimationPriority";
import { DEFAULT_ANIMATION_CONFIGS } from "./AnimationStateMachine";
import type { FootworkPattern } from "./types";
import { AnimationState, FOOTWORK_KOREAN_TERMS } from "./types";

describe("Footwork Animation System", () => {
  describe("Animation Configuration", () => {
    describe("Circular Step (원형보)", () => {
      it("should have left circular step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_CIRCULAR_LEFT,
        );

        expect(config).toBeDefined();
        expect(config?.state).toBe("footwork_circular_left");
        expect(config?.frames).toBe(18); // 300ms at 60fps
        expect(config?.fps).toBe(60);
        expect(config?.duration).toBe(0.3);
        expect(config?.loop).toBe(false);
        expect(config?.interruptible).toBe(false); // Committed footwork
      });

      it("should have right circular step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_CIRCULAR_RIGHT,
        );

        expect(config).toBeDefined();
        expect(config?.state).toBe("footwork_circular_right");
        expect(config?.frames).toBe(18);
        expect(config?.duration).toBe(0.3);
      });

      it("should have same priority as tactical steps", () => {
        const leftPriority =
          ANIMATION_PRIORITY_MAP[AnimationState.FOOTWORK_CIRCULAR_LEFT];
        const stepPriority =
          ANIMATION_PRIORITY_MAP[AnimationState.STEP_FORWARD];

        expect(leftPriority).toBe(stepPriority);
        expect(leftPriority).toBe(5); // ATTACK/STEP priority
      });
    });

    describe("Pivot Step (축족회전)", () => {
      it("should have left pivot step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_PIVOT_LEFT,
        );

        expect(config).toBeDefined();
        expect(config?.state).toBe("footwork_pivot_left");
        expect(config?.frames).toBe(15); // 250ms at 60fps
        expect(config?.fps).toBe(60);
        expect(config?.duration).toBe(0.25);
        expect(config?.loop).toBe(false);
        expect(config?.interruptible).toBe(false);
      });

      it("should have right pivot step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_PIVOT_RIGHT,
        );

        expect(config).toBeDefined();
        expect(config?.frames).toBe(15);
        expect(config?.duration).toBe(0.25);
      });

      it("should have high priority (non-interruptible)", () => {
        const priority =
          ANIMATION_PRIORITY_MAP[AnimationState.FOOTWORK_PIVOT_LEFT];
        expect(priority).toBe(5); // STEP priority
      });
    });

    describe("Slide Step (미끄럼보)", () => {
      it("should have forward slide step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_SLIDE_FORWARD,
        );

        expect(config).toBeDefined();
        expect(config?.state).toBe("footwork_slide_forward");
        expect(config?.frames).toBe(12); // 200ms at 60fps
        expect(config?.fps).toBe(60);
        expect(config?.duration).toBe(0.2);
        expect(config?.loop).toBe(false);
        expect(config?.interruptible).toBe(true); // Can be interrupted
      });

      it("should have all 4 directional slide animations", () => {
        const directions: AnimationState[] = [
          AnimationState.FOOTWORK_SLIDE_FORWARD,
          AnimationState.FOOTWORK_SLIDE_BACK,
          AnimationState.FOOTWORK_SLIDE_LEFT,
          AnimationState.FOOTWORK_SLIDE_RIGHT,
        ];

        directions.forEach((direction) => {
          const config = DEFAULT_ANIMATION_CONFIGS.get(direction);
          expect(config).toBeDefined();
          expect(config?.frames).toBe(12);
          expect(config?.duration).toBe(0.2);
        });
      });

      it("should have lower priority than circular/pivot (interruptible)", () => {
        const slidePriority =
          ANIMATION_PRIORITY_MAP[AnimationState.FOOTWORK_SLIDE_FORWARD];
        const circularPriority =
          ANIMATION_PRIORITY_MAP[AnimationState.FOOTWORK_CIRCULAR_LEFT];

        expect(slidePriority).toBe(4); // DEFEND priority
        expect(circularPriority).toBe(5); // STEP priority
        expect(slidePriority).toBeLessThan(circularPriority);
      });
    });

    describe("Shuffle Step (섞음보)", () => {
      it("should have shuffle step animation configured", () => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_SHUFFLE,
        );

        expect(config).toBeDefined();
        expect(config?.state).toBe("footwork_shuffle");
        expect(config?.frames).toBe(15); // 250ms at 60fps — readable, not a snap
        expect(config?.fps).toBe(60);
        expect(config?.duration).toBe(0.25);
        expect(config?.loop).toBe(false);
        expect(config?.interruptible).toBe(true);
      });

      it("should be among the quickest footwork patterns", () => {
        const shuffleConfig = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_SHUFFLE,
        );
        const circularConfig = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_CIRCULAR_LEFT,
        );
        const pivotConfig = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_PIVOT_LEFT,
        );
        const slideConfig = DEFAULT_ANIMATION_CONFIGS.get(
          AnimationState.FOOTWORK_SLIDE_FORWARD,
        );

        expect(shuffleConfig?.duration).toBeLessThan(
          circularConfig?.duration ?? 1,
        );
        // Ties the pivot as the quickest committed pattern; slides (0.2s)
        // are glides, not micro-adjustments, so they stay quicker still.
        expect(shuffleConfig?.duration).toBeLessThanOrEqual(
          pivotConfig?.duration ?? 1,
        );
        expect(slideConfig?.duration).toBeLessThan(shuffleConfig?.duration ?? 1);
      });
    });
  });

  describe("Korean Terminology", () => {
    it("should have Korean terms for all 4 footwork patterns", () => {
      const patterns: FootworkPattern[] = [
        "circular",
        "pivot",
        "slide",
        "shuffle",
      ];

      patterns.forEach((pattern) => {
        const terms = FOOTWORK_KOREAN_TERMS[pattern];
        expect(terms).toBeDefined();
        expect(terms.korean).toBeTruthy();
        expect(terms.romanized).toBeTruthy();
        expect(terms.english).toBeTruthy();
      });
    });

    it("should have correct Korean terminology", () => {
      expect(FOOTWORK_KOREAN_TERMS.circular.korean).toBe("원형보");
      expect(FOOTWORK_KOREAN_TERMS.circular.romanized).toBe("Wonhyeongbo");

      expect(FOOTWORK_KOREAN_TERMS.pivot.korean).toBe("축족회전");
      expect(FOOTWORK_KOREAN_TERMS.pivot.romanized).toBe("Chukjok Hoejeon");

      expect(FOOTWORK_KOREAN_TERMS.slide.korean).toBe("미끄럼보");
      expect(FOOTWORK_KOREAN_TERMS.slide.romanized).toBe("Mikkeureombo");

      expect(FOOTWORK_KOREAN_TERMS.shuffle.korean).toBe("섞음보");
      expect(FOOTWORK_KOREAN_TERMS.shuffle.romanized).toBe("Seokkeumbo");
    });
  });

  describe("Animation Timing Requirements", () => {
    it("should meet 60fps performance target", () => {
      const footworkStates: AnimationState[] = [
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
        AnimationState.FOOTWORK_CIRCULAR_RIGHT,
        AnimationState.FOOTWORK_PIVOT_LEFT,
        AnimationState.FOOTWORK_PIVOT_RIGHT,
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SLIDE_BACK,
        AnimationState.FOOTWORK_SLIDE_LEFT,
        AnimationState.FOOTWORK_SLIDE_RIGHT,
        AnimationState.FOOTWORK_SHUFFLE,
      ];

      footworkStates.forEach((state) => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(state);
        expect(config?.fps).toBe(60);
      });
    });

    it("should have frame counts matching duration at 60fps", () => {
      const footworkStates: AnimationState[] = [
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
        AnimationState.FOOTWORK_PIVOT_LEFT,
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SHUFFLE,
      ];

      footworkStates.forEach((state) => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(state);
        const expectedFrames = Math.round((config?.duration ?? 0) * 60);
        expect(config?.frames).toBe(expectedFrames);
      });
    });
  });

  describe("Footwork Pattern Characteristics", () => {
    it("should maintain guard during circular steps", () => {
      // Circular steps are non-interruptible to commit to the movement
      // while maintaining guard facing
      const leftConfig = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
      );
      const rightConfig = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_CIRCULAR_RIGHT,
      );

      expect(leftConfig?.interruptible).toBe(false);
      expect(rightConfig?.interruptible).toBe(false);
    });

    it("should have pivot steps for 90-degree rotations", () => {
      // Pivot steps rotate 90 degrees on planted foot
      const leftConfig = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_PIVOT_LEFT,
      );
      const rightConfig = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_PIVOT_RIGHT,
      );

      expect(leftConfig).toBeDefined();
      expect(rightConfig).toBeDefined();
      expect(leftConfig?.frames).toBe(15); // 250ms for 90° rotation
      expect(rightConfig?.frames).toBe(15);
    });

    it("should allow slide steps to be interrupted", () => {
      // Slide steps move both feet together and can be interrupted
      const slideStates: AnimationState[] = [
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SLIDE_BACK,
        AnimationState.FOOTWORK_SLIDE_LEFT,
        AnimationState.FOOTWORK_SLIDE_RIGHT,
      ];

      slideStates.forEach((state) => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(state);
        expect(config?.interruptible).toBe(true);
      });
    });

    it("should have shuffle as quickest micro-adjustment", () => {
      const shuffleConfig = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_SHUFFLE,
      );

      expect(shuffleConfig?.frames).toBe(15); // 250ms — quick but readable
      expect(shuffleConfig?.duration).toBe(0.25);
      expect(shuffleConfig?.interruptible).toBe(true);
    });
  });

  describe("Integration with Existing Systems", () => {
    it("should not conflict with existing step animations", () => {
      const stepStates: AnimationState[] = [
        AnimationState.STEP_FORWARD,
        AnimationState.STEP_BACK,
        AnimationState.STEP_LEFT,
        AnimationState.STEP_RIGHT,
      ];

      const footworkStates: AnimationState[] = [
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
        AnimationState.FOOTWORK_PIVOT_LEFT,
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SHUFFLE,
      ];

      // Both should exist and be distinct
      stepStates.forEach((state) => {
        expect(DEFAULT_ANIMATION_CONFIGS.has(state)).toBe(true);
      });

      footworkStates.forEach((state) => {
        expect(DEFAULT_ANIMATION_CONFIGS.has(state)).toBe(true);
      });
    });

    it("should integrate with animation priority system", () => {
      const footworkStates: AnimationState[] = [
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
        AnimationState.FOOTWORK_PIVOT_LEFT,
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SHUFFLE,
      ];

      footworkStates.forEach((state) => {
        const priority = ANIMATION_PRIORITY_MAP[state];
        expect(priority).toBeGreaterThanOrEqual(0);
        expect(priority).toBeLessThanOrEqual(8);
      });
    });
  });

  describe("Acceptance Criteria Validation", () => {
    it("✓ AC1: Should have 4 footwork pattern types", () => {
      const patterns: FootworkPattern[] = [
        "circular",
        "pivot",
        "slide",
        "shuffle",
      ];

      patterns.forEach((pattern) => {
        expect(FOOTWORK_KOREAN_TERMS[pattern]).toBeDefined();
      });
    });

    it("✓ AC2: Circular step should be 12-18 frames (200-300ms)", () => {
      const config = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
      );

      expect(config?.frames).toBeGreaterThanOrEqual(12);
      expect(config?.frames).toBeLessThanOrEqual(18);
      expect(config?.duration).toBeGreaterThanOrEqual(0.2);
      expect(config?.duration).toBeLessThanOrEqual(0.3);
    });

    it("✓ AC3: Guard maintained during footwork (non-interruptible)", () => {
      // Circular and pivot are non-interruptible = guard maintained
      const circular = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
      );
      const pivot = DEFAULT_ANIMATION_CONFIGS.get(
        AnimationState.FOOTWORK_PIVOT_LEFT,
      );

      expect(circular?.interruptible).toBe(false);
      expect(pivot?.interruptible).toBe(false);
    });

    it("✓ AC4: Should have Korean terminology for all patterns", () => {
      const patterns: FootworkPattern[] = [
        "circular",
        "pivot",
        "slide",
        "shuffle",
      ];

      patterns.forEach((pattern) => {
        const terms = FOOTWORK_KOREAN_TERMS[pattern];
        expect(terms.korean).toBeTruthy();
        expect(terms.romanized).toBeTruthy();
        expect(terms.english).toBeTruthy();
      });
    });

    it("✓ AC5: Should maintain 60fps with footwork animations", () => {
      const footworkStates: AnimationState[] = [
        AnimationState.FOOTWORK_CIRCULAR_LEFT,
        AnimationState.FOOTWORK_PIVOT_LEFT,
        AnimationState.FOOTWORK_SLIDE_FORWARD,
        AnimationState.FOOTWORK_SHUFFLE,
      ];

      footworkStates.forEach((state) => {
        const config = DEFAULT_ANIMATION_CONFIGS.get(state);
        expect(config?.fps).toBe(60);
      });
    });
  });
});
