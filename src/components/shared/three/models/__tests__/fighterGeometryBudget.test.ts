/**
 * Geometry budget tests
 *
 * Every costume part is built from shared primitives, so detail added to
 * hands and footwear shows up directly in the vertex count. These caps
 * pin the per-fighter budget **including the sculpted head mesh** (the
 * previous version counted only the body and silently hid the whole head
 * mesh; it is now 7,209 verts on desktop and 3,819 on mobile). Budgets
 * come from the tier constants in
 * `fighterMeshGeometry` — the single source of truth — so raising a
 * tier's resolution without revisiting its budget fails here.
 *
 * @module components/shared/three/models/fighterGeometryBudget.test
 * @korean 전사지오메트리예산테스트
 */

import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { PlayerArchetype } from "../../../../../types/common";
import { createFighterCostume, disposeFighterCostume, getFighterCostumeParts } from "../fighterCostume";
import { getFighterGeometryTier } from "../fighterMeshGeometry";

/** Root, limbs, head and the two-jointed fingers per hand. */
const EXPECTED_BONES = 48;

function triangleCount(geometry: {
  getIndex(): { count: number } | null;
  getAttribute(name: string): { count: number };
}): number {
  const index = geometry.getIndex();
  if (index) return index.count / 3;
  return geometry.getAttribute("position").count / 3;
}

describe("fighter geometry budget", () => {
  for (const archetype of Object.values(PlayerArchetype)) {
    for (const mobile of [false, true]) {
      it(`${archetype} (mobile=${mobile}) stays within its tier budget, head included`, () => {
        const tier = getFighterGeometryTier(mobile);
        const rig = createScaledHumanoidRig(
          getArchetypePhysicalAttributes(archetype),
        );
        const mesh = createFighterCostume(rig, archetype, mobile);
        try {
          const { head, accents } = getFighterCostumeParts(mesh);
          expect(head, "costume must carry its sculpted head mesh").toBeDefined();
          expect(accents, "costume must carry its emissive accent layer").toBeDefined();
          const parts = [mesh, head, accents] as const;
          const vertices = parts.reduce(
            (total, part) => total + (part?.geometry.getAttribute("position").count ?? 0),
            0,
          );
          const triangles = parts.reduce(
            (total, part) => total + (part ? triangleCount(part.geometry) : 0),
            0,
          );
          expect(vertices).toBeLessThan(tier.vertexBudget);
          expect(triangles).toBeLessThan(tier.triangleBudget);
          expect(mesh.skeleton.bones.length).toBe(EXPECTED_BONES);
        } finally {
          disposeFighterCostume(mesh);
        }
      });
    }
  }

  it("keeps the raised detail floor that the realistic roster needs", () => {
    const desktop = getFighterGeometryTier(false);
    const mobile = getFighterGeometryTier(true);
    // Faceting at these limits is invisible at training-camera distance;
    // lowering any of them reintroduces the polygonal limbs and faces.
    expect(desktop.tubeSides).toBeGreaterThanOrEqual(44);
    expect(desktop.headColumns).toBeGreaterThanOrEqual(81);
    expect(desktop.headRowSteps).toBeGreaterThanOrEqual(3);
    expect(desktop.tubeRingSpacing).toBeLessThanOrEqual(0.016);
    expect(desktop.tubeRingBlendStep).toBeLessThanOrEqual(0.06);
    expect(desktop.detailSphere[0]).toBeGreaterThanOrEqual(32);
    expect(mobile.tubeSides).toBeGreaterThanOrEqual(28);
    expect(mobile.headColumns).toBeGreaterThanOrEqual(57);
    expect(mobile.tubeRingSpacing).toBeLessThanOrEqual(0.026);
  });

  it("keeps the mobile tier meaningfully cheaper than desktop", () => {
    const desktop = getFighterGeometryTier(false);
    const mobile = getFighterGeometryTier(true);
    expect(mobile.vertexBudget).toBeLessThan(desktop.vertexBudget);
    expect(mobile.tubeSides).toBeLessThan(desktop.tubeSides);
    expect(mobile.headColumns).toBeLessThan(desktop.headColumns);
  });
});
