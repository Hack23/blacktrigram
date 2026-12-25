import { AnimationType } from "../systems/animation";
import { physicalReachCalculator } from "../systems/physics/PhysicalReachCalculator";
import { KoreanTechniquesSystem } from "../systems/trigram/KoreanTechniques";
import type { KoreanTechnique } from "../systems/vitalpoint/types";
import type { Technique, TrigramStance } from "../types";
import { ATTACK_ANIMATION_TO_MOVEMENT_TYPE, getAnimationTypeForTechnique } from "./techniqueMappings";

/** Convert UI/archetype techniques to the same combat format used by stance techniques. */
export function convertTechniqueToKorean(
  technique: Technique,
  stance: TrigramStance,
): KoreanTechnique {
  const koreanMatch = KoreanTechniquesSystem.getTechniqueById(technique.id);
  const explicitAnimationType = (technique as Technique & { readonly animationType?: AnimationType }).animationType;
  const mappedAnimationType = explicitAnimationType ?? koreanMatch?.animationType ??
    getAnimationTypeForTechnique(technique.id) ??
    (technique.animation?.type ? ATTACK_ANIMATION_TO_MOVEMENT_TYPE[technique.animation.type] : undefined);
  const techniqueType = mappedAnimationType
    ? physicalReachCalculator.getTechniqueTypeFromAnimation(mappedAnimationType)
    : "punch";
  const isLegTechnique = techniqueType === "kick" || techniqueType === "knee";
  const extras = technique as Technique & {
    readonly reachConfig?: KoreanTechnique["reachConfig"];
    readonly stance?: TrigramStance;
  };
  const rawDamage = technique.damage as number | { min: number; max: number };
  const damage = typeof rawDamage === "number" ? rawDamage : (rawDamage.min + rawDamage.max) / 2;

  return {
    id: technique.id,
    name: {
      korean: technique.name.korean,
      english: technique.name.english,
      romanized: technique.name.romanized ?? "",
    },
    koreanName: technique.name.korean,
    englishName: technique.name.english,
    romanized: technique.name.romanized ?? "",
    description: technique.description,
    stance: koreanMatch?.stance ?? extras.stance ?? technique.requiredStance ?? stance,
    type: koreanMatch?.type ?? "attack",
    damageType: technique.damageType,
    damage,
    kiCost: technique.kiCost,
    staminaCost: technique.staminaCost,
    accuracy: koreanMatch?.accuracy ?? 0.85,
    reachConfig: koreanMatch?.reachConfig ??
      (extras.reachConfig && typeof extras.reachConfig.baseExtension === "number" && extras.reachConfig.techniqueType
        ? extras.reachConfig
        : { bodyPart: isLegTechnique ? "leg" : "arm", techniqueType, baseExtension: 0.9 }),
    executionTime: technique.animationDuration ?? koreanMatch?.executionTime ?? 400,
    recoveryTime: technique.cooldown !== undefined
      ? Math.max(0, technique.cooldown - (technique.animationDuration ?? koreanMatch?.executionTime ?? 400))
      : 300,
    critChance: technique.criticalChance ?? 0.1,
    critMultiplier: 1.5,
    // Vital targeting: explicit UI targets win; else inherit the matched
    // Korean technique's declared targets so archetype techniques that map
    // onto Korean ones strike the same points.
    targetVitalPointIds:
      technique.targetVitalPointIds ?? koreanMatch?.targetVitalPointIds ?? [],
    ...(mappedAnimationType ? { animationType: mappedAnimationType } : {}),
  };
}
