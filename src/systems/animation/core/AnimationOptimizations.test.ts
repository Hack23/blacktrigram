/**
 * Tests for the animation performance monitor.
 *
 * The module formerly exported a quantized keyframe cache
 * (`precomputeAnimation`) that playback never read; it was removed as
 * dead code (playback caches prepared tracks in SkeletalPosePlayback).
 * These tests pin the remaining frame-time monitor used by
 * useSkeletalAnimation and the debug overlay.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { performanceMonitor } from "./AnimationOptimizations";

describe("Animation Performance Monitor", () => {
  beforeEach(() => {
    performanceMonitor.reset();
  });

  it("reports zeroed metrics before any frame is recorded", () => {
    expect(performanceMonitor.getMetrics()).toEqual({
      avgFrameTime: 0,
      maxFrameTime: 0,
      minFrameTime: 0,
      frameCount: 0,
    });
  });

  it("records frame times", () => {
    performanceMonitor.recordFrame(10);
    performanceMonitor.recordFrame(12);
    performanceMonitor.recordFrame(11);

    const metrics = performanceMonitor.getMetrics();

    expect(metrics.frameCount).toBe(3);
    expect(metrics.avgFrameTime).toBeCloseTo(11, 1);
    expect(metrics.maxFrameTime).toBe(12);
    expect(metrics.minFrameTime).toBe(10);
  });

  it("limits the sample window to the most recent 120 frames", () => {
    for (let i = 0; i < 150; i++) {
      performanceMonitor.recordFrame(10);
    }
    // Distinct late samples prove old frames were evicted, not just capped.
    performanceMonitor.recordFrame(20);

    const metrics = performanceMonitor.getMetrics();

    expect(metrics.frameCount).toBe(120);
    expect(metrics.maxFrameTime).toBe(20);
  });

  it("resets all recorded frames", () => {
    performanceMonitor.recordFrame(10);
    performanceMonitor.recordFrame(20);

    performanceMonitor.reset();

    const metrics = performanceMonitor.getMetrics();
    expect(metrics.frameCount).toBe(0);
    expect(metrics.avgFrameTime).toBe(0);
    expect(metrics.maxFrameTime).toBe(0);
  });
});
