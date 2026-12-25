/**
 * Responsive geometry for the mobile combat HUD.
 *
 * Portrait uses five rows: top bar, player status, arena, techniques, controls.
 * Landscape puts the movement pad, techniques and action controls in one bottom
 * row so a short phone does not lose most of its arena to a tall control stack.
 *
 * @module utils/combatMobileLayout
 * @category Combat Layout
 */

import { getMobileControlMetrics, type MobileControlMetrics } from "./mobileControlLayout";

const clamp = (min: number, value: number, max: number): number =>
  Math.max(min, Math.min(max, Math.round(value)));

// Vertical padding (4px), the optional message line (14px), and its gap (2px).
// The technique cards and compact stance grid share this row, so the arena
// reservation must include the same chrome as the visible HUD.
const BOTTOM_HUD_CHROME_HEIGHT = 20;

export interface CombatMobileLayoutMetrics {
  readonly isPortrait: boolean;
  readonly topBarHeight: number;
  readonly statusHeight: number;
  readonly techniqueHeight: number;
  /** Technique row height, including the compact stance grid when expanded. */
  readonly techniqueRowHeight: number;
  /** Total bottom reservation, including the technique/stance row. */
  readonly bottomBandHeight: number;
  readonly controls: MobileControlMetrics;
}

/** Return the single set of vertical reservations shared by HUD and arena. */
export function getCombatMobileLayoutMetrics(
  width: number,
  height: number,
  stanceWheelExpanded = false,
): CombatMobileLayoutMetrics {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;
  const isPortrait = safeHeight >= safeWidth;
  const controls = getMobileControlMetrics(safeWidth, safeHeight);

  const topBarHeight = isPortrait
    ? clamp(60, safeHeight * 0.085, 76)
    : clamp(56, safeHeight * 0.16, 64);
  const statusHeight = isPortrait
    ? clamp(34, safeHeight * 0.055, 48)
    : clamp(28, safeHeight * 0.075, 36);
  // The mobile bottom HUD contains one 14px message line, a 2px gap and
  // vertical padding in addition to the 80px technique cards. Reserve all of
  // it; otherwise the message and cards overflow their grid row.
  const techniqueHeight = isPortrait
    ? clamp(100, safeHeight * 0.14, 112)
    : clamp(100, safeHeight * 0.24, 104);

  const techniqueRowHeight = stanceWheelExpanded
    ? Math.max(
        techniqueHeight,
        controls.expandedWheelHeight + BOTTOM_HUD_CHROME_HEIGHT,
      )
    : techniqueHeight;
  const controlBandHeight = isPortrait
    ? techniqueRowHeight + controls.controlsHeight
    : Math.max(techniqueRowHeight, controls.controlsHeight);

  return {
    isPortrait,
    topBarHeight,
    statusHeight,
    techniqueHeight,
    techniqueRowHeight,
    // In landscape the three bottom regions share one row. In portrait the
    // technique row and the thumb-control row are separate and must both be
    // reserved by the arena calculation. An expanded stance grid replaces the
    // technique content in the same row instead of painting over it.
    bottomBandHeight: controlBandHeight,
    controls,
  };
}
