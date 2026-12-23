import { describe, expect, it } from "vitest";
import { AnimationState } from "../../animation/core/types";
import {
  fighterToWorld,
  getMoveDirection,
  getStepSpec,
  MOVE_DIRECTION_VECTORS,
  planStep,
  stepProgress,
  StepMotionTracker,
  worldToFighter,
  type MoveDirection,
} from "../StepMotion";

/** Yaw of a fighter whose opponent stands to the right of the screen. */
const FACING_RIGHT = Math.PI / 2;

describe("StepMotion", () => {
  it("starts and stops steps smoothly and never overshoots", () => {
    expect([-1, 0, 0.5, 1, 2].map(stepProgress)).toEqual([0, 0, 0.5, 1, 1]);
  });

  it("converts between world and fighter frames without loss", () => {
    const world = { x: 0.3, z: -0.8 };
    const back = fighterToWorld(worldToFighter(world, 1.1), 1.1);
    expect(back.x).toBeCloseTo(world.x);
    expect(back.z).toBeCloseTo(world.z);
    expect(worldToFighter({ x: 1, z: 0 }, FACING_RIGHT).z).toBeCloseTo(1);
  });

  it.each(Object.keys(MOVE_DIRECTION_VECTORS) as MoveDirection[])(
    "recognises travel to %s from any facing",
    (direction) => {
      for (const facing of [0, FACING_RIGHT, -2.3]) {
        const world = fighterToWorld(MOVE_DIRECTION_VECTORS[direction], facing);
        expect(getMoveDirection(world, facing)).toBe(direction);
      }
    },
  );

  it("has no direction when standing still", () => {
    expect(getMoveDirection({ x: 0, z: 0 }, 0)).toBeUndefined();
  });

  describe("planStep", () => {
    it.each([
      ["step_forward", 0, -0.3],
      ["step_back", 0, 0.3],
      ["step_left", -0.3, 0],
      ["step_right", 0.3, 0],
      ["step_forward_right", 0.2121, -0.2121],
    ])("%s follows the screen whatever the facing", (action, x, y) => {
      for (const facing of [0, FACING_RIGHT, -FACING_RIGHT]) {
        const plan = planStep(action, facing);
        expect(plan?.displacement.x).toBeCloseTo(x, 3);
        expect(plan?.displacement.y).toBeCloseTo(y, 3);
      }
    });

    it("moves footwork toward, away from and around the opponent", () => {
      expect(planStep("footwork_slide_forward", FACING_RIGHT)?.displacement.x).toBeCloseTo(0.3);
      expect(planStep("footwork_slide_forward", -FACING_RIGHT)?.displacement.x).toBeCloseTo(-0.3);
      expect(planStep("footwork_circular_left", FACING_RIGHT)?.displacement.y).toBeCloseTo(-0.3);
      expect(planStep("footwork_circular_left", -FACING_RIGHT)?.displacement.y).toBeCloseTo(0.3);
    });

    it("shuffles in both directions with one animation state", () => {
      const back = planStep("footwork_shuffle_back", FACING_RIGHT);
      expect(back).toMatchObject({ state: AnimationState.FOOTWORK_SHUFFLE, direction: "back" });
      expect(back?.displacement.x).toBeCloseTo(-0.15);
    });

    it("rejects actions that are not steps", () => {
      expect(planStep("attack", 0)).toBeUndefined();
      expect(getStepSpec("walk")).toBeUndefined();
    });
  });

  describe("StepMotionTracker", () => {
    const plan = planStep("step_right", 0)!;

    it("covers exactly the planned distance in any number of frames", () => {
      for (const frames of [1, 7, 60]) {
        const tracker = new StepMotionTracker();
        tracker.start(plan);
        let x = 0;
        for (let frame = 0; frame < frames; frame++) {
          x += tracker.advance(plan.state, frame / frames)?.x ?? 0;
        }
        x += tracker.advance(AnimationState.STANCE_GUARD_GEON, 0)?.x ?? 0;
        expect(x).toBeCloseTo(0.3, 6);
        expect(tracker.active).toBe(false);
      }
    });

    it("stops where it is when another action interrupts it", () => {
      const tracker = new StepMotionTracker();
      expect(tracker.advance(plan.state, 0.5)).toBeUndefined();
      tracker.start(plan);
      expect(tracker.advance(plan.state, 0.5)?.x).toBeCloseTo(0.15);
      expect(tracker.advance(AnimationState.HIT, 0)).toBeUndefined();
      expect(tracker.active).toBe(false);
      expect(tracker.advance(AnimationState.IDLE, 0)).toBeUndefined();
    });
  });
});
