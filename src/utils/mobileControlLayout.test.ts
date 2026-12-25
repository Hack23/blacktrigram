import { describe, expect, it } from "vitest";
import { getCombatMobileLayoutMetrics } from "./combatMobileLayout";
import { getMobileControlMetrics } from "./mobileControlLayout";

describe("mobile combat layout metrics", () => {
  it("keeps every directional touch target at least 44px in a non-overlapping grid", () => {
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [667, 375],
      [896, 414],
    ] as const) {
      const metrics = getMobileControlMetrics(width, height);
      expect(metrics.directionButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.actionButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.blockButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.switchButtonSize).toBeGreaterThanOrEqual(44);
      expect(metrics.stanceButtonSize).toBeGreaterThanOrEqual(44);
      // The three-by-three layout leaves the centre cell unused. Adjacent
      // direction targets therefore cannot overlap on short landscape screens.
      expect(metrics.dpadSize).toBe(metrics.directionButtonSize * 3);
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

    expect(expanded.controls.expandedWheelWidth).toBe(188);
    expect(expanded.controls.expandedWheelHeight).toBe(92);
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
