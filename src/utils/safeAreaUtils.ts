/**
 * Safe area utilities for handling notched devices
 * 
 * Provides CSS safe area inset helpers for iOS and Android devices
 * with notches, home indicators, and other screen intrusions.
 * 
 * @module utils/safeAreaUtils
 * @category UI Utilities
 * @korean 안전영역유틸리티
 */

import { SAFE_AREA_INSETS } from "../types/constants/ui";

/**
 * Safe area edge types
 * 
 * @category Safe Area
 * @korean 안전영역가장자리타입
 */
type SafeAreaEdge = "top" | "bottom" | "left" | "right";

/**
 * Get CSS safe area inset with fallback
 * Returns CSS `env()` with fallback to constant values
 * 
 * @param edge - Which edge to get inset for
 * @param fallback - Optional custom fallback value in pixels
 * @returns CSS string with env() and fallback
 * 
 * @example
 * ```typescript
 * getSafeAreaInset('top'); // "env(safe-area-inset-top, 44px)"
 * getSafeAreaInset('bottom', 20); // "env(safe-area-inset-bottom, 20px)"
 * ```
 * 
 * @korean 안전영역삽입얻기
 */
function getSafeAreaInset(
  edge: SafeAreaEdge,
  fallback?: number
): string {
  const defaultFallback =
    edge === "top"
      ? SAFE_AREA_INSETS.TOP
      : edge === "bottom"
      ? SAFE_AREA_INSETS.BOTTOM
      : edge === "left"
      ? SAFE_AREA_INSETS.LEFT
      : SAFE_AREA_INSETS.RIGHT;

  const fallbackValue = fallback ?? defaultFallback;
  return `env(safe-area-inset-${edge}, ${fallbackValue}px)`;
}

/**
 * Get safe area padding for a container
 * Returns CSS padding object with safe area support
 * 
 * @param edges - Which edges to apply safe area padding
 * @param additionalPadding - Additional padding to add (in pixels)
 * @returns CSS padding object
 * 
 * @example
 * ```typescript
 * getSafeAreaPadding(['top', 'bottom'], 16);
 * // {
 * //   paddingTop: "max(16px, env(safe-area-inset-top))",
 * //   paddingBottom: "max(16px, env(safe-area-inset-bottom))"
 * // }
 * ```
 * 
 * @korean 안전영역패딩얻기
 */
export function getSafeAreaPadding(
  edges: readonly SafeAreaEdge[],
  additionalPadding = 0
): Partial<Record<`padding${Capitalize<SafeAreaEdge>}`, string>> {
  const result: Partial<Record<`padding${Capitalize<SafeAreaEdge>}`, string>> =
    {};

  for (const edge of edges) {
    const capitalizedEdge =
      (edge.charAt(0).toUpperCase() + edge.slice(1)) as Capitalize<SafeAreaEdge>;
    const key = `padding${capitalizedEdge}` as const;

    result[key] = `max(${additionalPadding}px, ${getSafeAreaInset(edge)})`;
  }

  return result;
}

