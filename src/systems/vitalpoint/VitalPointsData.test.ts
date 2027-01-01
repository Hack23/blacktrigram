/**
 * Data-integrity tests for the 70-point vital point database.
 *
 * VITAL_POINTS_DATA is production data (VitalPointSystem, collision
 * detection, and the anatomy overlays all read it), but the module had
 * no direct tests. These tests pin the invariants the rest of the game
 * relies on: exactly 70 unique points, complete bilingual metadata,
 * sane numeric ranges, and the BodyRegion routing used by
 * getVitalPointsByRegion.
 */

import { describe, expect, it } from "vitest";
import { BodyRegion, TrigramStance } from "@/types";
import { VitalPointSeverity } from "@/types/common";
import { getVitalPointsByRegion, VITAL_POINTS_DATA } from "./VitalPointsData";

describe("VITAL_POINTS_DATA integrity", () => {
  it("contains exactly 70 points with unique IDs", () => {
    expect(VITAL_POINTS_DATA.length).toBe(70);
    const ids = VITAL_POINTS_DATA.map((point) => point.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every point complete bilingual names and descriptions", () => {
    for (const point of VITAL_POINTS_DATA) {
      expect(point.names.korean.trim(), point.id).not.toBe("");
      expect(point.names.english.trim(), point.id).not.toBe("");
      expect(point.names.romanized.trim(), point.id).not.toBe("");
      expect(point.description.korean.trim(), point.id).not.toBe("");
      expect(point.description.english.trim(), point.id).not.toBe("");
    }
  });

  it("keeps numeric fields inside gameplay bounds", () => {
    for (const point of VITAL_POINTS_DATA) {
      expect(Number.isFinite(point.position.x), point.id).toBe(true);
      expect(Number.isFinite(point.position.y), point.id).toBe(true);
      expect(point.baseDamage, point.id).toBeGreaterThan(0);
      expect(point.baseDamage, point.id).toBeLessThanOrEqual(100);
      expect(point.targetingDifficulty, point.id).toBeGreaterThan(0);
      expect(point.targetingDifficulty, point.id).toBeLessThanOrEqual(1);
      expect(point.effectiveStances.length, point.id).toBeGreaterThan(0);
      for (const stance of point.effectiveStances) {
        expect(Object.values(TrigramStance), point.id).toContain(stance);
      }
    }
  });

  it("gives every attached effect a positive duration", () => {
    let effectCount = 0;
    for (const point of VITAL_POINTS_DATA) {
      for (const effect of point.effects) {
        effectCount += 1;
        expect(effect.duration, `${point.id}/${effect.id}`).toBeGreaterThan(0);
        expect(effect.description.korean.trim()).not.toBe("");
        expect(effect.description.english.trim()).not.toBe("");
      }
    }
    // The database is not just inert points: severe points carry effects.
    expect(effectCount).toBeGreaterThan(0);
    const lethal = VITAL_POINTS_DATA.filter(
      (point) => point.severity === VitalPointSeverity.LETHAL,
    );
    expect(lethal.length).toBeGreaterThan(0);
    for (const point of lethal) {
      expect(point.effects.length, point.id).toBeGreaterThan(0);
    }
  });

  it("prefixes every ID with its anatomical region", () => {
    for (const point of VITAL_POINTS_DATA) {
      expect(point.id, point.id).toMatch(/^(head|torso|arm|leg)_/);
    }
  });
});

describe("getVitalPointsByRegion (BodyRegion routing)", () => {
  const expectedCounts: Array<[BodyRegion, number]> = [
    [BodyRegion.HEAD, 12],
    [BodyRegion.NECK, 2],
    [BodyRegion.TORSO, 24],
    [BodyRegion.LEFT_ARM, 8],
    [BodyRegion.RIGHT_ARM, 9],
    [BodyRegion.LEFT_LEG, 8],
    [BodyRegion.RIGHT_LEG, 9],
    [BodyRegion.CORE, 3],
  ];

  it.each(expectedCounts)(
    "returns %i points for region %s",
    (region, count) => {
      const points = getVitalPointsByRegion(region);
      expect(points.length).toBe(count);
      for (const point of points) {
        expect(VITAL_POINTS_DATA).toContain(point);
      }
    },
  );

  it("routes the neck points separately from the rest of the head", () => {
    const neckIds = getVitalPointsByRegion(BodyRegion.NECK).map((p) => p.id);
    expect(neckIds).toEqual(
      expect.arrayContaining(["head_side_neck", "head_throat"]),
    );

    const headIds = getVitalPointsByRegion(BodyRegion.HEAD).map((p) => p.id);
    expect(headIds).toContain("head_temple");
    // HEAD is prefix-based ("head_"), so it includes the neck subset.
    expect(headIds).toEqual(expect.arrayContaining(neckIds));
  });

  it("CORE is the solar-plexus/diaphragm/abs subset of TORSO", () => {
    const coreIds = getVitalPointsByRegion(BodyRegion.CORE).map((p) => p.id);
    expect(coreIds.sort()).toEqual([
      "torso_abs_center",
      "torso_diaphragm",
      "torso_solar_plexus",
    ]);
    const torsoIds = getVitalPointsByRegion(BodyRegion.TORSO).map((p) => p.id);
    for (const id of coreIds) {
      expect(torsoIds).toContain(id);
    }
  });

  it("partitions the database by side for arms and legs", () => {
    const leftArm = getVitalPointsByRegion(BodyRegion.LEFT_ARM);
    const rightArm = getVitalPointsByRegion(BodyRegion.RIGHT_ARM);
    expect(leftArm.every((p) => p.id.startsWith("arm_left_"))).toBe(true);
    expect(rightArm.every((p) => p.id.startsWith("arm_right_"))).toBe(true);

    const leftLeg = getVitalPointsByRegion(BodyRegion.LEFT_LEG);
    const rightLeg = getVitalPointsByRegion(BodyRegion.RIGHT_LEG);
    expect(leftLeg.every((p) => p.id.startsWith("leg_left_"))).toBe(true);
    expect(rightLeg.every((p) => p.id.startsWith("leg_right_"))).toBe(true);
  });
});
