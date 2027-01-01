import type { FootworkDrill } from "./components/FootworkDrillsOverlayHtml";

type Point = [number, number, number];

export type FootworkDrillPattern = Exclude<FootworkDrill, "free_practice"> | "none";

const PATTERNS: Readonly<Record<FootworkDrillPattern, readonly (readonly [number, number])[]>> = {
  circular_left: [[2, 0], [0, -2], [-2, 0], [0, 2]],
  circular_right: [[2, 0], [0, 2], [-2, 0], [0, -2]],
  pivot_combo: [[0, 0], [-0.5, 0.5], [0, 0], [0.5, 0.5]],
  triangle_step: [[0, 0], [0, -0.6], [0.45, 0], [0, 0]],
  slide_drill: [[0, 0], [0, -0.3], [0.3, 0], [0, 0.3], [-0.3, 0]],
  shuffle_practice: [[0, 0], [0, -0.24], [0, -0.48], [0, -0.72]],
  none: [],
};

/** Sanitize a center coordinate: non-finite components fall back to 0. */
const sanitizeCoordinate = (value: number): number =>
  Number.isFinite(value) ? value : 0;

/**
 * Returns the same numbered waypoints for the scene, HUD, and drill progress.
 * Unknown patterns (from untyped callers) yield no markers instead of
 * throwing, and non-finite center coordinates fall back to 0 per axis.
 */
export function getFootworkMarkers(pattern: FootworkDrillPattern, center: Point): readonly { readonly position: Point; readonly label: string }[] {
  const waypoints = PATTERNS[pattern];
  if (!waypoints) return [];
  const [x, y, z] = center ?? [0, 0, 0];
  const cx = sanitizeCoordinate(x);
  const cy = sanitizeCoordinate(y);
  const cz = sanitizeCoordinate(z);
  return waypoints.map(([dx, dz], index) => ({
    position: [cx + dx, cy, cz + dz] as Point,
    label: String(index + 1),
  }));
}
