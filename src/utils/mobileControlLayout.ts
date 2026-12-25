/**
 * Shared geometry for the pure-DOM mobile controls.
 *
 * The HUD and the controls must agree on how much space the controls occupy.
 * Keeping the calculation here prevents the arena reservation and the visible
 * thumb controls from drifting apart after a rotation or a viewport resize.
 *
 * @module utils/mobileControlLayout
 * @category Mobile Layout
 */

export type MobileActionLayout = "row" | "column" | "grid";

/** Compact combat-only stance selector geometry (CSS pixels). */
export const COMPACT_STANCE_BUTTON_SIZE = 44;
export const COMPACT_STANCE_GAP = 4;

export interface MobileControlMetrics {
  readonly isPortrait: boolean;
  readonly dpadSize: number;
  readonly directionButtonSize: number;
  readonly actionButtonSize: number;
  readonly blockButtonSize: number;
  readonly switchButtonSize: number;
  readonly stanceButtonSize: number;
  /** Dimensions of the compact embedded stance grid. */
  readonly expandedWheelWidth: number;
  readonly expandedWheelHeight: number;
  readonly actionGap: number;
  readonly sidePadding: number;
  readonly actionLayout: MobileActionLayout;
  readonly controlsHeight: number;
  readonly actionWidth: number;
}

const clamp = (min: number, value: number, max: number): number =>
  Math.max(min, Math.min(max, Math.round(value)));

/**
 * Calculate touch-control sizes from the CSS viewport, not its pixel density.
 * Every visible target is at least 44 CSS px, including on short landscape
 * phones where vertical space is more valuable than a large decorative pad.
 */
export function getMobileControlMetrics(
  viewportWidth: number,
  viewportHeight: number,
  embedded = true,
): MobileControlMetrics {
  const width = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 390;
  const height =
    Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 844;
  const isPortrait = height >= width;

  // Training still uses the original floating overlay. Keep its radial pad,
  // column actions and overlay height unchanged; only embedded combat HUD
  // controls opt into the new grid/compact geometry.
  if (!embedded) {
    const shortestSide = Math.min(width, height);
    const dpadSize = Math.round(
      Math.max(112, Math.min(140, shortestSide * 0.34)),
    );
    const directionButtonSize = Math.max(44, Math.round(dpadSize * 0.34));
    const actionButtonSize = Math.round(
      Math.max(64, Math.min(80, dpadSize * 0.58)),
    );
    const blockButtonSize = Math.round(
      Math.max(54, Math.min(65, dpadSize * 0.47)),
    );
    const switchButtonSize = Math.round(blockButtonSize * 0.85);
    const actionGap = Math.max(8, Math.round(dpadSize * 0.08));

    return {
      isPortrait,
      dpadSize,
      directionButtonSize,
      actionButtonSize,
      blockButtonSize,
      switchButtonSize,
      stanceButtonSize: 60,
      expandedWheelWidth: 200,
      expandedWheelHeight: 200,
      actionGap,
      sidePadding: Math.round(Math.max(12, Math.min(20, width * 0.04))),
      actionLayout: "column",
      controlsHeight: dpadSize + 32,
      actionWidth: Math.max(actionButtonSize, blockButtonSize, switchButtonSize),
    };
  }

  // A 3×3 grid (with the centre unused) keeps all eight direction targets
  // separate. A circular arrangement cannot provide 44px targets on a short
  // phone without overlapping adjacent hit areas.
  const directionButtonSize = isPortrait ? 48 : 44;
  const dpadSize = directionButtonSize * 3;
  const actionButtonSize = isPortrait
    ? clamp(56, dpadSize * 0.48, 68)
    : clamp(52, dpadSize * 0.48, 64);
  const blockButtonSize = isPortrait
    ? clamp(48, dpadSize * 0.38, 56)
    : clamp(48, dpadSize * 0.42, 56);
  const switchButtonSize = isPortrait
    ? clamp(44, blockButtonSize * 0.82, 48)
    : 44;
  const stanceButtonSize = isPortrait ? 52 : 48;
  const actionGap = 8;
  const actionLayout: MobileActionLayout = isPortrait
    ? "column"
    : width < 640
      ? "grid"
      : "row";
  const sidePadding = clamp(8, width * 0.025, 16);
  // Four columns by two rows keeps the expanded selector compact enough for
  // a short landscape viewport. The legacy floating wheel remains circular.
  const expandedWheelButtonSize = COMPACT_STANCE_BUTTON_SIZE;
  const expandedWheelGap = COMPACT_STANCE_GAP;
  const expandedWheelWidth =
    expandedWheelButtonSize * 4 + expandedWheelGap * 3;
  const expandedWheelHeight =
    expandedWheelButtonSize * 2 + expandedWheelGap;

  const actionWidth =
    actionLayout === "row"
      ? actionButtonSize +
        blockButtonSize +
        switchButtonSize +
        actionGap * 2
      : actionLayout === "grid"
        ? actionButtonSize * 2 + actionGap
        : Math.max(actionButtonSize, blockButtonSize, switchButtonSize);
  const actionColumnHeight =
    actionButtonSize +
    blockButtonSize +
    switchButtonSize +
    actionGap * 2;
  const actionGridHeight =
    actionButtonSize +
    Math.max(blockButtonSize, switchButtonSize) +
    actionGap;
  const controlsHeight = Math.max(
    dpadSize,
    actionLayout === "row"
      ? actionButtonSize
      : actionLayout === "grid"
        ? actionGridHeight
        : actionColumnHeight,
  );

  return {
    isPortrait,
    dpadSize,
    directionButtonSize,
    actionButtonSize,
    blockButtonSize,
    switchButtonSize,
    stanceButtonSize,
    expandedWheelWidth,
    expandedWheelHeight,
    actionGap,
    sidePadding,
    actionLayout,
    controlsHeight,
    actionWidth,
  };
}
