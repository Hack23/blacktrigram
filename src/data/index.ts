/**
 * Game data and configuration for Black Trigram (흑괘)
 *
 * Contains archetype definitions, technique mappings, physical attributes,
 * and Korean martial arts combat data.
 *
 * @module data
 * @category Data
 */

export { getArchetypeClothing, ARCHETYPE_CLOTHING } from "./archetypeClothing";
export {
  getArchetypePhysicalAttributes,
  MUSA_PHYSICAL,
  FIGHTER_COSTUME_BUILD,
  getFighterCostumeBuild,
} from "./archetypePhysicalAttributes";
export {
  ATTACK_ANIMATION_TO_MOVEMENT_TYPE,
  TECHNIQUE_TO_ANIMATION_TYPE,
  resolveTechniqueCombatAnimationType,
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  getAnimationTypeForTechnique,
} from "./techniqueMappings";
export { getTechniquesForArchetype, getTechniquesForStanceAndArchetype, getTechniqueById } from "./techniques";
