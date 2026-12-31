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

type MobileActionLayout = "row" | "column" | "grid";

/**
 * Compact combat-only stance selector geometry (CSS pixels).
 *
 * Raised from 44px — the bare WCAG minimum, with an 8px glyph inside —
 * because stance switching happens mid-combo on high-end phones whose
 * large screens have room for a readable target.
 */
export const COMPACT_STANCE_BUTTON_SIZE = 48;
export const COMPACT_STANCE_GAP = 6;

export interface MobileControlMetrics {
  readonly isPortrait: boolean;
  /**
   * Diameter (CSS px) of the movement-pad *hit surface*. The pad is a
   * sliding surface (see `useSlidingPad`), so this — not any single sector
   * indicator — is the touch target, and it is far larger than 44px.
   */
  readonly dpadSize: number;
  /**
   * Visual diameter of one direction-sector indicator on the pad face.
   * Sectors are highlights, not separate buttons, so they no longer need
   * to clear the 44px target minimum by themselves.
   */
  readonly directionButtonSize: number;
  /** Neutral radius (CSS px) in the middle of the movement pad. */
  readonly dpadDeadzonePx: number;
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
    // Previously capped at 140px with a 0.32 radius factor: neighbouring
    // 48px sector buttons sat ~35px apart centre-to-centre and heavily
    // overlapped, so diagonals were partially buried under cardinals.
    // The sliding pad makes sectors visual-only, and the pad itself now
    // scales with the (large) screens this path runs on.
    const dpadSize = clamp(140, shortestSide * 0.4, 176);
    const directionButtonSize = clamp(48, dpadSize * 0.3, 54);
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
      dpadDeadzonePx: clamp(12, dpadSize * 0.13, 22),
      actionButtonSize,
      blockButtonSize,
      switchButtonSize,
      stanceButtonSize: 64,
      expandedWheelWidth: 200,
      expandedWheelHeight: 200,
      actionGap,
      sidePadding: Math.round(Math.max(12, Math.min(20, width * 0.04))),
      actionLayout: "column",
      controlsHeight: dpadSize + 32,
      actionWidth: Math.max(actionButtonSize, blockButtonSize, switchButtonSize),
    };
  }

  // The movement pad is one sliding surface, not eight buttons. Its size
  // therefore scales with the viewport instead of being pinned to the
  // 44–48px grid cells the discrete-button layout needed:
  //
  // - Portrait phones (Motorola Edge 60 Pro / 50 Fusion report ~412 CSS px
  //   wide) have vertical room to spare: the action column already
  //   reserves ~184px of control-row height, so the pad can grow to fill
  //   it (up to 184px) without shrinking the arena at all. It is still
  //   capped so pad + stance + actions fit the row width on narrow phones.
  // - Landscape is height-bound (a ~412px-tall viewport), so the pad is
  //   capped harder: it may take at most ~34% of viewport height (132px
  //   floor, 144px cap). A bigger pad there is paid for directly in arena
  //   height (the bottom band shares the row), and arena legibility wins
  //   — sliding input already makes a 132px surface far more usable than
  //   the same size ever was as 8 buttons.
  const sidePadding = clamp(8, width * 0.025, 16);
  const actionGap = 8;
  const stanceButtonSize = isPortrait ? 56 : 52;
  let dpadSize: number;
  let directionButtonSize: number;
  if (isPortrait) {
    // Widest action column in portrait (attack button) plus the collapsed
    // stance toggle and the row gap must still fit beside the pad.
    const portraitActionClusterWidth = stanceButtonSize + actionGap + 68;
    const maxFit =
      width - sidePadding * 2 - actionGap - portraitActionClusterWidth;
    dpadSize = Math.min(clamp(144, width * 0.44, 184), Math.max(132, maxFit));
    directionButtonSize = clamp(48, width * 0.13, 56);
  } else {
    dpadSize = clamp(132, height * 0.34, 144);
    directionButtonSize = clamp(44, dpadSize * 0.32, 52);
  }
  const actionButtonSize = isPortrait
    ? clamp(56, dpadSize * 0.48, 68)
    : clamp(52, dpadSize * 0.48, 64);
  const blockButtonSize = isPortrait
    ? clamp(48, dpadSize * 0.38, 56)
    : clamp(48, dpadSize * 0.42, 56);
  const switchButtonSize = isPortrait
    ? clamp(44, blockButtonSize * 0.82, 48)
    : 44;
  const actionLayout: MobileActionLayout = isPortrait
    ? "column"
    : width < 640
      ? "grid"
      : "row";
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
    dpadDeadzonePx: clamp(12, dpadSize * 0.13, 22),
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
