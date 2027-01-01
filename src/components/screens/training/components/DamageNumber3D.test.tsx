/**
 * DamageNumber3D tests
 *
 * Behavioral tests driving the captured useFrame callback with a mocked
 * performance.now(), plus unit tests for the pure style/animation helpers.
 * (Previous version only asserted a <canvas> exists 26 times.)
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

import { resetFrameCallbacks, runFrames } from "../../../../test/r3fTestHarness";
import {
  computeDamageAnimation,
  DamageNumber3D,
  getDamageNumberStyle,
  sanitizeDamageDuration,
} from "./DamageNumber3D";

describe("DamageNumber3D helpers (pure)", () => {
  it("maps each hit type to its color/font/scale", () => {
    expect(getDamageNumberStyle("critical")).toEqual({
      color: "#ff0000",
      fontSize: "32px",
      scale: 1.2,
    });
    expect(getDamageNumberStyle("perfect")).toEqual({
      color: "#ffd700",
      fontSize: "28px",
      scale: 1,
    });
    expect(getDamageNumberStyle("normal")).toEqual({
      color: "#ffffff",
      fontSize: "24px",
      scale: 1,
    });
    // Unknown types from untyped callers fall back to normal styling.
    expect(getDamageNumberStyle("glancing" as never).color).toBe("#ffffff");
  });

  it("sanitizes invalid durations to the 1.5s default", () => {
    expect(sanitizeDamageDuration()).toBe(1.5);
    expect(sanitizeDamageDuration(2)).toBe(2);
    expect(sanitizeDamageDuration(0)).toBe(1.5);
    expect(sanitizeDamageDuration(-1)).toBe(1.5);
    expect(sanitizeDamageDuration(Number.NaN)).toBe(1.5);
    expect(sanitizeDamageDuration(Number.POSITIVE_INFINITY)).toBe(1.5);
  });

  it("computes clamped progress/offset/opacity over time", () => {
    expect(computeDamageAnimation(0, 2)).toEqual({
      progress: 0,
      yOffsetPx: 0,
      opacity: 1,
      completed: false,
    });
    const mid = computeDamageAnimation(1, 2);
    expect(mid.progress).toBe(0.5);
    expect(mid.yOffsetPx).toBe(22.5);
    expect(mid.opacity).toBe(0.5);
    expect(mid.completed).toBe(false);

    const end = computeDamageAnimation(99, 2);
    expect(end.progress).toBe(1);
    expect(end.opacity).toBe(0);
    expect(end.completed).toBe(true);
  });

  it("treats negative/NaN elapsed as 0 instead of negative progress", () => {
    expect(computeDamageAnimation(-5, 2).progress).toBe(0);
    expect(computeDamageAnimation(Number.NaN, 2).progress).toBe(0);
  });

  it("does not insta-complete for duration=0 (falls back to default)", () => {
    expect(computeDamageAnimation(0.1, 0).completed).toBe(false);
    expect(computeDamageAnimation(1.5, 0).completed).toBe(true);
  });
});

describe("DamageNumber3D (behavioral)", () => {
  let now = 5000;
  let nowSpy: ReturnType<typeof vi.spyOn>;
  const onComplete = vi.fn();

  beforeEach(() => {
    resetFrameCallbacks();
    onComplete.mockClear();
    now = 5000;
    nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now);
  });

  afterEach(() => {
    cleanup();
    nowSpy.mockRestore();
  });

  const advance = (ms: number) => {
    now += ms;
    act(() => runFrames());
  };

  it("renders damage text with per-type styling", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={150} type="critical" onComplete={onComplete} />,
    );
    const el = screen.getByTestId("damage-number-3d");
    expect(el).toHaveTextContent("-150");
    expect(el.style.color).toBe("rgb(255, 0, 0)");
    expect(el.style.fontSize).toBe("32px");
    expect(el.style.transform).toContain("scale(1.2)");
  });

  it("rounds fractional damage for display", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={123.45} type="normal" onComplete={onComplete} />,
    );
    expect(screen.getByTestId("damage-number-3d")).toHaveTextContent("-123");
  });

  it("floats up and fades over the duration, preserving critical scale", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={10} type="critical" onComplete={onComplete} duration={2} />,
    );
    const el = screen.getByTestId("damage-number-3d");

    act(() => runFrames()); // first frame: starts the clock, progress 0
    advance(1000); // halfway
    expect(el.style.transform).toContain("translateY(-22.5px)");
    expect(el.style.transform).toContain("scale(1.2)"); // scale preserved (bug fix)
    expect(Number(el.style.opacity)).toBeCloseTo(0.5);

    advance(500); // 75% — not complete yet
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("calls onComplete exactly once when the animation finishes", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={10} type="normal" onComplete={onComplete} duration={1} />,
    );
    act(() => runFrames());
    advance(1000);
    expect(onComplete).toHaveBeenCalledTimes(1);

    advance(1000);
    advance(1000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("duration=0 falls back to the default instead of completing instantly", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={10} type="normal" onComplete={onComplete} duration={0} />,
    );
    act(() => runFrames());
    advance(100);
    expect(onComplete).not.toHaveBeenCalled();
    advance(1400); // total 1.5s default
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("does not call onComplete before the first frame runs", () => {
    render(
      <DamageNumber3D position={[0, 0, 0]} damage={10} type="perfect" onComplete={onComplete} />,
    );
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByTestId("damage-number-3d").style.color).toBe(
      "rgb(255, 215, 0)",
    );
  });
});
