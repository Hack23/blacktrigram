/**
 * Vital point marker helpers.
 *
 * Filtering, colour and pulse of a marker are pure functions of the point and
 * its interaction state, kept out of the React Three Fiber component so they
 * can be asserted without a renderer.
 *
 * @module components/shared/three/effects/vitalPointMarker
 * @korean 급소표시기계산
 */

import { getVitalPointSeverityColor } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import type { VitalPoint } from "../../../../systems/vitalpoint/types";
import { KOREAN_COLORS } from "../../../../types/constants";
import { VitalPointSeverity } from "../../../../types/common";
import type { BodyRegionFilter } from "./VitalPointMarkers3D";

/**
 * Points that survive the region, severity and search filters.
 *
 * Exported so the filter can be asserted directly: the previous tests rebuilt
 * the same `startsWith` predicates by hand, which passed even when the
 * component's own filter drifted.
 *
 * @korean 급소필터
 */
export function filterVitalPoints(
  points: readonly VitalPoint[],
  options: {
    readonly severityFilter?: readonly VitalPointSeverity[];
    readonly regionFilter?: BodyRegionFilter;
    readonly searchQuery?: string | undefined;
  },
): VitalPoint[] {
  let visible = [...points];
  const { severityFilter, regionFilter = "all", searchQuery = "" } = options;
  if (severityFilter && severityFilter.length > 0) {
    visible = visible.filter((vp) => severityFilter.includes(vp.severity));
  }
  if (regionFilter !== "all") {
    if (regionFilter === "arms") {
      visible = visible.filter(
        (vp) => vp.id.startsWith("arm_left_") || vp.id.startsWith("arm_right_"),
      );
    } else if (regionFilter === "legs") {
      visible = visible.filter(
        (vp) => vp.id.startsWith("leg_left_") || vp.id.startsWith("leg_right_"),
      );
    } else {
      const prefix = `${regionFilter}_`;
      visible = visible.filter((vp) => vp.id.startsWith(prefix));
    }
  }
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    visible = visible.filter(
      (vp) =>
        vp.names.korean.toLowerCase().includes(query) ||
        vp.names.english.toLowerCase().includes(query) ||
        vp.names.romanized.toLowerCase().includes(query) ||
        vp.id.toLowerCase().includes(query),
    );
  }
  return visible;
}

/**
 * Colour of one marker: gold when selected, cyan when hovered, otherwise the
 * severity heat colour.
 *
 * @korean 급소색상
 */
export function vitalPointMarkerColor(
  severity: VitalPointSeverity,
  state: { readonly selected?: boolean; readonly hovered?: boolean },
): number {
  if (state.selected) return KOREAN_COLORS.ACCENT_GOLD;
  if (state.hovered) return KOREAN_COLORS.PRIMARY_CYAN;
  return getVitalPointSeverityColor(severity);
}

/**
 * Breathing scale of a marker's core at a given clock time.
 *
 * Selected or hovered markers breathe fastest and widest, lethal and critical
 * points a little less, the rest gently; all of them around 1.0, so the pulse
 * never compounds with the marker's own radius.
 *
 * @korean 급소박동
 */
export function vitalPointPulse(
  elapsed: number,
  options: {
    readonly severity: VitalPointSeverity;
    readonly hot: boolean;
  },
): number {
  const isUrgent =
    options.severity === VitalPointSeverity.LETHAL ||
    options.severity === VitalPointSeverity.CRITICAL;
  const amplitude = options.hot ? 0.14 : isUrgent ? 0.07 : 0.04;
  const speed = options.hot ? 5.5 : isUrgent ? 3.2 : 2.1;
  return 1 + Math.sin(elapsed * speed) * amplitude;
}

/**
 * Advance one marker's meshes for a frame of the clock.
 *
 * The core breathes around 1.0 at the amplitude its severity and hot state
 * earn, and a hot marker's targeting ring spins. Both meshes are optional: a
 * marker can be mounted before its children are attached, and a missing node
 * is not an error.
 *
 * @korean 급소표시기진행
 */
export function advanceVitalPointMarker(
  elapsed: number,
  options: {
    readonly severity: VitalPointSeverity;
    readonly hot: boolean;
    readonly core: { scale: { setScalar: (value: number) => void } } | null;
    readonly ring: { rotation: { z: number } } | null;
  },
): void {
  options.core?.scale.setScalar(
    vitalPointPulse(elapsed, { severity: options.severity, hot: options.hot }),
  );
  if (options.ring && options.hot) options.ring.rotation.z += RING_SPIN_PER_FRAME;
}

/** Radians the targeting ring turns per frame while its marker is hot. */
export const RING_SPIN_PER_FRAME = 0.04;
