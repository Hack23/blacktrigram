/**
 * Tests for FPSMonitor component
 *
 * Behavioral tests driving the captured useFrame callback with a mocked
 * performance.now(), plus unit tests for the pure threshold/level/color
 * helpers. (Previous version only asserted a <canvas> exists.)
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

vi.mock("../../../../shared/base/useKoreanTheme", () => ({
  useKoreanTheme: () => ({
    colors: { ACCENT_GOLD: 0x00ff00, PRIMARY_RED: 0xff0000 },
    fontFamily: { KOREAN: "monospace" },
  }),
}));

import { resetFrameCallbacks, runFrames } from "../../../../../test/r3fTestHarness";
import {
  FPSMonitor,
  getFPSColorHex,
  getFPSLevel,
  getFPSStatusLabel,
  normalizeFPSThresholds,
} from "./FPSMonitor";

describe("FPS helpers (pure)", () => {
  it("classifies levels at the boundaries", () => {
    expect(getFPSLevel(120)).toBe("excellent");
    expect(getFPSLevel(60)).toBe("excellent");
    expect(getFPSLevel(59)).toBe("warning");
    expect(getFPSLevel(50)).toBe("warning");
    expect(getFPSLevel(49)).toBe("poor");
    expect(getFPSLevel(30)).toBe("poor");
    expect(getFPSLevel(29)).toBe("critical");
    expect(getFPSLevel(0)).toBe("critical");
  });

  it("treats non-finite/negative fps as critical instead of NaN comparisons", () => {
    expect(getFPSLevel(Number.NaN)).toBe("critical");
    expect(getFPSLevel(-5)).toBe("critical");
    expect(getFPSLevel(Number.POSITIVE_INFINITY)).toBe("critical");
  });

  it("honors custom thresholds", () => {
    expect(getFPSLevel(45, 45, 25)).toBe("warning");
    expect(getFPSLevel(44, 45, 25)).toBe("poor");
    expect(getFPSLevel(24, 45, 25)).toBe("critical");
  });

  it("labels every level bilingually", () => {
    expect(getFPSStatusLabel("excellent")).toBe("우수 | Excellent");
    expect(getFPSStatusLabel("warning")).toBe("경고 | Warning");
    expect(getFPSStatusLabel("poor")).toBe("저하 | Poor");
    expect(getFPSStatusLabel("critical")).toBe("심각 | Critical");
  });

  it("maps levels to colors (theme colors for excellent/critical)", () => {
    expect(getFPSColorHex(60, 50, 30, 0x00ff00, 0xff0000)).toBe("#00ff00");
    expect(getFPSColorHex(55, 50, 30, 0x00ff00, 0xff0000)).toBe("#ffff00");
    expect(getFPSColorHex(40, 50, 30, 0x00ff00, 0xff0000)).toBe("#ff8800");
    expect(getFPSColorHex(10, 50, 30, 0x00ff00, 0xff0000)).toBe("#ff0000");
    // Small theme values are zero-padded to 6 hex digits.
    expect(getFPSColorHex(10, 50, 30, 0, 0x0000ff)).toBe("#0000ff");
  });

  it("normalizes degenerate thresholds so the poor band stays reachable", () => {
    expect(normalizeFPSThresholds()).toEqual({ warning: 50, critical: 30 });
    expect(normalizeFPSThresholds(20, 30)).toEqual({ warning: 50, critical: 30 });
    expect(normalizeFPSThresholds(30, 30).warning).toBeGreaterThan(30);
    expect(normalizeFPSThresholds(Number.NaN, Number.NaN)).toEqual({
      warning: 50,
      critical: 30,
    });
    expect(normalizeFPSThresholds(80, 60)).toEqual({ warning: 80, critical: 60 });
    expect(normalizeFPSThresholds(undefined, -10)).toEqual({
      warning: 50,
      critical: 30,
    });
  });
});

describe("FPSMonitor (behavioral)", () => {
  let now = 1000;
  let nowSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetFrameCallbacks();
    // Start well past 0 so the 3s onFPSDrop throttle (last-warning init 0)
    // does not suppress the first warning.
    now = 10_000;
    nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now);
  });

  afterEach(() => {
    cleanup();
    nowSpy.mockRestore();
  });

  /** Drive `frames` frames within the current 1s window, then close it. */
  const driveWindow = (frames: number) => {
    act(() => {
      for (let i = 0; i < frames - 1; i++) runFrames();
    });
    now += 1000;
    act(() => runFrames());
  };

  it("renders the initial 60fps excellent state", () => {
    render(<FPSMonitor />);
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("FPS: 60");
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("우수 | Excellent");
  });

  it("renders nothing when disabled and ignores frames", () => {
    const onFPSDrop = vi.fn();
    render(<FPSMonitor enabled={false} onFPSDrop={onFPSDrop} />);
    expect(screen.queryByTestId("fps-monitor")).not.toBeInTheDocument();
    driveWindow(10);
    expect(onFPSDrop).not.toHaveBeenCalled();
  });

  it("updates the displayed FPS after each 1s window", () => {
    render(<FPSMonitor />);
    driveWindow(45);
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("FPS: 45");
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("저하 | Poor");

    driveWindow(55);
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("FPS: 55");
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("경고 | Warning");
  });

  it("does not recompute FPS mid-window", () => {
    render(<FPSMonitor />);
    act(() => {
      for (let i = 0; i < 30; i++) runFrames();
    });
    // Still inside the first second: initial value remains.
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("FPS: 60");
    now += 1000;
    act(() => runFrames());
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("FPS: 31");
  });

  it("calls onFPSDrop throttled to once per 3 seconds when below warning", () => {
    const onFPSDrop = vi.fn();
    render(<FPSMonitor onFPSDrop={onFPSDrop} />);

    driveWindow(20); // t≈11000: below warning → callback
    expect(onFPSDrop).toHaveBeenCalledTimes(1);
    expect(onFPSDrop).toHaveBeenCalledWith(20);

    driveWindow(20); // t≈12000: within 3s throttle window → no callback
    expect(onFPSDrop).toHaveBeenCalledTimes(1);

    driveWindow(20); // t≈13000: still throttled
    expect(onFPSDrop).toHaveBeenCalledTimes(1);

    driveWindow(20); // t≈14000: 3s since last warning → callback again
    expect(onFPSDrop).toHaveBeenCalledTimes(2);
  });

  it("does not call onFPSDrop at healthy frame rates", () => {
    const onFPSDrop = vi.fn();
    render(<FPSMonitor onFPSDrop={onFPSDrop} />);
    driveWindow(60);
    driveWindow(70);
    expect(onFPSDrop).not.toHaveBeenCalled();
  });

  it("shows critical styling below the critical threshold", () => {
    render(<FPSMonitor />);
    driveWindow(10);
    const el = screen.getByTestId("fps-monitor");
    expect(el).toHaveTextContent("심각 | Critical");
    expect(el.style.border).toContain("255, 0, 0");
  });

  it("applies custom top/right positioning", () => {
    render(<FPSMonitor top={42} right={77} />);
    const el = screen.getByTestId("fps-monitor");
    expect(el.style.top).toBe("42px");
    expect(el.style.right).toBe("77px");
  });

  it("survives degenerate threshold props", () => {
    render(
      <FPSMonitor warningThreshold={10} criticalThreshold={30} />,
    );
    expect(screen.getByTestId("fps-monitor")).toBeInTheDocument();
    driveWindow(40);
    // Normalized: warning=50, critical=30 → 40fps is "poor", not critical.
    expect(screen.getByTestId("fps-monitor")).toHaveTextContent("저하 | Poor");
  });
});
