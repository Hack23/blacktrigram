/**
 * Hand shape selection for the player renderer.
 *
 * The authored clips own the arm and wrist; this module answers the single
 * question "which hand shape does this animation state hold?" so the costume
 * fingers, the anatomy hands and the guard catalogs all agree. Stance states
 * read the hand shapes declared on the trigram guard pose instead of a
 * blanket default, so a 손날 guard shows a knife hand while 건 shows fists.
 *
 * @module systems/animation/HandPoseSelection
 * @korean 손자세선택
 */

import { TrigramStance } from "@/types/common";
import { HandPoseType } from "@/types/hand-animation";
import type { PlayerAnimation } from "@/types/player-visual";
import { getTechniqueHandPose } from "./HandPoses";
import { TRIGRAM_GUARD_POSES } from "./TrigramGuardApplicator";

/** One hand shape per hand plus the blend time toward it. */
export interface HandPoseSelection {
  readonly left: HandPoseType;
  readonly right: HandPoseType;
  /** Seconds the fingers take to reach this shape. */
  readonly transitionSeconds: number;
}

/** Guard assumed when no stance is supplied or a pose omits its hands. */
const DEFAULT_GUARD: Readonly<Pick<HandPoseSelection, "left" | "right">> = {
  left: HandPoseType.FIST,
  right: HandPoseType.FIST,
};

const GUARD_TRANSITION_SECONDS = 0.15;
const BLOCK_TRANSITION_SECONDS = 0.1;
const IDLE_TRANSITION_SECONDS = 0.3;
const WALK_TRANSITION_SECONDS = 0.2;

/** Hand shapes of a stance's authored guard (defaults to fists). */
export function getGuardHandPoses(
  stance?: TrigramStance,
): Readonly<Pick<HandPoseSelection, "left" | "right">> {
  const pose = stance ? TRIGRAM_GUARD_POSES[stance] : undefined;
  return {
    left: pose?.leftHandPose ?? DEFAULT_GUARD.left,
    right: pose?.rightHandPose ?? DEFAULT_GUARD.right,
  };
}

/** True for the passive states that visually hold a guard between actions. */
function holdsGuard(state: PlayerAnimation): boolean {
  return ["stance_", "step_", "footwork_"].some((prefix) => state.startsWith(prefix));
}

export interface HandPoseSelectionOptions {
  readonly animation: PlayerAnimation;
  readonly attackAnimation?: string;
  readonly isBlocking?: boolean;
  readonly stance?: TrigramStance;
}

/**
 * Resolve the hand shapes for an animation state.
 *
 * Resolution order mirrors the clip ownership:
 *  1. Attacks use the technique's authored shape (jab → fist, lock → grab).
 *  2. Blocking and defending open the palms for parry and catch work.
 *  3. Walking relaxes the hands; everything else that holds a guard (stances,
 *     steps, footwork) takes the shapes declared by the current trigram guard.
 *  4. Idle returns to a relaxed neutral stand.
 */
export function selectHandPosePair(
  options: HandPoseSelectionOptions,
): HandPoseSelection {
  const { animation, attackAnimation, isBlocking = false, stance } = options;

  if (animation === "attack" || animation === "technique_execute" || animation === "counter") {
    const technique = getTechniqueHandPose(attackAnimation ?? animation);
    return {
      left: technique.leftHandPose,
      right: technique.rightHandPose,
      transitionSeconds: technique.transitionDuration,
    };
  }

  if (animation === "defend" || animation === "block" || isBlocking) {
    return {
      left: HandPoseType.OPEN,
      right: HandPoseType.OPEN,
      transitionSeconds: BLOCK_TRANSITION_SECONDS,
    };
  }

  if (animation === "walk") {
    return {
      left: HandPoseType.RELAXED,
      right: HandPoseType.RELAXED,
      transitionSeconds: WALK_TRANSITION_SECONDS,
    };
  }

  if (holdsGuard(animation)) {
    const guard = getGuardHandPoses(stance);
    return { ...guard, transitionSeconds: GUARD_TRANSITION_SECONDS };
  }

  return {
    left: HandPoseType.RELAXED,
    right: HandPoseType.RELAXED,
    transitionSeconds: IDLE_TRANSITION_SECONDS,
  };
}
