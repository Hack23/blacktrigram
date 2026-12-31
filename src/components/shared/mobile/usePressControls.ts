/**
 * Single press lifecycle for touch buttons (attack, block, stance, …).
 *
 * Every mobile button used to hand-roll `onTouchStart` + `onMouseDown`
 * (+ `onTouchEnd` + `onMouseUp` + `onMouseLeave`) — and therefore risked
 * firing twice on touch devices, where the browser synthesises mouse
 * events after a tap, or missing the release when the finger slid off.
 * `MobileControlsPure` already had a pointer-first version with a
 * "pointer seen" guard; this hook is that logic, extracted so all buttons
 * share one correct implementation:
 *
 * - Pointer Events drive the press when available, with pointer capture
 *   so releasing outside the button still ends the press.
 * - Mouse/touch handlers are inert fallbacks once a real pointer has been
 *   seen (they also keep DOM tests and legacy WebViews working).
 * - `disabled` suppresses starts but never ends: releasing a held block
 *   must still be reported when a round ends mid-press.
 * - The callbacks fire synchronously on press. The previous drei buttons
 *   deferred state updates to `requestIdleCallback`, which can lag well
 *   past a frame while the 3D fight is rendering — an attack that fires
 *   "when the browser is idle" feels broken on a phone.
 *
 * @module components/shared/mobile/usePressControls
 * @category Mobile Controls
 * @korean 버튼프레스훅
 */

import React, { useCallback, useLayoutEffect, useRef } from "react";

/** Press lifecycle phase reported to hold-style controls (Block). */
export type ButtonEventType = "start" | "end";

export type PressControlEvent =
  | React.PointerEvent<HTMLElement>
  | React.MouseEvent<HTMLElement>
  | React.TouchEvent<HTMLElement>;

export interface UsePressControlsOptions {
  readonly onStart: (event: PressControlEvent) => void;
  readonly onEnd: (event: PressControlEvent) => void;
  readonly disabled?: boolean;
}

export interface PressHandlers {
  readonly onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
  readonly onMouseDown: (e: React.MouseEvent<HTMLElement>) => void;
  readonly onMouseUp: (e: React.MouseEvent<HTMLElement>) => void;
  readonly onMouseLeave: (e: React.MouseEvent<HTMLElement>) => void;
  readonly onTouchStart: (e: React.TouchEvent<HTMLElement>) => void;
  readonly onTouchEnd: (e: React.TouchEvent<HTMLElement>) => void;
  readonly onTouchCancel: (e: React.TouchEvent<HTMLElement>) => void;
  readonly onContextMenu: (e: React.SyntheticEvent<HTMLElement>) => void;
}

function stopEvent(event: PressControlEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

export function usePressControls({
  onStart,
  onEnd,
  disabled = false,
}: UsePressControlsOptions): PressHandlers {
  const pointerInputSeenRef = useRef(false);

  // Latest-callback refs: stable handlers, no stale closures. Updated in
  // a layout effect (not during render) per react-hooks lint rules; layout
  // effects run before any user event can fire.
  const onStartRef = useRef(onStart);
  const onEndRef = useRef(onEnd);
  const disabledRef = useRef(disabled);
  useLayoutEffect(() => {
    onStartRef.current = onStart;
    onEndRef.current = onEnd;
    disabledRef.current = disabled;
  });

  const start = useCallback((event: PressControlEvent): void => {
    if (disabledRef.current) return;
    stopEvent(event);
    onStartRef.current(event);
  }, []);

  const end = useCallback((event: PressControlEvent): void => {
    stopEvent(event);
    onEndRef.current(event);
  }, []);

  return {
    onPointerDown: (e) => {
      pointerInputSeenRef.current = true;
      if (typeof e.currentTarget.setPointerCapture === "function") {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture is an enhancement; the basic press still works.
        }
      }
      start(e);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onMouseDown: (e) => {
      if (!pointerInputSeenRef.current) start(e);
    },
    onMouseUp: (e) => {
      if (!pointerInputSeenRef.current) end(e);
    },
    onMouseLeave: (e) => {
      if (!pointerInputSeenRef.current) end(e);
    },
    onTouchStart: (e) => {
      if (!pointerInputSeenRef.current) start(e);
    },
    onTouchEnd: (e) => {
      if (!pointerInputSeenRef.current) end(e);
    },
    onTouchCancel: (e) => {
      if (!pointerInputSeenRef.current) end(e);
    },
    onContextMenu: (e) => {
      e.preventDefault();
    },
  };
}
