/**
 * Where each stance guard puts its feet.
 *
 * Idle guards, steps and side switches share this placement, so a fighter
 * always lands exactly in the guard they left.
 *
 * @module systems/animation/catalogs/GuardFootPlacement
 * @category Animation
 * @korean 방어자세발위치
 */

import type { StanceGuardPose } from "@/types/skeletal";
import { GROUND_FOOT_Y, type LegTargets } from "../builders/SkeletonRig";

const HIP_HALF_WIDTH = 0.161;
/** Keeps the body weight between the feet rather than behind them. */
const CENTER_OF_MASS_Z = 0.03;
/** Pelvis offset of a fully upright guard; soft knees, never locked. */
const GUARD_PELVIS_Y = 0.07;

/**
 * Resolve the foot targets of a right-lead guard.
 *
 * @param pose - Stance guard pose
 * @param sink - Extra pelvis drop in meters; the planted feet bend the knees
 * @korean 방어자세발위치계산
 */
export function getGuardFootPlacement(
  pose: StanceGuardPose,
  sink = 0,
): LegTargets {
  const spread = Math.max(0, pose.stanceWidth - 0.3) * 0.65;
  const halfWidth = HIP_HALF_WIDTH + Math.sin(spread) * 0.6;
  const halfDepth = Math.min(0.27, (pose.stanceDepth ?? 0) * 0.6);
  const pelvisY = GUARD_PELVIS_Y + (pose.pelvisHeight ?? 0) * 0.35 - sink;
  return {
    pelvisOffset: [0, pelvisY, 0],
    pelvisRot: [0, pose.pelvis.y * 0.45, 0],
    leftFoot: [-halfWidth, GROUND_FOOT_Y, CENTER_OF_MASS_Z - halfDepth],
    rightFoot: [halfWidth, GROUND_FOOT_Y, CENTER_OF_MASS_Z + halfDepth],
    leftFootYaw: pose.leftLeg.ankle.y,
    rightFootYaw: pose.rightLeg.ankle.y,
  };
}
