/**
 * useDPadKeys - lets the touch D-pad drive the keyboard movement controls.
 *
 * @module hooks/useDPadKeys
 * @category Mobile
 * @korean 방향패드키훅
 */

import { useCallback, useRef } from "react";
import type {
  Direction,
  DPadEventType,
} from "../components/shared/mobile/dpadDirection";

const KEYS_BY_PART: Readonly<Record<string, string>> = {
  up: "w",
  down: "s",
  left: "a",
  right: "d",
};

/**
 * @returns D-pad handler that holds and releases WASD; diagonals hold two keys
 * @korean 방향패드키훅사용
 */
export function useDPadKeys(): (
  direction: Direction | null,
  eventType: DPadEventType,
) => void {
  const held = useRef<readonly string[]>([]);
  return useCallback((direction, eventType) => {
    const next =
      eventType === "end" || !direction
        ? []
        : direction.split("-").map((part) => KEYS_BY_PART[part]);
    const emit = (type: "keydown" | "keyup", key: string): void => {
      window.dispatchEvent(
        new KeyboardEvent(type, {
          key,
          code: `Key${key.toUpperCase()}`,
          bubbles: true,
          cancelable: true,
        }),
      );
    };
    for (const key of held.current) if (!next.includes(key)) emit("keyup", key);
    for (const key of next) if (!held.current.includes(key)) emit("keydown", key);
    held.current = next;
  }, []);
}
