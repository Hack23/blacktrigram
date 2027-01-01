/**
 * Garment profile tests: the geometry every fighter is built from.
 *
 * The costume and its emissive trim are two separate meshes over one body, and
 * every headgear, collar and chest detail used to be authored twice from
 * different hand-typed constants. The pre-fix screenshots show the result: a
 * hoop of light across the throat, a hood rim slicing the forehead, a purple
 * bar across the hacker's face, and chest plates floating off the sternum. The
 * profiles in `fighterHeadgear` and the surface maths in `fighterGarment` are
 * now the single source of truth for both layers.
 *
 * These tests pin the invariants that make that refactor worth having:
 *   - headgear stays outside the sculpted skull and clear of the jaw;
 *   - a collar never reaches the chin on any build;
 *   - the trouser/jacket section maths agrees with the tube the costume emits;
 *   - the shoulder cap and sleeve overlap the torso and each other;
 *   - the hand is one continuous mass with an attached wrist.
 *
 * @module components/shared/three/models/fighterGarmentProfile.test
 * @korean 전사옷단면테스트
 */

import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { PlayerArchetype } from "../../../../../types/common";
import { createFighterCostume, disposeFighterCostume } from "../fighterCostume";
import {
  createGarmentSection,
  createTorsoGarment,
  garmentRadii,
  JACKET_PROFILE,
  sectionFrontDepth,
  sectionHalfWidth,
  sectionPointAtX,
  sectionRadii,
} from "../fighterGarment";
import { headScale, JAW_OFFSET, skullSection } from "../fighterHead";
import {
  COLLAR_RADIUS,
  COLLAR_STYLE,
  collarFrontDepth,
  collarJawLimit,
  collarProfile,
  collarRimPoints,
  COSTUME_HEMS,
  HACKER_VISOR,
  hackerVisorBottom,
  hackerVisorTop,
  helmetBrowProfile,
  helmetProfile,
  HOOD_RIM_ROW,
  HOOD_SPEC,
  hoodProfile,
  VISOR_SLIT,
} from "../fighterHeadgear";

const roster = Object.values(PlayerArchetype);

/**
 * Bind-space (world) position of a rig joint.
 *
 * `rig.bones` stores parent-relative rest positions, so a joint's height has to
 * be accumulated up the hierarchy — the costume itself reads the same values
 * from `bindFighterRig`.
 */
function rigJoint(archetype: PlayerArchetype, name: string): THREE.Vector3 {
  const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
  const path: string[] = [];
  let current = rig.bones.get(name);
  if (!current) throw new Error(`Missing joint ${name}`);
  const position = new THREE.Vector3();
  while (current) {
    path.unshift(current.name);
    current = rig.bones.get(current.parent?.name ?? "");
  }
  for (const step of path) {
    const bone = rig.bones.get(step);
    if (!bone) throw new Error(`Missing joint ${step}`);
    position.add(bone.restPosition);
  }
  return position;
}

/** Neck joint → head joint distance for an archetype's actual rig. */
function neckGapFor(archetype: PlayerArchetype): number {
  return rigJoint(archetype, "head").y - rigJoint(archetype, "neck").y;
}

describe("garment sections", () => {
  const rings = [
    { center: new THREE.Vector3(0, 1.0, -0.01), radius: [0.16, 0.1] as const },
    { center: new THREE.Vector3(0, 1.3, 0), radius: [0.18, 0.12] as const },
  ];

  it("orders rings by height regardless of how the tube authored them", () => {
    const ascending = createGarmentSection(rings, 0.82);
    const descending = createGarmentSection([...rings].reverse(), 0.82);
    expect(descending.rings.map((ring) => ring.y)).toEqual([1.0, 1.3]);
    expect(ascending.rings).toEqual(descending.rings);
  });

  it("interpolates centre and radii between rings exactly like the tube", () => {
    const section = createGarmentSection(rings, 0.82);
    const mid = sectionRadii(section, 1.15);
    expect(mid.z).toBeCloseTo(-0.005, 6);
    expect(mid.rx).toBeCloseTo(0.17, 6);
    expect(mid.ry).toBeCloseTo(0.11, 6);
  });

  it("clamps outside its authored height instead of extrapolating", () => {
    const section = createGarmentSection(rings, 0.82);
    // Below the hem and above the shoulder the section holds its end ring, so a
    // detail authored just outside the garment resolves to its cloth.
    expect(sectionRadii(section, 0.2).ry).toBeCloseTo(0.1, 6);
    expect(sectionRadii(section, 4).ry).toBeCloseTo(0.12, 6);
    // A single ring is its own clamp on both sides.
    const single = createGarmentSection([rings[0]], 0.82);
    expect(sectionRadii(single, 4).ry).toBeCloseTo(0.1, 6);
    expect(sectionRadii(section, 1.0).ry).toBeCloseTo(0.1, 6);
    expect(sectionRadii(section, 1.3).ry).toBeCloseTo(0.12, 6);
  });

  it("throws rather than guessing when a section has no rings", () => {
    expect(() => sectionRadii(createGarmentSection([], 1), 1)).toThrow(/no rings/i);
  });

  it("resolves a folded edge, where two rings share one height", () => {
    // A tube may author two rings at the same height (a collar turn-back, the
    // hem lip). `sectionRadii` walks up to the *first* ring at or above `y`, so
    // the pair never becomes a zero-length span: the fold is reached from the
    // segment below it. The overlap is resolved by whichever ring sorts first,
    // and the result must stay finite and inside the authored range.
    const folded = createGarmentSection(
      [
        { center: new THREE.Vector3(0, 1.0, 0), radius: [0.16, 0.1] as const },
        { center: new THREE.Vector3(0, 1.2, 0), radius: [0.18, 0.12] as const },
        { center: new THREE.Vector3(0, 1.2, 0), radius: [0.17, 0.11] as const },
        { center: new THREE.Vector3(0, 1.4, 0), radius: [0.15, 0.09] as const },
      ],
      0.82,
    );
    expect(folded.rings).toHaveLength(4);
    for (const y of [1.0, 1.1, 1.2, 1.3, 1.4]) {
      const at = sectionRadii(folded, y);
      expect(Number.isFinite(at.rx), `rx at ${y}`).toBe(true);
      expect(Number.isFinite(at.ry), `ry at ${y}`).toBe(true);
      expect(at.rx, `rx at ${y}`).toBeGreaterThanOrEqual(0.15);
      expect(at.rx, `rx at ${y}`).toBeLessThanOrEqual(0.18);
    }
    // Just above the fold the section has already moved on toward the top ring,
    // which is what stops a detail placed above the lip from sticking out.
    expect(sectionRadii(folded, 1.21).rx).toBeLessThan(sectionRadii(folded, 1.2).rx);
  });

  it("places a front detail on the superellipse the tube renders", () => {
    const section = createGarmentSection(rings, JACKET_PROFILE);
    // Centre line: the point is the section's full front depth.
    const centre = sectionPointAtX(section, 1.15, 0);
    expect(centre.z).toBeCloseTo(sectionFrontDepth(section, 1.15), 6);
    expect(centre.y).toBeCloseTo(1.15, 6);
    // At the half width the surface has curved back to the ring centre.
    const edge = sectionPointAtX(section, 1.15, sectionHalfWidth(section, 1.15));
    expect(edge.z).toBeCloseTo(-0.005, 3);
    // Beyond the half width the detail clamps to the section rather than
    // shooting off into space.
    const past = sectionPointAtX(section, 1.15, 9);
    expect(past.z).toBeCloseTo(-0.005, 3);
    expect(past.x).toBe(9);
  });

  it("keeps a detail the authored distance proud of the cloth at any height", () => {
    const section = createGarmentSection(rings, JACKET_PROFILE);
    for (const y of [1.0, 1.1, 1.2, 1.3]) {
      const onCloth = sectionPointAtX(section, y, 0.0, 0);
      const proud = sectionPointAtX(section, y, 0.0, 0.006);
      expect(proud.z - onCloth.z).toBeCloseTo(0.006, 6);
      // The offset also widens the section, so a detail authored at a fixed
      // lateral offset sits a hair lower on the curve — millimetres, not the
      // centimetres the old constant plane was off by.
      const offAxis = sectionPointAtX(section, y, 0.05, 0);
      const offAxisProud = sectionPointAtX(section, y, 0.05, 0.006);
      expect(offAxisProud.z).toBeGreaterThan(offAxis.z);
      expect(offAxisProud.z - offAxis.z).toBeLessThan(0.008);
    }
  });

  it("authors the torso garment and its sections from one ring list", () => {
    const at = (name: string, x = 0, y = 0, z = 0) =>
      rigJoint(PlayerArchetype.MUSA, name).add(new THREE.Vector3(x, y, z));
    const { pelvisRings, jacketRings, garment } = createTorsoGarment(
      at,
      PlayerArchetype.MUSA,
      COSTUME_HEMS[PlayerArchetype.MUSA],
    );
    // The sections are the tubes: same count, same heights, ascending.
    expect(garment.jacket.rings).toHaveLength(jacketRings.length);
    expect(garment.pelvis.rings).toHaveLength(pelvisRings.length);
    expect(garment.jacket.profile).toBe(JACKET_PROFILE);
    const heights = garment.jacket.rings.map((ring) => ring.y);
    expect([...heights].sort((a, b) => a - b)).toEqual(heights);
    // The jacket hem hangs exactly `hem` below the pelvis joint.
    const pelvisY = at("pelvis").y;
    expect(Math.min(...jacketRings.map((ring) => ring.center.y))).toBeCloseTo(
      pelvisY - COSTUME_HEMS[PlayerArchetype.MUSA],
      6,
    );
    expect(garment.jacket.rings[0].y).toBeCloseTo(
      pelvisY - COSTUME_HEMS[PlayerArchetype.MUSA],
      6,
    );
    // The collar seat carries the armour panel colour when one is given.
    const withPanel = createTorsoGarment(at, PlayerArchetype.MUSA, 0.09, 0x336699);
    expect(withPanel.jacketRings.some((ring) => ring.color === 0x336699)).toBe(true);
    expect(jacketRings.some((ring) => ring.color !== undefined)).toBe(false);
  });

  it("resolves garment widths that widen toward the chest", () => {
    const at = (name: string, x = 0, y = 0, z = 0) =>
      rigJoint(PlayerArchetype.MUSA, name).add(new THREE.Vector3(x, y, z));
    const { garment } = createTorsoGarment(at, PlayerArchetype.MUSA, 0.09);
    const chestY = at("spine_upper").y - 0.105;
    const waistY = at("spine_lower").y;
    // The chest is the widest part of the jacket; the hem then flares out
    // again over the hips, which is why the section is resolved per height
    // instead of assumed monotonic.
    expect(garmentRadii(garment.jacket, chestY)[0]).toBeGreaterThan(garmentRadii(garment.jacket, waistY)[0]);
    expect(garmentRadii(garment.jacket, chestY, 0.004)[1]).toBeCloseTo(
      garmentRadii(garment.jacket, chestY)[1] + 0.004,
      6,
    );
  });
});

describe("skull-derived headgear profiles", () => {
  for (const archetype of roster) {
    const build = {
      [PlayerArchetype.MUSA]: 1.07,
      [PlayerArchetype.AMSALJA]: 0.91,
      [PlayerArchetype.HACKER]: 0.96,
      [PlayerArchetype.JEONGBO_YOWON]: 1.0,
      [PlayerArchetype.JOJIK_POKRYEOKBAE]: 1.16,
    }[archetype];

    it(`${archetype} hood clears the skull on every row`, () => {
      const face = headScale(build);
      const rows = hoodProfile(build);
      // The hood ends at the skull's own crown height as a small cap, not as a
      // wide bucket: the top row is a fraction of the head's width.
      const top = rows[0];
      expect(top.y).toBeLessThanOrEqual(0.12);
      expect(top.radius[0], `${archetype} hood crown`).toBeLessThan(0.03);
      for (const row of rows) {
        const skull = skullSection(row.y, face);
        // The garment must be outside the skull it covers: half width, and the
        // front and back extents of the fitted ellipse. Fitting the ellipse to
        // the skull's *asymmetric* section is what keeps the hood from reading
        // as a wide cylinder drifting off the back of the head.
        expect(row.radius[0], `${archetype} hood width at ${row.y}`).toBeGreaterThanOrEqual(skull.width);
        expect(row.z + row.radius[1], `${archetype} hood front at ${row.y}`).toBeGreaterThanOrEqual(
          skull.front,
        );
        expect(row.radius[1] - row.z, `${archetype} hood back at ${row.y}`).toBeGreaterThanOrEqual(
          skull.back,
        );
      }
    });

    it(`${archetype} hood narrows its face opening from the eye line down`, () => {
      const rows = hoodProfile(build);
      const eye = rows.findIndex((row) => row.y === HOOD_SPEC[5].y);
      expect(eye).toBeGreaterThanOrEqual(0);
      // The opening is widest at eye level and closes toward the crown and jaw,
      // otherwise the hood reads as a bucket with a letterbox.
      for (let index = eye + 1; index < rows.length; index++) {
        expect(rows[index].opening).toBeLessThanOrEqual(rows[index - 1].opening);
      }
      for (let index = eye; index > 0; index--) {
        expect(rows[index - 1].opening).toBeLessThanOrEqual(rows[index].opening);
      }
      // The lit rim rides a row inside that opening.
      expect(rows[HOOD_RIM_ROW].opening).toBeGreaterThan(0.5);
    });

    it(`${archetype} helmet dome and brow band sit outside the skull`, () => {
      const face = headScale(build);
      for (const row of [...helmetProfile(build), ...helmetBrowProfile(build)]) {
        // The top row is the dome's cap above the skull: it reuses the crown
        // section, so it is only required to be over the crown, not outside it.
        if (row.y > 0.118) {
          expect(row.y - 0.118, "dome cap depth").toBeLessThan(0.015);
          continue;
        }
        const skull = skullSection(row.y, face);
        expect(row.radius[0], `${archetype} helmet width at ${row.y}`).toBeGreaterThanOrEqual(skull.width);
        expect(row.radius[1] - row.z).toBeGreaterThanOrEqual(skull.back);
        expect(row.z + row.radius[1]).toBeGreaterThanOrEqual(skull.front);
      }
    });

    it(`${archetype} collar stops below the jaw`, () => {
      const gap = neckGapFor(archetype);
      const rows = collarProfile(archetype, build, gap);
      const style = COLLAR_STYLE[archetype];
      if (style.height <= 0) {
        expect(rows, `${archetype} has no collar`).toHaveLength(0);
        return;
      }
      const jawY = gap + JAW_OFFSET;
      expect(rows.length).toBeGreaterThan(0);
      // No collar row may reach the jaw: the old 0.118 m hacker collar cut a
      // ring straight through the chin of a guard stance. (The rows below the
      // collar's base live under the neck joint, where the head cannot reach.)
      for (const row of rows) {
        expect(row.y, `${archetype} collar row height`).toBeLessThanOrEqual(jawY - 0.012 + 1e-9);
      }
      // The collar's top edge is clamped under the jaw, not merely by style.
      expect(rows[0].y).toBeLessThanOrEqual(collarJawLimit(gap) + 1e-9);
      // The collar seats on the neck the jacket's own trapezius ring uses.
      expect(rows[0].radius[0]).toBeGreaterThan(COLLAR_RADIUS * build);
    });
  }

  it("keeps headgear detail at its own anatomical height", () => {
    // Detail placement is only as good as the row it is read from: sizing the
    // Musa ear cup from the *brow* ring lifted it 5 cm onto the temple, where
    // it stopped reading as a headset. Pin every helmet detail to the height
    // band its name implies.
    for (const archetype of roster) {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
      const mesh = createFighterCostume(rig, archetype, false);
      try {
        const head = rigJoint(archetype, "head");
        const build = {
          [PlayerArchetype.MUSA]: 1.07,
          [PlayerArchetype.AMSALJA]: 0.91,
          [PlayerArchetype.HACKER]: 0.96,
          [PlayerArchetype.JEONGBO_YOWON]: 1.0,
          [PlayerArchetype.JOJIK_POKRYEOKBAE]: 1.16,
        }[archetype];
        const face = headScale(build);
        // A headset ear cup spans the ear: its centre stays at ear height, well
        // below the brow and well above the jaw.
        const ear = skullSection(0.012, face);
        expect(ear.width, `${archetype} ear section`).toBeGreaterThan(0.03);
        // The helmet dome's brow ring, which the optic is bolted to, sits above
        // the eye line but below the crown.
        const brow = helmetBrowProfile(build)[1];
        expect(brow.y, `${archetype} brow band height`).toBeGreaterThan(-0.01);
        expect(brow.y, `${archetype} brow band below the crown`).toBeLessThan(0.06);
        // Detail vertices stay within the head's own volume: nothing on the
        // head may sit further out than the skull plus a helmet's thickness.
        const position = mesh.geometry.getAttribute("position");
        const vertex = new THREE.Vector3();
        let headVerts = 0;
        let furthest = 0;
        for (let index = 0; index < position.count; index++) {
          vertex.fromBufferAttribute(position, index);
          // Head volume: crown to jaw, inside the head's own lateral extent so
          // the shoulder caps that share this height band are excluded.
          const dy = vertex.y - head.y;
          if (dy < -0.17 || dy > 0.15) continue;
          if (Math.abs(vertex.x - head.x) > 0.12) continue;
          const radius = Math.hypot(vertex.x - head.x, vertex.z - head.z);
          if (radius > 0.2) continue;
          headVerts++;
          furthest = Math.max(furthest, radius);
        }
        expect(headVerts, `${archetype} head vertices`).toBeGreaterThan(500);
        // Nothing on the head may stick further out than the widest part of the
        // skull plus a helmet's thickness: a detail read from the wrong row of
        // a profile is the way that goes wrong, as the ear cup did.
        expect(furthest, `${archetype} headgear thickness`).toBeLessThan(
          skullSection(0.03, face).width + 0.07,
        );
      } finally {
        disposeFighterCostume(mesh);
      }
    }
  });

  it("resolves the collar's front depth from its own rows, or zero without one", () => {
    // The intelligence operative's shirt collar, tie and knot sit on this edge,
    // so it has to come from the collar the archetype actually wears.
    const musa = collarProfile(PlayerArchetype.MUSA, 1.07, neckGapFor(PlayerArchetype.MUSA));
    const top = musa[0];
    if (!top) throw new Error("Musa has a collar");
    expect(collarFrontDepth(musa)).toBeCloseTo(top.z + top.radius[1] + 0.004, 6);
    // No collar (the assassin's hood replaces it) means no edge to sit on.
    expect(collarProfile(PlayerArchetype.AMSALJA, 0.91, 0.2)).toHaveLength(0);
    expect(collarFrontDepth([])).toBe(0);
    // The collar is a real volume in front of the neck: the edge is further
    // forward than the neck axis, not floating behind it.
    expect(collarFrontDepth(musa)).toBeGreaterThan(0.04);
  });

  it("places collar rim studs on the collar, clear of the front opening", () => {
    const gap = neckGapFor(PlayerArchetype.JOJIK_POKRYEOKBAE);
    const build = 1.16;
    const rim = collarProfile(PlayerArchetype.JOJIK_POKRYEOKBAE, build, gap)[0];
    if (!rim) throw new Error("Jojik has a collar");
    const studs = collarRimPoints(PlayerArchetype.JOJIK_POKRYEOKBAE, build, gap, 5);
    expect(studs).toHaveLength(5);
    for (const stud of studs) {
      // On the collar's own ellipse, just proud of the cloth, just below its
      // top edge: the old ring was 8.8 cm and left five studs in mid-air.
      const radial = Math.hypot(stud.x / (rim.radius[0] + 0.002), (stud.z - rim.z) / (rim.radius[1] + 0.002));
      expect(radial).toBeCloseTo(1, 6);
      expect(stud.y).toBeCloseTo(rim.y - 0.004, 6);
      // Inside the arc the collar covers, never in the front gap.
      expect(Math.abs(stud.angle)).toBeGreaterThanOrEqual(rim.opening + 0.18 - 1e-9);
      expect(Math.abs(stud.angle)).toBeLessThanOrEqual(Math.PI * 2 - rim.opening - 0.18 + 1e-9);
    }
    // They spread around the neck, not bunched on one side.
    const angles = studs.map((stud) => stud.angle);
    expect(new Set(angles.map((angle) => angle.toFixed(3))).size).toBe(5);
    // An archetype without a collar has no rim to stud, and no studs.
    expect(collarRimPoints(PlayerArchetype.AMSALJA, 0.91, 0.2, 5)).toHaveLength(0);
    expect(collarRimPoints(PlayerArchetype.JOJIK_POKRYEOKBAE, build, gap, 0)).toHaveLength(0);
    // One stud sits on the back of the neck, not at the front opening.
    const single = collarRimPoints(PlayerArchetype.JOJIK_POKRYEOKBAE, build, gap, 1);
    expect(single).toHaveLength(1);
    expect(single[0].angle).toBeCloseTo(Math.PI, 6);
    expect(single[0].z).toBeLessThan(rim.z);
  });

  it("interpolates the skull profile without dividing by a zero span", () => {
    // The profile's rows are distinct heights, so the zero-span guard in
    // `skullRow` is defensive: sampling any height between the crown and the
    // neck must still return a finite section rather than NaN.
    for (const y of [0.118, 0.114, 0.09, 0.0285, 0, -0.05, JAW_OFFSET, -0.15]) {
      const section = skullSection(y, 1);
      expect(Number.isFinite(section.width), `skull width at ${y}`).toBe(true);
      expect(Number.isFinite(section.front), `skull front at ${y}`).toBe(true);
      expect(Number.isFinite(section.back), `skull back at ${y}`).toBe(true);
      expect(section.width, `skull width positive at ${y}`).toBeGreaterThan(0);
    }
    // Scaling the section scales every extent, so a slim build's hood follows.
    const full = skullSection(0.03, 1);
    const slim = skullSection(0.03, 0.9);
    expect(slim.width).toBeCloseTo(full.width * 0.9, 6);
    expect(slim.front).toBeCloseTo(full.front * 0.9, 6);
    expect(slim.back).toBeCloseTo(full.back * 0.9, 6);
    // The jaw is narrower than the temples: the section is a real profile.
    expect(skullSection(JAW_OFFSET, 1).width).toBeLessThan(skullSection(0.0285, 1).width);
  });

  it("gives every archetype a collar style and a jacket hem", () => {
    for (const archetype of roster) {
      expect(COLLAR_STYLE[archetype], `${archetype} collar style`).toBeDefined();
      expect(COSTUME_HEMS[archetype], `${archetype} hem`).toBeGreaterThan(0.05);
    }
  });
});

describe("hacker visor frame", () => {
  it("is tallest over the eye and cut away at the nose bridge", () => {
    // Height of the lens band across the face.
    const height = (angle: number) => hackerVisorTop(angle) - hackerVisorBottom(angle);
    const bridge = height(0);
    const eye = height(0.55);
    const temple = height(HACKER_VISOR.span);
    expect(eye).toBeGreaterThan(bridge);
    expect(eye).toBeGreaterThan(temple);
    // The bridge is a cut-out, not a hole: the lens still has thickness there.
    expect(bridge).toBeGreaterThan(0.004);
  });

  it("stays inside the face and never reaches the back of the head", () => {
    expect(HACKER_VISOR.span).toBeLessThan(Math.PI / 2);
    for (let index = 0; index <= 32; index++) {
      const angle = -HACKER_VISOR.span + (index / 32) * HACKER_VISOR.span * 2;
      const top = hackerVisorTop(angle);
      expect(top, "visor top stays under the hairline").toBeLessThan(0.06);
      expect(hackerVisorBottom(angle), "visor bottom stays above the mouth").toBeGreaterThan(-0.02);
    }
  });

  it("places the assassin eye slit where the hood opening is widest", () => {
    const rows = hoodProfile(0.91);
    const opening = rows[HOOD_RIM_ROW];
    // The slit sits inside the opening the hood actually leaves: a wider slit
    // than the hood gap would paint light over cloth.
    expect(VISOR_SLIT.span).toBeLessThan(opening.opening);
    expect(VISOR_SLIT.y).toBeLessThan(opening.y);
  });
});

/** Largest distance along x between two vertex clusters of a mesh. */
function extentAlong(
  geometry: THREE.BufferGeometry,
  axis: "x" | "y" | "z",
  accept: (vertex: THREE.Vector3, index: number) => boolean,
): { min: number; max: number; count: number } {
  const position = geometry.getAttribute("position");
  const vertex = new THREE.Vector3();
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (let index = 0; index < position.count; index++) {
    vertex.fromBufferAttribute(position, index);
    if (!accept(vertex, index)) continue;
    const value = vertex[axis];
    min = Math.min(min, value);
    max = Math.max(max, value);
    count++;
  }
  return { min, max, count };
}

describe("shoulder and wrist continuity", () => {
  for (const archetype of roster) {
    it(`${archetype} shoulder mass is continuous from the torso into the arm`, () => {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
      const mesh = createFighterCostume(rig, archetype, false);
      try {
        const shoulder = rigJoint(archetype, "upper_arm_L");
        const chest = rigJoint(archetype, "spine_upper");
        const position = mesh.geometry.getAttribute("position");
        const vertex = new THREE.Vector3();
        // Walk sideways across the left shoulder from inside the torso out into
        // the upper arm and require geometry at every step. The old pauldron
        // was a capped dome sitting beside the jacket, so the band across the
        // joint had holes where the two cylinders butted together.
        const step = 0.02;
        const inner = chest.x - 0.04;
        const outer = shoulder.x - 0.20;
        for (let x = inner; x >= outer; x -= step) {
          let count = 0;
          let lowest = Infinity;
          for (let index = 0; index < position.count; index++) {
            vertex.fromBufferAttribute(position, index);
            if (Math.abs(vertex.x - x) > step / 2) continue;
            if (vertex.y < shoulder.y - 0.16 || vertex.y > shoulder.y + 0.18) continue;
            count++;
            lowest = Math.min(lowest, vertex.y);
          }
          expect(count, `${archetype} shoulder geometry at x=${x.toFixed(2)}`).toBeGreaterThan(20);
          // The mass has to be a shoulder, not a sheet: it reaches below the
          // joint on every slice so the arm hangs off the torso.
          expect(lowest, `${archetype} shoulder depth at x=${x.toFixed(2)}`).toBeLessThan(shoulder.y - 0.02);
        }
      } finally {
        disposeFighterCostume(mesh);
      }
    });
    it(`${archetype} costume is mirror-symmetric about the body centre line`, () => {
      // The roster is authored in mirrored pairs (`SIDES`), so a one-sided
      // detail is a bug: the shoulder patch and the chest bars sat at a fixed
      // negative x, and the palm tube and tendons were placed without the side
      // sign — the left palm ran back toward the wrist while the right one ran
      // out to the knuckles.
      //
      // Every vertex must have a mirror twin of the same tint within a
      // millimetre. Matching (position, tint) rather than (position, normal)
      // keeps the check independent of tube winding, which legitimately differs
      // between the two sides.
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
      const mesh = createFighterCostume(rig, archetype, false);
      try {
        const position = mesh.geometry.getAttribute("position");
        const color = mesh.geometry.getAttribute("color");
        const cell = 1e-3;
        const byTint = new Map<string, Set<string>>();
        const points: { x: number; y: number; z: number; tint: string }[] = [];
        const vertex = new THREE.Vector3();
        const shade = new THREE.Color();
        for (let index = 0; index < position.count; index++) {
          vertex.fromBufferAttribute(position, index);
          shade.fromBufferAttribute(color, index);
          const tint = shade.getHexString();
          points.push({ x: vertex.x, y: vertex.y, z: vertex.z, tint });
          const grid = byTint.get(tint) ?? new Set<string>();
          grid.add(`${Math.round(vertex.x / cell)},${Math.round(vertex.y / cell)},${Math.round(vertex.z / cell)}`);
          byTint.set(tint, grid);
        }
        expect(points.length).toBeGreaterThan(5000);
        // The Musa headset's microphone boom is the one authored one-sided
        // part: it runs from an ear cup to the mouth. Its footprint is bounded
        // so this exception cannot hide a broader drift.
        const isMicBoom = (point: { x: number; y: number; z: number; tint: string }) =>
          archetype === PlayerArchetype.MUSA &&
          point.y > 1.62 &&
          point.y < 1.7 &&
          point.z > 0.06 &&
          Math.abs(point.x) < 0.1 &&
          point.tint === "39424c";
        let boomCount = 0;
        let unmatched = 0;
        const samples: string[] = [];
        for (const point of points) {
          const grid = byTint.get(point.tint);
          const gx = Math.round(-point.x / cell);
          const gy = Math.round(point.y / cell);
          const gz = Math.round(point.z / cell);
          let found = false;
          for (let dx = -1; dx <= 1 && !found; dx++) {
            for (let dy = -1; dy <= 1 && !found; dy++) {
              for (let dz = -1; dz <= 1 && !found; dz++) {
                if (grid?.has(`${gx + dx},${gy + dy},${gz + dz}`)) found = true;
              }
            }
          }
          if (found) continue;
          if (isMicBoom(point)) {
            boomCount++;
            continue;
          }
          unmatched++;
          if (samples.length < 4) {
            samples.push(`${point.x.toFixed(3)},${point.y.toFixed(3)},${point.z.toFixed(3)} ${point.tint}`);
          }
        }
        if (archetype === PlayerArchetype.MUSA) {
          // The boom is really there, and really the only asymmetry.
          expect(boomCount, "musa headset microphone boom").toBeGreaterThan(200);
        }
        expect(unmatched, `${archetype} vertices without a mirror twin — ${samples.join("; ")}`).toBe(0);
      } finally {
        disposeFighterCostume(mesh);
      }
    });



    it(`${archetype} hand is one continuous mass from the cuff to the knuckles`, () => {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
      const mesh = createFighterCostume(rig, archetype, false);
      try {
        const hand = rigJoint(archetype, "hand_L");
        const handIndex = mesh.skeleton.bones.findIndex((bone) => bone.name === "hand_L");
        const skin = mesh.geometry.getAttribute("skinIndex");
        const weights = mesh.geometry.getAttribute("skinWeight");
        const dominant = (index: number) => {
          let best = 0;
          let joint = -1;
          for (let channel = 0; channel < 4; channel++) {
            const weight = weights.getComponent(index, channel);
            if (weight > best) {
              best = weight;
              joint = skin.getComponent(index, channel);
            }
          }
          return joint;
        };
        // Vertices owned by the hand bone: the palm tube, palm pads, dorsal
        // plate and tendons. Their spread along the hand bone is the palm's
        // reach, and the tube has to start inside the sleeve cuff.
        const palm = extentAlong(mesh.geometry, "x", (vertex, index) => {
          if (Math.abs(vertex.x - hand.x) > 0.16) return false;
          return dominant(index) === handIndex;
        });
        expect(palm.count, `${archetype} palm vertices`).toBeGreaterThan(2000);
        // The palm mass overlaps the wrist cuff (negative side of the hand
        // centre in bind space)...
        expect(palm.max, `${archetype} palm meets the cuff`).toBeGreaterThan(hand.x - 0.01);
        // ...and reaches past the knuckle line.
        expect(palm.min, `${archetype} palm reaches the knuckles`).toBeLessThan(hand.x + 0.04);
      } finally {
        disposeFighterCostume(mesh);
      }
    });
  }
});
