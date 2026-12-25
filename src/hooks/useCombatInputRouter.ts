/**
 * Unified combat keyboard input router.
 *
 * Owns the **single** `window` keydown/keyup/blur listener set during a fight
 * and dispatches each keypress to exactly one handler. All bindings come from
 * `ControlMapper` and all intent resolution from `resolveCombatInput`, so
 * stances, techniques, movement, footwork, overlays and pause can never
 * double-fire or disagree on what a key means.
 *
 * @module hooks/useCombatInputRouter
 * @category Input System
 * @korean 전투입력라우터
 */

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  resolveBoundKey,
  resolveCombatInput,
  resolveMovementDirection,
  toInputKeyEvent,
  type MovementDirection,
} from "../utils/combatInputResolver";
import { ControlMapper } from "../utils/controlMapping";
import {
  useKeyboardControls,
  type QueuedInput,
  type UseKeyboardControlsReturn,
} from "./useKeyboardControls";

/** Callbacks supplied by the combat screen to the single input router. */
export interface UseCombatInputRouterConfig {
  /** Whether gameplay keys (stances, techniques, steps, movement) are active. */
  readonly enabled: boolean;
  /** Current stance index (0–7) for same-stance rejection. */
  readonly currentStance: number;
  /** Current player animation state for grounded recovery input. */
  readonly currentAnimationState?: string;
  /** Number of available techniques; slot presses beyond this are ignored. */
  readonly techniqueCount: number;
  /** Stance selection callback (0–7). */
  readonly onStanceChange: (index: number) => void;
  /** Technique execution callback (0–9). */
  readonly onTechnique: (index: number) => void;
  /** Attack key (Space) callback; defaults to executing the selected technique. */
  readonly onAttack?: () => void;
  /** Action callback for block, steps, lead-foot switch and grounded recovery. */
  readonly onAction: (action: string) => void;
  /** Pause menu toggle (Escape / M), including its own audio feedback. */
  readonly onPauseToggle: () => void;
  /** Vital points overlay toggle (V). */
  readonly onOverlayToggle: () => void;
  /** Dev-only performance monitor toggle (F9). */
  readonly onPerformanceMonitorToggle?: () => void;
  /** Drive continuous P1 movement state from the router. */
  readonly onMovementKey: (direction: MovementDirection, pressed: boolean) => void;
  /** Release all held movement directions (window blur). */
  readonly onReleaseMovementKeys?: () => void;
  /** Play UI sound effects. */
  readonly playSFX?: (soundId: string) => void;
  /** Whether dev-only shortcuts are enabled (`import.meta.env.DEV`). */
  readonly dev?: boolean;
}

/** Public state exposed for the input-buffer HUD and F1 hints overlay. */
export interface UseCombatInputRouterResult {
  readonly queuedInputs: readonly QueuedInput[];
  readonly showHints: boolean;
  readonly toggleHints: () => void;
}

/** All window keyboard listeners needed by a combat screen in one hook. */
export function useCombatInputRouter(
  config: UseCombatInputRouterConfig,
): UseCombatInputRouterResult {
  const {
    enabled,
    currentStance,
    currentAnimationState,
    techniqueCount,
    onStanceChange,
    onTechnique,
    onAttack,
    onAction,
    onPauseToggle,
    onOverlayToggle,
    onPerformanceMonitorToggle,
    onMovementKey,
    onReleaseMovementKeys,
    playSFX,
    dev = false,
  } = config;

  const controlMapper = useMemo(() => new ControlMapper(), []);
  const pressedKeysRef = useRef<Set<string>>(new Set());

  const handleTechnique = useCallback(
    (index: number) => {
      if (index < techniqueCount) onTechnique(index);
    },
    [onTechnique, techniqueCount],
  );

  // Reuse the queue, hints and single intent-dispatch table from
  // useKeyboardControls, with its own window listeners disabled.
  const keyboardControls: UseKeyboardControlsReturn = useKeyboardControls({
    enabled,
    currentStance,
    currentAnimationState,
    playSFX,
    onStanceChange,
    onAction,
    onTechnique: handleTechnique,
    onAttack,
    onPauseToggle,
    onOverlayToggle,
    onPerformanceMonitorToggle,
    listenToKeyboard: false,
  });

  const { handleIntent, queuedInputs, showHints, toggleHints } = keyboardControls;

  // Keep the latest resolver inputs in a ref so the window listeners stay
  // attached for the entire fight (held keys survive renders).
  const resolverContextRef = useRef({
    enabled,
    currentStance,
    currentAnimationState,
    showHints,
    dev,
    handleIntent,
    onMovementKey,
    controlMapper,
  });
  useEffect(() => {
    resolverContextRef.current = {
      enabled,
      currentStance,
      currentAnimationState,
      showHints,
      dev,
      handleIntent,
      onMovementKey,
      controlMapper,
    };
  }, [
    controlMapper,
    currentAnimationState,
    currentStance,
    dev,
    enabled,
    handleIntent,
    onMovementKey,
    showHints,
  ]);

  useEffect(() => {
    const pressedKeys = pressedKeysRef.current;
    const handleKeyDown = (event: KeyboardEvent): void => {
      const key = resolveBoundKey(event);
      pressedKeys.add(key);

      const ctx = resolverContextRef.current;
      const bindings = ctx.controlMapper.getBindings();
      const intent = resolveCombatInput(toInputKeyEvent(event), bindings, {
        enabled: ctx.enabled,
        currentStance: ctx.currentStance,
        currentAnimationState: ctx.currentAnimationState,
        pressedKeys,
        showHints: ctx.showHints,
        dev: ctx.dev,
        allowSystemKeys: true,
      });
      if (!intent) return;

      if (intent.type === "movement") {
        ctx.onMovementKey(intent.direction, true);
      }
      ctx.handleIntent(intent, event.key, event);
    };

    const handleKeyUp = (event: KeyboardEvent): void => {
      const key = resolveBoundKey(event);
      pressedKeys.delete(key);
      const ctx = resolverContextRef.current;
      const direction = resolveMovementDirection(
        key,
        ctx.controlMapper.getBindings(),
      );
      if (direction) ctx.onMovementKey(direction, false);
    };

    const handleBlur = (): void => {
      pressedKeys.clear();
      onReleaseMovementKeys?.();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      pressedKeys.clear();
      onReleaseMovementKeys?.();
    };
  }, [onReleaseMovementKeys]);

  return { queuedInputs, showHints, toggleHints };
}
