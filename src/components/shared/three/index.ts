/**
 * Barrel exports for shared/three module
 *
 * Only re-exports symbols that are actually consumed through this barrel.
 * Components used via direct imports (e.g., from "./effects/DamageNumbers")
 * are NOT re-exported here to avoid dead code.
 *
 * @module components/shared/three
 * @korean 공유3D컴포넌트
 */

export { ArenaLocationBadge } from "./ui/ArenaLocationBadge";

export type { BodyRegionFilter } from "./ui/VitalPointOverlayControlsHtml";

export { default as VitalPointMarkers3D } from "./effects/VitalPointMarkers3D";

export { Player3DWithTransitions } from "./models/Player3DWithTransitions";

export { BackgroundScene3D } from "./scene/BackgroundScene3D";

