/**
 * useGlidingPosition - walks a fighter to positions that change in jumps.
 *
 * The AI decides a few times per second and moves up to 35 cm at once. This
 * hook carries the visible body there at walking pace and reports the heading,
 * so the fighter walks instead of teleporting.
 *
 * @module hooks/useGlidingPosition
 * @category Combat Hooks
 * @korean 활주위치훅
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Position } from "../types/common";
import type { GroundVector } from "../systems/movement/StepMotion";
import { BASE_WALK_SPEED_MPS } from "../types/physicsConstants";

/**
 * Walking pace in m/s: the canonical guard walk (BASE_WALK_SPEED_MPS), so
 * the AI's gait cycle matches its glide speed instead of skating at 2-3×.
 */
const GLIDE_SPEED = BASE_WALK_SPEED_MPS;
/** Longest time a body may lag behind its logical position, in seconds. */
const MAX_LAG_SECONDS = 0.3;
/** Jumps beyond this are placements, e.g. a new round, not travel. */
const TELEPORT_DISTANCE = 1.5;
const ARRIVAL_DISTANCE = 0.01;

export interface GlidingPosition {
  readonly position: Position;
  /** World direction of travel while gliding. */
  readonly heading?: GroundVector;
  /** Glide pace in m/s while travelling (0 when settled) — for gait rate matching. */
  readonly speed: number;
  /** Advance the body; call once per rendered frame. */
  readonly advance: (deltaTime: number) => void;
}

/**
 * @param target - Logical position in meters
 * @korean 활주위치훅사용
 */
export function useGlidingPosition(target: Position): GlidingPosition {
  const [position, setPosition] = useState(target);
  const bodyRef = useRef(target);
  const targetRef = useRef(target);
  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  const advance = useCallback((deltaTime: number) => {
    const body = bodyRef.current;
    const goal = targetRef.current;
    if (body.x === goal.x && body.y === goal.y) return;
    const dx = goal.x - body.x;
    const dy = goal.y - body.y;
    const distance = Math.hypot(dx, dy);
    const reach = Math.max(GLIDE_SPEED, distance / MAX_LAG_SECONDS) * deltaTime;
    const arrived =
      distance > TELEPORT_DISTANCE || distance <= reach + ARRIVAL_DISTANCE;
    bodyRef.current = arrived
      ? goal
      : { x: body.x + (dx / distance) * reach, y: body.y + (dy / distance) * reach };
    setPosition(bodyRef.current);
  }, []);

  const dx = target.x - position.x;
  const dy = target.y - position.y;
  const distance = Math.hypot(dx, dy);
  const travelling = distance > ARRIVAL_DISTANCE && distance <= TELEPORT_DISTANCE;
  const heading = useMemo(
    () => (travelling ? { x: dx, z: dy } : undefined),
    [travelling, dx, dy],
  );
  return { position, heading, speed: travelling ? GLIDE_SPEED : 0, advance };
}
