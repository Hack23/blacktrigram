/**
 * Limb Exposure System for Counter-Attack Detection
 *
 * **Korean**: 사지 노출 시스템 (Saji Nochul System)
 *
 * Analyzes technique animations to determine when limbs become exposed and vulnerable
 * during attack execution. This enables:
 * - Defensive counter-attacks (반격 - banggyeok)
 * - Breaking techniques (파쇄기 - paswaegi)
 * - Exploiting overextension (과다신장 약점 - gwada sinjang yakjeom)
 *
 * **Martial Arts Philosophy**:
 * - **허점공격** (Heojeom Gonggyeok) - Attacking openings/weaknesses
 * - **후수필승** (Husu Pilseung) - Victory through counter-attack timing
 * - **이순응변** (Isun Eungbyeon) - Adapt and exploit opponent's mistakes
 *
 * @module systems/combat/LimbExposureSystem
 * @korean 사지노출시스템
 */

import type { KoreanTechnique } from "../vitalpoint/types";
import { KoreanTechniquesSystem } from "../trigram/KoreanTechniques";
import { DamageType } from "../../types/common";
import type {
  CounterOpportunity,
  ExposedLimbType,
  PhysicalReachConfig,
} from "../../types/physics";

/**
 * Calculate counter-attack opportunities from a technique's reach configuration.
 *
 * **Korean**: 반격 기회 계산
 *
 * Analyzes the technique's execution timeline and limb exposure to identify
 * windows where the opponent is vulnerable to counter-attacks.
 *
 * @param technique - The technique being executed
 * @param currentTime - Current time in technique execution (ms)
 * @returns Counter opportunity if one exists, undefined otherwise
 *
 * @korean 반격기회계산
 */
export function calculateCounterOpportunity(
  technique: KoreanTechnique,
  currentTime: number
): CounterOpportunity | undefined {
  const { reachConfig, executionTime } = technique;

  // No exposure window defined, no counter opportunity
  if (!reachConfig.exposureWindow) {
    return undefined;
  }

  const exposure = reachConfig.exposureWindow;

  // Calculate absolute timing of exposure window
  const windowStart = executionTime * exposure.startTime;
  const windowEnd = windowStart + exposure.duration;

  // Check if current time is within the exposure window
  if (currentTime < windowStart || currentTime > windowEnd) {
    return undefined;
  }

  // Determine recommended counter techniques based on exposed limb
  const recommendedCounters = getRecommendedCounters(
    exposure.exposedLimb,
    reachConfig,
    exposure.allowsBreaking
  );

  return {
    exposedLimb: exposure.exposedLimb,
    windowStart,
    windowDuration: exposure.duration,
    vulnerabilityMultiplier: exposure.vulnerabilityMultiplier,
    allowsBreaking: exposure.allowsBreaking,
    recommendedCounters,
  };
}

/**
 * Get recommended counter-technique IDs for an exposed limb.
 *
 * **Korean**: 추천 반격 기술 조회
 *
 * Resolves against the live technique library
 * (`KoreanTechniquesSystem.getAllTechniques()`), so every returned ID is a
 * real technique. Matching is anatomical: a technique qualifies when one of
 * its `targetVitalPointIds` lies on the exposed limb's region. When breaking
 * is allowed, joint-damage techniques targeting the exposed region rank
 * first, followed by any other technique targeting that region and finally
 * techniques delivered with the same body part as the attack being countered.
 *
 * @param exposedLimb - The limb that is exposed
 * @param reachConfig - Reach configuration of the attacking technique
 * @param allowsBreaking - Whether breaking techniques are viable
 * @returns Ordered array of real technique IDs that counter the exposed limb
 *
 * @internal
 * @korean 추천반격기술조회
 */
function getRecommendedCounters(
  exposedLimb: ExposedLimbType,
  reachConfig: PhysicalReachConfig,
  allowsBreaking: boolean
): readonly string[] {
  // Limb segment → vital-point ID prefixes on that segment.
  // Side-specific limbs match both sides of the segment.
  const segmentPrefixes: readonly string[] = exposedLimb.includes("ankle")
    ? ["_ankle", "_achilles"]
    : exposedLimb.includes("knee")
      ? ["_knee"]
      : exposedLimb.includes("wrist")
        ? ["_wrist"]
        : exposedLimb.includes("elbow")
          ? ["_elbow", "_forearm"]
          : exposedLimb.includes("leg")
            ? ["leg_left_", "leg_right_"]
            : ["arm_left_", "arm_right_"];

  const targetsSegment = (technique: KoreanTechnique): boolean =>
    (technique.targetVitalPointIds ?? []).some((vp) =>
      segmentPrefixes.some((prefix) => vp.includes(prefix))
    );

  const jointCounters: string[] = [];
  const regionCounters: string[] = [];
  const sameBodyPartCounters: string[] = [];

  for (const technique of KoreanTechniquesSystem.getAllTechniques()) {
    if (!targetsSegment(technique)) continue;
    if (allowsBreaking && technique.damageType === DamageType.JOINT) {
      jointCounters.push(technique.id);
    } else {
      regionCounters.push(technique.id);
    }
  }

  // Counter-strikes delivered with the same body part as the exposed attack
  if (reachConfig.bodyPart === "leg" || reachConfig.bodyPart === "arm") {
    for (const technique of KoreanTechniquesSystem.getAllTechniques()) {
      if (
        technique.reachConfig?.bodyPart === reachConfig.bodyPart &&
        !jointCounters.includes(technique.id) &&
        !regionCounters.includes(technique.id)
      ) {
        sameBodyPartCounters.push(technique.id);
      }
    }
  }

  return [...jointCounters, ...regionCounters, ...sameBodyPartCounters];
}
