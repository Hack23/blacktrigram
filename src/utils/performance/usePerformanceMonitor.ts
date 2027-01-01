/**
 * React hook for Three.js performance monitoring
 * 
 * Integrates PerformanceMonitor with useFrame for real-time FPS tracking
 */

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PerformanceMonitor, PerformanceMetrics, PerformanceThresholds } from './PerformanceMonitor';

interface UsePerformanceMonitorOptions {
  readonly enabled?: boolean;
  readonly thresholds?: Partial<PerformanceThresholds>;
  readonly updateInterval?: number; // Update interval in ms for React state
}

interface PerformanceMonitorState {
  readonly metrics: PerformanceMetrics;
  readonly isGood: boolean;
  readonly warnings: readonly string[];
}

/**
 * Hook for monitoring Three.js performance in real-time
 * 
 * @param options Configuration options
 * @returns Current performance state
 * 
 * @example
 * ```tsx
 * function CombatScene() {
 *   const { metrics, isGood, warnings } = usePerformanceMonitor({
 *     enabled: import.meta.env.DEV,
 *     thresholds: { minAcceptableFps: 55 }
 *   });
 * 
 *   return (
 *     <>
 *       {import.meta.env.DEV && (
 *         <Html position={[0, 5, 0]}>
 *           <div>FPS: {metrics.fps.toFixed(1)}</div>
 *         </Html>
 *       )}
 *       {/＊ 3D content ＊/}
 *     </>
 *   );
 * }
 * ```
 */
export function usePerformanceMonitor(
  options: UsePerformanceMonitorOptions = {}
): PerformanceMonitorState {
  const { enabled = true, thresholds, updateInterval = 1000 } = options;

  const gl = useThree((state) => state.gl);

  // A negative/NaN interval previously made `now - last >= interval` always
  // true, forcing a React state update on every frame. Fall back to 1s.
  const safeUpdateInterval =
    Number.isFinite(updateInterval) && updateInterval >= 0
      ? updateInterval
      : 1000;

  // Stabilize the monitor by threshold *content*, not object identity:
  // callers commonly pass an inline `{ minAcceptableFps: 55 }` literal,
  // which previously recreated the monitor (discarding all samples) on
  // every render.
  const thresholdsKey = thresholds ? JSON.stringify(thresholds) : "";
  const monitor = useMemo(
    () => new PerformanceMonitor(thresholds),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by serialized content
    [thresholdsKey]
  );

  const [state, setState] = useState<PerformanceMonitorState>(() => ({
    metrics: monitor.getMetrics(gl),
    isGood: monitor.isPerformanceGood(),
    warnings: monitor.getWarnings(),
  }));

  const lastUpdateRef = useRef(0);

  // Update performance monitor every frame
  useFrame(() => {
    if (!enabled) return;

    monitor.update(gl);

    // Update React state at specified interval
    const now = performance.now();
    if (now - lastUpdateRef.current >= safeUpdateInterval) {
      lastUpdateRef.current = now;

      setState({
        metrics: monitor.getMetrics(gl),
        isGood: monitor.isPerformanceGood(),
        warnings: monitor.getWarnings(),
      });
    }
  });

  // Refresh the exposed state when the monitor itself is recreated
  // (thresholds changed), instead of showing stale-threshold metrics
  // until the next interval tick.
  useEffect(() => {
    setState({
      metrics: monitor.getMetrics(gl),
      isGood: monitor.isPerformanceGood(),
      warnings: monitor.getWarnings(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- gl is stable for the canvas lifetime
  }, [monitor]);

  // Reset monitor on unmount or when replaced
  useEffect(() => {
    return () => {
      monitor.reset();
    };
  }, [monitor]);

  return state;
}

export default usePerformanceMonitor;
