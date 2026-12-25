/**
 * Shared input matrix for every tactical movement pattern.
 *
 * Used by both CombatScreen3D and TrainingScreen3D integration tests so the
 * two screens are verified to resolve identical modifier combinations,
 * including altered `event.key` values produced by macOS Option / AltGr.
 *
 * @module test/tacticalMovementCases
 * @korean 전술보법입력매트릭스
 */

export interface TacticalChord {
  readonly key: string;
  /** Physical code; essential when Alt/Option/AltGr rewrites `event.key`. */
  readonly code?: string;
  readonly shiftKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly altKey?: boolean;
}

export interface TacticalMovementCase {
  readonly label: string;
  readonly korean: string;
  /** Action produced by the keyboard resolver. */
  readonly action: string;
  /** Animation state played by the footwork system. */
  readonly expectedState: string;
  /** Keydown sequence (diagonals arrive as two chords in the same frame). */
  readonly chords: readonly TacticalChord[];
}

export const TACTICAL_MOVEMENT_CASES: readonly TacticalMovementCase[] = [
  // 전술보법 (Shift + WASD)
  { label: "Shift+W forward step", korean: "전진보법", action: "step_forward", expectedState: "step_forward", chords: [{ key: "w", code: "KeyW", shiftKey: true }] },
  { label: "Shift+S retreat step", korean: "후진보법", action: "step_back", expectedState: "step_back", chords: [{ key: "s", code: "KeyS", shiftKey: true }] },
  { label: "Shift+A left step", korean: "좌측면보법", action: "step_left", expectedState: "step_left", chords: [{ key: "a", code: "KeyA", shiftKey: true }] },
  { label: "Shift+D right step", korean: "우측면보법", action: "step_right", expectedState: "step_right", chords: [{ key: "d", code: "KeyD", shiftKey: true }] },
  { label: "Shift+W+A forward-left step", korean: "전좌측보법", action: "step_forward_left", expectedState: "step_forward_left", chords: [{ key: "w", code: "KeyW", shiftKey: true }, { key: "a", code: "KeyA", shiftKey: true }] },
  { label: "Shift+W+D forward-right step", korean: "전우측보법", action: "step_forward_right", expectedState: "step_forward_right", chords: [{ key: "w", code: "KeyW", shiftKey: true }, { key: "d", code: "KeyD", shiftKey: true }] },
  { label: "Shift+S+A back-left step", korean: "후좌측보법", action: "step_back_left", expectedState: "step_back_left", chords: [{ key: "s", code: "KeyS", shiftKey: true }, { key: "a", code: "KeyA", shiftKey: true }] },
  { label: "Shift+S+D back-right step", korean: "후우측보법", action: "step_back_right", expectedState: "step_back_right", chords: [{ key: "s", code: "KeyS", shiftKey: true }, { key: "d", code: "KeyD", shiftKey: true }] },

  // 미끄럼보 (Alt + WASD, macOS Option alters event.key)
  { label: "Alt+W slide forward (Option+∑)", korean: "미끄럼보 전", action: "footwork_slide_forward", expectedState: "footwork_slide_forward", chords: [{ key: "∑", code: "KeyW", altKey: true }] },
  { label: "Alt+S slide back (Option+ß)", korean: "미끄럼보 후", action: "footwork_slide_back", expectedState: "footwork_slide_back", chords: [{ key: "ß", code: "KeyS", altKey: true }] },
  { label: "Alt+A slide left (AltGr+å)", korean: "미끄럼보 좌", action: "footwork_slide_left", expectedState: "footwork_slide_left", chords: [{ key: "å", code: "KeyA", altKey: true }] },
  { label: "Alt+D slide right (AltGr+∂)", korean: "미끄럼보 우", action: "footwork_slide_right", expectedState: "footwork_slide_right", chords: [{ key: "∂", code: "KeyD", altKey: true }] },

  // Ctrl + W/S slides, Ctrl + A/D circular steps
  { label: "Ctrl+W slide forward", korean: "미끄럼보 전", action: "footwork_slide_forward", expectedState: "footwork_slide_forward", chords: [{ key: "w", code: "KeyW", ctrlKey: true }] },
  { label: "Ctrl+S slide back", korean: "미끄럼보 후", action: "footwork_slide_back", expectedState: "footwork_slide_back", chords: [{ key: "s", code: "KeyS", ctrlKey: true }] },
  { label: "Ctrl+A circular left", korean: "원형보 좌", action: "footwork_circular_left", expectedState: "footwork_circular_left", chords: [{ key: "a", code: "KeyA", ctrlKey: true }] },
  { label: "Ctrl+D circular right", korean: "원형보 우", action: "footwork_circular_right", expectedState: "footwork_circular_right", chords: [{ key: "d", code: "KeyD", ctrlKey: true }] },

  // 축족회전 (Shift + Ctrl + A/D)
  { label: "Shift+Ctrl+A pivot left", korean: "축족회전 좌", action: "footwork_pivot_left", expectedState: "footwork_pivot_left", chords: [{ key: "a", code: "KeyA", ctrlKey: true, shiftKey: true }] },
  { label: "Shift+Ctrl+D pivot right", korean: "축족회전 우", action: "footwork_pivot_right", expectedState: "footwork_pivot_right", chords: [{ key: "d", code: "KeyD", ctrlKey: true, shiftKey: true }] },

  // 섞음보 (Shift + Ctrl + W/S)
  { label: "Shift+Ctrl+W shuffle in", korean: "섞음보", action: "footwork_shuffle", expectedState: "footwork_shuffle", chords: [{ key: "w", code: "KeyW", ctrlKey: true, shiftKey: true }] },
  { label: "Shift+Ctrl+S shuffle out", korean: "섞음보 후", action: "footwork_shuffle_back", expectedState: "footwork_shuffle", chords: [{ key: "s", code: "KeyS", ctrlKey: true, shiftKey: true }] },

  // Arrow keys take every modifier as well
  { label: "Shift+ArrowUp forward step", korean: "전진보법", action: "step_forward", expectedState: "step_forward", chords: [{ key: "ArrowUp", code: "ArrowUp", shiftKey: true }] },
  { label: "Alt+ArrowUp slide forward (Option+˛)", korean: "미끄럼보 전", action: "footwork_slide_forward", expectedState: "footwork_slide_forward", chords: [{ key: "˛", code: "ArrowUp", altKey: true }] },
  { label: "Ctrl+ArrowLeft circular left (Option+∂)", korean: "원형보 좌", action: "footwork_circular_left", expectedState: "footwork_circular_left", chords: [{ key: "∂", code: "ArrowLeft", ctrlKey: true }] },
  { label: "Shift+Ctrl+ArrowRight pivot right", korean: "축족회전 우", action: "footwork_pivot_right", expectedState: "footwork_pivot_right", chords: [{ key: "ArrowRight", code: "ArrowRight", ctrlKey: true, shiftKey: true }] },
  { label: "Shift+Ctrl+ArrowUp shuffle in", korean: "섞음보", action: "footwork_shuffle", expectedState: "footwork_shuffle", chords: [{ key: "ArrowUp", code: "ArrowUp", ctrlKey: true, shiftKey: true }] },
];

/** Dispatch the chords of one movement case through the caller's key sender. */
export function pressTacticalChords(
  testCase: TacticalMovementCase,
  send: (init: KeyboardEventInit) => void,
): void {
  for (const chord of testCase.chords) {
    send({
      key: chord.key,
      code: chord.code,
      shiftKey: chord.shiftKey,
      ctrlKey: chord.ctrlKey,
      altKey: chord.altKey,
      bubbles: true,
      cancelable: true,
    });
  }
}
