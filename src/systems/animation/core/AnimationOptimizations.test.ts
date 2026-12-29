/**
 * Tests for Animation Optimizations
 */

import { ThreeObjectPools } from "@/utils/threeObjectPool";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  performanceMonitor,
} from "./AnimationOptimizations";

describe("Animation Optimizations", () => {
  beforeEach(() => {
    ThreeObjectPools.clearAll();
    performanceMonitor.reset();
  });

  afterEach(() => {
    ThreeObjectPools.clearAll();
  });

  describe("AnimationPerformanceMonitor", () => {
    it("should record frame times", () => {
      performanceMonitor.recordFrame(10);
      performanceMonitor.recordFrame(12);
      performanceMonitor.recordFrame(11);

      const metrics = performanceMonitor.getMetrics();

      expect(metrics.frameCount).toBe(3);
      expect(metrics.avgFrameTime).toBeCloseTo(11, 1);
      expect(metrics.maxFrameTime).toBe(12);
      expect(metrics.minFrameTime).toBe(10);
    });

    it("should track cache hit rate", () => {
      performanceMonitor.recordCacheHit();
      performanceMonitor.recordCacheHit();
      performanceMonitor.recordCacheMiss();

      const metrics = performanceMonitor.getMetrics();

      expect(metrics.cacheHitRate).toBeCloseTo(0.667, 2); // 2/3
    });

    it("should limit sample size", () => {
      // Record more than maxSamples (120)
      for (let i = 0; i < 150; i++) {
        performanceMonitor.recordFrame(10);
      }

      const metrics = performanceMonitor.getMetrics();

      expect(metrics.frameCount).toBe(120); // Capped at maxSamples
    });

    it("should reset metrics", () => {
      performanceMonitor.recordFrame(10);
      performanceMonitor.recordCacheHit();

      performanceMonitor.reset();

      const metrics = performanceMonitor.getMetrics();

      expect(metrics.frameCount).toBe(0);
      expect(metrics.cacheHitRate).toBe(0);
    });
  });

});
