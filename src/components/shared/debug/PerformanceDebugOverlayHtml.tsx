/**
 * Performance Debug Overlay
 *
 * Shows real-time animation performance metrics in development mode.
 * Displays frame times and object pool status.
 *
 * Only visible in development mode.
 *
 * @module components/shared/debug/PerformanceDebugOverlayHtml
 * @category Debug
 * @korean 성능디버그오버레이
 */

import React, { useEffect, useState } from "react";
import { performanceMonitor } from "../../../systems/animation";
import { ThreeObjectPools } from "../../../utils/threeObjectPool";
import { KOREAN_COLORS } from "@/types/constants";
import { hexToRgbaString, hexColorToCSS } from "../../../utils/colorUtils";
import { t } from "../../../localization";

/**
 * Performance metrics interface
 * @korean 성능지표
 */
interface PerformanceMetrics {
  avgFrameTime: number;
  maxFrameTime: number;
}

/**
 * Pool status interface
 * @korean 풀상태
 */
interface PoolStatus {
  euler: number;
  vector3: number;
  matrix4: number;
  quaternion: number;
}

/**
 * Performance Debug Overlay Component
 *
 * Shows real-time animation performance metrics:
 * - Average/max frame times
 * - Object pool utilization
 *
 * Only renders in development mode.
 *
 * Optimized with React.memo for 60fps performance:
 * - Memoized to prevent parent re-renders from affecting it
 * - Internal state updates only via interval
 *
 * @returns Performance overlay or null in production
 * @korean 성능디버그오버레이컴포넌트
 */
export const PerformanceDebugOverlayHtml = React.memo(() => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    avgFrameTime: 0,
    maxFrameTime: 0,
  });
  const [pools, setPools] = useState<PoolStatus>({
    euler: 0,
    vector3: 0,
    matrix4: 0,
    quaternion: 0,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const newMetrics = performanceMonitor.getMetrics();
      setMetrics({
        avgFrameTime: newMetrics.avgFrameTime,
        maxFrameTime: newMetrics.maxFrameTime,
      });
      setPools(ThreeObjectPools.getStatus());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  if (import.meta.env.PROD) {
    return null;
  }

  const frameTimeColor =
    metrics.avgFrameTime < 5
      ? hexColorToCSS(KOREAN_COLORS.POSITIVE_GREEN) // Green: Target met
      : metrics.avgFrameTime < 8
        ? hexColorToCSS(KOREAN_COLORS.WARNING_YELLOW) // Yellow: Warning
        : hexColorToCSS(KOREAN_COLORS.ACCENT_RED); // Red: Critical

  const poolColor = (available: number, threshold: number) =>
    available > threshold
      ? hexColorToCSS(KOREAN_COLORS.POSITIVE_GREEN)
      : hexColorToCSS(KOREAN_COLORS.WARNING_YELLOW);

  return (
    <div
      style={{
        position: "fixed",
        top: 10,
        right: 10,
        background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.85),
        color: hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN),
        padding: "12px",
        fontFamily: "monospace",
        fontSize: "11px",
        lineHeight: "1.4",
        zIndex: 9999,
        border: `1px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
        borderRadius: "4px",
        minWidth: "200px",
        userSelect: "none",
        pointerEvents: "none",
      }}
      data-testid="performance-debug-overlay"
    >
      <div
        style={{
          fontWeight: "bold",
          marginBottom: "8px",
          color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
        }}
      >
        🎯 {t("debug.animationPerformance")}
      </div>
      <div
        style={{
          borderBottom: `1px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
          marginBottom: "6px",
        }}
      />

      {/* Frame Times */}
      <div style={{ marginBottom: "4px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Avg Frame:{" "}
        </span>
        <span style={{ color: frameTimeColor, fontWeight: "bold" }}>
          {metrics.avgFrameTime.toFixed(2)}ms
        </span>
        <span
          style={{
            color: hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_LIGHT),
            fontSize: "9px",
            marginLeft: "4px",
          }}
        >
          {t("debug.target")}
        </span>
      </div>
      <div style={{ marginBottom: "6px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Max Frame:{" "}
        </span>
        <span style={{ color: frameTimeColor }}>
          {metrics.maxFrameTime.toFixed(2)}ms
        </span>
      </div>

      <div
        style={{
          borderBottom: `1px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
          marginBottom: "6px",
        }}
      />

      {/* Object Pools */}
      <div
        style={{
          fontSize: "10px",
          color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY),
          marginBottom: "4px",
        }}
      >
        {t("debug.objectPools")}
      </div>
      <div style={{ marginBottom: "2px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Euler:{" "}
        </span>
        <span style={{ color: poolColor(pools.euler, 100) }}>
          {pools.euler}
        </span>
      </div>
      <div style={{ marginBottom: "2px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Vector3:{" "}
        </span>
        <span style={{ color: poolColor(pools.vector3, 100) }}>
          {pools.vector3}
        </span>
      </div>
      <div style={{ marginBottom: "2px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Matrix4:{" "}
        </span>
        <span style={{ color: poolColor(pools.matrix4, 50) }}>
          {pools.matrix4}
        </span>
      </div>
      <div style={{ marginBottom: "2px" }}>
        <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          Quaternion:{" "}
        </span>
        <span style={{ color: poolColor(pools.quaternion, 50) }}>
          {pools.quaternion}
        </span>
      </div>

      {/* Performance Status */}
      <div
        style={{
          borderTop: `1px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
          marginTop: "8px",
          paddingTop: "6px",
        }}
      >
        <div style={{ fontSize: "10px" }}>
          <span style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
            Status:{" "}
          </span>
          {metrics.avgFrameTime < 5 ? (
            <span
              style={{
                color: hexColorToCSS(KOREAN_COLORS.POSITIVE_GREEN),
                fontWeight: "bold",
              }}
            >
              ✓ {t("debug.optimal")}
            </span>
          ) : metrics.avgFrameTime < 8 ? (
            <span
              style={{ color: hexColorToCSS(KOREAN_COLORS.WARNING_YELLOW) }}
            >
              ⚠ {t("debug.good")}
            </span>
          ) : (
            <span style={{ color: hexColorToCSS(KOREAN_COLORS.ACCENT_RED) }}>
              ✗ {t("debug.needsOptimization")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

PerformanceDebugOverlayHtml.displayName = "PerformanceDebugOverlayHtml";
