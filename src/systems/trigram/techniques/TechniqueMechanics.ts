
import type { KickStyle, KickFamily } from "../../../data/kickStyles";

export type StrikeDelivery = "standing" | "aerial" | "footwork";
export type StrikingLeg = "front" | "back";

export interface TechniqueMechanics {
  readonly family: KickFamily;
  readonly style: KickStyle;
  readonly leg: StrikingLeg;
  readonly delivery: StrikeDelivery;
}

/**
 * Authored mechanics, separate from the clip's reach. A jumping kick travels
 * towards its target; its limb-only reach must not be used to reject its approach.
 * A back kick starts with the back leg even though it may land on the lead side.
 * @korean 발차기실행방식
 */
export const TECHNIQUE_MECHANICS: Readonly<Record<string, TechniqueMechanics>> = {
  geon_frontal_kick: { family: "kick", style: "front", leg: "front", delivery: "standing" },
  geon_roundhouse_kick: { family: "kick", style: "roundhouse", leg: "back", delivery: "standing" },
  geon_axe_kick: { family: "kick", style: "axe", leg: "back", delivery: "standing" },
  li_sidekick: { family: "kick", style: "side", leg: "back", delivery: "standing" },
  jin_jumping_front_kick: { family: "kick", style: "jumping_front", leg: "front", delivery: "aerial" },
  jin_tornado_kick: { family: "kick", style: "tornado", leg: "back", delivery: "aerial" },
  jin_flying_sidekick: { family: "kick", style: "flying_side", leg: "back", delivery: "aerial" },
  jin_back_kick: { family: "kick", style: "back", leg: "back", delivery: "standing" },
  jin_knee_strike: { family: "knee", style: "knee", leg: "back", delivery: "standing" },
  son_sweeping_low_kick: { family: "low_kick", style: "low", leg: "back", delivery: "standing" },
  son_rapid_footwork: { family: "kick", style: "footwork", leg: "front", delivery: "footwork" },
  darkops_femoral_nerve_strike: { family: "low_kick", style: "low_femoral", leg: "back", delivery: "standing" },
  darkops_achilles_sever: { family: "low_kick", style: "low_achilles", leg: "back", delivery: "standing" },
  gon_leg_sweep: { family: "low_kick", style: "sweep", leg: "back", delivery: "standing" },
};

export function getTechniqueMechanics(techniqueId: string): TechniqueMechanics {
  return TECHNIQUE_MECHANICS[techniqueId] ?? {
    family: "kick", style: "front", leg: "back", delivery: "standing",
  };
}
