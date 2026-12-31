/**
 * Sliding movement-pad behaviour shared by every mobile D-Pad.
 *
 * The previous pads were eight discrete buttons: to change direction the
 * player had to lift their thumb and tap another small button, and the
 * radial layouts overlapped neighbouring targets. Fighting-game thumbs do
 * not work that way — this hook turns the whole pad into one surface:
 *
 * - `pointerdown` anywhere on the pad captures the pointer; the direction
 *   follows the finger continuously (`pointermove`) until release, even
 *   outside the pad bounds, so steering up → up-right → right is one drag.
 * - The pad centre is the origin. Inside `deadzonePx` the pad is neutral,
 *   which both prevents jitter from a resting thumb and gives an
 *   intentional "stop" without lifting.
 * - Angular hysteresis (see `directionFromOffset`) stops boundary flicker.
 * - Only the first pointer drives the pad. A second thumb landing on the
 *   pad is ignored instead of stealing movement; that thumb is free to hit
 *   Attack/Block on their own elements at the same time.
 * - Emissions are edge-triggered only: `start(dir)` when the active
 *   direction changes to a new one, a single `end` when it returns to
 *   neutral or the pointer is released. Consumers such as `useDPadKeys`
 *   diff the held keys, so a direction→direction transition needs no
 *   synthetic `end` first.
 * - Mouse/touch handlers remain as fallbacks for environments without
 *   Pointer Events (and DOM tests), guarded so a real pointer never
 *   double-fires through the compatibility mouse events Chrome synthesises
 *   after a touch.
 * - Keyboard: Arrow keys / WASD held on the focused pad combine into the
 *   same 8 directions; releasing keys or blurring releases movement.
 *
 * The thumb nub is positioned by mutating `nubRef`'s transform directly
 * from the move handler — at 120 Hz touch sampling on high-end phones a
 * React state update per move event would re-render the pad subtree every
 * frame for a purely visual offset. `activeDirection` state only changes
 * when the direction itself changes.
 *
 * @module components/shared/mobile/useSlidingPad
 * @category Mobile Controls
 * @korean 슬라이딩방향패드훅
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { triggerHaptic } from "../../../utils/haptics";
import {
  clampOffsetToRadius,
  directionFromKeys,
  directionFromOffset,
  isPadKey,
  offsetForDirection,
  type Direction,
  type DPadEventType,
} from "./dpadDirection";

export interface UseSlidingPadOptions {
  readonly onMove: (
    direction: Direction | null,
    eventType: DPadEventType,
  ) => void;
  readonly disabled?: boolean;
  /** Live pad size in CSS px, used to look up the centre from events. */
  readonly getPadSizePx: () => number;
  /** Neutral radius in CSS px (thumb inside it produces no direction). */
  readonly deadzonePx?: number;
  /** Sector hysteresis in degrees (default: 7). */
  readonly hysteresisDeg?: number;
  /** Haptic on every direction change (default: true). */
  readonly haptics?: boolean;
}

export interface SlidingPadReturn {
  /** Currently active direction, or null in the deadzone / released. */
  readonly activeDirection: Direction | null;
  /**
   * Attach to the thumb-nub element. Its transform is updated imperatively
   * during a drag (`translate(-50%, -50%) translate(x, y)`); reset to the
   * centre on release.
   */
  readonly nubRef: React.RefObject<HTMLDivElement | null>;
  /** Attach to the pad surface element. */
  readonly padHandlers: {
    readonly onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
    readonly onMouseDown: (e: React.MouseEvent<HTMLElement>) => void;
    readonly onMouseMove: (e: React.MouseEvent<HTMLElement>) => void;
    readonly onMouseUp: (e: React.MouseEvent<HTMLElement>) => void;
    readonly onMouseLeave: (e: React.MouseEvent<HTMLElement>) => void;
    readonly onTouchStart: (e: React.TouchEvent<HTMLElement>) => void;
    readonly onTouchMove: (e: React.TouchEvent<HTMLElement>) => void;
    readonly onTouchEnd: (e: React.TouchEvent<HTMLElement>) => void;
    readonly onTouchCancel: (e: React.TouchEvent<HTMLElement>) => void;
    readonly onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
    readonly onKeyUp: (e: React.KeyboardEvent<HTMLElement>) => void;
    readonly onBlur: (e: React.FocusEvent<HTMLElement>) => void;
    readonly onContextMenu: (e: React.SyntheticEvent<HTMLElement>) => void;
  };
  /** Release any active direction (also runs automatically on disable). */
  readonly release: () => void;
}

const MOUSE_POINTER_ID = -1;
const TOUCH_POINTER_ID = -2;

export function useSlidingPad({
  onMove,
  disabled = false,
  getPadSizePx,
  deadzonePx = 14,
  hysteresisDeg = 7,
  haptics = true,
}: UseSlidingPadOptions): SlidingPadReturn {
  const [activeDirection, setActiveDirection] =
    useState<Direction | null>(null);

  const activePointerIdRef = useRef<number | null>(null);
  const activeDirectionRef = useRef<Direction | null>(null);
  const pointerInputSeenRef = useRef(false);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const nubRef = useRef<HTMLDivElement | null>(null);

  // Latest callbacks/options via refs so the stable handlers below never
  // read stale closures and never need re-subscribing mid-drag.
  const onMoveRef = useRef(onMove);
  const optionsRef = useRef({ getPadSizePx, deadzonePx, hysteresisDeg, haptics, disabled });
  useLayoutEffect(() => {
    onMoveRef.current = onMove;
    optionsRef.current = { getPadSizePx, deadzonePx, hysteresisDeg, haptics, disabled };
  });

  const setNubOffset = useCallback((x: number, y: number): void => {
    const nub = nubRef.current;
    if (nub) {
      nub.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
    }
  }, []);

  const applyDirection = useCallback(
    (next: Direction | null): void => {
      const previous = activeDirectionRef.current;
      if (next === previous) return;
      activeDirectionRef.current = next;
      setActiveDirection(next);
      if (next !== null) {
        if (optionsRef.current.haptics) triggerHaptic("light");
        onMoveRef.current(next, "start");
      } else if (previous !== null) {
        onMoveRef.current(null, "end");
      }
    },
    [],
  );

  const release = useCallback((): void => {
    activePointerIdRef.current = null;
    heldKeysRef.current.clear();
    setNubOffset(0, 0);
    applyDirection(null);
  }, [applyDirection, setNubOffset]);

  // A pause/round transition can disable the pad while a finger is held
  // down; the pointerup may never arrive. Release logically instead of
  // leaving the fighter running until the next touch.
  useEffect(() => {
    if (disabled) release();
  }, [disabled, release]);

  const resolveFromClient = useCallback(
    (clientX: number, clientY: number, currentTarget: HTMLElement): void => {
      const rect = currentTarget.getBoundingClientRect();
      const { deadzonePx: deadzone, hysteresisDeg: hysteresis } =
        optionsRef.current;
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const next = directionFromOffset(dx, dy, {
        deadzonePx: deadzone,
        previous: activeDirectionRef.current,
        hysteresisDeg: hysteresis,
      });
      applyDirection(next);
      // The nub follows the finger even inside the deadzone (subtle drift
      // is natural), clamped so it cannot leave the pad face.
      const maxTravel = Math.max(0, rect.width / 2 - 14);
      const clamped = clampOffsetToRadius(dx, dy, maxTravel);
      setNubOffset(next === null ? clamped.x * 0.35 : clamped.x, next === null ? clamped.y * 0.35 : clamped.y);
    },
    [applyDirection, setNubOffset],
  );

  const beginPointer = useCallback(
    (pointerId: number, clientX: number, clientY: number, target: HTMLElement): void => {
      if (optionsRef.current.disabled) return;
      if (activePointerIdRef.current !== null) return; // first thumb owns the pad
      activePointerIdRef.current = pointerId;
      resolveFromClient(clientX, clientY, target);
    },
    [resolveFromClient],
  );

  const movePointer = useCallback(
    (pointerId: number, clientX: number, clientY: number, target: HTMLElement): void => {
      if (optionsRef.current.disabled) return;
      if (activePointerIdRef.current !== pointerId) return;
      resolveFromClient(clientX, clientY, target);
    },
    [resolveFromClient],
  );

  const endPointer = useCallback(
    (pointerId: number): void => {
      if (activePointerIdRef.current !== pointerId) return;
      release();
    },
    [release],
  );

  const padHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>): void => {
      pointerInputSeenRef.current = true;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.currentTarget.setPointerCapture === "function") {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture is an enhancement; direct hits still work without it.
        }
      }
      beginPointer(e.pointerId, e.clientX, e.clientY, e.currentTarget);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>): void => {
      movePointer(e.pointerId, e.clientX, e.clientY, e.currentTarget);
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>): void => {
      e.preventDefault();
      endPointer(e.pointerId);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>): void => {
      endPointer(e.pointerId);
    },
    // Fallbacks for environments without Pointer Events. Once a real
    // pointer has been seen these stay inert so Chrome's synthesised
    // compatibility mouse events cannot double-fire a press.
    onMouseDown: (e: React.MouseEvent<HTMLElement>): void => {
      if (pointerInputSeenRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      beginPointer(MOUSE_POINTER_ID, e.clientX, e.clientY, e.currentTarget);
    },
    onMouseMove: (e: React.MouseEvent<HTMLElement>): void => {
      if (pointerInputSeenRef.current) return;
      movePointer(MOUSE_POINTER_ID, e.clientX, e.clientY, e.currentTarget);
    },
    onMouseUp: (): void => {
      if (pointerInputSeenRef.current) return;
      endPointer(MOUSE_POINTER_ID);
    },
    onMouseLeave: (): void => {
      if (pointerInputSeenRef.current) return;
      endPointer(MOUSE_POINTER_ID);
    },
    onTouchStart: (e: React.TouchEvent<HTMLElement>): void => {
      if (pointerInputSeenRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      e.preventDefault();
      e.stopPropagation();
      beginPointer(TOUCH_POINTER_ID, touch.clientX, touch.clientY, e.currentTarget);
    },
    onTouchMove: (e: React.TouchEvent<HTMLElement>): void => {
      if (pointerInputSeenRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      movePointer(TOUCH_POINTER_ID, touch.clientX, touch.clientY, e.currentTarget);
    },
    onTouchEnd: (): void => {
      if (pointerInputSeenRef.current) return;
      endPointer(TOUCH_POINTER_ID);
    },
    onTouchCancel: (): void => {
      if (pointerInputSeenRef.current) return;
      endPointer(TOUCH_POINTER_ID);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>): void => {
      if (!isPadKey(e.key)) return;
      e.preventDefault();
      if (optionsRef.current.disabled || e.repeat) return;
      heldKeysRef.current.add(e.key);
      activePointerIdRef.current = null; // keyboard takes over cleanly
      const direction = directionFromKeys(heldKeysRef.current);
      applyDirection(direction);
      if (direction) {
        const offset = offsetForDirection(
          direction,
          optionsRef.current.getPadSizePx() * 0.32,
        );
        setNubOffset(offset.x, offset.y);
      } else {
        setNubOffset(0, 0);
      }
    },
    onKeyUp: (e: React.KeyboardEvent<HTMLElement>): void => {
      if (!isPadKey(e.key)) return;
      e.preventDefault();
      heldKeysRef.current.delete(e.key);
      applyDirection(directionFromKeys(heldKeysRef.current));
      if (heldKeysRef.current.size === 0) setNubOffset(0, 0);
    },
    onBlur: (): void => {
      release();
    },
    onContextMenu: (e: React.SyntheticEvent<HTMLElement>): void => {
      // A long-press on a held pad must not open the Android context menu
      // mid-fight (the pad sets touch-action: none, but long-press callout
      // is governed separately on some WebViews).
      e.preventDefault();
    },
  };

  return { activeDirection, nubRef, padHandlers, release };
}
