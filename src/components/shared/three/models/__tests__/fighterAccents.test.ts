/**
 * Emissive accent layer tests
 *
 * The accent mesh is the part of the fighter that reads as light. These tests
 * pin its identity (colour, skeleton, material), its integration with the
 * costume lifecycle (x-ray fade, disposal) and its cost, so the glow cannot
 * silently drift into a second hand-tuned palette or a per-fighter triangle
 * regression.
 *
 * @module components/shared/three/models/fighterAccents.test
 * @korean 전사발광장식테스트
 */

import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { createInitialHandAnimationState } from "../../../../../systems/animation/builders/HandPoses";
import { ARCHETYPE_CLOTHING } from "../../../../../data/archetypeClothing";
import { BodyRegion, PlayerArchetype } from "../../../../../types/common";
import { HandPoseType } from "../../../../../types/hand-animation";
import { InjuryType } from "../../../../../types/injury";
import {
  ACCENT_EMISSIVE_INTENSITY,
  ARCHETYPE_ACCENT_COLORS,
  getAccentEnergy,
  getFighterAccents,
} from "../fighterAccents";
import {
  applyFighterCostumeXray,
  createFighterCostume,
  disposeFighterCostume,
  getFighterCostumeParts,
  updateFighterCostume,
} from "../fighterCostume";
import { getFighterGeometryTier } from "../fighterMeshGeometry";
import { paintFighterInjuries } from "../fighterInjuries";

const roster = Object.values(PlayerArchetype);

const create = (archetype: PlayerArchetype, mobile = false) => {
  const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
  return { rig, mesh: createFighterCostume(rig, archetype, mobile) };
};

const colorsOf = (mesh: { geometry: { getAttribute(name: string): { array: ArrayLike<number> } } }) =>
  Array.from(mesh.geometry.getAttribute("color").array);

describe("fighter accents", () => {
  it.each(roster)("%s carries a glowing accent layer bound to the costume skeleton", (archetype) => {
    const { mesh } = create(archetype);
    try {
      const accents = getFighterAccents(mesh);
      expect(accents, "accent layer must exist").toBeDefined();
      expect(accents!.parent).toBe(mesh);
      expect(accents!.skeleton).toBe(mesh.skeleton);
      const material = accents!.material;
      expect(material.emissive.getHex()).toBe(ARCHETYPE_ACCENT_COLORS[archetype]);
      expect(material.emissiveIntensity).toBe(ACCENT_EMISSIVE_INTENSITY);
      expect(material.vertexColors).toBe(true);
      expect(material.side).toBe(THREE.DoubleSide);
      // The layer must actually carry geometry and follow the pose.
      expect(accents!.geometry.getAttribute("position").count).toBeGreaterThan(0);
      expect(accents!.geometry.getAttribute("skinWeight").count).toBe(
        accents!.geometry.getAttribute("position").count,
      );
    } finally {
      disposeFighterCostume(mesh);
    }
  });

  it("sources each glow colour from the archetype's clothing theme", () => {
    for (const archetype of roster) {
      expect(ARCHETYPE_ACCENT_COLORS[archetype]).toBe(
        ARCHETYPE_CLOTHING[archetype].themeColors.secondary,
      );
    }
    // Every archetype keeps its own identity instead of sharing one glow.
    expect(new Set(roster.map((archetype) => ARCHETYPE_ACCENT_COLORS[archetype])).size).toBe(
      roster.length,
    );
  });

  it.each([false, true])("keeps the accent layer inside the per-fighter budget (mobile: %s)", (mobile) => {
    const tier = getFighterGeometryTier(mobile);
    for (const archetype of roster) {
      const { mesh } = create(archetype, mobile);
      try {
        const { head, accents } = getFighterCostumeParts(mesh);
        const vertices =
          mesh.geometry.getAttribute("position").count +
          (head?.geometry.getAttribute("position").count ?? 0) +
          (accents?.geometry.getAttribute("position").count ?? 0);
        expect(vertices).toBeLessThan(tier.vertexBudget);
        expect(accents!.geometry.getAttribute("position").count).toBeGreaterThan(0);
      } finally {
        disposeFighterCostume(mesh);
      }
    }
  });

  it("builds a cheaper accent layer on mobile than on desktop", () => {
    const desktop = create(PlayerArchetype.AMSALJA, false);
    const mobile = create(PlayerArchetype.AMSALJA, true);
    try {
      expect(getFighterAccents(mobile.mesh)!.geometry.getAttribute("position").count).toBeLessThan(
        getFighterAccents(desktop.mesh)!.geometry.getAttribute("position").count,
      );
    } finally {
      disposeFighterCostume(desktop.mesh);
      disposeFighterCostume(mobile.mesh);
    }
  });

  it("deforms with the shared skeleton so trim follows the pose", () => {
    // Hacker carries the foot-bound lit sole rim; Musa's old foot-bound
    // ankle ring is gone (it detached from the shin in a stance), so the
    // foot-weight probe needs an archetype whose trim rides the foot bone.
    const { rig, mesh } = create(PlayerArchetype.HACKER);
    try {
      const accents = getFighterAccents(mesh)!;
      const skinIndex = accents.geometry.getAttribute("skinIndex");
      const skinWeight = accents.geometry.getAttribute("skinWeight");
      const footIndex = accents.skeleton.bones.findIndex((bone) => bone.name === "foot_L");
      expect(footIndex).toBeGreaterThanOrEqual(0);
      let vertex = -1;
      for (let i = 0; i < skinIndex.count && vertex < 0; i++) {
        for (let channel = 0; channel < 4; channel++) {
          if (skinIndex.getComponent(i, channel) === footIndex && skinWeight.getComponent(i, channel) > 0.9) {
            vertex = i;
            break;
          }
        }
      }
      expect(vertex).toBeGreaterThanOrEqual(0);
      const point = new THREE.Vector3();
      const before = accents.getVertexPosition(vertex, new THREE.Vector3()).clone();
      const thigh = rig.bones.get("thigh_L");
      if (!thigh) throw new Error("Missing left thigh bone");
      // Rotation propagates through the hierarchy; the costume keeps bone
      // positions at their rest length, so this is what actually moves a boot.
      thigh.rotation.x = -1;
      const open = createInitialHandAnimationState(HandPoseType.OPEN);
      updateFighterCostume(mesh, rig, open, open);
      mesh.updateMatrixWorld(true);
      accents.getVertexPosition(vertex, point);
      expect(point.distanceTo(before)).toBeGreaterThan(0.1);
    } finally {
      disposeFighterCostume(mesh);
    }
  });

  it("leaves the glow untouched by injury painting", () => {
    const { mesh } = create(PlayerArchetype.JOJIK_POKRYEOKBAE);
    try {
      const accents = getFighterAccents(mesh)!;
      const before = colorsOf(accents);
      paintFighterInjuries(
        mesh,
        [{
          id: "cut",
          region: BodyRegion.HEAD,
          type: InjuryType.CUT,
          position: [0, 1.6, 0.1],
          severity: 1,
          hitCount: 3,
          timestamp: 0,
        }],
        false,
      );
      expect(colorsOf(accents)).toEqual(before);
    } finally {
      disposeFighterCostume(mesh);
    }
  });

  it("fades the accents with the costume in x-ray mode and restores them", () => {
    const { mesh } = create(PlayerArchetype.HACKER);
    try {
      const accents = getFighterAccents(mesh)!;
      const restore = applyFighterCostumeXray(mesh, 0.2);
      expect(accents.material.transparent).toBe(true);
      expect(accents.material.opacity).toBe(0.2);
      restore();
      expect(accents.material.transparent).toBe(false);
      expect(accents.material.opacity).toBe(1);
    } finally {
      disposeFighterCostume(mesh);
    }
  });

  describe("accent energy", () => {
    const base = ACCENT_EMISSIVE_INTENSITY;

    it("burns brighter with Ki charge and dims when wounded", () => {
      const idle = getAccentEnergy({ ki: 0, isStunned: false, health: 100, maxHealth: 100 });
      const charged = getAccentEnergy({ ki: 100, isStunned: false, health: 100, maxHealth: 100 });
      const wounded = getAccentEnergy({ ki: 100, isStunned: false, health: 20, maxHealth: 100 });
      expect(idle).toBeCloseTo(base * 0.8);
      expect(charged).toBeCloseTo(base * 1.3);
      expect(wounded).toBeLessThan(charged);
    });

    it("drops to an ember when stunned, whatever the Ki reserve", () => {
      const stunned = getAccentEnergy({ ki: 100, isStunned: true, health: 100, maxHealth: 100 });
      expect(stunned).toBeCloseTo(base * 0.35);
    });

    it("clamps out-of-range vitals instead of flaring or dividing by zero", () => {
      const over = getAccentEnergy({ ki: 500, isStunned: false, health: 100, maxHealth: 100 });
      const under = getAccentEnergy({ ki: -50, isStunned: false, health: -10, maxHealth: 100 });
      const noMax = getAccentEnergy({ ki: 50, isStunned: false, health: 50, maxHealth: 0 });
      expect(over).toBeCloseTo(base * 1.3);
      expect(under).toBeGreaterThan(0);
      expect(noMax).toBeGreaterThan(0);
    });
  });
});
