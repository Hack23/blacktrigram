/**
 * Animation Registry
 *
 * Owns the canonical combat and technique clips plus the small set of
 * locomotion and stance clips used by the player renderer. Ground and recovery
 * playback remain in their focused playback catalog.
 * Catalogs are composed explicitly: an entry is present because a runtime
 * lookup needs it, not because an older catalog happens to export it.
 *
 * Combat-type lookups use the canonical combat clips; named techniques use
 * the ID-keyed canonical catalog. Steps, footwork, defensive techniques, and
 * ground/recovery playback have their own focused lookup catalogs.
 *
 * 무술 애니메이션 레지스트리 - 모든 애니메이션 통합 관리
 *
 * @module systems/animation/AnimationRegistry
 * @korean 애니메이션레지스트리
 */

import { TrigramStance } from "@/types/common";
import type { AttackAnimationType, SkeletalAnimation } from "@/types/skeletal";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";
import {
  getAnimationTypeForTechnique,
  resolveTechniqueCombatAnimationType,
} from "../../../data/techniqueMappings";
import { DEFAULT_TECHNIQUE_DURATION_SECONDS } from "./types";
import {
  BACKWARD_RETREAT_ANIMATION,
  FORWARD_DASH_ANIMATION,
  IDLE_STANCE_ANIMATION,
  SIDE_STEP_ANIMATION,
} from "../catalogs/AttackAnimations";
import { BASIC_ANIMATIONS } from "../catalogs/BasicAnimations";
import { MOVEMENT_ANIMATIONS } from "../catalogs/MovementAnimations";
import { TRIGRAM_IDLE_ANIMATIONS_BY_NAME } from "../catalogs/StanceIdleAnimations";
import { STANCE_LOCOMOTION_ANIMATIONS } from "../catalogs/StanceLocomotionAnimations";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "../catalogs/StanceAttackAnimations";
import { GON_GROUND_CONTROL_TRANSITION } from "../catalogs/PlayerPlaybackClips";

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
 * Renderable animations by name. Canonical combat and technique clips are
 * appended last so a technique ID always owns its same-ID clip. The remaining
 * entries are the basic/stance playback catalogs and the explicitly referenced
 * movement/grapple clips; legacy technique aliases are not registered.
 */
export const ALL_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> = new Map([
  ...BASIC_ANIMATIONS,
  ...TRIGRAM_IDLE_ANIMATIONS_BY_NAME,
  ...STANCE_LOCOMOTION_ANIMATIONS,
  ...MOVEMENT_ANIMATIONS,
  ["idle_stance", IDLE_STANCE_ANIMATION],
  ["stance_change", STANCE_TRANSITION_ANIMATION],
  ["forward_dash", FORWARD_DASH_ANIMATION],
  ["backward_retreat", BACKWARD_RETREAT_ANIMATION],
  ["side_step", SIDE_STEP_ANIMATION],
  ["gon_ground_control_transition", GON_GROUND_CONTROL_TRANSITION],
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
 * - canonical combat and technique-ID clips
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

// Re-export animation types and mapping
export { AnimationType } from "../builders/MartialArtsAnimationBuilder";
