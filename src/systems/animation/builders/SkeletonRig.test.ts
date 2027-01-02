/**
 * Unit tests for SkeletonRig
 *
 * Tests bone creation, humanoid rig structure, joint constraints,
 * and bone transformation calculations.
 */

import { BoneName } from "@/types/skeletal";
import { describe, expect, it } from "vitest";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  JEONGBO_PHYSICAL,
  JOJIK_PHYSICAL,
  MUSA_PHYSICAL,
} from "../../../data/archetypePhysicalAttributes";
import {
  canonicalPoseToKeyframe,
  createHumanoidRig,
  createScaledHumanoidRig,
  DEFAULT_LEG_GEOMETRY,
  getLegGeometryForAttributes,
} from "./SkeletonRig";

describe("SkeletonRig", () => {

  describe("createHumanoidRig", () => {
    it("should create rig with 28 bones", () => {
      const rig = createHumanoidRig();

      expect(rig.boneCount).toBe(28);
      expect(rig.bones.size).toBe(28);
    });

    it("should have root bone at pelvis", () => {
      const rig = createHumanoidRig();

      expect(rig.root.name).toBe(BoneName.PELVIS);
      expect(rig.root.parent).toBeNull();
    });

    it("should have complete spine chain", () => {
      const rig = createHumanoidRig();

      const pelvis = rig.bones.get(BoneName.PELVIS);
      const spineLower = rig.bones.get(BoneName.SPINE_LOWER);
      const spineMiddle = rig.bones.get(BoneName.SPINE_MIDDLE);
      const spineUpper = rig.bones.get(BoneName.SPINE_UPPER);

      expect(spineLower?.parent).toBe(pelvis);
      expect(spineMiddle?.parent).toBe(spineLower);
      expect(spineUpper?.parent).toBe(spineMiddle);
    });

    it("should have complete left arm chain", () => {
      const rig = createHumanoidRig();

      const shoulder = rig.bones.get(BoneName.SHOULDER_L);
      const upperArm = rig.bones.get(BoneName.UPPER_ARM_L);
      const elbow = rig.bones.get(BoneName.ELBOW_L);
      const forearm = rig.bones.get(BoneName.FOREARM_L);
      const wrist = rig.bones.get(BoneName.WRIST_L);
      const hand = rig.bones.get(BoneName.HAND_L);

      expect(upperArm?.parent).toBe(shoulder);
      expect(elbow?.parent).toBe(upperArm);
      expect(forearm?.parent).toBe(elbow);
      expect(wrist?.parent).toBe(forearm);
      expect(hand?.parent).toBe(wrist);
    });

    it("should have complete right arm chain", () => {
      const rig = createHumanoidRig();

      const shoulder = rig.bones.get(BoneName.SHOULDER_R);
      const upperArm = rig.bones.get(BoneName.UPPER_ARM_R);
      const elbow = rig.bones.get(BoneName.ELBOW_R);
      const forearm = rig.bones.get(BoneName.FOREARM_R);
      const wrist = rig.bones.get(BoneName.WRIST_R);
      const hand = rig.bones.get(BoneName.HAND_R);

      expect(upperArm?.parent).toBe(shoulder);
      expect(elbow?.parent).toBe(upperArm);
      expect(forearm?.parent).toBe(elbow);
      expect(wrist?.parent).toBe(forearm);
      expect(hand?.parent).toBe(wrist);
    });

    it("should have complete left leg chain", () => {
      const rig = createHumanoidRig();

      const hip = rig.bones.get(BoneName.HIP_L);
      const thigh = rig.bones.get(BoneName.THIGH_L);
      const knee = rig.bones.get(BoneName.KNEE_L);
      const shin = rig.bones.get(BoneName.SHIN_L);
      const foot = rig.bones.get(BoneName.FOOT_L);

      expect(thigh?.parent).toBe(hip);
      expect(knee?.parent).toBe(thigh);
      expect(shin?.parent).toBe(knee);
      expect(foot?.parent).toBe(shin);
    });

    it("should have complete right leg chain", () => {
      const rig = createHumanoidRig();

      const hip = rig.bones.get(BoneName.HIP_R);
      const thigh = rig.bones.get(BoneName.THIGH_R);
      const knee = rig.bones.get(BoneName.KNEE_R);
      const shin = rig.bones.get(BoneName.SHIN_R);
      const foot = rig.bones.get(BoneName.FOOT_R);

      expect(thigh?.parent).toBe(hip);
      expect(knee?.parent).toBe(thigh);
      expect(shin?.parent).toBe(knee);
      expect(foot?.parent).toBe(shin);
    });

    it("should have head and neck", () => {
      const rig = createHumanoidRig();

      const neck = rig.bones.get(BoneName.NECK);
      const head = rig.bones.get(BoneName.HEAD);
      const spineUpper = rig.bones.get(BoneName.SPINE_UPPER);

      expect(neck?.parent).toBe(spineUpper);
      expect(head?.parent).toBe(neck);
    });

    it("should be under 30 bone limit for performance", () => {
      const rig = createHumanoidRig();

      expect(rig.boneCount).toBeLessThanOrEqual(30);
    });
  });

  describe("createScaledHumanoidRig", () => {
    it("should create scaled rig with 28 bones", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);

      expect(rig.boneCount).toBe(28);
      expect(rig.bones.size).toBe(28);
    });

    it("should scale bones based on physical attributes", () => {
      const amsaljaRig = createScaledHumanoidRig(AMSALJA_PHYSICAL);
      const jojikRig = createScaledHumanoidRig(JOJIK_PHYSICAL);

      // Amsalja has longer legs
      const amsaljaThigh = amsaljaRig.bones.get(BoneName.THIGH_L);
      const jojikThigh = jojikRig.bones.get(BoneName.THIGH_L);

      expect(amsaljaThigh?.length).toBeGreaterThan(jojikThigh?.length ?? 0);
    });

    it("should apply wider shoulders for wider archetype", () => {
      const amsaljaRig = createScaledHumanoidRig(AMSALJA_PHYSICAL);
      const jojikRig = createScaledHumanoidRig(JOJIK_PHYSICAL);

      // Check shoulder positions (Jojik has wider shoulders)
      const amsaljaShoulder = amsaljaRig.bones.get(BoneName.SHOULDER_L);
      const jojikShoulder = jojikRig.bones.get(BoneName.SHOULDER_L);

      // Jojik's shoulder should be further from center
      expect(Math.abs(jojikShoulder?.position.x ?? 0)).toBeGreaterThan(
        Math.abs(amsaljaShoulder?.position.x ?? 0)
      );
    });

    it("should scale head size appropriately", () => {
      const amsaljaRig = createScaledHumanoidRig(AMSALJA_PHYSICAL);
      const jojikRig = createScaledHumanoidRig(JOJIK_PHYSICAL);

      // Jojik has larger head
      const amsaljaHead = amsaljaRig.bones.get(BoneName.HEAD);
      const jojikHead = jojikRig.bones.get(BoneName.HEAD);

      expect(jojikHead?.length).toBeGreaterThan(amsaljaHead?.length ?? 0);
    });

    it("should scale neck length appropriately", () => {
      const amsaljaRig = createScaledHumanoidRig(AMSALJA_PHYSICAL);
      const jojikRig = createScaledHumanoidRig(JOJIK_PHYSICAL);

      // Amsalja and Jojik both have 11cm necks (same length)
      const amsaljaNeck = amsaljaRig.bones.get(BoneName.NECK);
      const jojikNeck = jojikRig.bones.get(BoneName.NECK);

      // Both should have similar neck lengths since attributes are equal (11cm)
      expect(amsaljaNeck?.length).toBeCloseTo(jojikNeck?.length ?? 0, 1);
    });

    it("should maintain bone hierarchy with scaling", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);

      // Check spine hierarchy
      const pelvis = rig.bones.get(BoneName.PELVIS);
      const spineLower = rig.bones.get(BoneName.SPINE_LOWER);
      const spineUpper = rig.bones.get(BoneName.SPINE_UPPER);
      const neck = rig.bones.get(BoneName.NECK);
      const head = rig.bones.get(BoneName.HEAD);

      expect(spineLower?.parent).toBe(pelvis);
      expect(neck?.parent).toBe(spineUpper);
      expect(head?.parent).toBe(neck);
    });

    it("should scale all archetypes without errors", () => {
      const profiles = [
        MUSA_PHYSICAL,
        AMSALJA_PHYSICAL,
        HACKER_PHYSICAL,
        JEONGBO_PHYSICAL,
        JOJIK_PHYSICAL,
      ];

      profiles.forEach((profile) => {
        const rig = createScaledHumanoidRig(profile);
        expect(rig.boneCount).toBe(28);
        expect(rig.bones.size).toBe(28);
        expect(rig.root.name).toBe(BoneName.PELVIS);
      });
    });
  });

  describe("getLegGeometryForAttributes", () => {
    it("reproduces the default (Musa) geometry for Musa attributes", () => {
      const geo = getLegGeometryForAttributes(MUSA_PHYSICAL);
      expect(geo.pelvisRestY).toBeCloseTo(DEFAULT_LEG_GEOMETRY.pelvisRestY);
      expect(geo.hipHalfWidth).toBeCloseTo(DEFAULT_LEG_GEOMETRY.hipHalfWidth);
      expect(geo.hipDrop).toBeCloseTo(DEFAULT_LEG_GEOMETRY.hipDrop);
      expect(geo.l1).toBeCloseTo(DEFAULT_LEG_GEOMETRY.l1);
      expect(geo.l2Vec[0]).toBeCloseTo(0);
      expect(geo.l2Vec[1]).toBeCloseTo(DEFAULT_LEG_GEOMETRY.l2Vec[1]);
      expect(geo.l2Vec[2]).toBeCloseTo(DEFAULT_LEG_GEOMETRY.l2Vec[2]);
    });

    it("scales segments with the archetype body", () => {
      const musa = getLegGeometryForAttributes(MUSA_PHYSICAL);
      const amsalja = getLegGeometryForAttributes(AMSALJA_PHYSICAL);
      const jojik = getLegGeometryForAttributes(JOJIK_PHYSICAL);
      // Taller assassin: longer legs, higher pelvis rest.
      expect(amsalja.l1).toBeGreaterThan(musa.l1);
      expect(amsalja.pelvisRestY).toBeGreaterThan(musa.pelvisRestY);
      // Heavy brawler: widest hips (shoulder width driven).
      expect(jojik.hipHalfWidth).toBeGreaterThan(musa.hipHalfWidth);
      expect(jojik.id).not.toBe(musa.id);
    });
  });
});

describe("SkeletonRig canonicalPoseToKeyframe edge cases", () => {
  const basePose = {
    leftHand: [-0.5, 1.2, 0.3] as const,
    rightHand: [0.5, 1.2, 0.3] as const,
    leftFoot: [-0.22, 0.046, 0.15] as const,
    rightFoot: [0.23, 0.046, -0.15] as const,
  };

  it("applies explicit bone overrides after IK", () => {
    const keyframe = canonicalPoseToKeyframe(0.25, {
      ...basePose,
      overrides: [[BoneName.HEAD, [0.3, 0.4, 0.5]]],
    });
    expect(keyframe.time).toBe(0.25);
    const head = keyframe.boneRotations.get(BoneName.HEAD);
    expect(head?.x).toBeCloseTo(0.3, 10);
    expect(head?.y).toBeCloseTo(0.4, 10);
    expect(head?.z).toBeCloseTo(0.5, 10);
  });

  it("keeps every rotation finite for a leg raised fully overhead (opposite hip direction)", () => {
    // Foot target directly above the hip makes the thigh direction the
    // exact opposite of its bind direction — the antiparallel quaternion
    // path in the solver.
    const keyframe = canonicalPoseToKeyframe(0, {
      ...basePose,
      leftFoot: [-0.22, 1.7, 0.05],
    });
    for (const rot of keyframe.boneRotations.values()) {
      expect(Number.isFinite(rot.x)).toBe(true);
      expect(Number.isFinite(rot.y)).toBe(true);
      expect(Number.isFinite(rot.z)).toBe(true);
    }
  });

  it("keeps every rotation finite for a hand raised fully overhead (opposite arm direction)", () => {
    const keyframe = canonicalPoseToKeyframe(0, {
      ...basePose,
      rightHand: [0.45, 2.1, 0.05],
    });
    for (const rot of keyframe.boneRotations.values()) {
      expect(Number.isFinite(rot.x)).toBe(true);
      expect(Number.isFinite(rot.y)).toBe(true);
      expect(Number.isFinite(rot.z)).toBe(true);
    }
  });
});
