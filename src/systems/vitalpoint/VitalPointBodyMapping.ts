/**
 * VitalPointBodyMapping - Anatomically correct vital point placement in 3D body space
 *
 * **Korean**: 급소 신체 좌표 매핑 (Vital Point Body Coordinate Mapping)
 *
 * Maps the 2D sprite-space vital point coordinates from `VitalPointsData`
 * (x: 68-136 with 102 = body center, y: 30-245 with y increasing downward)
 * into 3D body-local positions that scale with each fighter's
 * {@link PhysicalAttributes}: height, head/neck size, leg length and shoulder
 * width all shift the markers so they hug the actual body of the archetype.
 *
 * ### Mapping anchors (sprite Y -> body height)
 *
 * Piecewise-linear interpolation through anatomical landmarks so markers stay
 * accurate for every build:
 *
 * | Sprite Y | Landmark   | Body height (meters)                |
 * |----------|------------|-------------------------------------|
 * | 30       | Crown      | totalHeight                         |
 * | 90       | Throat     | totalHeight - headSize              |
 * | 110      | Shoulder   | totalHeight - headSize - neckLength |
 * | 175      | Groin      | legLength + footHeight              |
 * | 205      | Knee       | footHeight + shinLength             |
 * | 235      | Ankle      | footHeight                          |
 * | 245      | Feet       | 0                                   |
 *
 * Lateral (X) offsets scale with shoulder width, and depth (Z) classifies each
 * point as front / back / side of the body with a torso depth derived from
 * body weight.
 *
 * @module systems/vitalpoint/VitalPointBodyMapping
 * @category Vital Point System
 * @korean 급소신체좌표매핑
 */

import type { PhysicalAttributes, Position } from "@/types";
import { VitalPointSeverity } from "@/types/common";
import { KOREAN_COLORS } from "@/types/constants";
import { cmToMeters } from "@/utils/characterScaling";

/**
 * Sprite-space calibration of the vital point chart.
 *
 * Derived from the actual `VITAL_POINTS_DATA` coordinate ranges:
 * x spans 68 (left hand) - 136 (right hand) with 102 as body center,
 * y spans 30 (crown) - 245 (soles).
 *
 * @korean 스프라이트경계
 */
export const VITAL_POINT_SPRITE_BOUNDS = {
  /** Body center on the sprite X axis */
  centerX: 102,
  /** Half-width of the sprite X span (hands at +/- 34) */
  halfWidth: 34,
  /** Sprite Y of the crown of the head */
  crownY: 30,
  /** Sprite Y of the soles of the feet */
  feetY: 245,
} as const;

/** Ankle / foot height in meters (matches skeleton rig foot bone). */
const FOOT_HEIGHT = 0.05;

/** Ratio of leg length used for the shin segment (matches skeleton rig). */
const SHIN_LEG_RATIO = 0.45;

/** Multiplier taking shoulder half-width to the hand-out lateral span. */
const LATERAL_SPREAD_FACTOR = 1.25;

/** Half-depth of the torso for a 75 kg fighter in meters. */
const TORSO_DEPTH_BASE = 0.12;

/**
 * Where a vital point sits in depth relative to the body center.
 *
 * @korean 급소깊이분류
 */
export type VitalPointDepthClass = "front" | "back" | "side";

/** Point IDs on the posterior chain of the body. */
const BACK_POINT_PATTERN =
  /back_skull|spine|lower_back|shoulder_blade|kidney|tailbone|calf|achilles|tricep|mastoid/;

/** Point IDs on the anterior chain of the body. */
const FRONT_POINT_PATTERN =
  /throat|sternum|solar|heart|abs|navel|diaphragm|groin|bladder|philtrum|nose|chin|jaw|eye|collarbone|ribs_floating|liver|spleen|knee|shin|foot|bicep|femoral/;

/**
 * Classify a vital point as front, back or side of the body.
 *
 * @param vitalPointId - Unique vital point identifier (e.g. `torso_heart`)
 * @returns Depth classification used for the Z offset
 * @korean 급소깊이분류
 */
export function getVitalPointDepthClass(
  vitalPointId: string,
): VitalPointDepthClass {
  if (BACK_POINT_PATTERN.test(vitalPointId)) return "back";
  if (FRONT_POINT_PATTERN.test(vitalPointId)) return "front";
  return "side";
}

/**
 * Physical attributes of an average fighter used when none are supplied.
 *
 * Matches {@link REFERENCE_ATTRIBUTES} in bodyRenderingConstants.
 *
 * @korean 기본신체속성
 */
export const DEFAULT_BODY_ATTRIBUTES: PhysicalAttributes = {
  weight: 75,
  legLength: 95,
  armLength: 75,
  muscleMass: 35,
  fatMass: 12,
  age: 30,
  totalHeight: 178,
  torsoLength: 58,
  headSize: 22,
  neckLength: 10,
  shoulderWidth: 43,
  walkSpeed: 1.8, // canonical BASE_WALK_SPEED_MPS
  runSpeed: 3.42,
  acceleration: 30.0, // BASE_MOVEMENT_ACCELERATION
};

/** Options shared by the mapping helpers. */
export interface VitalPointMappingOptions {
  /** Fighter build to align markers with. Defaults to an average build. */
  readonly physicalAttributes?: PhysicalAttributes;
}

interface BodyLandmarksMeters {
  readonly headTop: number;
  readonly throat: number;
  readonly shoulder: number;
  readonly groin: number;
  readonly knee: number;
  readonly ankle: number;
}

/**
 * Compute anatomical landmark heights (meters above ground) for a build.
 *
 * @param attributes - Fighter physical attributes (centimeters)
 * @returns Landmark heights in meters
 * @korean 신체기준점계산
 */
function computeLandmarks(
  attributes: PhysicalAttributes,
): BodyLandmarksMeters {
  const totalHeight = cmToMeters(attributes.totalHeight);
  const headSize = cmToMeters(attributes.headSize);
  const neckLength = cmToMeters(attributes.neckLength);
  const legLength = cmToMeters(attributes.legLength);
  const shin = legLength * SHIN_LEG_RATIO;

  return {
    headTop: totalHeight,
    throat: totalHeight - headSize,
    shoulder: totalHeight - headSize - neckLength,
    groin: legLength + FOOT_HEIGHT,
    knee: FOOT_HEIGHT + shin,
    ankle: FOOT_HEIGHT,
  };
}

/**
 * Piecewise-linear sprite Y -> body height mapping through anatomical anchors.
 *
 * @param spriteY - Y coordinate in sprite space (30 = crown, 245 = feet)
 * @param landmarks - Landmark heights for the fighter build
 * @returns Height above ground in meters (clamped to the body)
 * @korean 높이보간
 */
function interpolateHeight(
  spriteY: number,
  landmarks: BodyLandmarksMeters,
): number {
  const anchors: ReadonlyArray<readonly [number, number]> = [
    [VITAL_POINT_SPRITE_BOUNDS.feetY, 0],
    [235, landmarks.ankle],
    [205, landmarks.knee],
    [175, landmarks.groin],
    [110, landmarks.shoulder],
    [90, landmarks.throat],
    [VITAL_POINT_SPRITE_BOUNDS.crownY, landmarks.headTop],
  ];

  const clampedY = Math.min(
    VITAL_POINT_SPRITE_BOUNDS.feetY,
    Math.max(VITAL_POINT_SPRITE_BOUNDS.crownY, spriteY),
  );

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [yLow, hLow] = anchors[i];
    const [yHigh, hHigh] = anchors[i + 1];
    if (clampedY <= yLow && clampedY >= yHigh) {
      const span = yLow - yHigh;
      if (span === 0) return hLow;
      const t = (yLow - clampedY) / span;
      return hLow + (hHigh - hLow) * t;
    }
  }

  return 0;
}

/**
 * Map a vital point's 2D chart position to 3D body-local coordinates.
 *
 * The returned position is relative to the character's ground origin:
 * X = lateral offset (meters, +X = fighter's left side of the sprite),
 * Y = height above ground, Z = depth (positive = in front of the body).
 *
 * @param vitalPointId - Point identifier (used for depth classification)
 * @param position2D - Sprite-space position from the vital point database
 * @param options - Mapping options (physical attributes)
 * @returns `[x, y, z]` in body-local meters
 *
 * @example
 * ```typescript
 * const pos = getVitalPointBodyPosition("torso_heart", { x: 98, y: 130 }, {
 *   physicalAttributes: MUSA_PHYSICAL,
 * });
 * // Heart sits at chest height in front of the sternum
 * ```
 *
 * @korean 급소3D위치계산
 */
export function getVitalPointBodyPosition(
  vitalPointId: string,
  position2D: Position,
  options: VitalPointMappingOptions = {},
): [number, number, number] {
  const attributes = options.physicalAttributes ?? DEFAULT_BODY_ATTRIBUTES;
  const landmarks = computeLandmarks(attributes);

  // Height through anatomical anchors
  const y = interpolateHeight(position2D.y, landmarks);

  // Lateral offset scaled by shoulder width (hands sit slightly outside)
  const lateralHalfSpan =
    (cmToMeters(attributes.shoulderWidth) / 2) * LATERAL_SPREAD_FACTOR;
  const normalizedX =
    (position2D.x - VITAL_POINT_SPRITE_BOUNDS.centerX) /
    VITAL_POINT_SPRITE_BOUNDS.halfWidth;
  const x = normalizedX * lateralHalfSpan;

  // Depth offset scaled by body mass
  const torsoDepth = TORSO_DEPTH_BASE * Math.sqrt(attributes.weight / 75);
  const depthClass = getVitalPointDepthClass(vitalPointId);
  const z =
    depthClass === "front"
      ? torsoDepth
      : depthClass === "back"
        ? -torsoDepth
        : 0;

  return [x, y, z];
}

/** Base marker radius (meters) per severity level. */
const SEVERITY_MARKER_RADIUS: Readonly<Record<VitalPointSeverity, number>> = {
  [VitalPointSeverity.LETHAL]: 0.042,
  [VitalPointSeverity.CRITICAL]: 0.037,
  [VitalPointSeverity.MAJOR]: 0.032,
  [VitalPointSeverity.MODERATE]: 0.027,
  [VitalPointSeverity.MINOR]: 0.022,
};

/**
 * Marker radius for a severity level, adjusted for body build and scale.
 *
 * Heavier fighters present marginally larger target markers (clamped so the
 * visual difference stays subtle).
 *
 * @param severity - Vital point severity
 * @param options - Mapping options plus an extra scale multiplier
 * @returns Marker radius in meters
 * @korean 급소반경계산
 */
export function getVitalPointMarkerRadius(
  severity: VitalPointSeverity,
  options: VitalPointMappingOptions & { readonly scale?: number } = {},
): number {
  const attributes = options.physicalAttributes ?? DEFAULT_BODY_ATTRIBUTES;
  const scale = options.scale ?? 1;
  const buildFactor = Math.min(
    1.15,
    Math.max(0.9, 1 + (attributes.weight - 75) / 750),
  );
  return SEVERITY_MARKER_RADIUS[severity] * buildFactor * scale;
}

/**
 * Unified severity color scheme shared by all vital point visualizations.
 *
 * Heat progression: green (minor) -> cyan -> gold -> orange -> red (lethal).
 *
 * @korean 급소심각도색상
 */
export const VITAL_POINT_SEVERITY_COLORS: Readonly<
  Record<VitalPointSeverity, number>
> = {
  [VitalPointSeverity.MINOR]: KOREAN_COLORS.ACCENT_GREEN,
  [VitalPointSeverity.MODERATE]: KOREAN_COLORS.PRIMARY_CYAN,
  [VitalPointSeverity.MAJOR]: KOREAN_COLORS.ACCENT_GOLD,
  [VitalPointSeverity.CRITICAL]: KOREAN_COLORS.SECONDARY_ORANGE,
  [VitalPointSeverity.LETHAL]: KOREAN_COLORS.ACCENT_RED,
};

/**
 * Get the unified display color for a vital point severity.
 *
 * @param severity - Vital point severity
 * @returns Color as a Three.js hex number
 * @korean 심각도색상가져오기
 */
export function getVitalPointSeverityColor(
  severity: VitalPointSeverity,
): number {
  return (
    VITAL_POINT_SEVERITY_COLORS[severity] ?? KOREAN_COLORS.PRIMARY_CYAN
  );
}

/**
 * Compose all marker positions for a set of vital points on one fighter.
 *
 * Convenience helper used by screens to keep combat / training placement
 * consistent.
 *
 * @param points - Vital points with sprite-space positions
 * @param options - Mapping options (physical attributes)
 * @returns Map of vital point id -> body-local `[x, y, z]`
 * @korean 급소위치배치
 */
export function buildVitalPointPlacements<
  T extends { readonly id: string; readonly position: Position },
>(
  points: readonly T[],
  options: VitalPointMappingOptions = {},
): Map<string, [number, number, number]> {
  const placements = new Map<string, [number, number, number]>();
  for (const point of points) {
    placements.set(
      point.id,
      getVitalPointBodyPosition(point.id, point.position, options),
    );
  }
  return placements;
}

/** Exposed for validation: internal mapping helpers used by tests. */
export const __testing = {
  computeLandmarks,
  interpolateHeight,
  FOOT_HEIGHT,
  SHIN_LEG_RATIO,
  LATERAL_SPREAD_FACTOR,
  TORSO_DEPTH_BASE,
};
