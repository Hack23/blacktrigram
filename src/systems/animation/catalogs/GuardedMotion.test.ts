import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { PlayerAnimation } from "@/types/player-visual";
import { BoneName, type SkeletalAnimation, type SkeletalRig } from "@/types/skeletal";
import {
  getStanceStepRange,
  getStepSpec,
  MOVE_DIRECTION_VECTORS,
  STEP_SPECS,
  stepArcOffset,
  stepProgress,
  type MoveDirection,
} from "../../movement/StepMotion";
import { getArchetypePhysicalAttributes } from "@/data/archetypePhysicalAttributes";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import {
  createHumanoidRig,
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "../builders/SkeletonRig";
import { getAnimation } from "../core/AnimationRegistry";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "./StanceAttackAnimations";
import { TRIGRAM_STANCES_ORDER } from "../core/AnimationTransitions";
import { prepareSkeletalPose, SkeletalPosePlayback } from "../core/SkeletalPosePlayback";
import { PLAYER_PLAYBACK_CLIPS } from "./PlayerPlaybackClips";
import { loopWalk, mirrorClip, resolveGuardedClip, type GuardContext } from "./GuardedMotion";

const SIDES = ["left", "right"] as const;
const GUARDS = TRIGRAM_STANCES_ORDER.flatMap((stance) =>
  SIDES.map((laterality) => ({ stance, laterality })),
);
const FEET = [BoneName.FOOT_L, BoneName.FOOT_R] as const;
const ARM = BoneName.UPPER_ARM_R;

const clipNamed = (name: string): SkeletalAnimation => {
  const clip = getAnimation(name) ?? PLAYER_PLAYBACK_CLIPS.get(name);
  if (!clip) throw new Error(`Missing clip ${name}`);
  return clip;
};
const neutral = clipNamed("idle");
const resolve = (
  state: PlayerAnimation,
  guard: GuardContext,
  clip = neutral,
  holding = false,
): SkeletalAnimation => resolveGuardedClip(state, clip, guard, holding);

/** World position of a rig bone, failing loudly when the rig lacks it. */
const boneWorld = (rig: SkeletalRig, name: BoneName): Vector3 => {
  const bone = rig.bones.get(name);
  if (!bone) throw new Error(`rig missing bone ${name}`);
  return getBoneWorldPosition(bone);
};

/** Positions of bones at a moment of a clip, relative to the body. */
const poseAt = (
  clip: SkeletalAnimation,
  time: number,
  bones: readonly BoneName[] = [...FEET, BoneName.HAND_L, BoneName.HAND_R],
): Vector3[] => {
  const rig = createHumanoidRig();
  new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), time);
  return bones.map((name) => boneWorld(rig, name));
};
const drift = (a: Vector3[], b: Vector3[]): number =>
  Math.max(...a.map((point, i) => point.distanceTo(b[i])));

describe("resolveGuardedClip", () => {
  it.each(GUARDS)("stands in the $stance guard, $laterality lead", (guard) => {
    const idle = resolve("idle", guard);
    expect(resolve("stance_change", guard)).toBe(idle);
    expect(idle.loop).toBe(true);
    // Horse stances stand square; every other guard leads with one foot.
    const [left, right] = poseAt(idle, 0);
    if (guard.stance === TrigramStance.SON) {
      // 학다리서기 (Hakdari Seogi): the non-lead leg is raised/tucked, the
      // lead-side leg is the planted standing leg carrying all the weight.
      const [standing, raised] = guard.laterality === "right" ? [right, left] : [left, right];
      expect(standing.y).toBeLessThan(0.15);
      expect(raised.y).toBeGreaterThan(standing.y + 0.2);
      return;
    }
    const lead = guard.laterality === "right" ? right.z - left.z : left.z - right.z;
    expect(lead).toBeGreaterThan(-0.001);
  });

  it("gives every trigram its own guard", () => {
    const guards = TRIGRAM_STANCES_ORDER.map((stance) =>
      poseAt(resolve("idle", { stance, laterality: "right" }), 0),
    );
    guards.forEach((a, i) =>
      guards.slice(i + 1).forEach((b) => expect(drift(a, b)).toBeGreaterThan(0.02)),
    );
  });

  it.each(GUARDS)("starts and ends actions in the $stance guard, $laterality lead", (guard) => {
    const home = poseAt(resolve("idle", guard), 0);
    for (const [state, name] of [
      ["attack", "jab"],
      ["attack", "roundhouse_kick"],
      ["defend", "block"],
      ["hit", "hit"],
    ] as const) {
      const clip = resolve(state, guard, clipNamed(name));
      expect(drift(poseAt(clip, 0), home), `${name} start`).toBeLessThan(0.001);
      expect(drift(poseAt(clip, clip.duration), home), `${name} end`).toBeLessThan(0.001);
    }
  });

  it("keeps a full spin continuous through guard fitting", () => {
    const guard = GUARDS[1];
    const clip = resolve("attack", guard, clipNamed("jin_tornado_kick"));
    const home = resolve("idle", guard);
    const end = clip.keyframes.at(-1)!.boneRotations.get(BoneName.PELVIS)!;
    const previous = clip.keyframes.at(-2)!.boneRotations.get(BoneName.PELVIS)!;
    const homeYaw = home.keyframes[0].boneRotations.get(BoneName.PELVIS)!;
    const endQuaternion = new Quaternion().setFromEuler(end);
    const homeQuaternion = new Quaternion().setFromEuler(homeYaw);
    // 2π is the same rendered orientation, but not the same animation path.
    // The turn runs toward the back shoulder (the rear leg's side): negative yaw.
    expect(Math.abs(endQuaternion.dot(homeQuaternion))).toBeCloseTo(1, 6);
    const turn = Math.sign(end.y);
    expect(turn).toBe(-1);
    expect((end.y - previous.y) * turn).toBeGreaterThan(0);
    expect(Math.abs(end.y)).toBeGreaterThan(Math.PI * 1.5);
  });

  it("keeps the feet planted in the stance during hand techniques", () => {
    for (const guard of GUARDS) {
      const clip = resolve("attack", guard, clipNamed("jab"));
      const home = poseAt(clip, 0, FEET);
      // Son: assert grounding through windup/peak only — the final segment
      // intentionally settles back into the raised-leg guard.
      const fractions =
        guard.stance === TrigramStance.SON ? [0.25, 0.5] : [0.25, 0.5, 0.75];
      for (const t of fractions) {
        const feet = poseAt(clip, clip.duration * t, FEET);
        const label = `${guard.stance}@${t}`;
        if (guard.stance === TrigramStance.SON) {
          // Son's idle guard raises a leg (학다리서기 crane), but a strike is
          // thrown from two planted feet: the cocked leg grounds during the
          // windup and must then stay planted (no sliding, no crane in the
          // technique). The bookend drift to/from crane is intentional.
          expect(Math.max(...feet.map((f) => f.y)), label).toBeLessThan(0.15);
          expect(drift(feet, poseAt(clip, clip.duration * 0.5, FEET)), label).toBeLessThan(0.08);
        } else {
          expect(drift(feet, home), label).toBeLessThan(0.08);
        }
      }
    }
  });

  it("lets a kick leave the ground", () => {
    const clip = resolve("attack", GUARDS[1], clipNamed("roundhouse_kick"));
    const heights = [0.3, 0.4, 0.5, 0.6].flatMap((t) =>
      poseAt(clip, clip.duration * t, FEET).map((foot) => foot.y),
    );
    expect(Math.max(...heights)).toBeGreaterThan(0.4);
  });

  it("holds a raised block until it is released", () => {
    const guard = GUARDS[1];
    const block = clipNamed("block");
    const held = resolve("defend", guard, block, true);
    const full = resolve("defend", guard, block);
    expect(held.duration).toBeLessThan(full.duration);
    expect(drift(poseAt(held, held.duration), poseAt(resolve("idle", guard), 0))).toBeGreaterThan(0.05);
  });

  describe("walking", () => {
    it.each(["walk", "run"] as const)("%ss with the guard raised", (state) => {
      for (const guard of GUARDS) {
        const guardArm = resolve("idle", guard).keyframes[0].boneRotations.get(ARM);
        const clip = resolve(state, guard);
        expect(clip.loop).toBe(true);
        for (const key of clip.keyframes) {
          expect(key.boneRotations.get(ARM)).toEqual(guardArm);
        }
      }
    });

    it.each(["walk", "run"] as const)("%s starts its stride on the guard's own front foot", (state) => {
      // Right-lead guard: the right foot is the front foot and swings first;
      // left-lead guard: the left foot. This is the same lead the H-key shift
      // sets, so walking and running match the stance switch.
      for (const laterality of ["right", "left"] as const) {
        const clip = resolve(state, { stance: TrigramStance.GEON, laterality });
        const [left, right] = poseAt(clip, clip.duration * 0.25, FEET);
        const frontLead = laterality === "right" ? right.z - left.z : left.z - right.z;
        expect(frontLead, `${state} ${laterality}-lead first stride`).toBeGreaterThan(0.2);
      }
    });

    it("swings the legs differently for every direction", () => {
      const strides = (["forward", "back", "left", "right"] as const).map((moveDirection) => {
        const clip = resolve("walk", { ...GUARDS[1], moveDirection });
        return poseAt(clip, clip.duration * 0.2, FEET);
      });
      strides.forEach((a, i) =>
        strides.slice(i + 1).forEach((b) => expect(drift(a, b)).toBeGreaterThan(0.01)),
      );
    });
  });

  describe("steps", () => {
    const DIRECTIONS = Object.keys(MOVE_DIRECTION_VECTORS) as MoveDirection[];

    it.each(Object.keys(STEP_SPECS) as PlayerAnimation[])(
      "%s leaves from and lands in every guard",
      (state) => {
        for (const guard of GUARDS) {
          const home = poseAt(resolve("idle", guard), 0);
          const step = resolve(state, guard);
          expect(drift(poseAt(step, 0), home)).toBeLessThan(0.005);
          expect(drift(poseAt(step, step.duration), home)).toBeLessThan(0.005);
        }
      },
    );

    it.each(DIRECTIONS)("never slides a planted foot when stepping %s", (moveDirection) => {
      const spec = getStepSpec("step_forward")!;
      const travel = MOVE_DIRECTION_VECTORS[moveDirection];
      for (const guard of GUARDS) {
        const clip = resolve("step_forward", { ...guard, moveDirection });
        const samples = Array.from({ length: 11 }, (_, i) => {
          const t = i / 10;
          const covered =
            stepProgress(t) * spec.distance * getStanceStepRange(guard.stance);
          return poseAt(clip, clip.duration * t, FEET).map((foot) =>
            foot.add(new Vector3(travel.x * covered, 0, travel.z * covered)),
          );
        });
        const steps = samples.slice(1).map((feet, i) =>
          feet.map((foot, side) => {
            const before = samples[i][side];
            return Math.hypot(foot.x - before.x, foot.z - before.z);
          }),
        );
        // One foot supports the body while the other one travels.
        steps.forEach((moved, i) => {
          if (i < 3 || i > 6) expect(Math.min(...moved)).toBeLessThan(0.006);
        });
      }
    });
  });

  it("switches sides from one lead into the other", () => {
    const { stance } = GUARDS[0];
    const clip = resolve("stance_side_switch", { stance, laterality: "left" });
    const right = poseAt(resolve("idle", { stance, laterality: "right" }), 0);
    const left = poseAt(resolve("idle", { stance, laterality: "left" }), 0);
    expect(drift(poseAt(clip, 0), right)).toBeLessThan(0.001);
    expect(drift(poseAt(clip, clip.duration), left)).toBeLessThan(0.001);
  });

  it("leaves falls alone and rises back into the guard", () => {
    const guard = GUARDS[0];
    const clip = clipNamed("jab");
    expect(resolve("fall_backward", guard, clip)).toBe(clip);
    expect(resolve("death", guard, clip)).toBe(mirrorClip(clip));
    const home = poseAt(resolve("idle", guard), 0);
    const rising = resolve("recovery_normal" as PlayerAnimation, guard, clip);
    expect(drift(poseAt(rising, rising.duration), home)).toBeLessThan(0.001);
    const turn = resolve("turn_left", guard, clip);
    expect(drift(poseAt(turn, turn.duration), home)).toBeLessThan(0.001);
  });

  it("drives the body forward into a forward kick", () => {
    // A rear-leg roundhouse carries the hips toward the target so the kick
    // lands in front, not just a leg swing from the spot.
    const guard = GUARDS.find((g) => g.stance === TrigramStance.GEON && g.laterality === "right");
    if (!guard) throw new Error("missing Geon right guard fixture");
    const clip = resolve("attack", guard, clipNamed("roundhouse_kick"));
    const hipZ = (time: number): number => {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
      new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), time);
      return boneWorld(rig, BoneName.HIP_L).z;
    };
    const start = hipZ(0);
    const forwardest = Math.max(...clip.keyframes.map((kf) => hipZ(kf.time)));
    expect(forwardest - start, "hip travel into the strike").toBeGreaterThan(0.15);
  });

  it("pivots a back kick on its planted foot without sliding or lifting it", () => {
    // 뒤차기 turns the fighter 180° over the front (planted) foot. The foot
    // must keep its heel on the floor and its place: a sliding or lifting
    // support is the bug the guard-fit pin exists to prevent.
    const guard = GUARDS.find((g) => g.stance === TrigramStance.JIN && g.laterality === "right");
    if (!guard) throw new Error("missing Jin right guard fixture");
    const clip = resolve("attack", guard, CANONICAL_TECHNIQUE_ID_ANIMATIONS.get("jin_back_kick")!);
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const pose = prepareSkeletalPose(clip);
    const playback = new SkeletalPosePlayback(rig);
    const planted: Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
      playback.apply(pose, (clip.duration * i) / 30);
      planted.push(boneWorld(rig, BoneName.FOOT_R));
    }
    const rest = planted[0]!;
    planted.forEach((foot, i) => {
      expect(foot.y, `support foot lift at sample ${i}`).toBeLessThan(rest.y + 0.05);
      expect(foot.distanceTo(rest), `support foot slide at sample ${i}`).toBeLessThan(0.1);
    });
  });

  it("pins the support foot of a grounded kick to the guard (앞발 고정)", () => {
    // Geon right-lead: a roundhouse kicks with the rear (left) foot while the
    // front (right) foot is planted.
    // Measured on a Musa-scaled rig — the proportions the IK solver is
    // calibrated for in production (the unscaled test rig inflates drift).
    const guard = GUARDS.find((g) => g.stance === TrigramStance.GEON && g.laterality === "right");
    if (!guard) throw new Error("missing Geon right guard fixture");
    const clip = resolve("attack", guard, clipNamed("roundhouse_kick"));
    const scaledPoseAt = (c: SkeletalAnimation, time: number, bones: readonly BoneName[]): Vector3[] => {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
      new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(c), time);
      return bones.map((name) => boneWorld(rig, name));
    };
    const support = scaledPoseAt(clip, 0, [BoneName.FOOT_R]);
    // At the authored keyframes the IK pin is exact: every middle keyframe
    // solves the support foot onto the same guard target.
    const pinnedKeys = clip.keyframes.slice(1, -1).map((kf) => kf.time);
    const pinnedFeet = pinnedKeys.map(
      (time) => scaledPoseAt(clip, time, [BoneName.FOOT_R])[0],
    );
    for (const foot of pinnedFeet) {
      expect(foot.distanceTo(pinnedFeet[0]), "support foot at pinned keys").toBeLessThan(0.02);
    }
    for (const t of [0.2, 0.4, 0.5, 0.6, 0.8]) {
      const [foot] = scaledPoseAt(clip, clip.duration * t, [BoneName.FOOT_R]);
      // Between keys the slerped rotations arc off the planted spot
      // (unpinned, this foot wandered ~0.36 m). Pelvis anchoring to the
      // guard's own height deepened the arc slightly; 0.13 m is within the
      // ankle-origin travel of a pivoting support foot (축발회전 ~0.12 m).
      expect(foot.distanceTo(support[0]), `support foot at t=${t}`).toBeLessThan(0.13);
    }
    // The swinging (rear) foot still leaves the ground.
    const heights = [0.3, 0.4, 0.5, 0.6].flatMap((t) =>
      poseAt(clip, clip.duration * t, [BoneName.FOOT_L]).map((f) => f.y),
    );
    expect(Math.max(...heights)).toBeGreaterThan(0.3);
  });

  it("pins the support foot of a back kick (뒤차기) through the half-turn", () => {
    // Regression: planted-foot travel during the pivot (0.33 m) read as a
    // step, which disabled the pin and let the front foot slide ~0.27 m and
    // lift ~0.25 m. The support is the front (right) foot; the rear (left)
    // foot delivers the kick after a half turn on the ball of that foot.
    for (const stance of [TrigramStance.JIN, TrigramStance.GEON]) {
      const guard = GUARDS.find((g) => g.stance === stance && g.laterality === "right");
      if (!guard) throw new Error(`missing ${stance} right guard fixture`);
      const clip = resolve("attack", guard, clipNamed("jin_back_kick"));
      const footAt = (time: number): Vector3 => {
        const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
        new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), time);
        return boneWorld(rig, BoneName.FOOT_R);
      };
      const planted = footAt(0);
      for (const t of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
        const foot = footAt(clip.duration * t);
        expect(foot.distanceTo(planted), `${stance} support skid at t=${t}`).toBeLessThan(0.13);
        expect(foot.y - planted.y, `${stance} support lift at t=${t}`).toBeLessThan(0.06);
      }
    }
  });

  it("anchors hand techniques in the stance's own pelvis height", () => {
    // 같은 잽 (jab)라도 진 Jin 주춤서기 (deep horse)에서는 낮게, 간 Gan
    // 모아서기 (closed ready)에서는 훨씬 높게 발사되어야 한다.
    const pelvisY = (stance: TrigramStance) => {
      const clip = resolve("attack", { stance, laterality: "right" }, clipNamed("jab"));
      return Math.min(
        ...[0.25, 0.5, 0.75].map(
          (t) => poseAt(clip, clip.duration * t, [BoneName.PELVIS])[0].y,
        ),
      );
    };
    const jin = pelvisY(TrigramStance.JIN);
    const gan = pelvisY(TrigramStance.GAN);
    const geon = pelvisY(TrigramStance.GEON);
    expect(jin).toBeLessThan(geon - 0.08);
    expect(geon).toBeLessThan(gan);
  });

  it("reuses fitted clips", () => {
    const guard = GUARDS[2];
    for (const state of ["walk", "step_left", "stance_side_switch"] as const) {
      expect(resolve(state, guard)).toBe(resolve(state, guard));
    }
    const jab = clipNamed("jab");
    expect(resolve("attack", guard, jab)).toBe(resolve("attack", guard, jab));
  });
});

describe("clip helpers", () => {
  it("mirrors back to the original clip", () => {
    expect(mirrorClip(mirrorClip(neutral))).toBe(neutral);
  });

  it("loops a single stride by alternating the lead", () => {
    const stride: SkeletalAnimation = { ...clipNamed("jab"), loop: false };
    const cycle = loopWalk(stride);
    expect(cycle.loop).toBe(true);
    expect(cycle.duration).toBeGreaterThan(stride.duration * 2);
    expect(loopWalk(stride)).toBe(cycle);
    expect(loopWalk(cycle)).toBe(cycle);
  });
});

describe("arc steps and per-archetype solving", () => {
  /**
   * World foot positions: clip feet plus the body travel the tracker owns.
   * Probed on the scaled Musa rig the clip rotations were solved for (the
   * unscaled probe rig compresses foot targets toward the pelvis).
   */
  const worldFeetAt = (
    clip: SkeletalAnimation,
    t: number,
    offset: (u: number) => { x: number; z: number },
  ): Vector3[] => {
    const rig = createScaledHumanoidRig(
      getArchetypePhysicalAttributes(PlayerArchetype.MUSA),
    );
    new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), clip.duration * t);
    const body = offset(stepProgress(t));
    return FEET.map((name) =>
      boneWorld(rig, name).add(
        new Vector3(body.x, 0, body.z),
      ),
    );
  };

  it("bows circular steps toward the opponent in the world", () => {
    const guard: GuardContext = {
      stance: TrigramStance.GEON,
      laterality: "right",
      moveDirection: "left",
    };
    const clip = resolve("footwork_circular_left", guard);
    const spec = getStepSpec("footwork_circular_left");
    if (!spec || spec.arcAngle === undefined) {
      throw new Error("circular step spec must define arcAngle");
    }
    const arcAngle = spec.arcAngle;
    const travel = MOVE_DIRECTION_VECTORS.left;
    const chord = { x: travel.x * spec.distance, z: travel.z * spec.distance };
    const offset = (u: number) =>
      stepArcOffset(chord, { x: 0, z: 1 }, arcAngle, u);
    const start = worldFeetAt(clip, 0, offset);
    // The leading (left) foot's world path bows forward (+Z, toward the
    // opponent) instead of running straight along -X.
    let maxBow = 0;
    for (let t = 0.15; t <= 0.55; t += 0.05) {
      const feet = worldFeetAt(clip, t, offset);
      maxBow = Math.max(maxBow, feet[0].z - start[0].z);
      expect(feet[0].x).toBeLessThan(start[0].x + 0.001);
    }
    expect(maxBow).toBeGreaterThan(0.015);
  });

  it("travels further from light stances than from deep ones", () => {
    const travelOf = (stance: TrigramStance): number => {
      const guard: GuardContext = { stance, laterality: "right" };
      const clip = resolve("step_forward", guard);
      const spec = getStepSpec("step_forward")!;
      const travel = MOVE_DIRECTION_VECTORS.forward;
      const distance = spec.distance * getStanceStepRange(stance);
      const offset = (u: number) => ({
        x: travel.x * distance * u,
        z: travel.z * distance * u,
      });
      const start = worldFeetAt(clip, 0, offset);
      const end = worldFeetAt(clip, 1, offset);
      return Math.max(...end.map((foot, i) => foot.distanceTo(start[i])));
    };
    expect(travelOf(TrigramStance.LI)).toBeCloseTo(0.33, 1);
    expect(travelOf(TrigramStance.GEON)).toBeCloseTo(0.3, 1);
    expect(travelOf(TrigramStance.GON)).toBeCloseTo(0.225, 1);
  });

  it("solves step legs for the archetype body when geometry is given", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.AMSALJA);
    const geometry = getLegGeometryForAttributes(attributes);
    const guard: GuardContext = {
      stance: TrigramStance.GEON,
      laterality: "right",
      legGeometry: geometry,
    };
    const clip = resolve("step_forward", guard);
    const rig = createScaledHumanoidRig(attributes);
    new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), 0);
    const feet = FEET.map((name) => boneWorld(rig, name));
    // Both feet stand on the ground of the taller body.
    feet.forEach((foot) => expect(foot.y).toBeLessThan(0.12));
  });
});

describe("authentic Korean footwork mechanics", () => {
  const guard: GuardContext = {
    stance: TrigramStance.GEON,
    laterality: "right",
  };
  const rig = createScaledHumanoidRig(
    getArchetypePhysicalAttributes(PlayerArchetype.MUSA),
  );
  const playback = new SkeletalPosePlayback(rig);

  /** World foot positions with the body travel the StepMotionTracker applies. */
  const feetWorld = (
    clip: SkeletalAnimation,
    t: number,
    offset: (u: number) => { x: number; z: number } = () => ({ x: 0, z: 0 }),
  ): Vector3[] => {
    playback.apply(prepareSkeletalPose(clip), clip.duration * t);
    const body = offset(stepProgress(t));
    return FEET.map((name) =>
      boneWorld(rig, name).add(
        new Vector3(body.x, 0, body.z),
      ),
    );
  };

  const travelOffset = (state: PlayerAnimation, direction: MoveDirection) => {
    const spec = getStepSpec(state)!;
    const travel = MOVE_DIRECTION_VECTORS[direction];
    const distance = spec.distance * getStanceStepRange(guard.stance);
    return (u: number): { x: number; z: number } => {
      if (spec.arcAngle) {
        const chord = { x: travel.x * distance, z: travel.z * distance };
        let bulge = { x: -travel.z, z: travel.x };
        if (bulge.z < 0) bulge = { x: -bulge.x, z: -bulge.z };
        return stepArcOffset(chord, bulge, spec.arcAngle, u);
      }
      return { x: travel.x * distance * u, z: travel.z * distance * u };
    };
  };

  const anklePitch = (clip: SkeletalAnimation, foot: BoneName, t: number): number => {
    playback.apply(prepareSkeletalPose(clip), clip.duration * t);
    return rig.bones.get(foot)!.rotation.x;
  };

  const yawOf = (clip: SkeletalAnimation, bone: BoneName, t: number): number => {
    playback.apply(prepareSkeletalPose(clip), clip.duration * t);
    return rig.bones.get(bone)!.rotation.y;
  };

  it.each([
    ["footwork_slide_forward", "forward"],
    ["footwork_slide_back", "back"],
    ["footwork_slide_left", "left"],
    ["footwork_slide_right", "right"],
  ] as const)(
    "%s glides both feet together (미끄럼보) without alternating foot lift",
    (state, direction) => {
      const clip = resolve(state, guard);
      const offset = travelOffset(state, direction);
      const start = feetWorld(clip, 0, offset);
      for (const t of [0.2, 0.4, 0.6, 0.8]) {
        const feet = feetWorld(clip, t, offset);
        const shifts = feet.map((foot, i) =>
          Math.hypot(foot.x - start[i].x, foot.z - start[i].z),
        );
        // Both feet travel together with the body; neither stays planted.
        expect(Math.abs(shifts[0] - shifts[1])).toBeLessThan(0.02);
        expect(shifts[0]).toBeGreaterThan(0.02);
        // Ball-of-foot glide, never a lifted marching step.
        expect(Math.max(...feet.map((foot, i) => foot.y - start[i].y))).toBeLessThan(0.015);
      }
    },
  );

  it("steps forward lead-foot-first with a heel strike (디딤발·뒤꿈치 착지)", () => {
    const state: PlayerAnimation = "step_forward";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "forward");
    const start = feetWorld(clip, 0, offset);
    const early = feetWorld(clip, 0.2, offset);
    // Right foot leads in this guard; left foot is the planted support (축발).
    expect(early[0].distanceTo(start[0])).toBeLessThan(0.01);
    expect(early[1].z).toBeGreaterThan(start[1].z + 0.02);

    let maxLift = 0;
    let maxPitch = 0;
    const guardPitch = anklePitch(clip, BoneName.FOOT_R, 0);
    for (let t = 0.05; t <= 0.65; t += 0.05) {
      const feet = feetWorld(clip, t, offset);
      maxLift = Math.max(maxLift, feet[1].y - start[1].y);
      maxPitch = Math.max(maxPitch, anklePitch(clip, BoneName.FOOT_R, t) - guardPitch);
    }
    expect(maxLift).toBeGreaterThan(0.03);
    expect(maxPitch).toBeGreaterThan(0.05);
  });

  it("retreats rear-foot-first with a ball-of-foot touchdown (후진보법)", () => {
    const state: PlayerAnimation = "step_back";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "back");
    const start = feetWorld(clip, 0, offset);
    const early = feetWorld(clip, 0.2, offset);
    // Left foot is the rear foot; right foot stays planted facing the opponent.
    expect(early[1].distanceTo(start[1])).toBeLessThan(0.01);
    expect(early[0].z).toBeLessThan(start[0].z - 0.02);

    let minPitch = 0;
    const guardPitch = anklePitch(clip, BoneName.FOOT_L, 0);
    for (let t = 0.05; t <= 0.65; t += 0.05) {
      minPitch = Math.min(minPitch, anklePitch(clip, BoneName.FOOT_L, t) - guardPitch);
    }
    expect(minPitch).toBeLessThan(-0.04);
  });

  it("steps laterally with the near-side foot without crossing the feet", () => {
    const state: PlayerAnimation = "step_left";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "left");
    const start = feetWorld(clip, 0, offset);
    const early = feetWorld(clip, 0.2, offset);
    expect(early[1].distanceTo(start[1])).toBeLessThan(0.01);
    expect(early[0].x).toBeLessThan(start[0].x - 0.02);
    for (let t = 0; t <= 1; t += 0.1) {
      const [left, right] = feetWorld(clip, t, offset);
      expect(left.x).toBeLessThan(right.x);
    }
  });

  it("circles on the pivot foot with hip turn and ball rotation (원형보·축발)", () => {
    const state: PlayerAnimation = "footwork_circular_left";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "left");
    const start = feetWorld(clip, 0, offset);
    let pivotDrift = 0;
    let sweepBow = 0;
    let hipTurn = 0;
    let pivotYaw = 0;
    const basePelvisYaw = yawOf(clip, BoneName.PELVIS, 0);
    const baseFootYaw = yawOf(clip, BoneName.FOOT_R, 0);
    for (let t = 0.05; t <= 0.6; t += 0.05) {
      const [left, right] = feetWorld(clip, t, offset);
      pivotDrift = Math.max(pivotDrift, right.distanceTo(start[1]));
      sweepBow = Math.max(sweepBow, left.z - start[0].z);
      hipTurn = Math.max(hipTurn, Math.abs(yawOf(clip, BoneName.PELVIS, t) - basePelvisYaw));
      pivotYaw = Math.max(pivotYaw, Math.abs(yawOf(clip, BoneName.FOOT_R, t) - baseFootYaw));
    }
    expect(sweepBow).toBeGreaterThan(0.015);
    expect(pivotDrift).toBeLessThan(0.06);
    expect(hipTurn).toBeGreaterThan(0.08);
    expect(pivotYaw).toBeGreaterThan(0.12);
  });

  it("anchors the pivot foot while sweeping the other foot around (축족회전)", () => {
    const state: PlayerAnimation = "footwork_pivot_left";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "left");
    const start = feetWorld(clip, 0, offset);
    let pivotDrift = 0;
    let sweepTravel = 0;
    let hipTurn = 0;
    const basePelvisYaw = yawOf(clip, BoneName.PELVIS, 0);
    for (let t = 0.05; t <= 0.65; t += 0.05) {
      const [left, right] = feetWorld(clip, t, offset);
      pivotDrift = Math.max(pivotDrift, right.distanceTo(start[1]));
      sweepTravel = Math.max(sweepTravel, left.distanceTo(start[0]));
      hipTurn = Math.max(hipTurn, Math.abs(yawOf(clip, BoneName.PELVIS, t) - basePelvisYaw));
    }
    expect(pivotDrift).toBeLessThan(0.04);
    expect(sweepTravel).toBeGreaterThan(0.12);
    expect(hipTurn).toBeGreaterThan(0.1);
  });

  it("makes a low, short shuffle adjustment with lead foot first (섞음보)", () => {
    const state: PlayerAnimation = "footwork_shuffle";
    const clip = resolve(state, guard);
    const offset = travelOffset(state, "forward");
    const start = feetWorld(clip, 0, offset);
    const early = feetWorld(clip, 0.2, offset);
    expect(early[1].z).toBeGreaterThan(start[1].z + 0.01);
    expect(early[0].distanceTo(start[0])).toBeLessThan(0.01);
    let maxLift = 0;
    for (let t = 0.05; t <= 0.95; t += 0.05) {
      const feet = feetWorld(clip, t, offset);
      maxLift = Math.max(maxLift, ...feet.map((foot, i) => foot.y - start[i].y));
    }
    expect(maxLift).toBeLessThan(0.025);
    const end = feetWorld(clip, 1, offset);
    expect(Math.max(...end.map((foot, i) => foot.distanceTo(start[i])))).toBeCloseTo(0.15, 1);
  });

  it("counter-rotates the spine against the hips while keeping hands in guard", () => {
    const guardHands = poseAt(resolve("idle", guard), 0, [BoneName.HAND_L, BoneName.HAND_R]);
    for (const state of [
      "step_forward",
      "footwork_circular_left",
      "footwork_pivot_right",
    ] as const) {
      const clip = resolve(state, guard);
      let hipDelta = 0;
      let spineCounter = 0;
      for (let t = 0.1; t <= 0.9; t += 0.05) {
        const hips = yawOf(clip, BoneName.PELVIS, t) - yawOf(clip, BoneName.PELVIS, 0);
        const spine = yawOf(clip, BoneName.SPINE_LOWER, t) - yawOf(clip, BoneName.SPINE_LOWER, 0);
        hipDelta = Math.max(hipDelta, Math.abs(hips));
        if (Math.abs(hips) > 0.01) spineCounter = Math.max(spineCounter, -Math.sign(hips) * spine);
        const hands = poseAt(clip, clip.duration * t, [BoneName.HAND_L, BoneName.HAND_R]);
        expect(drift(hands, guardHands)).toBeLessThan(0.08);
      }
      expect(hipDelta).toBeGreaterThan(0.02);
      expect(spineCounter).toBeGreaterThan(0.005);
    }
  });
});
