/**
 * Additional Combat Hit Timings (Completeness Expansion)
 *
 * Completes `ANIMATION_HIT_TIMING` for the remaining combat `AnimationType`
 * enum values (keeping the 14 non-combat locomotion/stance values untimed).
 * Peaks align with the canonical IK strike keyframes in CanonicalCombatClips.
 *
 * @module systems/animation/core/AdditionalHitTimings
 * @korean 추가타격타이밍
 */

import { AnimationType } from "../builders/MartialArtsConstants";
import type { TechniqueHitTiming } from "./AnimationHitTiming";

export const ADDITIONAL_HIT_TIMING: Partial<
  Record<AnimationType, TechniqueHitTiming>
> = {
  [AnimationType.SPINNING_HOOK]: {
    animationType: AnimationType.SPINNING_HOOK,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.KNEE_KICK]: {
    animationType: AnimationType.KNEE_KICK,
    hitWindow: { startTime: 0.145, peakTime: 0.29, endTime: 0.41, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLYING_KICK]: {
    animationType: AnimationType.FLYING_KICK,
    hitWindow: { startTime: 0.145, peakTime: 0.29, endTime: 0.41, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CLINCH_KNEE]: {
    animationType: AnimationType.CLINCH_KNEE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 0.45 },
    requiresPreciseTiming: false,
  },

  [AnimationType.JOINT_LOCK]: {
    animationType: AnimationType.JOINT_LOCK,
    hitWindow: { startTime: 0.19, peakTime: 0.36, endTime: 0.5, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CLINCH]: {
    animationType: AnimationType.CLINCH,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CAROTID_CHOKE]: {
    animationType: AnimationType.CAROTID_CHOKE,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.REAR_NAKED_CHOKE]: {
    animationType: AnimationType.REAR_NAKED_CHOKE,
    hitWindow: { startTime: 0.18, peakTime: 0.34, endTime: 0.48, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.REDIRECT_THROW]: {
    animationType: AnimationType.REDIRECT_THROW,
    hitWindow: { startTime: 0.19, peakTime: 0.36, endTime: 0.5, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.HIP_WHEEL_THROW]: {
    animationType: AnimationType.HIP_WHEEL_THROW,
    hitWindow: { startTime: 0.21, peakTime: 0.4, endTime: 0.54, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SSIREUM_THROW]: {
    animationType: AnimationType.SSIREUM_THROW,
    hitWindow: { startTime: 0.195, peakTime: 0.37, endTime: 0.51, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SACRIFICE_THROW]: {
    animationType: AnimationType.SACRIFICE_THROW,
    hitWindow: { startTime: 0.21, peakTime: 0.4, endTime: 0.54, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ANKLE_PICK]: {
    animationType: AnimationType.ANKLE_PICK,
    hitWindow: { startTime: 0.18, peakTime: 0.34, endTime: 0.48, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ACHILLES_ATTACK]: {
    animationType: AnimationType.ACHILLES_ATTACK,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.BODY_LOCK_SLAM]: {
    animationType: AnimationType.BODY_LOCK_SLAM,
    hitWindow: { startTime: 0.195, peakTime: 0.37, endTime: 0.51, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.WRIST_TWIST_COUNTER]: {
    animationType: AnimationType.WRIST_TWIST_COUNTER,
    hitWindow: { startTime: 0.175, peakTime: 0.33, endTime: 0.47, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.PARRY_COUNTER]: {
    animationType: AnimationType.PARRY_COUNTER,
    hitWindow: { startTime: 0.06, peakTime: 0.14, endTime: 0.26, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: true,
  },

  [AnimationType.COUNTER_ATTACK]: {
    animationType: AnimationType.COUNTER_ATTACK,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.WATER_COUNTER]: {
    animationType: AnimationType.WATER_COUNTER,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ROCK_COUNTER]: {
    animationType: AnimationType.ROCK_COUNTER,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.BLOCK_HIGH]: {
    animationType: AnimationType.BLOCK_HIGH,
    hitWindow: { startTime: 0.04, peakTime: 0.12, endTime: 0.26, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.BLOCK_LOW]: {
    animationType: AnimationType.BLOCK_LOW,
    hitWindow: { startTime: 0.03, peakTime: 0.1, endTime: 0.24, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLOWING_BLOCK]: {
    animationType: AnimationType.FLOWING_BLOCK,
    hitWindow: { startTime: 0.05, peakTime: 0.14, endTime: 0.28, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CIRCULAR_PARRY]: {
    animationType: AnimationType.CIRCULAR_PARRY,
    hitWindow: { startTime: 0.065, peakTime: 0.15, endTime: 0.27, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: true,
  },

  [AnimationType.ROCK_DEFENSE]: {
    animationType: AnimationType.ROCK_DEFENSE,
    hitWindow: { startTime: 0.05, peakTime: 0.14, endTime: 0.28, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.IRON_BLOCK]: {
    animationType: AnimationType.IRON_BLOCK,
    hitWindow: { startTime: 0.035, peakTime: 0.11, endTime: 0.25, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLOW_DEFENSE]: {
    animationType: AnimationType.FLOW_DEFENSE,
    hitWindow: { startTime: 0.04, peakTime: 0.12, endTime: 0.26, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.IMMOVABLE_BLOCK]: {
    animationType: AnimationType.IMMOVABLE_BLOCK,
    hitWindow: { startTime: 0.05, peakTime: 0.14, endTime: 0.28, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.EXPLOSIVE_BLOCK]: {
    animationType: AnimationType.EXPLOSIVE_BLOCK,
    hitWindow: { startTime: 0.04, peakTime: 0.12, endTime: 0.26, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CONTINUOUS_DEFLECTION]: {
    animationType: AnimationType.CONTINUOUS_DEFLECTION,
    hitWindow: { startTime: 0.07, peakTime: 0.16, endTime: 0.28, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: true,
  },

  [AnimationType.PRECISION_PARRY]: {
    animationType: AnimationType.PRECISION_PARRY,
    hitWindow: { startTime: 0.065, peakTime: 0.15, endTime: 0.27, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: true,
  },

  [AnimationType.JOINT_LOCK_DEFENSE]: {
    animationType: AnimationType.JOINT_LOCK_DEFENSE,
    hitWindow: { startTime: 0.045, peakTime: 0.13, endTime: 0.27, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SWEEP_DEFENSE]: {
    animationType: AnimationType.SWEEP_DEFENSE,
    hitWindow: { startTime: 0.03, peakTime: 0.1, endTime: 0.24, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GROUNDING_DEFENSE]: {
    animationType: AnimationType.GROUNDING_DEFENSE,
    hitWindow: { startTime: 0.035, peakTime: 0.11, endTime: 0.25, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.JAW_DISLOCATION]: {
    animationType: AnimationType.JAW_DISLOCATION,
    hitWindow: { startTime: 0.185, peakTime: 0.35, endTime: 0.49, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.TEMPLE_STRIKE]: {
    animationType: AnimationType.TEMPLE_STRIKE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CERVICAL_TWIST]: {
    animationType: AnimationType.CERVICAL_TWIST,
    hitWindow: { startTime: 0.185, peakTime: 0.35, endTime: 0.49, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ELBOW_HYPEREXTEND]: {
    animationType: AnimationType.ELBOW_HYPEREXTEND,
    hitWindow: { startTime: 0.175, peakTime: 0.33, endTime: 0.47, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FINGER_BREAK]: {
    animationType: AnimationType.FINGER_BREAK,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GUILLOTINE_CHOKE]: {
    animationType: AnimationType.GUILLOTINE_CHOKE,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.JUGULAR_STRIKE]: {
    animationType: AnimationType.JUGULAR_STRIKE,
    hitWindow: { startTime: 0.105, peakTime: 0.21, endTime: 0.32, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.KNEECAP_STRIKE]: {
    animationType: AnimationType.KNEECAP_STRIKE,
    hitWindow: { startTime: 0.135, peakTime: 0.27, endTime: 0.39, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.LARYNX_CRUSH]: {
    animationType: AnimationType.LARYNX_CRUSH,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.33, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.OCCIPITAL_STRIKE]: {
    animationType: AnimationType.OCCIPITAL_STRIKE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.33, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.SCIATIC_NERVE_STRIKE]: {
    animationType: AnimationType.SCIATIC_NERVE_STRIKE,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SILENT_TAKEDOWN]: {
    animationType: AnimationType.SILENT_TAKEDOWN,
    hitWindow: { startTime: 0.205, peakTime: 0.39, endTime: 0.53, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SLEEPER_HOLD]: {
    animationType: AnimationType.SLEEPER_HOLD,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SPLEEN_RUPTURE]: {
    animationType: AnimationType.SPLEEN_RUPTURE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.33, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.TRIANGLE_CHOKE]: {
    animationType: AnimationType.TRIANGLE_CHOKE,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.BRACHIAL_PLEXUS]: {
    animationType: AnimationType.BRACHIAL_PLEXUS,
    hitWindow: { startTime: 0.105, peakTime: 0.21, endTime: 0.32, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.FEMORAL_NERVE]: {
    animationType: AnimationType.FEMORAL_NERVE,
    hitWindow: { startTime: 0.09, peakTime: 0.18, endTime: 0.29, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.GEON_HEAVEN_STRIKE]: {
    animationType: AnimationType.GEON_HEAVEN_STRIKE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.HIGH_BLOCK]: {
    animationType: AnimationType.HIGH_BLOCK,
    hitWindow: { startTime: 0.045, peakTime: 0.13, endTime: 0.27, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CRUSHING_ELBOW]: {
    animationType: AnimationType.CRUSHING_ELBOW,
    hitWindow: { startTime: 0.1, peakTime: 0.2, endTime: 0.31, maxReachMultiplier: 0.55 },
    requiresPreciseTiming: false,
  },

  [AnimationType.THUNDEROUS_UPPERCUT]: {
    animationType: AnimationType.THUNDEROUS_UPPERCUT,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GEON_COUNTER]: {
    animationType: AnimationType.GEON_COUNTER,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GEON_ROUNDHOUSE]: {
    animationType: AnimationType.GEON_ROUNDHOUSE,
    hitWindow: { startTime: 0.135, peakTime: 0.27, endTime: 0.39, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLOWING_ARM_BAR]: {
    animationType: AnimationType.FLOWING_ARM_BAR,
    hitWindow: { startTime: 0.175, peakTime: 0.33, endTime: 0.47, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SPIRAL_SHOULDER_THROW]: {
    animationType: AnimationType.SPIRAL_SHOULDER_THROW,
    hitWindow: { startTime: 0.2, peakTime: 0.38, endTime: 0.52, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.WRIST_LOCK_STRIKE]: {
    animationType: AnimationType.WRIST_LOCK_STRIKE,
    hitWindow: { startTime: 0.185, peakTime: 0.35, endTime: 0.49, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.PHOENIX_EYE_STRIKE]: {
    animationType: AnimationType.PHOENIX_EYE_STRIKE,
    hitWindow: { startTime: 0.095, peakTime: 0.19, endTime: 0.3, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.NERVE_STRIKE_COUNTER]: {
    animationType: AnimationType.NERVE_STRIKE_COUNTER,
    hitWindow: { startTime: 0.105, peakTime: 0.21, endTime: 0.32, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.SOLAR_PLEXUS_SPEAR]: {
    animationType: AnimationType.SOLAR_PLEXUS_SPEAR,
    hitWindow: { startTime: 0.09, peakTime: 0.18, endTime: 0.29, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.LI_SOLAR_PLEXUS]: {
    animationType: AnimationType.LI_SOLAR_PLEXUS,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.33, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.EXPLOSIVE_KNEE]: {
    animationType: AnimationType.EXPLOSIVE_KNEE,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 0.45 },
    requiresPreciseTiming: false,
  },

  [AnimationType.LIGHTNING_STRAIGHT]: {
    animationType: AnimationType.LIGHTNING_STRAIGHT,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SHOCKING_COUNTER]: {
    animationType: AnimationType.SHOCKING_COUNTER,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SHOCKING_HAMMER_FIST]: {
    animationType: AnimationType.SHOCKING_HAMMER_FIST,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.PENETRATING_PALM_RUSH]: {
    animationType: AnimationType.PENETRATING_PALM_RUSH,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.PRESSURE_COUNTER]: {
    animationType: AnimationType.PRESSURE_COUNTER,
    hitWindow: { startTime: 0.095, peakTime: 0.19, endTime: 0.3, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.PRESSURE_POINT_CHAIN]: {
    animationType: AnimationType.PRESSURE_POINT_CHAIN,
    hitWindow: { startTime: 0.09, peakTime: 0.18, endTime: 0.29, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.FLOWING_RIVER_STRIKE]: {
    animationType: AnimationType.FLOWING_RIVER_STRIKE,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.REDIRECTION_COUNTER]: {
    animationType: AnimationType.REDIRECTION_COUNTER,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.TIDAL_WAVE_PALM]: {
    animationType: AnimationType.TIDAL_WAVE_PALM,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.WHIRLPOOL_COUNTER]: {
    animationType: AnimationType.WHIRLPOOL_COUNTER,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.AVALANCHE_HAMMER]: {
    animationType: AnimationType.AVALANCHE_HAMMER,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.COUNTER_FORTRESS]: {
    animationType: AnimationType.COUNTER_FORTRESS,
    hitWindow: { startTime: 0.03, peakTime: 0.1, endTime: 0.24, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.FORTRESS_COUNTER_STRIKE]: {
    animationType: AnimationType.FORTRESS_COUNTER_STRIKE,
    hitWindow: { startTime: 0.035, peakTime: 0.11, endTime: 0.25, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.STONE_WALL_THRUST]: {
    animationType: AnimationType.STONE_WALL_THRUST,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.EARTHQUAKE_STOMP]: {
    animationType: AnimationType.EARTHQUAKE_STOMP,
    hitWindow: { startTime: 0.135, peakTime: 0.27, endTime: 0.39, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GROUND_SWEEP_STRIKE]: {
    animationType: AnimationType.GROUND_SWEEP_STRIKE,
    hitWindow: { startTime: 0.15, peakTime: 0.28, endTime: 0.4, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ROOTING_TAKEDOWN]: {
    animationType: AnimationType.ROOTING_TAKEDOWN,
    hitWindow: { startTime: 0.19, peakTime: 0.36, endTime: 0.5, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.TAKEDOWN_COUNTER]: {
    animationType: AnimationType.TAKEDOWN_COUNTER,
    hitWindow: { startTime: 0.205, peakTime: 0.39, endTime: 0.53, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GEON_HEAVENLY_FIST]: {
    animationType: AnimationType.GEON_HEAVENLY_FIST,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GEON_FRONTAL_KICK]: {
    animationType: AnimationType.GEON_FRONTAL_KICK,
    hitWindow: { startTime: 0.14, peakTime: 0.28, endTime: 0.4, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GEON_PALM_STRIKE]: {
    animationType: AnimationType.GEON_PALM_STRIKE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAN_ROCK_DEFENSE_BLOCK]: {
    animationType: AnimationType.GAN_ROCK_DEFENSE_BLOCK,
    hitWindow: { startTime: 0.05, peakTime: 0.14, endTime: 0.28, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAN_IMMOVABLE_STANCE]: {
    animationType: AnimationType.GAN_IMMOVABLE_STANCE,
    hitWindow: { startTime: 0.03, peakTime: 0.1, endTime: 0.24, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAN_COUNTER_STRIKE]: {
    animationType: AnimationType.GAN_COUNTER_STRIKE,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAN_REVERSAL_TECHNIQUE]: {
    animationType: AnimationType.GAN_REVERSAL_TECHNIQUE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAN_MOUNTAIN_STANCE_LOCK]: {
    animationType: AnimationType.GAN_MOUNTAIN_STANCE_LOCK,
    hitWindow: { startTime: 0.18, peakTime: 0.34, endTime: 0.48, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAM_CIRCULAR_PARRY]: {
    animationType: AnimationType.GAM_CIRCULAR_PARRY,
    hitWindow: { startTime: 0.065, peakTime: 0.15, endTime: 0.27, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: true,
  },

  [AnimationType.GAM_REDIRECT_THROW]: {
    animationType: AnimationType.GAM_REDIRECT_THROW,
    hitWindow: { startTime: 0.19, peakTime: 0.36, endTime: 0.5, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAM_HIP_THROW]: {
    animationType: AnimationType.GAM_HIP_THROW,
    hitWindow: { startTime: 0.2, peakTime: 0.38, endTime: 0.52, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_EARTH_EMBRACE]: {
    animationType: AnimationType.GON_EARTH_EMBRACE,
    hitWindow: { startTime: 0.17, peakTime: 0.32, endTime: 0.46, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_ANKLE_PICK]: {
    animationType: AnimationType.GON_ANKLE_PICK,
    hitWindow: { startTime: 0.175, peakTime: 0.33, endTime: 0.47, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_BODY_LOCK_TAKEDOWN]: {
    animationType: AnimationType.GON_BODY_LOCK_TAKEDOWN,
    hitWindow: { startTime: 0.21, peakTime: 0.4, endTime: 0.54, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_SSIREUM_THROW]: {
    animationType: AnimationType.GON_SSIREUM_THROW,
    hitWindow: { startTime: 0.205, peakTime: 0.39, endTime: 0.53, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_SACRIFICE_THROW]: {
    animationType: AnimationType.GON_SACRIFICE_THROW,
    hitWindow: { startTime: 0.195, peakTime: 0.37, endTime: 0.51, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SON_RHYTHMIC_STRIKES]: {
    animationType: AnimationType.SON_RHYTHMIC_STRIKES,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SON_FLOWING_PUSH]: {
    animationType: AnimationType.SON_FLOWING_PUSH,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SON_RAPID_FOOTWORK]: {
    animationType: AnimationType.SON_RAPID_FOOTWORK,
    hitWindow: { startTime: 0.14, peakTime: 0.28, endTime: 0.4, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.JIN_JUMPING_FRONT_KICK]: {
    animationType: AnimationType.JIN_JUMPING_FRONT_KICK,
    hitWindow: { startTime: 0.145, peakTime: 0.29, endTime: 0.41, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.JIN_FLYING_SIDEKICK]: {
    animationType: AnimationType.JIN_FLYING_SIDEKICK,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.TAE_WRIST_LOCK]: {
    animationType: AnimationType.TAE_WRIST_LOCK,
    hitWindow: { startTime: 0.185, peakTime: 0.35, endTime: 0.49, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GAM_WRIST_TWIST_COUNTER]: {
    animationType: AnimationType.GAM_WRIST_TWIST_COUNTER,
    hitWindow: { startTime: 0.185, peakTime: 0.35, endTime: 0.49, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SON_SWEEPING_LOW_KICK]: {
    animationType: AnimationType.SON_SWEEPING_LOW_KICK,
    hitWindow: { startTime: 0.155, peakTime: 0.29, endTime: 0.41, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_LEG_SWEEP]: {
    animationType: AnimationType.GON_LEG_SWEEP,
    hitWindow: { startTime: 0.16, peakTime: 0.3, endTime: 0.42, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: false,
  },

  [AnimationType.DRAGON_FIST]: {
    animationType: AnimationType.DRAGON_FIST,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.IRON_DEFENSE]: {
    animationType: AnimationType.IRON_DEFENSE,
    hitWindow: { startTime: 0.035, peakTime: 0.11, endTime: 0.25, maxReachMultiplier: 0.9 },
    requiresPreciseTiming: false,
  },

  [AnimationType.MOUNTAIN_BREAKER]: {
    animationType: AnimationType.MOUNTAIN_BREAKER,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.THUNDER_STRIKE]: {
    animationType: AnimationType.THUNDER_STRIKE,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.DEADLY_PRECISION]: {
    animationType: AnimationType.DEADLY_PRECISION,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SHADOW_NERVE_STRIKE]: {
    animationType: AnimationType.SHADOW_NERVE_STRIKE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.33, maxReachMultiplier: 0.95 },
    requiresPreciseTiming: true,
  },

  [AnimationType.SHADOW_STRIKE]: {
    animationType: AnimationType.SHADOW_STRIKE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SILENT_DEATH]: {
    animationType: AnimationType.SILENT_DEATH,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.CYBER_OVERDRIVE]: {
    animationType: AnimationType.CYBER_OVERDRIVE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.DATA_STRIKE]: {
    animationType: AnimationType.DATA_STRIKE,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.ELECTRIC_SHOCK]: {
    animationType: AnimationType.ELECTRIC_SHOCK,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.SYSTEM_CRASH]: {
    animationType: AnimationType.SYSTEM_CRASH,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.COUNTER_INTELLIGENCE]: {
    animationType: AnimationType.COUNTER_INTELLIGENCE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.INTELLIGENCE_STRIKE]: {
    animationType: AnimationType.INTELLIGENCE_STRIKE,
    hitWindow: { startTime: 0.11, peakTime: 0.22, endTime: 0.34, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.PSYCHOLOGICAL_WARFARE]: {
    animationType: AnimationType.PSYCHOLOGICAL_WARFARE,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.TACTICAL_STRIKE]: {
    animationType: AnimationType.TACTICAL_STRIKE,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.BRUTAL_TAKEDOWN]: {
    animationType: AnimationType.BRUTAL_TAKEDOWN,
    hitWindow: { startTime: 0.195, peakTime: 0.37, endTime: 0.51, maxReachMultiplier: 0.85 },
    requiresPreciseTiming: false,
  },

  [AnimationType.IMPROVISED_WEAPON]: {
    animationType: AnimationType.IMPROVISED_WEAPON,
    hitWindow: { startTime: 0.115, peakTime: 0.23, endTime: 0.35, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.RUTHLESS_ASSAULT]: {
    animationType: AnimationType.RUTHLESS_ASSAULT,
    hitWindow: { startTime: 0.12, peakTime: 0.24, endTime: 0.36, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.STREET_BRAWL]: {
    animationType: AnimationType.STREET_BRAWL,
    hitWindow: { startTime: 0.125, peakTime: 0.25, endTime: 0.37, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },

  [AnimationType.RAPID_FOOTWORK]: {
    animationType: AnimationType.RAPID_FOOTWORK,
    hitWindow: { startTime: 0.13, peakTime: 0.26, endTime: 0.38, maxReachMultiplier: 1.0 },
    requiresPreciseTiming: false,
  },
};
