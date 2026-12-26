/**
 * Html Overlay Positioning Helpers for Three.js
 *
 * Provides utilities for positioning Html overlays from @react-three/drei
 * with bounds checking, z-index management, and Korean text measurement.
 *
 * Fixes:
 * - Z-fighting between Html overlays and 3D elements
 * - Text clipping at screen edges
 * - Inconsistent overlay positioning
 * - Performance issues with many overlays
 *
 * @module utils/htmlOverlayHelpers
 * @category Utilities
 * @korean HTML오버레이헬퍼
 */

// Note: Using Z_INDEX from LayoutTypes which is designed for Three.js Html overlays.
// This is distinct from the legacy Z_INDEX in ui.ts which is for traditional DOM elements.
import { Z_INDEX, type ZIndexValue } from "../types/LayoutTypes";
import type {
  HtmlOverlayLayer,
  HtmlOverlayStyle,
} from "../types/HtmlOverlayTypes";

/**
 * Get z-index value for Html overlay layer
 *
 * Maps layer names to Z_INDEX constants for consistent stacking order.
 * Prevents z-fighting by maintaining clear hierarchy.
 *
 * @param layer - Html overlay layer category
 * @param offset - Optional offset to add to base z-index (default: 0)
 * @returns Z-index value for the layer
 *
 * @example
 * ```typescript
 * const zIndex = getZIndexForLayer('hud'); // Returns 40
 * const zIndexWithOffset = getZIndexForLayer('hud', 5); // Returns 45
 * ```
 *
 * @category Html Overlay Helpers
 * @korean Z인덱스가져오기
 */
function getZIndexForLayer(
  layer: HtmlOverlayLayer,
  offset: number = 0,
): ZIndexValue {
  const layerMap: Record<HtmlOverlayLayer, ZIndexValue> = {
    background: Z_INDEX.BACKGROUND,
    arena: Z_INDEX.ARENA,
    players: Z_INDEX.PLAYERS,
    effects: Z_INDEX.EFFECTS,
    hud: Z_INDEX.HUD,
    "mobile-controls": Z_INDEX.MOBILE_CONTROLS,
    modal: Z_INDEX.MODAL,
    tooltip: Z_INDEX.TOOLTIP,
    debug: Z_INDEX.DEBUG,
  };

  const baseZIndex = layerMap[layer];

  // Derive the valid numeric z-index range from Z_INDEX to ensure we never
  // return an out-of-bounds value, even if a large offset is provided.
  const zIndexValues = Object.values(Z_INDEX).filter(
    (value) => typeof value === "number",
  ) as number[];
  const minZIndex = Math.min(...zIndexValues);
  const maxZIndex = Math.max(...zIndexValues);

  const rawZIndex = baseZIndex + offset;
  const clampedZIndex = Math.max(minZIndex, Math.min(maxZIndex, rawZIndex));

  return clampedZIndex as ZIndexValue;
}

/**
 * Apply standardized Html overlay styles
 *
 * Creates consistent styling for Html overlays with proper z-index,
 * pointer events, and performance optimizations.
 *
 * @param layer - Html overlay layer for z-index
 * @param interactive - Whether the overlay should receive pointer events
 * @param distanceFactor - Distance scaling factor (default: 10)
 * @param center - Whether to center the overlay (default: true)
 * @param occlude - Whether to occlude behind 3D objects (default: false)
 * @param zIndexOffset - Optional z-index offset (default: 0)
 * @returns Html overlay style configuration
 *
 * @example
 * ```typescript
 * const style = applyHtmlOverlayStyles('hud', false, 10, true);
 * // Returns: { zIndex: 40, pointerEvents: 'none', distanceFactor: 10, center: true, ... }
 * ```
 *
 * @category Html Overlay Helpers
 * @korean 오버레이스타일적용
 */
export function applyHtmlOverlayStyles(
  layer: HtmlOverlayLayer,
  interactive: boolean = false,
  distanceFactor: number = 10,
  center: boolean = true,
  occlude: boolean = false,
  zIndexOffset: number = 0,
): HtmlOverlayStyle {
  return {
    zIndex: getZIndexForLayer(layer, zIndexOffset),
    pointerEvents: interactive ? "all" : "none",
    distanceFactor,
    center,
    occlude,
    transform: "translateZ(0)", // GPU acceleration
  };
}

/**
 * Calculate optimal distance factor for Html overlay
 *
 * Determines appropriate distance scaling based on screen size
 * and overlay purpose. Prevents overlays from being too small or large.
 *
 * @param screenWidth - Screen width in pixels
 * @param overlayType - Type of overlay ('text' | 'button' | 'panel')
 * @param isMobile - Whether on mobile device
 * @returns Optimal distance factor
 *
 * @category Html Overlay Helpers
 * @korean 거리인수계산
 */
export function calculateDistanceFactor(
  screenWidth: number,
  overlayType: "text" | "button" | "panel",
  isMobile: boolean,
): number {
  // Base distance factors by type
  const baseFactors = {
    text: 10,
    button: 12,
    panel: 15,
  };

  const baseFactor = baseFactors[overlayType];

  // Adjust for mobile
  if (isMobile) {
    return baseFactor * 1.5; // 50% larger on mobile
  }

  // Adjust for screen width
  if (screenWidth < 1200) {
    return baseFactor * 1.2; // 20% larger on smaller screens
  }

  return baseFactor;
}
