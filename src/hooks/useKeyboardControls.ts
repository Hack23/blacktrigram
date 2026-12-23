/**
 * Custom hook for keyboard controls with visual feedback
 * Manages keyboard input for trigram stance switching and combat actions
 *
 * @module hooks/useKeyboardControls
 * @category Input System
 * @korean 키보드 컨트롤 훅
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { FOOTWORK_KOREAN_TERMS } from "../systems/animation/core/types";
import { ControlMapper } from "../utils/controlMapping";

// Korean terminology constants (module-level to avoid recreation on every keystroke)
const DIAGONAL_KOREAN_TERMS: Record<string, string> = {
  step_forward_left: "전좌측보법 (Forward-Left)",
  step_forward_right: "전우측보법 (Forward-Right)",
  step_back_left: "후좌측보법 (Back-Left)",
  step_back_right: "후우측보법 (Back-Right)",
};

const STEP_KOREAN_TERMS: Record<string, string> = {
  step_forward: "전진보법 (Forward Step)",
  step_back: "후퇴보법 (Retreat Step)",
  step_left: "좌측면보법 (Left Step)",
  step_right: "우측면보법 (Right Step)",
};

// Footwork pattern Korean terminology - maps animation states to display names
// Reuses FOOTWORK_KOREAN_TERMS from types.ts but adds specific animation state labels
const FOOTWORK_DISPLAY_TERMS: Record<string, string> = {
  footwork_circular_left: `${FOOTWORK_KOREAN_TERMS.circular.korean} 좌 (Circular Left)`,
  footwork_circular_right: `${FOOTWORK_KOREAN_TERMS.circular.korean} 우 (Circular Right)`,
  footwork_pivot_left: `${FOOTWORK_KOREAN_TERMS.pivot.korean} 좌 (Pivot Left)`,
  footwork_pivot_right: `${FOOTWORK_KOREAN_TERMS.pivot.korean} 우 (Pivot Right)`,
  footwork_slide_forward: `${FOOTWORK_KOREAN_TERMS.slide.korean} 전 (Slide Forward)`,
  footwork_slide_back: `${FOOTWORK_KOREAN_TERMS.slide.korean} 후 (Slide Back)`,
  footwork_slide_left: `${FOOTWORK_KOREAN_TERMS.slide.korean} 좌 (Slide Left)`,
  footwork_slide_right: `${FOOTWORK_KOREAN_TERMS.slide.korean} 우 (Slide Right)`,
  footwork_shuffle_back: `${FOOTWORK_KOREAN_TERMS.shuffle.korean} 후 (Shuffle Back)`,
  footwork_shuffle: `${FOOTWORK_KOREAN_TERMS.shuffle.korean} (Shuffle)`,
};

// Step direction mapping (all move_* actions covered explicitly)
const STEP_DIRECTION_MAP: Record<string, string> = {
  move_up: "step_forward",
  move_down: "step_back",
  move_left: "step_left",
  move_right: "step_right",
};

type MoveAction = "move_up" | "move_down" | "move_left" | "move_right";

/** Arrow keys always move, whatever the rebindable movement keys are. */
const ARROW_ACTIONS: Readonly<Partial<Record<string, MoveAction>>> = {
  ArrowUp: "move_up",
  ArrowDown: "move_down",
  ArrowLeft: "move_left",
  ArrowRight: "move_right",
};

/** Footwork chosen by the modifiers held with a direction key. @korean 보법조합키 */
const FOOTWORK_BY_MODIFIER: Readonly<
  Record<"Alt" | "Shift+Ctrl" | "Ctrl", Readonly<Record<MoveAction, string>>>
> = {
  Alt: {
    move_up: "footwork_slide_forward",
    move_down: "footwork_slide_back",
    move_left: "footwork_slide_left",
    move_right: "footwork_slide_right",
  },
  "Shift+Ctrl": {
    move_up: "footwork_shuffle",
    move_down: "footwork_shuffle_back",
    move_left: "footwork_pivot_left",
    move_right: "footwork_pivot_right",
  },
  Ctrl: {
    move_up: "footwork_slide_forward",
    move_down: "footwork_slide_back",
    move_left: "footwork_circular_left",
    move_right: "footwork_circular_right",
  },
};

interface StepAction {
  readonly action: string;
  readonly label: string;
  readonly modifiers: string;
}

/** Step requested by a direction key, or undefined for plain walking. */
function getStepAction(
  event: KeyboardEvent,
  move: MoveAction,
  getDiagonal: () => string | null,
): StepAction | undefined {
  const modifiers = event.altKey
    ? "Alt"
    : event.ctrlKey
      ? event.shiftKey ? "Shift+Ctrl" : "Ctrl"
      : undefined;
  if (modifiers) {
    const action = FOOTWORK_BY_MODIFIER[modifiers][move];
    return { action, modifiers, label: FOOTWORK_DISPLAY_TERMS[action] ?? action };
  }
  if (!event.shiftKey) return undefined;
  const action = getDiagonal() ?? STEP_DIRECTION_MAP[move];
  const label = DIAGONAL_KOREAN_TERMS[action] ?? STEP_KOREAN_TERMS[action] ?? action;
  return { action, modifiers: "Shift", label };
}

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
}

/**
 * Maximum number of inputs to keep in queue
 */
const MAX_QUEUE_SIZE = 3;

/**
 * Time to keep inputs in queue (milliseconds)
 */
const QUEUE_RETENTION_TIME = 2000;

/**
 * Custom hook for handling keyboard controls with visual feedback
 *
 * Features:
 * - Trigram stance switching (1-8 keys or custom bindings)
 * - Combat action handling (attack, block, movement)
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
}: UseKeyboardControlsProps): UseKeyboardControlsReturn {
  const [queuedInputs, setQueuedInputs] = useState<readonly QueuedInput[]>([]);
  const [showHints, setShowHints] = useState(false);
  const controlMapperRef = useRef<ControlMapper>(new ControlMapper());
  const lastStanceChangeRef = useRef<number>(0);

  // Track currently pressed keys for diagonal step detection
  const pressedKeysRef = useRef<Set<string>>(new Set());

  /**
   * Toggle hints visibility
   */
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

  /**
   * Detect diagonal step direction from pressed keys
   * Returns step action for diagonal or null if not diagonal
   *
   * @korean 대각선발걸음감지
   */
  const getDiagonalStepAction = useCallback((): string | null => {
    const { movement } = controlMapperRef.current.getBindings();
    const isHeld = (direction: keyof typeof movement): boolean =>
      pressedKeysRef.current.has(movement[direction].toLowerCase()) ||
      pressedKeysRef.current.has(`arrow${direction}`);

    const depth = isHeld("up") ? "forward" : isHeld("down") ? "back" : null;
    const side = isHeld("left") ? "left" : isHeld("right") ? "right" : null;
    return depth && side ? `step_${depth}_${side}` : null;
  }, []);

  /**
   * Add input to queue
   */
  const addToQueue = useCallback((action: string, key: string) => {
    const newInput: QueuedInput = {
      action,
      key,
      timestamp: Date.now(),
    };

    setQueuedInputs((prev) => {
      const updated = [newInput, ...prev].slice(0, MAX_QUEUE_SIZE);
      return updated;
    });
  }, []);

  /**
   * Clean up old queued inputs
   * Single interval for component lifetime to avoid recreating on every input
   */
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setQueuedInputs((prev) => {
        if (prev.length === 0) return prev;
        return prev.filter(
          (input) => now - input.timestamp < QUEUE_RETENTION_TIME
        );
      });
    }, 500);

    return () => clearInterval(interval);
  }, []); // Empty deps - single interval for component lifetime

  /**
   * Handle keyboard input
   */
  const handleKeyDownRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    handleKeyDownRef.current = (e: KeyboardEvent) => {
      const mapper = controlMapperRef.current;

      // Track pressed keys for diagonal detection
      pressedKeysRef.current.add(e.key.toLowerCase());

      // F1: Toggle hints (prevent default browser help)
      if (e.key === "F1") {
        e.preventDefault();
        toggleHints();
        return;
      }

      // Escape: Close hints if open
      if (e.key === "Escape" && showHints) {
        e.preventDefault();
        setShowHints(false);
        return;
      }

      // Recovery input detection (기상 입력 감지)
      // When player is in ground state, any button triggers recovery options
      const isGrounded = currentAnimationState?.startsWith("ground_");

      if (isGrounded) {
        // Space: Quick/default recovery
        if (e.key === " ") {
          e.preventDefault();
          onAction("recovery_quick");
          addToQueue("기상 (Quick Recovery)", "Space");
          if (playSFX) playSFX("stance_change");
          return;
        }

        // R or Enter: Roll recovery (회전기상) - fast but costs stamina
        if (e.key.toLowerCase() === "r" || e.key === "Enter") {
          e.preventDefault();
          onAction("recovery_roll");
          addToQueue("회전기상 (Roll Recovery)", e.key);
          if (playSFX) playSFX("stance_change");
          return;
        }

        // Shift: Defensive getup (방어기상) - slow but protected
        if (e.shiftKey) {
          e.preventDefault();
          onAction("recovery_defensive");
          addToQueue("방어기상 (Defensive Getup)", "Shift");
          if (playSFX) playSFX("stance_change");
          return;
        }

        // If grounded, don't process other inputs (can't attack/move while down)
        return;
      }

      // Check for stance change (1-8 or custom bindings)
      const stanceIndex = mapper.getStanceForKey(e.key);
      if (stanceIndex !== null) {
        e.preventDefault();

        // Prevent switching to the same stance
        if (stanceIndex === currentStance) {
          // Invalid input feedback (shake animation trigger)
          addToQueue(`Stance ${stanceIndex + 1} (already active)`, e.key);

          // Play error sound
          if (playSFX) {
            playSFX("menu_error");
          }
          return;
        }

        // Throttle stance changes (minimum 8 frames at 60fps = 133ms)
        const now = Date.now();
        if (now - lastStanceChangeRef.current < 133) {
          return;
        }
        lastStanceChangeRef.current = now;

        // The fighter plays audio only once the requested stance is accepted.
        onStanceChange(stanceIndex);
        addToQueue(`Stance ${stanceIndex + 1}`, e.key);
        return;
      }

      // Handle other actions
      const action = mapper.getActionForKey(e.key) ?? ARROW_ACTIONS[e.key];
      if (action) {
        e.preventDefault();

        switch (action) {
          case "attack":
            onAction("attack");
            addToQueue("Attack", e.key);
            if (playSFX) playSFX("attack_light");
            break;

          case "block":
            onAction("block");
            addToQueue("Block", e.key);
            if (playSFX) playSFX("block");
            break;

          case "move_up":
          case "move_down":
          case "move_left":
          case "move_right":
            {
              const step = getStepAction(e, action, getDiagonalStepAction);
              if (!step) {
                onAction(action);
                addToQueue(action, e.key);
                break;
              }
              // A step is one decision; holding the key must not repeat it.
              if (e.repeat) break;
              onAction(step.action);
              addToQueue(step.label, `${step.modifiers}+${e.key}`);
              if (playSFX) playSFX("footstep");
            }
            break;

          case "stance_side_switch":
            // H key: Switch front foot (stance side switch)
            onAction("stance_side_switch");
            addToQueue("발 바꿈 (Switch Stance Side)", e.key);
            if (playSFX) playSFX("stance_change");
            break;

          case "vital_points_overlay":
            // Vital points overlay toggle
            onAction("vital_points_overlay");
            addToQueue("Vital Points", e.key);
            if (playSFX) playSFX("menu_select");
            break;

          case "pause":
            // Pause menu toggle
            onAction("pause");
            addToQueue("Pause", e.key);
            if (playSFX) playSFX("menu_select");
            break;
        }
      }
    };

  }, [
    currentStance,
    onStanceChange,
    onAction,
    addToQueue,
    toggleHints,
    getDiagonalStepAction,
    showHints,
    playSFX,
    currentAnimationState,
  ]);

  // Listeners stay attached across renders: re-attaching would forget the keys
  // being held and diagonal steps need both of them.
  useEffect(() => {
    if (!enabled) return;
    const pressedKeys = pressedKeysRef.current;
    const handleKeyDown = (e: KeyboardEvent): void => handleKeyDownRef.current(e);
    const handleKeyUp = (e: KeyboardEvent): void => {
      pressedKeys.delete(e.key.toLowerCase());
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
  }, [enabled]);

  return {
    queuedInputs,
    showHints,
    toggleHints,
  };
}
