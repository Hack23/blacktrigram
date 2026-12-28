/**
 * Selects and applies skeletal clips for the player renderer.
 * The gameplay timeline owns combat events; this hook only writes visual poses.
 *
 * @module hooks/useSkeletalAnimation
 * @category Hooks
 * @korean 골격애니메이션훅
 */

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  getAnimation,
  getAttackAnimation,
  getDefensiveAnimation,
  getFootworkAnimation,
  getStepAnimation,
  performanceMonitor,
} from "../systems/animation";
import type { LegGeometry } from "../systems/animation/builders/SkeletonRig";
import type { PhysicalAttributes } from "../types";
import { resolveGuardedClip } from "../systems/animation/catalogs/GuardedMotion";
import { PLAYER_PLAYBACK_CLIPS } from "../systems/animation/catalogs/PlayerPlaybackClips";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../systems/animation/core/SkeletalPosePlayback";
import type { MoveDirection } from "../systems/movement/StepMotion";
import { TrigramStance } from "../types/common";
import type { PlayerAnimation } from "../types/player-visual";
import type { SkeletalAnimation, SkeletalAnimationState, SkeletalRig } from "../types/skeletal";

interface UseSkeletalAnimationOptions {
  readonly currentAnimation: PlayerAnimation;
  /** Resolved clip name/ID; not a request to resolve the technique again. */
  readonly attackAnimation?: string;
  readonly isBlocking?: boolean;
  readonly stance?: TrigramStance;
  readonly laterality?: "left" | "right";
  /** Travel relative to the fighter, for walking, running and steps. */
  readonly moveDirection?: MoveDirection;
  /**
   * Actual body speed (m/s) while walking/running. Gait playback rate is
   * scaled by movementSpeed / clip.groundSpeed (clamped) so the planted
   * foot's ground speed matches the body's — no skating when stance,
   * archetype, injury or arena modifiers change the pace.
   */
  readonly movementSpeed?: number;
  /** Body proportions to solve guard feet/steps/gaits for (per archetype). */
  readonly legGeometry?: LegGeometry;
  /**
   * Attributes `legGeometry` was derived from; guard fitting probes foot
   * trajectories on a rig scaled from these so probing and IK share one
   * skeleton (defaults to the measurement build).
   */
  readonly physicalAttributes?: PhysicalAttributes;
  /** Change to replay the same action and clip. */
  readonly playbackKey?: string | number;
  /** Visual completion only; do not use to schedule combat events. */
  readonly onAnimationComplete?: () => void;
}

interface UseSkeletalAnimationReturn {
  readonly animState: SkeletalAnimationState;
  readonly animTimeRef: React.MutableRefObject<number>;
  /**
   * Apply the current pose. Optionally pass authored clip-local seconds from an
   * external timeline; this bypasses the internal clock and speed multiplier.
   */
  readonly updateRigAnimation: (rig: SkeletalRig, delta: number, clipTimeSeconds?: number) => void;
  /** The parent owns model facing, including diagonal steps. */
  readonly diagonalRotationY: number | null;
}

const MAX_VISUAL_DELTA = 1 / 30;
const MAX_BLEND_SECONDS = 0.09;
/** Moving into a guard or between guards is a visible weight shift, not a cut. */
const GUARD_BLEND_SECONDS = 0.24;

const VISUAL_FALLBACKS: Partial<Record<PlayerAnimation, string>> = {
  defend_block_success: "block_high",
  defend_parry: "gam_flowing_block",
  defend_guard_break: "hit",
  defend_recovery: "block_low",
  stance_side_switch: "footwork_switch_step",
  turn_left: "movement_pivot_left",
  turn_right: "movement_pivot_right",
  grapple_entry: "grapple",
  grapple_control: "gon_ground_control_transition",
  grapple_struggle: "joint_lock_defense",
  grapple_escape: "backward_retreat",
};

const DIAGONAL_STEP_FOOTWORK: Partial<Record<PlayerAnimation, string>> = {
  step_forward_left: "footwork_circular_left",
  step_forward_right: "footwork_circular_right",
  step_back_left: "footwork_slide_left",
  step_back_right: "footwork_slide_right",
};

function isNamedAttack(state: PlayerAnimation): boolean {
  return state === "attack" || state === "technique_execute" || state === "counter";
}

function findVisualClip(name: string): SkeletalAnimation | undefined {
  return getAnimation(name) ?? PLAYER_PLAYBACK_CLIPS.get(name) ??
    getFootworkAnimation(name) ?? getStepAnimation(name);
}

function selectClip(
  state: PlayerAnimation,
  name: string | undefined,
): SkeletalAnimation | undefined {
  if (isNamedAttack(state)) {
    return (name ? getAnimation(name) ?? getAttackAnimation(name) : undefined) ??
      getAnimation(state === "counter" ? "counter_strike" : "jab");
  }
  if (state === "defend" || state === "block") {
    return (name ? getDefensiveAnimation(name) : undefined) ?? getAnimation("block");
  }
  const fallback = VISUAL_FALLBACKS[state] ?? DIAGONAL_STEP_FOOTWORK[state];
  return findVisualClip(state) ?? (fallback ? findVisualClip(fallback) : undefined);
}

/**
 * Guard to fit clips to when a caller supplies no stance (isolated previews).
 * A `stance_<trigram>` state names its own guard; everything else falls back
 * to Geon (건) rather than playing unguarded generic clips whose lead foot
 * never mirrors — lateral steps must step with the lead leg (옆보법).
 */
function fallbackStance(state: PlayerAnimation): TrigramStance {
  if (state.startsWith("stance_")) {
    const named = state.slice("stance_".length);
    const match = Object.values(TrigramStance).find((value) => value === named);
    if (match) return match;
  }
  return TrigramStance.GEON;
}

function isPassive(state: PlayerAnimation): boolean {
  return state === "idle" || (state.startsWith("stance_") &&
    state !== "stance_change" && state !== "stance_side_switch");
}

interface PlaybackSession {
  readonly clip: SkeletalAnimation;
  readonly speed: number;
  readonly blendSeconds: number;
  /** The action being played. Refitting it to another guard keeps its clock. */
  readonly action: PlaybackAction;
}

interface PlaybackAction {
  readonly state: string;
  readonly name?: string;
  readonly playbackKey?: string | number;
}

interface LivePlayback {
  readonly rig: SkeletalRig;
  readonly pose: SkeletalPosePlayback;
  session: PlaybackSession;
  blendTime: number;
  completed: boolean;
  /** Whether the current action already announced its completion. */
  reported: boolean;
}

export function useSkeletalAnimation(
  {
    currentAnimation,
    attackAnimation,
    isBlocking = false,
    stance,
    laterality = "right",
    moveDirection,
    movementSpeed,
    legGeometry,
    physicalAttributes,
    playbackKey,
    onAnimationComplete,
  }: UseSkeletalAnimationOptions,
): UseSkeletalAnimationReturn {
  const passive = isPassive(currentAnimation);
  const state = passive && isBlocking ? "defend" : currentAnimation;
  const name = isNamedAttack(currentAnimation) || currentAnimation === "defend" ||
    currentAnimation === "block" ? attackAnimation : undefined;
  const clip = useMemo(() => {
    const neutral = selectClip(state, name) ?? getAnimation("idle");
    if (!neutral) return undefined;
    const holding = isBlocking && (state === "defend" || state === "block");
    return resolveGuardedClip(
      state,
      neutral,
      {
        stance: stance ?? fallbackStance(state),
        laterality,
        moveDirection,
        legGeometry,
        attributes: physicalAttributes,
      },
      holding,
    );
  }, [state, name, stance, laterality, moveDirection, legGeometry, physicalAttributes, isBlocking]);
  // A stance change plays the new guard itself, so it settles without a cut.
  const inGuard = state !== "defend" && (passive || (state === "stance_change" && !!stance));
  // Gait rate matching: scale the cycle so planted-foot speed equals body
  // speed. Clamped so acceleration transients never blur the stride.
  const gaitRate =
    (state === "walk" || state === "run") &&
    clip?.groundSpeed &&
    movementSpeed &&
    movementSpeed > 0
      ? Math.min(1.6, Math.max(0.6, movementSpeed / clip.groundSpeed))
      : 1;
  const speed = inGuard ? 0.5 : state === "stance_change" ? 1.2 : gaitRate;
  const actionState = inGuard ? "guard" : state;
  const action = useMemo<PlaybackAction>(
    () => ({ state: actionState, name, playbackKey }),
    [actionState, name, playbackKey],
  );
  const session = useMemo<PlaybackSession | null>(
    () => (clip
      ? {
          clip, speed, action,
          blendSeconds: action.state === "guard"
            ? GUARD_BLEND_SECONDS
            : Math.min(MAX_BLEND_SECONDS, clip.duration * 0.3),
        }
      : null),
    [clip, speed, action],
  );
  const prepared = useMemo(() => clip ? prepareSkeletalPose(clip) : null, [clip]);
  const live = useRef<LivePlayback | null>(null);
  const animTimeRef = useRef(0);
  const [finished, setFinished] = useState<PlaybackSession | null>(null);

  useLayoutEffect(() => {
    animTimeRef.current = 0;
  }, [action]);

  const updateRigAnimation = useCallback(
    (rig: SkeletalRig, delta: number, clipTimeSeconds?: number) => {
      if (!session || !prepared) return;
      const start = performance.now();
      const dt = Number.isFinite(delta) ? Math.min(MAX_VISUAL_DELTA, Math.max(0, delta)) : 0;
      const { duration, loop } = session.clip;
      const blendDuration = session.blendSeconds;
      if (live.current?.rig !== rig) {
        const alreadyCompleted = live.current?.session === session && live.current.completed;
        const pose = new SkeletalPosePlayback(rig);
        if (alreadyCompleted) pose.apply(prepared, duration);
        live.current = { rig, pose, session, blendTime: blendDuration, completed: alreadyCompleted, reported: alreadyCompleted };
      }
      const playback = live.current;
      if (playback.session !== session) {
        const refitted = playback.session.action === session.action;
        playback.pose.capture();
        playback.session = session;
        playback.blendTime = 0;
        playback.reported = refitted && playback.reported;
        playback.completed = false;
      }
      if (playback.completed) return;

      const next = clipTimeSeconds !== undefined && Number.isFinite(clipTimeSeconds)
        ? Math.max(0, clipTimeSeconds)
        : animTimeRef.current + dt * session.speed;
      const time = loop && duration > 0 ? next % duration : Math.min(next, duration);
      const done = !loop && time >= duration;
      playback.blendTime = Math.min(blendDuration, playback.blendTime + dt);
      const alpha = done || blendDuration <= 0 ? 1 : playback.blendTime / blendDuration;
      playback.pose.apply(prepared, time, alpha * alpha * (3 - 2 * alpha));
      animTimeRef.current = time;
      performanceMonitor.recordFrame(performance.now() - start);

      if (done) {
        playback.completed = true;
        setFinished(session);
        if (!playback.reported) onAnimationComplete?.();
        playback.reported = true;
      }
    },
    [onAnimationComplete, prepared, session],
  );

  return {
    animState: {
      currentAnimation: clip ?? null,
      currentTime: session && finished === session ? session.clip.duration : 0,
      isPlaying: session !== null && finished !== session,
      playbackSpeed: speed,
      previousKeyframeIndex: 0,
      nextKeyframeIndex: 1,
    },
    animTimeRef,
    updateRigAnimation,
    diagonalRotationY: null,
  };
}
