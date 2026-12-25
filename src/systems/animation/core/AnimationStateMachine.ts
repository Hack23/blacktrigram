/**
 * Player Animation State Machine for Black Trigram
 *
 * Manages player character animations with frame-accurate timing at 60fps.
 * Supports animation priorities, transitions, and event callbacks.
 *
 * Based on game-design.md specifications:
 * - Attack: 12 frames (200ms at 60fps)
 * - Block: 4 frames (67ms at 60fps)
 * - Walk: 6 frames
 * - Stance change: 600ms
 *
 * @module systems/animation/AnimationStateMachine
 * @category Animation
 * @korean 애니메이션상태머신
 */

import { TrigramStance } from "@/types/common";
import type { AnimationKeyframe } from "@/types/skeletal";
import {
  createMotionPredictionState,
  predictFutureKeyframe,
  updateMotionPrediction,
  type EasingName,
  type MotionPredictionState,
} from "../builders/KeyframeInterpolation";
import {
  AnimationQueue,
  canInterrupt,
  type AnimationRequest,
  type ConflictResolutionStrategy,
} from "./AnimationPriority";
import {
  getStanceTransition,
  isFootMovementState,
  isPostureState,
  isTransitionAllowed,
  type StanceTransition,
} from "./AnimationTransitions";
import type {
  AnimationConfig,
  AnimationEvents,
  AnimationMachineState,
  AnimationPriority,
  AnimationUpdateResult,
  FallType,
  MutableAnimationConfig,
} from "./types";
import {
  AnimationState,
  FALL_TO_GROUND_MAP,
  isFallState,
  STEP_PRIORITY,
} from "./types";

/**
 * Default animation configurations based on game-design.md
 *
 * Frame timings:
 * - Attack: 12 frames = 200ms at 60fps
 * - Block: 4 frames = 67ms at 60fps
 * - Walk: 6 frames = 100ms at 60fps
 * - Hit: 4 frames = 67ms at 60fps
 * - Stance change: 36 frames = 600ms at 60fps
 * - Stance guards: 4-6 frames = breathing animation at 60fps
 * - Tactical steps: 18 frames = 300ms at 60fps, 30cm distance
 *
 * Defensive animations (방어 애니메이션):
 * - Block Success (막기): 8 frames = 133ms - absorb impact, maintain guard
 * - Parry Deflect (받아넘기기): 10 frames = 167ms - redirect attack, counter window
 * - Guard Break (방어붕괴): 15 frames = 250ms - arms forced wide, vulnerable
 * - Guard Recovery (방어복구): 12 frames = 200ms - restore guard position
 *
 * @korean 기본애니메이션설정
 */
export const DEFAULT_ANIMATION_CONFIGS: Map<AnimationState, AnimationConfig> =
  new Map<AnimationState, AnimationConfig>([
    [
      AnimationState.IDLE,
      {
        state: AnimationState.IDLE,
        frames: 4,
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.WALK,
      {
        state: AnimationState.WALK,
        frames: 6,
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 1 as AnimationPriority,
        duration: 6 / 60,
      },
    ],
    [
      AnimationState.RUN,
      {
        state: AnimationState.RUN,
        frames: 8,
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 2 as AnimationPriority,
        duration: 8 / 60,
      },
    ],
    [
      AnimationState.STANCE_CHANGE,
      {
        state: AnimationState.STANCE_CHANGE,
        frames: 36, // 600ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 3 as AnimationPriority,
        duration: 0.6,
        easing: "smooth-transition", // Smooth S-curve for stance changes
      },
    ],
    [
      AnimationState.STANCE_SIDE_SWITCH,
      {
        state: AnimationState.STANCE_SIDE_SWITCH,
        frames: 24, // 400ms at 60fps for left↔right switch
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 3 as AnimationPriority,
        duration: 0.4,
      },
    ],
    [
      AnimationState.DEFEND,
      {
        state: AnimationState.DEFEND,
        frames: 4, // 67ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    // Defensive animations (방어 애니메이션) - Enhanced guard break system
    [
      AnimationState.DEFEND_BLOCK_SUCCESS,
      {
        state: AnimationState.DEFEND_BLOCK_SUCCESS,
        frames: 8, // 133ms at 60fps - absorb impact, maintain guard
        fps: 60,
        loop: false,
        interruptible: false, // Must complete block animation
        priority: 6 as AnimationPriority, // Higher than defend, same as hit
        duration: 0.133,
        easing: "controlled-slow", // Controlled deceleration for impact absorption
      },
    ],
    [
      AnimationState.DEFEND_PARRY,
      {
        state: AnimationState.DEFEND_PARRY,
        frames: 10, // 167ms at 60fps - redirect attack, open counter opportunity
        fps: 60,
        loop: false,
        interruptible: false, // Must complete parry animation
        priority: 7 as AnimationPriority, // Higher than block, creates counter window
        duration: 0.167,
        counterWindow: 0.2, // 200ms counter-attack opportunity after parry
      },
    ],
    [
      AnimationState.DEFEND_GUARD_BREAK,
      {
        state: AnimationState.DEFEND_GUARD_BREAK,
        frames: 15, // 250ms at 60fps - arms forced wide, vulnerable state
        fps: 60,
        loop: false,
        interruptible: false, // Cannot interrupt guard break
        priority: 8 as AnimationPriority, // Highest priority (same as fall)
        duration: 0.25,
        vulnerabilityDuration: 0.5, // 500ms vulnerable state after guard break
      },
    ],
    [
      AnimationState.DEFEND_RECOVERY,
      {
        state: AnimationState.DEFEND_RECOVERY,
        frames: 12, // 200ms at 60fps - restore guard position
        fps: 60,
        loop: false,
        interruptible: true, // Can be interrupted by attacks
        priority: 2 as AnimationPriority, // Same as run, lower than defend
        duration: 0.2,
        easing: "natural-motion", // Physics-based recovery
      },
    ],
    [
      AnimationState.ATTACK,
      {
        state: AnimationState.ATTACK,
        frames: 12, // 200ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true,
        priority: STEP_PRIORITY,
        duration: 12 / 60,
        easing: "explosive-power", // Explosive acceleration for attacks
      },
    ],
    [
      AnimationState.HIT,
      {
        state: AnimationState.HIT,
        frames: 4, // 67ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 6 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.KO,
      {
        state: AnimationState.KO,
        frames: 30, // 500ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 7 as AnimationPriority,
        duration: 0.5,
      },
    ],
    // Fall animations (낙법 애니메이션) - Priority 8 (highest)
    [
      AnimationState.FALL_FORWARD,
      {
        state: AnimationState.FALL_FORWARD,
        frames: 24, // 400ms at 60fps - stumble forward, knee collapse, hands brace, face-down
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 8 as AnimationPriority,
        duration: 0.4,
      },
    ],
    [
      AnimationState.FALL_BACKWARD,
      {
        state: AnimationState.FALL_BACKWARD,
        frames: 30, // 500ms at 60fps - backward stumble, sit, back impact, supine
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 8 as AnimationPriority,
        duration: 0.5,
      },
    ],
    [
      AnimationState.FALL_SIDE_LEFT,
      {
        state: AnimationState.FALL_SIDE_LEFT,
        frames: 27, // 450ms at 60fps - rotation, shoulder roll, side sprawl
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 8 as AnimationPriority,
        duration: 0.45,
      },
    ],
    [
      AnimationState.FALL_SIDE_RIGHT,
      {
        state: AnimationState.FALL_SIDE_RIGHT,
        frames: 27, // 450ms at 60fps - rotation, shoulder roll, side sprawl
        fps: 60,
        loop: false,
        interruptible: false,
        priority: 8 as AnimationPriority,
        duration: 0.45,
      },
    ],
    // Ground state animations (지면 자세) - Breathing loops
    [
      AnimationState.GROUND_PRONE,
      {
        state: AnimationState.GROUND_PRONE,
        frames: 4, // Breathing loop on ground (face down)
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.GROUND_SUPINE,
      {
        state: AnimationState.GROUND_SUPINE,
        frames: 4, // Breathing loop on ground (face up)
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.GROUND_SIDE_LEFT,
      {
        state: AnimationState.GROUND_SIDE_LEFT,
        frames: 4, // Breathing loop on ground (left side)
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.GROUND_SIDE_RIGHT,
      {
        state: AnimationState.GROUND_SIDE_RIGHT,
        frames: 4, // Breathing loop on ground (right side)
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    // Recovery animations (기상 애니메이션) - Priority 9 (higher than falls)
    [
      AnimationState.RECOVERY_PRONE_STANDUP,
      {
        state: AnimationState.RECOVERY_PRONE_STANDUP,
        frames: 30, // 500ms at 60fps - push up from prone, rise to standing
        fps: 60,
        loop: false,
        interruptible: false, // Last 6 frames (100ms) are interruptible
        priority: 9 as AnimationPriority,
        duration: 0.5,
      },
    ],
    [
      AnimationState.RECOVERY_SUPINE_STANDUP,
      {
        state: AnimationState.RECOVERY_SUPINE_STANDUP,
        frames: 36, // 600ms at 60fps - sit up, roll forward, stand
        fps: 60,
        loop: false,
        interruptible: false, // Last 6 frames (100ms) are interruptible
        priority: 9 as AnimationPriority,
        duration: 0.6,
      },
    ],
    [
      AnimationState.RECOVERY_ROLL,
      {
        state: AnimationState.RECOVERY_ROLL,
        frames: 24, // 400ms at 60fps - roll to side, spring to feet (quick recovery)
        fps: 60,
        loop: false,
        interruptible: false, // Last 6 frames (100ms) are interruptible
        priority: 9 as AnimationPriority,
        duration: 0.4,
      },
    ],
    [
      AnimationState.RECOVERY_DEFENSIVE,
      {
        state: AnimationState.RECOVERY_DEFENSIVE,
        frames: 42, // 700ms at 60fps - slow rise with guard up (vulnerable but defended)
        fps: 60,
        loop: false,
        interruptible: false, // Last 6 frames (100ms) are interruptible
        priority: 9 as AnimationPriority,
        duration: 0.7,
      },
    ],
    // 180-degree turn animations (180도 회전 애니메이션)
    [
      AnimationState.TURN_LEFT,
      {
        state: AnimationState.TURN_LEFT,
        frames: 12, // 200ms at 60fps for 180° turn
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY, // Same priority as attacks/steps - committed action
        duration: 12 / 60,
      },
    ],
    [
      AnimationState.TURN_RIGHT,
      {
        state: AnimationState.TURN_RIGHT,
        frames: 12, // 200ms at 60fps for 180° turn
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY, // Same priority as attacks/steps - committed action
        duration: 12 / 60,
      },
    ],
    // Stance-specific guard animations (팔괘 방어 자세)
    [
      AnimationState.STANCE_GUARD_GEON,
      {
        state: AnimationState.STANCE_GUARD_GEON,
        frames: 6, // Breathing animation
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 6 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_TAE,
      {
        state: AnimationState.STANCE_GUARD_TAE,
        frames: 6, // Breathing animation
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 6 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_LI,
      {
        state: AnimationState.STANCE_GUARD_LI,
        frames: 4, // Controlled breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_JIN,
      {
        state: AnimationState.STANCE_GUARD_JIN,
        frames: 5, // Deep breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 5 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_SON,
      {
        state: AnimationState.STANCE_GUARD_SON,
        frames: 6, // Rhythmic breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 6 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_GAM,
      {
        state: AnimationState.STANCE_GUARD_GAM,
        frames: 6, // Flowing breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 6 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_GAN,
      {
        state: AnimationState.STANCE_GUARD_GAN,
        frames: 4, // Steady breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 4 / 60,
      },
    ],
    [
      AnimationState.STANCE_GUARD_GON,
      {
        state: AnimationState.STANCE_GUARD_GON,
        frames: 5, // Deep diaphragm breathing
        fps: 60,
        loop: true,
        interruptible: true,
        priority: 0 as AnimationPriority,
        duration: 5 / 60,
      },
    ],
    // Tactical step animations (전술적 발걸음)
    // 18 frames = 300ms at 60fps, 30cm distance per step
    [
      AnimationState.STEP_FORWARD,
      {
        state: AnimationState.STEP_FORWARD,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false, // Non-interruptible for commitment
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_BACK,
      {
        state: AnimationState.STEP_BACK,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_LEFT,
      {
        state: AnimationState.STEP_LEFT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_RIGHT,
      {
        state: AnimationState.STEP_RIGHT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_FORWARD_LEFT,
      {
        state: AnimationState.STEP_FORWARD_LEFT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_FORWARD_RIGHT,
      {
        state: AnimationState.STEP_FORWARD_RIGHT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_BACK_LEFT,
      {
        state: AnimationState.STEP_BACK_LEFT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    [
      AnimationState.STEP_BACK_RIGHT,
      {
        state: AnimationState.STEP_BACK_RIGHT,
        frames: 18,
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    // Footwork patterns (보법) - Korean martial arts specialized footwork
    // Circular step (원형보) - Lateral movement maintaining guard facing
    [
      AnimationState.FOOTWORK_CIRCULAR_LEFT,
      {
        state: AnimationState.FOOTWORK_CIRCULAR_LEFT,
        frames: 18, // 300ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false, // Committed footwork
        priority: STEP_PRIORITY, // Same as tactical steps
        duration: 0.3,
      },
    ],
    [
      AnimationState.FOOTWORK_CIRCULAR_RIGHT,
      {
        state: AnimationState.FOOTWORK_CIRCULAR_RIGHT,
        frames: 18, // 300ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.3,
      },
    ],
    // Pivot step (축족회전) - Rotation on planted foot
    [
      AnimationState.FOOTWORK_PIVOT_LEFT,
      {
        state: AnimationState.FOOTWORK_PIVOT_LEFT,
        frames: 15, // 250ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.25,
      },
    ],
    [
      AnimationState.FOOTWORK_PIVOT_RIGHT,
      {
        state: AnimationState.FOOTWORK_PIVOT_RIGHT,
        frames: 15, // 250ms at 60fps
        fps: 60,
        loop: false,
        interruptible: false,
        priority: STEP_PRIORITY,
        duration: 0.25,
      },
    ],
    // Slide step (미끄럼보) - Both feet move together
    [
      AnimationState.FOOTWORK_SLIDE_FORWARD,
      {
        state: AnimationState.FOOTWORK_SLIDE_FORWARD,
        frames: 12, // 200ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true, // Can be interrupted
        priority: 4 as AnimationPriority, // Same as defend
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_BACK,
      {
        state: AnimationState.FOOTWORK_SLIDE_BACK,
        frames: 12, // 200ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_LEFT,
      {
        state: AnimationState.FOOTWORK_SLIDE_LEFT,
        frames: 12, // 200ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_RIGHT,
      {
        state: AnimationState.FOOTWORK_SLIDE_RIGHT,
        frames: 12, // 200ms at 60fps
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    // Diagonal slides (미끄럼보 대각선) - both feet glide on the diagonal
    [
      AnimationState.FOOTWORK_SLIDE_FORWARD_LEFT,
      {
        state: AnimationState.FOOTWORK_SLIDE_FORWARD_LEFT,
        frames: 12,
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_FORWARD_RIGHT,
      {
        state: AnimationState.FOOTWORK_SLIDE_FORWARD_RIGHT,
        frames: 12,
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_BACK_LEFT,
      {
        state: AnimationState.FOOTWORK_SLIDE_BACK_LEFT,
        frames: 12,
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_BACK_RIGHT,
      {
        state: AnimationState.FOOTWORK_SLIDE_BACK_RIGHT,
        frames: 12,
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.2,
      },
    ],
    // L-slides (L자 미끄럼보) - advance, then cut sideways; two glide segments
    [
      AnimationState.FOOTWORK_SLIDE_L_LEFT,
      {
        state: AnimationState.FOOTWORK_SLIDE_L_LEFT,
        frames: 21, // 350ms at 60fps - two 175ms glide segments
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.35,
      },
    ],
    [
      AnimationState.FOOTWORK_SLIDE_L_RIGHT,
      {
        state: AnimationState.FOOTWORK_SLIDE_L_RIGHT,
        frames: 21,
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 4 as AnimationPriority,
        duration: 0.35,
      },
    ],
    // Shuffle step (섞음보) - Quick micro-adjustment
    [
      AnimationState.FOOTWORK_SHUFFLE,
      {
        state: AnimationState.FOOTWORK_SHUFFLE,
        frames: 15, // 250ms at 60fps — a readable 섞음보, not a teleport snap
        fps: 60,
        loop: false,
        interruptible: true,
        priority: 3 as AnimationPriority, // Same as stance_change
        duration: 0.25,
      },
    ],
  ]);

/**
 * What a fighter does between actions.
 *
 * @korean 기본자세
 */
export interface BasePosture {
  /** Stance whose guard is held while standing. */
  readonly stance?: TrigramStance;
  /** Locomotion held by the player; resumes after an action completes. */
  readonly locomotion?: AnimationState.WALK | AnimationState.RUN;
}

/** Frames in which a second direction key still counts as the same step. */
const STEP_REDIRECT_FRAMES = 6;

/** Ground state reached by a fall, or undefined when the state is not a fall. */
function getGroundStateForFall(
  state: AnimationState,
): AnimationState | undefined {
  if (!isFallState(state)) return undefined;
  const fallType = state.replace("fall_", "") as FallType;
  return `ground_${FALL_TO_GROUND_MAP[fallType]}` as AnimationState;
}

/**
 * Player Animation State Machine
 *
 * Manages animation state, transitions, and timing with frame-accurate updates.
 * Integrates priority system, automatic animation queueing, and event callbacks.
 *
 * **Animation Queue**: Enabled by default with max size 3 and timestamp-based
 * conflict resolution. Automatically queues animations that cannot execute
 * immediately and processes them when the current animation completes.
 *
 * @example
 * ```typescript
 * const machine = new PlayerAnimationStateMachine(DEFAULT_ANIMATION_CONFIGS, {
 *   onAnimationStart: (state) => console.log(`Started ${state}`),
 *   onAnimationComplete: (state) => console.log(`Completed ${state}`),
 *   onFrame: (frame, state) => {
 *     if (state === "attack" && frame === 6) {
 *       // Execute attack at midpoint (frame 6 of 12)
 *       executeAttackLogic();
 *     }
 *   }
 * });
 *
 * // Animation queue is enabled by default
 * // Use transitionToQueued() for automatic queueing
 * machine.transitionToQueued(AnimationState.ATTACK); // Queues if can't execute
 *
 * // Or use regular transitionTo() (no queueing)
 * machine.transitionTo(AnimationState.ATTACK); // Fails if can't execute
 *
 * // In game loop (useFrame)
 * useFrame((state, delta) => {
 *   const result = machine.update(delta);
 *   updatePlayerVisuals(result.state, result.frame);
 * });
 * ```
 *
 * @korean 플레이어애니메이션상태머신
 */
export class PlayerAnimationStateMachine {
  /**
   * Static mapping from TrigramStance to guard AnimationState
   * Prevents repeated object allocation in transitionToStanceGuard()
   * @korean 자세방어상태맵
   */
  private static readonly GUARD_STATE_MAP: Record<
    TrigramStance,
    AnimationState
  > = {
    [TrigramStance.GEON]: AnimationState.STANCE_GUARD_GEON,
    [TrigramStance.TAE]: AnimationState.STANCE_GUARD_TAE,
    [TrigramStance.LI]: AnimationState.STANCE_GUARD_LI,
    [TrigramStance.JIN]: AnimationState.STANCE_GUARD_JIN,
    [TrigramStance.SON]: AnimationState.STANCE_GUARD_SON,
    [TrigramStance.GAM]: AnimationState.STANCE_GUARD_GAM,
    [TrigramStance.GAN]: AnimationState.STANCE_GUARD_GAN,
    [TrigramStance.GON]: AnimationState.STANCE_GUARD_GON,
  };

  /**
   * Static reverse mapping from guard AnimationState to TrigramStance
   * Prevents repeated object allocation in getCurrentGuardStance()
   * @korean 방어상태자세맵
   */
  private static readonly STANCE_FROM_GUARD_MAP: Record<string, TrigramStance> =
    {
      [AnimationState.STANCE_GUARD_GEON]: TrigramStance.GEON,
      [AnimationState.STANCE_GUARD_TAE]: TrigramStance.TAE,
      [AnimationState.STANCE_GUARD_LI]: TrigramStance.LI,
      [AnimationState.STANCE_GUARD_JIN]: TrigramStance.JIN,
      [AnimationState.STANCE_GUARD_SON]: TrigramStance.SON,
      [AnimationState.STANCE_GUARD_GAM]: TrigramStance.GAM,
      [AnimationState.STANCE_GUARD_GAN]: TrigramStance.GAN,
      [AnimationState.STANCE_GUARD_GON]: TrigramStance.GON,
    };

  private currentState: AnimationState = AnimationState.IDLE;
  private frameIndex = 0;
  private timeAccumulator = 0;
  private previousState: AnimationState | null = null;
  private basePosture: BasePosture = {};
  private justStarted = false;
  private justCompleted = false;

  /**
   * Current stance transition data (null when not in stance_change animation)
   *
   * **Korean**: 현재 자세 전환 데이터
   *
   * Tracks the active stance transition for use during stance_change animation.
   * Provides access to keyframes and blend weights for smooth interpolation.
   *
   * @korean 현재자세전환데이터
   */
  private currentStanceTransition: StanceTransition | null = null;

  /**
   * Motion prediction state for latency reduction
   *
   * **Korean**: 동작 예측 상태
   *
   * Tracks animation velocities for motion prediction to reduce perceived latency.
   * Updated each frame with velocity calculations for smooth anticipation.
   *
   * @korean 동작예측상태
   */
  private motionPrediction: MotionPredictionState =
    createMotionPredictionState();

  /**
   * Enable motion prediction for latency reduction
   *
   * **Korean**: 동작 예측 활성화
   *
   * When enabled, predicts future animation frames based on current velocity
   * to reduce perceived input latency by 16-33ms (1-2 frames at 60fps).
   *
   * @korean 동작예측활성화
   */
  private enableMotionPrediction: boolean = false;

  /**
   * Motion prediction time ahead (seconds)
   *
   * **Korean**: 예측 시간
   *
   * How far ahead to predict motion (default: 1 frame = 16.67ms at 60fps).
   * Typical range: 0.016-0.033 seconds for <50ms total latency.
   *
   * @korean 예측시간
   */
  private predictionTimeAhead: number = 0.01667; // 1 frame at 60fps

  /**
   * Previous keyframe for motion prediction velocity calculation
   *
   * **Korean**: 이전 키프레임
   *
   * @korean 이전키프레임
   */
  private previousKeyframe: AnimationKeyframe | null = null;

  /**
   * Preferred easing function for smooth transitions
   *
   * **Korean**: 선호 이징 함수
   *
   * Default easing curve for animation blending and transitions.
   * Can be overridden per animation or transition.
   *
   * @korean 선호이징함수
   */
  private preferredEasing: EasingName = "natural-motion";

  /**
   * Animation queue for pending animations
   *
   * **Korean**: 애니메이션 대기열
   *
   * Stores animation requests that couldn't be executed immediately
   * due to non-interruptible animations or priority conflicts.
   * Processed automatically when current animation completes.
   *
   * Enabled by default with max size 3 and timestamp-based conflict resolution.
   * Can be disabled with disableQueue() or reconfigured with enableQueue().
   *
   * @korean 애니메이션대기열
   */
  private animationQueue: AnimationQueue | null = new AnimationQueue(
    3,
    "timestamp",
  );

  /**
   * Conflict resolution strategy for equal-priority animations
   *
   * **Korean**: 충돌 해결 전략
   *
   * Determines how to resolve conflicts when multiple animations
   * have equal priority. Default: timestamp (FIFO).
   *
   * @korean 충돌해결전략
   */
  private conflictStrategy: ConflictResolutionStrategy = "timestamp";

  /**
   * Create a new animation state machine
   *
   * Clones the provided config map so per-instance mutations
   * (e.g. dynamic attack duration) don't affect shared defaults.
   *
   * @param animations - Map of animation configurations (cloned internally)
   * @param events - Optional event callbacks
   *
   * @korean 생성자
   */
  private readonly animations: Map<AnimationState, MutableAnimationConfig>;

  constructor(
    animations: Map<AnimationState, AnimationConfig>,
    private readonly events?: AnimationEvents,
  ) {
    // Clone so we can safely mutate per-instance (e.g. attack duration)
    this.animations = new Map(
      Array.from(animations.entries()).map(([k, v]) => [k, { ...v }]),
    );
  }

  /**
   * Update animation state with delta time
   *
   * Call this in useFrame for 60fps updates.
   * Handles frame progression, looping, and completion.
   *
   * @param deltaTime - Time elapsed since last update (in seconds)
   * @returns Animation update result with current state and frame
   *
   * @korean 업데이트
   */
  update(deltaTime: number): AnimationUpdateResult {
    const currentAnim = this.animations.get(this.currentState);
    if (!currentAnim) {
      return {
        state: this.currentState,
        frame: 0,
        progress: 0,
        justCompleted: false,
        justStarted: false,
      };
    }

    // Reset just started/completed flags
    const wasJustStarted = this.justStarted;
    this.justStarted = false;
    const previousJustCompleted = this.justCompleted;
    this.justCompleted = false;

    // Accumulate time
    this.timeAccumulator += deltaTime;
    const frameDuration = 1 / currentAnim.fps;

    // Advance every elapsed frame so slow renderers keep real-time timing.
    // Entering another state clears the accumulator and ends the loop.
    while (this.timeAccumulator >= frameDuration) {
      const previousFrame = this.frameIndex;
      this.frameIndex++;
      this.timeAccumulator -= frameDuration;

      // Emit frame event
      if (this.events?.onFrame && previousFrame !== this.frameIndex) {
        this.events.onFrame(this.frameIndex, this.currentState);
      }

      // Handle animation completion
      if (this.frameIndex >= currentAnim.frames) {
        if (currentAnim.loop) {
          // Loop back to start
          this.frameIndex = 0;
        } else {
          this.completeCurrentAnimation(currentAnim);
        }
      }
    }

    const progress =
      currentAnim.frames > 0 ? this.frameIndex / currentAnim.frames : 0;

    return {
      state: this.currentState,
      frame: this.frameIndex,
      progress,
      justCompleted: previousJustCompleted,
      justStarted: wasJustStarted,
    };
  }

  /**
   * Attempt to transition to a new animation state
   *
   * Checks transition rules and priority system before transitioning.
   *
   * @param newState - Target animation state
   * @returns Whether transition was successful
   *
   * @example
   * ```typescript
   * // Successful transitions
   * machine.transitionTo("walk"); // idle -> walk
   * machine.transitionTo("attack"); // walk -> attack
   *
   * // Failed transition (invalid or lower priority)
   * machine.transitionTo("walk"); // attack -> walk (blocked, must complete first)
   * ```
   *
   * @korean 상태전환
   */
  transitionTo(newState: AnimationState): boolean {
    if (!this.canTransitionTo(newState)) return false;
    const currentAnim = this.animations.get(this.currentState);

    // Emit interrupt event if current animation wasn't completed
    if (this.frameIndex < (currentAnim?.frames ?? 0) - 1) {
      if (this.events?.onAnimationInterrupted) {
        this.events.onAnimationInterrupted(this.currentState, newState);
      }
    }

    this.justCompleted = false;
    this.enterState(newState);
    return true;
  }

  /** Whether rules and priority allow entering a state right now. @korean 전환가능여부 */
  canTransitionTo(newState: AnimationState): boolean {
    if (!this.animations.has(newState)) {
      return false;
    }
    // Footwork chains into footwork (보법 연결): any step, slide, circular,
    // pivot or shuffle may flow straight into the next one — including
    // restarting the same step — because the tracker keeps the distance
    // already covered. Attacks and every other action still respect the
    // committed-step priority rules below.
    if (
      isFootMovementState(this.currentState) &&
      isFootMovementState(newState)
    ) {
      return true;
    }
    if (
      this.currentState === newState ||
      !isTransitionAllowed(this.currentState, newState)
    ) {
      return false;
    }
    const config = this.animations.get(this.currentState);
    return (
      !config ||
      canInterrupt(this.currentState, newState, config.interruptible)
    );
  }

  /**
   * Turn a step that has only just begun into another one.
   *
   * Two keys of a diagonal never land on the same frame, so the first arrives
   * as a cardinal step. Steps are committed, but not before both keys are down.
   *
   * @returns Whether the step was redirected
   * @korean 보법방향수정
   */
  redirectStep(newState: AnimationState): boolean {
    const current = this.currentState;
    const extendsCurrent =
      current !== newState &&
      current.startsWith("step_") &&
      newState.startsWith("step_") &&
      (newState.startsWith(`${current}_`) ||
        newState.endsWith(current.replace("step", "")));
    if (!extendsCurrent || this.frameIndex > STEP_REDIRECT_FRAMES) return false;
    this.enterState(newState);
    return true;
  }

  /**
   * Finish a non-looping animation and settle into the follow-up state.
   *
   * The completion callback may start its own follow-up; that choice is kept.
   * Otherwise falls lead to the ground, held states (KO, ground) stay on their
   * last frame, and everything else returns to the base posture.
   *
   * @korean 애니메이션완료처리
   */
  private completeCurrentAnimation(config: AnimationConfig): void {
    const completed = this.currentState;
    this.justCompleted = true;
    this.events?.onAnimationComplete?.(completed);
    if (this.currentState !== completed || this.frameIndex === 0) return;

    if (
      completed === AnimationState.IDLE ||
      completed === AnimationState.KO ||
      completed.startsWith("ground_")
    ) {
      this.frameIndex = config.frames - 1;
      return;
    }

    const groundState = getGroundStateForFall(completed);
    if (groundState) {
      this.enterState(groundState);
      return;
    }

    this.enterState(this.getBaseState());
    if (!completed.startsWith("recovery_")) this.processNextQueuedAnimation();
  }

  /** Enter a state without consulting rules or priority. @korean 상태진입 */
  private enterState(state: AnimationState): void {
    if (this.currentState === AnimationState.STANCE_CHANGE) {
      this.clearStanceTransition();
    }
    this.previousState = this.currentState;
    this.currentState = state;
    this.frameIndex = 0;
    this.timeAccumulator = 0;
    this.justStarted = true;
    this.events?.onAnimationStart?.(state);
  }

  /**
   * State the fighter rests in between actions: held locomotion first, then
   * the guard of the owned stance, then plain idle when no stance is owned.
   *
   * @korean 기본자세상태
   */
  getBaseState(): AnimationState {
    if (this.basePosture.locomotion) return this.basePosture.locomotion;
    const { stance } = this.basePosture;
    return stance
      ? PlayerAnimationStateMachine.GUARD_STATE_MAP[stance]
      : AnimationState.IDLE;
  }

  /**
   * Declare the fighter's stance and held locomotion.
   *
   * Applied immediately when the fighter is resting or moving, and used as the
   * settle target when a running action completes.
   *
   * @returns Whether the current state changed
   * @korean 기본자세설정
   */
  setBasePosture(posture: BasePosture): boolean {
    this.basePosture = posture;
    const target = this.getBaseState();
    if (!isPostureState(this.currentState) || this.currentState === target) {
      return false;
    }
    this.enterState(target);
    return true;
  }

  /**
   * Transition to ATTACK state with a technique-specific duration.
   *
   * The default ATTACK config is 200ms (12 frames), but real techniques
   * range from 350ms to 1200ms. This method overrides the ATTACK frame
   * count to match the actual skeletal animation duration so the state
   * machine stays in ATTACK for the full technique.
   *
   * @param durationSeconds - The skeletal animation duration in seconds
   * @returns Whether transition was successful
   *
   * @example
   * ```typescript
   * // Jab animation is 0.55s (TECHNIQUE_TIMING.FAST)
   * machine.transitionToAttack(0.55);
   * ```
   *
   * @korean 공격전환 (기술별 지속시간)
   */
  transitionToAttack(durationSeconds: number): boolean {
    const attackConfig = this.animations.get(AnimationState.ATTACK);
    // A refused attack must not change the timing of the one being played.
    if (!this.canTransitionTo(AnimationState.ATTACK)) return false;
    if (attackConfig) {
      const fps = attackConfig.fps || 60;
      attackConfig.frames = Math.max(1, Math.round(durationSeconds * fps));
      attackConfig.duration = durationSeconds;
    }
    return this.transitionTo(AnimationState.ATTACK);
  }

  /**
   * Get current animation state
   *
   * @returns Current animation state
   * @korean 현재상태가져오기
   */
  getCurrentState(): AnimationState {
    return this.currentState;
  }

  /**
   * Get current frame index
   *
   * @returns Current frame index (0 to frames-1)
   * @korean 현재프레임가져오기
   */
  getCurrentFrame(): number {
    return this.frameIndex;
  }

  /**
   * Get previous animation state
   *
   * @returns Previous animation state or null
   * @korean 이전상태가져오기
   */
  getPreviousState(): AnimationState | null {
    return this.previousState;
  }

  /**
   * Get current animation configuration
   *
   * @returns Current animation config or undefined
   * @korean 현재애니메이션설정가져오기
   */
  getCurrentAnimation(): AnimationConfig | undefined {
    return this.animations.get(this.currentState);
  }

  /**
   * Reset animation state machine to idle
   *
   * @korean 초기화
   */
  reset(): void {
    this.clearStanceTransition();
    this.currentState = this.getBaseState();
    this.frameIndex = 0;
    this.timeAccumulator = 0;
    this.previousState = null;
    this.justStarted = false;
    this.justCompleted = false;
  }

  /**
   * Get full internal state (for debugging/testing)
   *
   * @returns Current state machine state
   * @korean 상태가져오기
   */
  getState(): AnimationMachineState {
    return {
      currentState: this.currentState,
      frameIndex: this.frameIndex,
      timeAccumulator: this.timeAccumulator,
      isPlaying: true,
      previousState: this.previousState,
    };
  }

  /**
   * Transition to stance-specific guard animation
   *
   * Convenience method to transition to a stance guard based on trigram stance.
   * Automatically maps trigram stance to corresponding guard animation state.
   *
   * @param stance - Trigram stance identifier
   * @returns Whether transition was successful
   *
   * @example
   * ```typescript
   * // When player changes to Fire stance
   * machine.transitionToStanceGuard(TrigramStance.LI);
   * // Internally transitions to "stance_guard_li" animation state
   * ```
   *
   * @korean 자세방어전환
   */
  transitionToStanceGuard(stance: TrigramStance): boolean {
    const guardAnimationState =
      PlayerAnimationStateMachine.GUARD_STATE_MAP[stance];

    // Verify the guard animation exists in our configs
    if (!guardAnimationState || !this.animations.has(guardAnimationState)) {
      console.warn(`No guard animation configured for stance: ${stance}`);
      return false;
    }

    return this.transitionTo(guardAnimationState);
  }

  /**
   * Check if current animation is a stance guard
   *
   * @returns True if currently in a stance guard animation
   * @korean 자세방어상태확인
   */
  isInStanceGuard(): boolean {
    return this.currentState.startsWith("stance_guard_");
  }

  /**
   * Get current guard stance if in a guard animation
   *
   * @returns Trigram stance or null if not in guard
   * @korean 현재방어자세가져오기
   */
  getCurrentGuardStance(): TrigramStance | null {
    if (!this.isInStanceGuard()) {
      return null;
    }

    const stance =
      PlayerAnimationStateMachine.STANCE_FROM_GUARD_MAP[this.currentState];

    // Validate that we got a valid stance
    if (!stance) {
      console.warn(`Invalid guard state detected: ${this.currentState}`);
      return null;
    }

    return stance;
  }

  /**
   * Transition to stance_change animation with specific stance transition data
   *
   * **Korean**: 자세 전환 애니메이션 시작
   *
   * Initiates a stance change animation with the specific transition data
   * from the 64-transition matrix. This provides stance-specific keyframes
   * and blend weights for smooth interpolation.
   *
   * @param fromStance - Source trigram stance
   * @param toStance - Target trigram stance
   * @returns Whether transition was successful
   *
   * @example
   * ```typescript
   * // Start transition from Heaven to Lake stance
   * const success = machine.transitionToStanceChange(
   *   TrigramStance.GEON,
   *   TrigramStance.TAE
   * );
   *
   * if (success) {
   *   // During update loop, use getStanceTransitionBlend() to interpolate
   *   const blend = machine.getStanceTransitionBlend();
   *   if (blend) {
   *     // Apply blend weights to stance poses
   *     applyStanceBlend(blend);
   *   }
   * }
   * ```
   *
   * @korean 자세전환애니메이션시작
   */
  transitionToStanceChange(
    fromStance: TrigramStance,
    toStance: TrigramStance,
  ): boolean {
    // Get the specific transition data from the 64-transition matrix
    const transitionData = getStanceTransition(fromStance, toStance);

    if (!transitionData) {
      console.warn(
        `[AnimationStateMachine] No transition data found for ${fromStance} -> ${toStance}`,
      );
      return false;
    }

    // Store current transition data in case we need to restore it
    const previousTransitionData = this.currentStanceTransition;

    // Temporarily set the new transition data
    this.currentStanceTransition = transitionData;

    // Initiate the stance_change animation
    const success = this.transitionTo(AnimationState.STANCE_CHANGE);

    // If transition failed, restore previous transition data
    if (!success) {
      this.currentStanceTransition = previousTransitionData;
    }

    return success;
  }

  /**
   * Get current stance transition data
   *
   * **Korean**: 현재 자세 전환 데이터 가져오기
   *
   * Returns the active stance transition data during stance_change animation.
   * Null if not currently in a stance transition.
   *
   * @returns Current stance transition or null
   *
   * @korean 현재자세전환데이터가져오기
   */
  getCurrentStanceTransition(): StanceTransition | null {
    return this.currentStanceTransition;
  }

  /**
   * Get interpolated blend weights for current stance transition frame
   *
   * **Korean**: 현재 프레임 블렌드 가중치
   *
   * Returns the interpolated blend data for the current frame during
   * stance_change animation. Uses the keyframe data from the transition
   * matrix to provide smooth stance interpolation.
   *
   * @returns Blend data with stance and weight, or null if not in transition
   *
   * @example
   * ```typescript
   * // In rendering loop during stance transition
   * const blend = machine.getStanceTransitionBlend();
   * if (blend) {
   *   console.log(`Frame ${blend.frame}: ${blend.stance} at ${blend.blend}x weight`);
   *   // Apply blended pose: blend.blend * targetPose + (1 - blend.blend) * sourcePose
   * }
   * ```
   *
   * @korean 현재프레임블렌드가중치
   */
  getStanceTransitionBlend(): {
    frame: number;
    stance: TrigramStance | "neutral";
    blend: number;
  } | null {
    // Only valid during stance_change animation
    if (
      this.currentState !== AnimationState.STANCE_CHANGE ||
      !this.currentStanceTransition
    ) {
      return null;
    }

    const keyframes = this.currentStanceTransition.keyframes;
    const currentFrame = this.frameIndex;

    // Find the two keyframes to interpolate between
    let prevKeyframe = keyframes[0];
    let nextKeyframe = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
      if (
        keyframes[i].frame <= currentFrame &&
        keyframes[i + 1].frame > currentFrame
      ) {
        prevKeyframe = keyframes[i];
        nextKeyframe = keyframes[i + 1];
        break;
      }
    }

    // If we're exactly on a keyframe, return it directly
    const exactKeyframe = keyframes.find((kf) => kf.frame === currentFrame);
    if (exactKeyframe) {
      return {
        frame: currentFrame,
        stance: exactKeyframe.stance,
        blend: exactKeyframe.blend,
      };
    }

    // Linear interpolation between keyframes
    const frameRange = nextKeyframe.frame - prevKeyframe.frame;
    const frameProgress =
      frameRange > 0 ? (currentFrame - prevKeyframe.frame) / frameRange : 0;

    const interpolatedBlend =
      prevKeyframe.blend +
      (nextKeyframe.blend - prevKeyframe.blend) * frameProgress;

    // Use the next keyframe's stance as we're transitioning towards it
    return {
      frame: currentFrame,
      stance: nextKeyframe.stance,
      blend: interpolatedBlend,
    };
  }

  /**
   * Check if currently in a stance transition animation
   *
   * **Korean**: 자세 전환 중 확인
   *
   * @returns True if currently executing a stance_change animation
   * @korean 자세전환중확인
   */
  isInStanceTransition(): boolean {
    return (
      this.currentState === AnimationState.STANCE_CHANGE &&
      this.currentStanceTransition !== null
    );
  }

  /**
   * Clear stance transition data (called automatically when transition completes)
   *
   * **Korean**: 자세 전환 데이터 초기화
   *
   * @internal
   * @korean 자세전환데이터초기화
   */
  private clearStanceTransition(): void {
    this.currentStanceTransition = null;
  }

  /**
   * Enable or disable motion prediction
   *
   * **Korean**: 동작 예측 설정
   *
   * Enables motion prediction to reduce perceived input latency by predicting
   * future animation frames based on current velocity (1-2 frames ahead).
   *
   * @param enabled - Whether to enable motion prediction
   * @param predictionTime - Optional: time ahead to predict (default: 16.67ms)
   *
   * @example
   * ```typescript
   * // Enable motion prediction for 1 frame (16.67ms at 60fps)
   * machine.setMotionPrediction(true);
   *
   * // Enable with 2 frames prediction (33.33ms)
   * machine.setMotionPrediction(true, 0.03333);
   * ```
   *
   * @korean 동작예측설정
   */
  setMotionPrediction(enabled: boolean, predictionTime?: number): void {
    this.enableMotionPrediction = enabled;
    if (predictionTime !== undefined) {
      // Clamp to 50ms maximum for <50ms total latency
      this.predictionTimeAhead = Math.min(predictionTime, 0.05);
    }
  }

  /**
   * Get motion prediction state
   *
   * **Korean**: 동작 예측 상태 가져오기
   *
   * @returns Current motion prediction state
   * @korean 동작예측상태가져오기
   */
  getMotionPredictionState(): MotionPredictionState {
    return this.motionPrediction;
  }

  /**
   * Check if motion prediction is enabled
   *
   * **Korean**: 동작 예측 활성화 확인
   *
   * @returns True if motion prediction is enabled
   * @korean 동작예측활성화확인
   */
  isMotionPredictionEnabled(): boolean {
    return this.enableMotionPrediction;
  }

  /**
   * Set preferred easing function for transitions
   *
   * **Korean**: 선호 이징 함수 설정
   *
   * Sets the default easing curve for animation transitions.
   * Can use presets like "natural-motion", "smooth-transition", etc.
   *
   * @param easingName - Easing function name
   *
   * @example
   * ```typescript
   * // Use natural motion for Korean martial arts
   * machine.setPreferredEasing("natural-motion");
   *
   * // Use explosive power for strike animations
   * machine.setPreferredEasing("explosive-power");
   * ```
   *
   * @korean 선호이징함수설정
   */
  setPreferredEasing(easingName: EasingName): void {
    this.preferredEasing = easingName;
  }

  /**
   * Get preferred easing function
   *
   * **Korean**: 선호 이징 함수 가져오기
   *
   * @returns Current preferred easing name
   * @korean 선호이징함수가져오기
   */
  getPreferredEasing(): EasingName {
    return this.preferredEasing;
  }

  /**
   * Update motion prediction with skeletal keyframe data
   *
   * **Korean**: 동작 예측 업데이트
   *
   * This should be called from the skeletal animation layer when applying
   * interpolated keyframes to the rig. It updates velocity tracking for
   * motion prediction to reduce perceived latency.
   *
   * Integration point: Call this from your skeletal animation system after
   * computing the current interpolated keyframe (e.g., from getInterpolatedKeyframe).
   *
   * @param currentKeyframe - Current skeletal animation keyframe with bone positions/rotations
   * @param deltaTime - Time elapsed since last update
   *
   * @example
   * ```typescript
   * // In your skeletal animation update loop:
   * const currentKeyframe = getInterpolatedKeyframe(animation, time);
   *
   * // Update motion prediction (for next frame)
   * if (machine.isMotionPredictionEnabled()) {
   *   machine.updateMotionPredictionState(currentKeyframe, deltaTime);
   * }
   *
   * // Apply keyframe to rig
   * applyKeyframeToRig(rig, currentKeyframe);
   * ```
   *
   * @korean 동작예측업데이트
   */
  updateMotionPredictionState(
    currentKeyframe: AnimationKeyframe,
    deltaTime: number,
  ): void {
    if (!this.enableMotionPrediction) {
      return;
    }

    // Update velocity tracking if we have a previous keyframe
    if (this.previousKeyframe) {
      this.motionPrediction = updateMotionPrediction(
        this.motionPrediction,
        this.previousKeyframe,
        currentKeyframe,
        deltaTime,
      );
    }

    // Store current keyframe for next update
    this.previousKeyframe = currentKeyframe;
  }

  /**
   * Get predicted future keyframe for latency reduction
   *
   * **Korean**: 예측된 미래 키프레임 가져오기
   *
   * Returns a keyframe predicted ahead by predictionTimeAhead (default: 1 frame).
   * This reduces perceived input latency by showing where the animation will be
   * in the near future rather than where it currently is.
   *
   * Integration point: Use this instead of the current keyframe when applying
   * to the rig if motion prediction is enabled.
   *
   * @param currentKeyframe - Current skeletal animation keyframe
   * @returns Predicted future keyframe, or current if prediction disabled
   *
   * @example
   * ```typescript
   * // In your skeletal animation update loop:
   * let keyframeToApply = currentKeyframe;
   *
   * if (machine.isMotionPredictionEnabled()) {
   *   keyframeToApply = machine.getPredictedKeyframe(currentKeyframe);
   * }
   *
   * applyKeyframeToRig(rig, keyframeToApply);
   * ```
   *
   * @korean 예측키프레임가져오기
   */
  getPredictedKeyframe(currentKeyframe: AnimationKeyframe): AnimationKeyframe {
    if (!this.enableMotionPrediction || !this.previousKeyframe) {
      return currentKeyframe;
    }

    return predictFutureKeyframe(
      currentKeyframe,
      this.motionPrediction,
      this.predictionTimeAhead,
    );
  }

  // ===== Animation Queue Methods (애니메이션 대기열) =====

  /**
   * Enable or reconfigure animation queue system
   *
   * **Korean**: 애니메이션 대기열 활성화/재설정
   *
   * The queue is enabled by default. Use this method to reconfigure the
   * queue size or conflict resolution strategy.
   *
   * @param maxSize - Maximum queue size (default: 3)
   * @param conflictStrategy - Conflict resolution strategy (default: "timestamp")
   *
   * @example
   * ```typescript
   * // Queue is enabled by default, but you can reconfigure it
   * machine.enableQueue(5, "requested");
   * ```
   *
   * @korean 대기열활성화
   */
  enableQueue(
    maxSize: number = 3,
    conflictStrategy: ConflictResolutionStrategy = "timestamp",
  ): void {
    this.animationQueue = new AnimationQueue(maxSize, conflictStrategy);
    this.conflictStrategy = conflictStrategy;
  }

  /**
   * Disable animation queue system
   *
   * **Korean**: 애니메이션 대기열 비활성화
   *
   * Disables the queue and clears any pending animations.
   *
   * @korean 대기열비활성화
   */
  disableQueue(): void {
    this.animationQueue = null;
  }

  /**
   * Check if queue is enabled
   *
   * **Korean**: 대기열 활성화 여부
   *
   * @returns True if queue is enabled
   * @korean 대기열활성화여부
   */
  isQueueEnabled(): boolean {
    return this.animationQueue !== null;
  }

  /**
   * Attempt to transition to a new animation state with queue support
   *
   * **Korean**: 대기열 지원 상태 전환
   *
   * Enhanced version of transitionTo() that automatically queues animations
   * when they cannot be executed immediately. Since the queue is enabled by
   * default, this is the recommended method for animation transitions.
   *
   * The queued animation will be automatically processed when the current
   * animation completes, following priority and conflict resolution rules.
   *
   * @param newState - Target animation state
   * @returns Whether transition was successful, queued, or failed
   *
   * @example
   * ```typescript
   * // Queue is enabled by default
   * const result = machine.transitionToQueued(AnimationState.ATTACK);
   * // Returns "success" if transitioned immediately
   * // Returns "queued" if couldn't interrupt but was queued
   * // Returns "failed" if queue is full or disabled
   * ```
   *
   * @korean 대기열상태전환
   */
  transitionToQueued(
    newState: AnimationState,
  ): "success" | "queued" | "failed" {
    // Try normal transition first
    const timestamp = performance.now();
    const priority = this.animations.get(newState)?.priority ?? 0;

    const success = this.transitionTo(newState);
    if (success) {
      return "success";
    }

    // If transition failed and queue is enabled, try to enqueue
    if (this.animationQueue) {
      const request: AnimationRequest = {
        state: newState,
        timestamp,
        priority,
      };

      const enqueued = this.animationQueue.enqueue(request);
      return enqueued ? "queued" : "failed";
    }

    return "failed";
  }

  /**
   * Process next queued animation if available
   *
   * **Korean**: 다음 대기열 애니메이션 처리
   *
   * Should be called automatically when an animation completes.
   * Dequeues and executes the highest priority pending animation.
   *
   * @returns Whether a queued animation was executed
   *
   * @internal
   * @korean 다음대기열처리
   */
  private processNextQueuedAnimation(): boolean {
    if (!this.animationQueue || this.animationQueue.isEmpty()) {
      return false;
    }

    const nextRequest = this.animationQueue.dequeue();
    if (!nextRequest) {
      return false;
    }

    // Try to execute the queued animation
    const success = this.transitionTo(nextRequest.state);

    if (!success) {
      // Log failure so queued animations do not disappear silently
      // Korean: 대기열 애니메이션 전이가 실패했음을 로그로 남깁니다.
      // This helps diagnose cases where transition rules, missing states,
      // or priority conflicts prevent a queued animation from playing.
      console.warn(
        "[AnimationStateMachine] Failed to transition to queued animation state",
        {
          requestedState: nextRequest.state,
          currentState: this.currentState,
        },
      );
    }

    return success;
  }

  /**
   * Get current animation queue state
   *
   * **Korean**: 현재 대기열 상태
   *
   * Returns information about the current queue state for debugging
   * or UI display.
   *
   * @returns Queue state information
   *
   * @korean 현재대기열상태
   */
  getQueueState(): {
    enabled: boolean;
    size: number;
    maxSize: number;
    pending: readonly AnimationRequest[];
  } {
    if (!this.animationQueue) {
      return {
        enabled: false,
        size: 0,
        maxSize: 0,
        pending: [],
      };
    }

    return {
      enabled: true,
      size: this.animationQueue.size(),
      maxSize: this.animationQueue.getMaxSize(),
      pending: this.animationQueue.getAll(),
    };
  }

  /**
   * Clear all pending queued animations
   *
   * **Korean**: 모든 대기열 초기화
   *
   * Removes all pending animations from the queue.
   *
   * @korean 모든대기열초기화
   */
  clearQueue(): void {
    this.animationQueue?.clear();
  }

  /**
   * Set conflict resolution strategy
   *
   * **Korean**: 충돌 해결 전략 설정
   *
   * Changes the strategy used to resolve equal-priority conflicts.
   *
   * @param strategy - Conflict resolution strategy
   *
   * @korean 충돌해결전략설정
   */
  setConflictStrategy(strategy: ConflictResolutionStrategy): void {
    this.conflictStrategy = strategy;

    // Keep the animation queue's strategy in sync with the state machine
    if (this.animationQueue) {
      this.animationQueue.setConflictStrategy(strategy);
    }
  }

  /**
   * Get current conflict resolution strategy
   *
   * **Korean**: 충돌 해결 전략 가져오기
   *
   * @returns Current conflict resolution strategy
   * @korean 충돌해결전략가져오기
   */
  getConflictStrategy(): ConflictResolutionStrategy {
    return this.conflictStrategy;
  }

  /**
   * Dispose of the animation state machine
   *
   * **Korean**: 애니메이션 상태 머신 해제
   *
   * Clears all internal state, queues, and references to prevent memory leaks.
   * Should be called when the state machine is no longer needed (e.g., component unmount).
   *
   * @korean 애니메이션상태머신해제
   */
  dispose(): void {
    // Clear animation queue
    this.animationQueue?.clear();
    this.animationQueue = null;

    // Clear stance transition data
    this.currentStanceTransition = null;

    // Clear motion prediction state
    this.motionPrediction = createMotionPredictionState();
    this.previousKeyframe = null;

    // Reset state to initial values
    this.currentState = AnimationState.IDLE;
    this.previousState = AnimationState.IDLE;
    this.frameIndex = 0;
    this.timeAccumulator = 0;
    this.justStarted = false;
    this.justCompleted = false;
  }
}
