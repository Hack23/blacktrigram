/**
 * Garment profiles shared by the costume and its glow layer.
 *
 * Every collar, hood, helmet and face light is built twice — once as cloth or
 * armour in `fighterCostume`, once as emissive trim in `fighterAccents` — and
 * the two used to be kept in sync by hand. The collar trim was still authored
 * against the old 8.2 cm neck ring after the garment was rebuilt, so its glow
 * crossed the throat as a hoop (the rings around the neck in the pre-fix
 * screenshots), and the assassin's hood rim was sized from a shell that had
 * already been reshaped. The helmet dome, its cheek band and the jacket's neck
 * ring were three more independent ellipses that all had to agree by hand.
 *
 * The proportions now live here as profiles: both layers read the same rows,
 * so a garment change carries its glow, its shoulder and its collar with it.
 *
 * @module components/shared/three/models
 * @korean 전사머리장비
 */

import * as THREE from "three";
import { PlayerArchetype } from "../../../../types/common";
import { headScale, JAW_OFFSET, skullSection } from "./fighterHead";

/**
 * Jacket skirt length below the pelvis joint per archetype (m).
 *
 * Part of the garment profile rather than a wardrobe detail: the jacket's hem,
 * its sash and the emissive trim that sits on either all resolve from it.
 */
export const COSTUME_HEMS: Readonly<Record<PlayerArchetype, number>> = {
  [PlayerArchetype.MUSA]: 0.09,
  [PlayerArchetype.AMSALJA]: 0.13,
  [PlayerArchetype.HACKER]: 0.07,
  [PlayerArchetype.JEONGBO_YOWON]: 0.15,
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: 0.08,
};

type Pair = readonly [number, number];

/** One height of an open garment (collar, hood), top of the garment first. */
export interface ProfileRow {
  /** Height above the joint the row is expressed against (m). */
  readonly y: number;
  /** Depth offset of the row centre (m). */
  readonly z: number;
  /** Half width and half depth of the row. */
  readonly radius: Pair;
  /** Half-angle of the opening at the front (radians). */
  readonly opening: number;
  /** Skin weight toward the head/upper joint. */
  readonly blend: number;
  /** Tint multiplier. */
  readonly shade: number;
}

/**
 * Standing collar of the jacket.
 *
 * `height: 0` means the archetype has no collar (the assassin's hood replaces
 * it). The opening is wide enough to clear the throat on every archetype: a
 * collar that closes in front reads as a bib and drags its glow across the
 * chin, and the old 0.35 rad opening on Musa put the front edge 3 cm off the
 * centre line — narrower than the neck itself.
 */
export interface CollarStyle {
  /** Collar height above the neck joint (m). */
  readonly height: number;
  /** Half-angle of the front opening (radians). */
  readonly opening: number;
  /** Radial flare at the collar's top edge (m). */
  readonly flare: number;
}

export const COLLAR_STYLE: Readonly<Record<PlayerArchetype, CollarStyle>> = {
  [PlayerArchetype.MUSA]: { height: 0.05, opening: 0.62, flare: 0.006 },
  // The hood covers the neck.
  [PlayerArchetype.AMSALJA]: { height: 0, opening: 0, flare: 0 },
  [PlayerArchetype.HACKER]: { height: 0.062, opening: 0.78, flare: 0.014 },
  [PlayerArchetype.JEONGBO_YOWON]: { height: 0.05, opening: 0.85, flare: 0.008 },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: { height: 0.056, opening: 0.8, flare: 0.012 },
};

/** Neck radius the collar wraps (`addTorso`'s trapezius ring), before flare. */
export const COLLAR_RADIUS = 0.062;

/** Depth offset of the collar around the body axis (m). */
export const COLLAR_Z = -0.012;

/**
 * Height the collar's top edge must stay under.
 *
 * The head sculpt's jaw sits at `JAW_OFFSET` below the head joint, and the neck
 * joint is `neckGap` below it. A collar that reaches past this line cuts into
 * the chin in a guard stance — which is what made the old 0.118 m hacker collar
 * read as a face mask.
 */
export function collarJawLimit(neckGap: number): number {
  return neckGap + JAW_OFFSET - 0.012;
}

/**
 * Collar rows, top edge first, clamped under the jaw.
 *
 * `neckGap` is the distance from the neck joint up to the head joint for the
 * fighter being built, so the clamp follows each archetype's own neck length.
 */
export function collarProfile(archetype: PlayerArchetype, build: number, neckGap: number): ProfileRow[] {
  const style = COLLAR_STYLE[archetype];
  if (style.height <= 0) return [];
  const height = Math.min(style.height, collarJawLimit(neckGap));
  const { opening, flare } = style;
  const ring = (y: number, spread: number, gap: number, shade: number): ProfileRow => ({
    y,
    z: COLLAR_Z,
    radius: [COLLAR_RADIUS * build + spread, (COLLAR_RADIUS - 0.002) * build + spread],
    opening: gap,
    blend: 1,
    shade,
  });
  return [
    ring(height, flare, opening, 1.18),
    // A turned top edge: 9 mm of cloth folded back so the rim catches light
    // instead of ending as a razor line against the neck.
    ring(height - 0.009, flare * 1.05, opening - 0.03, 1),
    ring(height * 0.5, flare * 0.4, opening * 0.78, 0.94),
    ring(0.01, 0.012, opening * 0.5, 0.82),
    ring(-0.022, 0.034, opening * 0.36, 0.68),
  ];
}

/**
 * Depth of the collar's top edge at the front of the neck (bind space).
 *
 * The shirt collar, tie and knot of the intelligence operative sit on this
 * edge, so they follow the collar's own profile instead of a fixed plane. An
 * archetype with no collar (the assassin's hood replaces it) has no edge, so
 * the depth is zero rather than the depth of some other archetype's collar.
 */
export function collarFrontDepth(rows: readonly ProfileRow[]): number {
  const top = rows[0];
  if (!top) return 0;
  return top.z + top.radius[1] + 0.004;
}

/**
 * Points around a collar's top rim, skipping the front opening.
 *
 * The brawler's collar studs and spikes ride the rim of the collar the garment
 * actually wears, so this resolves them from the same `collarProfile` rows as
 * the cloth. `margin` is the extra half-angle kept clear of each edge of the
 * opening, so a stud never floats in the gap above the sternum.
 */
export function collarRimPoints(
  archetype: PlayerArchetype,
  build: number,
  neckGap: number,
  count: number,
  margin = 0.18,
): { readonly angle: number; readonly y: number; readonly x: number; readonly z: number }[] {
  const rim = collarProfile(archetype, build, neckGap)[0];
  if (!rim || count < 1) return [];
  const span = Math.max(0, Math.PI * 2 - 2 * rim.opening - 2 * margin);
  // A single stud goes at the back of the neck, not at the front opening.
  const step = count > 1 ? span / (count - 1) : 0;
  const start = count > 1 ? rim.opening + margin : Math.PI;
  return Array.from({ length: count }, (_, index) => {
    const angle = start + step * index;
    return {
      angle,
      y: rim.y - 0.004,
      x: Math.sin(angle) * (rim.radius[0] + 0.002),
      z: rim.z + Math.cos(angle) * (rim.radius[1] + 0.002),
    };
  });
}

/**
 * Assassin hood rows, crown first, derived from the sculpted skull.
 *
 * A hood is cloth over a head, so it is authored as a clearance over the skull
 * profile instead of as fixed ellipses. The previous shell used 9.4–9.6 cm
 * radii over a 7.3 cm skull and its face opening closed to a 6 cm slot at the
 * brow: the hood read as a bucket with a letterbox, with the glowing rim
 * slicing a line across the forehead and around the back of the head.
 *
 * `y` values are in head-sculpt space; `clearance` is the gap over the skull at
 * that height; `opening` is the half-angle of the face gap. Below the jaw there
 * is no skull to follow, so the skirt drapes from the jaw's own width.
 */
interface HoodSpec {
  readonly y: number;
  readonly clearance: number;
  readonly opening: number;
  readonly blend: number;
  readonly shade: number;
}

/** Clearance of the hood row that sits at the jaw: the skirt's growth base. */
const HOOD_JAW_CLEARANCE = 0.018;

export const HOOD_SPEC: readonly HoodSpec[] = [
  // Crown: a small cap of cloth over the skull's own taper.
  { y: 0.118, clearance: 0.006, opening: 0, blend: 1, shade: 1 },
  { y: 0.108, clearance: 0.01, opening: 0, blend: 1, shade: 1 },
  { y: 0.094, clearance: 0.011, opening: 0.02, blend: 1, shade: 1 },
  // Temple: widest part of the hood, just starting to open at the brow.
  { y: 0.07, clearance: 0.012, opening: 0.3, blend: 1, shade: 1 },
  { y: 0.048, clearance: 0.012, opening: 0.72, blend: 1, shade: 1 },
  // Eye line: the widest opening, so the eye slit has room.
  { y: 0.016, clearance: 0.013, opening: 0.9, blend: 1, shade: 1 },
  { y: -0.02, clearance: 0.014, opening: 0.86, blend: 1, shade: 1 },
  // Cheek and jaw: the hood closes back in under the chin.
  { y: -0.058, clearance: 0.016, opening: 0.66, blend: 0.86, shade: 0.95 },
  { y: -0.096, clearance: HOOD_JAW_CLEARANCE, opening: 0.42, blend: 0.56, shade: 0.9 },
  // Drape onto the shoulders: cloth is its own volume below the jaw.
  { y: -0.13, clearance: 0.032, opening: 0.2, blend: 0.22, shade: 0.82 },
  { y: -0.162, clearance: 0.046, opening: 0.04, blend: 0, shade: 0.68 },
];

/** Index of the `HOOD_SPEC` row whose opening the glowing hood rim traces. */
export const HOOD_RIM_ROW = 5;

/**
 * Fit a symmetric garment ellipse to an asymmetric skull section.
 *
 * The skull is not centred front-to-back (the jaw sits well forward of its
 * back rows), so a garment row that simply used the larger of the two depths
 * with a fixed centre floated a couple of centimetres off the back of the head.
 * Fitting both extents gives the row a centre offset and a radius pair that
 * hug the skull on both sides.
 */
function fitRow(section: { width: number; front: number; back: number }, clearance: number): {
  z: number;
  radius: Pair;
} {
  const front = section.front + clearance;
  const back = section.back + clearance;
  return {
    z: (front - back) / 2,
    radius: [section.width + clearance, (front + back) / 2],
  };
}

/**
 * Hood rows for a head of the given build, crown first.
 *
 * Rows below the jaw are sized from the jaw's section plus growing clearance,
 * so the skirt drapes onto the shoulders instead of pinching into the neck.
 */
export function hoodProfile(build: number): ProfileRow[] {
  const face = headScale(build);
  const jaw = skullSection(JAW_OFFSET, face);
  return HOOD_SPEC.map((spec) => {
    const below = spec.y < JAW_OFFSET;
    const section = below
      ? {
          width: jaw.width + (spec.clearance - HOOD_JAW_CLEARANCE),
          front: jaw.front + (spec.clearance - HOOD_JAW_CLEARANCE),
          back: jaw.back + (spec.clearance - HOOD_JAW_CLEARANCE),
        }
      : (() => {
          const s = skullSection(spec.y, face);
          return { width: s.width, front: s.front, back: s.back };
        })();
    const fit = fitRow(section, below ? 0 : spec.clearance);
    return {
      y: spec.y,
      z: fit.z,
      radius: fit.radius,
      opening: spec.opening,
      blend: spec.blend,
      shade: spec.shade,
    };
  });
}

/** Helmet dome rows, crown first, seated on the sculpted skull. */
export function helmetProfile(build: number): ProfileRow[] {
  const face = headScale(build);
  const ring = (y: number, clearance: number, shade: number): ProfileRow => {
    // Rows above the skull's top reuse its crown section so the dome closes.
    const fit = fitRow(skullSection(Math.min(y, 0.114), face), clearance);
    return {
      y,
      z: fit.z,
      radius: fit.radius,
      opening: 0,
      blend: 0,
      shade,
    };
  };
  // Ascending inside the tube builder: crown → rim is reversed to top-first
  // for the shell profile, and the tube consumes `helmetRings` ascending.
  return [
    ring(0.128, 0.002, 1),
    ring(0.114, 0.006, 1),
    ring(0.094, 0.01, 1),
    ring(0.072, 0.013, 1),
    ring(0.06, 0.015, 0.72),
    ring(0.05, 0.014, 0.42),
  ];
}

/** Helmet cheek band rows, brow first, built from the same skull sections. */
export function helmetBrowProfile(build: number): ProfileRow[] {
  const face = headScale(build);
  const band = (y: number, clearance: number, opening: number, shade: number): ProfileRow => {
    const fit = fitRow(skullSection(Math.min(y, 0.114), face), clearance);
    return {
      y,
      z: fit.z,
      radius: fit.radius,
      opening,
      blend: 0,
      shade,
    };
  };
  return [
    band(0.06, 0.017, 1.16, 0.78),
    band(0.028, 0.016, 1.24, 1),
    band(-0.008, 0.015, 1.5, 1),
    band(-0.036, 0.015, 1.72, 0.82),
  ];
}

/** Eye-slit light of the assassin visor: where it sits and how wide. */
export const VISOR_SLIT = {
  /** Height of the glowing slit on the sculpted face. */
  y: 0.012,
  /** Slit band height. */
  height: 0.012,
  /** Half-angle span of the slit, stopping before the temples. */
  span: 0.46,
  /** Radial offset out of the face. */
  proud: 0.004,
} as const;

/**
 * Angular wrap-around visor of the hacker archetype, authored once.
 *
 * The dark lens band (costume) and the purple rim light (accents) are the same
 * shape; they used to be two independent guesses, which is why the glow sat as
 * a flat bar across the middle of the face while the lens sat higher up. Both
 * layers now call this and only differ in offset and colour.
 */
export const HACKER_VISOR = {
  /** Half angle of the lens across the face (radians). */
  span: 1.3,
  /** Columns the band is sampled at. */
  columns: 33,
  /** Top edge of the frame at the nose bridge. */
  topY: 0.0365,
  /** Bottom edge of the frame at the nose bridge. */
  bottomY: -0.003,
  /** How far the top edge drops at the temples. */
  topDrop: 0.0025,
  /** How far the bottom edge rises over the nose bridge. */
  bridgeLift: 0.024,
  /** How far the bottom edge rises where the lens becomes the temple strap. */
  templeLift: 0.022,
} as const;

/** Top edge of the visor frame at `angle` (0 = nose, ±span = temples). */
export function hackerVisorTop(angle: number): number {
  const { topY, topDrop } = HACKER_VISOR;
  return topY - topDrop * THREE.MathUtils.smoothstep(Math.abs(angle), 0.9, 1.5);
}

/** Bottom edge of the visor frame at `angle`; the nose bridge is cut out. */
export function hackerVisorBottom(angle: number): number {
  const { bottomY, bridgeLift, templeLift } = HACKER_VISOR;
  const side = Math.abs(angle);
  const bridge = 1 - THREE.MathUtils.smoothstep(side, 0.1, 0.34);
  const temple = THREE.MathUtils.smoothstep(side, 0.78, 1.25);
  return bottomY + bridgeLift * bridge + templeLift * temple;
}
