import { describe, expect, it } from "vitest";
import { getCombatMobileLayoutMetrics } from "./combatMobileLayout";
import { getMobileControlMetrics } from "./mobileControlLayout";

describe("mobile combat layout metrics", () => {
  it("keeps every touch target at least 44px and sizes the sliding pad to the viewport", () => {
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [667, 375],
      [896, 414],
    ] as const) {
      const metrics = getMobileControlMetrics(width, height);
      // Sector indicators are decoration on one sliding hit surface…
      expect(metrics.directionButtonSize).toBeGreaterThanOrEqual(44);
      // …so the pad surface itself is the target, and it is much larger.
      expect(metrics.dpadSize).toBeGreaterThanOrEqual(132);
      expect(metrics.dpadDeadzonePx).toBeGreaterThanOrEqual(12);
      expect(metrics.actionButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.blockButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.switchButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.stanceButtonSize).toBeGreaterThanOrEqual(44);
    }
  });

  it("gives high-end large phones (Motorola Edge 60 Pro / 50 Fusion, ~412 CSS px) a substantially larger movement pad", () => {
    // Portrait: 412×915 CSS viewport. The pad fills the control row the
    // action column already reserves, without shrinking the arena.
    const portrait = getMobileControlMetrics(412, 915);
    expect(portrait.dpadSize).toBeGreaterThanOrEqual(172);
    expect(portrait.directionButtonSize).toBeGreaterThanOrEqual(52);
    // Pad + collapsed stance + actions still fit the row width.
    expect(
      portrait.dpadSize +
        portrait.stanceButtonSize +
        portrait.actionGap +
        portrait.actionButtonSize +
        portrait.sidePadding * 2,
    ).toBeLessThanOrEqual(412);

    // Landscape: height-bound, so the pad grows only modestly with height
    // (132px floor, ~34% of height, 144px cap) to preserve arena height —
    // every extra pad pixel is taken from the arena row. At 412px tall
    // that is 140px, still a gain over the old fixed 132px.
    const landscape = getMobileControlMetrics(915, 412);
    expect(landscape.dpadSize).toBeGreaterThanOrEqual(136);
    expect(landscape.dpadSize).toBeLessThanOrEqual(144);
    expect(landscape.directionButtonSize).toBeGreaterThanOrEqual(44);
  });

  it("does not let the portrait pad crowd out the action cluster on narrow phones", () => {
    for (const width of [320, 360, 390]) {
      const metrics = getMobileControlMetrics(width, 800);
      expect(
        metrics.dpadSize +
          metrics.stanceButtonSize +
          metrics.actionGap +
          metrics.actionButtonSize +
          metrics.sidePadding * 2,
      ).toBeLessThanOrEqual(width);
    }
  });

  it("preserves the legacy floating metrics for training callers", () => {
    const metrics = getMobileControlMetrics(667, 375, false);
    expect(metrics.actionLayout).toBe("column");
    expect(metrics.controlsHeight).toBe(metrics.dpadSize + 32);
    expect(metrics.sidePadding).toBeGreaterThanOrEqual(12);
  });

  it("uses a compact action grid on narrow landscape screens", () => {
    const metrics = getMobileControlMetrics(568, 320);
    expect(metrics.isPortrait).toBe(false);
    expect(metrics.actionLayout).toBe("grid");
    expect(metrics.actionWidth).toBeLessThan(
      metrics.actionButtonSize + metrics.blockButtonSize + metrics.switchButtonSize,
    );
  });

  it("reserves separate portrait technique and control rows", () => {
    const layout = getCombatMobileLayoutMetrics(375, 667);
    expect(layout.isPortrait).toBe(true);
    expect(layout.bottomBandHeight).toBe(
      layout.techniqueHeight + layout.controls.controlsHeight,
    );
    expect(layout.topBarHeight + layout.statusHeight).toBeGreaterThan(0);
  });

  it("reserves the compact expanded stance selector without stacking portrait rows", () => {
    const collapsed = getCombatMobileLayoutMetrics(375, 667, false);
    const expanded = getCombatMobileLayoutMetrics(375, 667, true);

    expect(expanded.controls.expandedWheelWidth).toBe(210);
    expect(expanded.controls.expandedWheelHeight).toBe(102);
    expect(expanded.techniqueRowHeight).toBeGreaterThanOrEqual(
      expanded.controls.expandedWheelHeight + 20,
    );
    expect(expanded.techniqueRowHeight).toBeGreaterThan(
      collapsed.techniqueRowHeight,
    );
    expect(expanded.bottomBandHeight).toBe(
      expanded.techniqueRowHeight + expanded.controls.controlsHeight,
    );
  });

  it("shares one bottom band in landscape instead of stacking both rows", () => {
    const layout = getCombatMobileLayoutMetrics(667, 375);
    expect(layout.isPortrait).toBe(false);
    expect(layout.bottomBandHeight).toBe(
      Math.max(layout.techniqueHeight, layout.controls.controlsHeight),
    );
    expect(layout.bottomBandHeight).toBeLessThan(
      layout.techniqueHeight + layout.controls.controlsHeight,
    );
  });
});
