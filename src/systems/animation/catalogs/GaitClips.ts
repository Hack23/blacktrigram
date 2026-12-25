/**
 * Looping walk and run cycles placed by leg IK.
 *
 * @module systems/animation/catalogs/GaitClips
 * @category Animation
 * @korean 보행주기클립
 */

import type { SkeletalAnimation, StanceGuardPose } from "@/types/skeletal";
import {
  MOVE_DIRECTION_VECTORS,
  type MoveDirection,
} from "../../movement/StepMotion";
import {
  DEFAULT_GUARD_POSE,
  GROUND_FOOT_Y,
  canonicalPoseToKeyframe,
  type LegGeometry,
} from "../builders/SkeletonRig";
import { getGaitFootPlacement } from "./GuardFootPlacement";

/** Shape of a full two-stride cycle. @korean 보행특성 */
export interface Gait {
  /** Seconds per full cycle (both legs). */
  readonly duration: number;
  /** Forward lean of the pelvis in radians. */
  readonly pitch: number;
  /** Foot travel each side of the body in meters. */
  readonly stride: number;
  /** Peak height of the swinging foot in meters. */
  readonly lift: number;
  /** Half distance between the feet; ignored when a guard pose is given. */
  readonly width: number;
  /** Pelvis height offset in meters. */
  readonly pelvisY: number;
}

const SAMPLES = 12;

/**
 * Stride scale for travel with a lateral component: the feet must not cross,
 * so sideways steps are shorter. The scale applies UNIFORMLY along the whole
 * travel vector (direction is preserved — diagonals stay diagonal) and the
 * cycle duration shrinks by the same factor, so ground speed
 * (4 × stride / duration) is identical in every direction while the cadence
 * quickens sideways, like a fighter's lateral shuffle.
 */
export function gaitDirectionScale(direction: MoveDirection): number {
  return 1 - 0.5 * Math.abs(MOVE_DIRECTION_VECTORS[direction].x);
}

/**
 * Foot offset along the travel direction at a phase of the cycle.
 * First half: planted and passing under the body. Second half: swinging.
 */
function footAt(phase: number, gait: Gait): { along: number; up: number } {
  const p = phase % 1;
  if (p < 0.5) return { along: gait.stride * (1 - 4 * p), up: 0 };
  const swing = (p - 0.5) * 2;
  return {
    along: -gait.stride * Math.cos(Math.PI * swing),
    up: gait.lift * Math.sin(Math.PI * swing),
  };
}

/**
 * Build a cycle travelling in `direction` while the body faces forward.
 *
 * With `pose`, the feet stand on the guard's own placement (width, depth
 * and weight commitment) and the pelvis rides at the guard's height plus
 * the gait's own crouch adjustment, so locomotion never widens, narrows or
 * raises the stance it started from. A raised (crane) foot plants at ground
 * level for the gait; its guard tuck resumes at rest.
 *
 * @param options.pose - Stance guard pose to gait from
 * @param options.legGeometry - Body proportions to solve the legs for
 * @korean 보행주기클립생성
 */
export function buildGaitClip(
  name: string,
  koreanName: string,
  gait: Gait,
  direction: MoveDirection = "forward",
  options?: { pose?: StanceGuardPose; legGeometry?: LegGeometry },
): SkeletalAnimation {
  const placement = options?.pose
    ? getGaitFootPlacement(options.pose)
    : undefined;
  const vector = MOVE_DIRECTION_VECTORS[direction];
  const scale = gaitDirectionScale(direction);
  const duration = gait.duration * scale;
  const keyframes = Array.from({ length: SAMPLES + 1 }, (_, index) => {
    const phase = index / SAMPLES;
    const left = footAt(phase, gait);
    const right = footAt(phase + 0.5, gait);
    const place = (
      side: -1 | 1,
      foot: typeof left,
    ): [number, number, number] => {
      const base = placement
        ? side < 0
          ? placement.leftFoot
          : placement.rightFoot
        : undefined;
      return [
        (base ? base[0] : side * gait.width) + vector.x * foot.along * scale,
        GROUND_FOOT_Y + foot.up,
        (base ? base[2] : 0) + vector.z * foot.along * scale,
      ];
    };
    const swing = Math.cos(2 * Math.PI * phase);
    const guardOffset = placement?.pelvisOffset;
    return canonicalPoseToKeyframe(
      duration * phase,
      {
        ...DEFAULT_GUARD_POSE,
        // Leaning into the travel direction; backpedalling stays upright.
        // The guard's weight commitment (pelvis x/z) and depth (pelvis y)
        // carry through the whole cycle.
        pelvisOffset: [
          guardOffset ? guardOffset[0] : 0,
          (guardOffset ? guardOffset[1] : 0) +
            gait.pelvisY +
            0.018 * Math.abs(Math.sin(2 * Math.PI * phase)),
          guardOffset ? guardOffset[2] : 0,
        ],
        pelvisRot: [
          gait.pitch * (0.35 + 0.65 * Math.max(0, vector.z)),
          (placement ? placement.pelvisRot[1] : 0) + 0.07 * swing * vector.z,
          (placement ? placement.pelvisRot[2] : 0) - 0.05 * vector.x,
        ],
        leftFoot: place(-1, left),
        rightFoot: place(1, right),
        leftFootYaw: placement?.leftFootYaw,
        rightFootYaw: placement?.rightFootYaw,
      },
      "linear",
      options?.legGeometry,
    );
  });
  return {
    name,
    koreanName,
    keyframes,
    duration,
    loop: true,
    type: "movement",
    // Planted-foot ground speed: 4 × stride amplitude per cycle, invariant
    // across directions (stride and duration scale together).
    groundSpeed: (4 * gait.stride) / gait.duration,
  };
}
