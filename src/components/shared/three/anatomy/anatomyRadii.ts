/**
 * Anatomical radii (metres) shared by every skeleton-style overlay.
 *
 * The live training overlay (`AnatomyOverlay3D`) and the legacy debug
 * `BoneRenderer` used to size bone cylinders independently — uniformly
 * (0.018 m everywhere) in one, and as a flat percentage of segment length
 * in the other. Both read as glowing sticks: a 3.6 cm diameter forearm is
 * not a bone, and a 2 cm clavicle is not a femur. These tables give each
 * segment a tapered anatomical radius so proximal bones are visibly
 * sturdier than distal ones (femur > tibia > foot, humerus > forearm >
 * hand), the clavicle stays a thin strut, and joint spheres scale with
 * the bones they cap instead of one size for the whole body.
 *
 * Pure data + lookups: no React, no Three.js objects, safe to unit test
 * and to import from both the shared and screen layers without creating
 * a dependency cycle.
 *
 * @module components/shared/three/anatomy/anatomyRadii
 * @korean 해부학뼈반경
 */

/** Radius pair (parent end, child end) for one bone segment, in metres. */
export interface BoneSegmentRadii {
  readonly start: number;
  readonly end: number;
}

/**
 * Segment radii keyed by the child bone (the segment runs parent → child).
 * Spine segments are sturdier than limb bones; the neck→head segment is
 * the cervical column, not a limb.
 */
const SEGMENT_RADII_BY_CHILD: Readonly<Record<string, BoneSegmentRadii>> = {
  // Spine column + skull junction.
  spine_lower: { start: 0.024, end: 0.022 },
  spine_middle: { start: 0.022, end: 0.021 },
  spine_upper: { start: 0.021, end: 0.019 },
  neck: { start: 0.019, end: 0.016 },
  head: { start: 0.016, end: 0.013 },
  // Clavicle (spine_upper → shoulder): a thin S-strut, deliberately
  // slimmer than the humerus; the segment into the upper arm flares into
  // the humeral head at the shoulder joint (covered by the joint sphere).
  shoulder_L: { start: 0.013, end: 0.01 },
  shoulder_R: { start: 0.013, end: 0.01 },
  upper_arm_L: { start: 0.016, end: 0.017 },
  upper_arm_R: { start: 0.016, end: 0.017 },
  elbow_L: { start: 0.017, end: 0.014 },
  elbow_R: { start: 0.017, end: 0.014 },
  forearm_L: { start: 0.013, end: 0.01 },
  forearm_R: { start: 0.013, end: 0.01 },
  wrist_L: { start: 0.009, end: 0.007 },
  wrist_R: { start: 0.009, end: 0.007 },
  hand_L: { start: 0.008, end: 0.006 },
  hand_R: { start: 0.008, end: 0.006 },
  // Legs: femur is the sturdiest bone in the body, foot bones the slimmest.
  thigh_L: { start: 0.021, end: 0.017 },
  thigh_R: { start: 0.021, end: 0.017 },
  knee_L: { start: 0.016, end: 0.013 },
  knee_R: { start: 0.016, end: 0.013 },
  shin_L: { start: 0.012, end: 0.009 },
  shin_R: { start: 0.012, end: 0.009 },
  foot_L: { start: 0.009, end: 0.006 },
  foot_R: { start: 0.009, end: 0.006 },
};

/** Fallback for bones without an authored row (e.g. the root pelvis). */
const DEFAULT_SEGMENT_RADII: BoneSegmentRadii = { start: 0.02, end: 0.016 };

/**
 * Tapered radii for the segment from `parentName` to `childName`.
 * Keyed by child so callers that only know the distal bone (the legacy
 * `BoneRenderer` renders one bone at a time) still get the right taper.
 */
export function getBoneSegmentRadii(
  childName: string,
): BoneSegmentRadii {
  return SEGMENT_RADII_BY_CHILD[childName] ?? DEFAULT_SEGMENT_RADII;
}

/** Joint sphere radii by bone name; big hinge joints cap with big spheres. */
const JOINT_RADII: Readonly<Record<string, number>> = {
  pelvis: 0.03,
  spine_lower: 0.026,
  spine_middle: 0.025,
  spine_upper: 0.024,
  neck: 0.018,
  head: 0.02,
  shoulder_L: 0.024,
  shoulder_R: 0.024,
  elbow_L: 0.021,
  elbow_R: 0.021,
  wrist_L: 0.013,
  wrist_R: 0.013,
  hand_L: 0.015,
  hand_R: 0.015,
  hip_L: 0.027,
  hip_R: 0.027,
  knee_L: 0.023,
  knee_R: 0.023,
  foot_L: 0.014,
  foot_R: 0.014,
};

const DEFAULT_JOINT_RADIUS = 0.018;

export function getAnatomyJointRadius(boneName: string): number {
  return JOINT_RADII[boneName] ?? DEFAULT_JOINT_RADIUS;
}

/**
 * Approximate outer (skin/volumetric) radius of a limb segment, used by the
 * translucent "surface" anatomy layer so the ghost volume hugs the costume
 * silhouette instead of reusing the nerve path's 6 mm tube.
 */
const LIMB_SURFACE_RADII: ReadonlyArray<readonly [string, number]> = [
  ["thigh_", 0.085],
  ["shin_", 0.065],
  ["upper_arm_", 0.07],
  ["forearm_", 0.055],
];

export function getLimbSurfaceRadius(boneName: string): number {
  for (const [prefix, radius] of LIMB_SURFACE_RADII) {
    if (boneName.startsWith(prefix)) return radius;
  }
  return 0.05;
}
