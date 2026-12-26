/**
 * Tests for useSkeletalAnimation hook
 *
 * @module hooks/__tests__/useSkeletalAnimation.test
 */

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getArchetypePhysicalAttributes } from "../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig, getAnimation } from "../../systems/animation";
import { PlayerArchetype, TrigramStance } from "../../types/common";
import type { PlayerAnimation } from "../../types/player-visual";
import { useSkeletalAnimation } from "../useSkeletalAnimation";

type UseSkeletalAnimationOptions = Parameters<typeof useSkeletalAnimation>[0];

describe("useSkeletalAnimation", () => {
  let testRig: ReturnType<typeof createScaledHumanoidRig>;

  beforeEach(() => {
    // Create a test rig for each test
    const physicalAttributes = getArchetypePhysicalAttributes(
      PlayerArchetype.MUSA,
    );
    testRig = createScaledHumanoidRig(physicalAttributes);
  });

  describe("initialization", () => {
    it("should initialize with idle animation by default", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "idle",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.currentAnimation).toBeDefined();
      expect(result.current.animTimeRef.current).toBe(0);
      expect(result.current.diagonalRotationY).toBe(null);
    });

    it("should initialize with walk animation", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "walk",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.playbackSpeed).toBe(1.0);
    });

    it("should initialize with attack animation", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "attack",
          attackAnimation: "jab",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.playbackSpeed).toBe(1.0);
    });
  });

  describe("animation transitions", () => {
    it("should transition from idle to walk", () => {
      const { result, rerender } = renderHook(
        ({ currentAnimation }: { currentAnimation: PlayerAnimation }) =>
          useSkeletalAnimation({
            currentAnimation,
          }),
        {
          initialProps: { currentAnimation: "idle" as PlayerAnimation },
        },
      );

      // Verify initial state
      expect(result.current.animState.isPlaying).toBe(true);

      // Transition to walk
      rerender({ currentAnimation: "walk" });

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animTimeRef.current).toBe(0); // Time resets on animation change
    });

    it("should transition from walk to attack", () => {
      const { result, rerender } = renderHook(
        ({
          currentAnimation,
          attackAnimation,
        }: {
          currentAnimation: PlayerAnimation;
          attackAnimation?: string;
        }) =>
          useSkeletalAnimation({
            currentAnimation,
            attackAnimation,
          }),
        {
          initialProps: {
            currentAnimation: "walk" as PlayerAnimation,
            attackAnimation: undefined as string | undefined,
          },
        },
      );

      // Transition to attack
      rerender({
        currentAnimation: "attack" as PlayerAnimation,
        attackAnimation: "jab",
      });

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animTimeRef.current).toBe(0);
    });

    it("should handle blocking state", () => {
      const { result, rerender } = renderHook(
        ({ isBlocking }) =>
          useSkeletalAnimation({
            currentAnimation: "defend",
            isBlocking,
          }),
        {
          initialProps: { isBlocking: false },
        },
      );

      // Enable blocking
      rerender({ isBlocking: true });

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animTimeRef.current).toBe(0);
    });
  });

  describe("step animations", () => {
    it("should handle diagonal step animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "step_forward_left",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      // Diagonal rotation is set by parent component
      expect(result.current.diagonalRotationY).toBe(null);
    });

    it("should handle cardinal step animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "step_forward",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.diagonalRotationY).toBe(null);
    });

    it("should clear diagonal rotation for non-step animations", () => {
      const { result, rerender } = renderHook(
        ({ currentAnimation }: { currentAnimation: PlayerAnimation }) =>
          useSkeletalAnimation({
            currentAnimation,
          }),
        {
          initialProps: {
            currentAnimation: "step_forward_left" as PlayerAnimation,
          },
        },
      );

      // Transition to walk (non-diagonal)
      rerender({ currentAnimation: "walk" as PlayerAnimation });

      expect(result.current.diagonalRotationY).toBe(null);
    });
  });

  describe("animation updates", () => {
    it("should update animation time via updateRigAnimation", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "walk",
        }),
      );

      const initialTime = result.current.animTimeRef.current;

      act(() => {
        result.current.updateRigAnimation(testRig, 0.016); // 1 frame at 60fps
      });

      // Time should have advanced
      expect(result.current.animTimeRef.current).toBeGreaterThan(initialTime);
    });

    it("should call onAnimationComplete when animation completes", () => {
      const onComplete = vi.fn();
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "attack",
          attackAnimation: "jab",
          onAnimationComplete: onComplete,
        }),
      );

      // Simulate animation playing to completion
      act(() => {
        // Fast forward through the animation
        for (let i = 0; i < 100; i++) {
          result.current.updateRigAnimation(testRig, 0.016);
        }
      });

      // Animation should complete and callback should be called
      expect(result.current.animState.isPlaying).toBe(false);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(result.current.animTimeRef.current).toBe(result.current.animState.currentAnimation?.duration);
    });

    it("should apply keyframes to rig", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "walk",
        }),
      );

      // Get initial bone positions
      const pelvis = testRig.bones.get("pelvis");
      const initialRotation = pelvis?.rotation.clone();

      act(() => {
        result.current.updateRigAnimation(testRig, 0.016);
      });

      // Bone rotations should have changed
      expect(pelvis?.rotation.equals(initialRotation!)).toBe(false);
    });
  });

  describe("special animations", () => {
    it("plays a hit reaction while blocking instead of freezing the prior pose", () => {
      const { result, rerender } = renderHook(useSkeletalAnimation, {
        initialProps: { currentAnimation: "attack", attackAnimation: "jab" } as UseSkeletalAnimationOptions,
      });
      act(() => result.current.updateRigAnimation(testRig, 0, 0.1));
      const interrupted = testRig.root.rotation.clone();
      rerender({ currentAnimation: "hit", isBlocking: true });
      expect(result.current.animState.currentAnimation?.name).toBe("hit");
      act(() => result.current.updateRigAnimation(testRig, 0, 0));
      expect(testRig.root.rotation.x).toBeCloseTo(interrupted.x);
      act(() => result.current.updateRigAnimation(testRig, 1 / 30));
      expect(testRig.root.rotation.x).toBeCloseTo(-0.15);
      expect(result.current.animState.isPlaying).toBe(true);
    });

    describe("playback selection and time", () => {
      it.each([
        ["attack", "jab"],
        ["counter", "counter_strike"],
        ["technique_execute", "jab"],
        ["death", "death"],
        ["ground_side_right", "ground_side_right"],
        ["recovery_roll", "recovery_roll"],
        ["recovery_defensive", "recovery_defensive"],
        ["stance_side_switch", "stance_side_switch"],
        ["footwork_slide_forward", "footwork_slide_forward"],
        ["footwork_pivot_right", "footwork_pivot_right"],
        ["step_forward_right", "step_forward_right"],
        ["turn_left", "movement_pivot_left"],
        ["defend_parry", "gam_flowing_block"],
        ["defend_block_success", "block_high"],
        ["defend_recovery", "block_low"],
        ["grapple_entry", "grapple"],
        ["grapple_escape", "backward_retreat"],
      ] satisfies [PlayerAnimation, string][])("selects %s without a blocking override", (state, clip) => {
        const { result } = renderHook(() => useSkeletalAnimation({ currentAnimation: state, isBlocking: true }));
        expect(result.current.animState.currentAnimation?.name).toBe(clip);
      });

      it("keeps a resolved named clip and clock when unrelated flags change", () => {
        const attackAnimation = "musa_dragon_fist";
        const { result, rerender } = renderHook(useSkeletalAnimation, {
          initialProps: { currentAnimation: "attack", attackAnimation } as UseSkeletalAnimationOptions,
        });
        // Clips are fitted to a guard before playback; the resolved technique
        // name (not the raw registry object) is what must survive refitting.
        expect(result.current.animState.currentAnimation?.name).toBe(attackAnimation);
        expect(result.current.animState.currentAnimation?.duration).toBe(
          getAnimation(attackAnimation)?.duration,
        );
        act(() => result.current.updateRigAnimation(testRig, 2));
        expect(result.current.animTimeRef.current).toBeCloseTo(1 / 30);
        rerender({ currentAnimation: "attack", attackAnimation, isBlocking: true, stance: TrigramStance.GAN });
        expect(result.current.animTimeRef.current).toBeCloseTo(1 / 30);
      });

      it("replays the same one-shot with a new action token and accepts authored clip time", () => {
        const onAnimationComplete = vi.fn();
        const { result, rerender } = renderHook(useSkeletalAnimation, {
          initialProps: { currentAnimation: "hit", playbackKey: 1, onAnimationComplete } as UseSkeletalAnimationOptions,
        });
        act(() => result.current.updateRigAnimation(testRig, 0, 1));
        expect(result.current.animState.isPlaying).toBe(false);
        rerender({ currentAnimation: "hit", playbackKey: 2, onAnimationComplete });
        expect(result.current.animTimeRef.current).toBe(0);
        expect(result.current.animState.isPlaying).toBe(true);
        act(() => result.current.updateRigAnimation(testRig, 0, 1));
        expect(onAnimationComplete).toHaveBeenCalledTimes(2);
      });

      it("stitches two stance-walk leads with a continuous wrap", () => {
        const { result } = renderHook(() => useSkeletalAnimation({ currentAnimation: "walk", stance: TrigramStance.GEON }));
        const cycle = result.current.animState.currentAnimation;
        if (!cycle) throw new Error("Missing walk cycle");
        expect(cycle.loop).toBe(true);
        // Forward walk is rebuilt by the directional gait builder (see
        // getDirectionalGait), so the stitched cycle carries its name.
        expect(cycle.name).toBe("walk_geon_forward");
        act(() => result.current.updateRigAnimation(testRig, 0, cycle.duration - 0.001));
        const endYaw = testRig.root.rotation.y;
        act(() => result.current.updateRigAnimation(testRig, 0, cycle.duration + 0.001));
        expect(Math.abs(testRig.root.rotation.y - endYaw)).toBeLessThan(0.01);
      });
    });

    it("should handle stance change animation", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "stance_change",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.playbackSpeed).toBe(1.2);
    });

    it("should handle footwork animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "step_left",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.playbackSpeed).toBe(1.0);
    });

    it("should handle stance guard animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "stance_geon", // Use the mapped PlayerAnimation value
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      expect(result.current.animState.playbackSpeed).toBe(0.5);
    });
  });

  describe("laterality support", () => {
    it("should apply left laterality to animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "idle",
          laterality: "left",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      // Animation should be mirrored for left laterality
      const animation = result.current.animState.currentAnimation;
      expect(animation).toBeDefined();
      // Check that animation name includes "_left" suffix after mirroring
      if (animation) {
        expect(animation.name).toContain("_left");
      }
    });

    it("should use right laterality by default", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "idle",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      const animation = result.current.animState.currentAnimation;
      expect(animation).toBeDefined();
      // Default should not have "_left" suffix
      if (animation) {
        expect(animation.name).not.toContain("_left");
      }
    });

    it("should apply right laterality explicitly", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "idle",
          laterality: "right",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      const animation = result.current.animState.currentAnimation;
      expect(animation).toBeDefined();
      // Right laterality should not mirror (no "_left" suffix)
      if (animation) {
        expect(animation.name).not.toContain("_left");
      }
    });

    it("should update laterality when laterality prop changes", () => {
      const { result, rerender } = renderHook(
        ({ laterality }: { laterality: "left" | "right" }) =>
          useSkeletalAnimation({
            currentAnimation: "idle",
            laterality,
          }),
        {
          initialProps: { laterality: "right" as "left" | "right" },
        },
      );

      // Initial: right laterality (no mirroring)
      let animation = result.current.animState.currentAnimation;
      expect(animation?.name).not.toContain("_left");

      // Change to left laterality (should mirror)
      rerender({ laterality: "left" });

      animation = result.current.animState.currentAnimation;
      expect(animation?.name).toContain("_left");
    });

    it("should apply laterality to attack animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "attack",
          attackAnimation: "jab",
          laterality: "left",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      const animation = result.current.animState.currentAnimation;
      expect(animation).toBeDefined();
      if (animation) {
        expect(animation.name).toContain("_left");
      }
    });

    it("should apply laterality to walk animations", () => {
      const { result } = renderHook(() =>
        useSkeletalAnimation({
          currentAnimation: "walk",
          laterality: "left",
        }),
      );

      expect(result.current.animState.isPlaying).toBe(true);
      const animation = result.current.animState.currentAnimation;
      expect(animation).toBeDefined();
      if (animation) {
        expect(animation.name).toContain("_left");
      }
    });
  });

  describe("refitting an action to another guard", () => {
    it("keeps the clock and completes once", () => {
      const onAnimationComplete = vi.fn();
      const { result, rerender } = renderHook(
        (props: Pick<UseSkeletalAnimationOptions, "stance" | "playbackKey">) =>
          useSkeletalAnimation({
            currentAnimation: "attack",
            attackAnimation: "jab",
            onAnimationComplete,
            ...props,
          }),
        { initialProps: { stance: TrigramStance.GEON, playbackKey: 1 } },
      );
      const play = (frames: number): void => {
        for (let i = 0; i < frames; i++) {
          act(() => result.current.updateRigAnimation(testRig, 1 / 60));
        }
      };
      play(10);
      const elapsed = result.current.animTimeRef.current;
      rerender({ stance: TrigramStance.GAM, playbackKey: 1 });
      expect(result.current.animTimeRef.current).toBe(elapsed);
      play(120);
      rerender({ stance: TrigramStance.LI, playbackKey: 1 });
      play(120);
      expect(onAnimationComplete).toHaveBeenCalledTimes(1);

      rerender({ stance: TrigramStance.LI, playbackKey: 2 });
      expect(result.current.animTimeRef.current).toBe(0);
      play(120);
      expect(onAnimationComplete).toHaveBeenCalledTimes(2);
    });
  });
});
