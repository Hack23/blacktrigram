/**
 * Responsive geometry for the mobile training HUD.
 *
 * The mobile training screen is a single grid: a compact top bar, a live stats
 * rail, the 3D dojang, and a bottom band that owns the thumb controls and the
 * technique cards. Keeping the measurements here — instead of scattering
 * percentages through the HUD components — means the HUD, the 3D canvas inset
 * and the arena reservation all agree on how much of a short landscape phone
 * is left for the fight.
 *
 * Why pixel clamps instead of the legacy viewport percentages:
 * `getHUDHeight()` clamps the training top/bottom bands to 40 px, but a mobile
 * technique card is 80 px tall. On a 260–360 px tall landscape viewport the
 * cards therefore painted over the archetype row, the volume slider and the
 * top bar. The clamps below reserve the real content height, so nothing can
 * overlap regardless of how much browser chrome eats the viewport.
 *
 * @module utils/trainingMobileLayout
 * @category Training Layout
 */

import {
  getMobileControlMetrics,
  type MobileControlMetrics,
} from "./mobileControlLayout";

const clamp = (min: number, value: number, max: number): number =>
  Math.max(min, Math.min(max, Math.round(value)));

/** Mobile technique card height (see TechniqueBar `isMobile` card size). */
const MOBILE_TECHNIQUE_CARD_HEIGHT = 80;

/** Vertical chrome around the technique cards inside the bottom band. */
const BAND_CHROME_HEIGHT = 10;

/** Extra breathing room under the HUD bands so glows are never clipped. */
const BAND_EDGE_PADDING = 4;

export interface TrainingMobileLayoutMetrics {
  /** True when the viewport is taller than it is wide. */
  readonly isPortrait: boolean;
  /** Height of the status/toolbar row in pixels. */
  readonly topBarHeight: number;
  /** Height of the vitals + stats rail in pixels. */
  readonly statusHeight: number;
  /** Reserved height for the technique cards (single row). */
  readonly techniqueHeight: number;
  /**
   * Reserved height for the technique row, including the expanded compact
   * stance grid when the wheel is open.
   */
  readonly techniqueRowHeight: number;
  /**
   * Height of the dedicated thumb-control row (portrait only). Landscape keeps
   * the pad and the action cluster inside the bottom band, so this is 0.
   */
  readonly controlsRowHeight: number;
  /** Height of the bottom band (technique cards / stance grid). */
  readonly bandHeight: number;
  /**
   * True when the thumb controls share the bottom band (very short landscape
   * viewports). Otherwise they float at the screen edges just above the band,
   * which keeps the technique cards full-width and the arena taller.
   */
  readonly controlsInBand: boolean;
  /** Distance of the floating thumb controls from the viewport bottom. */
  readonly floatingControlsBottom: number;
  /** Total bottom reservation (band + portrait control row). */
  readonly bottomBandHeight: number;
  /** Horizontal padding used by every HUD cell. */
  readonly sidePadding: number;
  /** Distance from the top of the viewport to the 3D canvas. */
  readonly hudTopInset: number;
  /** Distance from the bottom of the viewport to the 3D canvas. */
  readonly hudBottomInset: number;
  /** Height left for the 3D dojang between the HUD bands. */
  readonly arenaHeight: number;
  /** Touch-control geometry shared with MobileMovementPad/actions. */
  readonly controls: MobileControlMetrics;
}

/**
 * Calculate the mobile training HUD geometry.
 *
 * @param width - Viewport width in CSS pixels
 * @param height - Viewport height in CSS pixels
 * @param stanceWheelExpanded - Whether the compact stance grid replaces the
 *        technique cards in the bottom band
 *
 * @example
 * ```typescript
 * const layout = getTrainingMobileLayoutMetrics(840, 260);
 * // layout.arenaHeight -> the visible dojang height between the HUD bands
 * ```
 *
 * @korean 훈련모바일레이아웃계산
 */
export function getTrainingMobileLayoutMetrics(
  width: number,
  height: number,
  stanceWheelExpanded = false,
): TrainingMobileLayoutMetrics {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;
  const isPortrait = safeHeight >= safeWidth;
  const controls = getMobileControlMetrics(safeWidth, safeHeight);

  const sidePadding = clamp(6, safeWidth * 0.015, 14);

  // Toolbar: three rows of 32 px icon buttons need ~40 px; a wider landscape
  // viewport can afford a little more breathing room.
  const topBarHeight = isPortrait
    ? clamp(46, safeHeight * 0.07, 58)
    : clamp(40, safeHeight * 0.125, 52);

  // Vitals bars and stat chips are 9–11 px type; 26 px keeps them legible on
  // a 260 px landscape viewport without stealing arena height.
  const statusHeight = isPortrait
    ? clamp(30, safeHeight * 0.042, 40)
    : clamp(26, safeHeight * 0.075, 32);

  const techniqueHeight = isPortrait
    ? clamp(96, safeHeight * 0.125, 108)
    : clamp(
        MOBILE_TECHNIQUE_CARD_HEIGHT + BAND_CHROME_HEIGHT,
        safeHeight * 0.26,
        MOBILE_TECHNIQUE_CARD_HEIGHT + BAND_CHROME_HEIGHT + 8,
      );

  const techniqueRowHeight = stanceWheelExpanded
    ? Math.max(
        techniqueHeight,
        controls.expandedWheelHeight + BAND_CHROME_HEIGHT,
      )
    : techniqueHeight;

  // Portrait always stacks a dedicated control row. Landscape floats the
  // thumb clusters at the screen edges when the clear row is tall enough for
  // them (the usual phone/tablet case) and falls back to sharing the bottom
  // band on very short viewports, where floating would overlap the toolbar.
  const controlsRowHeight = isPortrait ? controls.controlsHeight : 0;
  const clearRowHeight = safeHeight - (topBarHeight + statusHeight);
  const canFloatControls =
    !isPortrait &&
    clearRowHeight - techniqueRowHeight >= controls.controlsHeight + 12;
  const controlsInBand = !isPortrait && !canFloatControls;
  const bandContentHeight = controlsInBand
    ? Math.max(techniqueRowHeight, controls.controlsHeight)
    : techniqueRowHeight;
  const bandHeight = bandContentHeight + BAND_EDGE_PADDING * 2;
  const bottomBandHeight = bandHeight + controlsRowHeight;
  const hudTopInset = topBarHeight + statusHeight;
  const hudBottomInset = bottomBandHeight;

  return {
    isPortrait,
    topBarHeight,
    statusHeight,
    techniqueHeight,
    techniqueRowHeight,
    controlsRowHeight,
    bandHeight,
    controlsInBand,
    floatingControlsBottom: bandHeight + BAND_EDGE_PADDING + 2,
    bottomBandHeight,
    sidePadding,
    hudTopInset,
    hudBottomInset,
    // Never clamp this upward: the rows must always sum to the viewport height
    // or the band would be pushed off-screen. Very short viewports (a landscape
    // phone with two browser toolbars) trade arena height for a HUD that still
    // fits; nothing is ever drawn on top of anything else.
    arenaHeight: Math.max(0, safeHeight - hudTopInset - hudBottomInset),
    controls,
  };
}
