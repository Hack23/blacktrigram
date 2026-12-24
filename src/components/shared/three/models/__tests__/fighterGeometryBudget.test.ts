/**
 * Geometry budget tests
 *
 * Every costume part is built from shared primitives, so detail added to
 * hands and footwear shows up directly in the vertex count. These caps
 * pin the per-fighter budget: the desktop meshes must stay under the
 * 8000-vertex ceiling the mobile LOD halves, and the skeleton keeps its
 * two-jointed finger bones.
 *
 * @module components/shared/three/models/fighterGeometryBudget.test
 * @korean 전사지오메트리예산테스트
 */

import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { PlayerArchetype } from "../../../../../types/common";
import { createFighterCostume, disposeFighterCostume } from "../fighterCostume";

/** Shared-primitive budget for one fighter (desktop LOD). */
const VERTEX_BUDGET = 8000;

/** Root, limbs, head and the two-jointed fingers per hand. */
const EXPECTED_BONES = 48;

describe("fighter geometry budget", () => {
  for (const archetype of Object.values(PlayerArchetype)) {
    for (const mobile of [false, true]) {
      it(`${archetype} (mobile=${mobile}) stays within the vertex budget`, () => {
        const rig = createScaledHumanoidRig(
          getArchetypePhysicalAttributes(archetype),
        );
        const mesh = createFighterCostume(rig, archetype, mobile);
        try {
          const vertices = mesh.geometry.getAttribute("position").count;
          expect(vertices).toBeLessThan(VERTEX_BUDGET);
          expect(mesh.skeleton.bones.length).toBe(EXPECTED_BONES);
        } finally {
          disposeFighterCostume(mesh);
        }
      });
    }
  }
});
