/**
 * Guard-aware versions of movement and action clips.
 *
 * A fighter never leaves their stance: they walk, step, strike and recover from
 * the guard of the current trigram and lead side. The catalogs hold neutral
 * clips; this module fits them to a guard and caches the result.
 *
 * - Locomotion keeps its legs and wears the guard's arms and spine
 * - Steps and side switches are built from the guard's own foot placement
 * - Techniques, blocks and hits start and end in the guard; hand techniques
 *   and blocks also keep the stance's feet planted throughout
 *
 * @module systems/animation/catalogs/GuardedMotion
 * @category Animation
 * @korean 방어자세유지동작
 */

import { Euler, Vector3 } from "three";
import type { TrigramStance } from "@/types/common";
import type { PlayerAnimation } from "@/types/player-visual";
import {
  BoneName,
  type AnimationKeyframe,
  type SkeletalAnimation,
} from "@/types/skeletal";
import {
  getStepSpec,
  getStanceStepRange,
  MOVE_DIRECTION_VECTORS,
  stepArcOffset,
  stepProgress,
  type MoveDirection,
  type StepSpec,
} from "../../movement/StepMotion";
import {
  createHumanoidRig,
  getBoneWorldPosition,
  solveLegRotations,
  type LegGeometry,
  type LegTargets,
} from "../builders/SkeletonRig";
import { applyLaterality } from "../core/LateralityTransform";
import { prepareSkeletalPose, SkeletalPosePlayback } from "../core/SkeletalPosePlayback";
import { DEFAULT_ANIMATION_CONFIGS } from "../core/AnimationStateMachine";
import type { AnimationState } from "../core/types";
import { getGuardFootPlacement } from "./GuardFootPlacement";
import { STANCE_GUARD_CONFIGS } from "./StanceGuardPoses";
import { GEON_IDLE_ANIMATION, getTrigramIdleAnimation } from "./StanceIdleAnimations";
import { getDirectionalGait } from "./StanceLocomotionAnimations";

type Laterality = "left" | "right";
type Vec3 = LegTargets["leftFoot"];

/** The fighter's current guard: stance plus lead side. @korean 현재방어자세 */
export interface GuardContext {
  readonly stance: TrigramStance;
  readonly laterality: Laterality;
  /** Travel relative to the fighter; defaults to the clip's own direction. */
  readonly moveDirection?: MoveDirection;
  /**
   * Leg geometry of the body playing the clip. When given, leg IK is solved
   * for that archetype's proportions instead of the default Musa rig.
   */
  readonly legGeometry?: LegGeometry;
}

const LOWER_BODY: ReadonlySet<string> = new Set([
  BoneName.PELVIS,
  BoneName.HIP_L, BoneName.THIGH_L, BoneName.KNEE_L, BoneName.SHIN_L, BoneName.FOOT_L,
  BoneName.HIP_R, BoneName.THIGH_R, BoneName.KNEE_R, BoneName.SHIN_R, BoneName.FOOT_R,
]);
/** Torso bones a hit reaction may move; the limbs stay in guard. */
const HIT_REACTION_BONES: ReadonlySet<string> = new Set([
  BoneName.PELVIS, BoneName.SPINE_UPPER, BoneName.HEAD,
]);

const STEP_SAMPLES = 10;
const WALK_SEAM_SECONDS = 0.05;
/** Lead foot moves in the first part of a step, the trailing foot in the last. */
const LEAD_FOOT_END = 0.62;
const TRAIL_FOOT_START = 0.38;
const SIDE_SWITCH_HOP = 0.05;
const PLANTED_FOOT_TOLERANCE = 0.12;

const mirrored = new WeakMap<SkeletalAnimation, SkeletalAnimation>();
const walkCycles = new WeakMap<SkeletalAnimation, SkeletalAnimation>();
const fitted = new WeakMap<SkeletalAnimation, Map<string, SkeletalAnimation>>();
const built = new Map<string, SkeletalAnimation>();

/** Swap lead sides. Mirroring twice returns the original clip. @korean 좌우반전 */
export function mirrorClip(clip: SkeletalAnimation): SkeletalAnimation {
  const cached = mirrored.get(clip);
  if (cached) return cached;
  const result = applyLaterality(clip, "left");
  mirrored.set(clip, result);
  mirrored.set(result, clip);
  return result;
}

const orient = (clip: SkeletalAnimation, side: Laterality): SkeletalAnimation =>
  side === "left" ? mirrorClip(clip) : clip;

/** Stance walks are single strides; alternate leads instead of snapping back. */
export function loopWalk(clip: SkeletalAnimation): SkeletalAnimation {
  const first = clip.keyframes[0];
  if (clip.loop || !first) return clip;
  const cached = walkCycles.get(clip);
  if (cached) return cached;
  const secondStride = clip.duration + WALK_SEAM_SECONDS;
  const duration = secondStride * 2;
  const cycle: SkeletalAnimation = {
    ...clip,
    loop: true,
    duration,
    keyframes: [
      ...clip.keyframes,
      ...mirrorClip(clip).keyframes.map((key) => ({
        ...key,
        time: key.time + secondStride,
      })),
      { ...first, time: duration },
    ],
  };
  walkCycles.set(clip, cycle);
  return cycle;
}

const getGuardClip = (stance: TrigramStance): SkeletalAnimation =>
  getTrigramIdleAnimation(stance) ?? GEON_IDLE_ANIMATION;

/** Resting frame of a guard for the given lead side. */
const getGuardFrame = (
  { stance, laterality }: Pick<GuardContext, "stance" | "laterality">,
): AnimationKeyframe => orient(getGuardClip(stance), laterality).keyframes[0];

function fit(
  clip: SkeletalAnimation,
  kind: string,
  { stance, laterality, legGeometry }: GuardContext,
  build: () => SkeletalAnimation,
): SkeletalAnimation {
  let variants = fitted.get(clip);
  if (!variants) {
    variants = new Map();
    fitted.set(clip, variants);
  }
  const key = `${kind}|${stance}|${laterality}|${legGeometry?.id ?? "default"}`;
  const cached = variants.get(key);
  if (cached) return cached;
  const result = build();
  variants.set(key, result);
  return result;
}

/** Keep a clip's legs and pelvis; hold the guard with everything above. */
function wearGuard(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "wear", guard, () => {
    const upperBody = [...getGuardFrame(guard).boneRotations].filter(
      ([bone]) => !LOWER_BODY.has(bone),
    );
    return {
      ...clip,
      keyframes: clip.keyframes.map((key) => ({
        ...key,
        boneRotations: new Map([
          ...[...key.boneRotations].filter(([bone]) => LOWER_BODY.has(bone)),
          ...upperBody,
        ]),
        bonePositions: new Map(
          [...key.bonePositions].filter(([bone]) => bone === BoneName.PELVIS),
        ),
      })),
    };
  });
}

const probeRig = createHumanoidRig();
const probePose = new SkeletalPosePlayback(probeRig);

/** Whether both feet stay put for the whole clip (hand techniques, blocks). */
function keepsFeetPlanted(clip: SkeletalAnimation): boolean {
  const feet = [BoneName.FOOT_L, BoneName.FOOT_R].map((name) => probeRig.bones.get(name));
  const prepared = prepareSkeletalPose(clip);
  const origins: Vector3[] = [];
  // The last keyframe is the recovery target and is replaced by the guard.
  return clip.keyframes.slice(0, -1).every(({ time }) => {
    probePose.apply(prepared, time);
    return feet.every((foot, side) => {
      if (!foot) return false;
      const position = getBoneWorldPosition(foot);
      origins[side] ??= position;
      return position.distanceTo(origins[side]) < PLANTED_FOOT_TOLERANCE;
    });
  });
}

/** Foot world positions of a clip at every keyframe, probed on the rig. */
function probeFootPositions(clip: SkeletalAnimation): Vector3[][] {
  const feet = [BoneName.FOOT_L, BoneName.FOOT_R].map((name) => probeRig.bones.get(name));
  const prepared = prepareSkeletalPose(clip);
  return clip.keyframes.map(({ time }) => {
    probePose.apply(prepared, time);
    return feet.map((foot) => (foot ? getBoneWorldPosition(foot) : new Vector3()));
  });
}

/**
 * Keep the stance under a hand technique: the clip's hips turn and drive over
 * the guard's own feet instead of a generic base.
 *
 * The pelvis is anchored to the guard's height and weight depth, keeping only
 * the clip's own bob/shift *relative to its first frame* — a jab in Jin (진)
 * now launches from a low horse stance instead of standing height. The
 * written pelvis position is rewritten to the anchored offset so the IK legs
 * are solved for the pelvis that is actually rendered.
 */
function plantInStance(
  clip: SkeletalAnimation,
  { stance, legGeometry }: GuardContext,
): SkeletalAnimation {
  return fit(clip, "plant", { stance, laterality: "right", legGeometry }, () => {
    const guard = getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);
    if (!keepsFeetPlanted(clip)) return pinSupportFoot(clip, guard, legGeometry);
    const first = clip.keyframes[0]?.bonePositions.get(BoneName.PELVIS);
    const base: Vec3 = first ? [first.x, first.y, first.z] : guard.pelvisOffset;
    return {
      ...clip,
      keyframes: clip.keyframes.map((key) => {
        const offset = key.bonePositions.get(BoneName.PELVIS);
        const anchored: Vec3 = [
          guard.pelvisOffset[0] + (offset ? offset.x - base[0] : 0),
          guard.pelvisOffset[1] + (offset ? offset.y - base[1] : 0),
          guard.pelvisOffset[2] + (offset ? offset.z - base[2] : 0),
        ];
        const turn = key.boneRotations.get(BoneName.PELVIS);
        const legs = solveLegRotations(
          {
            ...guard,
            pelvisOffset: anchored,
            pelvisRot: turn ? [turn.x, turn.y, turn.z] : guard.pelvisRot,
          },
          legGeometry,
        );
        return {
          ...key,
          boneRotations: new Map([...key.boneRotations, ...legs]),
          bonePositions: new Map([
            ...key.bonePositions,
            [BoneName.PELVIS, new Vector3(...anchored)],
          ]),
        };
      }),
    };
  });
}

/**
 * A pivoting support foot (축발회전) lifts/rotates its ankle origin by ~0.12 m
 * while its ball stays planted, hence the tolerance above a flat plant.
 */
const SUPPORT_GROUND_TOLERANCE = 0.16;
const SUPPORT_MAX_TRAVEL = 0.3;
const SWING_MIN_RISE = 0.25;

/**
 * Pin the support foot of a grounded kick (뒷발 고정) to the guard's foot for
 * the whole technique. Authored clips start and settle in the guard but their
 * middle frames drift back to a generic base, sliding the planted foot; the
 * swinging leg keeps its probed trajectory. Airborne techniques (both feet
 * leave the ground) and stepping throws (support foot travels) are untouched.
 */
function pinSupportFoot(
  clip: SkeletalAnimation,
  guard: ReturnType<typeof getGuardFootPlacement>,
  geometry?: LegGeometry,
): SkeletalAnimation {
  if (clip.keyframes.length < 2) return clip;
  const frames = probeFootPositions(clip);
  const spans = [0, 1].map((side) => {
    const ys = frames.map((feet) => feet[side].y);
    const rise = Math.max(...ys) - Math.min(...ys);
    const travel = Math.max(
      ...frames.map(
        (feet) => Math.hypot(feet[side].x - frames[0][side].x, feet[side].z - frames[0][side].z),
      ),
    );
    return { rise, travel };
  });
  const support = spans[0].rise <= SUPPORT_GROUND_TOLERANCE &&
      spans[0].travel <= SUPPORT_MAX_TRAVEL && spans[1].rise >= SWING_MIN_RISE
    ? 0
    : spans[1].rise <= SUPPORT_GROUND_TOLERANCE &&
        spans[1].travel <= SUPPORT_MAX_TRAVEL && spans[0].rise >= SWING_MIN_RISE
      ? 1
      : -1;
  if (support < 0) return clip;

  const supportFoot = support === 0 ? guard.leftFoot : guard.rightFoot;
  const supportYaw = support === 0 ? guard.leftFootYaw : guard.rightFootYaw;
  const swingYaw = support === 0 ? guard.rightFootYaw : guard.leftFootYaw;
  // Only the support chain is replaced; the swinging leg keeps its authored
  // rotations (toe point, chamber shape) from the clip.
  const supportBones: ReadonlySet<string> = new Set(
    support === 0
      ? [BoneName.HIP_L, BoneName.KNEE_L, BoneName.FOOT_L]
      : [BoneName.HIP_R, BoneName.KNEE_R, BoneName.FOOT_R],
  );
  return {
    ...clip,
    keyframes: clip.keyframes.map((key, index) => {
      const offset = key.bonePositions.get(BoneName.PELVIS);
      const turn = key.boneRotations.get(BoneName.PELVIS);
      const swing = frames[index][1 - support];
      const legs = solveLegRotations(
        {
          pelvisOffset: offset
            ? [offset.x, offset.y, offset.z]
            : guard.pelvisOffset,
          pelvisRot: turn ? [turn.x, turn.y, turn.z] : guard.pelvisRot,
          leftFoot: support === 0 ? supportFoot : [swing.x, swing.y, swing.z],
          rightFoot: support === 1 ? supportFoot : [swing.x, swing.y, swing.z],
          leftFootYaw: support === 0 ? supportYaw : swingYaw,
          rightFootYaw: support === 1 ? supportYaw : swingYaw,
        },
        geometry,
      );
      return {
        ...key,
        boneRotations: new Map([
          ...key.boneRotations,
          ...legs.filter(([bone]) => supportBones.has(bone)),
        ]),
      };
    }),
  };
}

/** Start and/or end a one-shot clip in the fighter's guard. */
function settleIntoGuard(
  clip: SkeletalAnimation,
  guard: GuardContext,
  startsInGuard = true,
): SkeletalAnimation {
  if (clip.loop || clip.keyframes.length < 2) return clip;
  return fit(clip, startsInGuard ? "settle" : "recover", guard, () => {
    const { boneRotations, bonePositions } = getGuardFrame(guard);
    const last = clip.keyframes.length - 1;
    return {
      ...clip,
      keyframes: clip.keyframes.map((key, index) =>
        (startsInGuard && index === 0) || index === last
          ? { ...key, boneRotations, bonePositions }
          : key,
      ),
    };
  });
}

/** Rock the torso of a fighter whose limbs stay in guard. */
function reactFromGuard(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "react", guard, () => {
    const { bonePositions } = getGuardFrame(guard);
    return settleIntoGuard(
      {
        ...clip,
        keyframes: clip.keyframes.map((key) => ({
          ...key,
          boneRotations: new Map(
            [...key.boneRotations].filter(([bone]) => HIT_REACTION_BONES.has(bone)),
          ),
          bonePositions,
        })),
      },
      guard,
    );
  });
}

/**
 * Walk or run cycle in the current guard. The legs start on the lead foot; the
 * upper body never swaps sides mid-stride.
 */
function getGait(kind: "walk" | "run", guard: GuardContext): SkeletalAnimation {
  const { stance, laterality, moveDirection = "forward" } = guard;
  const gait = getDirectionalGait(kind, stance, moveDirection, guard.legGeometry);
  return fit(gait, "gait", guard, () => {
    const leftLead = gait.loop === true || laterality === "left";
    const cycle = loopWalk(leftLead ? gait : mirrorClip(gait));
    return { ...wearGuard(cycle, guard), name: orient(gait, laterality).name };
  });
}

/** Raise the block from the guard and keep it up until released. */
function holdBlock(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "hold", guard, () => {
    const raised = settleIntoGuard(clip, guard);
    const peak = Math.floor(raised.keyframes.length / 2);
    return {
      ...raised,
      duration: raised.keyframes[peak].time,
      keyframes: raised.keyframes.slice(0, peak + 1),
    };
  });
}

/** Clamp a time to the 0-1 progress of one foot's window inside a step. */
const windowed = (time: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));

/** One frame with planted or travelling feet; the upper body stays unkeyed. */
function legFrame(
  time: number,
  targets: LegTargets,
  geometry?: LegGeometry,
): AnimationKeyframe {
  return {
    time,
    easing: "linear",
    boneRotations: new Map([
      [BoneName.PELVIS, new Euler(...targets.pelvisRot)],
      ...solveLegRotations(targets, geometry),
    ]),
    bonePositions: new Map([
      [BoneName.PELVIS, new Vector3(...targets.pelvisOffset)],
    ]),
  };
}

/**
 * Build a right-lead step whose feet stay planted in the world.
 *
 * The caller moves the body by `stepProgress`; each foot is placed relative to
 * that moving body, so a planted foot slides back exactly as fast as the body
 * advances and both feet arrive in the guard.
 */
function buildStep(
  name: string,
  stance: TrigramStance,
  spec: StepSpec,
  direction: MoveDirection,
  duration: number,
  geometry?: LegGeometry,
): SkeletalAnimation {
  const guard = getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);
  const travel = MOVE_DIRECTION_VECTORS[direction];
  const reach = ([x, , z]: Vec3): number => x * travel.x + z * travel.z;
  const rightLeads = reach(guard.rightFoot) >= reach(guard.leftFoot);

  // Same stance-scaled distance the world plan uses, so clip and tracker
  // travel together. Circling steps (원형보·축발회전) bow toward the opponent
  // (+Z in clip space) instead of translating in a straight line.
  const chord = {
    x: travel.x * spec.distance * getStanceStepRange(stance),
    z: travel.z * spec.distance * getStanceStepRange(stance),
  };
  let bulge = { x: -travel.z, z: travel.x };
  if (bulge.z < 0) bulge = { x: -bulge.x, z: -bulge.z };
  const offsetAt = (u: number) =>
    spec.arcAngle
      ? stepArcOffset(chord, bulge, spec.arcAngle, u)
      : { x: chord.x * u, z: chord.z * u };

  const placeFoot = (home: Vec3, leads: boolean, t: number): Vec3 => {
    const swing = leads
      ? windowed(t, 0, LEAD_FOOT_END)
      : windowed(t, TRAIL_FOOT_START, 1);
    const ahead = offsetAt(stepProgress(swing));
    const now = offsetAt(stepProgress(t));
    return [
      home[0] + ahead.x - now.x,
      home[1] + spec.lift * Math.sin(Math.PI * swing),
      home[2] + ahead.z - now.z,
    ];
  };

  const [px, py, pz] = guard.pelvisOffset;
  return {
    name,
    koreanName: "보법",
    duration,
    loop: false,
    type: "movement",
    keyframes: Array.from({ length: STEP_SAMPLES + 1 }, (_, index) => {
      const t = index / STEP_SAMPLES;
      // The pelvis stays at the guard in clip space; the tracker carries the
      // body along the same arc in the world, and the feet are placed
      // relative to that moving body so planted feet stay planted.
      return legFrame(
        duration * t,
        {
          ...guard,
          pelvisOffset: [px, py - 0.02 * Math.sin(Math.PI * t), pz],
          leftFoot: placeFoot(guard.leftFoot, !rightLeads, t),
          rightFoot: placeFoot(guard.rightFoot, rightLeads, t),
        },
        geometry,
      );
    }),
  };
}

function getStep(
  state: PlayerAnimation,
  spec: StepSpec,
  guard: GuardContext,
): SkeletalAnimation {
  const { stance, laterality } = guard;
  const travel = guard.moveDirection ?? spec.direction;
  // Steps are built right-lead; mirror the travel so it survives the mirroring.
  const direction = laterality === "left" ? flipSide(travel) : travel;
  const key = `${state}|${stance}|${direction}|${guard.legGeometry?.id ?? "default"}`;
  let step = built.get(key);
  if (!step) {
    step = buildStep(
      state,
      stance,
      spec,
      direction,
      getStateDuration(state),
      guard.legGeometry,
    );
    built.set(key, step);
  }
  return wearGuard(orient(step, laterality), guard);
}

function flipSide(direction: MoveDirection): MoveDirection {
  if (direction.includes("left")) {
    return direction.replace("left", "right") as MoveDirection;
  }
  return direction.replace("right", "left") as MoveDirection;
}

function getStateDuration(state: PlayerAnimation): number {
  return DEFAULT_ANIMATION_CONFIGS.get(state as AnimationState)?.duration ?? 0.3;
}

/** Hop from the opposite lead into the current one. @korean 발바꿈 */
function getSideSwitch({ stance, laterality, legGeometry }: GuardContext): SkeletalAnimation {
  const key = `side_switch|${stance}|${legGeometry?.id ?? "default"}`;
  let clip = built.get(key);
  if (!clip) {
    const duration = getStateDuration("stance_side_switch");
    const guard = getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);
    const [px, py, pz] = guard.pelvisOffset;
    const passing = (foot: Vec3): Vec3 => [foot[0], foot[1] + SIDE_SWITCH_HOP, pz];
    clip = {
      name: "stance_side_switch",
      koreanName: "발바꿈",
      duration,
      loop: false,
      type: "movement",
      keyframes: [
        { ...getGuardFrame({ stance, laterality: "left" }), time: 0 },
        legFrame(
          duration * 0.5,
          {
            ...guard,
            pelvisOffset: [px, py + SIDE_SWITCH_HOP / 2, pz],
            pelvisRot: [0, 0, 0],
            leftFoot: passing(guard.leftFoot),
            rightFoot: passing(guard.rightFoot),
          },
          legGeometry,
        ),
        {
          ...getGuardFrame({ stance, laterality: "right" }),
          time: duration,
          easing: "ease-out",
        },
      ],
    };
    built.set(key, clip);
  }
  return orient(clip, laterality);
}

/**
 * Fit a visual state to the fighter's guard.
 *
 * @param state - Visual state being played
 * @param clip - Neutral clip selected for that state, right-lead
 * @param guard - Current stance, lead side and travel direction
 * @param holding - Whether a block is being held
 * @returns The clip to play, already oriented for the lead side
 * @korean 방어자세동작선택
 */
export function resolveGuardedClip(
  state: PlayerAnimation,
  clip: SkeletalAnimation,
  guard: GuardContext,
  holding = false,
): SkeletalAnimation {
  const { stance, laterality } = guard;
  if (state === "walk" || state === "run") return getGait(state, guard);
  if (state === "stance_side_switch") return getSideSwitch(guard);
  if (state === "idle" || state.startsWith("stance_")) {
    return orient(getGuardClip(stance), laterality);
  }

  const step = getStepSpec(state);
  if (step) return getStep(state, step, guard);

  // Falls and turns name a side of the arena, not of the stance.
  if (/^(fall|ground)_/.test(state)) return clip;
  if (state.startsWith("turn_")) return settleIntoGuard(clip, guard);
  if (state === "hit") return reactFromGuard(clip, guard);

  if (state === "death") return orient(clip, laterality);
  if (state.startsWith("recovery_")) {
    return settleIntoGuard(orient(clip, laterality), guard, false);
  }

  const oriented = orient(plantInStance(clip, guard), laterality);
  return holding ? holdBlock(oriented, guard) : settleIntoGuard(oriented, guard);
}
