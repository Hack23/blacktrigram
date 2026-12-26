/**
 * Body Part Damage Integration for Combat System
 *
 * **Korean**: 신체부위 피해 통합
 *
 * Extends the damage calculation system to apply damage to specific body parts
 * based on vital point hits and attack locations. Integrates with the existing
 * VitalPointSystem and DamageCalculator.
 *
 * @module systems/bodypart/BodyPartDamageIntegration
 * @category Body Part System
 * @korean 신체부위피해통합
 */

import { BodyRegion } from "@/types";
import type { VitalPoint } from "../vitalpoint/types";
import { bodyPartHealthSystem } from "./BodyPartHealthSystem";
import { BodyPart, BodyPartHealth, BodyPartMaxHealth } from "./types";

/**
 * Minimal player view needed for body part damage operations.
 */
export interface BodyPartDamageTarget {
  readonly health: number;
  readonly bodyPartHealth?: BodyPartHealth;
  readonly bodyPartMaxHealth?: BodyPartMaxHealth;
}

/**
 * Structural technique hints used for body-region inference. Keeping this
 * structural (instead of importing KoreanTechnique) avoids a dependency
 * cycle with the technique/vital-point data layers.
 */
export interface TechniqueRegionHints {
  readonly id?: string;
  readonly englishName?: string;
  readonly koreanName?: string;
  readonly name?: {
    readonly english?: string;
    readonly korean?: string;
  };
  readonly type?: string;
  readonly reachConfig?: {
    readonly bodyPart?: string;
    readonly techniqueType?: string;
  };
}

/** Minimal combat-result shape needed for body-region inference. */
export interface CombatResultRegionHints {
  readonly targetedVitalPointId?: string;
  readonly technique?: TechniqueRegionHints | null;
}

function inferLimbSide(text: string): BodyRegion {
  return text.includes("right") || text.includes("오른")
    ? BodyRegion.RIGHT_ARM
    : BodyRegion.LEFT_ARM;
}

function inferLegSide(text: string): BodyRegion {
  return text.includes("right") || text.includes("오른")
    ? BodyRegion.RIGHT_LEG
    : BodyRegion.LEFT_LEG;
}

/**
 * Map a vital point ID to its corresponding body region.
 *
 * This is the single source of truth for vital-point → body-region mapping;
 * CombatSystem, injury visualization, and training all route through it
 * instead of keeping private substring tables that drift apart.
 *
 * **Korean**: 급소 ID에서 신체 영역 매핑
 */
export function getBodyRegionFromVitalPointId(
  vitalPointId: string
): BodyRegion {
  const pointId = vitalPointId.toLowerCase();

  // Head region vital points
  if (
    pointId.includes("head_") ||
    pointId.includes("temple") ||
    pointId.includes("jaw") ||
    pointId.includes("crown") ||
    pointId.includes("forehead") ||
    pointId.includes("eye") ||
    pointId.includes("nose") ||
    pointId.includes("ear") ||
    pointId.includes("skull") ||
    pointId.includes("brain") ||
    pointId.includes("face")
  ) {
    return BodyRegion.HEAD;
  }

  // Neck region vital points
  if (
    pointId.includes("neck") ||
    pointId.includes("throat") ||
    pointId.includes("carotid") ||
    pointId.includes("cervical") ||
    pointId.includes("jugular")
  ) {
    return BodyRegion.NECK;
  }

  // Torso region vital points
  if (
    pointId.includes("torso_") ||
    pointId.includes("torso") ||
    pointId.includes("chest") ||
    pointId.includes("solar_plexus") ||
    pointId.includes("solarplexus") ||
    pointId.includes("ribs") ||
    pointId.includes("sternum") ||
    pointId.includes("heart") ||
    pointId.includes("lung") ||
    pointId.includes("abdomen") ||
    pointId.includes("diaphragm")
  ) {
    return BodyRegion.TORSO;
  }

  // Core region vital points
  if (
    pointId.includes("core") ||
    pointId.includes("dantian") ||
    pointId.includes("kidney") ||
    pointId.includes("liver") ||
    pointId.includes("spleen") ||
    pointId.includes("bladder") ||
    pointId.includes("navel")
  ) {
    return BodyRegion.CORE;
  }

  // Limb vital points. Side is read from the ID when present; generic limb
  // points default to the left side deterministically (previously each
  // caller picked its own side or rolled randomly per hit).
  if (
    pointId.includes("arm") ||
    pointId.includes("elbow") ||
    pointId.includes("wrist") ||
    pointId.includes("shoulder") ||
    pointId.includes("hand") ||
    pointId.includes("forearm") ||
    pointId.includes("bicep") ||
    pointId.includes("tricep")
  ) {
    return inferLimbSide(pointId);
  }

  if (
    pointId.includes("leg") ||
    pointId.includes("knee") ||
    pointId.includes("ankle") ||
    pointId.includes("foot") ||
    pointId.includes("thigh") ||
    pointId.includes("shin") ||
    pointId.includes("calf")
  ) {
    return inferLegSide(pointId);
  }

  // Default to torso for unmatched points
  return BodyRegion.TORSO;
}

/**
 * Map vital point to its corresponding body region.
 *
 * **Korean**: 급소에서 신체 영역 매핑
 *
 * @param vitalPoint - Vital point that was struck
 * @returns Corresponding body region
 */
export function getBodyRegionFromVitalPoint(
  vitalPoint: VitalPoint
): BodyRegion {
  return getBodyRegionFromVitalPointId(vitalPoint.id);
}

/**
 * Infer the defender body region a technique is aimed at.
 *
 * Deterministic replacement for the previous per-caller substring tables
 * (one of which rolled random left/right and torso/head outcomes per hit,
 * so the same technique damaged different body parts on every call).
 *
 * Priority: explicit grapple reach config → head/neck/core target words →
 * leg/arm target words → torso. Generic punches/strikes with no target
 * hint land on the torso.
 *
 * **Korean**: 기술에서 목표 신체 영역 추정
 */
export function inferBodyRegionFromTechnique(
  technique?: TechniqueRegionHints | null
): BodyRegion {
  if (!technique) {
    return BodyRegion.TORSO;
  }

  const englishText = [
    technique.id ?? "",
    technique.englishName ?? "",
    technique.name?.english ?? "",
    technique.reachConfig?.bodyPart ?? "",
    technique.reachConfig?.techniqueType ?? "",
  ]
    .join(" ")
    .toLowerCase();
  const koreanText = [
    technique.koreanName ?? "",
    technique.name?.korean ?? "",
  ].join(" ");

  const has = (...words: string[]) =>
    words.some((w) => englishText.includes(w) || koreanText.includes(w));

  // Grapple techniques explicitly declare the limb they seize.
  if (technique.type === "grapple") {
    if (technique.reachConfig?.bodyPart === "leg" || has("leg", "다리")) {
      return inferLegSide(englishText + koreanText);
    }
    if (technique.reachConfig?.bodyPart === "arm" || has("arm", "팔")) {
      return inferLimbSide(englishText + koreanText);
    }
  }

  if (has("head", "temple", "jaw", "face", "skull", "crown", "forehead", "머리", "얼굴", "관자", "턱")) {
    return BodyRegion.HEAD;
  }
  if (has("neck", "throat", "choke", "cervical", "목")) {
    return BodyRegion.NECK;
  }
  if (has("solar", "liver", "kidney", "dantian", "navel", "abdomen", "core", "명치", "간", "신장", "단전")) {
    return BodyRegion.CORE;
  }
  if (has("kick", "sweep", "leg", "knee", "ankle", "foot", "thigh", "shin", "발", "다리", "무릎", "발목", "정강이")) {
    return inferLegSide(englishText + koreanText);
  }
  if (has("arm", "elbow", "wrist", "shoulder", "팔", "팔꿈치", "손목", "어깨")) {
    return inferLimbSide(englishText + koreanText);
  }

  return BodyRegion.TORSO;
}

/**
 * Infer the struck body region from a combat result: the targeted vital
 * point when one was declared, otherwise the technique's target region.
 *
 * **Korean**: 전투 결과에서 신체 영역 추정
 */
export function inferBodyRegionFromCombatResult(
  result: CombatResultRegionHints
): BodyRegion {
  if (result.targetedVitalPointId) {
    return getBodyRegionFromVitalPointId(result.targetedVitalPointId);
  }
  return inferBodyRegionFromTechnique(result.technique);
}


/**
 * Apply damage to player's body parts based on hit location.
 *
 * **Korean**: 타격 위치 기반 신체부위 피해 적용
 *
 * Takes total damage and distributes it across body parts according to
 * the hit location. Updates both aggregate health and body part health.
 *
 * For combat compatibility, the aggregate health is directly reduced by
 * the damage amount (traditional behavior), while body part health is
 * updated proportionally for visualization purposes.
 *
 * @param player - Player receiving damage
 * @param totalDamage - Total damage amount
 * @param bodyRegion - Body region that was hit
 * @returns Updated player state with body part damage applied
 *
 */
export function applyDamageToBodyParts<T extends BodyPartDamageTarget>(
  player: T,
  totalDamage: number,
  bodyRegion: BodyRegion
): T {
  // If body part health not initialized, initialize it
  const bodyPartHealth =
    player.bodyPartHealth ?? bodyPartHealthSystem.createDefaultBodyPartHealth();
  const bodyPartMaxHealth =
    player.bodyPartMaxHealth ?? bodyPartHealthSystem.createDefaultMaxHealth();

  // Apply distributed damage to body parts for visualization
  const updatedBodyPartHealth = bodyPartHealthSystem.applyDistributedDamage(
    bodyPartHealth,
    bodyRegion,
    totalDamage,
    bodyPartMaxHealth
  );

  // Calculate new aggregate health directly: traditional damage reduction
  // This ensures combat damage calculations remain consistent
  const newAggregateHealth = Math.max(0, player.health - totalDamage);

  // Update player state with new body part health and aggregate health
  return {
    ...player,
    bodyPartHealth: updatedBodyPartHealth,
    bodyPartMaxHealth,
    health: newAggregateHealth,
  };
}

/**
 * Apply damage from a vital point hit to appropriate body parts.
 *
 * **Korean**: 급소 타격 신체부위 피해 적용
 *
 * Specialized damage application for vital point strikes. Maps the vital
 * point to its body region and applies damage with appropriate distribution.
 *
 * @param player - Player receiving damage
 * @param totalDamage - Total damage amount
 * @param vitalPoint - Vital point that was struck
 * @returns Updated player state with vital point damage applied
 *
 */
export function applyVitalPointDamageToBodyParts<
  T extends BodyPartDamageTarget
>(player: T, totalDamage: number, vitalPoint: VitalPoint): T {
  const bodyRegion = getBodyRegionFromVitalPoint(vitalPoint);
  return applyDamageToBodyParts(player, totalDamage, bodyRegion);
}

/**
 * Get combat capability modifiers from body part health.
 *
 * **Korean**: 신체부위 전투 능력 수정치 조회
 *
 * Calculates how body part damage affects combat capabilities.
 * Returns modifiers that should be applied to:
 * - Consciousness (awareness, reaction time)
 * - Stamina regeneration
 * - Attack damage output
 * - Movement speed
 * - Balance and stability
 * - Technique accuracy
 *
 * @param player - Player state to analyze
 * @returns Combat capability effect multipliers (0.0-1.0)
 *
 * @example
 * ```typescript
 * const effects = getBodyPartCombatEffects(player);
 * const actualDamage = baseDamage * effects.attackDamageModifier;
 * const actualSpeed = baseSpeed * effects.movementSpeedModifier;
 * ```
 *
 */
export function getBodyPartCombatEffects(player: BodyPartDamageTarget) {
  // If no body part health, return no effects
  if (!player.bodyPartHealth) {
    return {
      consciousnessModifier: 1.0,
      staminaRegenModifier: 1.0,
      attackDamageModifier: 1.0,
      movementSpeedModifier: 1.0,
      balanceModifier: 1.0,
      techniqueAccuracyModifier: 1.0,
    };
  }

  return bodyPartHealthSystem.calculateBodyPartEffects(
    player.bodyPartHealth,
    player.bodyPartMaxHealth
  );
}

/**
 * Check if player is incapacitated by body part damage.
 *
 * **Korean**: 신체부위 무력화 확인
 *
 * Determines if the player can continue fighting based on body part health.
 * Player is incapacitated if:
 * - Head is at 0 HP (unconscious)
 * - Both legs are at 0 HP (cannot stand)
 * - Aggregate health is below 10%
 *
 * @param player - Player state to check
 * @returns Whether player is incapacitated
 *
 */
export function isPlayerIncapacitatedByBodyDamage(
  player: BodyPartDamageTarget
): boolean {
  if (!player.bodyPartHealth) {
    return false; // No body part system = use aggregate health only
  }

  return bodyPartHealthSystem.isIncapacitated(player.bodyPartHealth);
}

/**
 * Initialize body part health for a player.
 *
 * **Korean**: 플레이어 신체부위 체력 초기화
 *
 * Sets up body part health and max health for a player if not already present.
 * Uses the provided max health or defaults to 100 per part.
 *
 * @param player - Player state to initialize
 * @param maxHealthPerPart - Optional custom max health per part
 * @returns Player state with body part health initialized
 *
 */
export function initializeBodyPartHealthForPlayer<
  T extends BodyPartDamageTarget
>(player: T, maxHealthPerPart: number = 100): T {
  // Skip if already initialized
  if (player.bodyPartHealth && player.bodyPartMaxHealth) {
    return player;
  }

  const bodyPartHealth =
    bodyPartHealthSystem.createDefaultBodyPartHealth(maxHealthPerPart);
  const bodyPartMaxHealth =
    bodyPartHealthSystem.createDefaultMaxHealth(maxHealthPerPart);

  return {
    ...player,
    bodyPartHealth,
    bodyPartMaxHealth,
    health: bodyPartHealthSystem.calculateAggregateHealth(bodyPartHealth),
  };
}

/**
 * Heal body parts proportionally based on total healing amount.
 *
 * **Korean**: 신체부위 비례 치유
 *
 * Distributes healing across all damaged body parts proportionally to
 * their damage level. Most damaged parts receive more healing.
 *
 * @param player - Player state to heal
 * @param totalHealAmount - Total healing to distribute
 * @returns Updated player state with healing applied
 *
 */
export function healBodyPartsProportionally<T extends BodyPartDamageTarget>(
  player: T,
  totalHealAmount: number
): T {
  if (!player.bodyPartHealth || !player.bodyPartMaxHealth) {
    return player; // No body part system active
  }

  const bodyPartHealth = player.bodyPartHealth;
  const bodyPartMaxHealth = player.bodyPartMaxHealth;

  // Calculate total missing health across all parts
  const missingHealth = (Object.keys(bodyPartHealth) as BodyPart[]).reduce(
    (sum, part) => {
      return sum + (bodyPartMaxHealth[part] - bodyPartHealth[part]);
    },
    0
  );

  // If no damage, return unchanged
  if (missingHealth <= 0) {
    return player;
  }

  // Heal each part proportionally to its damage
  let updatedHealth = { ...bodyPartHealth };

  (Object.keys(bodyPartHealth) as BodyPart[]).forEach((part) => {
    const partMissingHealth = bodyPartMaxHealth[part] - bodyPartHealth[part];
    if (partMissingHealth > 0) {
      const proportion = partMissingHealth / missingHealth;
      const healForThisPart = totalHealAmount * proportion;
      updatedHealth = bodyPartHealthSystem.healBodyPart(
        updatedHealth,
        part,
        healForThisPart,
        bodyPartMaxHealth
      );
    }
  });

  // Calculate new aggregate health
  const newAggregateHealth =
    bodyPartHealthSystem.calculateAggregateHealth(updatedHealth);

  return {
    ...player,
    bodyPartHealth: updatedHealth,
    health: newAggregateHealth,
  };
}
