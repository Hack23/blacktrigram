/**
 * Canonical anatomical placement for the 70 Korean vital points.
 *
 * The sprite coordinates in `VitalPointsData` are useful for searching and
 * legacy combat data, but they are not a reliable 3D anatomical chart. This
 * module is the single source of truth for where a point belongs on the
 * fighter rig. Every definition names its anchor bone and an offset in the
 * fighter's bind-pose axes (X = fighter right, Y = up, Z = forward).
 *
 * Offsets are expressed at a reference Musa build and scaled by the complete
 * physical profile. `VitalPointBodyMapping` converts these definitions into
 * both ground-relative bind positions and bone-local attachment offsets.
 *
 * @korean 급소해부학적위치
 */

import type { PhysicalAttributes } from "@/types/common";
import { PlayerArchetype } from "@/types/common";
import { BoneName } from "@/types/skeletal";
import { cmToMeters } from "@/utils/characterScaling";
import { getFighterCostumeBuild } from "@/data/archetypePhysicalAttributes";

export type VitalPointAnatomyRegion = "head" | "torso" | "arm" | "leg";
export type AnatomyOffset = readonly [number, number, number];

export interface VitalPointAnatomyDefinition {
  /** Bone whose live transform carries this point. */
  readonly bone: BoneName;
  /** Reference offset in bind-pose fighter axes, in metres. */
  readonly offset: AnatomyOffset;
  /** Selects the physical dimensions used to scale the offset. */
  readonly region: VitalPointAnatomyRegion;
}

const point = (
  bone: BoneName,
  x: number,
  y: number,
  z: number,
  region: VitalPointAnatomyRegion = "torso",
): VitalPointAnatomyDefinition => ({
  bone,
  offset: [x, y, z],
  region,
});

const mirrorX = ([x, y, z]: AnatomyOffset): AnatomyOffset => [-x, y, z];

const definitions = new Map<string, VitalPointAnatomyDefinition>();
const add = (
  id: string,
  bone: BoneName,
  x: number,
  y: number,
  z: number,
  region: VitalPointAnatomyRegion = "torso",
): void => {
  definitions.set(id, point(bone, x, y, z, region));
};

/** Add a left/right pair with mirrored lateral offsets by default. */
const addPair = (
  leftId: string,
  rightId: string,
  leftBone: BoneName,
  rightBone: BoneName,
  leftOffset: AnatomyOffset,
  region: VitalPointAnatomyRegion = "torso",
  rightOffset: AnatomyOffset = mirrorX(leftOffset),
): void => {
  definitions.set(leftId, { bone: leftBone, offset: leftOffset, region });
  definitions.set(rightId, { bone: rightBone, offset: rightOffset, region });
};

// ---------------------------------------------------------------------------
// Head (12). Singular lateral landmarks use the fighter's left side, matching
// the existing database's side convention; paired torso/limb IDs stay explicit.
// Head vertical offsets follow the sculpted head mesh, whose vertical extent
// is independent of the rig's head-bone length.
// ---------------------------------------------------------------------------
add("head_temple", BoneName.HEAD, -0.065, 0.025, 0.025, "head");
add("head_jaw", BoneName.HEAD, -0.045, -0.075, 0.055, "head");
add("head_nose", BoneName.HEAD, 0, -0.02, 0.1, "head");
add("head_eye", BoneName.HEAD, -0.033, 0.012, 0.088, "head");
add("head_ear", BoneName.HEAD, -0.075, 0.002, -0.005, "head");
add("head_back_skull", BoneName.HEAD, 0, 0.02, -0.085, "head");
add("head_crown", BoneName.HEAD, 0, 0.118, 0, "head");
add("head_philtrum", BoneName.HEAD, 0, -0.052, 0.082, "head");
add("head_side_neck", BoneName.NECK, -0.055, 0.02, 0.025, "head");
add("head_throat", BoneName.NECK, 0, 0.02, 0.065, "head");
add("head_mastoid", BoneName.HEAD, -0.06, -0.055, -0.035, "head");
add("head_chin", BoneName.HEAD, 0, -0.105, 0.065, "head");

// ---------------------------------------------------------------------------
// Torso (24). Internal organs are placed inside the rib cage, while surface
// landmarks sit on the anterior/posterior/lateral body surfaces.
// ---------------------------------------------------------------------------
add("torso_solar_plexus", BoneName.SPINE_UPPER, 0, -0.25, 0.13);
add("torso_heart", BoneName.SPINE_UPPER, -0.055, -0.1, 0.06);
add("torso_liver", BoneName.SPINE_UPPER, 0.07, -0.22, 0.07);
add("torso_spleen", BoneName.SPINE_UPPER, -0.07, -0.17, 0.055);
addPair(
  "torso_kidney_left",
  "torso_kidney_right",
  BoneName.SPINE_LOWER,
  BoneName.SPINE_LOWER,
  [-0.055, 0.12, -0.075],
);
// A single floating-rib target uses the left-side representative, just as the
// singular head landmarks do; the explicit side-rib pair is defined below.
add("torso_ribs_floating", BoneName.SPINE_MIDDLE, -0.13, -0.02, 0);
add("torso_sternum", BoneName.SPINE_UPPER, 0, -0.07, 0.14);
add("torso_spine_upper", BoneName.SPINE_UPPER, 0, 0, -0.07);
add("torso_spine_mid", BoneName.SPINE_MIDDLE, 0, 0, -0.07);
add("torso_groin", BoneName.PELVIS, 0, -0.1, 0.1);
add("torso_bladder", BoneName.PELVIS, 0, -0.04, 0.07);
addPair(
  "torso_collarbone_left",
  "torso_collarbone_right",
  BoneName.SPINE_UPPER,
  BoneName.SPINE_UPPER,
  [-0.1, 0.03, 0.1],
);
add("torso_armpit_nerve", BoneName.SPINE_UPPER, -0.15, -0.02, 0);
add("torso_abs_center", BoneName.SPINE_MIDDLE, 0, -0.08, 0.11);
add("torso_diaphragm", BoneName.SPINE_UPPER, 0, -0.16, 0.04);
add("torso_lower_back", BoneName.SPINE_LOWER, 0, -0.03, -0.07);
addPair(
  "torso_side_ribs_left",
  "torso_side_ribs_right",
  BoneName.SPINE_MIDDLE,
  BoneName.SPINE_MIDDLE,
  [-0.13, 0, 0],
);
add("torso_navel", BoneName.SPINE_LOWER, 0, 0.02, 0.12);
addPair(
  "torso_shoulder_blade_left",
  "torso_shoulder_blade_right",
  BoneName.SPINE_UPPER,
  BoneName.SPINE_UPPER,
  [-0.1, -0.02, -0.09],
);
add("torso_tailbone", BoneName.PELVIS, 0, -0.06, -0.09);

// ---------------------------------------------------------------------------
// Arms (17). The rig's bind arms point along +/-X. Offsets therefore describe
// position along the humerus/forearm and anterior/posterior nerve surfaces.
// ---------------------------------------------------------------------------
const armBones = {
  left: {
    shoulder: BoneName.SHOULDER_L,
    upper: BoneName.UPPER_ARM_L,
    elbow: BoneName.ELBOW_L,
    forearm: BoneName.FOREARM_L,
    wrist: BoneName.WRIST_L,
    hand: BoneName.HAND_L,
  },
  right: {
    shoulder: BoneName.SHOULDER_R,
    upper: BoneName.UPPER_ARM_R,
    elbow: BoneName.ELBOW_R,
    forearm: BoneName.FOREARM_R,
    wrist: BoneName.WRIST_R,
    hand: BoneName.HAND_R,
  },
} as const;

for (const side of ["left", "right"] as const) {
  const sign = side === "left" ? -1 : 1;
  const id = `arm_${side}`;
  const bones = armBones[side];
  add(`${id}_shoulder`, bones.shoulder, sign * 0.115, 0, 0, "arm");
  add(`${id}_bicep`, bones.upper, sign * 0.19, 0, 0.065, "arm");
  add(`${id}_elbow`, bones.elbow, 0, 0, 0.04, "arm");
  add(`${id}_forearm`, bones.forearm, sign * 0.15, 0, 0.04, "arm");
  add(`${id}_wrist`, bones.wrist, 0, 0, 0.025, "arm");
  add(`${id}_hand`, bones.hand, sign * 0.06, 0, 0.02, "arm");
  add(`${id}_radial_nerve`, bones.forearm, sign * 0.1, 0, 0.035, "arm");
  add(`${id}_ulnar_nerve`, bones.forearm, sign * 0.1, 0, -0.035, "arm");
  if (side === "right") {
    add(`${id}_tricep`, bones.upper, sign * 0.19, 0, -0.065, "arm");
  }
}

// ---------------------------------------------------------------------------
// Legs (17). Thigh/shin offsets run down the bind leg; calf and Achilles are
// posterior, while knee/shin/femoral/peroneal points are anterior or lateral.
// ---------------------------------------------------------------------------
const legBones = {
  left: {
    thigh: BoneName.THIGH_L,
    knee: BoneName.KNEE_L,
    shin: BoneName.SHIN_L,
    foot: BoneName.FOOT_L,
  },
  right: {
    thigh: BoneName.THIGH_R,
    knee: BoneName.KNEE_R,
    shin: BoneName.SHIN_R,
    foot: BoneName.FOOT_R,
  },
} as const;

for (const side of ["left", "right"] as const) {
  const sign = side === "left" ? -1 : 1;
  const id = `leg_${side}`;
  const bones = legBones[side];
  add(`${id}_thigh`, bones.thigh, 0, -0.24, 0.065, "leg");
  add(`${id}_knee`, bones.knee, 0, 0, 0.06, "leg");
  // The foot joint is below the boot sole in the authored rig. Ankle,
  // dorsum and Achilles landmarks therefore use the boot's local anatomy,
  // not the joint origin or a nominal ground-height assumption.
  add(`${id}_shin`, bones.shin, 0, -0.06, 0.055, "leg");
  add(`${id}_ankle`, bones.foot, 0, 0.12, -0.02, "leg");
  add(`${id}_foot`, bones.foot, 0, 0.08, 0.11, "leg");
  add(`${id}_calf`, bones.shin, 0, -0.15, -0.07, "leg");
  add(`${id}_achilles`, bones.foot, 0, 0.06, -0.06, "leg");
  add(`${id}_femoral_nerve`, bones.thigh, 0, -0.08, 0.04, "leg");
  if (side === "right") {
    add(`${id}_peroneal_nerve`, bones.knee, sign * 0.04, -0.08, 0.02, "leg");
  }
}

/** Complete ID -> anatomical definition map. */
export const VITAL_POINT_ANATOMY: Readonly<Record<string, VitalPointAnatomyDefinition>> =
  Object.fromEntries(definitions);

export interface VitalPointBuildScales {
  readonly head: number;
  /** The sculpted head mesh has fixed vertical proportions. */
  readonly headVertical: number;
  readonly torso: number;
  readonly shoulder: number;
  readonly depth: number;
  readonly arm: number;
  readonly leg: number;
}

/** Derive all offset scales from one fighter build. */
export function getVitalPointBuildScales(
  attributes: PhysicalAttributes,
  archetype: PlayerArchetype = PlayerArchetype.MUSA,
): VitalPointBuildScales {
  const build = getFighterCostumeBuild(archetype);
  const referenceBuild = getFighterCostumeBuild(PlayerArchetype.MUSA);
  return {
    // The sculpted head uses `headScale(build)` for its horizontal radii and
    // keeps its vertical extent in metres. Match that exact convention rather
    // than scaling the head from an unrelated weight estimate.
    head: (1 + (build - 1) * 0.6) / (1 + (referenceBuild - 1) * 0.6),
    headVertical: 1,
    torso: cmToMeters(attributes.torsoLength) / 0.59,
    shoulder: cmToMeters(attributes.shoulderWidth) / 0.46,
    depth: build / referenceBuild,
    arm: cmToMeters(attributes.armLength) / 0.77,
    leg: cmToMeters(attributes.legLength) / 0.96,
  };
}

/** Resolve a definition's reference offset for a particular fighter build. */
export function resolveVitalPointOffset(
  definition: VitalPointAnatomyDefinition,
  attributes: PhysicalAttributes,
  archetype: PlayerArchetype = PlayerArchetype.MUSA,
): AnatomyOffset {
  const [x, y, z] = definition.offset;
  const scales = getVitalPointBuildScales(attributes, archetype);
  switch (definition.region) {
    case "head":
      return [x * scales.head, y * scales.headVertical, z * scales.head];
    case "arm":
      return [x * scales.arm, y * scales.arm, z * scales.depth];
    case "leg":
      return [x * scales.shoulder, y * scales.leg, z * scales.depth];
    case "torso":
      return [x * scales.shoulder, y * scales.torso, z * scales.depth];
  }
}
