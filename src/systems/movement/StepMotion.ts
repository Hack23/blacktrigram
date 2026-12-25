/**
 * Step root motion: where a step goes and how far along it is.
 *
 * Input actions become a plan (state, world displacement, direction relative to
 * the fighter). The same progress curve drives both the world position and the
 * foot placement of the step clips, so a planted foot stays planted.
 *
 * @module systems/movement/StepMotion
 * @category Movement System
 * @korean 보법이동
 */

import { TrigramStance, type Position } from "@/types/common";
import type { PlayerAnimation } from "@/types/player-visual";
import { isPostureState } from "../animation/core/AnimationTransitions";
import { AnimationState } from "../animation/core/types";

/**
 * Direction in the fighter's own frame (forward = toward where they face).
 * "left" is the side of the rig's `*_L` bones.
 *
 * @korean 이동방향
 */
export type MoveDirection =
  | "forward"
  | "forward_left"
  | "forward_right"
  | "back"
  | "back_left"
  | "back_right"
  | "left"
  | "right";

/** Unit vector on the ground plane: x = lateral, z = depth. */
export interface GroundVector {
  readonly x: number;
  readonly z: number;
}

const DIAGONAL = Math.SQRT1_2;

/** Fighter-local unit vectors (forward +Z, left -X). @korean 방향벡터 */
export const MOVE_DIRECTION_VECTORS: Readonly<
  Record<MoveDirection, GroundVector>
> = {
  forward: { x: 0, z: 1 },
  forward_left: { x: -DIAGONAL, z: DIAGONAL },
  forward_right: { x: DIAGONAL, z: DIAGONAL },
  back: { x: 0, z: -1 },
  back_left: { x: -DIAGONAL, z: -DIAGONAL },
  back_right: { x: DIAGONAL, z: -DIAGONAL },
  left: { x: -1, z: 0 },
  right: { x: 1, z: 0 },
};

const MOVE_DIRECTIONS = Object.keys(MOVE_DIRECTION_VECTORS) as MoveDirection[];

/** How one kind of step moves the body. @korean 보법사양 */
export interface StepSpec {
  /** Direction used when the caller does not know the real one. */
  readonly direction: MoveDirection;
  /** Travel in meters. */
  readonly distance: number;
  /** Peak foot lift in meters; slides stay close to the ground. */
  readonly lift: number;
  /** Stamina cost of the step. */
  readonly stamina: number;
  /**
   * Root-path arc angle in radians for circling steps (원형보·축발회전): the
   * body orbits the opponent instead of translating in a straight line. The
   * chord endpoints are unchanged; the path bows toward the opponent.
   */
  readonly arcAngle?: number;
  /**
   * Two-leg path (L자 미끄럼보): travel the first leg, then the second — each
   * leg a direction with its own distance, covered in half the clip time.
   * When set, `direction`/`distance` describe the first leg.
   */
  readonly legs?: readonly {
    readonly direction: MoveDirection;
    readonly distance: number;
  }[];
}

const tactical = (direction: MoveDirection): StepSpec => ({
  direction,
  distance: 0.3,
  lift: 0.07,
  stamina: 5,
});
const slide = (direction: MoveDirection): StepSpec => ({
  direction,
  distance: 0.3,
  lift: 0.012,
  stamina: 4,
});

/** Every state that moves the body by a fixed distance. @korean 보법사양표 */
export const STEP_SPECS: Readonly<Partial<Record<string, StepSpec>>> = {
  [AnimationState.STEP_FORWARD]: tactical("forward"),
  [AnimationState.STEP_BACK]: tactical("back"),
  [AnimationState.STEP_LEFT]: tactical("left"),
  [AnimationState.STEP_RIGHT]: tactical("right"),
  [AnimationState.STEP_FORWARD_LEFT]: tactical("forward_left"),
  [AnimationState.STEP_FORWARD_RIGHT]: tactical("forward_right"),
  [AnimationState.STEP_BACK_LEFT]: tactical("back_left"),
  [AnimationState.STEP_BACK_RIGHT]: tactical("back_right"),
  // Circular step (원형보): a committed 45 cm orbit step. The 1.2 rad arc
  // bows ~7 cm toward the opponent, so repeated steps visibly circle them.
  [AnimationState.FOOTWORK_CIRCULAR_LEFT]: { ...tactical("left"), distance: 0.45, arcAngle: 1.2 },
  [AnimationState.FOOTWORK_CIRCULAR_RIGHT]: { ...tactical("right"), distance: 0.45, arcAngle: 1.2 },
  [AnimationState.FOOTWORK_SLIDE_FORWARD]: slide("forward"),
  [AnimationState.FOOTWORK_SLIDE_BACK]: slide("back"),
  [AnimationState.FOOTWORK_SLIDE_LEFT]: slide("left"),
  [AnimationState.FOOTWORK_SLIDE_RIGHT]: slide("right"),
  // Diagonal slides (미끄럼보 대각선): 0.3·√2 along the diagonal, glide height.
  [AnimationState.FOOTWORK_SLIDE_FORWARD_LEFT]: { ...slide("forward_left"), distance: 0.42, stamina: 5 },
  [AnimationState.FOOTWORK_SLIDE_FORWARD_RIGHT]: { ...slide("forward_right"), distance: 0.42, stamina: 5 },
  [AnimationState.FOOTWORK_SLIDE_BACK_LEFT]: { ...slide("back_left"), distance: 0.42, stamina: 5 },
  [AnimationState.FOOTWORK_SLIDE_BACK_RIGHT]: { ...slide("back_right"), distance: 0.42, stamina: 5 },
  // L-slides (L자 미끄럼보): advance 30 cm, then cut 30 cm sideways — the
  // classic angle-off escape. Two glide legs, covered by the tracker via
  // `via` and by the clip via the same corner in GuardedMotion.
  [AnimationState.FOOTWORK_SLIDE_L_LEFT]: {
    ...slide("forward"), stamina: 6,
    legs: [
      { direction: "forward", distance: 0.3 },
      { direction: "left", distance: 0.3 },
    ],
  },
  [AnimationState.FOOTWORK_SLIDE_L_RIGHT]: {
    ...slide("forward"), stamina: 6,
    legs: [
      { direction: "forward", distance: 0.3 },
      { direction: "right", distance: 0.3 },
    ],
  },
  // Pivot (축족회전): rotate 90° around the opponent on the anchored foot.
  // The chord is 40 cm swept through a quarter-turn arc (π/2), bowing ~8 cm
  // toward the opponent — enough to slip off the centreline and avoid a
  // linear attack, with the anchored-foot mechanics in GuardedMotion.
  [AnimationState.FOOTWORK_PIVOT_LEFT]: {
    direction: "left", distance: 0.4, lift: 0.04, stamina: 6, arcAngle: Math.PI / 2,
  },
  [AnimationState.FOOTWORK_PIVOT_RIGHT]: {
    direction: "right", distance: 0.4, lift: 0.04, stamina: 6, arcAngle: Math.PI / 2,
  },
  [AnimationState.FOOTWORK_SHUFFLE]: {
    direction: "forward", distance: 0.15, lift: 0.02, stamina: 2,
  },
};

/**
 * Resolve an animation state or footwork action to the state that plays it.
 *
 * `footwork_shuffle_back` is a key action, not an animation state: it plays
 * `footwork_shuffle` with reversed travel (see `planStep`). Sharing this
 * normalization keeps screens that gate steps on `getStepSpec` in sync with
 * the footwork planner.
 *
 * @korean 보법상태해석
 */
export function resolveStepState(
  state: PlayerAnimation | AnimationState | string,
): AnimationState | undefined {
  if (state === "footwork_shuffle_back") return AnimationState.FOOTWORK_SHUFFLE;
  return Object.hasOwn(STEP_SPECS, state)
    ? (state as AnimationState)
    : undefined;
}

/** Look up the step specification of an animation, state or action name. */
export function getStepSpec(
  state: PlayerAnimation | AnimationState | string,
): StepSpec | undefined {
  const resolved = resolveStepState(state);
  return resolved ? STEP_SPECS[resolved] : undefined;
}

/**
 * How far a step travels from each stance, as a multiplier of the spec
 * distance. Deep, wide guards (곤 Gon's horse stance, 간 Gan) cannot step as
 * far without leaving the stance, so they take shorter steps; light, narrow
 * guards (리 Li, 태 Tae) travel further. The same factor scales the world
 * displacement in `planStep` and the clip travel in `GuardedMotion.buildStep`,
 * so the rendered feet and the body position always agree.
 *
 * @korean 자세별보폭
 */
export const STANCE_STEP_RANGE: Readonly<Record<TrigramStance, number>> = {
  [TrigramStance.GEON]: 1.0,
  [TrigramStance.TAE]: 1.05,
  [TrigramStance.LI]: 1.1,
  [TrigramStance.JIN]: 0.85,
  [TrigramStance.SON]: 1.0,
  [TrigramStance.GAM]: 1.05,
  [TrigramStance.GAN]: 0.8,
  [TrigramStance.GON]: 0.75,
};

/** Step-distance multiplier for a stance (1 when the stance is unknown). */
export function getStanceStepRange(stance?: TrigramStance): number {
  return stance ? (STANCE_STEP_RANGE[stance] ?? 1) : 1;
}

/**
 * Point at fraction `t` of the circular arc whose chord is `chord` and whose
 * midpoint bows toward the unit vector `bulge` (perpendicular to the chord).
 * `angle` is the swept arc angle in radians. At t=0/1 this returns the chord
 * endpoints exactly, so arc steps land where straight steps landed.
 *
 * @korean 원호보법위치
 */
export function stepArcOffset(
  chord: GroundVector,
  bulge: GroundVector,
  angle: number,
  t: number,
): GroundVector {
  const length = Math.hypot(chord.x, chord.z);
  if (length < 1e-9 || Math.abs(angle) < 1e-6) {
    return { x: chord.x * t, z: chord.z * t };
  }
  const half = Math.abs(angle) / 2;
  const radius = length / (2 * Math.sin(half));
  const centerDist = radius * Math.cos(half);
  const cx = chord.x / 2 - bulge.x * centerDist;
  const cz = chord.z / 2 - bulge.z * centerDist;
  const a0 = Math.atan2(-cz, -cx);
  const a1 = Math.atan2(chord.z - cz, chord.x - cx);
  let sweep = a1 - a0;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  while (sweep < -Math.PI) sweep += 2 * Math.PI;
  const a = a0 + sweep * t;
  return { x: cx + radius * Math.cos(a), z: cz + radius * Math.sin(a) };
}

/** Fraction of the distance covered at a fraction of the time (0-1). */
export function stepProgress(time: number): number {
  const t = Math.min(1, Math.max(0, time));
  return t * t * (3 - 2 * t);
}

/** Express a world direction in the frame of a fighter facing `facing` radians. */
export function worldToFighter(
  world: GroundVector,
  facing: number,
): GroundVector {
  const sin = Math.sin(facing);
  const cos = Math.cos(facing);
  return { x: world.x * cos - world.z * sin, z: world.x * sin + world.z * cos };
}

/** Express a fighter-local direction in world space. */
export function fighterToWorld(
  local: GroundVector,
  facing: number,
): GroundVector {
  return worldToFighter(local, -facing);
}

/** Nearest of the eight fighter-local directions, or undefined when still. */
export function getMoveDirection(
  world: GroundVector,
  facing: number,
): MoveDirection | undefined {
  const local = worldToFighter(world, facing);
  const length = Math.hypot(local.x, local.z);
  if (length < 1e-3) return undefined;
  let best: MoveDirection = "forward";
  let bestDot = -Infinity;
  for (const direction of MOVE_DIRECTIONS) {
    const vector = MOVE_DIRECTION_VECTORS[direction];
    const dot = (vector.x * local.x + vector.z * local.z) / length;
    if (dot > bestDot) {
      bestDot = dot;
      best = direction;
    }
  }
  return best;
}

/** A step ready to be played and applied. @korean 보법계획 */
export interface StepPlan {
  readonly state: AnimationState;
  readonly direction: MoveDirection;
  /** Total world displacement in meters (y = depth, as in `Position`). */
  readonly displacement: Position;
  readonly stamina: number;
  /** Stance whose step range scaled the displacement, when given. */
  readonly stance?: TrigramStance;
  /** Swept arc angle for circling steps (원형보·축발회전); see `StepSpec.arcAngle`. */
  readonly arcAngle?: number;
  /** Unit perpendicular the arc bows toward (the opponent's side), world frame. */
  readonly arcBulge?: GroundVector;
  /**
   * Corner point of a two-leg L path (L자 미끄럼보), in the same displacement
   * space as `displacement`: the body travels origin → via → displacement,
   * each leg taking half the clip.
   */
  readonly via?: Position;
}

/**
 * Turn an input action into a step.
 *
 * `step_*` follows the same screen axes as walking, so Shift+D always goes the
 * same way as D. `footwork_*` is relative to the opponent the fighter faces:
 * slides open and close distance, circular steps and pivots go around them.
 *
 * @param action - Action name from the keyboard, e.g. `step_left`
 * @param facing - Fighter yaw in radians (0 = +Z)
 * @param stance - Current stance; scales the distance (see `STANCE_STEP_RANGE`)
 * @returns The plan, or undefined when the action is not a step
 * @korean 보법계획수립
 */
export function planStep(
  action: string,
  facing: number,
  stance?: TrigramStance,
): StepPlan | undefined {
  const retreating = action === "footwork_shuffle_back";
  const state = resolveStepState(action);
  const spec = state ? STEP_SPECS[state] : undefined;
  if (!state || !spec) return undefined;

  // Screen space: forward is up (-Z), right is +X. A fighter facing the
  // opponent has their anatomical left on local +X, hence the flipped X.
  const toWorld = (direction: MoveDirection): GroundVector => {
    const vector = MOVE_DIRECTION_VECTORS[direction];
    return action.startsWith("step_")
      ? { x: vector.x, z: -vector.z }
      : fighterToWorld({ x: -vector.x, z: vector.z }, facing);
  };
  const world = toWorld(retreating ? "back" : spec.direction);
  const range = getStanceStepRange(stance);
  const distance = spec.distance * range;
  // Two-leg L path: displacement is the sum of both legs; `via` is the corner
  // after the first leg, where the tracker turns the corner at mid-clip.
  let via: Position | undefined;
  let total = { x: world.x * distance, z: world.z * distance };
  if (spec.legs && spec.legs.length > 0) {
    total = { x: 0, z: 0 };
    spec.legs.forEach((leg, index) => {
      const legWorld = toWorld(leg.direction);
      const legDistance = leg.distance * range;
      total = { x: total.x + legWorld.x * legDistance, z: total.z + legWorld.z * legDistance };
      if (index === 0) via = { x: total.x, y: total.z };
    });
  }
  // Circling steps bow toward the opponent: pick the chord perpendicular
  // whose dot with the facing direction is positive.
  let arcBulge: GroundVector | undefined;
  if (spec.arcAngle) {
    let perp: GroundVector = { x: -world.z, z: world.x };
    const facingDir: GroundVector = { x: Math.sin(facing), z: Math.cos(facing) };
    if (perp.x * facingDir.x + perp.z * facingDir.z < 0) {
      perp = { x: -perp.x, z: -perp.z };
    }
    arcBulge = perp;
  }
  return {
    state,
    direction: getMoveDirection(world, facing) ?? spec.direction,
    displacement: { x: total.x, y: total.z },
    stamina: spec.stamina,
    stance,
    arcAngle: spec.arcAngle,
    arcBulge,
    via,
  };
}

/**
 * Applies a plan's displacement as its animation advances.
 *
 * An interrupted step stops where it is; a completed one always covers the full
 * distance, however few frames were rendered.
 *
 * @korean 보법추적기
 */
export class StepMotionTracker {
  private plan: StepPlan | null = null;
  private covered = 0;

  /** Whether a step is under way. */
  get active(): boolean {
    return this.plan !== null;
  }

  start(plan: StepPlan): void {
    this.plan = plan;
    this.covered = 0;
  }

  cancel(): void {
    this.plan = null;
    this.covered = 0;
  }

  /**
   * @param state - Current animation state
   * @param progress - Fraction of the current animation played (0-1)
   * @returns Displacement since the last call, or undefined when there is none
   */
  advance(state: AnimationState, progress: number): Position | undefined {
    const { plan } = this;
    if (!plan) return undefined;
    const running = state === plan.state;
    if (!running && !isPostureState(state)) {
      this.cancel();
      return undefined;
    }
    const target = running ? stepProgress(progress) : 1;
    const delta = target - this.covered;
    const from = this.pointAt(plan, this.covered);
    this.covered = target;
    if (!running) this.cancel();
    if (delta <= 0) return undefined;
    const to = this.pointAt(plan, target);
    return { x: to.x - from.x, y: to.y - from.y };
  }

  /** Position along the plan at eased progress `t` (arc-aware). */
  private pointAt(plan: StepPlan, t: number): { x: number; y: number } {
    const { displacement } = plan;
    // Two-leg L path: each leg takes half the clip, eased within itself, so
    // the corner is turned exactly when the clip's second glide begins.
    if (plan.via) {
      const { via } = plan;
      if (t < 0.5) {
        const u = stepProgress(t * 2);
        return { x: via.x * u, y: via.y * u };
      }
      const u = stepProgress((t - 0.5) * 2);
      return {
        x: via.x + (displacement.x - via.x) * u,
        y: via.y + (displacement.y - via.y) * u,
      };
    }
    if (!plan.arcAngle || !plan.arcBulge) {
      return { x: displacement.x * t, y: displacement.y * t };
    }
    const point = stepArcOffset(
      { x: displacement.x, z: displacement.y },
      plan.arcBulge,
      plan.arcAngle,
      t,
    );
    return { x: point.x, y: point.z };
  }
}
