/**
 * Visual budget of the rooftop dojang per device performance tier.
 *
 * Quality is driven by the device tier, never by the pixel scale of the arena:
 * a small window on a fast desktop still gets the full scene.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 옥상도장품질설정
 */

import type { PerformanceTier } from "../../../../../types/constants/performance";

export interface ArenaQuality {
  /** Rain streaks, animated on the GPU (0 disables rain) */
  readonly rainDrops: number;
  /** Air-traffic lights drifting between the towers */
  readonly trafficLights: number;
  /** Mirror neon and skyline in the wet floor (per-fragment cost) */
  readonly wetReflections: boolean;
  /** Practical lights (desk glow, lanterns, work lamps) and animated prop LEDs */
  readonly practicalLights: boolean;
}

export const ARENA_QUALITY: Readonly<Record<PerformanceTier, ArenaQuality>> = {
  low: { rainDrops: 0, trafficLights: 0, wetReflections: false, practicalLights: false },
  medium: { rainDrops: 160, trafficLights: 6, wetReflections: false, practicalLights: false },
  "mobile-high": { rainDrops: 240, trafficLights: 8, wetReflections: true, practicalLights: true },
  high: { rainDrops: 600, trafficLights: 14, wetReflections: true, practicalLights: true },
};
