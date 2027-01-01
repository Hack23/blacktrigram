/**
 * Vital point marker helper tests.
 *
 * These are the predicates the marker layer actually runs. Before the helpers
 * were extracted the component tests rebuilt the same filters by hand, so they
 * stayed green even when the component's own filtering drifted.
 */

import { describe, expect, it } from "vitest";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import { getVitalPointSeverityColor } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { KOREAN_COLORS } from "../../../../types/constants";
import { VitalPointSeverity } from "../../../../types/common";
import {
  filterVitalPoints,
  vitalPointMarkerColor,
  vitalPointPulse,
} from "./vitalPointMarker";

const everything = { severityFilter: undefined, regionFilter: "all", searchQuery: "" } as const;

describe("filterVitalPoints", () => {
  it("returns every point when nothing is filtered", () => {
    expect(filterVitalPoints(KOREAN_VITAL_POINTS, everything)).toHaveLength(KOREAN_VITAL_POINTS.length);
    expect(filterVitalPoints(KOREAN_VITAL_POINTS, {})).toHaveLength(KOREAN_VITAL_POINTS.length);
  });

  it("filters to one body region", () => {
    const head = filterVitalPoints(KOREAN_VITAL_POINTS, { regionFilter: "head" });
    expect(head.length).toBe(KOREAN_VITAL_POINTS.filter((p) => p.id.startsWith("head_")).length);
    expect(head.every((p) => p.id.startsWith("head_"))).toBe(true);

    const torso = filterVitalPoints(KOREAN_VITAL_POINTS, { regionFilter: "torso" });
    expect(torso.every((p) => p.id.startsWith("torso_"))).toBe(true);
  });

  it("keeps both sides for the arms and legs filters", () => {
    const arms = filterVitalPoints(KOREAN_VITAL_POINTS, { regionFilter: "arms" });
    expect(arms.some((p) => p.id.startsWith("arm_left_"))).toBe(true);
    expect(arms.some((p) => p.id.startsWith("arm_right_"))).toBe(true);
    expect(arms).toHaveLength(
      KOREAN_VITAL_POINTS.filter(
        (p) => p.id.startsWith("arm_left_") || p.id.startsWith("arm_right_"),
      ).length,
    );
    const legs = filterVitalPoints(KOREAN_VITAL_POINTS, { regionFilter: "legs" });
    expect(legs.some((p) => p.id.startsWith("leg_left_"))).toBe(true);
    expect(legs.some((p) => p.id.startsWith("leg_right_"))).toBe(true);
  });

  it("filters by severity, and treats an empty severity list as no filter", () => {
    const lethal = filterVitalPoints(KOREAN_VITAL_POINTS, {
      severityFilter: [VitalPointSeverity.LETHAL],
    });
    expect(lethal.length).toBeGreaterThan(0);
    expect(lethal.every((p) => p.severity === VitalPointSeverity.LETHAL)).toBe(true);
    expect(filterVitalPoints(KOREAN_VITAL_POINTS, { severityFilter: [] })).toHaveLength(
      KOREAN_VITAL_POINTS.length,
    );
  });

  it("searches Korean, English, romanised names and ids, case-insensitively", () => {
    const target = KOREAN_VITAL_POINTS.find(
      (p) => p.names.romanized.length > 4 && p.names.korean.length > 1 && p.names.english.length > 4,
    )!;
    for (const query of [target.names.korean, target.names.english, target.names.romanized, target.id]) {
      const found = filterVitalPoints(KOREAN_VITAL_POINTS, { searchQuery: query.toUpperCase() });
      expect(found.map((p) => p.id), query).toContain(target.id);
    }
  });

  it("applies region, severity and search together", () => {
    const combined = filterVitalPoints(KOREAN_VITAL_POINTS, {
      regionFilter: "head",
      severityFilter: [VitalPointSeverity.CRITICAL, VitalPointSeverity.MAJOR],
      searchQuery: "hyeol",
    });
    expect(combined.length).toBeLessThan(KOREAN_VITAL_POINTS.length);
    for (const point of combined) {
      expect(point.id.startsWith("head_")).toBe(true);
      expect([VitalPointSeverity.CRITICAL, VitalPointSeverity.MAJOR]).toContain(point.severity);
      const haystack = `${point.names.korean}${point.names.english}${point.names.romanized}${point.id}`.toLowerCase();
      expect(haystack).toContain("hyeol");
    }
  });

  it("returns nothing when the filters cannot be met together", () => {
    expect(
      filterVitalPoints(KOREAN_VITAL_POINTS, { regionFilter: "head", searchQuery: "no-such-point" }),
    ).toHaveLength(0);
  });
});

describe("vitalPointMarkerColor", () => {
  it("uses the severity colour when the marker is idle", () => {
    for (const severity of Object.values(VitalPointSeverity)) {
      expect(vitalPointMarkerColor(severity, {})).toBe(getVitalPointSeverityColor(severity));
    }
  });

  it("turns gold when selected and cyan when hovered, selection winning", () => {
    const severity = VitalPointSeverity.LETHAL;
    expect(vitalPointMarkerColor(severity, { hovered: true })).toBe(KOREAN_COLORS.PRIMARY_CYAN);
    expect(vitalPointMarkerColor(severity, { selected: true })).toBe(KOREAN_COLORS.ACCENT_GOLD);
    expect(vitalPointMarkerColor(severity, { selected: true, hovered: true })).toBe(
      KOREAN_COLORS.ACCENT_GOLD,
    );
  });
});

describe("vitalPointPulse", () => {
  it("breathes around 1 and never compounds with the marker radius", () => {
    for (const severity of Object.values(VitalPointSeverity)) {
      for (const hot of [false, true]) {
        for (const elapsed of [0, 0.3, 1.7, 12.4]) {
          const pulse = vitalPointPulse(elapsed, { severity, hot });
          expect(pulse).toBeGreaterThan(0.8);
          expect(pulse).toBeLessThan(1.2);
        }
      }
    }
  });

  it("starts at rest and uses the widest swing for a hot marker", () => {
    expect(vitalPointPulse(0, { severity: VitalPointSeverity.MINOR, hot: false })).toBeCloseTo(1, 9);
    // Quarter of a cycle in, each band is at its largest deviation.
    const minor = vitalPointPulse(Math.PI / 2 / 2.1, { severity: VitalPointSeverity.MINOR, hot: false });
    const lethal = vitalPointPulse(Math.PI / 2 / 3.2, { severity: VitalPointSeverity.LETHAL, hot: false });
    const hot = vitalPointPulse(Math.PI / 2 / 5.5, { severity: VitalPointSeverity.MINOR, hot: true });
    expect(minor).toBeCloseTo(1.04, 6);
    expect(lethal).toBeCloseTo(1.07, 6);
    expect(hot).toBeCloseTo(1.14, 6);
  });

  it("treats critical like lethal and the rest as gentle", () => {
    const elapsed = Math.PI / 2 / 3.2;
    expect(vitalPointPulse(elapsed, { severity: VitalPointSeverity.CRITICAL, hot: false })).toBeCloseTo(
      vitalPointPulse(elapsed, { severity: VitalPointSeverity.LETHAL, hot: false }),
      9,
    );
    for (const severity of [VitalPointSeverity.MINOR, VitalPointSeverity.MODERATE, VitalPointSeverity.MAJOR]) {
      expect(vitalPointPulse(Math.PI / 2 / 2.1, { severity, hot: false })).toBeCloseTo(1.04, 6);
    }
  });
});
