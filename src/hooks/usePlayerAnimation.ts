/**
 * usePlayerAnimation - React hook for player animation state
 *
 * Provides a React interface to the PlayerAnimationStateMachine
 * with automatic cleanup and event handling.
 *
 * @module hooks/usePlayerAnimation
 * @category Hooks
 * @korean 플레이어애니메이션훅
 */

import { useCallback, useMemo, useState } from "react";
import {
  AnimationEvents,
  AnimationState,
  DEFAULT_ANIMATION_CONFIGS,
  PlayerAnimationStateMachine,
  type BasePosture,
} from "../systems/animation";
import type {
  AnimationConfig,
  AnimationUpdateResult,
} from "../systems/animation/core/types";
import type { TrigramStance } from "../types/common";

/**
 * Options for usePlayerAnimation hook
 *
 * @korean 플레이어애니메이션훅옵션
 */
export interface UsePlayerAnimationOptions {
  /**
   * Custom animation configurations
   * If not provided, uses DEFAULT_ANIMATION_CONFIGS
   *
   * @korean 커스텀애니메이션설정
   */
  readonly customConfigs?: Map<AnimationState, AnimationConfig>;

  /**
   * Animation event callbacks
   *
   * **IMPORTANT**: The events object should be stable (memoized) to prevent
   * unnecessary re-initialization of the animation system. Changes to event
   * callbacks after the hook is initialized will NOT be reflected in the
   * animation system. Use `useMemo` or define events outside the component
   * to ensure stability.
   *
   * @korean 이벤트콜백
   */
  readonly events?: AnimationEvents;

  /**
   * Initial animation state (defaults to "idle")
   *
   * @korean 초기상태
   */
  readonly initialState?: AnimationState;
}

/**
 * Return type for usePlayerAnimation hook
 *
 * @korean 플레이어애니메이션훅반환타입
 */
export interface UsePlayerAnimationReturn {
  /**
   * Current animation state
   *
   * @korean 현재상태
   */
  readonly currentState: AnimationState;

  /**
   * Current frame index
   *
   * @korean 현재프레임
   */
  readonly currentFrame: number;

  /**
   * Update animation state (call in useFrame)
   *
   * @param deltaTime - Time elapsed since last update in seconds
   * @returns Animation update result
   *
   * @korean 업데이트
   */
  readonly update: (deltaTime: number) => AnimationUpdateResult;

  /**
   * Transition to a new animation state
   *
   * @param newState - Target animation state
   * @returns Whether transition was successful
   *
   * @korean 상태전환
   */
  readonly transitionTo: (newState: AnimationState) => boolean;

  /**
   * Transition to ATTACK state with technique-specific duration.
   *
   * The default ATTACK config is 200ms (12 frames), but real techniques
   * range from 350ms to 1200ms. This method overrides the duration so
   * the state machine stays in ATTACK for the full technique animation.
   *
   * @param durationSeconds - The skeletal animation duration in seconds
   * @returns Whether transition was successful
   *
   * @korean 공격전환 (기술별 지속시간)
   */
  readonly transitionToAttack: (durationSeconds: number) => boolean;

  /**
   * Declare the stance and held locomotion the fighter returns to after
   * every action. Applied at once when the fighter is resting or moving.
   *
   * @korean 기본자세설정
   */
  readonly setBasePosture: (posture: BasePosture) => boolean;

  /**
   * Whether a state could be entered right now, without entering it.
   *
   * @korean 전환가능여부
   */
  readonly canTransitionTo: (newState: AnimationState) => boolean;

  /**
   * Turn a step that has just begun into a diagonal one.
   *
   * @korean 보법방향수정
   */
  readonly redirectStep: (newState: AnimationState) => boolean;

  /**
   * Transition to stance-specific guard animation
   *
   * @param stance - Trigram stance
   * @returns Whether transition was successful
   *
   * @korean 자세가드전환
   */
  readonly transitionToStanceGuard: (stance: TrigramStance) => boolean;

  /**
   * Transition to stance_change animation with specific transition data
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
   * @korean 자세전환애니메이션시작
   */
  readonly transitionToStanceChange: (
    fromStance: TrigramStance,
    toStance: TrigramStance,
  ) => boolean;

  /**
   * Check if currently in a stance guard animation
   *
   * @returns True if in any stance guard state
   *
   * @korean 자세가드확인
   */
  readonly isInStanceGuard: () => boolean;

  /**
   * Get current guard stance (if in guard animation)
   *
   * @returns Trigram stance or null
   *
   * @korean 현재가드자세
   */
  readonly getCurrentGuardStance: () => TrigramStance | null;

  /**
   * Reset animation to idle state
   *
   * @korean 초기화
   */
  readonly reset: () => void;
}

/**
 * React hook for player animation state management
 *
 * Provides frame-accurate animation control with priority system
 * and event callbacks. Integrates seamlessly with useFrame for
 * 60fps updates.
 *
 * @param options - Animation options
 * @returns Animation control interface
 *
 * @example
 * ```typescript
 * // Basic usage
 * const { currentState, currentFrame, update, transitionTo } = usePlayerAnimation({
 *   events: {
 *     onAnimationStart: (state) => console.log(`Started ${state}`),
 *     onAnimationComplete: (state) => console.log(`Completed ${state}`),
 *     onFrame: (frame, state) => {
 *       if (state === "attack" && frame === 6) {
 *         // Execute attack at midpoint
 *         executeAttack();
 *       }
 *     }
 *   }
 * });
 *
 * // In useFrame callback
 * useFrame((state, delta) => {
 *   const result = update(delta);
 *   // Update visuals based on result.state and result.frame
 * });
 *
 * // Trigger animations
 * const handleAttackInput = () => {
 *   transitionTo("attack");
 * };
 *
 * const handleMovement = (isMoving: boolean) => {
 *   transitionTo(isMoving ? "walk" : "idle");
 * };
 * ```
 *
 * @korean 플레이어애니메이션훅
 */
export function usePlayerAnimation(
  options: UsePlayerAnimationOptions = {},
): UsePlayerAnimationReturn {
  const { customConfigs, events, initialState = "idle" } = options;

  // Create animation configs (memoized)
  const configs = useMemo(
    () => customConfigs ?? DEFAULT_ANIMATION_CONFIGS,
    [customConfigs],
  );

  // Create animation state machine (persistent across renders via useMemo)
  const stateMachine = useMemo(() => {
    const machine = new PlayerAnimationStateMachine(configs, events);
    // Set initial state if not "idle"
    if (initialState !== "idle") {
      machine.transitionTo(initialState);
    }
    return machine;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only create once

  // Track current state/frame as React state so they can be safely returned
  // during render. Previously these were refs paired with a forceUpdate trick,
  // but react-hooks/refs forbids reading .current during render.
  const [currentState, setCurrentState] = useState<AnimationState>(() =>
    stateMachine.getCurrentState(),
  );
  const [currentFrame, setCurrentFrame] = useState<number>(() =>
    stateMachine.getCurrentFrame(),
  );

  // Memoized callbacks with selective state updates
  const update = useCallback(
    (deltaTime: number) => {
      const result = stateMachine.update(deltaTime);
      const nextState = stateMachine.getCurrentState();
      const nextFrame = stateMachine.getCurrentFrame();

      // Only trigger re-render if state or frame changed
      setCurrentState((prev) => (prev !== nextState ? nextState : prev));
      setCurrentFrame((prev) => (prev !== nextFrame ? nextFrame : prev));

      return result;
    },
    [stateMachine],
  );

  /** Mirror the machine into React state. */
  const sync = useCallback(
    (changed: boolean) => {
      if (changed) {
        setCurrentState(stateMachine.getCurrentState());
        setCurrentFrame(stateMachine.getCurrentFrame());
      }
      return changed;
    },
    [stateMachine],
  );

  const transitionTo = useCallback(
    (newState: AnimationState) => sync(stateMachine.transitionTo(newState)),
    [stateMachine, sync],
  );

  const transitionToAttack = useCallback(
    (durationSeconds: number) =>
      sync(stateMachine.transitionToAttack(durationSeconds)),
    [stateMachine, sync],
  );

  const transitionToStanceGuard = useCallback(
    (stance: TrigramStance) =>
      sync(stateMachine.transitionToStanceGuard(stance)),
    [stateMachine, sync],
  );

  const transitionToStanceChange = useCallback(
    (fromStance: TrigramStance, toStance: TrigramStance) =>
      sync(stateMachine.transitionToStanceChange(fromStance, toStance)),
    [stateMachine, sync],
  );

  const setBasePosture = useCallback(
    (posture: BasePosture) => sync(stateMachine.setBasePosture(posture)),
    [stateMachine, sync],
  );

  const canTransitionTo = useCallback(
    (newState: AnimationState) => stateMachine.canTransitionTo(newState),
    [stateMachine],
  );

  const redirectStep = useCallback(
    (newState: AnimationState) => sync(stateMachine.redirectStep(newState)),
    [stateMachine, sync],
  );

  const reset = useCallback(() => {
    stateMachine.reset();
    sync(true);
  }, [stateMachine, sync]);

  const isInStanceGuard = useCallback(() => {
    return stateMachine.isInStanceGuard();
  }, [stateMachine]);

  const getCurrentGuardStance = useCallback(() => {
    return stateMachine.getCurrentGuardStance();
  }, [stateMachine]);

  // Return a fresh object each render so consumers see the latest state/frame
  return {
    currentState,
    currentFrame,
    update,
    transitionTo,
    transitionToAttack,
    transitionToStanceGuard,
    transitionToStanceChange,
    setBasePosture,
    redirectStep,
    canTransitionTo,
    isInStanceGuard,
    getCurrentGuardStance,
    reset,
  };
}
