import { describe, expect, it } from "vitest";
import { getTrainingMobileLayoutMetrics } from "./trainingMobileLayout";

describe("getTrainingMobileLayoutMetrics", () => {
  it("fills the viewport exactly with top bar, rail, arena and band", () => {
    const layout = getTrainingMobileLayoutMetrics(840, 260);

    expect(layout.isPortrait).toBe(false);
    expect(
      layout.hudTopInset + layout.arenaHeight + layout.bottomBandHeight,
    ).toBe(260);
  });

  it("reserves enough bottom band height for a mobile technique card", () => {
    const layout = getTrainingMobileLayoutMetrics(840, 260);

    // Mobile technique cards are 80px tall; the old percentage band clamped to
    // 40px and clipped them.
    expect(layout.techniqueHeight).toBeGreaterThanOrEqual(80);
    expect(layout.bandHeight).toBeGreaterThanOrEqual(80);
  });

  it("shares the landscape band with the thumb controls on very short viewports", () => {
    const layout = getTrainingMobileLayoutMetrics(840, 260);

    expect(layout.controlsRowHeight).toBe(0);
    expect(layout.controlsInBand).toBe(true);
    expect(layout.bandHeight).toBeGreaterThanOrEqual(
      layout.controls.controlsHeight,
    );
    expect(layout.bottomBandHeight).toBe(layout.bandHeight);
  });

  it("floats the thumb controls above the band when there is room", () => {
    const layout = getTrainingMobileLayoutMetrics(1460, 452);

    expect(layout.controlsInBand).toBe(false);
    expect(layout.bandHeight).toBeLessThan(layout.controls.controlsHeight);
    // Floating clusters sit fully inside the clear row, below the toolbar.
    const clearRowHeight = 452 - layout.hudTopInset;
    expect(
      layout.floatingControlsBottom + layout.controls.controlsHeight,
    ).toBeLessThanOrEqual(clearRowHeight);
    expect(layout.arenaHeight).toBeGreaterThan(240);
  });

  it("grows the technique row when the compact stance grid is expanded", () => {
    const collapsed = getTrainingMobileLayoutMetrics(840, 260, false);
    const expanded = getTrainingMobileLayoutMetrics(840, 260, true);

    expect(expanded.techniqueRowHeight).toBeGreaterThanOrEqual(
      expanded.controls.expandedWheelHeight,
    );
    expect(expanded.techniqueRowHeight).toBeGreaterThanOrEqual(
      collapsed.techniqueRowHeight,
    );
  });

  it("adds a dedicated control row in portrait", () => {
    const layout = getTrainingMobileLayoutMetrics(375, 667);

    expect(layout.isPortrait).toBe(true);
    expect(layout.controlsRowHeight).toBe(layout.controls.controlsHeight);
    expect(layout.bottomBandHeight).toBe(
      layout.bandHeight + layout.controlsRowHeight,
    );
    expect(layout.arenaHeight).toBeGreaterThan(200);
  });

  it("keeps every row inside a very short landscape viewport", () => {
    const layout = getTrainingMobileLayoutMetrics(900, 220);

    expect(layout.topBarHeight).toBeGreaterThanOrEqual(40);
    expect(layout.statusHeight).toBeGreaterThanOrEqual(26);
    expect(
      layout.hudTopInset + layout.arenaHeight + layout.bottomBandHeight,
    ).toBe(220);
    expect(layout.arenaHeight).toBeGreaterThanOrEqual(0);
  });

  it("never floats the controls in portrait", () => {
    const layout = getTrainingMobileLayoutMetrics(375, 667);

    expect(layout.controlsInBand).toBe(false);
    expect(layout.floatingControlsBottom).toBeGreaterThan(layout.bandHeight);
    // The portrait band only holds technique cards, so the control row carries
    // the whole thumb cluster height.
    expect(layout.bandHeight).toBeLessThan(layout.controls.controlsHeight);
  });

  it("floats the controls on a typical landscape phone", () => {
    const layout = getTrainingMobileLayoutMetrics(780, 380);

    expect(layout.isPortrait).toBe(false);
    expect(layout.controlsInBand).toBe(false);
    expect(
      layout.floatingControlsBottom + layout.controls.controlsHeight,
    ).toBeLessThanOrEqual(380 - layout.hudTopInset);
  });

  it("keeps every measurement as whole pixels", () => {
    const layout = getTrainingMobileLayoutMetrics(915, 412);

    for (const value of [
      layout.topBarHeight,
      layout.statusHeight,
      layout.techniqueHeight,
      layout.techniqueRowHeight,
      layout.bandHeight,
      layout.bottomBandHeight,
      layout.sidePadding,
      layout.hudTopInset,
      layout.hudBottomInset,
      layout.arenaHeight,
      layout.floatingControlsBottom,
    ]) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it("caps the side padding on very wide viewports", () => {
    expect(getTrainingMobileLayoutMetrics(2560, 1080).sidePadding).toBe(14);
    expect(getTrainingMobileLayoutMetrics(380, 700).sidePadding).toBeGreaterThanOrEqual(6);
  });

  it("falls back to safe geometry for invalid viewport values", () => {
    const layout = getTrainingMobileLayoutMetrics(
      Number.NaN,
      Number.POSITIVE_INFINITY,
    );

    expect(layout.topBarHeight).toBeGreaterThan(0);
    expect(layout.bandHeight).toBeGreaterThan(0);
    expect(Number.isFinite(layout.arenaHeight)).toBe(true);
  });
});
