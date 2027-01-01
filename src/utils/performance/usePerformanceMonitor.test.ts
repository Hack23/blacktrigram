/**
 * Tests for usePerformanceMonitor hook
 *
 * Mocks @react-three/fiber (capturing the useFrame callback) and
 * PerformanceMonitor (counting instances) to verify:
 * - initial state comes from the monitor
 * - frame updates are throttled by updateInterval (and sanitized)
 * - `enabled: false` stops all frame work
 * - inline threshold objects don't recreate the monitor every render
 * - changing thresholds recreates the monitor and refreshes state
 * - unmount resets the monitor
 */

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// ---- Mock PerformanceMonitor ----
const monitorInstances: Array<{
  thresholds: unknown;
  update: ReturnType<typeof vi.fn>;
  reset: ReturnType<typeof vi.fn>;
  getMetrics: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("./PerformanceMonitor", () => {
  class FakePerformanceMonitor {
    thresholds: unknown;
    update = vi.fn();
    reset = vi.fn();
    getMetrics = vi.fn(() => ({ fps: 60, avgFps: 59, frameTime: 16 }));
    isPerformanceGood = vi.fn(() => true);
    getWarnings = vi.fn(() => [] as string[]);

    constructor(thresholds?: unknown) {
      this.thresholds = thresholds;
      monitorInstances.push(this);
    }
  }
  return { PerformanceMonitor: FakePerformanceMonitor };
});

// ---- Mock @react-three/fiber ----
let frameCallback: (() => void) | null = null;
const fakeGl = { kind: "fake-gl" };

vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: () => void) => {
    frameCallback = callback;
  },
  useThree: (selector: (state: { gl: unknown }) => unknown) =>
    selector({ gl: fakeGl }),
}));

import { usePerformanceMonitor } from "./usePerformanceMonitor";

const runFrame = () => {
  act(() => {
    frameCallback?.();
  });
};

describe("usePerformanceMonitor", () => {
  beforeEach(() => {
    monitorInstances.length = 0;
    frameCallback = null;
    vi.spyOn(performance, "now").mockReturnValue(10_000);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exposes initial metrics from the monitor", () => {
    const { result } = renderHook(() => usePerformanceMonitor());
    expect(result.current.metrics).toMatchObject({ fps: 60, avgFps: 59 });
    expect(result.current.isGood).toBe(true);
    expect(result.current.warnings).toEqual([]);
    expect(monitorInstances).toHaveLength(1);
  });

  it("updates the monitor every frame but syncs state only after the interval", () => {
    const { result } = renderHook(() =>
      usePerformanceMonitor({ updateInterval: 1000 }),
    );
    const monitor = monitorInstances[0];

    // Mount reads metrics twice: useState initializer + refresh effect.
    expect(monitor.getMetrics).toHaveBeenCalledTimes(2);

    vi.mocked(performance.now).mockReturnValue(500);
    runFrame();
    expect(monitor.update).toHaveBeenCalledTimes(1);
    expect(monitor.update).toHaveBeenCalledWith(fakeGl);
    expect(monitor.getMetrics).toHaveBeenCalledTimes(2); // not yet synced

    vi.mocked(performance.now).mockReturnValue(2_000);
    runFrame();
    expect(monitor.update).toHaveBeenCalledTimes(2);
    expect(monitor.getMetrics).toHaveBeenCalledTimes(3); // synced after interval
    expect(result.current.metrics).toMatchObject({ fps: 60 });
  });

  it("does no per-frame work when disabled", () => {
    renderHook(() => usePerformanceMonitor({ enabled: false }));
    runFrame();
    runFrame();
    expect(monitorInstances[0].update).not.toHaveBeenCalled();
  });

  it("does not recreate the monitor for inline threshold objects with equal content", () => {
    const { rerender } = renderHook(() =>
      usePerformanceMonitor({ thresholds: { minAcceptableFps: 55 } }),
    );
    rerender();
    rerender();
    expect(monitorInstances).toHaveLength(1);
  });

  it("recreates the monitor and resets the old one when thresholds change", () => {
    const { rerender } = renderHook(
      ({ minFps }: { minFps: number }) =>
        usePerformanceMonitor({ thresholds: { minAcceptableFps: minFps } }),
      { initialProps: { minFps: 55 } },
    );
    rerender({ minFps: 30 });
    expect(monitorInstances).toHaveLength(2);
    expect(monitorInstances[0].reset).toHaveBeenCalled();
    expect(monitorInstances[1].thresholds).toEqual({ minAcceptableFps: 30 });
  });

  it("falls back to a 1000ms interval for negative/NaN intervals", () => {
    renderHook(() => usePerformanceMonitor({ updateInterval: -50 }));
    const monitor = monitorInstances[0];
    runFrame();
    // lastUpdateRef starts at 0 and now=10000 ≥ 1000 → one sync (2 mount reads + 1 sync).
    expect(monitor.getMetrics).toHaveBeenCalledTimes(3);

    monitor.getMetrics.mockClear();
    vi.mocked(performance.now).mockReturnValue(10_500);
    runFrame();
    // 500ms < fallback 1000ms → no sync (buggy code synced every frame).
    expect(monitor.getMetrics).not.toHaveBeenCalled();
  });

  it("resets the monitor on unmount", () => {
    const { unmount } = renderHook(() => usePerformanceMonitor());
    unmount();
    expect(monitorInstances[0].reset).toHaveBeenCalledTimes(1);
  });
});
