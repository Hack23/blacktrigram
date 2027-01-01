/**
 * Garment surface helpers for the fighter costume.
 *
 * The costume is a set of superellipse tubes. Every seam, pocket, button and
 * embossed plate used to be placed against a single hand-typed depth constant
 * (`chest = 0.108 * build`), while the jacket tube is ~12 cm deep at the chest
 * and ~9 cm deep at the waist. A constant plane therefore buried the middle of
 * every row of buttons inside the cloth and floated its ends in the air — the
 * detached chest slabs in the pre-fix screenshots.
 *
 * The helpers here reproduce the surface the tube emits (see
 * `FighterMeshGeometry.tube`): a ring is an axis-aligned superellipse
 * `x = sign(sin)·|sin|^p · rx`, `z = sign(cos)·|cos|^p · ry` around the ring
 * centre, and between two authored rings the tube interpolates centres and
 * radii linearly. Details can therefore be authored in anatomical terms
 * (`x` across the chest, `y` up the torso) and land on the cloth instead of on
 * a guessed plane.
 *
 * @module components/shared/three/models
 * @korean 전사옷표면
 */

import * as THREE from "three";
import { PlayerArchetype } from "../../../../types/common";
import { FIGHTER_COSTUME_BUILD } from "../../../../data/archetypePhysicalAttributes";
import { COLLAR_RADIUS } from "./fighterHeadgear";

/** One authored or derived slice of a garment tube, in bind space. */
export interface GarmentRing {
  /** Height of the ring centre. */
  readonly y: number;
  /** Depth offset of the ring centre along z. */
  readonly z: number;
  /** Half width of the ring along x. */
  readonly rx: number;
  /** Half depth of the ring along z. */
  readonly ry: number;
}

/** A garment tube expressed as rings plus its superellipse exponent. */
export interface GarmentSection {
  /** Rings ordered by ascending height. */
  readonly rings: readonly GarmentRing[];
  /** Superellipse exponent: 1 is an ellipse, below 1 squares the sides. */
  readonly profile: number;
}

/**
 * Build a section from the rings of a vertical `tube()` call.
 *
 * A vertical costume tube is centred on the body axis, so a ring's height, its
 * depth offset and its two radii are all the surface needs to be resolved
 * exactly.
 */
export function createGarmentSection(
  rings: readonly {
    readonly center: THREE.Vector3;
    readonly radius: readonly [number, number];
  }[],
  profile: number,
): GarmentSection {
  const ordered = rings.map(({ center, radius }) => ({
    y: center.y,
    z: center.z,
    rx: radius[0],
    ry: radius[1],
  }));
  // The tube walks its rings in authored order; a section resolves a height
  // by interpolation, so keep them ascending regardless of how they were
  // authored.
  ordered.sort((a, b) => a.y - b.y);
  return { rings: ordered, profile };
}

/**
 * Radii of the section at height `y`, interpolated between the authored rings
 * exactly like the tube subdivides them, and clamped beyond the ends so a
 * detail authored just outside the garment still resolves to its cloth.
 */
export function sectionRadii(section: GarmentSection, y: number): GarmentRing {
  const { rings } = section;
  if (rings.length === 0) throw new Error("Garment section has no rings");
  if (y <= rings[0].y) return { ...rings[0], y };
  // Walk up to the first ring at or above `y`. The bounds check is the upper
  // clamp: past the last ring the section holds its top, so a detail authored
  // just outside the garment still resolves to its cloth instead of running off
  // the end of the array.
  let index = 1;
  while (index < rings.length && rings[index].y < y) index++;
  if (index >= rings.length) return { ...rings[rings.length - 1], y };
  const upper = rings[index];
  // The walk stops at the first ring at or above `y`, so `upper.y > lower.y`
  // always holds here and the interpolation cannot divide by a zero span; two
  // rings authored at one height resolve through the segment below them.
  const lower = rings[index - 1];
  const t = (y - lower.y) / (upper.y - lower.y);
  return {
    y,
    z: lower.z + (upper.z - lower.z) * t,
    rx: lower.rx + (upper.rx - lower.rx) * t,
    ry: lower.ry + (upper.ry - lower.ry) * t,
  };
}

/**
 * Point on the garment's front at height `y` and horizontal offset `x` (metres
 * from the centre line, negative on the fighter's right).
 *
 * A horizontal offset is how garment details are authored on a body: a pocket
 * sits 10 cm off the centre line, not at some angle that has to be recomputed
 * for every build. The offset is clamped to the garment's width and its depth
 * comes from the same superellipse the tube renders, so the detail stays the
 * authored distance proud of the cloth across the whole height of the torso.
 */
export function sectionPointAtX(
  section: GarmentSection,
  y: number,
  x: number,
  proud = 0,
  target = new THREE.Vector3(),
): THREE.Vector3 {
  const ring = sectionRadii(section, y);
  // Every authored ring has a positive half width, so `halfWidth` cannot be
  // zero and the division is safe. `reach` is capped at 1, which is what keeps
  // an offset wider than the garment on its front centre line instead of
  // turning the superellipse inversion complex.
  const halfWidth = ring.rx + proud;
  const reach = Math.min(1, Math.abs(x) / halfWidth);
  let depth = 0;
  if (reach < 1) {
    // Invert the superellipse: the tube renders x = |sin|^p·rx, so a point at
    // `reach` of the half width sits at `sin = reach^(1/p)`.
    const sin = reach ** (1 / section.profile);
    depth = Math.max(0, 1 - sin * sin) ** (section.profile / 2);
  }
  return target.set(x, y, ring.z + depth * (ring.ry + proud));
}

/**
 * Half width the garment reaches at height `y`. Details can be placed at a
 * fraction of the body's own width instead of at a constant that only matches
 * one build.
 */
export function sectionHalfWidth(section: GarmentSection, y: number, proud = 0): number {
  return sectionRadii(section, y).rx + proud;
}

/**
 * Depth of the garment's front centre at height `y`, absolute along z.
 * Replaces the shared `chest` constant every chest detail was placed against.
 */
export function sectionFrontDepth(section: GarmentSection, y: number, proud = 0): number {
  const ring = sectionRadii(section, y);
  return ring.z + ring.ry + proud;
}

/** Resolves a named joint plus a local offset into bind space. */
export type JointResolver = (
  name: string,
  x?: number,
  y?: number,
  z?: number,
) => THREE.Vector3;

/**
 * Garment tubes of the torso, returned so every torso detail can be placed on
 * the actual cloth.
 *
 * `pelvis` and `jacket` are the two tubes the costume emits. Details used to be
 * authored against a single `0.108 * build` "chest" constant, which is neither
 * the jacket's depth at the chest (~0.121 m) nor at the waist (~0.092 m) — the
 * middle of every detail row sank into the cloth while its ends hung in the
 * air.
 */
export interface TorsoGarment {
  /** Hips, under the jacket hem. */
  readonly pelvis: GarmentSection;
  /** Jacket: hem → shoulders → trapezius. */
  readonly jacket: GarmentSection;
  /** Torso half width under the arm (the jacket's widest ring). */
  readonly chestWidth: number;
  /** Waist half width, where the jacket narrows. */
  readonly waist: number;
  /** Hip half width. */
  readonly hips: number;
  /** Front-to-back depth the jacket is authored against. */
  readonly depth: number;
  /** Build factor of the archetype, for parts scaled independently. */
  readonly build: number;
}

/** One authored ring of a torso tube, before it is emitted. */
export interface TorsoRing {
  readonly center: THREE.Vector3;
  readonly radius: readonly [number, number];
  readonly blend: number;
  readonly shade?: number;
  readonly color?: number;
  readonly joints?: readonly [string, string];
}

/** Torso garment plus the exact rings that produce it. */
export interface TorsoGarmentRings {
  readonly pelvisRings: readonly TorsoRing[];
  readonly jacketRings: readonly TorsoRing[];
  readonly garment: TorsoGarment;
}

/** Jacket circumference profile: a soft superellipse, front and back alike. */
export const JACKET_PROFILE = 0.82;

/**
 * The torso garment: pelvis trousers and the jacket, defined once.
 *
 * Both the costume (`fighterCostume`) and its emissive layer
 * (`fighterAccents`) resolve garment detail from these rings, so a chest plate
 * cannot drift off the chest it is meant to decorate. `hem` is the jacket's
 * skirt length below the pelvis joint. `panelColor` tints the collar seat ring
 * when the caller wants the armour panel to show there.
 */
export function createTorsoGarment(
  at: JointResolver,
  archetype: PlayerArchetype,
  hem: number,
  panelColor?: number,
): TorsoGarmentRings {
  const build = FIGHTER_COSTUME_BUILD[archetype];
  // Torso half-width under the arm: the sleeve and pauldron cover the gap to
  // the shoulder joint, so the jacket sits 3 cm inside it (37 cm chest on a
  // 180 cm build) instead of matching the joint breadth.
  const chestWidth = Math.abs(at("upper_arm_R").x) - 0.03;
  const waist = chestWidth * 0.76;
  // Front-to-back thickness: a 180 cm athletic torso is ~25 cm deep at the
  // chest and ~22 cm at the waist, not the 29/26 the old 0.12 m radius gave.
  const depth = 0.105 * build;
  const hips = at("hip_R").x + 0.052 * build;
  const pelvisRings: TorsoRing[] = [
    // No deep shade dips here: the rings below the jacket hem are the visible
    // hip front of the trousers, and a 0.45–0.72× band read as a dark strap
    // across the pelvis in the belt-down screenshots.
    { center: at("pelvis", 0, -0.185), radius: [waist * 0.55, depth * 0.48], blend: 0, shade: 0.9 },
    { center: at("pelvis", 0, -0.14, -0.012), radius: [hips * 0.9, depth], blend: 0, shade: 0.97 },
    { center: at("pelvis", 0, -0.08, -0.012), radius: [hips, depth * 1.08], blend: 0 },
    { center: at("pelvis", 0, 0.018), radius: [waist, depth * 0.94], blend: 0.1 },
  ];
  const upper = ["spine_middle", "spine_upper"] as const;
  const jacketRings: TorsoRing[] = [
    // Hem: a slightly flared, shaded skirt over the hips. The edge is two rings
    // 12 mm apart so the flare has a visible lip instead of ending in a razor
    // edge that aliases into a dotted line.
    { center: at("pelvis", 0, -hem), radius: [hips + 0.01, depth * 1.23], blend: 0, shade: 0.56 },
    { center: at("pelvis", 0, -hem + 0.012), radius: [hips + 0.016, depth * 1.26], blend: 0, shade: 0.86 },
    { center: at("pelvis", 0, -hem + 0.05), radius: [hips + 0.004, depth * 1.19], blend: 0 },
    { center: at("pelvis"), radius: [waist + 0.016, depth * 1.08], blend: 0 },
    { center: at("pelvis", 0, 0.042), radius: [waist + 0.024, depth * 1.13], blend: 0.1 },
    { center: at("spine_lower"), radius: [waist, depth], blend: 0.3 },
    // Ribcage → chest: a gentle barrel instead of a straight taper, so the
    // chest reads as a volume rather than a cone.
    { center: at("spine_middle", 0, -0.085), radius: [chestWidth * 0.9, depth * 1.05], blend: 0.62 },
    { center: at("spine_middle", 0, -0.045), radius: [chestWidth * 0.95, depth * 1.09], blend: 1 },
    { center: at("spine_upper", 0, -0.105), radius: [chestWidth * 0.99, depth * 1.1], joints: upper, blend: 0.42, shade: 1.12 },
    { center: at("spine_upper", 0, -0.03), radius: [chestWidth, depth * 1.06], joints: upper, blend: 0.8 },
    { center: at("spine_upper", 0, 0.02), radius: [chestWidth * 1.02, depth], joints: upper, blend: 1 },
    // Trapezius slopes into the jacket's standing collar; a 10 cm radius ring
    // here read as a 21 cm wide neck.
    { center: at("neck", 0, -0.012), radius: [0.078 * build, 0.072 * build], joints: upper, blend: 1, shade: 0.86 },
    // Collar seat: carries the armour panel colour, so the standing collar
    // reads as one garment with the jacket instead of a bare cloth ring.
    {
      center: at("neck", 0, 0.012),
      radius: [COLLAR_RADIUS * build, 0.06 * build],
      joints: upper,
      blend: 1,
      ...(panelColor === undefined ? {} : { color: panelColor }),
    },
    { center: at("neck", 0, 0.014), radius: [0.05 * build, 0.048 * build], joints: upper, blend: 1, shade: 0.38 },
  ];
  return {
    pelvisRings,
    jacketRings,
    garment: {
      pelvis: createGarmentSection(pelvisRings, 1),
      jacket: createGarmentSection(jacketRings, JACKET_PROFILE),
      chestWidth,
      waist,
      hips,
      depth,
      build,
    },
  };
}

/** Convenience: half width and half depth of a garment section at height `y`. */
export function garmentRadii(section: GarmentSection, y: number, proud = 0): readonly [number, number] {
  const ring = sectionRadii(section, y);
  return [ring.rx + proud, ring.ry + proud];
}
