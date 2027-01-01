/**
 * Player state utilities and helper functions
 */

import { getArchetypePhysicalAttributes } from "../data/archetypePhysicalAttributes";
import { PLAYER_ARCHETYPES_DATA, PlayerState } from "../systems";
import {
  BodyPart,
  BodyPartHealth,
  BodyPartMaxHealth,
} from "../systems/bodypart/types";
import { PlayerArchetype, Position } from "../types";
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
  if (!archetypeData) {
    // Fail fast with a readable message instead of a cryptic
    // "Cannot read properties of undefined" deep inside player creation.
    throw new Error(
      `createPlayerFromArchetype: unknown archetype "${String(archetype)}". ` +
        `Valid archetypes: ${Object.keys(PLAYER_ARCHETYPES_DATA).join(", ")}`,
    );
  }
  if (!Number.isInteger(playerIndex) || playerIndex < 0) {
    throw new RangeError(
      `createPlayerFromArchetype: playerIndex must be a non-negative integer, got ${String(playerIndex)}`,
    );
  }

  const basePosition: Position = position ? { ...position } : {
    x: playerIndex === 0 ? 300 : 500,
    y: 400,
  };

  return {
    id: `player_${playerIndex + 1}`,
    name: archetypeData.name,
    archetype,

    // Physical attributes loaded from archetype defaults.
    // Copy the shared archetype profile: handing out the singleton would
    // let any system mutating player.physicalAttributes corrupt every
    // future player of this archetype.
    physicalAttributes: { ...getArchetypePhysicalAttributes(archetype) },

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
    misses: 0,
    criticalHits: 0,
    perfectStrikes: 0,
    vitalPointHits: 0,
    techniquesUsed: [],
    comboCount: 0,
    maxCombo: 0,
    combosExecuted: 0,
    perfectBlocks: 0,
  };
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
  const archetypeId =
    typeof archetype === "string" ? archetype.toLowerCase() : "";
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
      textureKey: typeof archetype === "string" ? archetype : "unknown",
    };
  }

  return asset;
}

