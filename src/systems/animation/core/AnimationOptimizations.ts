/**
 * Animation performance monitoring.
 *
 * This module used to also own a quantized keyframe cache
 * (`precomputeAnimation` / `interpolateKeyframeCached`) that App
 * precomputed for every registered animation at startup. Playback has
 * since moved to `SkeletalPosePlayback`, which caches prepared authored
 * tracks per clip in a WeakMap — nothing ever read the quantized cache,
 * so the startup precompute only burned time/memory and the overlay's
 * cache-hit metrics permanently read 0. The dead cache path was removed;
 * what remains is the frame-time monitor consumed by
 * `useSkeletalAnimation` (recording) and the debug overlay (display).
 *
 * @module systems/animation/AnimationOptimizations
 * @category Animation System
 * @korean 애니메이션최적화
 */

/**
 * Animation performance metrics
 *
 * @korean 애니메이션성능지표
 */
interface AnimationPerformanceMetrics {
  /** Average frame time (ms) */
  avgFrameTime: number;
  /** Maximum frame time (ms) */
  maxFrameTime: number;
  /** Minimum frame time (ms) */
  minFrameTime: number;
  /** Number of frames measured */
  frameCount: number;
}

/**
 * Performance monitor for animation system
 *
 * @korean 성능모니터
 */
class AnimationPerformanceMonitor {
  private frameTimes: number[] = [];
  private readonly maxSamples = 120; // 2 seconds at 60fps

  /**
   * Record frame time
   * @param time - Frame time in milliseconds
   */
  recordFrame(time: number): void {
    this.frameTimes.push(time);
    if (this.frameTimes.length > this.maxSamples) {
      this.frameTimes.shift();
    }
  }

  /**
   * Get current metrics
   */
  getMetrics(): AnimationPerformanceMetrics {
    if (this.frameTimes.length === 0) {
      return {
        avgFrameTime: 0,
        maxFrameTime: 0,
        minFrameTime: 0,
        frameCount: 0,
      };
    }

    const avgFrameTime =
      this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const maxFrameTime = Math.max(...this.frameTimes);
    const minFrameTime = Math.min(...this.frameTimes);

    return {
      avgFrameTime,
      maxFrameTime,
      minFrameTime,
      frameCount: this.frameTimes.length,
    };
  }

  /**
   * Reset metrics
   */
  reset(): void {
    this.frameTimes = [];
  }
}

/**
 * Global performance monitor instance
 *
 * @korean 전역성능모니터
 */
export const performanceMonitor = new AnimationPerformanceMonitor();
