/**
 * Unit tests for the player movement input hook (`usePlayerMovement`)
 * living in `src/utils/inputSystem.ts`.
 *
 * These tests complement `src/hooks/usePlayerMovement.hook.test.ts` by
 * covering the hook's public contract directly from its own module:
 * key tracking, movement-state shape, velocity/speed reporting, speed
 * overrides, and arena-bound fallback behavior.
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePlayerMovement } from "./inputSystem";

type InputSystemConfig = Parameters<typeof usePlayerMovement>[0];

const BOUNDS = { worldWidthMeters: 8, worldDepthMeters: 8 };
const START = { x: 0, y: 0 };

const key = (
  type: "keydown" | "keyup",
  name: string,
  init: KeyboardEventInit = {},
): void =>
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent(type, { key: name, cancelable: true, ...init }),
    );
  });
const advance = (ms: number): void =>
  act(() => void vi.advanceTimersByTime(ms));
const setup = (overrides: Partial<InputSystemConfig> = {}) => {
  const base: InputSystemConfig = {
    enabled: true,
    bounds: BOUNDS,
    initialPositionMeters: START,
    ...overrides,
  };
  const hook = renderHook(
    (config: InputSystemConfig) => usePlayerMovement(config),
    { initialProps: base },
  );
  return { ...hook, change: (next: InputSystemConfig) => hook.rerender({ ...base, ...next }) };
};

describe("usePlayerMovement (inputSystem)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("key tracking", () => {
    it("tracks movement keys via isKeyPressed and clears them on release", () => {
      const { result } = setup();
      key("keydown", "w");
      expect(result.current.isKeyPressed("w")).toBe(true);
      key("keyup", "w");
      expect(result.current.isKeyPressed("w")).toBe(false);
    });

    it("tracks non-movement keys without moving the player", () => {
      const { result } = setup();
      key("keydown", "x");
      expect(result.current.isKeyPressed("x")).toBe(true);
      expect(result.current.isMoving).toBe(false);
      advance(300);
      expect(result.current.playerPosition).toEqual(START);
      key("keyup", "x");
      expect(result.current.isKeyPressed("x")).toBe(false);
    });

    it("forgets pressed keys when the window loses focus", () => {
      const { result } = setup();
      key("keydown", "w");
      key("keydown", "d");
      act(() => void window.dispatchEvent(new Event("blur")));
      expect(result.current.isKeyPressed("w")).toBe(false);
      expect(result.current.isKeyPressed("d")).toBe(false);
      expect(result.current.isMoving).toBe(false);
    });
  });

  describe("movement state", () => {
    it("exposes direction flags, position, and isMoving in movementState", () => {
      const { result } = setup();
      expect(result.current.movementState).toMatchObject({
        up: false,
        down: false,
        left: false,
        right: false,
        position: START,
        isMoving: false,
      });

      key("keydown", "d");
      expect(result.current.movementState).toMatchObject({
        right: true,
        isMoving: true,
      });
    });

    it("maps WASD and arrow keys to the same directions", () => {
      for (const [name, direction] of [
        ["w", "up"],
        ["ArrowUp", "up"],
        ["s", "down"],
        ["ArrowDown", "down"],
        ["a", "left"],
        ["ArrowLeft", "left"],
        ["d", "right"],
        ["ArrowRight", "right"],
      ] as const) {
        const { result, unmount } = setup();
        key("keydown", name);
        expect(result.current.movementState[direction]).toBe(true);
        unmount();
      }
    });

    it("does not move when disabled, even while keys are held", () => {
      const { result } = setup({ enabled: false });
      key("keydown", "d");
      advance(500);
      expect(result.current.playerPosition).toEqual(START);
      expect(result.current.isMoving).toBe(false);
    });
  });

  describe("direction and motion", () => {
    it("walks right on d and left on a", () => {
      const right = setup();
      key("keydown", "d");
      advance(400);
      expect(right.result.current.playerPosition.x).toBeGreaterThan(0);
      right.unmount();

      const left = setup();
      key("keydown", "a");
      advance(400);
      expect(left.result.current.playerPosition.x).toBeLessThan(0);
      left.unmount();
    });

    it("walks forward (negative y) on w and backward (positive y) on s", () => {
      const forward = setup();
      key("keydown", "w");
      advance(400);
      expect(forward.result.current.playerPosition.y).toBeLessThan(0);
      forward.unmount();

      const back = setup();
      key("keydown", "s");
      advance(400);
      expect(back.result.current.playerPosition.y).toBeGreaterThan(0);
      back.unmount();
    });

    it("reports velocity and speed while walking", () => {
      const { result } = setup();
      key("keydown", "d");
      advance(400);
      expect(result.current.velocity).toBeDefined();
      expect(result.current.speed).toBeDefined();
      expect(result.current.speed!).toBeGreaterThan(0);
    });
  });

  describe("speed overrides", () => {
    it("caps speed at maxSpeedOverride", () => {
      const { result } = setup({ maxSpeedOverride: 0.5 });
      key("keydown", "d");
      advance(1000);
      expect(result.current.speed!).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(result.current.playerPosition.x).toBeGreaterThan(0);
    });

    it("respects an explicit isRunning speed", () => {
      // Measure before the 300ms auto-run threshold so the walk case has
      // not already transitioned to running.
      const walk = setup();
      key("keydown", "d");
      advance(150);
      const walkSpeed = walk.result.current.speed!;
      walk.unmount();

      const run = setup({ isRunning: true });
      key("keydown", "d");
      advance(150);
      // Running should be noticeably faster than walking at the same instant.
      expect(run.result.current.speed!).toBeGreaterThan(walkSpeed);
    });
  });

  describe("arena bounds", () => {
    it("falls back to default bounds when bounds are invalid", () => {
      const { result } = setup({
        bounds: { worldWidthMeters: -4, worldDepthMeters: 0 },
      });
      key("keydown", "d");
      advance(2000);
      // Default arena is 10m x 7.5m; movement must stay inside it.
      expect(result.current.playerPosition.x).toBeLessThanOrEqual(5);
      expect(result.current.playerPosition.x).toBeGreaterThanOrEqual(-5);
      expect(result.current.playerPosition.y).toBeLessThanOrEqual(4);
      expect(result.current.playerPosition.y).toBeGreaterThanOrEqual(-4);
    });

    it("keeps the player inside custom bounds while walking", () => {
      const { result } = setup({
        bounds: { worldWidthMeters: 4, worldDepthMeters: 4 },
      });
      key("keydown", "d");
      advance(3000);
      expect(result.current.playerPosition.x).toBeLessThanOrEqual(2);
      expect(result.current.playerPosition.x).toBeGreaterThanOrEqual(-2);
    });
  });

  describe("moveBy and callbacks", () => {
    it("applies moveBy displacement and reports it via onPositionChange", () => {
      const onPositionChange = vi.fn();
      const { result } = setup({ onPositionChange });

      act(() => result.current.moveBy({ x: 0.4, y: -0.2 }));
      expect(result.current.playerPosition).toEqual({ x: 0.4, y: -0.2 });
      expect(onPositionChange).toHaveBeenCalledWith({ x: 0.4, y: -0.2 });

      // No further callback when the position does not change.
      act(() => result.current.moveBy({ x: 0, y: 0 }));
      expect(onPositionChange).toHaveBeenCalledTimes(1);
    });

    it("clamps moveBy to the arena", () => {
      const { result } = setup();
      act(() => result.current.moveBy({ x: 100, y: 100 }));
      expect(result.current.playerPosition.x).toBeLessThanOrEqual(4);
      expect(result.current.playerPosition.y).toBeLessThanOrEqual(4);
    });

    it("supports externally driven direction without keyboard listeners", () => {
      const { result } = setup({ listenToKeyboard: false });
      act(() => result.current.setMovementDirection("right", true));
      expect(result.current.movementState.right).toBe(true);
      act(() => result.current.releaseMovementKeys());
      expect(result.current.movementState.right).toBe(false);
    });
  });
});
