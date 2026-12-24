import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MIN_FIGHTER_SEPARATION_METERS,
  usePlayerMovement,
  type InputSystemConfig,
} from "../utils/inputSystem";

const BOUNDS = { worldWidthMeters: 8, worldDepthMeters: 8 };
const START = { x: 0, y: 0 };

const key = (type: "keydown" | "keyup", name: string, init: KeyboardEventInit = {}): void =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent(type, { key: name, cancelable: true, ...init }));
  });
const advance = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
const setup = (overrides: Partial<InputSystemConfig> = {}) => {
  const base: InputSystemConfig = {
    enabled: true,
    bounds: BOUNDS,
    initialPositionMeters: START,
    ...overrides,
  };
  const hook = renderHook((config: InputSystemConfig) => usePlayerMovement(config), {
    initialProps: base,
  });
  return { ...hook, change: (next: InputSystemConfig) => hook.rerender({ ...base, ...next }) };
};

describe("usePlayerMovement", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("walks while a key is held and stops on release", () => {
    const { result } = setup();
    key("keydown", "d");
    expect(result.current.isMoving).toBe(true);
    advance(500);
    expect(result.current.playerPosition.x).toBeGreaterThan(0.05);
    key("keyup", "d");
    expect(result.current.isMoving).toBe(false);
  });

  it.each(["shiftKey", "ctrlKey", "altKey"])("does not walk on a %s step", (modifier) => {
    const { result } = setup();
    key("keydown", "ArrowRight", { [modifier]: true });
    advance(300);
    expect(result.current.playerPosition).toEqual(START);
  });

  it("stands still during an action and resumes when it ends", () => {
    const { result, change } = setup();
    key("keydown", "d");
    advance(200);
    change({ locked: true });
    const { x } = result.current.playerPosition;
    advance(300);
    expect(result.current.playerPosition.x).toBe(x);
    expect(result.current.movementState.right).toBe(true);
    change({ locked: false });
    advance(300);
    expect(result.current.playerPosition.x).toBeGreaterThan(x);
  });

  it("carries steps while locked, inside the arena", () => {
    const { result } = setup({ locked: true });
    act(() => result.current.moveBy({ x: 0.3, y: -0.2 }));
    expect(result.current.playerPosition).toEqual({ x: 0.3, y: -0.2 });
    act(() => result.current.moveBy({ x: 100, y: 0 }));
    expect(result.current.playerPosition.x).toBeLessThanOrEqual(4);
  });

  it("does not walk or step through the opponent", () => {
    const opponent = { x: 1, y: 0 };
    const { result } = setup({ avoid: opponent });
    act(() => result.current.moveBy({ x: 0.8, y: 0 }));
    expect(opponent.x - result.current.playerPosition.x).toBeCloseTo(
      MIN_FIGHTER_SEPARATION_METERS,
    );
    // Even when both stand on the very same spot.
    act(() => result.current.moveBy({ x: MIN_FIGHTER_SEPARATION_METERS, y: 0 }));
    expect(opponent.x - result.current.playerPosition.x).toBeCloseTo(
      MIN_FIGHTER_SEPARATION_METERS,
    );
  });

  it("returns to the mark on a new spawn key", () => {
    const { result, change } = setup();
    act(() => result.current.moveBy({ x: 1, y: 1 }));
    change({ initialPositionMeters: { x: -0.8, y: 0 } });
    expect(result.current.playerPosition).toEqual({ x: 1, y: 1 });
    change({ initialPositionMeters: { x: -0.8, y: 0 }, spawnKey: 1 });
    expect(result.current.playerPosition).toEqual({ x: -0.8, y: 0 });
  });

  it("forgets held keys when the window loses focus or input is disabled", () => {
    const { result, change } = setup();
    key("keydown", "w");
    act(() => void window.dispatchEvent(new Event("blur")));
    expect(result.current.isMoving).toBe(false);
    key("keydown", "w");
    change({ enabled: false });
    change({ enabled: true });
    expect(result.current.isMoving).toBe(false);
  });

  it("does not claim modified direction keys so footwork listeners can handle them", () => {
    setup();
    const event = new KeyboardEvent("keydown", {
      key: "a",
      shiftKey: true,
      cancelable: true,
    });
    act(() => window.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);

    const plain = new KeyboardEvent("keydown", { key: "a", cancelable: true });
    act(() => window.dispatchEvent(plain));
    expect(plain.defaultPrevented).toBe(true);
  });

  it("supports externally driven movement without window listeners", () => {
    const { result } = setup({ listenToKeyboard: false });
    key("keydown", "d");
    expect(result.current.isMoving).toBe(false);
    act(() => result.current.setMovementDirection("right", true));
    expect(result.current.movementState.right).toBe(true);
    act(() => result.current.releaseMovementKeys());
    expect(result.current.movementState.right).toBe(false);
  });
});
