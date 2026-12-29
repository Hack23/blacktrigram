/**
 * Technique to Animation Type mappings
 *
 * **Korean**: 기술-애니메이션 매핑
 *
 * Maps each technique to its corresponding AnimationType for attack movement physics.
 * This provides a type-safe, comprehensive mapping that replaces string-based
 * substring matching.
 *
 * @module data/techniqueMappings
 * @category Combat System
 * @korean 기술매핑
 */

import { TechniqueId } from "../types/techniqueId";
import { AnimationType } from "../systems/animation/builders/MartialArtsConstants";
import { AttackAnimationType } from "../types/skeletal";

/**
 * Maps AttackAnimationType (from technique definitions) to AnimationType (for movement physics)
 *
 * AttackAnimationType is the skeletal animation type (PUNCH_HIGH, KICK_FRONT, etc.)
 * AnimationType is the martial arts movement type for physics calculations
 *
 * @korean 공격애니메이션타입-애니메이션타입매핑
 */
export const ATTACK_ANIMATION_TO_MOVEMENT_TYPE: Record<
  AttackAnimationType,
  AnimationType
> = {
  // Punches → Punch types
  [AttackAnimationType.PUNCH_HIGH]: AnimationType.CROSS,
  [AttackAnimationType.PUNCH_MID]: AnimationType.JAB,
  [AttackAnimationType.PUNCH_LOW]: AnimationType.JAB,

  // Kicks → Kick types
  [AttackAnimationType.KICK_FRONT]: AnimationType.FRONT_KICK,
  [AttackAnimationType.KICK_SIDE]: AnimationType.SIDE_KICK,
  [AttackAnimationType.KICK_ROUNDHOUSE]: AnimationType.ROUNDHOUSE_KICK,

  // Elbows → Elbow types
  [AttackAnimationType.ELBOW_STRIKE]: AnimationType.ELBOW_STRIKE,
  [AttackAnimationType.ELBOW_UPPERCUT]: AnimationType.ELBOW_UPPERCUT,

  // Knees → Knee types
  [AttackAnimationType.KNEE_STRIKE]: AnimationType.KNEE_STRIKE,
  [AttackAnimationType.KNEE_CLINCH]: AnimationType.CLINCH_KNEE,

  // Pressure points → Specialized strikes
  [AttackAnimationType.PRESSURE_POINT]: AnimationType.PRESSURE_POINT_STRIKE,
  [AttackAnimationType.PRESSURE_POINT_RAPID]: AnimationType.RAPID_BARRAGE,
};

/**
 * Static, side-effect-free lookup from all 66 Korean martial arts technique IDs
 * to their combat AnimationType (folded from the technique table; equals
 * KoreanTechnique.animationType for every one of the 66 techniques).
 *
 * @korean 한국무술기술애니메이션맵
 */
export const KOREAN_TECHNIQUE_ANIMATION_MAP: Readonly<
  Record<string, AnimationType>
> = {
  "geon_heaven_strike": AnimationType.SHOCKING_HAMMER_FIST,
  "geon_heavenly_fist": AnimationType.GEON_HEAVENLY_FIST,
  "geon_frontal_kick": AnimationType.GEON_FRONTAL_KICK,
  "geon_roundhouse_kick": AnimationType.GEON_ROUNDHOUSE,
  "geon_axe_kick": AnimationType.AXE_KICK,
  "geon_palm_strike": AnimationType.GEON_PALM_STRIKE,
  "geon_elbow_smash": AnimationType.CRUSHING_ELBOW,
  "tae_flowing_strikes": AnimationType.FLOWING_CROSS,
  "tae_wrist_lock": AnimationType.TAE_WRIST_LOCK,
  "tae_small_circle": AnimationType.SMALL_CIRCLE_LOCK,
  "tae_finger_lock": AnimationType.FINGER_LOCK,
  "tae_elbow_lock": AnimationType.ELBOW_LOCK,
  "tae_shoulder_lock": AnimationType.SHOULDER_MANIPULATION,
  "tae_arm_bar": AnimationType.ARM_BAR,
  "li_flame_spear": AnimationType.SPEAR_HAND_STRIKE,
  "li_temple_strike": AnimationType.BACKFIST,
  "li_nerve_strike": AnimationType.NERVE_STRIKE,
  "li_sidekick": AnimationType.SIDE_KICK,
  "li_pressure_point": AnimationType.PRESSURE_POINT_STRIKE,
  "li_solar_plexus_strike": AnimationType.SOLAR_PLEXUS_STRIKE,
  "jin_lightning_flash": AnimationType.JAB,
  "jin_jumping_front_kick": AnimationType.JIN_JUMPING_FRONT_KICK,
  "jin_tornado_kick": AnimationType.TORNADO_KICK,
  "jin_flying_sidekick": AnimationType.JIN_FLYING_SIDEKICK,
  "jin_back_kick": AnimationType.BACK_KICK,
  "jin_knee_strike": AnimationType.KNEE_STRIKE,
  "son_whirlwind_barrage": AnimationType.RAPID_BARRAGE,
  "son_sweeping_low_kick": AnimationType.SON_SWEEPING_LOW_KICK,
  "son_rapid_footwork": AnimationType.SON_RAPID_FOOTWORK,
  "son_rhythmic_strikes": AnimationType.SON_RHYTHMIC_STRIKES,
  "son_flowing_push": AnimationType.SON_FLOWING_PUSH,
  "son_spinning_elbow": AnimationType.ELBOW_STRIKE,
  "gam_water_counter": AnimationType.WATER_COUNTER,
  "gam_redirect_throw": AnimationType.GAM_REDIRECT_THROW,
  "gam_hip_throw": AnimationType.GAM_HIP_THROW,
  "gam_flowing_block": AnimationType.BLOCK,
  "gam_circular_parry": AnimationType.GAM_CIRCULAR_PARRY,
  "gam_wrist_twist_counter": AnimationType.GAM_WRIST_TWIST_COUNTER,
  "gan_rock_defense": AnimationType.GAN_ROCK_DEFENSE_BLOCK,
  "gan_immovable_stance": AnimationType.GAN_IMMOVABLE_STANCE,
  "gan_iron_block": AnimationType.IRON_BLOCK,
  "gan_counter_strike": AnimationType.GAN_COUNTER_STRIKE,
  "gan_reversal_technique": AnimationType.GAN_REVERSAL_TECHNIQUE,
  "gan_mountain_stance_lock": AnimationType.GAN_MOUNTAIN_STANCE_LOCK,
  "gon_earth_embrace": AnimationType.GON_EARTH_EMBRACE,
  "gon_leg_sweep": AnimationType.GON_LEG_SWEEP,
  "gon_ankle_pick": AnimationType.GRAPPLE,
  "gon_ssireum_throw": AnimationType.THROW,
  "gon_ground_pound": AnimationType.SLAM,
  "gon_body_lock_takedown": AnimationType.GRAPPLE,
  "gon_sacrifice_throw": AnimationType.GON_SACRIFICE_THROW,
  "darkops_silent_carotid": AnimationType.GRAPPLE,
  "darkops_nerve_paralysis": AnimationType.NERVE_STRIKE,
  "darkops_liver_disruption": AnimationType.HOOK,
  "darkops_kidney_strike": AnimationType.HOOK,
  "darkops_throat_strike": AnimationType.THROAT_STRIKE,
  "darkops_solar_plexus_paralyze": AnimationType.SOLAR_PLEXUS_STRIKE,
  "darkops_brachial_plexus_strike": AnimationType.BRACHIAL_PLEXUS,
  "darkops_femoral_nerve_strike": AnimationType.LOW_KICK,
  "darkops_rear_choke": AnimationType.GRAPPLE,
  "darkops_spinal_strike": AnimationType.HAMMER_FIST,
  "darkops_jaw_dislocation": AnimationType.GRAPPLE,
  "darkops_temple_strike": AnimationType.HOOK,
  "darkops_achilles_sever": AnimationType.LOW_KICK,
  "darkops_ear_strike": AnimationType.PALM_STRIKE,
  "darkops_eye_gouge": AnimationType.EYE_GOUGE,
};

/** Ordered list of all 66 Korean technique IDs. */
export const KOREAN_TECHNIQUE_IDS: readonly string[] = Object.keys(
  KOREAN_TECHNIQUE_ANIMATION_MAP,
);

/**
 * Maps TechniqueId to AnimationType for movement physics
 *
 * This is the primary lookup table used by CombatScreen3D to determine
 * the correct movement animation for each technique.
 *
 * Derived from technique definitions but cached here for performance.
 *
 * @korean 기술ID-애니메이션타입매핑
 */
export const TECHNIQUE_TO_ANIMATION_TYPE: Record<TechniqueId, AnimationType> = {
  // 무사 (Musa) - Traditional Warrior
  [TechniqueId.MUSA_THUNDER_STRIKE]: AnimationType.HEAVEN_STRIKE, // PUNCH_HIGH → powerful descending
  [TechniqueId.MUSA_IRON_DEFENSE]: AnimationType.JAB, // PUNCH_MID → defensive
  [TechniqueId.MUSA_DRAGON_FIST]: AnimationType.JAB, // PUNCH_MID → piercing
  [TechniqueId.MUSA_MOUNTAIN_BREAKER]: AnimationType.HAMMER_FIST, // PUNCH_HIGH → crushing hammer

  // 암살자 (Amsalja) - Shadow Assassin
  [TechniqueId.AMSALJA_SHADOW_STRIKE]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT
  [TechniqueId.AMSALJA_NERVE_STRIKE]: AnimationType.NERVE_STRIKE, // PRESSURE_POINT → precise
  [TechniqueId.AMSALJA_DEADLY_PRECISION]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT
  [TechniqueId.AMSALJA_SILENT_DEATH]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT → lethal

  // 해커 (Hacker) - Cyber Warrior
  [TechniqueId.HACKER_ELECTRIC_SHOCK]: AnimationType.LIGHTNING_STRIKE, // PUNCH_MID → electric
  [TechniqueId.HACKER_DATA_STRIKE]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT
  [TechniqueId.HACKER_CYBER_OVERDRIVE]: AnimationType.RAPID_BARRAGE, // PRESSURE_POINT_RAPID
  [TechniqueId.HACKER_SYSTEM_CRASH]: AnimationType.NERVE_STRIKE, // PRESSURE_POINT → system

  // 정보요원 (Jeongbo) - Intelligence Operative
  [TechniqueId.JEONGBO_TACTICAL_STRIKE]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT
  [TechniqueId.JEONGBO_COUNTER_INTELLIGENCE]: AnimationType.JAB, // PUNCH_MID → counter
  [TechniqueId.JEONGBO_PSYCHOLOGICAL_WARFARE]: AnimationType.NERVE_STRIKE, // PRESSURE_POINT
  [TechniqueId.JEONGBO_PRECISION_TAKEDOWN]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT
  [TechniqueId.JEONGBO_INTELLIGENCE_STRIKE]: AnimationType.PRESSURE_POINT_STRIKE, // PRESSURE_POINT

  // 조직폭력배 (Jojik) - Organized Crime
  [TechniqueId.JOJIK_STREET_BRAWL]: AnimationType.HOOK, // PUNCH_MID → brawling
  [TechniqueId.JOJIK_IMPROVISED_WEAPON]: AnimationType.HAMMER_FIST, // ELBOW_STRIKE variant
  [TechniqueId.JOJIK_RUTHLESS_ASSAULT]: AnimationType.RAPID_BARRAGE, // PUNCH_HIGH → relentless flurry
  [TechniqueId.JOJIK_BRUTAL_TAKEDOWN]: AnimationType.ELBOW_STRIKE, // ELBOW_STRIKE → takedown
};

/**
 * Get AnimationType for a given technique ID
 *
 * Looks up archetype techniques (TechniqueId enum) first from
 * TECHNIQUE_TO_ANIMATION_TYPE, then Korean trigram/Dark Ops techniques from
 * KOREAN_TECHNIQUE_ANIMATION_MAP so every Korean technique resolves to its
 * dedicated canonical AnimationType.
 *
 * @param techniqueId - The technique ID
 * @returns The AnimationType for movement physics, or undefined if not found
 * @korean 기술ID로애니메이션타입가져오기
 */
export function getAnimationTypeForTechnique(
  techniqueId: string | undefined
): AnimationType | undefined {
  if (!techniqueId) {
    return undefined;
  }

  return (
    TECHNIQUE_TO_ANIMATION_TYPE[techniqueId as TechniqueId] ??
    (KOREAN_TECHNIQUE_ANIMATION_MAP[techniqueId] as AnimationType | undefined)
  );
}

/**
 * Get AnimationType from AttackAnimationType
 *
 * @param attackAnimationType - The attack animation type from technique definition
 * @returns The AnimationType for movement physics
 * @korean 공격애니메이션타입에서애니메이션타입가져오기
 */
export function getAnimationTypeFromAttackAnimation(
  attackAnimationType: AttackAnimationType
): AnimationType {
  return ATTACK_ANIMATION_TO_MOVEMENT_TYPE[attackAnimationType];
}


/**
 * Minimal technique shape accepted by {@link resolveTechniqueCombatAnimationType}.
 * Matches KoreanTechnique, archetype Technique, and partial test/double objects.
 */
export interface TechniqueCombatAnimationHint {
  readonly id?: string;
  readonly animationType?: AnimationType | string;
  readonly animation?: { readonly type?: AttackAnimationType } | null;
}

/**
 * Single shared resolver for the combat AnimationType of a technique.
 *
 * Combat hit windows (CombatSystem.resolveAttack), technique reach calculations,
 * canonical clip authoring, and CombatScreen3D visual playback all use this exact
 * function so the rendered strike peaks at the moment hits are resolved:
 *  1. The canonical technique ID's Korean or archetype combat mapping (87 IDs).
 *  2. An explicit `technique.animationType` for generic attacks without a known ID.
 *  3. `ATTACK_ANIMATION_TO_MOVEMENT_TYPE` derived from `technique.animation.type`.
 *
 * @param technique - Technique or technique-like object.
 * @returns Resolved AnimationType, or undefined when nothing matches.
 */
export function resolveTechniqueCombatAnimationType(
  technique: TechniqueCombatAnimationHint | null | undefined,
): AnimationType | undefined {
  if (!technique) return undefined;
  const id = technique.id;
  if (id) {
    // The ID mapping describes the canonical clip and therefore its hit window.
    // Legacy animationType metadata must not change timing for a named technique.
    const ktAt = KOREAN_TECHNIQUE_ANIMATION_MAP[id];
    if (ktAt) return ktAt;
    const archAt = TECHNIQUE_TO_ANIMATION_TYPE[id as TechniqueId];
    if (archAt) return archAt;
  }
  const explicit = technique.animationType;
  if (
    explicit &&
    (Object.values(AnimationType) as readonly string[]).includes(explicit)
  ) {
    return explicit as AnimationType;
  }
  const animType = technique.animation?.type;
  if (animType && ATTACK_ANIMATION_TO_MOVEMENT_TYPE[animType]) {
    return ATTACK_ANIMATION_TO_MOVEMENT_TYPE[animType];
  }
  return undefined;
}

export default {
  TECHNIQUE_TO_ANIMATION_TYPE,
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  resolveTechniqueCombatAnimationType,
  ATTACK_ANIMATION_TO_MOVEMENT_TYPE,
  getAnimationTypeForTechnique,
  getAnimationTypeFromAttackAnimation,
};
