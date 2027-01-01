/**
 * Emissive accent layer for the fighter costumes.
 *
 * The costume itself is one merged `SkinnedMesh` whose single material is
 * tinted by the shared fabric atlas, so it cannot carry a per-archetype glow.
 * This module builds a second, much smaller `SkinnedMesh` that shares the
 * costume skeleton and holds only the parts that should read as light:
 * collar/wrist/boot trim, chest emblems, visor slits, piping and studs.
 *
 * The glow colour is the archetype's clothing theme secondary colour
 * (`ARCHETYPE_CLOTHING[...].themeColors.secondary`), so the 3D fighter, the
 * selection portraits and the anatomy view all agree on the archetype's
 * identity instead of carrying a second hand-tuned palette.
 *
 * @module components/shared/three/models
 * @korean 전사발광장식
 */

import * as THREE from "three";
import { ARCHETYPE_CLOTHING } from "../../../../data/archetypeClothing";
import { PlayerArchetype } from "../../../../types/common";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "../../../../utils/characterScaling";
import { headScale, skullSection, skullSurfacePoint, type FighterCostume } from "./fighterHead";
import {
  COSTUME_HEMS,
  collarProfile,
  hackerVisorBottom,
  HACKER_VISOR,
  helmetBrowProfile,
  HOOD_RIM_ROW,
  hoodProfile,
  VISOR_SLIT,
} from "./fighterHeadgear";
import { createTorsoGarment, garmentRadii, sectionPointAtX, type TorsoGarment } from "./fighterGarment";
import { bindFighterRig, FighterMeshGeometry, getFighterGeometryTier } from "./fighterMeshGeometry";

const ACCENT_NAME = "fighter-accents";

/**
 * Accent glow colour per archetype, sourced from the clothing theme so the
 * rendered fighter and the wardrobe data cannot drift apart.
 */
export const ARCHETYPE_ACCENT_COLORS: Readonly<Record<PlayerArchetype, number>> = {
  [PlayerArchetype.MUSA]: ARCHETYPE_CLOTHING[PlayerArchetype.MUSA].themeColors.secondary,
  [PlayerArchetype.AMSALJA]: ARCHETYPE_CLOTHING[PlayerArchetype.AMSALJA].themeColors.secondary,
  [PlayerArchetype.HACKER]: ARCHETYPE_CLOTHING[PlayerArchetype.HACKER].themeColors.secondary,
  [PlayerArchetype.JEONGBO_YOWON]:
    ARCHETYPE_CLOTHING[PlayerArchetype.JEONGBO_YOWON].themeColors.secondary,
  [PlayerArchetype.JOJIK_POKRYEOKBAE]:
    ARCHETYPE_CLOTHING[PlayerArchetype.JOJIK_POKRYEOKBAE].themeColors.secondary,
};

/**
 * Emissive strength. The arena bloom threshold is 0.72, so a plain 1.0
 * emissive would read as coloured plastic instead of light; this pushes the
 * trim past the threshold on every archetype while staying below blow-out.
 */
export const ACCENT_EMISSIVE_INTENSITY = 2;

export type FighterAccentMesh = THREE.SkinnedMesh<
  THREE.BufferGeometry,
  THREE.MeshStandardMaterial
>;

/** Combat state that modulates how hard the accent layer glows. */
export interface AccentEnergyInput {
  /** Ki charge, 0-100. */
  readonly ki: number;
  /** A stunned fighter's systems dim instead of flaring. */
  readonly isStunned: boolean;
  readonly health: number;
  readonly maxHealth: number;
}

/**
 * Emissive strength for the current combat state.
 *
 * A charged fighter (high Ki) burns brighter, a wounded one dims, and a
 * stunned one drops to a faint ember. The base is {@link ACCENT_EMISSIVE_INTENSITY},
 * so the idle look is unchanged and the glow becomes a readable state cue.
 */
export function getAccentEnergy({
  ki,
  isStunned,
  health,
  maxHealth,
}: AccentEnergyInput): number {
  if (isStunned) return ACCENT_EMISSIVE_INTENSITY * 0.35;
  const charge = THREE.MathUtils.clamp(ki / 100, 0, 1);
  const wound = 1 - THREE.MathUtils.clamp(maxHealth > 0 ? health / maxHealth : 1, 0, 1);
  return ACCENT_EMISSIVE_INTENSITY * (0.8 + 0.5 * charge - 0.25 * wound);
}

/** Boot shaft height per archetype, mirroring the footwear in `fighterCostume`. */
const BOOT_SHAFT: Readonly<Record<PlayerArchetype, number>> = {
  [PlayerArchetype.MUSA]: 0.185,
  [PlayerArchetype.AMSALJA]: 0.14,
  [PlayerArchetype.HACKER]: 0.17,
  [PlayerArchetype.JEONGBO_YOWON]: 0.14,
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: 0.17,
};

/**
 * Trouser-cuff stitch placement, mirroring the hem stations in
 * `fighterCostume` (`addLimbs`): hem rings at shaft+0.014 (radius
 * 0.067/0.071×build, shin→foot blend 0.08) and shaft−0.028 (0.069/0.073,
 * blend 0.12), centre z −0.024. The stitch interpolates those stations
 * instead of restating its own garment.
 */
const CUFF_STITCH = {
  lift: 0.005,
  radius: [0.07, 0.074] as const,
  blendTop: 0.1,
  blendBottom: 0.11,
  centerZ: -0.024,
} as const;

/** Sole centre along the foot (heel −0.08, toe 0.185 in `fighterCostume`). */
const SOLE_CENTER_Z = 0.0525;

const SIDES = [
  { suffix: "L", sign: -1 },
  { suffix: "R", sign: 1 },
] as const;

type Offset = readonly [number, number, number];
type Pair = readonly [number, number];

/** Shared unit cube; `detail()` clones it, so one instance serves every part. */
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

/** Radial gap (m) between a glowing band and the garment it rims. */
const ACCENT_CLEARANCE = 0.004;

function createAccentMaterial(accent: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.42,
    metalness: 0.3,
    emissive: accent,
    emissiveIntensity: ACCENT_EMISSIVE_INTENSITY,
    vertexColors: true,
    // The trim includes open strips (collar rim, hood rim, face bands) whose
    // winding is not guaranteed to face outward; double-sided keeps them lit.
    side: THREE.DoubleSide,
  });
}

/** Short glowing band wrapped around a limb. */
function band(
  body: FighterMeshGeometry,
  joint: string,
  offset: Offset,
  radius: Pair,
  axis: "x" | "y",
  accent: number,
): void {
  const step = axis === "x" ? 0.008 : 0.009;
  const [x, y, z] = offset;
  // An emissive band has to stand outside the garment it rims. The old 0.94
  // taper pulled the closing ring *inside* the cloth, so the front half of
  // every cuff disappeared behind the leg/arm and only the far side glowed.
  // A 4 mm clearance plus a nearly untapered closing ring keeps the whole
  // ring visible from any camera angle without reading as a floating halo.
  const proud: Pair = [radius[0] + ACCENT_CLEARANCE, radius[1] + ACCENT_CLEARANCE];
  const closed: Pair = [proud[0] * 0.99, proud[1] * 0.99];
  body.tube({
    joints: [joint, joint],
    axis,
    color: accent,
    rings: [
      { center: body.at(joint, x - (axis === "x" ? step : 0), y - (axis === "y" ? step : 0), z), radius: proud, blend: 0 },
      {
        center: body.at(joint, x + (axis === "x" ? step : 0), y + (axis === "y" ? step : 0), z),
        radius: closed,
        blend: 0,
      },
    ],
  });
}

/** Small rigid glowing plate or stud. */
function plate(
  body: FighterMeshGeometry,
  joint: string,
  at: THREE.Vector3,
  size: Offset,
  accent: number,
  rotation?: Offset,
): void {
  body.detail({
    joint,
    geometry: UNIT_BOX,
    at,
    size,
    color: accent,
    weave: "armor",
    rotation,
  });
}

/**
 * Thin lit rim hugging the outsole outline.
 *
 * The old glowing sole was a rectangular box slab wider and longer than
 * the boot: its square corners stuck out past the elliptical sole at the
 * toe/heel diagonals and read as flat plates under the boots in the
 * screenshots. This tube follows the sole's own ellipse (radii from the
 * contact rings in `fighterCostume`, ~2–3 mm proud), so the light traces
 * the outsole edge instead of frame around it.
 */
function soleRim(
  body: FighterMeshGeometry,
  suffix: string,
  build: number,
  accent: number,
): void {
  const foot = `foot_${suffix}`;
  const soleY = -FIGHTER_FOOT_SOLE_OFFSET_Y;
  body.tube({
    joints: [foot, foot],
    axis: "y",
    // Same 0.66 profile as the boot tube: a true ellipse rim sinks inside
    // the boot's fatter superellipse diagonals and only surfaces at the
    // poles, reading as disconnected dashes along the sole.
    profile: 0.66,
    color: accent,
    rings: [
      { center: body.at(foot, 0, soleY + 0.006, SOLE_CENTER_Z), radius: [0.0535 * build, 0.135], blend: 0 },
      { center: body.at(foot, 0, soleY + 0.015, SOLE_CENTER_Z), radius: [0.054 * build, 0.136], blend: 0 },
    ],
  });
}

/**
 * Glowing stitch line on the trouser cuff hem.
 *
 * This replaces the old ankle ring, which was bound 100% to the foot bone
 * and sized just past the end of the trouser tube: when the ankle bent the
 * ring pivoted with the foot while the cuff stayed with the shin, so the
 * ring swung out behind the leg as a floating halo (the "foot indicator
 * behind the leg" in the screenshots). The stitch instead interpolates the
 * hem's own shin→foot blends (see {@link CUFF_STITCH}), so it bends with
 * the cuff fabric it decorates and stays ~2.5 mm proud of the hem surface
 * at every ankle angle.
 */
function cuffStitch(
  body: FighterMeshGeometry,
  suffix: string,
  build: number,
  accent: number,
  shaft: number,
): void {
  const foot = `foot_${suffix}`;
  body.tube({
    joints: [`shin_${suffix}`, foot],
    axis: "y",
    color: accent,
    rings: [
      {
        center: body.at(foot, 0, shaft + CUFF_STITCH.lift, CUFF_STITCH.centerZ),
        radius: [CUFF_STITCH.radius[0] * build, CUFF_STITCH.radius[1] * build],
        blend: CUFF_STITCH.blendTop,
      },
      {
        center: body.at(foot, 0, shaft - 0.003, CUFF_STITCH.centerZ),
        radius: [CUFF_STITCH.radius[0] * build + 0.0005, CUFF_STITCH.radius[1] * build + 0.0005],
        blend: CUFF_STITCH.blendBottom,
      },
    ],
  });
}

/**
 * Glowing band that hugs the sculpted face, so visor slits and glasses glint
 * follow the skull relief instead of floating in front of it.
 */
function faceBand(
  body: FighterMeshGeometry,
  build: number,
  yCenter: number,
  height: number,
  angleSpan: number,
  accent: number,
): void {
  const face = headScale(build);
  const head = body.at("head");
  const columns = 13;
  body.grid({
    joints: ["head", "head"],
    rows: 2,
    columns,
    blend: () => 0,
    point: (row, column, target) => {
      const angle = -angleSpan + (column / (columns - 1)) * angleSpan * 2;
      const y = yCenter + (row === 0 ? height / 2 : -height / 2);
      const point = skullSurfacePoint(y, angle, face, 0.004);
      target.set(head.x + point.x, head.y + point.y, head.z + point.z);
    },
    uv: (row, column) => [column / (columns - 1), row],
    color: (_row, _column, target) => target.setHex(accent),
  });
}

/** Distance from the neck joint up to the head joint, as the costume sees it. */
function neckGap(body: FighterMeshGeometry): number {
  return body.at("head").y - body.at("neck").y;
}

/**
 * Glowing rim of the standing collar, tracing its turned top edge.
 *
 * The rim used to be drawn on a 6.3 cm ring of its own while the garment had
 * its own opening and height, matching neither: it crossed the throat as a hoop
 * and cut through the chin of the tallest collars. It is now built from the
 * same `collarProfile` rows the cloth uses, so the light *is* the collar's edge.
 */
function collarTrim(
  body: FighterMeshGeometry,
  build: number,
  archetype: PlayerArchetype,
  accent: number,
): void {
  const rows = collarProfile(archetype, build, neckGap(body));
  const top = rows[0];
  if (!top) return;
  const neck = body.at("neck");
  const columns = 23;
  // Row 0 follows the collar's top edge, row 1 folds 7 mm down its face, so the
  // trim reads as the turned edge of the collar rather than a floating arc.
  const lower = rows[1] ?? top;
  const rings = [
    { y: top.y, width: top.radius[0] + ACCENT_CLEARANCE, depth: top.radius[1] + ACCENT_CLEARANCE },
    { y: lower.y, width: lower.radius[0] + ACCENT_CLEARANCE + 0.001, depth: lower.radius[1] + ACCENT_CLEARANCE },
  ];
  body.grid({
    joints: ["neck", "neck"],
    rows: 2,
    columns,
    blend: () => 0,
    point: (row, column, target) => {
      const angle = top.opening - 0.03 + (column / (columns - 1)) * (Math.PI * 2 - 2 * (top.opening - 0.03));
      const ring = rings[row];
      target.set(
        neck.x + Math.sin(angle) * ring.width,
        neck.y + ring.y,
        neck.z + top.z + Math.cos(angle) * ring.depth,
      );
    },
    uv: (row, column) => [column / (columns - 1), row],
    color: (_row, _column, target) => target.setHex(accent),
  });
}

/**
 * Glowing rim around the assassin hood's face opening.
 *
 * Resolved from the same `hoodProfile` rows the cloth shell is built from, so
 * the light traces the opening the hood actually has instead of a fixed-radius
 * ring that sliced a line across the forehead and around the back of the head.
 */
function hoodRim(body: FighterMeshGeometry, build: number, accent: number): void {
  const head = body.at("head");
  const rows = hoodProfile(build);
  const row = rows[HOOD_RIM_ROW];
  const columns = 27;
  // A 2 mm seam riding the hood surface just inside the opening.
  const proud = 0.003;
  body.grid({
    joints: ["head", "head"],
    rows: 2,
    columns,
    blend: () => 0,
    point: (r, column, target) => {
      // The rim is an arc across the face opening, not a ring around the head:
      // the opening is the gap the hood leaves in front, so the seam runs from
      // one edge of it to the other (the old ring wrapped the back of the skull
      // and sliced a lit circle through the hood).
      const angle = (column / (columns - 1) - 0.5) * 2 * row.opening;
      // Row 0 is the hood edge; row 1 steps 5 mm down the opening, reading as a
      // lit seam rather than a floating arc.
      const y = r === 0 ? row.y : row.y - 0.005;
      const width = row.radius[0] + proud;
      const depth = row.radius[1] + proud;
      target.set(
        head.x + Math.sin(angle) * width,
        head.y + y,
        head.z + row.z + Math.cos(angle) * depth,
      );
    },
    uv: (r, column) => [column / (columns - 1), r],
    color: (_row, _column, target) => target.setHex(accent),
  });
}

/**
 * Glowing rim around the helmet's brow band.
 *
 * The helmet dome and its cheek band are built on the skull's own sections; the
 * optic and ear-strip glow used to be placed on the old fixed 10-12 cm dome and
 * floated off the temple on the slim-build fighters. Reading the brow band's
 * own ring keeps the light seated on the shell.
 */
function helmetRim(body: FighterMeshGeometry, build: number, accent: number): void {
  const head = body.at("head");
  // The band's eye-level ring is its widest and least shaded row.
  const brow = helmetBrowProfile(build)[1];
  const columns = 17;
  const span = 1.25;
  body.grid({
    joints: ["head", "head"],
    rows: 2,
    columns,
    blend: () => 0,
    point: (row, column, target) => {
      const angle = -span + (column / (columns - 1)) * span * 2;
      const y = brow.y + (row === 0 ? 0.004 : -0.004);
      const width = brow.radius[0] + ACCENT_CLEARANCE + 0.004;
      const depth = brow.radius[1] + ACCENT_CLEARANCE + 0.004;
      target.set(
        head.x + Math.sin(angle) * width,
        head.y + y,
        head.z + brow.z + Math.cos(angle) * depth,
      );
    },
    uv: (row, column) => [column / (columns - 1), row],
    color: (_row, _column, target) => target.setHex(accent),
  });
}

/**
 * Purple rim light of the hacker visor.
 *
 * Traces the *lower edge* of the shared visor frame (`HACKER_VISOR`), so the
 * glow is the lens rim. The old implementation drew a horizontal bar at eye
 * level across a span unrelated to the lens, which is why the purple light
 * covered the face instead of edging the glasses.
 */
function visorRim(body: FighterMeshGeometry, build: number, accent: number): void {
  const face = headScale(build);
  const head = body.at("head");
  const columns = HACKER_VISOR.columns;
  const point = new THREE.Vector3();
  body.grid({
    joints: ["head", "head"],
    rows: 2,
    columns,
    blend: () => 0,
    point: (row, column, target) => {
      const angle = -HACKER_VISOR.span + (column / (columns - 1)) * HACKER_VISOR.span * 2;
      // Row 0 rides the lens' lower edge, row 1 steps 4 mm up the lens.
      const y = hackerVisorBottom(angle) + (row === 0 ? 0.0005 : 0.0045);
      skullSurfacePoint(y, angle, face, 0.0082 - row * 0.0008, point);
      target.set(head.x + point.x, head.y + point.y, head.z + point.z);
    },
    uv: (row, column) => [column / (columns - 1), row],
    color: (_row, _column, target) => target.setHex(accent),
  });
}

/** Torso garment for a fighter, resolved from the same rings the costume uses. */
function torsoGarment(body: FighterMeshGeometry, archetype: PlayerArchetype): TorsoGarment {
  return createTorsoGarment(
    (name, x, y, z) => body.at(name, x, y, z),
    archetype,
    COSTUME_HEMS[archetype],
  ).garment;
}

/** Trim shared by the whole roster: collar rim, wrist cuffs and boot collars. */
function addSharedTrim(
  body: FighterMeshGeometry,
  archetype: PlayerArchetype,
  build: number,
  accent: number,
): void {
  collarTrim(body, build, archetype, accent);
  for (const { suffix, sign } of SIDES) {
    band(body, `wrist_${suffix}`, [sign * 0.013, 0, 0], [0.038 * build, 0.041 * build], "x", accent);
    cuffStitch(body, suffix, build, accent, BOOT_SHAFT[archetype]);
  }
}

/**
 * Chest plate placed on the jacket's own front.
 *
 * Every chest light used to sit on the same `0.118–0.12 * build` plane, which
 * is neither the jacket's depth at the sternum (~0.121 m) nor at the waist
 * (~0.092 m): the plate floated off the sternum and sank into the belly. The
 * plate is now resolved against the jacket section at its own height and
 * offset, so it hugs the cloth wherever the garment is.
 */
function chestPlate(
  body: FighterMeshGeometry,
  garment: TorsoGarment,
  y: number,
  x: number,
  proud: number,
  size: Offset,
  accent: number,
  rotation?: Offset,
): void {
  const point = sectionPointAtX(garment.jacket, y, x, proud);
  plate(body, "spine_upper", point, size, accent, rotation);
}

/** Archetype-specific light-carrying details. */
function addAccentDetails(
  body: FighterMeshGeometry,
  archetype: PlayerArchetype,
  build: number,
  accent: number,
): void {
  const garment = torsoGarment(body, archetype);
  const shoulderY = body.at("spine_upper").y;
  switch (archetype) {
    case PlayerArchetype.MUSA: {
      // Gold pauldron rims, a diamond chest emblem and a glowing belt buckle.
      for (const { suffix, sign } of SIDES) {
        // The shoulder cap is widest over the deltoid and closes to a nub at
        // its outer end: the rim rides the cap's third ring (0.072 m out),
        // where the dome is 0.067 × 0.06 m, not the old 0.064 plane.
        band(body, `upper_arm_${suffix}`, [sign * 0.072, 0, 0], [0.068 * build, 0.061 * build], "x", accent);
      }
      helmetRim(body, build, accent);
      // Diamond chest emblem on the cuirass front.
      chestPlate(body, garment, shoulderY - 0.075, 0, 0.022, [0.03, 0.03, 0.008], accent, [0, 0, Math.PI / 4]);
      // Belt buckle on the sash front (the sash rings resolve from the jacket
      // hem, so its depth follows the jacket's own flare).
      const sashSpan = garmentRadii(garment.jacket, body.at("pelvis").y - 0.056, 0.008);
      plate(body, "pelvis", body.at("pelvis", 0, -0.05, sashSpan[1] * 1.04), [0.055, 0.035, 0.01], accent);
      break;
    }
    case PlayerArchetype.AMSALJA: {
      // Cyan eye slit, a lit hood rim, arm piping and lit sole rims. The old
      // thigh/shin light bars are gone: rigid boxes on a tapered, bending
      // leg surfaced only in patches and read as floating dashes scattered
      // on the trousers; the costume's outer seam cord carries the leg line.
      faceBand(body, build, VISOR_SLIT.y, VISOR_SLIT.height, VISOR_SLIT.span, accent);
      hoodRim(body, build, accent);
      for (const { suffix, sign } of SIDES) {
        plate(body, `upper_arm_${suffix}`, body.at(`upper_arm_${suffix}`, sign * 0.06, 0.062 * build, 0), [0.11, 0.006, 0.006], accent);
        plate(body, `wrist_${suffix}`, body.at(`wrist_${suffix}`, -sign * 0.09, 0.05 * build, 0), [0.1, 0.006, 0.006], accent);
        soleRim(body, suffix, build, accent);
      }
      break;
    }
    case PlayerArchetype.HACKER: {
      // Purple visor rim light on the shared lens frame, circuit traces and lit soles.
      visorRim(body, build, accent);
      chestPlate(body, garment, shoulderY - 0.06, 0, 0.012, [0.09, 0.005, 0.005], accent);
      chestPlate(body, garment, shoulderY - 0.11, 0.028, 0.012, [0.005, 0.1, 0.005], accent);
      chestPlate(body, garment, shoulderY - 0.13, -0.02, 0.012, [0.07, 0.005, 0.005], accent, [0, 0, 0.5]);
      // Ear status strips ride the skull's own section at ear height, the same
      // one `addHeadgear` builds the ear cup on, so the light stays on the module.
      const ear = skullSection(0.007, headScale(build));
      for (const { sign } of SIDES) {
        plate(
          body,
          "head",
          body.at("head", sign * (ear.width + 0.0135), 0.009, -0.001),
          [0.004, 0.012, 0.014],
          accent,
        );
      }
      for (const { suffix } of SIDES) {
        soleRim(body, suffix, build, accent);
      }
      break;
    }
    case PlayerArchetype.JEONGBO_YOWON: {
      // Blue placket line down the jacket front, a browline glint and a badge.
      // Both ride the centre of the chest, where the curved front is flattest,
      // so they stay millimetres proud instead of floating off the sides.
      chestPlate(body, garment, shoulderY - 0.09, 0, 0.01, [0.008, 0.18, 0.006], accent);
      faceBand(body, build, 0.024, 0.006, 0.55, accent);
      chestPlate(body, garment, shoulderY - 0.02, -0.03 * build, 0.01, [0.024, 0.032, 0.008], accent);
      break;
    }
    case PlayerArchetype.JOJIK_POKRYEOKBAE: {
      // Red knuckle studs, collar spikes and a studded belt. (A glowing toe
      // shell was tried here and removed: a scaled sphere cannot follow the
      // toe-box curve down, so it read as a flat disc sitting on the toe —
      // and the box plate it replaced was buried inside the toe cap, so the
      // toe never carried glow in the shipped look anyway.)
      for (const { suffix, sign } of SIDES) {
        for (let index = 0; index < 4; index++) {
          plate(body, `hand_${suffix}`, body.at(`hand_${suffix}`, sign * 0.052, 0.013 * build, (1.5 - index) * 0.0185), [0.013, 0.009, 0.01], accent);
        }
      }
      // Spikes ride the collar's rim, skipping the front opening so none of
      // them floats in the gap above the sternum. Their radius and height come
      // from the collar profile itself: the old 8.8 cm ring was wider than the
      // collar and left five studs hanging around the neck.
      const collar = collarProfile(archetype, build, body.at("head").y - body.at("neck").y);
      const rim = collar[0];
      if (rim) {
        const spikes = 5;
        for (let index = 0; index < spikes; index++) {
          const angle = rim.opening + 0.18 + (index / (spikes - 1)) * (Math.PI * 2 - 2 * rim.opening - 0.36);
          plate(
            body,
            "neck",
            body.at(
              "neck",
              Math.sin(angle) * (rim.radius[0] + 0.002),
              rim.y - 0.004,
              rim.z + Math.cos(angle) * (rim.radius[1] + 0.002),
            ),
            [0.012, 0.014, 0.012],
            accent,
          );
        }
      }
      const studs = garmentRadii(garment.jacket, body.at("pelvis").y - 0.056, 0.008);
      for (let index = 0; index < 5; index++) {
        plate(
          body,
          "pelvis",
          body.at("pelvis", (index - 2) * 0.032 * build, -0.05, studs[1] * 1.05),
          [0.016, 0.022, 0.008],
          accent,
        );
      }
      break;
    }
  }
}

/**
 * Build the emissive accent mesh for one fighter, bound to the costume's
 * skeleton so it follows every pose, grounding correction and turn.
 */
export function createFighterAccents(
  bind: ReturnType<typeof bindFighterRig>,
  skeleton: THREE.Skeleton,
  archetype: PlayerArchetype,
  build: number,
  mobile: boolean,
): FighterAccentMesh {
  // Trim is thin, but an 6/8-sided glowing ring reads as an octagon around
  // a 44/28-sided limb — and its flat faces catch the bloom unevenly. Give
  // the accent layer its own share of the raised budget and the tier's ring
  // subdivision settings so cuffs stay round in every pose.
  const tier = getFighterGeometryTier(mobile);
  const body = new FighterMeshGeometry(
    bind.indices,
    bind.positions,
    mobile ? 12 : 20,
    tier.tubeRingSpacing,
    tier.tubeRingBlendStep,
  );
  const accent = ARCHETYPE_ACCENT_COLORS[archetype];
  addSharedTrim(body, archetype, build, accent);
  addAccentDetails(body, archetype, build, accent);
  const mesh = new THREE.SkinnedMesh(body.finish(), createAccentMaterial(accent));
  mesh.name = ACCENT_NAME;
  mesh.bind(skeleton, new THREE.Matrix4());
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/** The costume's accent layer, when it has been built. */
export function getFighterAccents(costume: FighterCostume): FighterAccentMesh | undefined {
  return costume.getObjectByName(ACCENT_NAME) as FighterAccentMesh | undefined;
}
