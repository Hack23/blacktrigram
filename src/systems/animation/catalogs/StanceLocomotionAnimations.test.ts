/**
 * Stance Locomotion Animations Test
 *
 * Tests for trigram-specific idle, walk, and run animations.
 * Verifies that each stance has unique movement characteristics.
 *
 * @module systems/animation/__tests__/StanceLocomotionAnimations.test
 * @korean 자세별이동애니메이션테스트
 */

import { applyLaterality } from "@/systems/animation/core/LateralityTransform";
import { createInitialHandAnimationState } from "@/systems/animation/builders/HandPoses";
import { getArchetypePhysicalAttributes } from "@/data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "@/systems/animation";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import { HandPoseType } from "@/types/hand-animation";
import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
import { Vector3 } from "three";
import {
  createFighterCostume,
  getBootSupportHeight,
  updateFighterCostume,
} from "@/components/shared/three/models/fighterCostume";
import { describe, expect, it } from "vitest";
import {
  createHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "../builders/SkeletonRig";
import { ALL_ANIMATIONS, getAnimation } from "../core/AnimationRegistry";
import { prepareSkeletalPose, SkeletalPosePlayback } from "../core/SkeletalPosePlayback";
import {
  GAM_RUN_ANIMATION,
  GAM_WALK_ANIMATION,
  GAN_RUN_ANIMATION,
  GAN_WALK_ANIMATION,
  GEON_RUN_ANIMATION,
  GEON_WALK_ANIMATION,
  GON_RUN_ANIMATION,
  GON_WALK_ANIMATION,
  JIN_RUN_ANIMATION,
  JIN_WALK_ANIMATION,
  LI_RUN_ANIMATION,
  LI_WALK_ANIMATION,
  SON_RUN_ANIMATION,
  SON_WALK_ANIMATION,
  STANCE_LOCOMOTION_ANIMATIONS,
  STANCE_RUN_ANIMATIONS,
  STANCE_WALK_ANIMATIONS,
  TAE_RUN_ANIMATION,
  TAE_WALK_ANIMATION,
  getDirectionalGait,
  getStanceRunAnimation,
  getStanceWalkAnimation,
} from "./StanceLocomotionAnimations";

describe("StanceLocomotionAnimations", () => {
  it.each([GEON_WALK_ANIMATION, GEON_RUN_ANIMATION])("widens $name while keeping feet attached at their bind offsets", (clip) => {
    const rig = createHumanoidRig();
    const left = rig.bones.get(BoneName.FOOT_L);
    const right = rig.bones.get(BoneName.FOOT_R);
    if (!left || !right) throw new Error("Missing test rig feet");
    const restWidth = getBoneWorldPosition(right).x - getBoneWorldPosition(left).x;
    const playback = new SkeletalPosePlayback(rig);
    const pose = prepareSkeletalPose(clip);
    for (const keyframe of clip.keyframes) {
      playback.apply(pose, keyframe.time);
      expect(left.position.equals(left.restPosition)).toBe(true);
      expect(right.position.equals(right.restPosition)).toBe(true);
      expect(getBoneWorldPosition(right).x - getBoneWorldPosition(left).x).toBeGreaterThan(restWidth);
    }
  });
  describe("Walk Animations", () => {
    it("should have 8 trigram-specific walk animations", () => {
      expect(STANCE_WALK_ANIMATIONS.size).toBe(8);
    });

    it.each([
      ["geon", GEON_WALK_ANIMATION, "건보법"],
      ["tae", TAE_WALK_ANIMATION, "태보법"],
      ["li", LI_WALK_ANIMATION, "리보법"],
      ["jin", JIN_WALK_ANIMATION, "진보법"],
      ["son", SON_WALK_ANIMATION, "손보법"],
      ["gam", GAM_WALK_ANIMATION, "감보법"],
      ["gan", GAN_WALK_ANIMATION, "간보법"],
      ["gon", GON_WALK_ANIMATION, "곤보법"],
    ])(
      "should have %s walk animation with correct name",
      (stance, animation, koreanName) => {
        expect(animation.name).toBe(`walk_${stance}`);
        expect(animation.koreanName).toBe(koreanName);
        // Walk animations are now single-step (loop: false) for precise control
        expect(typeof animation.loop).toBe("boolean");
        expect(animation.keyframes.length).toBeGreaterThanOrEqual(3);
      },
    );

    it("should retrieve walk animations via getStanceWalkAnimation", () => {
      expect(getStanceWalkAnimation("geon")).toBe(GEON_WALK_ANIMATION);
      expect(getStanceWalkAnimation("tae")).toBe(TAE_WALK_ANIMATION);
      expect(getStanceWalkAnimation("li")).toBe(LI_WALK_ANIMATION);
      expect(getStanceWalkAnimation("jin")).toBe(JIN_WALK_ANIMATION);
      expect(getStanceWalkAnimation("son")).toBe(SON_WALK_ANIMATION);
      expect(getStanceWalkAnimation("gam")).toBe(GAM_WALK_ANIMATION);
      expect(getStanceWalkAnimation("gan")).toBe(GAN_WALK_ANIMATION);
      expect(getStanceWalkAnimation("gon")).toBe(GON_WALK_ANIMATION);
    });
  });

  describe("Run Animations", () => {
    it("should have 8 trigram-specific run animations", () => {
      expect(STANCE_RUN_ANIMATIONS.size).toBe(8);
    });

    it.each([
      ["geon", GEON_RUN_ANIMATION, "건질주"],
      ["tae", TAE_RUN_ANIMATION, "태질주"],
      ["li", LI_RUN_ANIMATION, "리질주"],
      ["jin", JIN_RUN_ANIMATION, "진질주"],
      ["son", SON_RUN_ANIMATION, "손질주"],
      ["gam", GAM_RUN_ANIMATION, "감질주"],
      ["gan", GAN_RUN_ANIMATION, "간질주"],
      ["gon", GON_RUN_ANIMATION, "곤질주"],
    ])(
      "should have %s run animation with correct name",
      (stance, animation, koreanName) => {
        expect(animation.name).toBe(`run_${stance}`);
        expect(animation.koreanName).toBe(koreanName);
        expect(animation.loop).toBe(true);
        expect(animation.keyframes.length).toBeGreaterThanOrEqual(3);
      },
    );

    it("should retrieve run animations via getStanceRunAnimation", () => {
      expect(getStanceRunAnimation("geon")).toBe(GEON_RUN_ANIMATION);
      expect(getStanceRunAnimation("tae")).toBe(TAE_RUN_ANIMATION);
      expect(getStanceRunAnimation("li")).toBe(LI_RUN_ANIMATION);
      expect(getStanceRunAnimation("jin")).toBe(JIN_RUN_ANIMATION);
      expect(getStanceRunAnimation("son")).toBe(SON_RUN_ANIMATION);
      expect(getStanceRunAnimation("gam")).toBe(GAM_RUN_ANIMATION);
      expect(getStanceRunAnimation("gan")).toBe(GAN_RUN_ANIMATION);
      expect(getStanceRunAnimation("gon")).toBe(GON_RUN_ANIMATION);
    });
  });

  describe("Combined Locomotion Animations", () => {
    it("should have 16 total locomotion animations (8 walk + 8 run)", () => {
      expect(STANCE_LOCOMOTION_ANIMATIONS.size).toBe(16);
    });

    it("should be registered in ALL_ANIMATIONS", () => {
      // Verify walk animations are in registry
      expect(ALL_ANIMATIONS.has("walk_geon")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_tae")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_li")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_jin")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_son")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_gam")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_gan")).toBe(true);
      expect(ALL_ANIMATIONS.has("walk_gon")).toBe(true);

      // Verify run animations are in registry
      expect(ALL_ANIMATIONS.has("run_geon")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_tae")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_li")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_jin")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_son")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_gam")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_gan")).toBe(true);
      expect(ALL_ANIMATIONS.has("run_gon")).toBe(true);
    });

    it("should be retrievable via getAnimation", () => {
      expect(getAnimation("walk_geon")).toBe(GEON_WALK_ANIMATION);
      expect(getAnimation("run_geon")).toBe(GEON_RUN_ANIMATION);
      expect(getAnimation("walk_gon")).toBe(GON_WALK_ANIMATION);
      expect(getAnimation("run_gon")).toBe(GON_RUN_ANIMATION);
    });
  });

  describe("Animation Timing", () => {
    it("should have run animations faster than walk animations", () => {
      // Ground speed (stride × cadence), not raw duration: walk clips are
      // single strides (~0.4s) while run clips are full cycles (~0.45s),
      // so durations alone no longer order the gaits — speeds must.
      const pairs: ReadonlyArray<readonly [SkeletalAnimation, SkeletalAnimation]> = [
        [GEON_RUN_ANIMATION, GEON_WALK_ANIMATION],
        [TAE_RUN_ANIMATION, TAE_WALK_ANIMATION],
        [LI_RUN_ANIMATION, LI_WALK_ANIMATION],
        [JIN_RUN_ANIMATION, JIN_WALK_ANIMATION],
        [SON_RUN_ANIMATION, SON_WALK_ANIMATION],
        [GAM_RUN_ANIMATION, GAM_WALK_ANIMATION],
        [GAN_RUN_ANIMATION, GAN_WALK_ANIMATION],
        [GON_RUN_ANIMATION, GON_WALK_ANIMATION],
      ];
      for (const [run, walk] of pairs) {
        expect(run.groundSpeed, run.name).toBeDefined();
        expect(walk.groundSpeed, walk.name).toBeDefined();
        expect(run.groundSpeed!).toBeGreaterThan(walk.groundSpeed!);
      }
    });

    it("should have different walk speeds reflecting stance philosophy", () => {
      // Matches STANCE_SPEED_MODIFIERS (MovementPhysics): Gan (Mountain,
      // 0.80×) and Gon (Earth, 0.85×) are slowest — heavy, rooted; Son
      // (Wind, 1.25×) is fastest.
      expect(GAN_WALK_ANIMATION.groundSpeed!).toBeLessThan(
        GON_WALK_ANIMATION.groundSpeed!,
      );
      expect(GON_WALK_ANIMATION.groundSpeed!).toBeLessThan(
        GEON_WALK_ANIMATION.groundSpeed!,
      );
      expect(SON_WALK_ANIMATION.groundSpeed!).toBeGreaterThan(
        GEON_WALK_ANIMATION.groundSpeed!,
      );
      expect(SON_WALK_ANIMATION.groundSpeed!).toBeGreaterThan(
        LI_WALK_ANIMATION.groundSpeed!,
      );
    });

    it("should have different run speeds reflecting stance philosophy", () => {
      // Jin (Thunder) and Li (Fire) should be fastest
      // Gon (Earth) and Gan (Mountain) should be slowest (by ground speed)
      expect(GON_RUN_ANIMATION.groundSpeed!).toBeLessThan(
        LI_RUN_ANIMATION.groundSpeed!,
      );
      expect(GAN_RUN_ANIMATION.groundSpeed!).toBeLessThan(
        JIN_RUN_ANIMATION.groundSpeed!,
      );
    });
  });

  describe("Stance-specific characteristics", () => {
    describe("Geon (Heaven) - Direct, Powerful", () => {
      it("should have aggressive forward lean in walk", () => {
        // Check pelvis rotation shows forward lean
        const firstKeyframe = GEON_WALK_ANIMATION.keyframes[0];
        const pelvisRot = firstKeyframe.boneRotations.get(BoneName.PELVIS);
        expect(pelvisRot).toBeDefined();
        // Positive X rotation indicates forward lean
        if (!pelvisRot) return;
        expect(pelvisRot.x).toBeGreaterThan(0);
      });
    });

    describe("Tae (Lake) - Fluid, Adaptive", () => {
      it("should have cat-like smooth walk", () => {
        expect(TAE_WALK_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(3);
        // Tae walk should have ease-in-out timing for smoothness
      });
    });

    describe("Li (Fire) - Quick, Precise", () => {
      it("should have the quickest walk cadence (shortest stride time)", () => {
        // Li's identity is rapid, precise steps: shortest stride duration
        // (highest cadence) even though Son's longer stride wins on raw
        // ground speed via the 1.25× stance modifier.
        const walkDurations = [
          GEON_WALK_ANIMATION.duration,
          TAE_WALK_ANIMATION.duration,
          LI_WALK_ANIMATION.duration,
          JIN_WALK_ANIMATION.duration,
          SON_WALK_ANIMATION.duration,
          GAM_WALK_ANIMATION.duration,
          GAN_WALK_ANIMATION.duration,
          GON_WALK_ANIMATION.duration,
        ];
        const minDuration = Math.min(...walkDurations);
        expect(LI_WALK_ANIMATION.duration).toBe(minDuration);
      });
    });

    describe("Jin (Thunder) - Explosive", () => {
      it("should have powerful stride in run", () => {
        const firstKeyframe = JIN_RUN_ANIMATION.keyframes[0];
        const pelvisRot = firstKeyframe.boneRotations.get(BoneName.PELVIS);
        expect(pelvisRot).toBeDefined();
        // Jin should have aggressive forward lean
        if (!pelvisRot) return;
        expect(pelvisRot.x).toBeGreaterThan(0.1);
      });
    });

    describe("Son (Wind) - Flowing", () => {
      it("should have smooth, continuous motion", () => {
        expect(SON_WALK_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(3);
        // Wind-fast but smooth: brisk 2.25 m/s stride (1.25× stance speed)
        // still authored over multiple keyframes.
        expect(SON_WALK_ANIMATION.groundSpeed!).toBeGreaterThan(2.0);
      });
    });

    describe("Gam (Water) - Adaptive", () => {
      it("should have lateral movement in walk", () => {
        const firstKeyframe = GAM_WALK_ANIMATION.keyframes[0];
        const pelvisRot = firstKeyframe.boneRotations.get(BoneName.PELVIS);
        expect(pelvisRot).toBeDefined();
        // Gam should have some lateral tilt (Z rotation)
        if (!pelvisRot) return;
        expect(Math.abs(pelvisRot.z)).toBeGreaterThan(0);
      });
    });

    describe("Gan (Mountain) - Stable, Grounded", () => {
      it("should have defensive posture in walk", () => {
        const firstKeyframe = GAN_WALK_ANIMATION.keyframes[0];
        // Check for lowered pelvis (lower center of gravity)
        const pelvisPos = firstKeyframe.bonePositions.get(BoneName.PELVIS);
        expect(pelvisPos).toBeDefined();
        if (!pelvisPos) return;
        expect(pelvisPos.y).toBeLessThanOrEqual(0); // Y position at or below origin
      });
    });

    describe("Gon (Earth) - Heavy, Rooted", () => {
      it("should have slowest, heaviest walk", () => {
        const walkDurations = [
          GEON_WALK_ANIMATION.duration,
          TAE_WALK_ANIMATION.duration,
          LI_WALK_ANIMATION.duration,
          JIN_WALK_ANIMATION.duration,
          SON_WALK_ANIMATION.duration,
          GAM_WALK_ANIMATION.duration,
          GAN_WALK_ANIMATION.duration,
          GON_WALK_ANIMATION.duration,
        ];
        const maxDuration = Math.max(...walkDurations);
        expect(GON_WALK_ANIMATION.duration).toBe(maxDuration);
      });

      it("should have lowest pelvis position in walk", () => {
        const firstKeyframe = GON_WALK_ANIMATION.keyframes[0];
        const pelvisPos = firstKeyframe.bonePositions.get(BoneName.PELVIS);
        expect(pelvisPos).toBeDefined();
        // Gon should have the lowest stance
        if (!pelvisPos) return;
        expect(pelvisPos.y).toBeLessThan(0);
      });
    });
  });

  describe("IK half-stride geometry and mirror stitch continuity", () => {
    const allWalks = [
      GEON_WALK_ANIMATION,
      TAE_WALK_ANIMATION,
      LI_WALK_ANIMATION,
      JIN_WALK_ANIMATION,
      SON_WALK_ANIMATION,
      GAM_WALK_ANIMATION,
      GAN_WALK_ANIMATION,
      GON_WALK_ANIMATION,
    ];

    it.each(allWalks)(
      "$name is a single half-stride ending on opposite-foot lead for loopWalk mirror stitching",
      (walk) => {
        expect(walk.loop).toBe(false);
        expect(walk.keyframes.length).toBeGreaterThanOrEqual(3);
        const rig = createHumanoidRig();
        const pb = new SkeletalPosePlayback(rig);
        const pose = prepareSkeletalPose(walk);
        const footL = rig.bones.get(BoneName.FOOT_L)!;
        const footR = rig.bones.get(BoneName.FOOT_R)!;

        pb.apply(pose, 0, 1);
        const l0 = getBoneWorldPosition(footL);
        const r0 = getBoneWorldPosition(footR);
        expect(l0.z - r0.z).toBeGreaterThan(0.2);

        pb.apply(pose, walk.duration, 1);
        const l1 = getBoneWorldPosition(footL);
        const r1 = getBoneWorldPosition(footR);
        expect(r1.z - l1.z).toBeGreaterThan(0.2);
        expect(l1.z).toBeCloseTo(r0.z, 2);
        expect(r1.z).toBeCloseTo(l0.z, 2);

        const mirrored = applyLaterality(walk, "left");
        const rigMir = createHumanoidRig();
        const pbMir = new SkeletalPosePlayback(rigMir);
        pbMir.apply(prepareSkeletalPose(mirrored), 0, 1);
        const ml1 = getBoneWorldPosition(rigMir.bones.get(BoneName.FOOT_L)!);
        const mr1 = getBoneWorldPosition(rigMir.bones.get(BoneName.FOOT_R)!);
        expect(l1.distanceTo(ml1)).toBeLessThan(0.02);
        expect(r1.distanceTo(mr1)).toBeLessThan(0.02);
      },
    );

    it.each(allWalks)(
      "$name stitched cycle (clip + mirrored clip via loopWalk pattern) has no foot teleport",
      (walk) => {
        const seam = 0.05;
        const oppositeStart = walk.duration + seam;
        const duration = oppositeStart * 2;
        const mirrored = applyLaterality(walk, "left");
        const cycle = {
          ...walk,
          loop: true,
          duration,
          keyframes: [
            ...walk.keyframes,
            ...mirrored.keyframes.map((k) => ({ ...k, time: k.time + oppositeStart })),
            { ...walk.keyframes[0], time: duration },
          ],
        };
        const rig = createHumanoidRig();
        const pb = new SkeletalPosePlayback(rig);
        const pose = prepareSkeletalPose(cycle);
        const footL = rig.bones.get(BoneName.FOOT_L)!;
        const footR = rig.bones.get(BoneName.FOOT_R)!;
        let prevL: Vector3 | null = null;
        let prevR: Vector3 | null = null;
        let maxMoveCm = 0;
        let seamL: Vector3 | null = null;
        let seamR: Vector3 | null = null;
        for (let t = 0; t <= duration + 1e-6; t += 0.01) {
          pb.apply(pose, t, 1);
          const l = getBoneWorldPosition(footL);
          const r = getBoneWorldPosition(footR);
          if (prevL && prevR) {
            maxMoveCm = Math.max(maxMoveCm, l.distanceTo(prevL) * 100, r.distanceTo(prevR) * 100);
          }
          // Capture either side of the mirror-stitch seam.
          if (t < oppositeStart && t + 0.01 >= oppositeStart) {
            seamL = l.clone();
            seamR = r.clone();
          }
          if (seamL && seamR && t >= oppositeStart && t < oppositeStart + 0.01) {
            expect(l.distanceTo(seamL)).toBeLessThan(0.03);
            expect(r.distanceTo(seamR)).toBeLessThan(0.03);
            seamL = seamR = null;
          }
          prevL = l.clone();
          prevR = r.clone();
        }
        // No teleport at the stitch (bound above) and no foot jump anywhere:
        // swing-foot peak speed at the recalibrated brisk walk (1.8 m/s,
        // 0.38 m stride) legitimately reaches ~5-6 cm per 10ms sample,
        // while full-stride teleports were ~14cm in one sample.
        expect(maxMoveCm).toBeLessThan(6.5);
      },
    );

    it("keeps the planted support boot sole grounded throughout the walk cycle on all 5 archetypes", () => {
      const point = new Vector3();
      const open = createInitialHandAnimationState(HandPoseType.OPEN);
      const archetypes = Object.values(PlayerArchetype);
      expect(archetypes.length).toBe(5);
      for (const registered of allWalks) {
        for (const arch of archetypes) {
          const attributes = getArchetypePhysicalAttributes(arch);
          const rig = createScaledHumanoidRig(attributes);
          // Production resolves the walk solved for this body, not the
          // default-geometry registered clip (see getDirectionalGait).
          const stance = registered.name.split("_")[1] as TrigramStance;
          const walk = getDirectionalGait(
            "walk",
            stance,
            "forward",
            getLegGeometryForAttributes(attributes),
          );
          const prep = prepareSkeletalPose(walk);
          const mesh = createFighterCostume(rig, arch, false);
          const pb = new SkeletalPosePlayback(rig);
          try {
            const footL = mesh.skeleton.getBoneByName(BoneName.FOOT_L)!;
            const footR = mesh.skeleton.getBoneByName(BoneName.FOOT_R)!;
            // Full gait cycle (two strides): at every sample SOME foot is
            // planted with its sole on the floor (never floating, never
            // sunk), and at the double-support instants (f = 0, 0.5, 1)
            // BOTH soles are grounded.
            for (let f = 0; f <= 1.001; f += 0.05) {
              pb.apply(prep, Math.min(walk.duration, f * walk.duration), 1);
              updateFighterCostume(mesh, rig, open, open);
              mesh.updateMatrixWorld(true);
              const soleL = getBootSupportHeight(footL, point);
              const soleR = getBootSupportHeight(footR, point);
              const supportSole = Math.min(soleL, soleR);
              expect(supportSole, `${walk.name} ${arch} support sole f=${f.toFixed(2)}`).toBeGreaterThanOrEqual(-0.03);
              expect(supportSole, `${walk.name} ${arch} support sole f=${f.toFixed(2)}`).toBeLessThanOrEqual(0.02);
              const doubleSupport =
                f < 0.03 || Math.abs(f - 0.5) < 0.03 || f >= 0.97;
              if (doubleSupport) {
                expect(soleL, `${walk.name} ${arch} left sole f=${f.toFixed(2)}`).toBeLessThanOrEqual(0.02);
                expect(soleR, `${walk.name} ${arch} right sole f=${f.toFixed(2)}`).toBeLessThanOrEqual(0.02);
              }
            }
          } finally {
            mesh.geometry.dispose();
            if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
            else mesh.material.dispose();
            mesh.skeleton.dispose();
          }
        }
      }
    });
  });
});
