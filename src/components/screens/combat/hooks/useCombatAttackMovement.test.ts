import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnimationType } from "@/systems/animation";
import { TrigramStance } from "@/types/common";
import {
  useCombatAttackMovement,
  type CombatAttackMovementConfig,
} from "./useCombatAttackMovement";

const IDLE: CombatAttackMovementConfig = {
  player1Attacking: false,
  player1AnimationType: AnimationType.JAB,
  player1Stance: TrigramStance.GEON,
  player1BasePosition: [0, 0, 0],
  player2Attacking: false,
  player2AnimationType: AnimationType.JAB,
  player2Stance: TrigramStance.GEON,
  player2BasePosition: [2, 0, 0],
};

const setup = () => {
  const hook = renderHook(useCombatAttackMovement, { initialProps: IDLE });
  return {
    ...hook,
    advance: (ms: number) => act(() => void vi.advanceTimersByTime(ms)),
  };
};

describe("useCombatAttackMovement", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lunges at the opponent and comes back to the base", () => {
    const { result, rerender, advance } = setup();
    rerender({ ...IDLE, player1Attacking: true });
    advance(150);
    expect(result.current.player1Position[0]).toBeGreaterThan(0.01);
    expect(result.current.player1IsLunging).toBe(true);
    expect(result.current.player2Position).toEqual([2, 0, 0]);
    advance(3000);
    expect(result.current.player1Position).toEqual([0, 0, 0]);
    expect(result.current.player1IsLunging).toBe(false);
  });

  it("keeps lunging when either fighter moves meanwhile", () => {
    const { result, rerender, advance } = setup();
    rerender({ ...IDLE, player2Attacking: true });
    advance(150);
    const offset = result.current.player2Position[0] - 2;
    expect(offset).toBeLessThan(-0.01);
    rerender({
      ...IDLE,
      player2Attacking: true,
      player1BasePosition: [0, 0, 1],
      player2BasePosition: [2.5, 0, 0],
    });
    expect(result.current.player2Position[0]).toBeCloseTo(2.5 + offset);
  });

  it("drops the offset when the attack is interrupted", () => {
    const { result, rerender, advance } = setup();
    rerender({ ...IDLE, player1Attacking: true });
    advance(150);
    rerender(IDLE);
    expect(result.current.player1Position).toEqual([0, 0, 0]);
  });
});
