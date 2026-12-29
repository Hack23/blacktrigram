/**
 * Animation Registry
 *
 * Central registry for all martial arts animations.
 * Combines all animation modules and provides unified access.
 *
 * 무술 애니메이션 레지스트리 - 모든 애니메이션 통합 관리
 *
 * **RECOVERY PHASE INTEGRATION (복귀 단계 통합)**
 *
 * Enhanced animations with realistic recovery phases are now the default for:
 * - JAB_ANIMATION → JAB_ANIMATION_ENHANCED (200ms recovery)
 * - CROSS_ANIMATION → CROSS_ANIMATION_ENHANCED (220ms recovery)
 * - FRONT_KICK_ANIMATION → FRONT_KICK_ANIMATION_ENHANCED (170ms recovery)
 * - ROUNDHOUSE_KICK_ANIMATION → ROUNDHOUSE_KICK_ANIMATION_ENHANCED (180ms recovery)
 * - ELBOW_STRIKE_ANIMATION → ELBOW_STRIKE_ANIMATION_ENHANCED (160ms recovery)
 * - ELBOW_UPPERCUT_ANIMATION → ELBOW_UPPERCUT_ANIMATION_ENHANCED (170ms recovery)
 * - KNEE_STRIKE_ANIMATION → KNEE_STRIKE_ANIMATION_ENHANCED (190ms recovery)
 *
 * Enhanced animations follow Korean martial arts principles (복귀/Bokgwi):
 * - 균형회복 (Gyunhyeong Hoebog) - Balance restoration
 * - 자세복귀 (Jase Bokgwi) - Stance return
 * - 호흡조절 (Hoheup Jojoel) - Breath control during recovery
 * - 근육이완 (Geunryuk Ihwan) - Muscle relaxation after tension
 *
 * Combat-type lookups use the canonical combat clips; named techniques use
 * the ID-keyed canonical catalog.
 *
 * @module systems/animation/AnimationRegistry
 * @korean 애니메이션레지스트리
 */

import { TrigramStance } from "@/types/common";
import type { AttackAnimationType, SkeletalAnimation } from "@/types/skeletal";
import {
  AnimationType,
} from "../builders/MartialArtsAnimationBuilder";
import {
  getAnimationTypeForTechnique,
  resolveTechniqueCombatAnimationType,
} from "../../../data/techniqueMappings";
import {
  DEFAULT_TECHNIQUE_DURATION_SECONDS,
} from "./types";
import {
  BACKWARD_RETREAT_ANIMATION,
  FORWARD_DASH_ANIMATION,
  IDLE_STANCE_ANIMATION,
  SIDE_STEP_ANIMATION,
} from "../catalogs/AttackAnimations";
import {
  BASIC_ANIMATIONS,
} from "../catalogs/BasicAnimations";
import {
  COMBO_ANIMATIONS,
} from "../catalogs/ComboAnimations";

import {
  ELBOW_KNEE_ANIMATIONS,
  ELBOW_STRIKE_ANIMATION,
  ELBOW_UPPERCUT_ANIMATION,
  KNEE_STRIKE_ANIMATION,
} from "../catalogs/ElbowKneeAnimations";
import {
  ARM_BAR_ANIMATION,
  BLOCK_ANIMATION,
  COUNTER_ATTACK_ANIMATION,
  COUNTER_STRIKE_ANIMATION,
  GRAPPLE_ANIMATION,
  GRAPPLING_ANIMATIONS,
  SLAM_ANIMATION,
  THROW_ANIMATION,
  WRIST_LOCK_ANIMATION,
} from "../catalogs/GrapplingAnimations";
import {
  AXE_KICK_ANIMATION,
  BACK_KICK_ANIMATION,
  FRONT_KICK_ANIMATION,
  JUMPING_KICK_ANIMATION,
  KICK_ANIMATIONS,
  LOW_KICK_ANIMATION,
  ROUNDHOUSE_KICK_ANIMATION,
  SIDE_KICK_ANIMATION,
  SWEEP_ANIMATION,
  TORNADO_KICK_ANIMATION,
} from "../catalogs/KickAnimations";
import {
  MOVEMENT_ANIMATIONS,
} from "../catalogs/MovementAnimations";
import {
  CROSS_ANIMATION,
  HOOK_ANIMATION,
  JAB_ANIMATION,
  PALM_STRIKE_ANIMATION,
  PUNCH_ANIMATIONS,
} from "../catalogs/PunchAnimations";

import {
  TRIGRAM_IDLE_ANIMATIONS_BY_NAME,
} from "../catalogs/StanceIdleAnimations";
import {
  STANCE_LOCOMOTION_ANIMATIONS,
} from "../catalogs/StanceLocomotionAnimations";
import {
  ALL_ATTACK_ANIMATIONS,
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "../catalogs/StanceAttackAnimations";

// Legacy renderable catalogs. Their noncanonical clips remain available to
// playback; canonical technique keys are filtered before these are composed.
import { DARKOPS_ANIMATIONS } from "../catalogs/DarkOpsAnimations";
import { STANCE_ANIMATIONS } from "../catalogs/StanceAnimations";
import { GAM_TECHNIQUE_ANIMATIONS } from "../catalogs/GamTechniqueAnimations";
import { GAN_TECHNIQUE_ANIMATIONS } from "../catalogs/GanTechniqueAnimations";
import { JIN_TECHNIQUE_ANIMATIONS } from "../catalogs/JinTechniqueAnimations";
import { SON_TECHNIQUE_ANIMATIONS } from "../catalogs/SonTechniqueAnimations";

// Trigram-specific stance and technique animation maps
import {
  GAM_STANCE_ANIMATIONS,
} from "../catalogs/GamStanceAnimations";


import {
  GAN_STANCE_ANIMATIONS,
} from "../catalogs/GanStanceAnimations";

// Enhanced animations with recovery phases (복귀 애니메이션 강화)




import {
  GEON_ANIMATIONS,
} from "../catalogs/GeonStanceAnimations";
import {
  GON_TECHNIQUE_ANIMATIONS,
} from "../catalogs/GonTechniqueAnimations";
import {
  JIN_ANIMATIONS,
} from "../catalogs/JinStanceAnimations";

import {
  LI_STANCE_ANIMATIONS,
} from "../catalogs/LiStanceAnimations";
import {
  SON_STANCE_ANIMATIONS,
} from "../catalogs/SonStanceAnimations";

import {
  TAE_STANCE_ANIMATIONS,
} from "../catalogs/TaeStanceAnimations";

// Specialized punch variant animations (특수 주먹 변형 애니메이션)
import {
  SPECIALIZED_PUNCH_ANIMATIONS,
} from "../catalogs/SpecializedPunchAnimations";

const STANCE_TRANSITION_ANIMATION: SkeletalAnimation = {
  ...IDLE_STANCE_ANIMATION,
  name: "stance_change",
  koreanName: "자세전환",
  loop: false,
};

// ═══════════════════════════════════════════════════════════════════════════
// MASTER ANIMATION REGISTRY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Master registry of all animations by AnimationType
 * 애니메이션 타입별 마스터 레지스트리
 */
const NON_COMBAT_ANIMATION_REGISTRY: ReadonlyMap<
  AnimationType,
  SkeletalAnimation
> = new Map([
  [AnimationType.SIDESTEP, SIDE_STEP_ANIMATION],
  [AnimationType.PIVOT, SIDE_STEP_ANIMATION],
  [AnimationType.SIDE_STEP, SIDE_STEP_ANIMATION],
  [AnimationType.STEP_FORWARD, FORWARD_DASH_ANIMATION],
  [AnimationType.STEP_BACK, BACKWARD_RETREAT_ANIMATION],
  [AnimationType.FORWARD_DASH, FORWARD_DASH_ANIMATION],
  [AnimationType.BACKWARD_RETREAT, BACKWARD_RETREAT_ANIMATION],
  [AnimationType.WALK, BASIC_ANIMATIONS.get("walk") ?? IDLE_STANCE_ANIMATION],
  [AnimationType.RECOVERY, IDLE_STANCE_ANIMATION],
  [AnimationType.STANCE, IDLE_STANCE_ANIMATION],
  [AnimationType.IDLE, IDLE_STANCE_ANIMATION],
  [AnimationType.IDLE_STANCE, IDLE_STANCE_ANIMATION],
  [
    AnimationType.DUCK,
    MOVEMENT_ANIMATIONS.get("movement_duck") ?? IDLE_STANCE_ANIMATION,
  ],
  [
    AnimationType.LEAN,
    MOVEMENT_ANIMATIONS.get("movement_lean_back") ?? IDLE_STANCE_ANIMATION,
  ],
]);

/**
 * Combat clips are keyed by their combat AnimationType for hit timing and
 * generic AI/basic attacks. Technique clips are deliberately not registered
 * here: they have their own ID-keyed catalog and must never be selected through
 * a shared combat type.
 */
export const ANIMATION_REGISTRY: ReadonlyMap<AnimationType, SkeletalAnimation> =
  (() => {
    const registry = new Map<AnimationType, SkeletalAnimation>(
      NON_COMBAT_ANIMATION_REGISTRY,
    );
    for (const [key, clip] of CANONICAL_COMBAT_ANIMATIONS) {
      registry.set(key as AnimationType, clip);
    }
    return registry;
  })();

/**
 * Keys owned by the canonical combat and technique catalogs. Other catalogs
 * may contain older clips with the same names, but those entries are excluded
 * rather than silently overwritten by a later Map spread.
 */
const CANONICAL_ANIMATION_KEYS: ReadonlySet<string> = new Set([
  ...CANONICAL_COMBAT_ANIMATIONS.keys(),
  ...CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys(),
]);

function withoutCanonicalEntries(
  animations: ReadonlyMap<string, SkeletalAnimation>,
): ReadonlyArray<readonly [string, SkeletalAnimation]> {
  return Array.from(animations).filter(
    ([key]) => !CANONICAL_ANIMATION_KEYS.has(key),
  );
}

/**
 * All renderable animations by name. Generic locomotion, combo, and stance
 * clips remain available; Korean technique clips have exactly one owner,
 * CANONICAL_TECHNIQUE_ID_ANIMATIONS, appended below.
 */
export const ALL_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> = new Map([
  ...withoutCanonicalEntries(KICK_ANIMATIONS),
  ...withoutCanonicalEntries(PUNCH_ANIMATIONS),
  ...withoutCanonicalEntries(SPECIALIZED_PUNCH_ANIMATIONS),
  ...withoutCanonicalEntries(ELBOW_KNEE_ANIMATIONS),
  ...withoutCanonicalEntries(GRAPPLING_ANIMATIONS),
  ...withoutCanonicalEntries(STANCE_ANIMATIONS),
  ...withoutCanonicalEntries(DARKOPS_ANIMATIONS),
  ...withoutCanonicalEntries(COMBO_ANIMATIONS),
  ...withoutCanonicalEntries(MOVEMENT_ANIMATIONS),
  ...withoutCanonicalEntries(ALL_ATTACK_ANIMATIONS),
  ...withoutCanonicalEntries(BASIC_ANIMATIONS),
  ...withoutCanonicalEntries(STANCE_LOCOMOTION_ANIMATIONS),
  ...withoutCanonicalEntries(TRIGRAM_IDLE_ANIMATIONS_BY_NAME),

  // Keep every noncanonical stance/playback clip. Only keys owned by the
  // canonical technique catalog are excluded from these legacy sources.
  ...withoutCanonicalEntries(GEON_ANIMATIONS),
  ...withoutCanonicalEntries(TAE_STANCE_ANIMATIONS),
  ...withoutCanonicalEntries(LI_STANCE_ANIMATIONS),
  ...withoutCanonicalEntries(JIN_ANIMATIONS),
  ...withoutCanonicalEntries(JIN_TECHNIQUE_ANIMATIONS),
  ...withoutCanonicalEntries(SON_STANCE_ANIMATIONS),
  ...withoutCanonicalEntries(SON_TECHNIQUE_ANIMATIONS),
  ["gam_idle_flowing", GAM_STANCE_ANIMATIONS.idle],
  ["gam_yielding_sidestep", GAM_STANCE_ANIMATIONS.movement.yieldingSidestep],
  ["gam_flowing_retreat_step", GAM_STANCE_ANIMATIONS.movement.flowingRetreat],
  ["gam_water_flow_counter", GAM_STANCE_ANIMATIONS.techniques.waterFlowCounter],
  ["gam_flowing_takedown", GAM_STANCE_ANIMATIONS.techniques.flowingTakedown],
  ["gam_counter", GAM_TECHNIQUE_ANIMATIONS.counter],
  ["gam_takedown", GAM_TECHNIQUE_ANIMATIONS.takedown],
  ...withoutCanonicalEntries(GAN_STANCE_ANIMATIONS),
  ...withoutCanonicalEntries(GAN_TECHNIQUE_ANIMATIONS),
  ...withoutCanonicalEntries(GON_TECHNIQUE_ANIMATIONS),

  ["idle_stance", IDLE_STANCE_ANIMATION],
  ["stance_change", STANCE_TRANSITION_ANIMATION],
  ["forward_dash", FORWARD_DASH_ANIMATION],
  ["backward_retreat", BACKWARD_RETREAT_ANIMATION],
  ["side_step", SIDE_STEP_ANIMATION],

  // Canonical objects are appended last and own every named technique ID.
  ...CANONICAL_COMBAT_ANIMATIONS,
  ...CANONICAL_TECHNIQUE_ID_ANIMATIONS,
]);

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION ID-BASED REGISTRY (animationId → SkeletalAnimation)
// Direct 1-1 mapping for technique animations using new architecture
// ═══════════════════════════════════════════════════════════════════════════

/**
 * The only technique-ID → clip registry. Both keys and clip objects are owned
 * by CANONICAL_TECHNIQUE_ID_ANIMATIONS; there are no aliases or fallback entries.
 */
export const ANIMATION_ID_REGISTRY: ReadonlyMap<string, SkeletalAnimation> =
  CANONICAL_TECHNIQUE_ID_ANIMATIONS;

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION LOOKUP FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get animation by AnimationType
 *
 * @param type - Animation type enum value
 * @returns Skeletal animation or undefined
 *
 * @korean 애니메이션타입으로조회
 */
export function getAnimationByType(
  type: AnimationType,
): SkeletalAnimation | undefined {
  return ANIMATION_REGISTRY.get(type);
}

/** Resolve a technique ID only to its canonical, same-ID clip. */
export function getAnimationForTechniqueId(
  techniqueId: string,
): SkeletalAnimation | undefined {
  return CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(techniqueId);
}

/** Resolve an animation ID only to its canonical, same-ID clip. */
export function getAnimationById(
  animationId: string,
): SkeletalAnimation | undefined {
  return CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(animationId);
}

/** Whether an animation ID has a canonical technique clip. */
export function hasAnimationId(animationId: string): boolean {
  return CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(animationId);
}

/**
 * Get animation by name (legacy support)
 *
 * Legacy semantic alias for callers that specifically receive a skeletal
 * animation name from UI/rendering code.
 *
 * @param name - Animation name (e.g., "front_kick")
 * @returns Skeletal animation or undefined
 *
 * Checks the renderable animation name registry. Named technique IDs are
 * resolved by their canonical ID-keyed catalog instead.
 *
 * @korean 이름으로애니메이션조회
 */
export function getAnimationByName(
  name: string,
): SkeletalAnimation | undefined {
  return ALL_ANIMATIONS.get(name);
}

/**
 * Get animation by name - unified lookup across all animation registries
 *
 * Preferred general-purpose lookup for gameplay systems that may pass either a
 * concrete skeletal animation name or a technique animation ID.
 *
 * Searches ALL_ANIMATIONS which includes:
 * - BASIC_ANIMATIONS (idle, walk, run, fall)
 * - KICK_ANIMATIONS, PUNCH_ANIMATIONS, etc.
 * - MOVEMENT_ANIMATIONS and stance locomotion/idle clips
 *
 *
 * @param name - Animation name (e.g., "idle", "front_kick", "walk")
 * @returns Skeletal animation or undefined
 *
 * @korean 애니메이션가져오기
 */
export function getAnimation(name: string): SkeletalAnimation | undefined {
  return ALL_ANIMATIONS.get(name);
}

/**
 * Get a skeletal animation duration or the shared short-technique fallback.
 *
 * @param name - Animation name or technique animation ID. Empty or omitted
 * returns {@link DEFAULT_TECHNIQUE_DURATION_SECONDS}.
 * @returns Duration in seconds.
 *
 * @example
 * ```typescript
 * getAnimationDurationOrFallback("gon_earth_embrace"); // registered duration
 * getAnimationDurationOrFallback(); // DEFAULT_TECHNIQUE_DURATION_SECONDS
 * ```
 *
 * @korean 애니메이션지속시간조회
 */
export function getAnimationDurationOrFallback(name = ""): number {
  return getAnimation(name)?.duration ?? DEFAULT_TECHNIQUE_DURATION_SECONDS;
}

// ═══════════════════════════════════════════════════════════════════════════
// TECHNIQUE TO ANIMATION LOOKUP
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Resolve the clip for a technique without maintaining a second mapping.
 *
 * A known technique ID always wins over display names and combat-type metadata.
 * A conflicting animationId is an authoring error, not permission to play a
 * different technique. Generic AI/basic attacks (which have no canonical ID)
 * may still use their explicit combat AnimationType.
 */
const GENERIC_COMBAT_TECHNIQUE_IDS: ReadonlySet<string> = new Set([
  "ai_basic_attack",
  "ai_special_technique",
  // useAICombat creates one basic jab per stance. These are explicit generic
  // attack IDs, not aliases for named techniques.
  ...Object.values(TrigramStance).map((stance) => `basic_jab_${stance}`),
]);

export function resolveTechniqueAnimation(
  technique:
    | {
        readonly id?: string;
        readonly animationId?: string;
        readonly animationType?: AnimationType | string;
        readonly animation?: { readonly type?: AttackAnimationType } | null;
        readonly name?: {
          readonly english?: string;
          readonly korean?: string;
        };
      }
    | null
    | undefined,
): string {
  // A missing technique is the basic-attack path used by the AI and renderers.
  if (!technique) return "jab";

  const { id, animationId } = technique;
  if (id && animationId && id !== animationId) {
    throw new Error(
      `Technique ${id} has conflicting animationId ${animationId}; expected ${id}`,
    );
  }

  const techniqueId = id ?? animationId;
  if (techniqueId && CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(techniqueId)) {
    return techniqueId;
  }

  // An unknown ID is never repaired by a name, regex, alias, or combat type.
  if (animationId) {
    throw new Error(`Unknown canonical animationId ${animationId}`);
  }
  if (id && getAnimationTypeForTechnique(id)) {
    throw new Error(`Technique ${id} has no canonical animation clip`);
  }

  // Only generic AI/basic attacks may use a combat-type clip. In particular,
  // an arbitrary named technique with animationType must not silently become
  // a generic punch or kick.
  const isGenericCombatAttack =
    !id || GENERIC_COMBAT_TECHNIQUE_IDS.has(id);
  if (isGenericCombatAttack) {
    const combatType = resolveTechniqueCombatAnimationType(technique);
    if (
      combatType &&
      (CANONICAL_COMBAT_ANIMATIONS.has(combatType) ||
        ALL_ANIMATIONS.has(combatType))
    ) {
      return combatType;
    }
    if (!id) return "jab";
  }

  if (id) {
    throw new Error(`No animation mapping for technique ${id}`);
  }
  return "jab";
}

// ═══════════════════════════════════════════════════════════════════════════
// RE-EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

// Re-export all individual animations for direct access
export {
  ARM_BAR_ANIMATION,
  AXE_KICK_ANIMATION,
  BACK_KICK_ANIMATION,
  BLOCK_ANIMATION,
  COUNTER_ATTACK_ANIMATION,
  COUNTER_STRIKE_ANIMATION,
  CROSS_ANIMATION,
  // Elbow/Knee
  ELBOW_STRIKE_ANIMATION,
  ELBOW_UPPERCUT_ANIMATION,
  // Kicks
  FRONT_KICK_ANIMATION,
  GRAPPLE_ANIMATION,
  HOOK_ANIMATION,
  // Punches
  JAB_ANIMATION,
  JUMPING_KICK_ANIMATION,
  KNEE_STRIKE_ANIMATION,
  LOW_KICK_ANIMATION,
  PALM_STRIKE_ANIMATION,
  ROUNDHOUSE_KICK_ANIMATION,
  SIDE_KICK_ANIMATION,
  SLAM_ANIMATION,
  SWEEP_ANIMATION,
  // Grappling
  THROW_ANIMATION,
  TORNADO_KICK_ANIMATION,
  WRIST_LOCK_ANIMATION,
};

// Re-export category maps
export {
  COMBO_ANIMATIONS,
  ELBOW_KNEE_ANIMATIONS,
  GRAPPLING_ANIMATIONS,
  KICK_ANIMATIONS,
  MOVEMENT_ANIMATIONS,
  PUNCH_ANIMATIONS,
};

// Re-export animation types and mapping
export { AnimationType } from "../builders/MartialArtsAnimationBuilder";
