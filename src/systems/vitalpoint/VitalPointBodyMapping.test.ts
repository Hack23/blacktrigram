/**
 * Tests for VitalPointBodyMapping - anatomically correct vital point placement
 *
 * Covers:
 * - Sprite -> 3D body-space mapping (height anchors, lateral spread, depth)
 * - Physical-attribute alignment per fighter archetype (height, shoulders, mass)
 * - Severity marker radius scaling
 * - Unified severity color scheme
 * - Regression: all 70 real vital points map onto a sane body volume
 */

import { describe, expect, it } from "vitest";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  JOJIK_PHYSICAL,
  MUSA_PHYSICAL,
} from "@/data/archetypePhysicalAttributes";
import { KOREAN_VITAL_POINTS } from "./KoreanVitalPoints";
import {
  DEFAULT_BODY_ATTRIBUTES,
  VITAL_POINT_ANATOMY_OVERRIDES,
  VITAL_POINT_BONE_ANCHORS,
  VITAL_POINT_SEVERITY_COLORS,
  VITAL_POINT_SPRITE_BOUNDS,
  __testing,
  buildVitalPointPlacements,
  getLiveVitalPointPosition,
  getVitalPointAttachment,
  getVitalPointBodyPosition,
  getVitalPointDepthClass,
  getVitalPointMarkerRadius,
  getVitalPointSeverityColor,
} from "./VitalPointBodyMapping";
import { VitalPointSeverity } from "@/types/common";
import { BoneName } from "@/types/skeletal";
import * as THREE from "three";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
} from "../animation/builders/SkeletonRig";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../animation/core/SkeletalPosePlayback";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "../animation/catalogs/StanceAttackAnimations";

const { computeLandmarks, interpolateHeight, FOOT_HEIGHT } = __testing;

describe("VitalPointBodyMapping", () => {
  describe("sprite bounds", () => {
    it("matches the vital point database coordinate ranges", () => {
      for (const point of KOREAN_VITAL_POINTS) {
        expect(point.position.x).toBeGreaterThanOrEqual(
          VITAL_POINT_SPRITE_BOUNDS.centerX - VITAL_POINT_SPRITE_BOUNDS.halfWidth,
        );
        expect(point.position.x).toBeLessThanOrEqual(
          VITAL_POINT_SPRITE_BOUNDS.centerX + VITAL_POINT_SPRITE_BOUNDS.halfWidth,
        );
        expect(point.position.y).toBeGreaterThanOrEqual(
          VITAL_POINT_SPRITE_BOUNDS.crownY,
        );
        expect(point.position.y).toBeLessThanOrEqual(
          VITAL_POINT_SPRITE_BOUNDS.feetY,
        );
      }
    });

    it("covers all 70 vital points", () => {
      expect(KOREAN_VITAL_POINTS).toHaveLength(70);
    });
  });

  describe("height mapping (anatomical anchors)", () => {
    const landmarks = computeLandmarks(DEFAULT_BODY_ATTRIBUTES);

    it("places the crown at full body height", () => {
      const pos = getVitalPointBodyPosition("head_crown", { x: 100, y: 30 });
      expect(pos[1]).toBeCloseTo(
        DEFAULT_BODY_ATTRIBUTES.totalHeight / 100,
        5,
      );
    });

    it("places the feet at ground level", () => {
      const pos = getVitalPointBodyPosition("leg_left_foot", {
        x: 94,
        y: 245,
      });
      expect(pos[1]).toBeCloseTo(0, 5);
    });

    it("places the knee at shin height", () => {
      const pos = getVitalPointBodyPosition("leg_left_knee", {
        x: 94,
        y: 205,
      });
      expect(pos[1]).toBeCloseTo(landmarks.knee, 5);
    });

    it("interpolates monotonically between anchors", () => {
      const heights = [30, 60, 90, 110, 140, 175, 205, 235, 245].map((y) =>
        interpolateHeight(y, landmarks),
      );
      for (let i = 1; i < heights.length; i += 1) {
        expect(heights[i]).toBeLessThanOrEqual(heights[i - 1] + 1e-9);
      }
    });

    it("clamps out-of-range sprite coordinates to the body", () => {
      expect(interpolateHeight(0, landmarks)).toBeCloseTo(
        landmarks.headTop,
        5,
      );
      expect(interpolateHeight(400, landmarks)).toBeCloseTo(0, 5);
    });
  });

  describe("physical attribute alignment", () => {
    it("scales head-point height with the fighter's total height", () => {
      const tall = getVitalPointBodyPosition(
        "head_crown",
        { x: 100, y: 30 },
        { physicalAttributes: AMSALJA_PHYSICAL }, // 186 cm
      );
      const short = getVitalPointBodyPosition(
        "head_crown",
        { x: 100, y: 30 },
        { physicalAttributes: HACKER_PHYSICAL }, // 175 cm
      );
      expect(tall[1]).toBeGreaterThan(short[1]);
      expect(tall[1]).toBeCloseTo(1.86, 5);
      expect(short[1]).toBeCloseTo(1.75, 5);
    });

    it("scales knee height with leg length", () => {
      const longLegs = getVitalPointBodyPosition(
        "leg_left_knee",
        { x: 94, y: 205 },
        { physicalAttributes: AMSALJA_PHYSICAL }, // 102 cm legs
      );
      const shortLegs = getVitalPointBodyPosition(
        "leg_left_knee",
        { x: 94, y: 205 },
        { physicalAttributes: HACKER_PHYSICAL }, // 92 cm legs
      );
      expect(longLegs[1]).toBeGreaterThan(shortLegs[1]);
    });

    it("scales lateral spread with shoulder width", () => {
      const wide = getVitalPointBodyPosition(
        "arm_right_hand",
        { x: 136, y: 178 },
        { physicalAttributes: JOJIK_PHYSICAL }, // 54 cm shoulders
      );
      const narrow = getVitalPointBodyPosition(
        "arm_right_hand",
        { x: 136, y: 178 },
        { physicalAttributes: HACKER_PHYSICAL }, // 43 cm shoulders
      );
      expect(wide[0]).toBeGreaterThan(narrow[0]);
    });

    it("keeps the body centerline at x = 0", () => {
      const pos = getVitalPointBodyPosition(
        "torso_sternum",
        { x: 102, y: 130 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      expect(pos[0]).toBeCloseTo(0, 5);
    });

    it("scales torso depth with body weight", () => {
      const heavy = getVitalPointBodyPosition(
        "torso_sternum",
        { x: 102, y: 130 },
        { physicalAttributes: JOJIK_PHYSICAL }, // 105 kg
      );
      const light = getVitalPointBodyPosition(
        "torso_sternum",
        { x: 102, y: 130 },
        { physicalAttributes: AMSALJA_PHYSICAL }, // 75 kg
      );
      expect(heavy[2]).toBeGreaterThan(light[2]);
    });

    it("places back points behind the body and front points in front", () => {
      const spine = getVitalPointBodyPosition(
        "torso_spine_mid",
        { x: 80, y: 145 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      const heart = getVitalPointBodyPosition(
        "torso_heart",
        { x: 98, y: 130 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      expect(spine[2]).toBeLessThan(0);
      expect(heart[2]).toBeGreaterThan(0);
    });

    it("gives side points zero depth offset", () => {
      const temple = getVitalPointBodyPosition(
        "head_temple",
        { x: 100, y: 50 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      expect(temple[2]).toBe(0);
    });
  });

  describe("depth classification", () => {
    it("classifies posterior points as back", () => {
      expect(getVitalPointDepthClass("torso_spine_upper")).toBe("back");
      expect(getVitalPointDepthClass("torso_lower_back")).toBe("back");
      expect(getVitalPointDepthClass("torso_kidney_left")).toBe("back");
      expect(getVitalPointDepthClass("head_back_skull")).toBe("back");
      expect(getVitalPointDepthClass("leg_left_calf")).toBe("back");
      expect(getVitalPointDepthClass("leg_left_achilles")).toBe("back");
      expect(getVitalPointDepthClass("arm_right_tricep")).toBe("back");
    });

    it("classifies anterior points as front", () => {
      expect(getVitalPointDepthClass("torso_heart")).toBe("front");
      expect(getVitalPointDepthClass("torso_solar_plexus")).toBe("front");
      expect(getVitalPointDepthClass("head_throat")).toBe("front");
      expect(getVitalPointDepthClass("torso_groin")).toBe("front");
      expect(getVitalPointDepthClass("leg_left_knee")).toBe("front");
    });

    it("classifies lateral points as side", () => {
      expect(getVitalPointDepthClass("head_temple")).toBe("side");
      expect(getVitalPointDepthClass("head_ear")).toBe("side");
      expect(getVitalPointDepthClass("arm_left_elbow")).toBe("side");
      expect(getVitalPointDepthClass("torso_side_ribs_left")).toBe("side");
    });
  });

  describe("marker radius", () => {
    it("orders radii by severity (lethal largest, minor smallest)", () => {
      const radii = [
        getVitalPointMarkerRadius(VitalPointSeverity.MINOR),
        getVitalPointMarkerRadius(VitalPointSeverity.MODERATE),
        getVitalPointMarkerRadius(VitalPointSeverity.MAJOR),
        getVitalPointMarkerRadius(VitalPointSeverity.CRITICAL),
        getVitalPointMarkerRadius(VitalPointSeverity.LETHAL),
      ];
      for (let i = 1; i < radii.length; i += 1) {
        expect(radii[i]).toBeGreaterThan(radii[i - 1]);
      }
    });

    it("keeps markers compact (under 6 cm radius at scale 1)", () => {
      for (const severity of Object.values(VitalPointSeverity)) {
        expect(getVitalPointMarkerRadius(severity)).toBeLessThan(0.06);
        expect(getVitalPointMarkerRadius(severity)).toBeGreaterThan(0);
      }
    });

    it("applies the scale multiplier linearly", () => {
      const base = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR);
      const doubled = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
        scale: 2,
      });
      expect(doubled).toBeCloseTo(base * 2, 10);
    });

    it("grows markers slightly for heavier fighters (clamped)", () => {
      const heavy = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
        physicalAttributes: JOJIK_PHYSICAL,
      });
      const light = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
        physicalAttributes: AMSALJA_PHYSICAL,
      });
      expect(heavy).toBeGreaterThan(light);
      // Build factor stays within [0.9, 1.15]
      expect(heavy / baseFor(VitalPointSeverity.MAJOR)).toBeLessThanOrEqual(
        1.15,
      );
      expect(light / baseFor(VitalPointSeverity.MAJOR)).toBeGreaterThanOrEqual(
        0.9,
      );
    });

    function baseFor(severity: VitalPointSeverity): number {
      return getVitalPointMarkerRadius(severity, {
        physicalAttributes: DEFAULT_BODY_ATTRIBUTES,
      });
    }
  });

  describe("severity colors", () => {
    it("assigns a distinct color to every severity level", () => {
      const colors = Object.values(VitalPointSeverity).map((severity) =>
        getVitalPointSeverityColor(severity),
      );
      expect(new Set(colors).size).toBe(colors.length);
    });

    it("follows a heat progression (green minor -> red lethal)", () => {
      // Lethal must be strongly red-dominant
      const lethal = VITAL_POINT_SEVERITY_COLORS[VitalPointSeverity.LETHAL];
      expect((lethal >> 16) & 0xff).toBeGreaterThan(0x80);
      // Minor must be green-dominant
      const minor = VITAL_POINT_SEVERITY_COLORS[VitalPointSeverity.MINOR];
      expect((minor >> 8) & 0xff).toBeGreaterThan(0x80);
      expect((minor >> 16) & 0xff).toBeLessThan(0x80);
    });

    it("returns the palette color for known severities", () => {
      expect(getVitalPointSeverityColor(VitalPointSeverity.LETHAL)).toBe(
        VITAL_POINT_SEVERITY_COLORS[VitalPointSeverity.LETHAL],
      );
    });
  });

  describe("full-database placement regression", () => {
    it("maps every vital point inside a plausible body volume (Musa)", () => {
      const height = MUSA_PHYSICAL.totalHeight / 100;
      for (const point of KOREAN_VITAL_POINTS) {
        const [x, y, z] = getVitalPointBodyPosition(
          point.id,
          point.position,
          { physicalAttributes: MUSA_PHYSICAL },
        );
        expect(y).toBeGreaterThanOrEqual(-1e-9);
        expect(y).toBeLessThanOrEqual(height + 1e-9);
        expect(Math.abs(x)).toBeLessThanOrEqual(0.6); // widest hand span
        expect(Math.abs(z)).toBeLessThanOrEqual(0.25);
      }
    });

    it("keeps every point above ground for every archetype", () => {
      const builds = [
        MUSA_PHYSICAL,
        AMSALJA_PHYSICAL,
        HACKER_PHYSICAL,
        JOJIK_PHYSICAL,
      ];
      for (const build of builds) {
        for (const point of KOREAN_VITAL_POINTS) {
          const [, y] = getVitalPointBodyPosition(point.id, point.position, {
            physicalAttributes: build,
          });
          expect(y).toBeGreaterThanOrEqual(-1e-9);
        }
      }
    });

    it("places head points above torso points above leg points", () => {
      const placements = buildVitalPointPlacements(KOREAN_VITAL_POINTS, {
        physicalAttributes: MUSA_PHYSICAL,
      });
      const headY = placements.get("head_crown")![1];
      const chestY = placements.get("torso_heart")![1];
      const kneeY = placements.get("leg_left_knee")![1];
      const footY = placements.get("leg_left_foot")![1];
      expect(headY).toBeGreaterThan(chestY);
      expect(chestY).toBeGreaterThan(kneeY);
      expect(kneeY).toBeGreaterThan(footY);
    });

    it("mirrors left/right point pairs across the centerline", () => {
      const left = getVitalPointBodyPosition(
        "leg_left_knee",
        { x: 94, y: 205 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      const right = getVitalPointBodyPosition(
        "leg_right_knee",
        { x: 110, y: 205 },
        { physicalAttributes: MUSA_PHYSICAL },
      );
      expect(left[0]).toBeCloseTo(-right[0], 5);
      expect(left[1]).toBeCloseTo(right[1], 5);
      expect(left[2]).toBeCloseTo(right[2], 5);
    });

    it("builds placements for all 70 points", () => {
      const placements = buildVitalPointPlacements(KOREAN_VITAL_POINTS);
      expect(placements.size).toBe(70);
    });
  });

  describe("landmark computation", () => {
    it("derives landmarks from physical attributes (cm -> m)", () => {
      const landmarks = computeLandmarks(MUSA_PHYSICAL);
      expect(landmarks.headTop).toBeCloseTo(1.8, 5);
      expect(landmarks.throat).toBeCloseTo(1.8 - 0.22, 5);
      expect(landmarks.shoulder).toBeCloseTo(1.8 - 0.22 - 0.11, 5);
      expect(landmarks.groin).toBeCloseTo(0.96 + FOOT_HEIGHT, 5);
      expect(landmarks.ankle).toBeCloseTo(FOOT_HEIGHT, 5);
    });

    it("keeps landmarks ordered head to feet", () => {
      const landmarks = computeLandmarks(JOJIK_PHYSICAL);
      expect(landmarks.headTop).toBeGreaterThan(landmarks.throat);
      expect(landmarks.throat).toBeGreaterThan(landmarks.shoulder);
      expect(landmarks.shoulder).toBeGreaterThan(landmarks.groin);
      expect(landmarks.groin).toBeGreaterThan(landmarks.knee);
      expect(landmarks.knee).toBeGreaterThan(landmarks.ankle);
      expect(landmarks.ankle).toBeGreaterThan(0);
    });
  });

  describe("anatomy overrides (centerline + head sides)", () => {
    const pos = (id: string) =>
      getVitalPointBodyPosition(
        id,
        KOREAN_VITAL_POINTS.find((p) => p.id === id)!.position,
        { physicalAttributes: MUSA_PHYSICAL },
      );

    it("places centerline spine/back points on the centerline, not beside the body", () => {
      for (const id of [
        "head_back_skull",
        "torso_spine_upper",
        "torso_spine_mid",
        "torso_lower_back",
        "torso_tailbone",
      ]) {
        const [x, , z] = pos(id);
        expect(Math.abs(x), id).toBeLessThan(0.02);
        expect(z, id).toBeLessThan(-0.08); // posterior surface
      }
    });

    it("places the temple on the side of the skull", () => {
      const [x, , z] = pos("head_temple");
      expect(Math.abs(x)).toBeGreaterThan(0.06);
      expect(Math.abs(x)).toBeLessThan(0.13);
      expect(Math.abs(z)).toBeLessThan(0.03);
    });

    it("every override keeps the point inside the body volume", () => {
      for (const id of Object.keys(VITAL_POINT_ANATOMY_OVERRIDES)) {
        const [x, y, z] = pos(id);
        expect(Math.abs(x), id).toBeLessThanOrEqual(0.3);
        expect(Math.abs(z), id).toBeLessThanOrEqual(0.2);
        expect(y, id).toBeGreaterThan(0);
      }
    });
  });

  describe("bone anchors", () => {
    it("anchors every one of the 70 points to a skeleton bone", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const bone = VITAL_POINT_BONE_ANCHORS[point.id];
        expect(bone, point.id).toBeDefined();
        expect(rig.bones.has(bone!), `${point.id} -> ${bone}`).toBe(true);
      }
    });

    it("anchors limb points to their own limb segment", () => {
      expect(VITAL_POINT_BONE_ANCHORS["leg_left_shin"]).toBe(BoneName.SHIN_L);
      expect(VITAL_POINT_BONE_ANCHORS["leg_right_knee"]).toBe(BoneName.KNEE_R);
      expect(VITAL_POINT_BONE_ANCHORS["arm_left_wrist"]).toBe(BoneName.WRIST_L);
      expect(VITAL_POINT_BONE_ANCHORS["head_throat"]).toBe(BoneName.NECK);
      expect(VITAL_POINT_BONE_ANCHORS["torso_groin"]).toBe(BoneName.PELVIS);
    });

    it("bone-local offset reproduces the desired bind position (round-trip)", () => {
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, {
          physicalAttributes: MUSA_PHYSICAL,
        });
        const bind = __testing.bindBoneWorldMatrix(
          attachment.bone,
          MUSA_PHYSICAL,
        );
        const restored = new THREE.Vector3(
          ...attachment.offsetLocal,
        ).applyMatrix4(bind);
        expect(restored.x, point.id).toBeCloseTo(attachment.desired[0], 5);
        expect(restored.y, point.id).toBeCloseTo(attachment.desired[1], 5);
        expect(restored.z, point.id).toBeCloseTo(attachment.desired[2], 5);
      }
    });
  });

  describe("pose following", () => {
    /** World matrix of a posed custom-rig bone (SkeletonRig convention). */
    const boneWorldMatrix = (
      rig: ReturnType<typeof createScaledHumanoidRig>,
      boneName: BoneName,
    ): THREE.Matrix4 => {
      const bone = rig.bones.get(boneName)!;
      const chain: typeof bone[] = [];
      let cur: typeof bone | null = bone;
      while (cur) {
        chain.unshift(cur);
        cur = cur.parent;
      }
      const world = new THREE.Matrix4();
      const local = new THREE.Matrix4();
      const quat = new THREE.Quaternion();
      for (const b of chain) {
        local.compose(b.position, quat.setFromEuler(b.rotation), b.scale);
        world.multiply(local);
      }
      return world;
    };

    const pointById = (id: string) =>
      KOREAN_VITAL_POINTS.find((p) => p.id === id)!;

    it("shin marker rides the shin bone through a kick; heart marker rides the torso", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(
        "geon_roundhouse_kick",
      )!;
      const playback = new SkeletalPosePlayback(rig);
      const pose = prepareSkeletalPose(clip);
      const shin = getVitalPointAttachment(pointById("leg_right_shin"), {
        physicalAttributes: MUSA_PHYSICAL,
      });
      const heart = getVitalPointAttachment(pointById("torso_heart"), {
        physicalAttributes: MUSA_PHYSICAL,
      });
      const shinBind = new THREE.Vector3(...shin.desired);
      let shinTravel = 0;
      let heartBroken = false;
      for (let t = 0; t <= clip.duration; t += 0.02) {
        playback.apply(pose, t);
        const shinWorld = new THREE.Vector3(
          ...shin.offsetLocal,
        ).applyMatrix4(boneWorldMatrix(rig, shin.bone));
        shinTravel = Math.max(
          shinTravel,
          shinWorld.distanceTo(shinBind),
        );
        // marker must stay glued to its bone: constant local offset
        const heartWorld = new THREE.Vector3(
          ...heart.offsetLocal,
        ).applyMatrix4(boneWorldMatrix(rig, heart.bone));
        const heartBonePos = getBoneWorldPosition(rig.bones.get(heart.bone)!);
        if (heartWorld.distanceTo(heartBonePos) > 0.45) heartBroken = true;
      }
      // the striking shin travels far through the kick...
      expect(shinTravel).toBeGreaterThan(0.3);
      // ...while the heart marker never leaves the torso bone's vicinity
      expect(heartBroken).toBe(false);
    });

    it("getLiveVitalPointPosition reproduces the desired position at bind pose for all 70 points", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, {
          physicalAttributes: MUSA_PHYSICAL,
        });
        const live = getLiveVitalPointPosition(attachment, rig);
        expect(live.x, point.id).toBeCloseTo(attachment.desired[0], 5);
        expect(live.y, point.id).toBeCloseTo(attachment.desired[1], 5);
        expect(live.z, point.id).toBeCloseTo(attachment.desired[2], 5);
      }
    });

    it("getLiveVitalPointPosition tracks the posed bone exactly through a kick", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(
        "geon_roundhouse_kick",
      )!;
      const playback = new SkeletalPosePlayback(rig);
      const pose = prepareSkeletalPose(clip);
      const shin = getVitalPointAttachment(pointById("leg_right_shin"), {
        physicalAttributes: MUSA_PHYSICAL,
      });
      const shinBind = new THREE.Vector3(...shin.desired);
      let shinTravel = 0;
      const out = new THREE.Vector3();
      for (let t = 0; t <= clip.duration; t += 0.02) {
        playback.apply(pose, t);
        // Production helper (with reusable out vector) must equal the
        // manually composed anchor-bone matrix transform.
        const viaHelper = getLiveVitalPointPosition(shin, rig, out);
        expect(viaHelper).toBe(out);
        const manual = new THREE.Vector3(...shin.offsetLocal).applyMatrix4(
          boneWorldMatrix(rig, shin.bone),
        );
        expect(out.distanceTo(manual)).toBeLessThan(1e-9);
        shinTravel = Math.max(shinTravel, out.distanceTo(shinBind));
      }
      // ...and the tracked marker really travels with the kicking shin.
      expect(shinTravel).toBeGreaterThan(0.3);
    });

    it("getLiveVitalPointPosition throws when the rig lacks the anchor bone", () => {
      const attachment = getVitalPointAttachment(pointById("torso_heart"), {
        physicalAttributes: MUSA_PHYSICAL,
      });
      const emptyRig = { bones: new Map() } as unknown as ReturnType<
        typeof createScaledHumanoidRig
      >;
      expect(() => getLiveVitalPointPosition(attachment, emptyRig)).toThrow(
        /has no bone/,
      );
    });
  });
});
