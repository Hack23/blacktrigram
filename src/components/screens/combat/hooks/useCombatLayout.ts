/**
 * useCombatLayout Hook - Enhanced Responsive Combat Layout
 *
 * Custom hook for managing responsive combat screen layout calculations with
 * comprehensive support for all screen sizes from mobile to ultra-wide displays.
 *
 * Enhanced Features:
 * - Five screen size categories (mobile, tablet, desktop, large, xlarge)
 * - Proportional scaling for consistent sizing across devices
 * - Optimized arena sizing for each device category
 * - Smooth transitions for resize operations
 * - 60fps performance maintained
 *
 * Uses robust device detection combining user-agent and screen size to ensure
 * mobile controls are shown on all mobile devices, including high-resolution phones.
 *
 * Performance:
 * - Reduces recalculations by checking only breakpoint changes, not exact dimensions
 * - Memoizes arena bounds to prevent cascading re-renders
 * - Targets <1ms execution time for layout calculations
 *
 * @param width - Screen width
 * @param height - Screen height
 *
 * @returns Layout constants and arena bounds
 *
 * @example
 * ```typescript
 * const { layoutConstants, arenaBounds, isMobile, screenSize } = useCombatLayout(1200, 800);
 * ```
 */

import { useMemo } from "react";
import { getScreenSize } from "../../../../systems/ResponsiveScaling";
import { calculateArenaWorldDimensions } from "../../../../utils/arenaWorldDimensions";
import { shouldUseMobileControls } from "../../../../utils/deviceDetection";
import { calculateMobileAreaBounds } from "../../../../utils/mobileLayoutHelpers";
import {
  PORTRAIT_FORCE_MAX_WIDTH_PX,
  PORTRAIT_HYSTERESIS_FACTOR,
} from "../../../../utils/responsiveOrientationConstants";
import {
  getCombatMobileLayoutMetrics,
  type CombatMobileLayoutMetrics,
} from "../../../../utils/combatMobileLayout";
import {
  getCombatLayoutConstants,
  getDesktopArenaWidthBudget,
  getHUDPositionScale,
} from "../../../../utils/responsiveLayoutHelpers";
import {
  COMBAT_BOTTOM_HUD_HEIGHT_PERCENT,
  COMBAT_TOP_HUD_HEIGHT_PERCENT,
} from "../../../../types/constants/layout";
import { getHUDHeight } from "../../../../utils/responsiveLayout";

import type { ScreenSize } from "../../../../systems/ResponsiveScaling";

export interface LayoutConstants {
  readonly padding: number;
  readonly hudHeight: number;
  readonly controlsHeight: number;
  readonly footerHeight: number;
  readonly healthBarHeight: number;
}

export interface ArenaBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly scale: number; // 3D scale factor for arena (1.0 = desktop, <1.0 = mobile)
  readonly worldWidthMeters: number; // Physical arena width in meters
  readonly worldDepthMeters: number; // Physical arena depth in meters
}

export interface CombatLayout {
  readonly layoutConstants: LayoutConstants;
  readonly arenaBounds: ArenaBounds;
  readonly isMobile: boolean;
  readonly isPortrait: boolean;
  readonly screenSize: ScreenSize;
  /** Shared mobile HUD/arena reservations; null on desktop. */
  readonly mobileLayout: CombatMobileLayoutMetrics | null;
}

/**
 * Custom hook for combat screen layout calculations
 * Enhanced with centralized responsive scaling system
 * Optimized to reduce recalculations and improve 60fps performance
 */
export function useCombatLayout(
  width: number,
  height: number,
  stanceWheelExpanded = false,
): CombatLayout {
  const screenSize = useMemo(() => getScreenSize(width), [width]);

  const isPortrait = height > width * PORTRAIT_HYSTERESIS_FACTOR;

  const isMobile =
    shouldUseMobileControls() ||
    (isPortrait && width < PORTRAIT_FORCE_MAX_WIDTH_PX);

  const layoutConstants = useMemo<LayoutConstants>(
    () => getCombatLayoutConstants(width, isMobile),
    [width, isMobile],
  );

  const positionScale = useMemo(
    () => getHUDPositionScale(screenSize, isMobile),
    [screenSize, isMobile],
  );

  const mobileLayout = useMemo<CombatMobileLayoutMetrics | null>(
    () =>
      isMobile
        ? getCombatMobileLayoutMetrics(width, height, stanceWheelExpanded)
        : null,
    [height, isMobile, stanceWheelExpanded, width],
  );

  const arenaBounds = useMemo<ArenaBounds>(() => {
    const topHudHeight =
      mobileLayout?.topBarHeight ??
      getHUDHeight(height, COMBAT_TOP_HUD_HEIGHT_PERCENT) * positionScale;
    const bottomHudHeight =
      getHUDHeight(height, COMBAT_BOTTOM_HUD_HEIGHT_PERCENT) * positionScale;
    const statusStripHeight = mobileLayout?.statusHeight ?? 0;
    const arenaY = topHudHeight + statusStripHeight + layoutConstants.padding;

    const worldDimensions = calculateArenaWorldDimensions(width);

    if (isMobile && mobileLayout) {
      const minTopClearance = arenaY;
      const minBottomClearance =
        mobileLayout.bottomBandHeight + layoutConstants.padding;

      return calculateMobileAreaBounds(
        width,
        height,
        minTopClearance,
        minBottomClearance,
        arenaY,
        mobileLayout.isPortrait ? "portrait" : "landscape",
      );
    }

    const totalReservedHeight =
      topHudHeight + bottomHudHeight;
    const totalPadding = layoutConstants.padding * 3;
    const availableHeight = height - totalReservedHeight - totalPadding;
    const availableWidth = getDesktopArenaWidthBudget(width);

    let arenaWidth = availableWidth;
    let arenaHeight = arenaWidth * (3 / 4); // 4:3 aspect ratio

    if (arenaHeight > availableHeight) {
      arenaHeight = availableHeight;
      arenaWidth = arenaHeight * (4 / 3);
    }

    const pixelsPerMeter = arenaWidth / worldDimensions.widthMeters;
    const referencePixelsPerMeter = 100;
    const scale = pixelsPerMeter / referencePixelsPerMeter;

    return {
      x: (width - arenaWidth) / 2, // Center horizontally
      y: arenaY,
      width: arenaWidth,
      height: arenaHeight, // 4:3 aspect ratio
      scale,
      worldWidthMeters: worldDimensions.widthMeters,
      worldDepthMeters: worldDimensions.depthMeters,
    };
  }, [
    width,
    height,
    layoutConstants,
    isMobile,
    mobileLayout,
    positionScale,
  ]);

  return {
    layoutConstants,
    arenaBounds,
    isMobile,
    isPortrait,
    screenSize,
    mobileLayout,
  };
}
