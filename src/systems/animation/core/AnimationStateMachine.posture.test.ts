import { beforeEach, describe, expect, it } from "vitest";
import { TrigramStance } from "@/types/common";
import { DEFAULT_ANIMATION_CONFIGS, PlayerAnimationStateMachine } from "./AnimationStateMachine";
import { AnimationState } from "./types";

describe("PlayerAnimationStateMachine base posture", () => {
  let machine: PlayerAnimationStateMachine;
  const play = (seconds: number): void => {
    for (let frame = 0; frame < Math.round(seconds * 60); frame++) machine.update(1 / 60);
  };
  beforeEach(() => {
    machine = new PlayerAnimationStateMachine(DEFAULT_ANIMATION_CONFIGS);
  });

  it("rests in idle until a stance is owned", () => {
    expect(machine.getBaseState()).toBe(AnimationState.IDLE);
    expect(machine.setBasePosture({ stance: TrigramStance.SON })).toBe(true);
    expect(machine.getCurrentState()).toBe(AnimationState.STANCE_GUARD_SON);
    expect(machine.setBasePosture({ stance: TrigramStance.SON })).toBe(false);
  });

  it.each([
    AnimationState.ATTACK,
    AnimationState.DEFEND,
    AnimationState.HIT,
    AnimationState.STANCE_CHANGE,
    AnimationState.STANCE_SIDE_SWITCH,
    AnimationState.STEP_BACK,
    AnimationState.FOOTWORK_CIRCULAR_LEFT,
  ])("settles from %s into the guard of the current stance", (state) => {
    machine.setBasePosture({ stance: TrigramStance.GEON });
    expect(machine.transitionTo(state)).toBe(true);
    // The stance may change while the action runs; it is not cut short.
    expect(machine.setBasePosture({ stance: TrigramStance.GON })).toBe(false);
    play(2);
    expect(machine.getCurrentState()).toBe(AnimationState.STANCE_GUARD_GON);
  });

  it("resumes walking when a direction is still held", () => {
    machine.setBasePosture({ stance: TrigramStance.GEON, locomotion: AnimationState.WALK });
    machine.transitionTo(AnimationState.ATTACK);
    play(2);
    expect(machine.getCurrentState()).toBe(AnimationState.WALK);
  });

  it("stays down after a knockout", () => {
    machine.setBasePosture({ stance: TrigramStance.GEON });
    machine.transitionTo(AnimationState.KO);
    play(5);
    expect(machine.getCurrentState()).toBe(AnimationState.KO);
  });

  it("redirects only a fresh step, and only into its own diagonal", () => {
    machine.setBasePosture({ stance: TrigramStance.GEON });
    expect(machine.redirectStep(AnimationState.STEP_FORWARD_LEFT)).toBe(false);
    machine.transitionTo(AnimationState.STEP_LEFT);
    play(0.05);
    expect(machine.redirectStep(AnimationState.STEP_BACK_RIGHT)).toBe(false);
    expect(machine.redirectStep(AnimationState.STEP_FORWARD_LEFT)).toBe(true);
    expect(machine.getCurrentFrame()).toBe(0);
    play(2);
    machine.transitionTo(AnimationState.STEP_FORWARD);
    play(0.2);
    expect(machine.redirectStep(AnimationState.STEP_FORWARD_LEFT)).toBe(false);
  });
});
