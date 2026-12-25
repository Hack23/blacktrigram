/**
 * Pure keyboard-intent resolution for Black Trigram combat.
 *
 * Every combat input path (the unified combat router, `useKeyboardControls`,
 * and `useTechniqueSelection`) resolves key events through this module so a
 * single keypress can produce at most one intent and user rebinding via
 * `ControlMapper` is honoured everywhere.
 *
 * @module utils/combatInputResolver
 * @category Input System
 * @korean 전투입력해석기
 */

import { FOOTWORK_KOREAN_TERMS } from "../systems/animation/core/types";
import type { ControlBinding } from "./controlMapping";

/** Logical movement direction in screen space. */
export type MovementDirection = "up" | "down" | "left" | "right";

/** Minimal event shape required to resolve an intent (easy to unit-test). */
export interface InputKeyEvent {
  readonly key: string;
  /** Physical key code (`event.code`), used when modifiers alter `key`. */
  readonly code?: string;
  readonly repeat?: boolean;
  readonly defaultPrevented?: boolean;
  readonly shiftKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
  readonly target?: EventTarget | null;
}

/** Context used to choose between competing bindings (grounded, hints, etc.). */
export interface CombatInputContext {
  /** Whether gameplay actions (stances, techniques, steps, movement) are allowed. */
  readonly enabled: boolean;
  /** Currently selected stance index (0–7). */
  readonly currentStance: number;
  /** Current player animation state, used for grounded recovery. */
  readonly currentAnimationState?: string;
  /** Lowercase keys currently held, for diagonal step detection. */
  readonly pressedKeys: ReadonlySet<string>;
  /** Whether the keyboard hints overlay is visible. */
  readonly showHints: boolean;
  /** Whether dev-only shortcuts (F9) are available. */
  readonly dev: boolean;
  /**
   * Whether system shortcuts (pause, hints, overlay, F9) remain active while
   * gameplay is disabled. The combat router sets this to true so Escape/M/V
   * still work from the pause menu.
   */
  readonly allowSystemKeys: boolean;
}

/** Single, mutually exclusive intent resolved from one keydown. */
export type CombatInputIntent =
  | { readonly type: "hints" }
  | { readonly type: "close_hints" }
  | { readonly type: "pause" }
  | { readonly type: "performance_monitor" }
  | { readonly type: "vital_points_overlay"; readonly key: string }
  | {
      readonly type: "stance";
      readonly index: number;
      readonly key: string;
      readonly alreadyActive: boolean;
    }
  | { readonly type: "technique"; readonly index: number; readonly key: string }
  | { readonly type: "attack"; readonly key: string }
  | { readonly type: "block"; readonly key: string }
  | {
      readonly type: "movement";
      readonly direction: MovementDirection;
      readonly key: string;
    }
  | {
      readonly type: "step";
      readonly action: string;
      readonly label: string;
      readonly modifiers: string;
      readonly key: string;
    }
  | { readonly type: "stance_side_switch"; readonly key: string }
  | {
      readonly type: "recovery";
      readonly action:
        | "recovery_quick"
        | "recovery_roll"
        | "recovery_defensive";
      readonly key: string;
    };

const DIAGONAL_KOREAN_TERMS: Readonly<Record<string, string>> = {
  step_forward_left: "전좌측보법 (Forward-Left)",
  step_forward_right: "전우측보법 (Forward-Right)",
  step_back_left: "후좌측보법 (Back-Left)",
  step_back_right: "후우측보법 (Back-Right)",
};

const STEP_KOREAN_TERMS: Readonly<Record<string, string>> = {
  step_forward: "전진보법 (Forward Step)",
  step_back: "후퇴보법 (Retreat Step)",
  step_left: "좌측면보법 (Left Step)",
  step_right: "우측면보법 (Right Step)",
};

const FOOTWORK_DISPLAY_TERMS: Readonly<Record<string, string>> = {
  footwork_circular_left: `${FOOTWORK_KOREAN_TERMS.circular.korean} 좌 (Circular Left)`,
  footwork_circular_right: `${FOOTWORK_KOREAN_TERMS.circular.korean} 우 (Circular Right)`,
  footwork_pivot_left: `${FOOTWORK_KOREAN_TERMS.pivot.korean} 좌 (Pivot Left)`,
  footwork_pivot_right: `${FOOTWORK_KOREAN_TERMS.pivot.korean} 우 (Pivot Right)`,
  footwork_slide_forward: `${FOOTWORK_KOREAN_TERMS.slide.korean} 전 (Slide Forward)`,
  footwork_slide_back: `${FOOTWORK_KOREAN_TERMS.slide.korean} 후 (Slide Back)`,
  footwork_slide_left: `${FOOTWORK_KOREAN_TERMS.slide.korean} 좌 (Slide Left)`,
  footwork_slide_right: `${FOOTWORK_KOREAN_TERMS.slide.korean} 우 (Slide Right)`,
  footwork_slide_forward_left: `${FOOTWORK_KOREAN_TERMS.slide.korean} 전좌 (Slide Forward-Left)`,
  footwork_slide_forward_right: `${FOOTWORK_KOREAN_TERMS.slide.korean} 전우 (Slide Forward-Right)`,
  footwork_slide_back_left: `${FOOTWORK_KOREAN_TERMS.slide.korean} 후좌 (Slide Back-Left)`,
  footwork_slide_back_right: `${FOOTWORK_KOREAN_TERMS.slide.korean} 후우 (Slide Back-Right)`,
  footwork_slide_l_left: `L${FOOTWORK_KOREAN_TERMS.slide.korean} 좌 (L-Slide Left)`,
  footwork_slide_l_right: `L${FOOTWORK_KOREAN_TERMS.slide.korean} 우 (L-Slide Right)`,
  footwork_shuffle_back: `${FOOTWORK_KOREAN_TERMS.shuffle.korean} 후 (Shuffle Back)`,
  footwork_shuffle: `${FOOTWORK_KOREAN_TERMS.shuffle.korean} (Shuffle)`,
};

const STEP_DIRECTION_MAP: Readonly<Record<MovementDirection, string>> = {
  up: "step_forward",
  down: "step_back",
  left: "step_left",
  right: "step_right",
};

/** Arrow keys always move, whatever the rebindable WASD keys are. */
export const ARROW_DIRECTIONS: Readonly<
  Partial<Record<string, MovementDirection>>
> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const ARROW_DIRECTIONS_LOWER: Readonly<
  Partial<Record<string, MovementDirection>>
> = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
};

/** Footwork chosen by the modifiers held with a direction key. @korean 보법조합키 */
export const FOOTWORK_BY_MODIFIER: Readonly<
  Record<
    "Alt" | "Alt+Shift" | "Shift+Ctrl" | "Ctrl",
    Readonly<Record<MovementDirection, string>>
  >
> = {
  Alt: {
    up: "footwork_slide_forward",
    down: "footwork_slide_back",
    left: "footwork_slide_left",
    right: "footwork_slide_right",
  },
  // Alt+Shift+←/→: L-slide (advance, then cut sideways). ↑/↓ stay plain slides.
  "Alt+Shift": {
    up: "footwork_slide_forward",
    down: "footwork_slide_back",
    left: "footwork_slide_l_left",
    right: "footwork_slide_l_right",
  },
  "Shift+Ctrl": {
    up: "footwork_shuffle",
    down: "footwork_shuffle_back",
    left: "footwork_pivot_left",
    right: "footwork_pivot_right",
  },
  Ctrl: {
    up: "footwork_slide_forward",
    down: "footwork_slide_back",
    left: "footwork_circular_left",
    right: "footwork_circular_right",
  },
};

/** Get the display label for a step/footwork action. */
export function getStepLabel(action: string): string {
  return (
    DIAGONAL_KOREAN_TERMS[action] ??
    STEP_KOREAN_TERMS[action] ??
    FOOTWORK_DISPLAY_TERMS[action] ??
    action
  );
}

/**
 * Recover a physical letter/digit from `KeyboardEvent.code`.
 *
 * Bindings name physical keys (`w`, `a`, `1`, …), so when Alt/Option or AltGr
 * replaces `event.key` with an accented character or dead key (e.g. macOS
 * Option+W → `"∑"`, Swedish AltGr+A → `"å"`), the code still tells us which
 * key the player actually pressed.
 *
 * @korean 물리키코드해석
 */
export function keyFromCode(code?: string): string | undefined {
  if (!code) return undefined;
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return letter[1].toLowerCase();
  const digit = /^(?:Digit|Numpad)([0-9])$/.exec(code);
  if (digit) return digit[1];
  if (code.startsWith("Arrow")) return code.toLowerCase();
  return undefined;
}

/**
 * Snapshot the event fields needed by the resolver.
 *
 * DOM `KeyboardEvent` getters live on the prototype, so spreading an event
 * object loses `key`, `code` and the modifier flags.
 *
 * @korean 키보드이벤트스냅샷
 */
export function toInputKeyEvent(event: KeyboardEvent): InputKeyEvent {
  return {
    key: event.key,
    code: event.code,
    repeat: event.repeat,
    defaultPrevented: event.defaultPrevented,
    shiftKey: event.shiftKey,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
    target: event.target,
  };
}

/**
 * Resolve the bound key name for a keyboard event.
 *
 * With Alt/Ctrl held, prefer the physical key when `event.key` was transformed
 * into a different character; otherwise `event.key` wins so custom bindings on
 * punctuation, function keys, Space and arrows keep working.
 *
 * @korean 바인딩키해석
 */
export function resolveBoundKey(event: InputKeyEvent): string {
  const key = event.key.toLowerCase();
  if (event.altKey || event.ctrlKey) {
    const physical = keyFromCode(event.code);
    if (physical && physical !== key) return physical;
  }
  return key;
}

/** Return true when the event originated from a text-entry element. */
export function isTypingTarget(target: EventTarget | null | undefined): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

/** Resolve the logical direction for a key using custom bindings + arrow keys. */
export function resolveMovementDirection(
  key: string,
  bindings: ControlBinding,
): MovementDirection | null {
  const normalized = key.toLowerCase();
  const arrow =
    ARROW_DIRECTIONS[key] ?? ARROW_DIRECTIONS_LOWER[normalized];
  if (arrow) return arrow;
  const { movement } = bindings;
  if (normalized === movement.up.toLowerCase()) return "up";
  if (normalized === movement.down.toLowerCase()) return "down";
  if (normalized === movement.left.toLowerCase()) return "left";
  if (normalized === movement.right.toLowerCase()) return "right";
  return null;
}

/** Intent produced for a direction key (plain walk or a committed step). */
export type DirectionIntent = Extract<
  CombatInputIntent,
  { readonly type: "step" | "movement" }
>;

/** Build the step/footwork intent for a direction key with modifiers held. */
export function resolveStepIntent(
  event: InputKeyEvent,
  direction: MovementDirection,
  pressedKeys: ReadonlySet<string>,
  bindings: ControlBinding,
  key = event.key,
): DirectionIntent {
  const modifiers = event.altKey
    ? event.shiftKey
      ? "Alt+Shift"
      : "Alt"
    : event.ctrlKey
      ? event.shiftKey
        ? "Shift+Ctrl"
        : "Ctrl"
      : undefined;

  if (modifiers) {
    // Alt + two direction keys held = diagonal slide (미끄럼보 대각선), the
    // same held-key diagonal detection tactical steps use with Shift.
    if (modifiers === "Alt") {
      const held = new Set(pressedKeys);
      held.add(key.toLowerCase());
      const isHeld = (dir: MovementDirection): boolean =>
        held.has(bindings.movement[dir].toLowerCase()) || held.has(`arrow${dir}`);
      const depth = isHeld("up")
        ? "forward"
        : isHeld("down")
          ? "back"
          : null;
      const side = isHeld("left") ? "left" : isHeld("right") ? "right" : null;
      if (depth && side) {
        const action = `footwork_slide_${depth}_${side}`;
        return {
          type: "step",
          action,
          label: getStepLabel(action),
          modifiers,
          key,
        };
      }
    }
    const action = FOOTWORK_BY_MODIFIER[modifiers][direction];
    return {
      type: "step",
      action,
      label: getStepLabel(action),
      modifiers,
      key,
    };
  }

  if (!event.shiftKey) {
    return { type: "movement", direction, key };
  }

  // Include the current event key so callers may pass either the set of keys
  // held *before* this press or the set including it.
  const held = new Set(pressedKeys);
  held.add(key.toLowerCase());
  const isHeld = (dir: MovementDirection): boolean =>
    held.has(bindings.movement[dir].toLowerCase()) || held.has(`arrow${dir}`);

  const depth = isHeld("up")
    ? "forward"
    : isHeld("down")
      ? "back"
      : null;
  const side = isHeld("left") ? "left" : isHeld("right") ? "right" : null;
  const action =
    depth && side ? `step_${depth}_${side}` : STEP_DIRECTION_MAP[direction];
  return {
    type: "step",
    action,
    label: getStepLabel(action),
    modifiers: "Shift",
    key,
  };
}

/**
 * Resolve a keydown into at most one combat intent.
 *
 * Precedence: text-entry guard → system keys (hints, dev monitor, pause,
 * overlay) → grounded recovery → gameplay bindings (stance, technique,
 * attack, block, movement/step, lead-foot switch).
 */
export function resolveCombatInput(
  event: InputKeyEvent,
  bindings: ControlBinding,
  context: CombatInputContext,
): CombatInputIntent | null {
  if (event.defaultPrevented || isTypingTarget(event.target)) return null;

  // `key` is the logical bound key (recovers letters/digits when Alt/Option or
  // AltGr rewrote `event.key`). System keys like Escape, F1, arrows and Space
  // are unaffected by resolveBoundKey.
  const key = resolveBoundKey(event);
  const normalized = key;
  const originalKey = event.key;
  const systemEnabled = context.allowSystemKeys || context.enabled;
  const isDiscreteRepeat = event.repeat === true;
  // Browser/OS shortcuts and AltGr character input must never fire techniques,
  // stances or attacks. Shift is allowed (it merely uppercases event.key).
  const hasActionBlockingModifier = [event.ctrlKey, event.altKey, event.metaKey].some(
    Boolean,
  );

  // F1: toggle control hints (and suppress browser help).
  if (!hasActionBlockingModifier && systemEnabled && originalKey === "F1") {
    return isDiscreteRepeat ? null : { type: "hints" };
  }

  // F9: dev-only performance monitor toggle.
  if (!hasActionBlockingModifier && systemEnabled && context.dev && originalKey === "F9") {
    return isDiscreteRepeat ? null : { type: "performance_monitor" };
  }

  // Escape closes hints first; otherwise it and M toggle pause.
  if (!hasActionBlockingModifier && systemEnabled && originalKey === "Escape" && context.showHints) {
    return isDiscreteRepeat ? null : { type: "close_hints" };
  }
  if (
    !hasActionBlockingModifier &&
    systemEnabled &&
    bindings.pause.some((k) => k.toLowerCase() === normalized)
  ) {
    return isDiscreteRepeat ? null : { type: "pause" };
  }

  // Vital points overlay remains available while paused.
  if (
    !hasActionBlockingModifier &&
    systemEnabled &&
    normalized === bindings.vitalPointsOverlay.toLowerCase()
  ) {
    return isDiscreteRepeat ? null : { type: "vital_points_overlay", key: originalKey };
  }

  // Grounded getup overrides normal combat inputs.
  const isGrounded = context.currentAnimationState?.startsWith("ground_");
  if (isGrounded) {
    if (isDiscreteRepeat) return null;
    if (normalized === bindings.attack.toLowerCase()) {
      return { type: "recovery", action: "recovery_quick", key: originalKey };
    }
    if (normalized === "r" || originalKey === "Enter") {
      return { type: "recovery", action: "recovery_roll", key: originalKey };
    }
    if (event.shiftKey) {
      return { type: "recovery", action: "recovery_defensive", key: originalKey };
    }
    return null;
  }

  if (!context.enabled) return null;

  const stanceIndex = hasActionBlockingModifier
    ? -1
    : bindings.stances.findIndex((k) => k.toLowerCase() === normalized);
  if (stanceIndex >= 0) {
    if (isDiscreteRepeat) return null;
    return {
      type: "stance",
      index: stanceIndex,
      key: originalKey,
      alreadyActive: stanceIndex === context.currentStance,
    };
  }

  const techniqueIndex = hasActionBlockingModifier
    ? -1
    : bindings.techniques.findIndex((k) => k.toLowerCase() === normalized);
  if (techniqueIndex >= 0) {
    if (isDiscreteRepeat) return null;
    return { type: "technique", index: techniqueIndex, key: originalKey };
  }

  if (!hasActionBlockingModifier && normalized === bindings.attack.toLowerCase()) {
    if (isDiscreteRepeat) return null;
    return { type: "attack", key: originalKey };
  }

  if (!hasActionBlockingModifier && normalized === bindings.block.toLowerCase()) {
    if (isDiscreteRepeat) return null;
    return { type: "block", key: originalKey };
  }

  const direction = resolveMovementDirection(key, bindings);
  if (direction) {
    const intent = resolveStepIntent(
      event,
      direction,
      context.pressedKeys,
      bindings,
      key,
    );
    // Holding a direction may keep walking, but must not repeat a committed step.
    if (intent.type === "step") {
      return isDiscreteRepeat ? null : { ...intent, key: originalKey };
    }
    return { ...intent, key: originalKey };
  }

  if (
    !hasActionBlockingModifier &&
    bindings.stanceSideSwitch?.toLowerCase() === normalized
  ) {
    if (isDiscreteRepeat) return null;
    return { type: "stance_side_switch", key: originalKey };
  }

  return null;
}
