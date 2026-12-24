import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { PlayerAnimation } from "@/types/player-visual";
import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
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

/** Positions of bones at a moment of a clip, relative to the body. */
const poseAt = (
  clip: SkeletalAnimation,
  time: number,
  bones: readonly BoneName[] = [...FEET, BoneName.HAND_L, BoneName.HAND_R],
): Vector3[] => {
  const rig = createHumanoidRig();
  new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(clip), time);
  return bones.map((name) => getBoneWorldPosition(rig.bones.get(name)!));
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

  it("keeps the feet planted in the stance during hand techniques", () => {
    for (const guard of GUARDS) {
      const clip = resolve("attack", guard, clipNamed("jab"));
      const home = poseAt(clip, 0, FEET);
      for (const t of [0.25, 0.5, 0.75]) {
        expect(drift(poseAt(clip, clip.duration * t, FEET), home)).toBeLessThan(0.08);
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

  it("pins the support foot of a grounded kick to the guard (뒷발 고정)", () => {
    // Geon right-lead: a right roundhouse kicks with the left foot planted.
    // Measured on a Musa-scaled rig — the proportions the IK solver is
    // calibrated for in production (the unscaled test rig inflates drift).
    const guard = GUARDS.find((g) => g.stance === TrigramStance.GEON && g.laterality === "right")!;
    const clip = resolve("attack", guard, clipNamed("roundhouse_kick"));
    const scaledPoseAt = (c: SkeletalAnimation, time: number, bones: readonly BoneName[]): Vector3[] => {
      const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
      new SkeletalPosePlayback(rig).apply(prepareSkeletalPose(c), time);
      return bones.map((name) => getBoneWorldPosition(rig.bones.get(name)!));
    };
    const support = scaledPoseAt(clip, 0, [BoneName.FOOT_L]);
    for (const t of [0.2, 0.4, 0.5, 0.6, 0.8]) {
      const [foot] = scaledPoseAt(clip, clip.duration * t, [BoneName.FOOT_L]);
      // Per-key IK pins the foot; between keys the slerped rotations arc a
      // few cm off the planted spot (unpinned, this foot wandered ~0.36 m).
      expect(foot.distanceTo(support[0]), `support foot at t=${t}`).toBeLessThan(0.08);
    }
    // The swinging foot still leaves the ground.
    const heights = [0.3, 0.4, 0.5, 0.6].flatMap((t) =>
      poseAt(clip, clip.duration * t, [BoneName.FOOT_R]).map((f) => f.y),
    );
    expect(Math.max(...heights)).toBeGreaterThan(0.3);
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
      getBoneWorldPosition(rig.bones.get(name)!).add(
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
    const spec = getStepSpec("footwork_circular_left")!;
    const travel = MOVE_DIRECTION_VECTORS.left;
    const chord = { x: travel.x * spec.distance, z: travel.z * spec.distance };
    const offset = (u: number) =>
      stepArcOffset(chord, { x: 0, z: 1 }, spec.arcAngle!, u);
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
    const feet = FEET.map((name) => getBoneWorldPosition(rig.bones.get(name)!));
    // Both feet stand on the ground of the taller body.
    feet.forEach((foot) => expect(foot.y).toBeLessThan(0.12));
  });
});
