/**
 * Rig-driven vital-point mapping tests.
 *
 * The sprite chart remains search/combat data; these tests verify the canonical
 * anatomy definitions, the two explicit coordinate spaces, and live bone
 * attachment behavior.
 */

import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  JOJIK_PHYSICAL,
  MUSA_PHYSICAL,
} from "@/data/archetypePhysicalAttributes";
import { PlayerArchetype, VitalPointSeverity } from "@/types/common";
import { BoneName } from "@/types/skeletal";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "@/utils/characterScaling";
import { HEAD_SKIN_TOP } from "@/components/shared/three/models/fighterHead";
import { KOREAN_VITAL_POINTS } from "./KoreanVitalPoints";
import {
  VITAL_POINT_ANATOMY,
  VITAL_POINT_BONE_ANCHORS,
  VITAL_POINT_SEVERITY_COLORS,
  bindBoneWorldMatrix,
  getLiveVitalPointPosition,
  getVitalPointAttachment,
  getVitalPointBindGroundOffset,
  getVitalPointBodyPosition,
  getVitalPointMarkerRadius,
  getVitalPointRigPosition,
  getVitalPointSeverityColor,
} from "./VitalPointBodyMapping";
import { resolveVitalPointOffset } from "./VitalPointAnatomy";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
} from "../animation/builders/SkeletonRig";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../animation/core/SkeletalPosePlayback";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "../animation/catalogs/StanceAttackAnimations";

const pointById = (id: string) =>
  KOREAN_VITAL_POINTS.find((point) => point.id === id)!;

const optionsFor = (
  physicalAttributes = MUSA_PHYSICAL,
  archetype = PlayerArchetype.MUSA,
) => ({ physicalAttributes, archetype });

const rawPosition = (
  id: string,
  physicalAttributes = MUSA_PHYSICAL,
  archetype = PlayerArchetype.MUSA,
) => {
  const point = pointById(id);
  return getVitalPointRigPosition(point.id, point.position, {
    physicalAttributes,
    archetype,
  });
};

const groundedPosition = (
  id: string,
  physicalAttributes = MUSA_PHYSICAL,
  archetype = PlayerArchetype.MUSA,
) => {
  const point = pointById(id);
  return getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes,
    archetype,
  });
};

/** World matrix of a posed custom-rig bone (SkeletonRig convention). */
function boneWorldMatrix(
  rig: ReturnType<typeof createScaledHumanoidRig>,
  boneName: BoneName,
): THREE.Matrix4 {
  const bone = rig.bones.get(boneName)!;
  const chain: typeof bone[] = [];
  let current: typeof bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  const world = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  for (const item of chain) {
    local.compose(item.position, quaternion.setFromEuler(item.rotation), item.scale);
    world.multiply(local);
  }
  return world;
}

describe("VitalPointBodyMapping", () => {
  describe("canonical anatomy", () => {
    it("covers exactly the 70 database points without missing or extra IDs", () => {
      expect(KOREAN_VITAL_POINTS).toHaveLength(70);
      expect(Object.keys(VITAL_POINT_ANATOMY).sort()).toEqual(
        KOREAN_VITAL_POINTS.map((point) => point.id).sort(),
      );
    });

    it("anchors every point to a bone in the scaled rig", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const bone = VITAL_POINT_BONE_ANCHORS[point.id];
        expect(bone, point.id).toBeDefined();
        expect(rig.bones.has(bone!), `${point.id} -> ${bone}`).toBe(true);
        expect(VITAL_POINT_ANATOMY[point.id].offset).toHaveLength(3);
      }
    });

    it("resolves raw positions from the anchor bone and anatomical offset", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const definition = VITAL_POINT_ANATOMY[point.id];
        const expected = getBoneWorldPosition(rig.bones.get(definition.bone)!)
          .add(new THREE.Vector3(...resolveVitalPointOffset(
            definition,
            MUSA_PHYSICAL,
            PlayerArchetype.MUSA,
          )));
        const actual = rawPosition(point.id);
        expect(actual[0], point.id).toBeCloseTo(expected.x, 8);
        expect(actual[1], point.id).toBeCloseTo(expected.y, 8);
        expect(actual[2], point.id).toBeCloseTo(expected.z, 8);
      }
    });

    it("places the crown on the sculpted head rather than the sprite height", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const expected =
        getBoneWorldPosition(rig.bones.get(BoneName.HEAD)!).y +
        HEAD_SKIN_TOP +
        getVitalPointBindGroundOffset(rig);
      expect(groundedPosition("head_crown")[1]).toBeCloseTo(expected, 8);
      expect(groundedPosition("head_crown")[1]).not.toBeCloseTo(1.8, 5);
    });

    it("places foot landmarks on the boot above its ground-contact sole", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const groundOffset = getVitalPointBindGroundOffset(rig);
      const sole =
        getBoneWorldPosition(rig.bones.get(BoneName.FOOT_L)!).y -
        FIGHTER_FOOT_SOLE_OFFSET_Y + groundOffset;
      const foot = groundedPosition("leg_left_foot")[1];
      const ankle = groundedPosition("leg_left_ankle")[1];
      const achilles = groundedPosition("leg_left_achilles")[1];
      expect(sole).toBeCloseTo(0, 8);
      expect(achilles).toBeGreaterThan(sole);
      expect(foot).toBeGreaterThan(achilles);
      expect(ankle).toBeGreaterThan(foot);
    });
  });

  describe("coordinate spaces and bone attachments", () => {
    it("keeps raw-rig and grounded positions distinct by the ground correction", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, optionsFor());
        const raw = rawPosition(point.id);
        const grounded = groundedPosition(point.id);
        expect(grounded[0]).toBeCloseTo(raw[0], 8);
        expect(grounded[2]).toBeCloseTo(raw[2], 8);
        expect(grounded[1] - raw[1]).toBeCloseTo(attachment.groundOffset, 8);
        expect(grounded[1] - raw[1]).toBeCloseTo(
          getVitalPointBindGroundOffset(rig),
          8,
        );
      }
    });

    it("round-trips every bone-local offset to the raw bind position", () => {
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, optionsFor());
        const restored = new THREE.Vector3(...attachment.offsetLocal).applyMatrix4(
          bindBoneWorldMatrix(attachment.bone, MUSA_PHYSICAL),
        );
        expect(restored.x, point.id).toBeCloseTo(attachment.bindPosition[0], 8);
        expect(restored.y, point.id).toBeCloseTo(attachment.bindPosition[1], 8);
        expect(restored.z, point.id).toBeCloseTo(attachment.bindPosition[2], 8);
      }
    });

    it("reproduces grounded positions at bind pose with the live helper", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, optionsFor());
        const live = getLiveVitalPointPosition(attachment, rig);
        expect(live.x, point.id).toBeCloseTo(attachment.desired[0], 8);
        expect(live.y, point.id).toBeCloseTo(attachment.desired[1], 8);
        expect(live.z, point.id).toBeCloseTo(attachment.desired[2], 8);
      }
    });

    it("reports a named error when a rig lacks the anchor bone", () => {
      const attachment = getVitalPointAttachment(pointById("torso_heart"), optionsFor());
      const emptyRig = { bones: new Map() } as unknown as ReturnType<
        typeof createScaledHumanoidRig
      >;
      expect(() => getLiveVitalPointPosition(attachment, emptyRig)).toThrow(/has no bone/);
    });
  });

  describe("physical and costume scaling", () => {
    it("keeps taller archetypes' crowns higher", () => {
      const tall = groundedPosition("head_crown", AMSALJA_PHYSICAL, PlayerArchetype.AMSALJA);
      const short = groundedPosition("head_crown", HACKER_PHYSICAL, PlayerArchetype.HACKER);
      expect(tall[1]).toBeGreaterThan(short[1]);
    });

    it("scales knee height with leg length", () => {
      const longLegs = groundedPosition("leg_left_knee", AMSALJA_PHYSICAL, PlayerArchetype.AMSALJA);
      const shortLegs = groundedPosition("leg_left_knee", HACKER_PHYSICAL, PlayerArchetype.HACKER);
      expect(longLegs[1]).toBeGreaterThan(shortLegs[1]);
    });

    it("scales lateral hand spread with the archetype build", () => {
      const wide = groundedPosition("arm_right_hand", JOJIK_PHYSICAL, PlayerArchetype.JOJIK_POKRYEOKBAE);
      const narrow = groundedPosition("arm_right_hand", HACKER_PHYSICAL, PlayerArchetype.HACKER);
      expect(wide[0]).toBeGreaterThan(narrow[0]);
    });

    it("uses costume build—not weight alone—for depth and includes it in the cache key", () => {
      const sharedAttributes = { ...MUSA_PHYSICAL };
      const musa = groundedPosition("torso_sternum", sharedAttributes, PlayerArchetype.MUSA);
      const assassin = groundedPosition("torso_sternum", sharedAttributes, PlayerArchetype.AMSALJA);
      expect(musa[2]).toBeGreaterThan(assassin[2]);
      expect(musa[2]).not.toBeCloseTo(assassin[2], 8);
    });

    it("keeps centerline and anterior/posterior landmarks anatomically placed", () => {
      expect(groundedPosition("torso_sternum")[0]).toBeCloseTo(0, 8);
      expect(groundedPosition("torso_spine_mid")[2]).toBeLessThan(0);
      expect(groundedPosition("torso_heart")[2]).toBeGreaterThan(0);
      expect(Math.abs(groundedPosition("head_temple")[0])).toBeGreaterThan(0.06);
    });
  });

  describe("full-database placement regression", () => {
    it("keeps every grounded point finite and above ground for every archetype", () => {
      const builds = [
        [MUSA_PHYSICAL, PlayerArchetype.MUSA],
        [AMSALJA_PHYSICAL, PlayerArchetype.AMSALJA],
        [HACKER_PHYSICAL, PlayerArchetype.HACKER],
        [JOJIK_PHYSICAL, PlayerArchetype.JOJIK_POKRYEOKBAE],
      ] as const;
      for (const [attributes, archetype] of builds) {
        for (const point of KOREAN_VITAL_POINTS) {
          const position = groundedPosition(point.id, attributes, archetype);
          expect(position.every(Number.isFinite), point.id).toBe(true);
          expect(position[1], point.id).toBeGreaterThanOrEqual(-1e-9);
        }
      }
    });

    it("orders head, chest, knee, and foot landmarks vertically", () => {
      const head = groundedPosition("head_crown")[1];
      const chest = groundedPosition("torso_heart")[1];
      const knee = groundedPosition("leg_left_knee")[1];
      const foot = groundedPosition("leg_left_foot")[1];
      expect(head).toBeGreaterThan(chest);
      expect(chest).toBeGreaterThan(knee);
      expect(knee).toBeGreaterThan(foot);
    });

    it("mirrors left/right knee points across the centerline", () => {
      const left = groundedPosition("leg_left_knee");
      const right = groundedPosition("leg_right_knee");
      expect(left[0]).toBeCloseTo(-right[0], 8);
      expect(left[1]).toBeCloseTo(right[1], 8);
      expect(left[2]).toBeCloseTo(right[2], 8);
    });
  });

  describe("marker radius and severity colors", () => {
    it("orders radii by severity and keeps them compact", () => {
      const radii = [
        VitalPointSeverity.MINOR,
        VitalPointSeverity.MODERATE,
        VitalPointSeverity.MAJOR,
        VitalPointSeverity.CRITICAL,
        VitalPointSeverity.LETHAL,
      ].map((severity) => getVitalPointMarkerRadius(severity));
      for (let index = 1; index < radii.length; index += 1) {
        expect(radii[index]).toBeGreaterThan(radii[index - 1]);
      }
      for (const severity of Object.values(VitalPointSeverity)) {
        expect(getVitalPointMarkerRadius(severity)).toBeLessThan(0.06);
        expect(getVitalPointMarkerRadius(severity)).toBeGreaterThan(0);
      }
    });

    it("applies scale linearly and clamps the weight adjustment", () => {
      const base = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR);
      expect(getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, { scale: 2 }))
        .toBeCloseTo(base * 2, 10);
      const heavy = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
        physicalAttributes: JOJIK_PHYSICAL,
      });
      const light = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
        physicalAttributes: AMSALJA_PHYSICAL,
      });
      expect(heavy).toBeGreaterThan(light);
      expect(heavy / base).toBeLessThanOrEqual(1.15);
      expect(light / base).toBeGreaterThanOrEqual(0.9);
    });

    it("assigns distinct palette colors with a green-to-red progression", () => {
      const colors = Object.values(VitalPointSeverity).map(getVitalPointSeverityColor);
      expect(new Set(colors).size).toBe(colors.length);
      const lethal = VITAL_POINT_SEVERITY_COLORS[VitalPointSeverity.LETHAL];
      const minor = VITAL_POINT_SEVERITY_COLORS[VitalPointSeverity.MINOR];
      expect((lethal >> 16) & 0xff).toBeGreaterThan(0x80);
      expect((minor >> 8) & 0xff).toBeGreaterThan(0x80);
      expect((minor >> 16) & 0xff).toBeLessThan(0x80);
    });
  });

  describe("pose following", () => {
    it("keeps a shin marker glued to its bone through a kick", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get("geon_roundhouse_kick")!;
      const playback = new SkeletalPosePlayback(rig);
      const pose = prepareSkeletalPose(clip);
      // The roundhouse is driven by the rear (left) leg, so its shin is the
      // one that travels through the kick.
      const shin = getVitalPointAttachment(pointById("leg_left_shin"), optionsFor());
      const bind = new THREE.Vector3(...shin.desired);
      let travel = 0;
      const out = new THREE.Vector3();
      for (let time = 0; time <= clip.duration; time += 0.02) {
        playback.apply(pose, time);
        const viaHelper = getLiveVitalPointPosition(shin, rig, out);
        expect(viaHelper).toBe(out);
        const manual = new THREE.Vector3(...shin.offsetLocal)
          .applyMatrix4(boneWorldMatrix(rig, shin.bone));
        manual.y += shin.groundOffset;
        expect(out.distanceTo(manual)).toBeLessThan(1e-9);
        travel = Math.max(travel, out.distanceTo(bind));
      }
      expect(travel).toBeGreaterThan(0.3);
    });
  });
});
