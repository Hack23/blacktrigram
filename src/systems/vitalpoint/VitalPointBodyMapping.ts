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
 * ### Lateral / depth placement
 *
 * Heights come from the chart, but lateral (X) and depth (Z) placement are
 * NOT read raw from the sprite: the chart's X axis mixes left/right body
 * sides with front/back drawing offsets, which previously floated centerline
 * points (spine, back skull, tailbone) ~17cm beside the body. Points whose
 * chart X/Z semantics are misleading carry explicit entries in
 * {@link VITAL_POINT_ANATOMY_OVERRIDES}; all other points keep the chart
 * lateral scaled by shoulder width and the front/back/side depth class.
 *
 * ### Bone attachment
 *
 * Every point also declares the skeleton bone it belongs to
 * ({@link VITAL_POINT_BONE_ANCHORS}). {@link getVitalPointAttachment} converts
 * the desired bind-pose position into that bone's local space so renderers
 * can parent markers to the fighter's bones — markers then follow the
 * rendered pose (crouch, kick, turn) instead of hovering at a static
 * standing-pose offset.
 *
 * @module systems/vitalpoint/VitalPointBodyMapping
 * @category Vital Point System
 * @korean 급소신체좌표매핑
 */

import * as THREE from "three";
import type { PhysicalAttributes, Position } from "@/types";
import { VitalPointSeverity } from "@/types/common";
import { KOREAN_COLORS } from "@/types/constants";
import { BoneName } from "@/types/skeletal";
import type { SkeletalRig } from "@/types/skeletal";
import { cmToMeters } from "@/utils/characterScaling";
import { createScaledHumanoidRig } from "../animation/builders/SkeletonRig";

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
 * Used only for points without an explicit anatomy override; the override
 * table always wins (see {@link VITAL_POINT_ANATOMY_OVERRIDES}).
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
 * Explicit lateral/depth placement for points whose sprite-chart X/Z would
 * misplace them on the body.
 *
 * `lateral` is a fraction of the lateral half-span (shoulder half-width ×
 * {@link LATERAL_SPREAD_FACTOR}); sign follows the chart convention
 * (+X = fighter's left of the sprite… i.e. chart right in data terms).
 * `depthScale` multiplies torso depth: +1 front surface, -1 back surface,
 * 0 on the body's side plane.
 *
 * Centerline structures (spine chain, back skull, tailbone) MUST have
 * lateral 0 — reading their chart X literally floated them beside the body.
 *
 * @korean 급소해부학교정
 */
export interface VitalPointAnatomyOverride {
  readonly lateral: number;
  readonly depthScale: number;
}

export const VITAL_POINT_ANATOMY_OVERRIDES: Readonly<
  Record<string, VitalPointAnatomyOverride>
> = {
  // Head: temple/ear/mastoid/side-neck live on the skull/neck sides, not the
  // forehand center the chart X implies; back skull is centerline-back.
  head_temple: { lateral: -0.34, depthScale: 0 },
  head_ear: { lateral: -0.42, depthScale: 0 },
  head_mastoid: { lateral: -0.48, depthScale: -0.6 },
  head_side_neck: { lateral: -0.4, depthScale: 0.15 },
  head_back_skull: { lateral: 0, depthScale: -1 },
  // Spine chain + tailbone are centerline posterior structures.
  torso_spine_upper: { lateral: 0, depthScale: -1 },
  torso_spine_mid: { lateral: 0, depthScale: -1 },
  torso_lower_back: { lateral: 0, depthScale: -1 },
  torso_tailbone: { lateral: 0, depthScale: -1 },
  // Kidneys sit either side of the spine on the back.
  torso_kidney_left: { lateral: -0.3, depthScale: -1 },
  torso_kidney_right: { lateral: 0.3, depthScale: -1 },
  // Shoulder blades: posterior, wide.
  torso_shoulder_blade_left: { lateral: -0.78, depthScale: -1 },
  torso_shoulder_blade_right: { lateral: 0.78, depthScale: -1 },
};

/**
 * Skeleton bone each vital point is anchored to. Markers attached to these
 * bones follow the rendered pose; limb points sit on their limb segment,
 * centerline points on the nearest spine/head bone.
 *
 * @korean 급소뼈고정
 */
export const VITAL_POINT_BONE_ANCHORS: Readonly<Record<string, BoneName>> = {
  // Head (12)
  head_temple: BoneName.HEAD,
  head_jaw: BoneName.HEAD,
  head_nose: BoneName.HEAD,
  head_eye: BoneName.HEAD,
  head_ear: BoneName.HEAD,
  head_back_skull: BoneName.HEAD,
  head_crown: BoneName.HEAD,
  head_philtrum: BoneName.HEAD,
  head_mastoid: BoneName.HEAD,
  head_chin: BoneName.HEAD,
  head_side_neck: BoneName.NECK,
  head_throat: BoneName.NECK,
  // Torso (24)
  torso_solar_plexus: BoneName.SPINE_UPPER,
  torso_heart: BoneName.SPINE_UPPER,
  torso_liver: BoneName.SPINE_UPPER,
  torso_spleen: BoneName.SPINE_UPPER,
  torso_ribs_floating: BoneName.SPINE_UPPER,
  torso_sternum: BoneName.SPINE_UPPER,
  torso_spine_upper: BoneName.SPINE_UPPER,
  torso_spine_mid: BoneName.SPINE_MIDDLE,
  torso_kidney_left: BoneName.SPINE_LOWER,
  torso_kidney_right: BoneName.SPINE_LOWER,
  torso_lower_back: BoneName.SPINE_LOWER,
  torso_groin: BoneName.PELVIS,
  torso_bladder: BoneName.PELVIS,
  torso_tailbone: BoneName.PELVIS,
  torso_collarbone_left: BoneName.SPINE_UPPER,
  torso_collarbone_right: BoneName.SPINE_UPPER,
  torso_armpit_nerve: BoneName.SPINE_UPPER,
  torso_abs_center: BoneName.SPINE_UPPER,
  torso_diaphragm: BoneName.SPINE_UPPER,
  torso_side_ribs_left: BoneName.SPINE_UPPER,
  torso_side_ribs_right: BoneName.SPINE_UPPER,
  torso_navel: BoneName.SPINE_UPPER,
  torso_shoulder_blade_left: BoneName.SPINE_UPPER,
  torso_shoulder_blade_right: BoneName.SPINE_UPPER,
  // Arms (17)
  arm_left_shoulder: BoneName.SHOULDER_L,
  arm_left_bicep: BoneName.UPPER_ARM_L,
  arm_left_tricep: BoneName.UPPER_ARM_L,
  arm_left_elbow: BoneName.ELBOW_L,
  arm_left_forearm: BoneName.FOREARM_L,
  arm_left_radial_nerve: BoneName.FOREARM_L,
  arm_left_ulnar_nerve: BoneName.FOREARM_L,
  arm_left_wrist: BoneName.WRIST_L,
  arm_left_hand: BoneName.HAND_L,
  arm_right_shoulder: BoneName.SHOULDER_R,
  arm_right_bicep: BoneName.UPPER_ARM_R,
  arm_right_tricep: BoneName.UPPER_ARM_R,
  arm_right_elbow: BoneName.ELBOW_R,
  arm_right_forearm: BoneName.FOREARM_R,
  arm_right_radial_nerve: BoneName.FOREARM_R,
  arm_right_ulnar_nerve: BoneName.FOREARM_R,
  arm_right_wrist: BoneName.WRIST_R,
  arm_right_hand: BoneName.HAND_R,
  // Legs (17)
  leg_left_femoral_nerve: BoneName.THIGH_L,
  leg_left_thigh: BoneName.THIGH_L,
  leg_left_knee: BoneName.KNEE_L,
  leg_left_peroneal_nerve: BoneName.KNEE_L,
  leg_left_shin: BoneName.SHIN_L,
  leg_left_calf: BoneName.SHIN_L,
  leg_left_ankle: BoneName.FOOT_L,
  leg_left_achilles: BoneName.FOOT_L,
  leg_left_foot: BoneName.FOOT_L,
  leg_right_femoral_nerve: BoneName.THIGH_R,
  leg_right_thigh: BoneName.THIGH_R,
  leg_right_knee: BoneName.KNEE_R,
  leg_right_peroneal_nerve: BoneName.KNEE_R,
  leg_right_shin: BoneName.SHIN_R,
  leg_right_calf: BoneName.SHIN_R,
  leg_right_ankle: BoneName.FOOT_R,
  leg_right_achilles: BoneName.FOOT_R,
  leg_right_foot: BoneName.FOOT_R,
};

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
 * Height comes from the anatomical landmark interpolation; lateral/depth
 * come from {@link VITAL_POINT_ANATOMY_OVERRIDES} when present, else the
 * chart X scaled by shoulder width and the regex depth class.
 *
 * @param vitalPointId - Point identifier (used for anatomy overrides / depth)
 * @param position2D - Sprite-space position from the vital point database
 * @param options - Mapping options (physical attributes)
 * @returns `[x, y, z]` in body-local meters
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

  // Lateral span scaled by shoulder width (hands sit slightly outside)
  const lateralHalfSpan =
    (cmToMeters(attributes.shoulderWidth) / 2) * LATERAL_SPREAD_FACTOR;

  // Depth offset scaled by body mass
  const torsoDepth = TORSO_DEPTH_BASE * Math.sqrt(attributes.weight / 75);

  const override = VITAL_POINT_ANATOMY_OVERRIDES[vitalPointId];
  if (override) {
    return [
      override.lateral * lateralHalfSpan,
      y,
      override.depthScale * torsoDepth,
    ];
  }

  const normalizedX =
    (position2D.x - VITAL_POINT_SPRITE_BOUNDS.centerX) /
    VITAL_POINT_SPRITE_BOUNDS.halfWidth;
  const x = normalizedX * lateralHalfSpan;

  const depthClass = getVitalPointDepthClass(vitalPointId);
  const z =
    depthClass === "front"
      ? torsoDepth
      : depthClass === "back"
        ? -torsoDepth
        : 0;

  return [x, y, z];
}

/**
 * Bone-space attachment for a vital point marker.
 *
 * `desired` is the anatomical bind-pose position in fighter-root space
 * (what {@link getVitalPointBodyPosition} returns). `offsetLocal` expresses
 * that same point in the anchor bone's local space, so a renderer can place
 * the marker at `anchorBoneWorldMatrix × offsetLocal` every frame and the
 * marker follows the rendered pose exactly.
 */
export interface VitalPointAttachment {
  readonly bone: BoneName;
  readonly desired: readonly [number, number, number];
  readonly offsetLocal: readonly [number, number, number];
}

const attachmentCache = new Map<string, VitalPointAttachment>();

function attributesCacheKey(attributes: PhysicalAttributes): string {
  return [
    attributes.totalHeight,
    attributes.shoulderWidth,
    attributes.legLength,
    attributes.torsoLength,
    attributes.headSize,
    attributes.neckLength,
    attributes.weight,
  ].join("|");
}

/** Compose a custom-rig bone's bind-pose world matrix (root at identity). */
function bindBoneWorldMatrix(boneName: BoneName, attributes: PhysicalAttributes): THREE.Matrix4 {
  const rig = createScaledHumanoidRig(attributes);
  const bone = rig.bones.get(boneName);
  if (!bone) {
    throw new Error(`VitalPointBodyMapping: rig has no bone ${boneName}`);
  }
  const chain: typeof bone[] = [];
  let current: typeof bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  const world = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  for (const b of chain) {
    local.compose(b.position, quat.setFromEuler(b.rotation), b.scale);
    world.multiply(local);
  }
  return world;
}

/**
 * Resolve a point's bone anchor + bone-local offset for a fighter build.
 *
 * @param point - Vital point with sprite-space chart position
 * @param options - Mapping options (physical attributes)
 * @returns Attachment: anchor bone, desired bind position, bone-local offset
 * @korean 급소뼈고정계산
 */
export function getVitalPointAttachment(
  point: { readonly id: string; readonly position: Position },
  options: VitalPointMappingOptions = {},
): VitalPointAttachment {
  const attributes = options.physicalAttributes ?? DEFAULT_BODY_ATTRIBUTES;
  const cacheKey = `${point.id}|${attributesCacheKey(attributes)}`;
  const cached = attachmentCache.get(cacheKey);
  if (cached) return cached;

  const desired = getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes: attributes,
  });
  const bone = VITAL_POINT_BONE_ANCHORS[point.id] ?? BoneName.SPINE_UPPER;
  const bindInverse = bindBoneWorldMatrix(bone, attributes).invert();
  const offset = new THREE.Vector3(...desired).applyMatrix4(bindInverse);

  const attachment: VitalPointAttachment = {
    bone,
    desired,
    offsetLocal: [offset.x, offset.y, offset.z],
  };
  attachmentCache.set(cacheKey, attachment);
  return attachment;
}

/** Scratch objects for {@link getLiveVitalPointPosition} (single-threaded). */
const liveScratch = {
  world: new THREE.Matrix4(),
  local: new THREE.Matrix4(),
  quat: new THREE.Quaternion(),
  offset: new THREE.Vector3(),
};

/**
 * Resolve a marker's live position in fighter-root space from its bone
 * attachment and a rig posed by the active animation:
 * `anchorBoneWorldMatrix × offsetLocal`. At bind pose this reproduces
 * `attachment.desired` exactly; as bones rotate/translate the marker rides
 * its anchor bone.
 *
 * @param attachment - From {@link getVitalPointAttachment} (build must match the rig's)
 * @param rig - Live rig owned by the renderer (e.g. SkeletalPlayer3D)
 * @param out - Optional vector to write into (avoids allocation per frame)
 * @returns Live position in fighter-root space
 * @korean 급소실시간위치계산
 */
export function getLiveVitalPointPosition(
  attachment: VitalPointAttachment,
  rig: SkeletalRig,
  out?: THREE.Vector3,
): THREE.Vector3 {
  const bone = rig.bones.get(attachment.bone);
  if (!bone) {
    throw new Error(`VitalPointBodyMapping: rig has no bone ${attachment.bone}`);
  }
  const chain: typeof bone[] = [];
  let current: typeof bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  const { world, local, quat, offset } = liveScratch;
  world.identity();
  for (const b of chain) {
    local.compose(b.position, quat.setFromEuler(b.rotation), b.scale);
    world.multiply(local);
  }
  offset.set(...attachment.offsetLocal);
  const result = offset.applyMatrix4(world);
  if (out) {
    out.copy(result);
    return out;
  }
  return result.clone();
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
  bindBoneWorldMatrix,
  FOOT_HEIGHT,
  SHIN_LEG_RATIO,
  LATERAL_SPREAD_FACTOR,
  TORSO_DEPTH_BASE,
};
