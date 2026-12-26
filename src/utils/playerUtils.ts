/**
 * Player state utilities and helper functions
 */

import { getArchetypePhysicalAttributes } from "../data/archetypePhysicalAttributes";
import { PLAYER_ARCHETYPES_DATA, PlayerState, StatusEffect } from "../systems";
import {
  calculateAngleToTarget,
  createDefaultBodyFacing,
} from "../systems/animation";
import type { BodyFacing } from "../systems/animation/core/types";
import {
  BodyPart,
  BodyPartHealth,
  BodyPartMaxHealth,
} from "../systems/bodypart/types";
import { PlayerArchetype, Position, TrigramStance } from "../types";
import { CombatState } from "../types/common";
import { ARCHETYPE_ASSETS } from "../types/constants";

/**
 * Default body part health values (100 HP each)
 * @korean 기본 신체부위 체력
 */
const DEFAULT_BODY_PART_HEALTH: BodyPartHealth = {
  [BodyPart.HEAD]: 100,
  [BodyPart.NECK]: 100,
  [BodyPart.TORSO_UPPER]: 100,
  [BodyPart.TORSO_LOWER]: 100,
  [BodyPart.ARM_LEFT]: 100,
  [BodyPart.ARM_RIGHT]: 100,
  [BodyPart.LEG_LEFT]: 100,
  [BodyPart.LEG_RIGHT]: 100,
};

/**
 * Default body part max health values
 * @korean 기본 신체부위 최대체력
 */
const DEFAULT_BODY_PART_MAX_HEALTH: BodyPartMaxHealth = {
  [BodyPart.HEAD]: 100,
  [BodyPart.NECK]: 100,
  [BodyPart.TORSO_UPPER]: 100,
  [BodyPart.TORSO_LOWER]: 100,
  [BodyPart.ARM_LEFT]: 100,
  [BodyPart.ARM_RIGHT]: 100,
  [BodyPart.LEG_LEFT]: 100,
  [BodyPart.LEG_RIGHT]: 100,
};

/**
 * Create a complete PlayerState, optionally with a position in the caller's coordinate system.
 */
export function createPlayerFromArchetype(
  archetype: PlayerArchetype,
  playerIndex: number,
  position?: Position,
): PlayerState {
  const archetypeData = PLAYER_ARCHETYPES_DATA[archetype];

  const basePosition: Position = position ? { ...position } : {
    x: playerIndex === 0 ? 300 : 500,
    y: 400,
  };

  return {
    id: `player_${playerIndex + 1}`,
    name: archetypeData.name,
    archetype,

    // Physical attributes loaded from archetype defaults
    physicalAttributes: getArchetypePhysicalAttributes(archetype),

    // Combat stats
    health: archetypeData.baseHealth,
    maxHealth: archetypeData.baseHealth,
    bodyPartHealth: { ...DEFAULT_BODY_PART_HEALTH },
    bodyPartMaxHealth: { ...DEFAULT_BODY_PART_MAX_HEALTH },
    ki: archetypeData.baseKi,
    maxKi: archetypeData.baseKi,
    stamina: archetypeData.baseStamina,
    maxStamina: archetypeData.baseStamina,
    energy: 100,
    maxEnergy: 100,

    // Combat attributes
    attackPower: archetypeData.stats.attackPower,
    defense: archetypeData.stats.defense,
    speed: archetypeData.stats.speed,
    technique: archetypeData.stats.technique,
    pain: 0,
    consciousness: 100,
    balance: 100,
    momentum: 0,

    // Combat state
    currentStance: archetypeData.coreStance,
    combatState: CombatState.IDLE,
    position: basePosition,
    // Default to orthodox/southpaw stance
    // Player 1 starts orthodox, Player 2 starts southpaw for facing each other
    stanceSide: playerIndex === 0 ? "orthodox" : "southpaw",
    isBlocking: false,
    isStunned: false,
    isCountering: false,
    lastActionTime: 0,
    recoveryTime: 0,
    lastStanceChangeTime: 0,
    transitionState: undefined,
    stanceChangeHistory: [],
    rapidChangePenaltyEnd: undefined,
    currentTechnique: null,
    currentTechniqueStartedAt: 0,

    // Status and effects
    statusEffects: [],
    activeEffects: [],

    // Vital points state
    vitalPoints: [],

    // Match statistics
    totalDamageReceived: 0,
    totalDamageDealt: 0,
    hitsTaken: 0,
    hitsLanded: 0,
    perfectStrikes: 0,
    vitalPointHits: 0,
    comboCount: 0,
    maxCombo: 0,
    combosExecuted: 0,
    perfectBlocks: 0,
  };
}

/**
 * Update player state with partial updates
 */
export function updatePlayerState(
  player: PlayerState,
  updates: Partial<PlayerState>,
): PlayerState {
  return {
    ...player,
    ...updates,
    // Ensure vital constraints
    health: Math.max(
      0,
      Math.min(updates.health ?? player.health, player.maxHealth),
    ),
    ki: Math.max(0, Math.min(updates.ki ?? player.ki, player.maxKi)),
    stamina: Math.max(
      0,
      Math.min(updates.stamina ?? player.stamina, player.maxStamina),
    ),
    consciousness: Math.max(
      0,
      Math.min(updates.consciousness ?? player.consciousness, 100),
    ),
    balance: Math.max(0, Math.min(updates.balance ?? player.balance, 100)),
  };
}

/**
 * Apply damage to player
 */
export function applyDamage(
  player: PlayerState,
  damage: number,
  _damageType?: string, // Fix: Add underscore for unused parameter
): PlayerState {
  const newHealth = Math.max(0, player.health - damage);
  const isKnockedOut = newHealth <= 0;

  return updatePlayerState(player, {
    health: newHealth,
    totalDamageReceived: player.totalDamageReceived + damage,
    hitsTaken: player.hitsTaken + 1,
    combatState: isKnockedOut ? CombatState.STUNNED : player.combatState,
    consciousness: isKnockedOut ? 0 : player.consciousness,
  });
}

/**
 * Apply status effect to player
 */
export function applyStatusEffect(
  player: PlayerState,
  effect: StatusEffect,
): PlayerState {
  const existingEffectIndex = player.statusEffects.findIndex(
    (e) => e.type === effect.type && !e.stackable,
  );

  let newEffects: StatusEffect[];
  if (existingEffectIndex >= 0 && !effect.stackable) {
    // Replace existing non-stackable effect
    newEffects = [...player.statusEffects];
    newEffects[existingEffectIndex] = effect;
  } else {
    // Add new effect
    newEffects = [...player.statusEffects, effect];
  }

  return updatePlayerState(player, {
    statusEffects: newEffects,
    activeEffects: [...player.activeEffects, effect.type],
  });
}

/**
 * Get vital point by ID (fix return type)
 */
export function getVitalPointByOnPlayerId(
  player: PlayerState,
  vitalPointId: string,
): {
  readonly id: string;
  readonly isHit: boolean;
  readonly damage: number;
  readonly lastHitTime: number;
} | null {
  return player.vitalPoints.find((vp) => vp.id === vitalPointId) ?? null;
}

/**
 * Check if player can act
 */
export function canPlayerAct(player: PlayerState): boolean {
  if (player.health <= 0) return false;
  if (player.consciousness <= 0) return false;
  if (player.combatState === CombatState.STUNNED) return false;
  if (player.isStunned) return false;
  return true;
}

/**
 * Get player's current stance effectiveness against opponent
 */
export function getStanceEffectiveness(
  _playerStance: TrigramStance, // Fix: Add underscore to unused parameter
  _opponentStance: TrigramStance, // Fix: Add underscore to unused parameter
): number {
  // Basic implementation - could be enhanced with stance matrix
  return 1.0;
}

/**
 * Check if player has enough resources for action
 */
export function hasEnoughResources(
  player: PlayerState,
  kiCost: number,
  staminaCost: number,
): boolean {
  return player.ki >= kiCost && player.stamina >= staminaCost;
}

/**
 * Get player archetype bonuses
 */
export function getArchetypeBonuses(archetype: PlayerArchetype): {
  attackBonus: number;
  defenseBonus: number;
  speedBonus: number;
  techniqueBonus: number;
} {
  const data = PLAYER_ARCHETYPES_DATA[archetype];
  return {
    attackBonus: data.stats.attackPower * 0.1,
    defenseBonus: data.stats.defense * 0.1,
    speedBonus: data.stats.speed * 0.1,
    techniqueBonus: data.stats.technique * 0.1,
  };
}

/**
 * Calculate player's current combat effectiveness
 */
export function calculateCombatEffectiveness(player: PlayerState): number {
  const healthFactor = player.health / player.maxHealth;
  const staminaFactor = player.stamina / player.maxStamina;
  const consciousnessFactor = player.consciousness / 100;
  const balanceFactor = player.balance / 100;

  return (
    (healthFactor + staminaFactor + consciousnessFactor + balanceFactor) / 4
  );
}

/**
 * Remove expired status effects
 */
export function updateStatusEffects(
  player: PlayerState,
  currentTime: number,
): PlayerState {
  const activeEffects = player.statusEffects.filter(
    (effect) => effect.endTime > currentTime,
  );

  return updatePlayerState(player, {
    statusEffects: activeEffects,
    activeEffects: activeEffects.map((e) => e.type),
  });
}

/**
 * Reset player to starting state
 */
export function resetPlayerState(
  archetype: PlayerArchetype,
  playerIndex: number,
): PlayerState {
  return createPlayerFromArchetype(archetype, playerIndex);
}

/**
 * Get archetype asset paths (image, theme music, etc.)
 *
 * Note: PlayerArchetype enum values are already lowercase (e.g., MUSA = "musa"),
 * so the toLowerCase() call is defensive programming for type safety.
 */
export function getArchetypeAssets(archetype: PlayerArchetype): {
  readonly id: string;
  readonly image: string;
  readonly theme: string;
  readonly themeId: string;
  readonly name_korean: string;
  readonly name_english: string;
  readonly textureKey: string;
} {
  const archetypeId = archetype.toLowerCase();
  const asset = ARCHETYPE_ASSETS[archetypeId as keyof typeof ARCHETYPE_ASSETS];

  if (!asset) {
    console.warn(`No assets found for archetype: ${archetype}`);
    return {
      id: "unknown",
      image: "/assets/visual/logo/black-trigram-256.png",
      theme: "/assets/audio/music/intro_theme.mp3",
      themeId: "intro_theme",
      name_korean: "알 수 없음",
      name_english: "Unknown",
      textureKey: archetype,
    };
  }

  return asset;
}

/**
 * Initialize body facing for a player based on opponent position
 *
 * Calculates initial facing angle to point toward opponent.
 *
 * @param playerPosition - Player's position
 * @param opponentPosition - Opponent's position
 * @returns Initial BodyFacing state
 * @korean 몸향하기초기화
 *
 * @example
 * ```typescript
 * const player = {
 *   ...basePlayer,
 *   bodyFacing: initializeBodyFacing(
 *     { x: 300, y: 400 },
 *     { x: 500, y: 400 }
 *   ),
 * };
 * ```
 */
export function initializeBodyFacing(
  playerPosition: Position,
  opponentPosition: Position,
): BodyFacing {
  // Calculate initial angle to face opponent
  const initialAngle = calculateAngleToTarget(playerPosition, opponentPosition);

  return createDefaultBodyFacing(initialAngle);
}

/**
 * Toggle the player's stance side (orthodox ↔ southpaw)
 *
 * Switches between orthodox (left foot forward) and southpaw (right foot forward).
 * This is used when executing stance switches or certain techniques.
 *
 * @param player - Current player state
 * @returns Updated player state with toggled stance side
 * @korean 자세측면전환
 *
 * @example
 * ```typescript
 * // Switch from orthodox to southpaw
 * const newState = toggleStanceSide(player);
 * // newState.stanceSide === 'southpaw'
 * ```
 */
export function toggleStanceSide(player: PlayerState): PlayerState {
  const newStanceSide = player.stanceSide === "orthodox" ? "southpaw" : "orthodox";

  return {
    ...player,
    stanceSide: newStanceSide,
  };
}

/**
 * Get the lead foot from stance side, defaulting to orthodox if not set
 *
 * @param player - Player state
 * @returns Lead foot ('left' for orthodox, 'right' for southpaw)
 * @korean 자세측면에서선발발가져오기
 */
export function getPlayerLeadFoot(player: PlayerState): "left" | "right" {
  return player.stanceSide === "southpaw" ? "right" : "left"; // Default to orthodox
}

/**
 * Get the rear (power) foot for a player
 *
 * @param player - Player state
 * @returns Rear foot ('right' for orthodox, 'left' for southpaw)
 * @korean 후발발가져오기
 */
export function getPlayerRearFoot(player: PlayerState): "left" | "right" {
  return player.stanceSide === "southpaw" ? "left" : "right";
}
