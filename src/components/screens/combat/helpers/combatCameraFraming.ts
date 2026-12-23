export type WorldPoint = readonly [number, number, number];

/** Height the camera looks at: the fighters' chests. */
export const FRAMING_HEIGHT = 1.05;

/**
 * Camera rise per meter of distance. Kept low so the horizon, and with it the
 * skyline behind the rooftop, stays in view above the fighters' heads.
 */
const CAMERA_PITCH = 0.19;

export interface CombatFraming {
  readonly x: number;
  readonly z: number;
  readonly distance: number;
}

/** Fits both fighters inside the part of the screen not occupied by the HUD. */
export function getCombatFraming(
  first: WorldPoint,
  second: WorldPoint,
  aspect: number,
  fov: number,
): CombatFraming {
  const horizontalFov = Math.tan(fov * Math.PI / 360) * Math.max(aspect, 0.01);
  const halfWidth = Math.abs(first[0] - second[0]) * 0.5 + 0.95;
  const halfDepth = Math.abs(first[2] - second[2]) * 0.5;
  return {
    x: (first[0] + second[0]) * 0.5,
    z: (first[2] + second[2]) * 0.5,
    distance: Math.max(4.5, halfWidth / (horizontalFov * (aspect < 1 ? 0.86 : 0.65))) + halfDepth,
  };
}

/** World position of a camera that shows the given framing. */
export function getCameraPosition({ x, z, distance }: CombatFraming): WorldPoint {
  return [x, FRAMING_HEIGHT + distance * CAMERA_PITCH, z + distance];
}
