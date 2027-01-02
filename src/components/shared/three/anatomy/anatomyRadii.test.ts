/**
 * Unit tests for the shared anatomical radii tables.
 *
 * @module components/shared/three/anatomy/anatomyRadii.test
 * @korean 해부학뼈반경테스트
 */

import { describe, expect, it } from "vitest";
import {
  getAnatomyJointRadius,
  getBoneSegmentRadii,
  getLimbSurfaceRadius,
} from "./anatomyRadii";

describe("anatomy radii", () => {
  it("tapers every authored segment from parent end to child end", () => {
    for (const child of ["thigh_L", "shin_R", "elbow_L", "spine_middle"]) {
      const { start, end } = getBoneSegmentRadii(child);
      expect(end, child).toBeLessThan(start);
      expect(start, child).toBeGreaterThan(0);
    }
  });

  it("keeps the femur the sturdiest limb bone and the clavicle thin", () => {
    expect(getBoneSegmentRadii("thigh_L").start).toBeGreaterThan(
      getBoneSegmentRadii("shin_L").start,
    );
    expect(getBoneSegmentRadii("shoulder_L").start).toBeLessThan(
      getBoneSegmentRadii("elbow_L").start,
    );
  });

  it("scales joint spheres with the joint instead of one size for all", () => {
    expect(getAnatomyJointRadius("hip_L")).toBeGreaterThan(
      getAnatomyJointRadius("wrist_L"),
    );
    expect(getAnatomyJointRadius("knee_R")).toBeGreaterThan(
      getAnatomyJointRadius("foot_R"),
    );
  });

  it("falls back sensibly for the root and unknown bones", () => {
    expect(getBoneSegmentRadii("pelvis").start).toBeGreaterThan(0);
    expect(getAnatomyJointRadius("mystery_bone")).toBeGreaterThan(0);
  });

  it("gives thighs a larger surface volume than shins", () => {
    expect(getLimbSurfaceRadius("thigh_R")).toBeGreaterThan(
      getLimbSurfaceRadius("shin_R"),
    );
    expect(getLimbSurfaceRadius("forearm_L")).toBeLessThan(
      getLimbSurfaceRadius("upper_arm_L"),
    );
  });
});

describe("anatomy radii fallbacks", () => {
  it("returns the default surface radius for non-limb bones", () => {
    expect(getLimbSurfaceRadius("pelvis")).toBe(0.05);
    expect(getLimbSurfaceRadius("spine_middle")).toBe(0.05);
    expect(getLimbSurfaceRadius("")).toBe(0.05);
  });
});
