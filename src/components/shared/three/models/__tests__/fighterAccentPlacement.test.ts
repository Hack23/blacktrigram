/**
 * Accent placement tests.
 *
 * Emissive trim has to sit on the garment it decorates and follow it when
 * the joint bends. The old ankle ring was bound 100% to the foot bone at a
 * height just past the trouser tube's end, so in a stance it pivoted away
 * from the shin and floated behind the leg as a detached halo (the bug in
 * the belt-down screenshots). The cuff stitch now interpolates the hem's
 * own shin→foot blends; these tests pin its radial fit to the hem, its
 * mixed skinning weights, and its tracking of the hem centre when the
 * ankle plantar-flexes. The lit sole rim is likewise pinned to the
 * outsole ellipse: the old rectangular slab's corners stuck out past the
 * toe/heel diagonals as flat plates.
 *
 * @module components/shared/three/models/fighterAccentPlacement.test
 */

import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes, getFighterCostumeBuild } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { createInitialHandAnimationState } from "../../../../../systems/animation/builders/HandPoses";
import { PlayerArchetype } from "../../../../../types/common";
import { HandPoseType } from "../../../../../types/hand-animation";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "../../../../../utils/characterScaling";
import { createFighterCostume, disposeFighterCostume, getFighterCostumeParts, updateFighterCostume } from "../fighterCostume";

const roster = Object.values(PlayerArchetype);
/** Boot shaft height per archetype, mirroring `fighterCostume` / `fighterAccents`. */
const BOOT_SHAFT: Readonly<Record<PlayerArchetype, number>> = {
  [PlayerArchetype.MUSA]: 0.185,
  [PlayerArchetype.AMSALJA]: 0.14,
  [PlayerArchetype.HACKER]: 0.17,
  [PlayerArchetype.JEONGBO_YOWON]: 0.14,
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: 0.17,
};
/** Sole glow is only built for the archetypes with lit outsoles. */
const LIT_SOLES = [PlayerArchetype.AMSALJA, PlayerArchetype.HACKER] as const;
/** Sole centre along the foot, mirroring `SOLE_CENTER_Z` in fighterAccents. */
const SOLE_CENTER_Z = 0.0525;

interface Extent { readonly x: number; readonly z: number; readonly count: number }

/** Largest x/z extent from `center` for vertices within a thin height window. */
function extent(
  geometry: THREE.BufferGeometry,
  center: THREE.Vector3,
  window: number,
  limit: number,
  joints?: readonly number[],
): Extent {
  const position = geometry.getAttribute("position");
  const skin = geometry.getAttribute("skinIndex");
  const vertex = new THREE.Vector3();
  let x = 0;
  let z = 0;
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    if (joints && !joints.includes(skin.getX(i)) && !joints.includes(skin.getY(i))) continue;
    const dx = Math.abs(vertex.x - center.x);
    const dy = Math.abs(vertex.y - center.y);
    const dz = Math.abs(vertex.z - center.z);
    if (dy > window || Math.hypot(dx, dz) > limit) continue;
    x = Math.max(x, dx);
    z = Math.max(z, dz);
    count++;
  }
  return { x, z, count };
}

function create(archetype: PlayerArchetype, mobile = false) {
  const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
  const costume = createFighterCostume(rig, archetype, mobile);
  costume.updateMatrixWorld(true);
  return { rig, costume };
}

function boneWorld(costume: ReturnType<typeof createFighterCostume>, name: string): THREE.Vector3 {
  const bone = costume.skeleton.getBoneByName(name);
  if (!bone) throw new Error(`Missing bone ${name}`);
  return new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
}

describe("fighter accent placement", () => {
  for (const archetype of roster) {
    for (const mobile of [false, true]) {
      it(`${archetype} (mobile=${mobile}) keeps the cuff stitch hugging the trouser hem`, () => {
        const { costume } = create(archetype, mobile);
        try {
          const { accents } = getFighterCostumeParts(costume);
          expect(accents).toBeDefined();
          const footPos = boneWorld(costume, "foot_L");
          // Stitch centre height (between its two rings) on the hem centreline.
          const center = footPos.clone().add(new THREE.Vector3(0, BOOT_SHAFT[archetype] + 0.001, -0.024));
          const shinIndex = costume.skeleton.bones.findIndex((b) => b.name === "shin_L");
          const footIndex = costume.skeleton.bones.findIndex((b) => b.name === "foot_L");
          const legJoints = [footIndex, shinIndex];
          // Only the leg/boot surface belongs in this comparison: a knee
          // plate hanging nearby is a separate garment, not the cuff.
          const leg = extent(costume.geometry, center, 0.012, 0.12, legJoints);
          const glow = extent(accents!.geometry, center, 0.012, 0.12);
          expect(leg.count).toBeGreaterThan(20);
          expect(glow.count).toBeGreaterThan(12);
          // The stitch sits ~2.5 mm proud of the hem: it must clear the leg
          // surface, but by millimetres — not by the centimetres that made
          // the old ring read as a floating halo behind the leg.
          expect(glow.x, "stitch must clear the cuff sideways").toBeGreaterThan(leg.x - 0.001);
          expect(glow.x, "stitch must hug the cuff sideways").toBeLessThan(leg.x + 0.008);
          expect(glow.z, "stitch must clear the cuff front-to-back").toBeGreaterThan(leg.z + 0.001);
          expect(glow.z, "stitch must hug the cuff front-to-back").toBeLessThan(leg.z + 0.008);
          // Both ring lines are weighted shin+foot, interpolating the hem's
          // own blends (shin-heavy, mirroring the boot shaft's skinning at
          // the same heights) — a foot-only ring is what detached in a stance.
          const skin = accents!.geometry.getAttribute("skinIndex");
          const weights = accents!.geometry.getAttribute("skinWeight");
          const position = accents!.geometry.getAttribute("position");
          const vertex = new THREE.Vector3();
          let mixed = 0;
          for (let i = 0; i < position.count; i++) {
            vertex.fromBufferAttribute(position, i);
            if (Math.abs(vertex.y - center.y) > 0.012) continue;
            const indices = [skin.getX(i), skin.getY(i)];
            const wShin = indices[0] === shinIndex ? weights.getX(i) : indices[1] === shinIndex ? weights.getY(i) : 0;
            const wFoot = indices[0] === footIndex ? weights.getX(i) : indices[1] === footIndex ? weights.getY(i) : 0;
            if (wShin > 0.5 && wFoot > 0.06) mixed++;
          }
          expect(mixed, "stitch rings must follow the hem's shin/foot blends").toBeGreaterThan(mobile ? 10 : 20);
        } finally {
          disposeFighterCostume(costume);
        }
      });
    }
  }

  it.each(roster)("%s cuff stitch tracks the hem centre when the ankle plantar-flexes", (archetype) => {
    const { rig, costume } = create(archetype);
    try {
      const { accents } = getFighterCostumeParts(costume);
      const footPos = boneWorld(costume, "foot_L");
      const shinIndex = costume.skeleton.bones.findIndex((b) => b.name === "shin_L");
      const footIndex = costume.skeleton.bones.findIndex((b) => b.name === "foot_L");
      const shaft = BOOT_SHAFT[archetype];
      const inWindow = (geometry: THREE.BufferGeometry, i: number) => {
        const p = geometry.getAttribute("position");
        const y = p.getY(i);
        const dx = p.getX(i) - footPos.x;
        const dz = p.getZ(i) - (footPos.z - 0.024);
        return Math.abs(y - (footPos.y + shaft)) < 0.035 && Math.hypot(dx, dz) < 0.1;
      };
      // Identify stitch vertices on the accent layer and hem vertices on the
      // costume (mixed shin/foot weights) in bind space.
      const stitchIndices: number[] = [];
      const accentPos = accents!.geometry.getAttribute("position");
      const accentSkin = accents!.geometry.getAttribute("skinIndex");
      const accentWeights = accents!.geometry.getAttribute("skinWeight");
      for (let i = 0; i < accentPos.count; i++) {
        if (!inWindow(accents!.geometry, i)) continue;
        const pair = [accentSkin.getX(i), accentSkin.getY(i)];
        const w = [accentWeights.getX(i), accentWeights.getY(i)];
        const shinW = pair[0] === shinIndex ? w[0] : pair[1] === shinIndex ? w[1] : 0;
        const footW = pair[0] === footIndex ? w[0] : pair[1] === footIndex ? w[1] : 0;
        if (shinW > 0.5 && footW > 0.08) stitchIndices.push(i);
      }
      const hemIndices: number[] = [];
      const pos = costume.geometry.getAttribute("position");
      const skin = costume.geometry.getAttribute("skinIndex");
      const weights = costume.geometry.getAttribute("skinWeight");
      for (let i = 0; i < pos.count; i++) {
        if (!inWindow(costume.geometry, i)) continue;
        // Trouser hem only. The boot shaft under it carries similar blends,
        // but its tube pair is [foot, shin] while the hem's is [shin, foot]
        // — channel order separates them regardless of build-scaled radii.
        if (skin.getX(i) !== shinIndex || skin.getY(i) !== footIndex) continue;
        const radial = Math.hypot(pos.getX(i) - footPos.x, pos.getZ(i) - (footPos.z - 0.024));
        if (radial < 0.058) continue;
        const pair = [skin.getX(i), skin.getY(i)];
        const w = [weights.getX(i), weights.getY(i)];
        const shinW = pair[0] === shinIndex ? w[0] : pair[1] === shinIndex ? w[1] : 0;
        const footW = pair[0] === footIndex ? w[0] : pair[1] === footIndex ? w[1] : 0;
        if (shinW > 0.5 && footW > 0.08) hemIndices.push(i);
      }
      expect(stitchIndices.length, "cuff stitch vertices").toBeGreaterThan(20);
      expect(hemIndices.length, "trouser hem vertices").toBeGreaterThan(20);

      const centreOf = (mesh: THREE.SkinnedMesh, indices: readonly number[]) => {
        const sum = new THREE.Vector3();
        const point = new THREE.Vector3();
        for (const i of indices) {
          mesh.getVertexPosition(i, point);
          sum.add(point);
        }
        return sum.multiplyScalar(1 / indices.length);
      };
      const hemBind = centreOf(costume, hemIndices);
      const stitchBind = centreOf(accents!, stitchIndices);
      // Ring-set centres differ by design: the stitch sits near the hem
      // band's top edge, ~15 mm above the band centre (plus a few mm of
      // seam-cord pull in the hem mean). They must still be neighbours.
      expect(stitchBind.distanceTo(hemBind)).toBeLessThan(0.02);

      // Plantar-flex the ankle (rear foot in a stance, toes down).
      const foot = rig.bones.get("foot_L");
      if (!foot) throw new Error("Missing left foot bone");
      foot.rotation.x = 0.55;
      const open = createInitialHandAnimationState(HandPoseType.OPEN);
      updateFighterCostume(costume, rig, open, open);
      costume.updateMatrixWorld(true);

      const hemPosed = centreOf(costume, hemIndices);
      const stitchPosed = centreOf(accents!, stitchIndices);
      // The pose really moved the hem (not a no-op), and the stitch followed
      // it instead of swinging away with the foot like the old ankle ring.
      expect(hemPosed.distanceTo(hemBind)).toBeGreaterThan(0.006);
      expect(stitchPosed.distanceTo(hemPosed)).toBeLessThan(0.02);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it.each(LIT_SOLES)("%s lit sole rim hugs the outsole ellipse instead of poking out as a slab", (archetype) => {
    const { costume } = create(archetype);
    try {
      const { accents } = getFighterCostumeParts(costume);
      const origin = boneWorld(costume, "foot_L");
      const soleY = origin.y - FIGHTER_FOOT_SOLE_OFFSET_Y;
      const build = getFighterCostumeBuild(archetype);
      const position = accents!.geometry.getAttribute("position");
      const vertex = new THREE.Vector3();
      // Outsole ellipse, padded by the largest acceptable rim offset.
      const rx = 0.052 * build + 0.008;
      const rz = 0.1355 + 0.008;
      let halfWidth = 0;
      let back = Infinity;
      let front = -Infinity;
      let maxEllipse = 0;
      let count = 0;
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i);
        if (Math.abs(vertex.y - (soleY + 0.0105)) > 0.008 || Math.abs(vertex.x - origin.x) > 0.12) continue;
        const dx = Math.abs(vertex.x - origin.x);
        const dz = vertex.z - (origin.z + SOLE_CENTER_Z);
        halfWidth = Math.max(halfWidth, dx);
        back = Math.min(back, vertex.z);
        front = Math.max(front, vertex.z);
        maxEllipse = Math.max(maxEllipse, (dx / rx) ** 2 + (dz / rz) ** 2);
        count++;
      }
      expect(count).toBeGreaterThan(20);
      // Rim stands just proud of the sole outline on every side...
      expect(halfWidth, "lit rim must stick out past the sole side").toBeGreaterThan(0.052 * build + 0.001);
      expect(halfWidth, "lit rim must not reach past the sole like a slab").toBeLessThan(0.052 * build + 0.008);
      expect(back).toBeLessThan(origin.z - 0.081);
      expect(front).toBeGreaterThan(origin.z + 0.186);
      // ...and no vertex escapes the sole ellipse diagonally. The old box
      // slab's corners sat at ~1.9× this normalized radius.
      expect(maxEllipse).toBeLessThan(1.15);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("keeps the glow rings round at the raised detail tiers", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const desktop = createFighterCostume(rig, PlayerArchetype.MUSA, false);
    const mobile = createFighterCostume(rig, PlayerArchetype.MUSA, true);
    try {
      const desktopAccents = getFighterCostumeParts(desktop).accents!;
      const mobileAccents = getFighterCostumeParts(mobile).accents!;
      // A 6/8-sided cuff would be a visible octagon on a 44/28-sided leg.
      expect(desktopAccents.geometry.getAttribute("position").count).toBeGreaterThan(350);
      expect(mobileAccents.geometry.getAttribute("position").count).toBeGreaterThan(200);
      expect(mobileAccents.geometry.getAttribute("position").count).toBeLessThan(
        desktopAccents.geometry.getAttribute("position").count,
      );
    } finally {
      disposeFighterCostume(desktop);
      disposeFighterCostume(mobile);
    }
  });
});
