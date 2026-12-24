import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnimationState } from "../systems/animation/core/types";
import type { GroundVector } from "../systems/movement/StepMotion";
import { TrigramStance, type Position } from "../types/common";
import {
  getFacing,
  getKeyHeading,
  isCommitted,
  useFighterFootwork,
} from "./useFighterFootwork";
import { usePlayerAnimation } from "./usePlayerAnimation";

interface Props {
  readonly stance: TrigramStance;
  readonly heading?: GroundVector;
  readonly isRunning?: boolean;
}

function setup(initialProps: Props = { stance: TrigramStance.LI }) {
  const body = { x: 0, y: 0 };
  const moveBy = (delta: Position): void => {
    body.x += delta.x;
    body.y += delta.y;
  };
  const hook = renderHook(
    (props: Props) => {
      const animation = usePlayerAnimation({});
      return useFighterFootwork({ ...props, animation, moveBy, facing: Math.PI / 2 });
    },
    { initialProps },
  );
  const { result } = hook;
  return {
    body,
    result,
    rerender: hook.rerender,
    state: () => result.current.animation.currentState,
    step: (...args: Parameters<typeof result.current.step>) => {
      let outcome = "";
      act(() => {
        outcome = result.current.step(...args);
      });
      return outcome;
    },
    transitionTo: (state: AnimationState) =>
      act(() => void result.current.animation.transitionTo(state)),
    play: (seconds: number) => {
      for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
        act(() => void result.current.animation.update(1 / 60));
      }
    },
  };
}

describe("useFighterFootwork", () => {
  it("stands, walks and runs in the current stance", () => {
    const fighter = setup();
    expect(fighter.state()).toBe(AnimationState.STANCE_GUARD_LI);
    fighter.rerender({ stance: TrigramStance.LI, heading: { x: -1, z: 0 } });
    expect(fighter.state()).toBe(AnimationState.WALK);
    expect(fighter.result.current.moveDirection).toBe("back");
    fighter.rerender({ stance: TrigramStance.LI, heading: { x: 1, z: 0 }, isRunning: true });
    expect(fighter.state()).toBe(AnimationState.RUN);
    expect(fighter.result.current.moveDirection).toBe("forward");
    fighter.rerender({ stance: TrigramStance.GAN });
    expect(fighter.state()).toBe(AnimationState.STANCE_GUARD_GAN);
    expect(fighter.result.current.moveDirection).toBeUndefined();
  });

  it("returns to the stance chosen while an action was running", () => {
    const fighter = setup();
    fighter.transitionTo(AnimationState.ATTACK);
    fighter.rerender({ stance: TrigramStance.GAM });
    expect(fighter.state()).toBe(AnimationState.ATTACK);
    fighter.play(1);
    expect(fighter.state()).toBe(AnimationState.STANCE_GUARD_GAM);
  });

  it("carries the body, charges once and lands in guard", () => {
    const fighter = setup();
    const pay = vi.fn();
    expect(fighter.step("step_right", 100, pay)).toBe("started");
    expect(fighter.result.current.moveDirection).toBe("forward");
    fighter.play(0.5);
    // Li (리) is a light, narrow guard: its steps travel 1.1x the base 0.3 m.
    expect(fighter.body.x).toBeCloseTo(0.33, 6);
    expect(fighter.body.y).toBeCloseTo(0, 6);
    expect(fighter.state()).toBe(AnimationState.STANCE_GUARD_LI);
    expect(pay).toHaveBeenCalledExactlyOnceWith(5);
  });

  it("turns a fresh step into a diagonal for free", () => {
    const fighter = setup();
    const pay = vi.fn();
    fighter.step("step_forward", 5, pay);
    fighter.play(2 / 60);
    expect(fighter.step("step_forward_right", 0, pay)).toBe("started");
    expect(fighter.state()).toBe(AnimationState.STEP_FORWARD_RIGHT);
    expect(pay).toHaveBeenCalledTimes(1);
  });

  it("explains why a step did not happen", () => {
    const fighter = setup();
    expect(fighter.step("jump")).toBe("unknown");
    expect(fighter.step("step_left", 4)).toBe("exhausted");
    fighter.transitionTo(AnimationState.ATTACK);
    expect(fighter.step("step_left")).toBe("refused");
    fighter.play(1);
    expect(fighter.body).toEqual({ x: 0, y: 0 });
  });
});

describe("footwork helpers", () => {
  it("faces the opponent", () => {
    expect(getFacing({ x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(Math.PI / 2);
    expect(getFacing({ x: 0, y: 1 }, { x: 0, y: 0 })).toBeCloseTo(Math.PI);
  });

  it("reads the heading from held keys", () => {
    const none = { up: false, down: false, left: false, right: false };
    expect(getKeyHeading(none)).toBeUndefined();
    expect(getKeyHeading({ ...none, up: true, left: true })).toEqual({ x: -1, z: -1 });
    expect(getKeyHeading({ ...none, down: true, right: true })).toEqual({ x: 1, z: 1 });
  });

  it("separates actions from postures", () => {
    expect(isCommitted(AnimationState.ATTACK)).toBe(true);
    expect(isCommitted(AnimationState.WALK)).toBe(false);
    expect(isCommitted(AnimationState.STANCE_GUARD_TAE)).toBe(false);
  });
});
