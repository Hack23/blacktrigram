/**
 * Custom hook for keyboard controls with visual feedback
 * Manages keyboard input for trigram stance switching and combat actions.
 *
 * Key resolution is delegated to `resolveCombatInput` so every combat input
 * path shares the same binding rules and a single keypress never dispatches
 * two actions.
 *
 * @module hooks/useKeyboardControls
 * @category Input System
 * @korean 키보드 컨트롤 훅
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  resolveBoundKey,
  resolveCombatInput,
  toInputKeyEvent,
  type CombatInputIntent,
} from "../utils/combatInputResolver";
import { ControlMapper } from "../utils/controlMapping";

/**
 * Queued input for input buffer display
 */
export interface QueuedInput {
  readonly action: string;
  readonly key: string;
  readonly timestamp: number;
}

/**
 * Props for useKeyboardControls hook
 */
export interface UseKeyboardControlsProps {
  /** Callback when stance changes (receives stance index 0-7) */
  readonly onStanceChange: (stance: number) => void;
  /** Callback for combat actions (attack, block, etc.) */
  readonly onAction: (action: string) => void;
  /** Whether keyboard input is enabled */
  readonly enabled?: boolean;
  /** Current stance index (0-7) for validation */
  readonly currentStance?: number;
  /** Callback when hints toggle is requested */
  readonly onToggleHints?: () => void;
  /** Play sound effect function */
  readonly playSFX?: (soundId: string) => void;
  /** Current animation state for grounded detection */
  readonly currentAnimationState?: string;
  /** Callback when a bound technique slot is pressed (0-9) */
  readonly onTechnique?: (index: number) => void;
  /** Overrides `onAction("attack")` when the owner wants to dispatch directly. */
  readonly onAttack?: () => void;
  /** Overrides `onAction("pause")`; owner is responsible for its own SFX. */
  readonly onPauseToggle?: () => void;
  /** Overrides `onAction("vital_points_overlay")`. */
  readonly onOverlayToggle?: () => void;
  /** Dev-only F9 performance monitor toggle. */
  readonly onPerformanceMonitorToggle?: () => void;
  /**
   * Attach this hook's own window listeners. Default true. Set to false when a
   * unified input router owns the window listener and forwards intents via
   * `handleIntent`, `queueInput`, `toggleHints` and `closeHints`.
   */
  readonly listenToKeyboard?: boolean;
}

/**
 * Return type for useKeyboardControls hook
 */
export interface UseKeyboardControlsReturn {
  /** Queued inputs for display */
  readonly queuedInputs: readonly QueuedInput[];
  /** Whether hints are visible */
  readonly showHints: boolean;
  /** Toggle hints visibility */
  readonly toggleHints: () => void;
  /** Close hints unconditionally (Escape while hints are open) */
  readonly closeHints: () => void;
  /** Add a human-readable entry to the input queue */
  readonly queueInput: (action: string, key: string) => void;
  /**
   * Dispatch an already-resolved intent. Used by the unified combat router so
   * queueing, SFX and callbacks stay consistent across input paths.
   */
  readonly handleIntent: (
    intent: CombatInputIntent,
    key: string,
    sourceEvent?: { preventDefault: () => void },
  ) => void;
}

/** Maximum number of inputs to keep in queue */
const MAX_QUEUE_SIZE = 3;

/** Time to keep inputs in queue (milliseconds) */
const QUEUE_RETENTION_TIME = 2000;

/**
 * Custom hook for handling keyboard controls with visual feedback
 *
 * Features:
 * - Trigram stance switching (1-8 keys or custom bindings)
 * - Combat action handling (attack, block, movement, techniques)
 * - Input queue visualization
 * - Keyboard hints toggle (F1)
 * - Invalid input prevention
 * - Audio feedback integration
 *
 * @example
 * ```typescript
 * const { queuedInputs, showHints, toggleHints } = useKeyboardControls({
 *   onStanceChange: (stance) => handleStanceChange(stance),
 *   onAction: (action) => handleAction(action),
 *   enabled: !isPaused,
 *   currentStance: player.stance,
 *   playSFX: audio.playSFX,
 * });
 * ```
 *
 * @public
 * @korean 키보드컨트롤사용
 */
export function useKeyboardControls({
  onStanceChange,
  onAction,
  enabled = true,
  currentStance = 0,
  onToggleHints,
  playSFX,
  currentAnimationState,
  onTechnique,
  onAttack,
  onPauseToggle,
  onOverlayToggle,
  onPerformanceMonitorToggle,
  listenToKeyboard = true,
}: UseKeyboardControlsProps): UseKeyboardControlsReturn {
  const [queuedInputs, setQueuedInputs] = useState<readonly QueuedInput[]>([]);
  const [showHints, setShowHints] = useState(false);
  const controlMapperRef = useRef<ControlMapper>(new ControlMapper());

  // Track currently pressed keys for diagonal step detection
  const pressedKeysRef = useRef<Set<string>>(new Set());

  /** Toggle hints visibility */
  const toggleHints = useCallback(() => {
    setShowHints((prev) => {
      const newState = !prev;
      if (onToggleHints) {
        onToggleHints();
      }
      // Play UI sound
      if (playSFX) {
        playSFX("menu_select");
      }
      return newState;
    });
  }, [onToggleHints, playSFX]);

  /** Close hints without toggling them back on */
  const closeHints = useCallback(() => {
    setShowHints((prev) => (prev ? false : prev));
  }, []);

  /** Add input to queue */
  const queueInput = useCallback((action: string, key: string) => {
    const newInput: QueuedInput = {
      action,
      key,
      timestamp: Date.now(),
    };

    setQueuedInputs((prev) => [newInput, ...prev].slice(0, MAX_QUEUE_SIZE));
  }, []);

  /** Clean up old queued inputs */
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setQueuedInputs((prev) => {
        if (prev.length === 0) return prev;
        return prev.filter(
          (input) => now - input.timestamp < QUEUE_RETENTION_TIME,
        );
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  /** Dispatch one resolved intent to its single owner callback */
  const handleIntent = useCallback(
    (
      intent: CombatInputIntent,
      key: string,
      sourceEvent?: { preventDefault: () => void },
    ): void => {
      sourceEvent?.preventDefault();

      switch (intent.type) {
        case "hints":
          toggleHints();
          break;
        case "close_hints":
          closeHints();
          break;
        case "pause":
          if (onPauseToggle) {
            onPauseToggle();
          } else {
            onAction("pause");
            playSFX?.("menu_select");
          }
          queueInput("Pause", key);
          break;
        case "performance_monitor":
          onPerformanceMonitorToggle?.();
          break;
        case "vital_points_overlay":
          if (onOverlayToggle) {
            onOverlayToggle();
          } else {
            onAction("vital_points_overlay");
          }
          queueInput("Vital Points", key);
          playSFX?.("menu_select");
          break;
        case "stance":
          if (intent.alreadyActive) {
            queueInput(`Stance ${intent.index + 1} (already active)`, key);
            playSFX?.("menu_error");
          } else {
            onStanceChange(intent.index);
            queueInput(`Stance ${intent.index + 1}`, key);
          }
          break;
        case "technique":
          if (onTechnique) {
            onTechnique(intent.index);
          } else {
            // Screens that do not bind numbered slots execute their currently
            // selected technique through the generic attack action.
            onAction("attack");
          }
          queueInput(`Technique ${intent.index + 1}`, key);
          break;
        case "attack":
          if (onAttack) {
            onAttack();
          } else {
            onAction("attack");
          }
          queueInput("Attack", key);
          playSFX?.("attack_light");
          break;
        case "block":
          onAction("block");
          queueInput("Block", key);
          playSFX?.("block");
          break;
        case "movement":
          onAction(`move_${intent.direction}`);
          queueInput(`move_${intent.direction}`, key);
          break;
        case "step":
          onAction(intent.action);
          queueInput(intent.label, `${intent.modifiers}+${key}`);
          playSFX?.("footstep");
          break;
        case "stance_side_switch":
          onAction("stance_side_switch");
          queueInput("발 바꿈 (Switch Stance Side)", key);
          playSFX?.("stance_change");
          break;
        case "recovery": {
          const label =
            intent.action === "recovery_quick"
              ? "기상 (Quick Recovery)"
              : intent.action === "recovery_roll"
                ? "회전기상 (Roll Recovery)"
                : "방어기상 (Defensive Getup)";
          onAction(intent.action);
          queueInput(label, key);
          playSFX?.("stance_change");
          break;
        }
      }
    },
    [
      closeHints,
      onAction,
      onAttack,
      onOverlayToggle,
      onPauseToggle,
      onPerformanceMonitorToggle,
      onStanceChange,
      onTechnique,
      playSFX,
      queueInput,
      toggleHints,
    ],
  );

  // Listeners stay attached across renders: re-attaching would forget the keys
  // being held and diagonal steps need both of them.
  const handleKeyDownRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    handleKeyDownRef.current = (e: KeyboardEvent) => {
      pressedKeysRef.current.add(resolveBoundKey(e));
      const intent = resolveCombatInput(
        toInputKeyEvent(e),
        controlMapperRef.current.getBindings(),
        {
          enabled,
          currentStance,
          currentAnimationState,
          pressedKeys: pressedKeysRef.current,
          showHints,
          dev: false,
          allowSystemKeys: enabled,
        },
      );
      if (intent) handleIntent(intent, e.key, e);
    };
  }, [
    currentAnimationState,
    currentStance,
    enabled,
    handleIntent,
    showHints,
  ]);

  useEffect(() => {
    if (!listenToKeyboard || !enabled) return;
    const pressedKeys = pressedKeysRef.current;
    const handleKeyDown = (e: KeyboardEvent): void => handleKeyDownRef.current(e);
    const handleKeyUp = (e: KeyboardEvent): void => {
      pressedKeys.delete(resolveBoundKey(e));
    };
    const releaseAll = (): void => pressedKeys.clear();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, [enabled, listenToKeyboard]);

  return {
    queuedInputs,
    showHints,
    toggleHints,
    closeHints,
    queueInput,
    handleIntent,
  };
}
