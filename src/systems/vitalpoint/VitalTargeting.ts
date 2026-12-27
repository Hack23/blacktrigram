/**
 * VitalTargeting - shared strike-to-vital-point quality computation
 *
 * **Korean**: 급소 조준 계산 (Vital Point Targeting)
 *
 * One implementation of "will this strike actually reach that vital point?"
 * used by both CombatSystem (vs a fighter) and the training dummy impact:
 *
 * - The strike's height is the FK-measured striker height of the technique's
 *   canonical clip at its hit peak (see StrikeProfile), scaled to the
 *   attacker's build.
 * - The point's height comes from the anatomical body mapping on the
 *   defender's build.
 * - Quality falls off with height-band error, the point's targeting
 *   difficulty, and reach margin. Grapple/control techniques skip the
 *   height band (control, not trajectory, exposes the point).
 *
 * @module systems/vitalpoint/VitalTargeting
 * @category Vital Point System
 * @korean 급소조준계산
 */

import type { PhysicalAttributes } from "@/types";
import { CombatAttackType, DamageType } from "@/types/common";
import type { AnimationType } from "../animation/builders/MartialArtsAnimationBuilder";
import {
  getStrikeProfile,
  scaleStrikeHeight,
} from "../animation/core/StrikeProfile";
import type { KoreanTechnique, VitalPoint } from "./types";
import { getVitalPointRigPosition } from "./VitalPointBodyMapping";

/** Height error (m) at which strike quality decays to zero. */
export const VITAL_HEIGHT_BAND_M = 0.3;

/** Joint control and grappling resolve by control/reach, not a strike-height band. */
export function isControlBasedTechnique(technique: KoreanTechnique): boolean {
  return (
    technique.type === CombatAttackType.GRAPPLE ||
    technique.type === CombatAttackType.THROW ||
    technique.damageType === DamageType.JOINT
  );
}

export interface VitalQualityInput {
  readonly vitalPoint: VitalPoint;
  readonly technique: KoreanTechnique;
  /** AnimationType whose canonical clip delivers the strike. */
  readonly animationType: AnimationType | undefined;
  readonly attackerAttributes: PhysicalAttributes;
  readonly defenderAttributes: PhysicalAttributes;
  /** 0 = barely in range, 1 = point blank. */
  readonly reachMargin01: number;
}

/**
 * Probability-quality (0..~0.95) that a landed strike connects with the
 * targeted vital point. Callers roll `Math.random() < quality`.
 */
export function calculateVitalQuality(input: VitalQualityInput): number {
  const { vitalPoint, technique, animationType, reachMargin01 } = input;
  const difficulty = vitalPoint.targetingDifficulty ?? 0.5;
  const difficultyFactor = 1 - difficulty * 0.45;

  if (isControlBasedTechnique(technique)) {
    return difficultyFactor * (0.7 + 0.3 * reachMargin01);
  }

  const profile =
    animationType !== undefined ? getStrikeProfile(animationType) : undefined;
  if (!profile) {
    // No measured profile: difficulty-only quality (legacy fallback).
    return difficultyFactor * (0.65 + 0.35 * reachMargin01);
  }

  const strikeHeight = scaleStrikeHeight(
    profile,
    input.attackerAttributes,
  );
  const pointHeight = getVitalPointRigPosition(
    vitalPoint.id,
    vitalPoint.position,
    { physicalAttributes: input.defenderAttributes },
  )[1];
  const bandFactor = Math.max(
    0,
    1 - Math.abs(strikeHeight - pointHeight) / VITAL_HEIGHT_BAND_M,
  );
  return bandFactor * difficultyFactor * (0.65 + 0.35 * reachMargin01);
}
