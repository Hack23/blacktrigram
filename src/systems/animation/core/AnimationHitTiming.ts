/**
 * Animation Hit Timing System
 *
 * **Korean**: 애니메이션 타격 타이밍
 *
 * Defines when visual contact occurs in animations for reality-based hit detection.
 * Hits should only register when the animation visually shows limb contact with target.
 *
 * ## Philosophy
 *
 * Black Trigram emphasizes visual authenticity in combat. Hit detection must align
 * with what the player sees on screen. This system defines the exact frames/timing
 * when each technique's strike phase visually connects.
 *
 * ## Phases
 *
 * Korean martial arts techniques have distinct phases:
 * - **준비 (Chamber)**: Wind-up, no contact possible
 * - **실행 (Extension)**: Strike extending, contact window opens
 * - **정점 (Peak)**: Maximum extension, highest contact probability
 * - **회수 (Retraction)**: Pulling back, contact window closes
 * - **복귀 (Recovery)**: Return to stance, no contact
 *
 * @module systems/animation/AnimationHitTiming
 * @category Animation System
 * @korean 애니메이션타격타이밍
 */

import { AnimationType } from "../builders/MartialArtsAnimationBuilder";
import type { AnimationKeyframe } from "@/types/skeletal";

/**
 * Hit window timing for a technique animation.
 *
 * **Korean**: 타격 창 타이밍
 *
 * Defines when during an animation the technique can actually make contact.
 * Based on visual reach during the extension phase.
 *
 * @example
 * ```typescript
 * const jabTiming: AnimationHitWindow = {
 *   startTime: 0.10,      // Hit window opens at 100ms (after chamber)
 *   peakTime: 0.15,       // Peak extension at 150ms
 *   endTime: 0.20,        // Hit window closes at 200ms (before retraction)
 *   maxReachMultiplier: 1.0, // 100% of limb length at peak
 * };
 * ```
 *
 * @korean 타격창타이밍
 */
export interface AnimationHitWindow {
  /**
   * Time when hit window opens (seconds).
   * Start of extension phase where limb begins moving toward target.
   * @korean 시작시간
   */
  readonly startTime: number;

  /**
   * Time of maximum extension (seconds).
   * Peak of strike where reach is maximum and damage is highest.
   * @korean 정점시간
   */
  readonly peakTime: number;

  /**
   * Time when hit window closes (seconds).
   * End of extension phase where limb begins retracting.
   * @korean 종료시간
   */
  readonly endTime: number;

  /**
   * Reach multiplier at peak extension (0.0 - 1.5).
   * - 1.0 = full limb extension (standard strikes)
   * - 0.7 = partial extension (close-range techniques)
   * - 1.2+ = overextended (special techniques, jumping kicks)
   * @korean 최대도달배수
   */
  readonly maxReachMultiplier: number;

  /**
   * Optional reach curve during hit window.
   * If not provided, assumes linear interpolation from 0 to maxReachMultiplier.
   * @korean 도달곡선
   */
  readonly reachCurve?: (normalizedTime: number) => number;
}

/**
 * Complete hit timing configuration for a technique.
 *
 * **Korean**: 기술 타격 타이밍 설정
 *
 * @korean 기술타격타이밍
 */
export interface TechniqueHitTiming {
  /**
   * Animation type this timing applies to.
   * @korean 애니메이션타입
   */
  readonly animationType: AnimationType;

  /**
   * Hit window configuration.
   * @korean 타격창
   */
  readonly hitWindow: AnimationHitWindow;

  /**
   * Whether this technique requires precise timing (true) or has a wider window (false).
   * Affects forgiveness in hit detection.
   * @korean 정밀타이밍필요
   */
  readonly requiresPreciseTiming: boolean;
}

/**
 * Hit timing database for animation types.
 *
 * **Korean**: 애니메이션 타격 타이밍 데이터베이스
 *
 * Based on TECHNIQUE_TIMING constants from MartialArtsAnimationBuilder.
 * Only includes timing for techniques with actual hit windows.
 * Movement and non-combat animations can query this and will get undefined.
 *
 * @korean 애니메이션타격타이밍데이터베이스
 */
export const ANIMATION_HIT_TIMING: Partial<
  Record<AnimationType, TechniqueHitTiming>
> = {
  // ═══════════════════════════════════════════════════════════════════════
  // PUNCH TECHNIQUES (주먹 기술)
  // ═══════════════════════════════════════════════════════════════════════

  [AnimationType.JAB]: {
    animationType: AnimationType.JAB,
    hitWindow: {
      startTime: 0.1, // Chamber: 100ms, Extension starts
      peakTime: 0.15, // Peak at 150ms (midpoint of 150ms extension)
      endTime: 0.25, // Retraction starts at 250ms
      maxReachMultiplier: 0.95, // Jabs don't fully extend (speed > reach)
    },
    requiresPreciseTiming: false, // Fast technique with forgiving window
  },

  [AnimationType.CROSS]: {
    animationType: AnimationType.CROSS,
    hitWindow: {
      startTime: 0.15, // Longer chamber for power
      peakTime: 0.25, // Peak at 250ms
      endTime: 0.35, // Window closes at 350ms
      maxReachMultiplier: 1.0, // Full extension for power
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.HOOK]: {
    animationType: AnimationType.HOOK,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.85, // Hooks are shorter range (arc motion)
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.UPPERCUT]: {
    animationType: AnimationType.UPPERCUT,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.7, // Close-range technique
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.OVERHAND]: {
    animationType: AnimationType.OVERHAND,
    hitWindow: {
      startTime: 0.2,
      peakTime: 0.3,
      endTime: 0.42,
      maxReachMultiplier: 1.1, // Longer reach from arc
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.BACKFIST]: {
    animationType: AnimationType.BACKFIST,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.18,
      endTime: 0.27,
      maxReachMultiplier: 0.9, // Snapping technique
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.HAMMER_FIST]: {
    animationType: AnimationType.HAMMER_FIST,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.85,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.PALM_STRIKE]: {
    animationType: AnimationType.PALM_STRIKE,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 1.0,
    },
    requiresPreciseTiming: false,
  },

  // ═══ Specialized Punch Variants ═══

  [AnimationType.SPEAR_HAND_STRIKE]: {
    animationType: AnimationType.SPEAR_HAND_STRIKE,
    hitWindow: {
      startTime: 0.08,
      peakTime: 0.13,
      endTime: 0.2,
      maxReachMultiplier: 1.05, // Extended fingers add reach
    },
    requiresPreciseTiming: true, // Precise targeting required
  },

  [AnimationType.NERVE_STRIKE]: {
    animationType: AnimationType.NERVE_STRIKE,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.15,
      endTime: 0.22,
      maxReachMultiplier: 0.9,
    },
    requiresPreciseTiming: true, // Must hit exact nerve point
  },

  [AnimationType.PRESSURE_POINT_STRIKE]: {
    animationType: AnimationType.PRESSURE_POINT_STRIKE,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.32,
      maxReachMultiplier: 0.85,
    },
    requiresPreciseTiming: true, // Precise pressure point targeting
  },

  [AnimationType.LIGHTNING_STRIKE]: {
    animationType: AnimationType.LIGHTNING_STRIKE,
    hitWindow: {
      startTime: 0.06,
      peakTime: 0.1,
      endTime: 0.15,
      maxReachMultiplier: 0.95,
    },
    requiresPreciseTiming: true, // Very fast, small window
  },

  [AnimationType.RAPID_BARRAGE]: {
    animationType: AnimationType.RAPID_BARRAGE,
    hitWindow: {
      startTime: 0.05,
      peakTime: 0.12,
      endTime: 0.2,
      maxReachMultiplier: 0.85, // Multiple hits, shorter reach each
    },
    requiresPreciseTiming: false, // Volume of strikes compensates
  },

  [AnimationType.RHYTHMIC_STRIKES]: {
    animationType: AnimationType.RHYTHMIC_STRIKES,
    hitWindow: {
      startTime: 0.08,
      peakTime: 0.15,
      endTime: 0.25,
      maxReachMultiplier: 0.9,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.NERVE_PARALYSIS]: {
    animationType: AnimationType.NERVE_PARALYSIS,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.2,
      endTime: 0.28,
      maxReachMultiplier: 0.85,
    },
    requiresPreciseTiming: true,
  },

  [AnimationType.THROAT_STRIKE]: {
    animationType: AnimationType.THROAT_STRIKE,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.15,
      endTime: 0.22,
      maxReachMultiplier: 0.95,
    },
    requiresPreciseTiming: true, // Must hit throat precisely
  },

  [AnimationType.EYE_GOUGE]: {
    animationType: AnimationType.EYE_GOUGE,
    hitWindow: {
      startTime: 0.08,
      peakTime: 0.12,
      endTime: 0.18,
      maxReachMultiplier: 0.8, // Very close range
    },
    requiresPreciseTiming: true, // Extremely precise target
  },

  [AnimationType.HEAVEN_STRIKE]: {
    animationType: AnimationType.HEAVEN_STRIKE,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 1.1, // Powerful extension
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLOWING_CROSS]: {
    animationType: AnimationType.FLOWING_CROSS,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.22,
      endTime: 0.32,
      maxReachMultiplier: 1.0,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SOLAR_PLEXUS_STRIKE]: {
    animationType: AnimationType.SOLAR_PLEXUS_STRIKE,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.2,
      endTime: 0.28,
      maxReachMultiplier: 0.95,
    },
    requiresPreciseTiming: true, // Must hit solar plexus
  },

  [AnimationType.FLOWING_PUSH]: {
    animationType: AnimationType.FLOWING_PUSH,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.2,
      endTime: 0.3,
      maxReachMultiplier: 1.0,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.LIVER_DISRUPTION]: {
    animationType: AnimationType.LIVER_DISRUPTION,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.33,
      maxReachMultiplier: 0.9,
    },
    requiresPreciseTiming: true, // Must hit liver
  },

  [AnimationType.EAR_STRIKE]: {
    animationType: AnimationType.EAR_STRIKE,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.16,
      endTime: 0.24,
      maxReachMultiplier: 0.85,
    },
    requiresPreciseTiming: true, // Must hit ear precisely
  },

  // ═══════════════════════════════════════════════════════════════════════
  // KICK TECHNIQUES (발차기 기술)
  // ═══════════════════════════════════════════════════════════════════════

  [AnimationType.FRONT_KICK]: {
    animationType: AnimationType.FRONT_KICK,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.27,
      endTime: 0.4,
      maxReachMultiplier: 1.0, // Full leg extension
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.ROUNDHOUSE_KICK]: {
    animationType: AnimationType.ROUNDHOUSE_KICK,
    hitWindow: {
      startTime: 0.2,
      peakTime: 0.32,
      endTime: 0.48,
      maxReachMultiplier: 1.05, // Slight overextension at peak
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SIDE_KICK]: {
    animationType: AnimationType.SIDE_KICK,
    hitWindow: {
      startTime: 0.2,
      peakTime: 0.35,
      endTime: 0.5,
      maxReachMultiplier: 1.1, // Maximum reach technique
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.BACK_KICK]: {
    animationType: AnimationType.BACK_KICK,
    hitWindow: {
      startTime: 0.25,
      peakTime: 0.4,
      endTime: 0.55,
      maxReachMultiplier: 1.15, // Powerful extension backward
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.AXE_KICK]: {
    animationType: AnimationType.AXE_KICK,
    hitWindow: {
      startTime: 0.25,
      peakTime: 0.45,
      endTime: 0.65,
      maxReachMultiplier: 1.2, // High vertical reach
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.CRESCENT_KICK]: {
    animationType: AnimationType.CRESCENT_KICK,
    hitWindow: {
      startTime: 0.18,
      peakTime: 0.32,
      endTime: 0.48,
      maxReachMultiplier: 1.0,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.LOW_KICK]: {
    animationType: AnimationType.LOW_KICK,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.22,
      endTime: 0.35,
      maxReachMultiplier: 0.95, // Lower target, less extension
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.PUSH_KICK]: {
    animationType: AnimationType.PUSH_KICK,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.22,
      endTime: 0.35,
      maxReachMultiplier: 1.0,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.JUMPING_KICK]: {
    animationType: AnimationType.JUMPING_KICK,
    hitWindow: {
      startTime: 0.3,
      peakTime: 0.45,
      endTime: 0.6,
      maxReachMultiplier: 1.3, // Airborne extension
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SPINNING_HEEL_KICK]: {
    animationType: AnimationType.SPINNING_HEEL_KICK,
    hitWindow: {
      startTime: 0.4,
      peakTime: 0.6,
      endTime: 0.8,
      maxReachMultiplier: 1.15, // Spinning adds reach
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.TORNADO_KICK]: {
    animationType: AnimationType.TORNADO_KICK,
    hitWindow: {
      startTime: 0.45,
      peakTime: 0.65,
      endTime: 0.85,
      maxReachMultiplier: 1.25, // Jumping + spinning
    },
    requiresPreciseTiming: false,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // ELBOW & KNEE TECHNIQUES (팔꿈치 & 무릎 기술)
  // ═══════════════════════════════════════════════════════════════════════

  [AnimationType.ELBOW_STRIKE]: {
    animationType: AnimationType.ELBOW_STRIKE,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.18,
      endTime: 0.28,
      maxReachMultiplier: 0.5, // Very close range
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.ELBOW_UPPERCUT]: {
    animationType: AnimationType.ELBOW_UPPERCUT,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.22,
      endTime: 0.32,
      maxReachMultiplier: 0.45, // Close range upward
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SPINNING_ELBOW]: {
    animationType: AnimationType.SPINNING_ELBOW,
    hitWindow: {
      startTime: 0.3,
      peakTime: 0.5,
      endTime: 0.7,
      maxReachMultiplier: 0.6, // Spinning adds slight reach
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.TEMPLE_ELBOW]: {
    animationType: AnimationType.TEMPLE_ELBOW,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.18,
      endTime: 0.26,
      maxReachMultiplier: 0.5,
    },
    requiresPreciseTiming: true, // Must hit temple
  },

  [AnimationType.SPINNING_BACK_ELBOW]: {
    animationType: AnimationType.SPINNING_BACK_ELBOW,
    hitWindow: {
      startTime: 0.28,
      peakTime: 0.45,
      endTime: 0.62,
      maxReachMultiplier: 0.55,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SPINAL_ELBOW]: {
    animationType: AnimationType.SPINAL_ELBOW,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.5,
    },
    requiresPreciseTiming: true, // Must hit spine
  },

  [AnimationType.BRACHIAL_ELBOW]: {
    animationType: AnimationType.BRACHIAL_ELBOW,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.18,
      endTime: 0.26,
      maxReachMultiplier: 0.5,
    },
    requiresPreciseTiming: true, // Must hit brachial plexus
  },

  [AnimationType.KNEE_STRIKE]: {
    animationType: AnimationType.KNEE_STRIKE,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.22,
      endTime: 0.35,
      maxReachMultiplier: 0.4, // Very close range
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.FLYING_KNEE]: {
    animationType: AnimationType.FLYING_KNEE,
    hitWindow: {
      startTime: 0.25,
      peakTime: 0.4,
      endTime: 0.55,
      maxReachMultiplier: 0.65, // Jumping adds reach
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.KIDNEY_KNEE]: {
    animationType: AnimationType.KIDNEY_KNEE,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.4,
    },
    requiresPreciseTiming: true, // Must hit kidney
  },

  [AnimationType.FEMORAL_KNEE]: {
    animationType: AnimationType.FEMORAL_KNEE,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.25,
      endTime: 0.35,
      maxReachMultiplier: 0.4,
    },
    requiresPreciseTiming: true, // Must hit femoral artery
  },

  // ═══════════════════════════════════════════════════════════════════════
  // GRAPPLING TECHNIQUES (잡기 기술)
  // ═══════════════════════════════════════════════════════════════════════

  [AnimationType.THROW]: {
    animationType: AnimationType.THROW,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.35,
      endTime: 0.55,
      maxReachMultiplier: 0.7, // Must be close to grab
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.GRAPPLE]: {
    animationType: AnimationType.GRAPPLE,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.3,
      endTime: 0.5,
      maxReachMultiplier: 0.8, // Reach to grab
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SWEEP]: {
    animationType: AnimationType.SWEEP,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.3,
      endTime: 0.45,
      maxReachMultiplier: 0.9, // Low sweep
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SLAM]: {
    animationType: AnimationType.SLAM,
    hitWindow: {
      startTime: 0.2,
      peakTime: 0.4,
      endTime: 0.6,
      maxReachMultiplier: 0.7,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.WRIST_LOCK]: {
    animationType: AnimationType.WRIST_LOCK,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.25,
      endTime: 0.4,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: true, // Must grab wrist
  },

  [AnimationType.ARM_BAR]: {
    animationType: AnimationType.ARM_BAR,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.35,
      endTime: 0.55,
      maxReachMultiplier: 0.8,
    },
    requiresPreciseTiming: true, // Must control arm
  },

  [AnimationType.SHOULDER_LOCK]: {
    animationType: AnimationType.SHOULDER_LOCK,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.3,
      endTime: 0.48,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: true, // Must control shoulder
  },

  [AnimationType.HIP_THROW]: {
    animationType: AnimationType.HIP_THROW,
    hitWindow: {
      startTime: 0.18,
      peakTime: 0.38,
      endTime: 0.58,
      maxReachMultiplier: 0.7,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.LEG_REAP]: {
    animationType: AnimationType.LEG_REAP,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.3,
      endTime: 0.45,
      maxReachMultiplier: 0.85,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.SMALL_CIRCLE_LOCK]: {
    animationType: AnimationType.SMALL_CIRCLE_LOCK,
    hitWindow: {
      startTime: 0.12,
      peakTime: 0.28,
      endTime: 0.44,
      maxReachMultiplier: 0.7,
    },
    requiresPreciseTiming: true, // Hapkido precision
  },

  [AnimationType.FINGER_LOCK]: {
    animationType: AnimationType.FINGER_LOCK,
    hitWindow: {
      startTime: 0.1,
      peakTime: 0.23,
      endTime: 0.36,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: true, // Must grab fingers
  },

  [AnimationType.ELBOW_LOCK]: {
    animationType: AnimationType.ELBOW_LOCK,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.32,
      endTime: 0.49,
      maxReachMultiplier: 0.8,
    },
    requiresPreciseTiming: true, // Must control elbow
  },

  [AnimationType.SHOULDER_MANIPULATION]: {
    animationType: AnimationType.SHOULDER_MANIPULATION,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.32,
      endTime: 0.49,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: true,
  },

  [AnimationType.MOUNTAIN_LOCK]: {
    animationType: AnimationType.MOUNTAIN_LOCK,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.32,
      endTime: 0.49,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: true,
  },

  [AnimationType.EARTH_EMBRACE]: {
    animationType: AnimationType.EARTH_EMBRACE,
    hitWindow: {
      startTime: 0.18,
      peakTime: 0.4,
      endTime: 0.62,
      maxReachMultiplier: 0.8,
    },
    requiresPreciseTiming: false,
  },

  [AnimationType.TAKEDOWN]: {
    animationType: AnimationType.TAKEDOWN,
    hitWindow: {
      startTime: 0.15,
      peakTime: 0.35,
      endTime: 0.55,
      maxReachMultiplier: 0.75,
    },
    requiresPreciseTiming: false,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // DEFENSIVE TECHNIQUES (방어 기술)
  // ═══════════════════════════════════════════════════════════════════════

  [AnimationType.BLOCK]: {
    animationType: AnimationType.BLOCK,
    hitWindow: {
      startTime: 0.03,
      peakTime: 0.05,
      endTime: 0.08,
      maxReachMultiplier: 0.6, // Arms defending
    },
    requiresPreciseTiming: true, // Must time block correctly
  },

  [AnimationType.PARRY]: {
    animationType: AnimationType.PARRY,
    hitWindow: {
      startTime: 0.03,
      peakTime: 0.06,
      endTime: 0.1,
      maxReachMultiplier: 0.7,
    },
    requiresPreciseTiming: true, // Precise deflection
  },

  [AnimationType.COUNTER_STRIKE]: {
    animationType: AnimationType.COUNTER_STRIKE,
    hitWindow: {
      startTime: 0.08,
      peakTime: 0.15,
      endTime: 0.25,
      maxReachMultiplier: 0.9, // Counter-strike reach
    },
    requiresPreciseTiming: true, // Timing critical for counters
  },

  // Complete remaining combat AnimationType timings (129 entries)

  // ═══ COMPLETENESS EXPANSION TIMINGS (folded inline) ═══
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

  // Per-technique enum members share the window of their mapped combat type
  // (getAnimationTypeForTechnique): damage, the played canonical clip, and this
  // entry must never disagree on when the technique lands.
  [AnimationType.GEON_HEAVEN_STRIKE]: {
    animationType: AnimationType.GEON_HEAVEN_STRIKE,
    hitWindow: { startTime: 0.15, peakTime: 0.25, endTime: 0.35, maxReachMultiplier: 1.1 },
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
    hitWindow: { startTime: 0.1, peakTime: 0.3, endTime: 0.5, maxReachMultiplier: 0.8 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_BODY_LOCK_TAKEDOWN]: {
    animationType: AnimationType.GON_BODY_LOCK_TAKEDOWN,
    hitWindow: { startTime: 0.1, peakTime: 0.3, endTime: 0.5, maxReachMultiplier: 0.8 },
    requiresPreciseTiming: false,
  },

  [AnimationType.GON_SSIREUM_THROW]: {
    animationType: AnimationType.GON_SSIREUM_THROW,
    hitWindow: { startTime: 0.15, peakTime: 0.35, endTime: 0.55, maxReachMultiplier: 0.7 },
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

/**
 * Get hit timing configuration for an animation type.
 *
 * **Korean**: 애니메이션 타격 타이밍 가져오기
 *
 * @param animationType - Animation type to get timing for
 * @returns Hit timing configuration, or undefined if not a combat animation
 *
 * @example
 * ```typescript
 * const jabTiming = getAnimationHitTiming(AnimationType.JAB);
 * if (jabTiming) {
 *   console.log(`Jab hit window: ${jabTiming.hitWindow.startTime}s - ${jabTiming.hitWindow.endTime}s`);
 * }
 * ```
 *
 * @korean 애니메이션타격타이밍가져오기
 */
/**
 * Locate a clip's peak keyframe by declared hit-window time.
 *
 * Canonical clips stage guard/load/chamber/launch/peak/rechamber/settle/
 * neutral, so the impact key is found by TIMING (the builder's contract:
 * an exact keyframe exists at `hitWindow.peakTime`), never by raw index —
 * index-based lookups silently re-pin to the chamber key when staging
 * evolves. Returns the keyframe nearest the peak time.
 */
export function findPeakKeyframe(
  keyframes: readonly AnimationKeyframe[],
  peakTime: number,
): AnimationKeyframe | undefined {
  let best: AnimationKeyframe | undefined;
  let bestDelta = Infinity;
  for (const kf of keyframes) {
    const delta = Math.abs(kf.time - peakTime);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = kf;
    }
  }
  return best;
}

export function getAnimationHitTiming(
  animationType: AnimationType
): TechniqueHitTiming | undefined {
  return ANIMATION_HIT_TIMING[animationType];
}

/**
 * Check if a technique can hit at the given animation time.
 *
 * **Korean**: 타격 가능 시간 확인
 *
 * @param animationType - Animation type
 * @param currentTime - Current time in animation (seconds)
 * @returns True if within hit window
 *
 * @example
 * ```typescript
 * const canHit = isWithinHitWindow(AnimationType.JAB, 0.15);
 * // Returns true (0.15s is within jab's 0.10-0.25s window)
 * ```
 *
 * @korean 타격가능시간확인
 */
export function isWithinHitWindow(
  animationType: AnimationType,
  currentTime: number
): boolean {
  const timing = ANIMATION_HIT_TIMING[animationType];
  if (!timing) {
    // Not a combat animation (movement, stance change, etc.)
    return false;
  }
  const { startTime, endTime } = timing.hitWindow;
  return currentTime >= startTime && currentTime <= endTime;
}

/**
 * Calculate current reach multiplier at a specific time in the animation.
 *
 * **Korean**: 현재 도달 배수 계산
 *
 * @param animationType - Animation type
 * @param currentTime - Current time in animation (seconds)
 * @returns Reach multiplier (0.0 - max), or 0 if outside hit window
 *
 * @example
 * ```typescript
 * const reach = getCurrentReachMultiplier(AnimationType.JAB, 0.15);
 * // Returns 0.95 (jab at peak time)
 *
 * const noReach = getCurrentReachMultiplier(AnimationType.JAB, 0.05);
 * // Returns 0 (before hit window starts)
 * ```
 *
 * @korean 현재도달배수계산
 */
export function getCurrentReachMultiplier(
  animationType: AnimationType,
  currentTime: number
): number {
  const timing = ANIMATION_HIT_TIMING[animationType];
  if (!timing) {
    // Not a combat animation
    return 0;
  }
  const { startTime, peakTime, endTime, maxReachMultiplier, reachCurve } =
    timing.hitWindow;

  // Outside hit window
  if (currentTime < startTime || currentTime > endTime) {
    return 0;
  }

  // Normalize time within hit window (0 = start, 0.5 = peak, 1 = end)
  let normalizedTime: number;
  if (currentTime <= peakTime) {
    // Start to peak (0 to 0.5)
    normalizedTime = 0.5 * ((currentTime - startTime) / (peakTime - startTime));
  } else {
    // Peak to end (0.5 to 1)
    normalizedTime =
      0.5 + 0.5 * ((currentTime - peakTime) / (endTime - peakTime));
  }

  // Apply reach curve if provided, otherwise use simple interpolation
  if (reachCurve) {
    return maxReachMultiplier * reachCurve(normalizedTime);
  }

  // Default: Peak at center (0.5), taper off at edges
  // Use smooth curve: 1 - (2 * normalizedTime - 1)^2
  const peakFactor = 1 - Math.pow(2 * normalizedTime - 1, 2);
  return maxReachMultiplier * peakFactor;
}
