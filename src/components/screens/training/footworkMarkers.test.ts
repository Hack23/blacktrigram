/**
 * Tests for getFootworkMarkers (pure drill-pattern waypoints)
 */

import { describe, expect, it } from "vitest";
import { getFootworkMarkers } from "./footworkMarkers";

describe("getFootworkMarkers", () => {
  it("offsets circular_left waypoints around the center with 1-based labels", () => {
    const markers = getFootworkMarkers("circular_left", [10, 1, 20]);
    expect(markers).toHaveLength(4);
    expect(markers[0].position).toEqual([12, 1, 20]);
    expect(markers[1].position).toEqual([10, 1, 18]);
    expect(markers.map((m) => m.label)).toEqual(["1", "2", "3", "4"]);
  });

  it("returns mirrored waypoints for circular_right", () => {
    const markers = getFootworkMarkers("circular_right", [0, 0, 0]);
    expect(markers[1].position).toEqual([0, 0, 2]);
    expect(markers[3].position).toEqual([0, 0, -2]);
  });

  it("returns no markers for the none pattern", () => {
    expect(getFootworkMarkers("none", [0, 0, 0])).toEqual([]);
  });

  it("returns [] for unknown patterns from untyped callers instead of throwing", () => {
    expect(() =>
      getFootworkMarkers("moonwalk" as never, [0, 0, 0]),
    ).not.toThrow();
    expect(getFootworkMarkers("moonwalk" as never, [0, 0, 0])).toEqual([]);
    expect(getFootworkMarkers(undefined as never, [0, 0, 0])).toEqual([]);
  });

  it("falls back to 0 for non-finite center coordinates per axis", () => {
    const markers = getFootworkMarkers("shuffle_practice", [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      5,
    ]);
    expect(markers[0].position).toEqual([0, 0, 5]);
    markers.forEach((marker) => {
      marker.position.forEach((coord) => {
        expect(Number.isFinite(coord)).toBe(true);
      });
    });
  });

  it("every documented pattern yields finite, labeled waypoints", () => {
    const patterns = [
      "circular_left",
      "circular_right",
      "pivot_combo",
      "triangle_step",
      "slide_drill",
      "shuffle_practice",
    ] as const;
    for (const pattern of patterns) {
      const markers = getFootworkMarkers(pattern, [1, 2, 3]);
      expect(markers.length, pattern).toBeGreaterThan(0);
      markers.forEach((marker, index) => {
        expect(marker.label).toBe(String(index + 1));
        marker.position.forEach((coord) => {
          expect(Number.isFinite(coord)).toBe(true);
        });
        expect(marker.position[1]).toBe(2); // y stays at center height
      });
    }
  });
});
