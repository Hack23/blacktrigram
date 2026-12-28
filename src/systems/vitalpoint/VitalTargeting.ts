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
  getTechniqueStrikeProfile,
  scaleStrikeHeight,
} from "../animation/core/StrikeProfile";
import { BoneName } from "@/types/skeletal";
import type { KoreanTechnique, VitalPoint } from "./types";
import { getVitalPointBodyPosition } from "./VitalPointBodyMapping";

/** Height error (m) at which strike quality decays to zero. */
export const VITAL_HEIGHT_BAND_M = 0.3;

/**
 * Striker-bone candidacy for a technique, mirroring PhysicalReachCalculator
 * and TechniqueVitalAudit: a knee strike's contact surface is the knee (the
 * foot trails below it), an elbow strike's is the elbow point, a kick's is
 * the foot, and everything else is the hand — so the measured height is the
 * limb that actually makes contact, not whichever bone travels farthest.
 */
function preferredStrikerBones(
  technique: KoreanTechnique,
): readonly BoneName[] {
  const reachConfig = technique.reachConfig;
  if (reachConfig?.techniqueType === "knee") {
    return [BoneName.KNEE_L, BoneName.KNEE_R];
  }
  if (reachConfig?.techniqueType === "elbow") {
    return [BoneName.ELBOW_L, BoneName.ELBOW_R];
  }
  if (reachConfig?.bodyPart === "leg") {
    return [BoneName.FOOT_L, BoneName.FOOT_R];
  }
  return [BoneName.HAND_L, BoneName.HAND_R];
}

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

  // Measure the clip Combat/Training actually render for this technique
  // (its canonical technique-ID clip), not the generic AnimationType clip:
  // the two diverge whenever a technique carries a per-technique strike
  // signature — e.g. geon_heaven_strike's fist lands at temple height while
  // the generic SHOCKING_HAMMER_FIST clip lands at chest height, which made
  // its declared temple target unreachable (quality 0) in gameplay. Falls
  // back to the generic AnimationType profile for techniques without a
  // dedicated clip, exactly as PhysicalReachCalculator does for reach.
  const resolvedType = animationType ?? technique.animationType;
  const profile =
    (resolvedType !== undefined
      ? getTechniqueStrikeProfile(
          technique.id,
          technique.stance,
          resolvedType,
          preferredStrikerBones(technique),
        )
      : undefined) ??
    (resolvedType !== undefined ? getStrikeProfile(resolvedType) : undefined);
  if (!profile) {
    // No measured profile: difficulty-only quality (legacy fallback).
    return difficultyFactor * (0.65 + 0.35 * reachMargin01);
  }

  const strikeHeight = scaleStrikeHeight(
    profile,
    input.attackerAttributes,
  );
  // Grounded frame: StrikeProfile heights are FK-measured through playback
  // (ground at y=0), and the rendered defender stands in that same frame —
  // the raw bind frame (getVitalPointRigPosition) sits ~0.16 m lower and
  // silently biased every strike low against its target.
  const pointHeight = getVitalPointBodyPosition(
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
