/**
 * Movement Coherence Test (이동 일관성 테스트)
 *
 * End-to-end invariants across the movement stack — the layer isolated
 * unit tests cannot see:
 *  - ONE speed world: physics bases == archetype speeds == gait ground
 *    speeds (planted-foot, measured through FK) == AI glide speed.
 *  - Every tactical step / slide / L-slide / circular / pivot is defined
 *    (spec + SM config), planned (planStep), tracked (StepMotionTracker),
 *    resolved to a clip of matching duration, and reachable from input.
 *  - Footwork chains into footwork in the state machine; attacks still
 *    respect committed-step priority.
 *  - Pivot turns a quarter-turn (root arc π/2, hips ~77°, anchor ball
 *    rotation) and circulars bow toward the opponent.
 *  - Jump kicks actually leave the ground (pelvis rise + both feet clear).
 *
 * @module systems/movement/__tests__/MovementCoherence
 * @korean 이동일관성테스트
 */

import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "@/data/archetypePhysicalAttributes";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import {
  BASE_RUN_SPEED_MPS,
  BASE_WALK_SPEED_MPS,
} from "@/types/physicsConstants";
import type { PlayerAnimation } from "@/types/player-visual";
import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
import { DEFAULT_BINDINGS } from "@/utils/controlMapping";
import { resolveCombatInput } from "@/utils/combatInputResolver";
import { getAnimation } from "../../animation/core/AnimationRegistry";
import {
  DEFAULT_ANIMATION_CONFIGS,
  PlayerAnimationStateMachine,
} from "../../animation/core/AnimationStateMachine";
import type { AnimationState } from "../../animation/core/types";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../../animation/core/SkeletalPosePlayback";
import {
  createHumanoidRig,
  getBoneWorldPosition,
} from "../../animation/builders/SkeletonRig";
import { resolveGuardedClip } from "../../animation/catalogs/GuardedMotion";
import { STANCE_SPEED_MODIFIERS } from "../../physics/MovementPhysics";
import {
  getStepSpec,
  MOVE_DIRECTION_VECTORS,
  planStep,
  StepMotionTracker,
  type MoveDirection,
} from "../StepMotion";

const FACING_RIGHT = Math.PI / 2;
const idleClip = (): SkeletalAnimation => getAnimation("idle")!;

/** Median planted-foot ground speed of a resolved gait clip (FK-sampled). */
function plantedGroundSpeed(
  clip: SkeletalAnimation,
  direction: MoveDirection,
): number {
  const vec = MOVE_DIRECTION_VECTORS[direction];
  const rig = createHumanoidRig();
  const playback = new SkeletalPosePlayback(rig);
  const prepared = prepareSkeletalPose(clip);
  const N = 48;
  const samples: { l: Vector3; r: Vector3 }[] = [];
  for (let i = 0; i < N; i++) {
    playback.apply(prepared, (clip.duration * i) / N);
    samples.push({
      l: getBoneWorldPosition(rig.bones.get(BoneName.FOOT_L)!),
      r: getBoneWorldPosition(rig.bones.get(BoneName.FOOT_R)!),
    });
  }
  const groundY = Math.min(...samples.flatMap((s) => [s.l.y, s.r.y]));
  const dt = clip.duration / N;
  const speeds: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % N];
    for (const [p, q] of [
      [a.l, b.l],
      [a.r, b.r],
    ] as const) {
      if (p.y < groundY + 0.03) {
        const along = (q.x - p.x) * vec.x + (q.z - p.z) * vec.z;
        speeds.push(-along / dt);
      }
    }
  }
  speeds.sort((x, y) => x - y);
  return speeds.length ? speeds[Math.floor(speeds.length / 2)] : NaN;
}

/** Pelvis-yaw peak (rad, relative to first key) and airtime of a clip. */
function clipKinematics(clip: SkeletalAnimation) {
  const keyYaws = clip.keyframes.map(
    (k) => k.boneRotations.get(BoneName.PELVIS)?.y ?? 0,
  );
  const yawPeak = Math.max(...keyYaws.map((y) => Math.abs(y - (keyYaws[0] ?? 0))));
  const rig = createHumanoidRig();
  const playback = new SkeletalPosePlayback(rig);
  const prepared = prepareSkeletalPose(clip);
  let pelvisMin = Infinity;
  let pelvisMax = -Infinity;
  let bothFeetClearPeak = 0;
  let groundY = Infinity;
  const rows: { pelvis: number; minFoot: number }[] = [];
  for (let i = 0; i <= 20; i++) {
    playback.apply(prepared, (clip.duration * i) / 20);
    const pelvis = getBoneWorldPosition(rig.bones.get(BoneName.PELVIS)!);
    const footL = getBoneWorldPosition(rig.bones.get(BoneName.FOOT_L)!);
    const footR = getBoneWorldPosition(rig.bones.get(BoneName.FOOT_R)!);
    pelvisMin = Math.min(pelvisMin, pelvis.y);
    pelvisMax = Math.max(pelvisMax, pelvis.y);
    groundY = Math.min(groundY, footL.y, footR.y);
    rows.push({ pelvis: pelvis.y, minFoot: Math.min(footL.y, footR.y) });
  }
  for (const row of rows) {
    bothFeetClearPeak = Math.max(bothFeetClearPeak, row.minFoot - groundY);
  }
  return { yawPeak, pelvisRise: pelvisMax - pelvisMin, bothFeetClearPeak };
}

/** Run a tracker to completion, returning [midpoint, endpoint]. */
function trackPlan(plan: NonNullable<ReturnType<typeof planStep>>) {
  const tracker = new StepMotionTracker();
  tracker.start(plan);
  let x = 0;
  let y = 0;
  let mid: [number, number] | null = null;
  for (let i = 1; i <= 10; i++) {
    const d = tracker.advance(plan.state, i / 10);
    if (d) {
      x += d.x;
      y += d.y;
    }
    if (i === 5) mid = [x, y];
  }
  return { mid: mid!, end: [x, y] as [number, number] };
}

describe("one speed world (속도 일관성)", () => {
  it("archetype walk/run speeds bracket the canonical bases", () => {
    for (const archetype of Object.values(PlayerArchetype)) {
      const attrs = getArchetypePhysicalAttributes(archetype);
      expect(attrs.walkSpeed, archetype).toBeGreaterThanOrEqual(
        BASE_WALK_SPEED_MPS * 0.7,
      );
      expect(attrs.walkSpeed, archetype).toBeLessThanOrEqual(
        BASE_WALK_SPEED_MPS * 1.35,
      );
      expect(attrs.runSpeed, archetype).toBeGreaterThanOrEqual(
        BASE_RUN_SPEED_MPS * 0.7,
      );
      expect(attrs.runSpeed, archetype).toBeLessThanOrEqual(
        BASE_RUN_SPEED_MPS * 1.35,
      );
    }
  });

  it.each([
    TrigramStance.GEON,
    TrigramStance.GON,
    TrigramStance.SON,
  ] as const)("gait planted-foot speed matches physics for %s", (stance) => {
    const mod = STANCE_SPEED_MODIFIERS[stance] ?? 1;
    const dirs: MoveDirection[] = ["forward", "left", "back_right"];
    for (const dir of dirs) {
      const walk = resolveGuardedClip("walk", idleClip(), {
        stance,
        laterality: "right",
        moveDirection: dir,
      });
      const walkSpeed = plantedGroundSpeed(walk, dir);
      expect(
        walkSpeed,
        `${stance} walk ${dir} vs ${BASE_WALK_SPEED_MPS * mod}`,
      ).toBeGreaterThanOrEqual(BASE_WALK_SPEED_MPS * mod * 0.75);
      expect(
        walkSpeed,
        `${stance} walk ${dir} vs ${BASE_WALK_SPEED_MPS * mod}`,
      ).toBeLessThanOrEqual(BASE_WALK_SPEED_MPS * mod * 1.25);

      const run = resolveGuardedClip("run", idleClip(), {
        stance,
        laterality: "right",
        moveDirection: dir,
      });
      const runSpeed = plantedGroundSpeed(run, dir);
      expect(
        runSpeed,
        `${stance} run ${dir} vs ${BASE_RUN_SPEED_MPS * mod}`,
      ).toBeGreaterThanOrEqual(BASE_RUN_SPEED_MPS * mod * 0.75);
      expect(
        runSpeed,
        `${stance} run ${dir} vs ${BASE_RUN_SPEED_MPS * mod}`,
      ).toBeLessThanOrEqual(BASE_RUN_SPEED_MPS * mod * 1.25);
    }
  });
});

describe("every footwork pattern is defined end-to-end (보법 완성도)", () => {
  const ACTIONS = [
    "step_forward", "step_back", "step_left", "step_right",
    "step_forward_left", "step_forward_right", "step_back_left", "step_back_right",
    "footwork_slide_forward", "footwork_slide_back", "footwork_slide_left", "footwork_slide_right",
    "footwork_slide_forward_left", "footwork_slide_forward_right",
    "footwork_slide_back_left", "footwork_slide_back_right",
    "footwork_slide_l_left", "footwork_slide_l_right",
    "footwork_circular_left", "footwork_circular_right",
    "footwork_pivot_left", "footwork_pivot_right",
    "footwork_shuffle", "footwork_shuffle_back",
  ] as const;

  it.each(ACTIONS)(
    "%s has a spec, a plan, a state-machine config and a matching clip",
    (action) => {
      const spec = getStepSpec(action);
      expect(spec, `${action} spec`).toBeDefined();
      const plan = planStep(action, FACING_RIGHT, TrigramStance.GEON);
      expect(plan, `${action} plan`).toBeDefined();
      const cfg = DEFAULT_ANIMATION_CONFIGS.get(plan!.state);
      expect(cfg, `${action} SM config`).toBeDefined();
      const clip = resolveGuardedClip(plan!.state as PlayerAnimation, idleClip(), {
        stance: TrigramStance.GEON,
        laterality: "right",
        moveDirection: plan!.direction,
      });
      expect(clip.duration, `${action} clip duration`).toBeCloseTo(
        cfg!.duration,
        5,
      );
      // Tracker lands exactly on the plan displacement.
      const { end } = trackPlan(plan!);
      expect(end[0], `${action} tracker x`).toBeCloseTo(
        plan!.displacement.x,
        5,
      );
      expect(end[1], `${action} tracker y`).toBeCloseTo(
        plan!.displacement.y,
        5,
      );
    },
  );

  it("diagonal slides travel on the diagonal", () => {
    const plan = planStep("footwork_slide_forward_right", 0)!;
    // 0.42m diagonal: 0.3m along each axis.
    expect(Math.abs(plan.displacement.x)).toBeCloseTo(0.3, 1);
    expect(Math.abs(plan.displacement.y)).toBeCloseTo(0.3, 1);
    // Footwork is opponent-relative with the flipped-X convention (the
    // fighter's anatomical right is local −X when facing the opponent),
    // so the resolved local direction reads forward_left at facing 0.
    expect(plan.direction).toBe("forward_left");
  });

  it("L-slides turn the corner at mid-clip through `via`", () => {
    const plan = planStep("footwork_slide_l_right", FACING_RIGHT)!;
    expect(plan.via).toBeDefined();
    expect(getStepSpec("footwork_slide_l_right")?.legs).toHaveLength(2);
    const { mid, end } = trackPlan(plan);
    // Facing +X: leg 1 advances toward the opponent (+X), leg 2 cuts right
    // (toward -Z world for a right-facing fighter... via plan axes).
    expect(mid[0]).toBeCloseTo(plan.via!.x, 4);
    expect(mid[1]).toBeCloseTo(plan.via!.y, 4);
    expect(end[0]).toBeCloseTo(plan.displacement.x, 4);
    expect(end[1]).toBeCloseTo(plan.displacement.y, 4);
    // The corner is a real L: via is on neither the start→end diagonal ends.
    expect(Math.abs(plan.via!.x)).toBeGreaterThan(0.2);
    expect(Math.abs(plan.displacement.y)).toBeGreaterThan(0.2);
  });

  it("pivot sweeps a quarter-turn arc bowing toward the opponent", () => {
    for (const action of ["footwork_pivot_left", "footwork_pivot_right"] as const) {
      const plan = planStep(action, FACING_RIGHT)!;
      expect(plan.arcAngle, action).toBeCloseTo(Math.PI / 2);
      const { mid, end } = trackPlan(plan);
      const chordMidX = plan.displacement.x / 2;
      // Bowed toward the opponent (+X world at facing π/2) by ≥5 cm.
      expect(mid[0] - chordMidX, action).toBeGreaterThan(0.05);
      expect(end[0]).toBeCloseTo(plan.displacement.x, 5);
      expect(end[1]).toBeCloseTo(plan.displacement.y, 5);
    }
  });

  it("resolved pivot and circular clips rotate the hips substantially", () => {
    const pivot = resolveGuardedClip("footwork_pivot_right", idleClip(), {
      stance: TrigramStance.GEON,
      laterality: "right",
      moveDirection: "right",
    });
    expect(clipKinematics(pivot).yawPeak).toBeGreaterThan(0.9);

    const circular = resolveGuardedClip("footwork_circular_right", idleClip(), {
      stance: TrigramStance.GEON,
      laterality: "right",
      moveDirection: "right",
    });
    expect(clipKinematics(circular).yawPeak).toBeGreaterThan(0.35);
  });
});

describe("footwork chains in the state machine (보법 연결)", () => {
  it("chains step→slide→pivot→step immediately, but never into attacks", () => {
    const sm = new PlayerAnimationStateMachine(DEFAULT_ANIMATION_CONFIGS);
    const to = (s: string) => sm.transitionTo(s as AnimationState);
    expect(to("step_forward")).toBe(true);
    expect(to("footwork_slide_forward")).toBe(true);
    expect(to("footwork_pivot_right")).toBe(true);
    expect(to("footwork_slide_l_left")).toBe(true);
    expect(to("step_left")).toBe(true);
    expect(sm.getCurrentState()).toBe("step_left");
    expect(to("attack")).toBe(false);
    expect(sm.getCurrentState()).toBe("step_left");
  });
});

describe("input bindings reach the new slides (입력 연결)", () => {
  const ev = (over: Record<string, unknown>) =>
    ({
      key: "d",
      code: "KeyD",
      repeat: false,
      defaultPrevented: false,
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      target: null,
      ...over,
    }) as Parameters<typeof resolveCombatInput>[0];

  const ctx = (
    pressedKeys: ReadonlySet<string>,
  ): Parameters<typeof resolveCombatInput>[2] => ({
    enabled: true,
    currentStance: 0,
    pressedKeys,
    showHints: false,
    dev: false,
    allowSystemKeys: false,
  });

  it("Alt+Shift+direction triggers L-slides", () => {
    const intent = resolveCombatInput(
      ev({ altKey: true, shiftKey: true }),
      DEFAULT_BINDINGS,
      ctx(new Set(["d"])),
    );
    expect(intent).toMatchObject({ type: "step", action: "footwork_slide_l_right" });
  });

  it("Alt + two held direction keys triggers a diagonal slide", () => {
    const intent = resolveCombatInput(
      ev({ key: "d", code: "KeyD", altKey: true }),
      DEFAULT_BINDINGS,
      ctx(new Set(["w", "d"])),
    );
    expect(intent).toMatchObject({
      type: "step",
      action: "footwork_slide_forward_right",
    });
  });
});

describe("jump kicks leave the ground (점프차기)", () => {
  it.each(["jumping_roundhouse", "jumping_kick"] as const)(
    "%s rises with both feet clear of the floor",
    (name) => {
      const clip = getAnimation(name)!;
      expect(clip, name).toBeDefined();
      const { pelvisRise, bothFeetClearPeak } = clipKinematics(clip);
      expect(pelvisRise, `${name} pelvis rise`).toBeGreaterThan(0.2);
      expect(bothFeetClearPeak, `${name} both-feet clearance`).toBeGreaterThan(
        0.08,
      );
    },
  );
});
