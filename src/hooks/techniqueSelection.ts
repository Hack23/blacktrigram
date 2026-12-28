import type { PhysicalAttributes, TechniqueKey, TechniqueValidation, TrigramStance } from "../types";
import type { PlayerState } from "../systems/player";
import type { Technique } from "../types/technique";
import { getTechniquesForStanceAndArchetype } from "../data/techniques";
import { getTechniqueMechanics } from "../systems/trigram/techniques/TechniqueMechanics";
import { getTechniqueReach, type TechniqueReachOptions } from "../systems/combat/TechniqueReach";

export const TECHNIQUE_KEYS = ["Q", "E", "R", "T", "Y", "F", "G", "Z", "X", "C"] as const;

export interface RangeOptions {
  readonly distance: number;
  readonly defenderArchetype: TechniqueReachOptions["defenderArchetype"];
  readonly grappling?: boolean;
  readonly physicalAttributes?: PhysicalAttributes;
  readonly defenderPhysicalAttributes?: PhysicalAttributes;
}
export interface SelectableTechnique extends Technique {
  readonly reach: number;
  readonly inRange: boolean;
  readonly mechanics: ReturnType<typeof getTechniqueMechanics>;
}
export interface TechniqueValidationContext extends RangeOptions {
  readonly cooldown?: number;
}

/** Pure, testable range/validation rules with stable authored hotkey slots. */
export function createSelectableTechniques(
  stance: TrigramStance,
  archetype: PlayerState["archetype"],
  range: RangeOptions,
  boundKeys: readonly string[] = TECHNIQUE_KEYS,
): readonly SelectableTechnique[] {
  return getTechniquesForStanceAndArchetype(stance, archetype).map((technique, slot) => {
    const reach = getTechniqueReach(technique, {
      ...range, stance, archetype,
    }, range.physicalAttributes, range.defenderPhysicalAttributes);
    return {
      ...technique,
      reach: reach.reach,
      inRange: reach.canReach,
      mechanics: getTechniqueMechanics(technique.id),
      keyboardShortcut: (boundKeys[slot] ?? technique.keyboardShortcut).toUpperCase() as TechniqueKey,
    };
  });
}

export function validateTechniqueRules(
  technique: SelectableTechnique,
  player: PlayerState,
  context: TechniqueValidationContext,
): TechniqueValidation {
  if (player.stamina < technique.staminaCost) {
    return { canExecute: false, reason: "Insufficient stamina", insufficientStamina: true };
  }
  if (player.ki < technique.kiCost) {
    return { canExecute: false, reason: "Insufficient Ki", insufficientKi: true };
  }
  if ((context.cooldown ?? 0) > 0) {
    return { canExecute: false, reason: "Technique on cooldown", onCooldown: true };
  }
  return { canExecute: true };
}
