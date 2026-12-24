/**
 * useFighterFootwork - one fighter's movement, guard and steps.
 *
 * Connects the three things that must agree for a fighter to stay in guard:
 * the animation state machine, the world position and the stance. Used by every
 * fighter on screen, so the player, the AI and the trainee move alike.
 *
 * @module hooks/useFighterFootwork
 * @category Combat Hooks
 * @korean 보법훅
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Position, TrigramStance } from "../types/common";
import { isPostureState } from "../systems/animation/core/AnimationTransitions";
import { AnimationState } from "../systems/animation/core/types";
import {
  getMoveDirection,
  getStepSpec,
  planStep,
  StepMotionTracker,
  type GroundVector,
  type MoveDirection,
} from "../systems/movement/StepMotion";
import type { UsePlayerAnimationReturn } from "./usePlayerAnimation";

/** What a fighter is asked to do and how to move them. @korean 보법설정 */
export interface FighterFootworkOptions {
  readonly animation: UsePlayerAnimationReturn;
  readonly stance: TrigramStance;
  /** World direction of travel, or undefined when standing. */
  readonly heading?: GroundVector;
  readonly isRunning?: boolean;
  /** Yaw in radians; fighters face their opponent while moving. */
  readonly facing: number;
  /** Moves the body; steps need it. */
  readonly moveBy?: (delta: Position) => void;
}

/** Outcome of asking for a step. @korean 보법결과 */
export type StepResult = "started" | "refused" | "exhausted" | "unknown";

export interface FighterFootwork {
  /** The fighter's animation; its `update` also carries steps across the floor. */
  readonly animation: UsePlayerAnimationReturn;
  /** Travel relative to the fighter, for the model. */
  readonly moveDirection?: MoveDirection;
  /**
   * Perform a `step_*` or `footwork_*` action.
   *
   * @param action - Action name from the keyboard
   * @param stamina - Stamina available; omit when steps are free
   * @param onStaminaSpent - Receives the cost of an accepted step
   */
  readonly step: (
    action: string,
    stamina?: number,
    onStaminaSpent?: (cost: number) => void,
  ) => StepResult;
}

/** Yaw that makes `from` face `to`. @korean 대면각도 */
export function getFacing(from: Position, to: Position): number {
  return Math.atan2(to.x - from.x, to.y - from.y);
}

/** Direction of held movement keys, or undefined when none is held. */
export function getKeyHeading(keys: {
  readonly up: boolean;
  readonly down: boolean;
  readonly left: boolean;
  readonly right: boolean;
}): GroundVector | undefined {
  // Up and right win over their opposites, as in the movement physics.
  const x = keys.right ? 1 : keys.left ? -1 : 0;
  const z = keys.up ? -1 : keys.down ? 1 : 0;
  return x || z ? { x, z } : undefined;
}

/**
 * @korean 보법훅사용
 */
export function useFighterFootwork(
  options: FighterFootworkOptions,
): FighterFootwork {
  const { animation, stance, heading, isRunning = false, facing, moveBy } = options;
  const {
    currentState,
    redirectStep,
    setBasePosture,
    transitionTo,
    update: updateAnimation,
  } = animation;

  const [tracker] = useState(() => new StepMotionTracker());
  const [stepDirection, setStepDirection] = useState<MoveDirection>();

  const isMoving = heading !== undefined;
  useEffect(() => {
    setBasePosture({
      stance,
      locomotion: !isMoving
        ? undefined
        : isRunning
          ? AnimationState.RUN
          : AnimationState.WALK,
    });
  }, [setBasePosture, stance, isMoving, isRunning]);

  const moveByRef = useRef(moveBy);
  useEffect(() => {
    moveByRef.current = moveBy;
  }, [moveBy]);

  const update = useCallback(
    (deltaTime: number) => {
      const result = updateAnimation(deltaTime);
      const delta = tracker.advance(result.state, result.progress);
      if (delta) moveByRef.current?.(delta);
      return result;
    },
    [tracker, updateAnimation],
  );

  const step = useCallback<FighterFootwork["step"]>(
    (action, stamina = Infinity, onStaminaSpent) => {
      const plan = planStep(action, facing, stance);
      if (!plan) return "unknown";
      const redirected = redirectStep(plan.state);
      if (!redirected) {
        if (stamina < plan.stamina) return "exhausted";
        if (!transitionTo(plan.state)) return "refused";
        onStaminaSpent?.(plan.stamina);
      }
      tracker.start(plan);
      setStepDirection(plan.direction);
      return "started";
    },
    [facing, stance, redirectStep, tracker, transitionTo],
  );

  const stepping = getStepSpec(currentState) !== undefined;
  const moveDirection = stepping
    ? stepDirection
    : heading && getMoveDirection(heading, facing);

  return { animation: { ...animation, update }, moveDirection, step };
}

/** Whether an action, not the movement keys, currently controls the body. */
export function isCommitted(state: AnimationState): boolean {
  return !isPostureState(state);
}
