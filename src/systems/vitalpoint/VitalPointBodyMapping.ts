/**
 * VitalPointBodyMapping - rig-driven vital point placement.
 *
 * The 2D coordinates in `VitalPointsData` are legacy search/chart data. They
 * are deliberately not used to place 3D targets. `VitalPointAnatomy` defines
 * every real point by an anchor bone and an anatomical offset; this module
 * resolves those definitions against the same scaled rig used by the fighter.
 *
 * Coordinate spaces are exposed deliberately:
 * - `getVitalPointRigPosition`: raw custom-animation-rig bind position, used
 *   by FK strike/reach calculations.
 * - `desired` / `getVitalPointBodyPosition`: the same point after the costume
 *   ground correction, used for grounded visual fallback and hit effects.
 * - `offsetLocal`: the raw point in its anchor bone's bind-local space, used
 *   by renderers attached to the live Three.js skeleton.
 *
 * The rendered costume applies a small ground correction to its root. The
 * correction is included in `desired` and in the static fallback live tracker;
 * bone-attached renderers inherit it from the actual skeleton instead.
 *
 * @module systems/vitalpoint/VitalPointBodyMapping
 * @korean 급소뼈기반신체좌표매핑
 */

import * as THREE from "three";
import type { PhysicalAttributes, Position } from "@/types";
import { PlayerArchetype, VitalPointSeverity } from "@/types/common";
import { KOREAN_COLORS } from "@/types/constants";
import { BoneName } from "@/types/skeletal";
import type { Bone, SkeletalRig } from "@/types/skeletal";
import {
  FIGHTER_FOOT_SOLE_OFFSET_Y,
  FIGHTER_MAX_GROUND_CORRECTION_METERS,
} from "@/utils/characterScaling";
import { createScaledHumanoidRig, getBoneWorldPosition } from "../animation/builders/SkeletonRig";
import {
  VITAL_POINT_ANATOMY,
  resolveVitalPointOffset,
} from "./VitalPointAnatomy";
import type { VitalPointAnatomyDefinition } from "./VitalPointAnatomy";

export {
  VITAL_POINT_ANATOMY,
  getVitalPointBuildScales,
  resolveVitalPointOffset,
} from "./VitalPointAnatomy";
export type {
  AnatomyOffset,
  VitalPointAnatomyDefinition,
  VitalPointAnatomyRegion,
  VitalPointBuildScales,
} from "./VitalPointAnatomy";

/** Physical attributes of an average fighter used when none are supplied. */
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
  walkSpeed: 1.8,
  runSpeed: 3.42,
  acceleration: 30,
};

/** Anchor bone for every canonical point, retained as a convenient public index. */
export const VITAL_POINT_BONE_ANCHORS: Readonly<Record<string, BoneName>> =
  Object.fromEntries(
    Object.entries(VITAL_POINT_ANATOMY).map(([id, definition]) => [
      id,
      definition.bone,
    ]),
  );

export interface VitalPointMappingOptions {
  /** Fighter build used to resolve anatomical proportions. */
  readonly physicalAttributes?: PhysicalAttributes;
  /** Archetype supplies the rendered costume width/depth factor. */
  readonly archetype?: PlayerArchetype;
}

/** Compose a bone's world matrix in a custom rig whose root is at identity. */
export function getRigBoneWorldMatrix(
  rig: SkeletalRig,
  boneName: BoneName,
): THREE.Matrix4 {
  const bone = rig.bones.get(boneName);
  if (!bone) {
    throw new Error(`VitalPointBodyMapping: rig has no bone ${boneName}`);
  }
  const chain: Bone[] = [];
  let current: Bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  const world = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  for (const item of chain) {
    local.compose(item.position, quat.setFromEuler(item.rotation), item.scale);
    world.multiply(local);
  }
  return world;
}

/** Compose a custom-rig bone's bind-pose world matrix (root at identity). */
export function bindBoneWorldMatrix(
  boneName: BoneName,
  attributes: PhysicalAttributes,
): THREE.Matrix4 {
  return getRigBoneWorldMatrix(
    createScaledHumanoidRig(attributes),
    boneName,
  );
}

/**
 * Vertical correction used by the rendered costume at bind pose.
 *
 * The scaled rig's foot joints are not assumed to be at ground level. Measure
 * the lowest sole from the actual foot bones and apply the same clamp used by
 * the costume mounter. This keeps head/torso/limb queries in one coordinate
 * system instead of mixing sprite heights with rig heights.
 */
export function getVitalPointBindGroundOffset(rig: SkeletalRig): number {
  const left = rig.bones.get(BoneName.FOOT_L);
  const right = rig.bones.get(BoneName.FOOT_R);
  if (!left || !right) return 0;
  const soleY = Math.min(
    getBoneWorldPosition(left).y,
    getBoneWorldPosition(right).y,
  ) - FIGHTER_FOOT_SOLE_OFFSET_Y;
  return THREE.MathUtils.clamp(
    -soleY,
    -FIGHTER_MAX_GROUND_CORRECTION_METERS,
    FIGHTER_MAX_GROUND_CORRECTION_METERS,
  );
}

interface ResolvedBindPoint {
  readonly definition: VitalPointAnatomyDefinition | undefined;
  readonly bone: BoneName;
  readonly raw: THREE.Vector3;
  readonly groundOffset: number;
}

function resolveBindPoint(
  point: { readonly id: string; readonly position: Position },
  attributes: PhysicalAttributes,
  rig: SkeletalRig,
  archetype: PlayerArchetype,
): ResolvedBindPoint {
  const definition = VITAL_POINT_ANATOMY[point.id];
  const bone = definition?.bone ?? BoneName.SPINE_UPPER;
  const anchor = rig.bones.get(bone);
  if (!anchor) {
    throw new Error(`VitalPointBodyMapping: rig has no bone ${bone}`);
  }
  const raw = getBoneWorldPosition(anchor);
  if (definition) {
    raw.add(new THREE.Vector3(...resolveVitalPointOffset(definition, attributes, archetype)));
  }
  // Unknown/custom IDs deliberately fall back to the spine centre rather than
  // inventing an anatomical location from unrelated sprite coordinates.
  return { definition, bone, raw, groundOffset: getVitalPointBindGroundOffset(rig) };
}

/** Bone-space attachment for a vital point marker. */
export interface VitalPointAttachment {
  readonly bone: BoneName;
  /** Ground-relative bind position in fighter-root space. */
  readonly desired: readonly [number, number, number];
  /** Raw bind position before the costume ground correction. */
  readonly bindPosition: readonly [number, number, number];
  /** Same point in the anchor bone's bind-local space. */
  readonly offsetLocal: readonly [number, number, number];
  /** Vertical correction inherited by the rendered costume root. */
  readonly groundOffset: number;
}

const attachmentCache = new Map<string, VitalPointAttachment>();

function attributesCacheKey(attributes: PhysicalAttributes, archetype: PlayerArchetype): string {
  // Include every dimension that can affect a rig joint, an offset, depth, or
  // ground correction. Omitting armLength/headSize here previously produced
  // stale attachments when switching archetypes.
  return [
    attributes.totalHeight,
    attributes.shoulderWidth,
    attributes.legLength,
    attributes.armLength,
    attributes.torsoLength,
    attributes.headSize,
    attributes.neckLength,
    attributes.weight,
    archetype,
  ].join("|");
}

/** Resolve a point's bone anchor + bind/local offsets for a fighter build. */
export function getVitalPointAttachment(
  point: { readonly id: string; readonly position: Position },
  options: VitalPointMappingOptions = {},
): VitalPointAttachment {
  const attributes = options.physicalAttributes ?? DEFAULT_BODY_ATTRIBUTES;
  const archetype = options.archetype ?? PlayerArchetype.MUSA;
  const cacheKey = `${point.id}|${attributesCacheKey(attributes, archetype)}`;
  const cached = attachmentCache.get(cacheKey);
  if (cached) return cached;

  const rig = createScaledHumanoidRig(attributes);
  const resolved = resolveBindPoint(point, attributes, rig, archetype);
  const desiredVector = resolved.raw.clone();
  desiredVector.y += resolved.groundOffset;
  const bindInverse = getRigBoneWorldMatrix(rig, resolved.bone).invert();
  const offset = resolved.raw.clone().applyMatrix4(bindInverse);
  const attachment: VitalPointAttachment = {
    bone: resolved.bone,
    desired: [desiredVector.x, desiredVector.y, desiredVector.z],
    bindPosition: [resolved.raw.x, resolved.raw.y, resolved.raw.z],
    offsetLocal: [offset.x, offset.y, offset.z],
    groundOffset: resolved.groundOffset,
  };
  attachmentCache.set(cacheKey, attachment);
  return attachment;
}

/** Map a vital point to its ground-relative anatomical bind position. */
export function getVitalPointBodyPosition(
  vitalPointId: string,
  position2D: Position,
  options: VitalPointMappingOptions = {},
): [number, number, number] {
  const attachment = getVitalPointAttachment(
    { id: vitalPointId, position: position2D },
    options,
  );
  return [...attachment.desired];
}

/**
 * Map a point in the custom animation rig's bind frame.
 *
 * FK strike profiles deliberately do not apply the costume's boot-grounding
 * mount. Combat reach/quality calculations must use this raw rig frame; use
 * {@link getVitalPointBodyPosition} for the grounded rendered-costume frame.
 */
export function getVitalPointRigPosition(
  vitalPointId: string,
  position2D: Position,
  options: VitalPointMappingOptions = {},
): [number, number, number] {
  const attachment = getVitalPointAttachment(
    { id: vitalPointId, position: position2D },
    options,
  );
  return [...attachment.bindPosition];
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
 * attachment and a custom rig posed by the active animation.
 *
 * Bone-attached renderers should use `offsetLocal` directly with the actual
 * Three.js skeleton. This helper is the static/custom-rig fallback and adds the
 * same bind ground correction as the costume mounter.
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
  const chain: Bone[] = [];
  let current: Bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  const { world, local, quat, offset } = liveScratch;
  world.identity();
  for (const item of chain) {
    local.compose(item.position, quat.setFromEuler(item.rotation), item.scale);
    world.multiply(local);
  }
  offset.set(...attachment.offsetLocal);
  const result = offset.applyMatrix4(world);
  result.y += attachment.groundOffset;
  if (out) {
    out.copy(result);
    return out;
  }
  return result.clone();
}

/** Base marker radius (metres) per severity level. */
const SEVERITY_MARKER_RADIUS: Readonly<Record<VitalPointSeverity, number>> = {
  [VitalPointSeverity.LETHAL]: 0.042,
  [VitalPointSeverity.CRITICAL]: 0.037,
  [VitalPointSeverity.MAJOR]: 0.032,
  [VitalPointSeverity.MODERATE]: 0.027,
  [VitalPointSeverity.MINOR]: 0.022,
};

/** Marker radius adjusted subtly for body build and caller scale. */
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

/** Unified severity heat palette shared by all vital point visualizations. */
export const VITAL_POINT_SEVERITY_COLORS: Readonly<
  Record<VitalPointSeverity, number>
> = {
  [VitalPointSeverity.MINOR]: KOREAN_COLORS.ACCENT_GREEN,
  [VitalPointSeverity.MODERATE]: KOREAN_COLORS.PRIMARY_CYAN,
  [VitalPointSeverity.MAJOR]: KOREAN_COLORS.ACCENT_GOLD,
  [VitalPointSeverity.CRITICAL]: KOREAN_COLORS.SECONDARY_ORANGE,
  [VitalPointSeverity.LETHAL]: KOREAN_COLORS.ACCENT_RED,
};

export function getVitalPointSeverityColor(
  severity: VitalPointSeverity,
): number {
  return (
    VITAL_POINT_SEVERITY_COLORS[severity] ?? KOREAN_COLORS.PRIMARY_CYAN
  );
}
