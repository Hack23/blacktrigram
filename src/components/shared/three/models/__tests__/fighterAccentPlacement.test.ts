/**
 * Accent placement tests.
 *
 * Emissive trim has to sit *outside* the garment it rims. Rings sized from
 * the boot collar were narrower than the pant cuff, so their front halves
 * were hidden behind the leg and only the far side glowed (the "floating
 * half-ring above the foot" bug). These tests compare the accent layer's
 * radial extent against the costume's own leg/boot surface at the ring's
 * height, for every archetype and both detail tiers.
 *
 * @module components/shared/three/models/fighterAccentPlacement.test
 */

import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes, getFighterCostumeBuild } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { PlayerArchetype } from "../../../../../types/common";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "../../../../../utils/characterScaling";
import { createFighterCostume, disposeFighterCostume, getFighterCostumeParts } from "../fighterCostume";

const roster = Object.values(PlayerArchetype);
/** Boot shaft height per archetype, mirroring `fighterCostume` / `fighterAccents`. */
const BOOT_SHAFT: Readonly<Record<PlayerArchetype, number>> = {
  [PlayerArchetype.MUSA]: 0.185,
  [PlayerArchetype.AMSALJA]: 0.14,
  [PlayerArchetype.HACKER]: 0.17,
  [PlayerArchetype.JEONGBO_YOWON]: 0.14,
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: 0.17,
};
/** Ankle ring lift above the boot shaft (`ANKLE_RING_LIFT` in fighterAccents). */
const LIFT = 0.006;
/** Sole glow is only built for the archetypes with lit outsoles. */
const LIT_SOLES = [PlayerArchetype.AMSALJA, PlayerArchetype.HACKER] as const;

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
    if (joints && !joints.includes(skin.getX(i))) continue;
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

describe("fighter accent placement", () => {
  for (const archetype of roster) {
    for (const mobile of [false, true]) {
      it(`${archetype} (mobile=${mobile}) keeps the ankle glow in front of the leg`, () => {
        const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
        const costume = createFighterCostume(rig, archetype, mobile);
        try {
          const { accents } = getFighterCostumeParts(costume);
          expect(accents).toBeDefined();
          const foot = costume.skeleton.getBoneByName("foot_L");
          const shin = costume.skeleton.getBoneByName("shin_L");
          if (!foot || !shin) throw new Error("Missing leg bones");
          const center = new THREE.Vector3().setFromMatrixPosition(foot.matrixWorld)
            .add(new THREE.Vector3(0, BOOT_SHAFT[archetype] + LIFT, -0.025));
          const legJoints = [costume.skeleton.bones.indexOf(foot), costume.skeleton.bones.indexOf(shin)];
          // Only the leg/boot surface belongs in this comparison: a knee
          // plate hanging nearby is a separate garment, not the cuff.
          const leg = extent(costume.geometry, center, 0.012, 0.12, legJoints);
          const glow = extent(accents!.geometry, center, 0.012, 0.12);
          expect(leg.count).toBeGreaterThan(20);
          expect(glow.count).toBeGreaterThan(12);
          expect(glow.x, "ring must clear the leg sideways").toBeGreaterThan(leg.x + 0.004);
          expect(glow.z, "ring must clear the leg front-to-back").toBeGreaterThan(leg.z + 0.004);
        } finally {
          disposeFighterCostume(costume);
        }
      });
    }
  }

  it.each(LIT_SOLES)("%s glows around the outsole edge instead of inside the rubber", (archetype) => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
    const costume = createFighterCostume(rig, archetype, false);
    try {
      const { accents } = getFighterCostumeParts(costume);
      const foot = costume.skeleton.getBoneByName("foot_L");
      if (!foot) throw new Error("Missing foot bone");
      const origin = new THREE.Vector3().setFromMatrixPosition(foot.matrixWorld);
      const soleY = origin.y - FIGHTER_FOOT_SOLE_OFFSET_Y;
      const build = getFighterCostumeBuild(archetype);
      const position = accents!.geometry.getAttribute("position");
      const vertex = new THREE.Vector3();
      let halfWidth = 0;
      let back = Infinity;
      let front = -Infinity;
      let count = 0;
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i);
        if (Math.abs(vertex.y - soleY) > 0.008 || Math.abs(vertex.x - origin.x) > 0.12) continue;
        halfWidth = Math.max(halfWidth, Math.abs(vertex.x - origin.x));
        back = Math.min(back, vertex.z);
        front = Math.max(front, vertex.z);
        count++;
      }
      expect(count).toBeGreaterThan(0);
      // Outsole: x half-width 0.05*build, z from -0.08 to 0.185 (SOLE_CENTER).
      expect(halfWidth, "lit rim must stick out past the sole side").toBeGreaterThan(0.05 * build + 0.004);
      expect(back).toBeLessThan(origin.z - 0.084);
      expect(front).toBeGreaterThan(origin.z + 0.185);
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
