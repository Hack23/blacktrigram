/**
 * Sculpted fighter head that carries a photographic skin.
 *
 * The skins are cylindrical maps baked from front and side views of the
 * characters on the selection screen. Shape and image share one coordinate
 * system: `v` is the height, `u` the angle around the head, with more of the
 * image spent on the face than on the back.
 *
 * @module components/shared/three/models
 */

import * as THREE from "three";
import { PlayerArchetype } from "../../../../types/common";
import { KOREAN_COLORS as COLORS } from "../../../../types/constants";
import { getArchetypeSkinTone } from "../../../../utils/colorUtils";
import { FighterMeshGeometry, getFighterGeometryTier, type bindFighterRig } from "./fighterMeshGeometry";

type StandardSkinnedMesh = THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
export type FighterCostume = StandardSkinnedMesh;

const HEAD_NAME = "fighter-head";

/** Vertical extent of the skin image in meters from the head joint. */
export const HEAD_SKIN_TOP = 0.118;
export const HEAD_SKIN_BOTTOM = -0.15;
/** Must match the angular mapping used when the skins were baked. */
const FACE_FOCUS = 0.7;
/** Exponent that flattens the round cross-section into a skull. */
const SKULL_PROFILE = 0.88;

/** height, half width, depth of the face, depth of the back (meters) */
const SKULL = [
  [0.118, 0.004, 0.004, 0.004],
  [0.114, 0.032, 0.038, 0.04],
  [0.104, 0.052, 0.062, 0.062],
  [0.086, 0.065, 0.077, 0.077],
  [0.066, 0.0715, 0.084, 0.083],
  [0.046, 0.0725, 0.088, 0.086],
  [0.0285, 0.0735, 0.0895, 0.086],
  [0.019, 0.0735, 0.087, 0.086],
  [0.0115, 0.073, 0.0855, 0.086],
  [0.004, 0.073, 0.0855, 0.086],
  [-0.006, 0.0725, 0.0855, 0.085],
  [-0.016, 0.0715, 0.086, 0.083],
  [-0.024, 0.0705, 0.0865, 0.081],
  [-0.031, 0.0695, 0.087, 0.078],
  [-0.038, 0.068, 0.0875, 0.075],
  [-0.048, 0.066, 0.0885, 0.07],
  [-0.058, 0.0635, 0.0885, 0.066],
  [-0.068, 0.0605, 0.086, 0.062],
  [-0.08, 0.057, 0.085, 0.059],
  [-0.094, 0.053, 0.082, 0.056],
  [-0.103, 0.05, 0.074, 0.055],
  [-0.112, 0.049, 0.05, 0.055],
  [-0.15, 0.052, 0.045, 0.057],
] as const;

/** Extra hair volume (meters) at the sides/back and above the forehead. */
const HAIR: Readonly<Record<PlayerArchetype, { readonly volume: number; readonly crest: number; readonly color: number }>> = {
  [PlayerArchetype.MUSA]: { volume: 0, crest: 0, color: COLORS.UI_BACKGROUND_MEDIUM },
  [PlayerArchetype.AMSALJA]: { volume: 0, crest: 0, color: COLORS.UI_BACKGROUND_DARK },
  // Crests follow the hair in the portrait-matched skin bakes: slicked-back
  // hair sits almost flat on the crown, so a tall crest would push the
  // headgear off the sculpt.
  [PlayerArchetype.HACKER]: { volume: 0.008, crest: 0.009, color: COLORS.UI_BACKGROUND_LIGHT },
  [PlayerArchetype.JEONGBO_YOWON]: { volume: 0.006, crest: 0.008, color: COLORS.UI_BACKGROUND_MEDIUM },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: { volume: 0.005, crest: 0.01, color: COLORS.UI_BACKGROUND_MEDIUM },
};

/** Broad fighters get a slightly wider head without cartoonish proportions. */
export function headScale(build: number): number {
  return 1 + (build - 1) * 0.6;
}

/** Angle around the head (0 = nose, ±π = back) for a horizontal image position. */
export function headAngle(u: number): number {
  const side = u * 2 - 1;
  return Math.sign(side) * Math.PI * Math.abs(side) ** (1 / FACE_FOCUS);
}

const bump = (value: number, center: number, width: number) => Math.exp(-(((value - center) / width) ** 2));
const reach = (value: number, radius: number) => Math.sign(value) * Math.abs(value) ** SKULL_PROFILE * radius;
const { smoothstep } = THREE.MathUtils;

/**
 * Outward relief for the sculpted face, in meters.
 *
 * The centres are expressed in the same angular/height coordinates as the
 * baked skins: the eyes sit at ±0.42 rad (u ≈ 0.38 / 0.62), the ears at
 * ±1.98 rad (u ≈ 0.14 / 0.86), and the nose at 0. Adding relief at those
 * positions makes the photographic features sit on real geometry instead of
 * floating on a smooth egg — brow, nose tip/alae, lips, chin, cheekbones and
 * the concha of each ear.
 */
function faceRelief(angle: number, y: number): number {
  const side = Math.abs(angle);
  const bridge = smoothstep(y, -0.036, -0.026) * (1 - smoothstep(y, -0.02, 0.026));
  return (
    // Nose: bridge, tip and the two alae.
    0.021 * bridge * bump(side, 0, 0.17) +
    0.006 * bump(side, 0, 0.13) * bump(y, -0.033, 0.009) +
    0.004 * bump(side, 0.13, 0.06) * bump(y, -0.037, 0.008) -
    // Eye sockets and the brow ridge above them.
    0.006 * bump(side, 0.42, 0.17) * bump(y, 0.0115, 0.011) +
    0.0045 * bump(side, 0.42, 0.2) * bump(y, 0.03, 0.008) +
    // Philtrum, lips and chin.
    0.0035 * bump(side, 0, 0.26) * bump(y, -0.058, 0.009) -
    0.0015 * bump(side, 0, 0.18) * bump(y, -0.066, 0.004) +
    0.004 * bump(side, 0, 0.32) * bump(y, -0.086, 0.012) +
    // Cheekbones and hollows under them.
    0.003 * bump(side, 0.75, 0.25) * bump(y, -0.012, 0.018) -
    0.0025 * bump(side, 0.78, 0.2) * bump(y, -0.052, 0.014) +
    // Ear: outer helix plus the recessed concha.
    0.012 * bump(side, 1.98, 0.2) * bump(y, 0.002, 0.022) -
    0.003 * bump(side, 1.98, 0.1) * bump(y, 0.002, 0.012)
  );
}

/** 1 where the skin image shows hair. */
function hairCoverage(angle: number, y: number): number {
  const side = Math.abs(angle);
  const hairline = 0.074 - 0.046 * smoothstep(side, 0.75, 1.2) - 0.086 * smoothstep(side, 2.05, 2.5);
  return smoothstep(y, hairline - 0.004, hairline + 0.01);
}

/** Skull half-width and front/back depth at height `y`, linear between rows. */
function skullRow(y: number): readonly [number, number, number] {
  let upper: readonly [number, number, number, number] = SKULL[0];
  for (let i = 1; i < SKULL.length; i++) {
    const lower: readonly [number, number, number, number] = SKULL[i];
    if (y >= lower[0]) {
      const span = upper[0] - lower[0];
      // `y` is measured upwards from the lower row: at the upper row the
      // profile must reach `upper`, not `lower`. The reversed fraction used
      // to mirror every segment and left a visible crease at each authored
      // row (forehead, cheek, jaw) under rim lighting.
      const t = span > 0 ? (y - lower[0]) / span : 0;
      return [
        lower[1] + (upper[1] - lower[1]) * t,
        lower[2] + (upper[2] - lower[2]) * t,
        lower[3] + (upper[3] - lower[3]) * t,
      ];
    }
    upper = lower;
  }
  return [SKULL[SKULL.length - 1][1], SKULL[SKULL.length - 1][2], SKULL[SKULL.length - 1][3]];
}

/** Half width plus front/back depth of the skull at height `y`, scaled. */
export interface SkullSection {
  /** Half width of the skull (m). */
  readonly width: number;
  /** Depth from the head centre to the face surface (m). */
  readonly front: number;
  /** Depth from the head centre to the back of the skull (m). */
  readonly back: number;
}

/**
 * Skull half width and depths at height `y` for a head of the given scale.
 *
 * Headgear (helmet, hood) is a garment over the skull, so it has to be built
 * from the same profile the face is sculpted from. Sampling the profile here
 * keeps a hood from reading as a wide cylinder over a narrow skull.
 */
export function skullSection(y: number, scale = 1): SkullSection {
  const [width, front, back] = skullRow(y);
  return { width: width * scale, front: front * scale, back: back * scale };
}

/** Jawline height in head-sculpt space, where a collar must stop. */
export const JAW_OFFSET = -0.103;

/**
 * Point on the sculpted head at height `y` and angle (0 = nose, ±π = back),
 * pushed `offset` metres out along the surface normal direction. Headgear
 * built on this follows the skull and the face relief instead of floating.
 */
export function skullSurfacePoint(
  y: number,
  angle: number,
  scale: number,
  offset = 0,
  target = new THREE.Vector3(),
): THREE.Vector3 {
  const [width, front, back] = skullRow(y);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const depth = reach(cos, cos > 0 ? front : back);
  const relief = faceRelief(angle, y) + offset;
  // Scale both cross-section axes: scaling only x made headgear built with
  // this helper drift off the skull on broad/narrow builds.
  return target.set(
    (reach(sin, width) + sin * relief) * scale,
    y,
    (depth + cos * relief) * scale,
  );
}

/** Builds the head on the body's skeleton, as a child so both move together. */
export function createFighterHead(
  bind: ReturnType<typeof bindFighterRig>,
  skeleton: THREE.Skeleton,
  archetype: PlayerArchetype,
  build: number,
  mobile: boolean,
): StandardSkinnedMesh {
  const tier = getFighterGeometryTier(mobile);
  const columns = tier.headColumns;
  const surface = new FighterMeshGeometry(bind.indices, bind.positions, columns);
  const skin = getArchetypeSkinTone(archetype);
  const hair = HAIR[archetype];
  const hairColor = new THREE.Color(hair.color);
  const scale = headScale(build);
  const origin = surface.at("head");
  // Interpolate rows between every pair of sculpted profile rows. The
  // profile stays the authored piecewise-linear sculpt (sampled through
  // `skullRow`), but denser rows shrink the vertical facets on the
  // forehead/jaw/neck and give computeVertexNormals a smooth gradient, which
  // is what keeps the photographic face from looking faceted under rim light.
  const steps = tier.headRowSteps;
  const rowYs = SKULL.flatMap((row, index) => {
    if (index === 0) return [row[0]];
    const previous = SKULL[index - 1][0];
    return [
      ...Array.from({ length: steps }, (_, step) =>
        previous + ((row[0] - previous) * (step + 1)) / (steps + 1)),
      row[0],
    ];
  });
  surface.grid({
    joints: ["neck", "head"],
    rows: rowYs.length,
    columns,
    point: (row, column, target) => {
      const y = rowYs[row];
      const [width, front, back] = skullRow(y);
      const angle = headAngle(column / (columns - 1));
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const coverage = hairCoverage(angle, y);
      const depth = reach(cos, cos > 0 ? front : back);
      // Depends on the position, not the angle, so the crown stays closed.
      const crest = hair.crest * smoothstep(y, 0.06, 0.1) * smoothstep(depth, -0.06, 0.055);
      const relief = faceRelief(angle, y) + hair.volume * coverage;
      target.set(
        origin.x + (reach(sin, width) + sin * relief) * scale,
        origin.y + y + (hair.volume + crest) * smoothstep(y, 0.07, 0.114),
        origin.z + (depth + cos * relief) * scale,
      );
    },
    uv: (row, column) => [
      column / (columns - 1),
      (rowYs[row] - HEAD_SKIN_BOTTOM) / (HEAD_SKIN_TOP - HEAD_SKIN_BOTTOM),
    ],
    blend: (row) => 1 - 0.7 * smoothstep(-rowYs[row], 0.1, 0.15),
    // Shown until the skin image arrives, or for good when it is missing.
    color: (row, column, target) => {
      target.setHex(skin).lerp(hairColor, hairCoverage(headAngle(column / (columns - 1)), rowYs[row]));
    },
  });
  // Skin is dielectric and fairly matte; the streamed ORM map later varies
  // roughness per pore/feature and the normal map adds sub-millimetre relief
  // that the 65-column sculpt cannot carry on its own.
  const head = new THREE.SkinnedMesh(surface.finish(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.58, metalness: 0,
    normalScale: new THREE.Vector2(0.6, 0.6), aoMapIntensity: 0.85,
  }));
  head.name = HEAD_NAME;
  head.bind(skeleton, new THREE.Matrix4());
  head.frustumCulled = false;
  head.castShadow = true;
  head.receiveShadow = true;
  return head;
}

export function getFighterHead(costume: FighterCostume): StandardSkinnedMesh | undefined {
  return costume.getObjectByName(HEAD_NAME) as StandardSkinnedMesh | undefined;
}
