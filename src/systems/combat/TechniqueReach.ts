import { getArchetypePhysicalAttributes } from "../../data/archetypePhysicalAttributes";
import { physicalReachCalculator } from "../physics";
import type { PhysicalReachConfig, TechniqueType } from "../../types/physics";
import type { PhysicalAttributes, PlayerArchetype, TrigramStance } from "../../types";
import { AnimationType } from "../animation";
import { calculateBodyRadius } from "../../utils/skeletonScaling";
import type { KoreanTechnique } from "../vitalpoint/types";
import type { Technique } from "../../types/technique";
import { convertTechniqueToKorean } from "../../data/techniqueCombatAdapter";

export interface TechniqueReachOptions {
  readonly archetype: PlayerArchetype;
  readonly stance: TrigramStance;
  readonly distance: number;
  readonly defenderArchetype: PlayerArchetype;
}

export interface TechniqueReach {
  /** Limb reach from the fighter's centre at animation peak, in metres. */
  readonly limbReach: number;
  /** Maximum centre distance accepted by the shared landability rule. */
  readonly reach: number;
  readonly techniqueType: TechniqueType;
  readonly canReach: boolean;
}

/**
 * The single reach contract for AI, player selection and training feedback.
 * Aerial attacks include their authored forward travel; other attacks measure
 * from the centre. Hit resolution still resolves at animation peak, not input.
 */
export function getTechniqueReach(
  technique: Technique | KoreanTechnique,
  options: TechniqueReachOptions,
  physicalAttributes: PhysicalAttributes = getArchetypePhysicalAttributes(options.archetype),
  defenderAttributes: PhysicalAttributes = getArchetypePhysicalAttributes(options.defenderArchetype),
): TechniqueReach {
  const combat: KoreanTechnique = "koreanName" in technique
    ? technique
    : convertTechniqueToKorean(technique, options.stance);
  const authoredAnimation = combat.animationType;
  const animationType: AnimationType = authoredAnimation &&
    Object.values(AnimationType).includes(authoredAnimation as AnimationType)
    ? authoredAnimation as AnimationType
    : combat.reachConfig.bodyPart === "leg"
      ? AnimationType.ROUNDHOUSE_KICK
      : combat.reachConfig.techniqueType === "elbow"
        ? AnimationType.ELBOW_STRIKE
        : combat.reachConfig.techniqueType === "knee"
          ? AnimationType.KNEE_STRIKE
          : AnimationType.CROSS;
  const reachConfig: PhysicalReachConfig = combat.reachConfig;
  // The UI signature techniques do not carry a canonical animation id. Use the
  // authored reachConfig classification and the same physical model as CombatSystem.
  const limbReach = physicalReachCalculator.calculateMaxReach(
    physicalAttributes,
    animationType,
    options.stance,
    reachConfig,
    combat.id,
  );
  const aerial = combat.animationCategory === "jumping_kick" || combat.id === "jin_tornado_kick";
  const aerialTravel = aerial ? (combat.id === "jin_tornado_kick" ? 0.25 : 0.35) : 0;
  // CombatSystem measures centre-to-centre distance and subtracts the defender
  // body radius before comparing with limb reach. Include that radius once in
  // the centre-distance reach contract; do not double-subtract it in selection.
  const reach = limbReach + aerialTravel + calculateBodyRadius(defenderAttributes);
  const distance = options.distance;
  return {
    limbReach,
    reach,
    techniqueType: reachConfig.techniqueType,
    canReach: Number.isFinite(distance) && distance >= 0 && distance <= reach + 1e-9,
  };
}
