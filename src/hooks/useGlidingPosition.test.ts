import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Position } from "../types/common";
import { BASE_WALK_SPEED_MPS } from "../types/physicsConstants";
import { useGlidingPosition } from "./useGlidingPosition";

const setup = (start: Position) => {
  const hook = renderHook((target: Position) => useGlidingPosition(target), {
    initialProps: start,
  });
  return { ...hook, advance: (dt: number) => act(() => hook.result.current.advance(dt)) };
};

describe("useGlidingPosition", () => {
  it("walks to a new position and reports the heading on the way", () => {
    const { result, rerender, advance } = setup({ x: 0, y: 0 });
    rerender({ x: 0.3, y: 0 });
    advance(0.1);
    expect(result.current.position.x).toBeCloseTo(BASE_WALK_SPEED_MPS * 0.1);
    expect(result.current.heading?.x).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) advance(0.1);
    expect(result.current.position).toEqual({ x: 0.3, y: 0 });
    expect(result.current.heading).toBeUndefined();
  });

  it("catches up faster when it falls behind", () => {
    const { result, rerender, advance } = setup({ x: 0, y: 0 });
    rerender({ x: 0, y: 1.2 });
    advance(0.1);
    expect(result.current.position.y).toBeCloseTo(0.4);
  });

  it("does not walk to a new round's mark", () => {
    const { result, rerender, advance } = setup({ x: 0, y: 0 });
    rerender({ x: 3, y: 0 });
    expect(result.current.heading).toBeUndefined();
    advance(1 / 60);
    expect(result.current.position).toEqual({ x: 3, y: 0 });
  });
});
