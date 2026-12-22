/**
 * Korean Technique ID → AnimationType Lookup
 *
 * Static, side-effect-free mapping from all 66 Korean martial arts technique
 * IDs to their dedicated AnimationType (and canonical clip key).
 * Used by registries and techniqueMappings without importing technique data.
 *
 * @module systems/animation/catalogs/KoreanTechniqueAnimationMap
 * @korean 한국무술기술애니메이션맵
 */

export const KOREAN_TECHNIQUE_ANIMATION_MAP: Readonly<
  Record<string, string>
> = {
  "geon_heaven_strike": "heaven_strike",
  "geon_heavenly_fist": "geon_heavenly_fist",
  "geon_frontal_kick": "geon_frontal_kick",
  "geon_roundhouse_kick": "geon_roundhouse",
  "geon_axe_kick": "axe_kick",
  "geon_palm_strike": "geon_palm_strike",
  "geon_elbow_smash": "crushing_elbow",
  "tae_flowing_strikes": "flowing_cross",
  "tae_wrist_lock": "tae_wrist_lock",
  "tae_small_circle": "small_circle_lock",
  "tae_finger_lock": "finger_lock",
  "tae_elbow_lock": "elbow_lock",
  "tae_shoulder_lock": "shoulder_manipulation",
  "tae_arm_bar": "arm_bar",
  "li_flame_spear": "spear_hand_strike",
  "li_temple_strike": "temple_elbow",
  "li_nerve_strike": "nerve_strike",
  "li_sidekick": "side_kick",
  "li_pressure_point": "pressure_point_strike",
  "li_solar_plexus_strike": "solar_plexus_strike",
  "jin_lightning_flash": "lightning_strike",
  "jin_jumping_front_kick": "jin_jumping_front_kick",
  "jin_tornado_kick": "tornado_kick",
  "jin_flying_sidekick": "jin_flying_sidekick",
  "jin_back_kick": "back_kick",
  "jin_knee_strike": "knee_strike",
  "son_whirlwind_barrage": "rapid_barrage",
  "son_sweeping_low_kick": "son_sweeping_low_kick",
  "son_rapid_footwork": "son_rapid_footwork",
  "son_rhythmic_strikes": "son_rhythmic_strikes",
  "son_flowing_push": "son_flowing_push",
  "son_spinning_elbow": "elbow_strike",
  "gam_water_counter": "water_counter",
  "gam_redirect_throw": "gam_redirect_throw",
  "gam_hip_throw": "gam_hip_throw",
  "gam_flowing_block": "block",
  "gam_circular_parry": "gam_circular_parry",
  "gam_wrist_twist_counter": "gam_wrist_twist_counter",
  "gan_rock_defense": "gan_rock_defense_block",
  "gan_immovable_stance": "gan_immovable_stance",
  "gan_iron_block": "iron_block",
  "gan_counter_strike": "gan_counter_strike",
  "gan_reversal_technique": "gan_reversal_technique",
  "gan_mountain_stance_lock": "gan_mountain_stance_lock",
  "gon_earth_embrace": "gon_earth_embrace",
  "gon_leg_sweep": "gon_leg_sweep",
  "gon_ankle_pick": "grapple",
  "gon_ssireum_throw": "throw",
  "gon_ground_pound": "slam",
  "gon_body_lock_takedown": "grapple",
  "gon_sacrifice_throw": "gon_sacrifice_throw",
  "darkops_silent_carotid": "grapple",
  "darkops_nerve_paralysis": "jab",
  "darkops_liver_disruption": "hook",
  "darkops_kidney_strike": "hook",
  "darkops_throat_strike": "jab",
  "darkops_solar_plexus_paralyze": "jab",
  "darkops_brachial_plexus_strike": "jab",
  "darkops_femoral_nerve_strike": "low_kick",
  "darkops_rear_choke": "grapple",
  "darkops_spinal_strike": "cross",
  "darkops_jaw_dislocation": "grapple",
  "darkops_temple_strike": "hook",
  "darkops_achilles_sever": "low_kick",
  "darkops_ear_strike": "palm_strike",
  "darkops_eye_gouge": "jab",
};

/** Ordered list of all 66 Korean technique IDs. */
export const KOREAN_TECHNIQUE_IDS: readonly string[] = Object.keys(
  KOREAN_TECHNIQUE_ANIMATION_MAP,
);
