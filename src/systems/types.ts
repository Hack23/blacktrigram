/**
 * Type definitions for the systems layer.
 *
 * Defines interfaces and data structures used across the combat,
 * animation, physics, and effect subsystems.
 *
 * @module systems/types
 * @category Game Systems
 */

// System imports from shared types - avoid circular dependencies
import { AudioSystemInterface } from "@/audio";
import type {
  EffectIntensity,
  EnvironmentalEffectType,
  HitEffectType,
  ParticleType,
} from "@/systems/effects";
import { KOREAN_COLORS } from "@/types";
import {
  KoreanText,
  PlayerArchetype,
  Position,
  TrigramStance,
} from "@/types/common";

export interface AnimationConfig {
  readonly name: string;
  readonly frames: readonly AnimationFrame[];
  readonly loop?: boolean;
  readonly speed?: number;
}

export interface CombatSystemConfig {
  readonly damageMultiplier: number;
  readonly criticalChance: number;
}

export interface TrigramSystemConfig {
  readonly transitionSpeed: number;
  readonly energyCost: number;
}

export interface AISystemConfig {
  readonly difficulty: "easy" | "medium" | "hard" | "expert";
  readonly reactionTime: number;
}

export interface VitalPointSystemConfig {
  readonly precisionRequired: number;
  readonly damageMultipliers: Record<string, number>;
  readonly effectDurations: Record<string, number>;
}

// Deprecated placeholder type - use unknown for generic texture representation

type Texture = unknown;

// Vital point effect
// Player archetype data
export interface PlayerArchetypeData {
  readonly id: string;
  readonly name: KoreanText;
  readonly description: KoreanText;
  readonly baseHealth: number;
  readonly baseKi: number;
  readonly baseStamina: number;
  readonly coreStance: TrigramStance;
  readonly theme: {
    primary: number;
    secondary: number;
  };
  readonly colors: {
    primary: number;
    secondary: number;
  };
  readonly stats: {
    attackPower: number;
    defense: number;
    speed: number;
    technique: number;
  };
  readonly favoredStances: readonly TrigramStance[];
  readonly specialAbilities: readonly string[];
  readonly philosophy: KoreanText;
}

export interface AnimationState {
  readonly currentAnimationName?: string;
  readonly currentFrameIndex: number;
  readonly isPlaying: boolean;
  readonly elapsedTimeInFrame: number;
}

export interface CollisionData {
  readonly entityA: EntityId;
  readonly entityB: EntityId;
  readonly normal: Velocity;
  readonly penetration: number;
}

export interface PhysicsEntityConfig {
  readonly position: Position;
  readonly velocity?: Velocity;
  readonly mass?: number;
  readonly friction?: number;
  readonly restitution?: number;
  readonly shape:
    | { type: "circle"; radius: number }
    | { type: "rectangle"; width: number; height: number };
  readonly isStatic?: boolean;
}

export interface PhysicsEntityState {
  readonly position: Position;
  readonly velocity: Velocity;
  readonly acceleration?: Velocity;
  readonly angularVelocity?: number;
}

// @deprecated Use Three.js rendering instead
export interface RenderableConfig {
  readonly zOrder?: number;
  readonly visible?: boolean;
  readonly alpha?: number;
  readonly parent?: EntityId | "stage";
}

export interface StatusEffect {
  readonly id: string;
  readonly type: string;
  readonly intensity: EffectIntensity;
  readonly duration: number;
  readonly description: KoreanText;
  readonly stackable: boolean;
  readonly source: string;
  readonly startTime: number;
  readonly endTime: number;
}

export interface HitEffect {
  readonly id: string;
  readonly type: HitEffectType;
  readonly attackerId: string;
  readonly defenderId: string;
  readonly timestamp: number;
  readonly duration: number;
  readonly position?: Position;
  readonly velocity?: { x: number; y: number };
  readonly color?: number;
  readonly size?: number;
  readonly alpha?: number;
  readonly lifespan?: number;
  readonly text?: string | KoreanText;
  readonly damageAmount?: number;
  readonly vitalPointId?: string;
  readonly statusEffect?: StatusEffect;
  readonly yOffset?: number;
  readonly intensity: number;
  readonly startTime: number;
}

export interface ParticleEffect {
  readonly id: string;
  readonly type: ParticleType;
  readonly position: Position;
  readonly velocity: { x: number; y: number };
  readonly acceleration?: { x: number; y: number };
  readonly color: number;
  readonly size: number;
  readonly lifetime: number;
  readonly fadeOut?: boolean;
  readonly gravity?: number;
}

export interface EnvironmentalEffect {
  readonly id: string;
  readonly type: EnvironmentalEffectType;
  readonly affectedArea: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly effects: {
    readonly visibilityModifier?: number;
    readonly accuracyModifier?: number;
    readonly movementModifier?: number;
    readonly damageModifier?: number;
  };
  readonly duration: number;
}

export interface VisualEffect {
  readonly id: string;
  readonly type: string;
  readonly duration: number;
  readonly intensity: number;
  readonly position?: Position;
  readonly color?: number;
}

export interface EffectSystem {
  readonly effects: readonly VisualEffect[];
  readonly addEffect: (effect: VisualEffect) => void;
  readonly removeEffect: (id: string) => void;
  readonly updateEffects: (deltaTime: number) => void;
}

export interface DisplayHitEffect extends HitEffect {
  readonly opacity: number;
  readonly scale: number;
  readonly startTime: number;
  readonly displayAlpha: number;
  readonly displayY: number;
  readonly displaySize: number;
}

export interface InputSystemInterface {
  registerAction: (action: string, callback: () => void) => void;
  unregisterAction: (action: string) => void;
  clearActions: () => void;
  isActionActive: (action: string) => boolean;
}

export interface AnimationSystemInterface {
  playAnimation: (entityId: EntityId, animationName: string) => void;
  stopAnimation: (entityId: EntityId, animationName?: string) => void;
  getCurrentFrame: (entityId: EntityId) => AnimationFrame | undefined;
  addAnimation: (config: AnimationConfig) => void;
  getAnimationState: (entityId: EntityId) => AnimationState | undefined;
}

export interface PhysicsSystemInterface {
  addEntity: (entityId: EntityId, config: PhysicsEntityConfig) => void;
  removeEntity: (entityId: EntityId) => void;
  update: (deltaTime: number) => void;
  getEntityState: (entityId: EntityId) => PhysicsEntityState | undefined;
  checkCollision: (
    entityIdA: EntityId,
    entityIdB: EntityId,
  ) => CollisionData | null;
  applyForce: (entityId: EntityId, force: Velocity) => void;
}

// @deprecated Use Three.js rendering instead
export interface RenderingSystemInterface {
  addRenderable: (entityId: EntityId, config: RenderableConfig) => void;
  removeRenderable: (entityId: EntityId) => void;
  updateRenderable: (
    entityId: EntityId,
    updates: Partial<RenderableConfig>,
  ) => void;
  render: () => void;
}

export interface SystemEvent {
  readonly type: string;
  readonly timestamp: number;
  readonly source: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Event data varies by event type
  readonly data: Record<string, any>;
}

export interface EventBusInterface {
  publish: (event: SystemEvent) => void;
  subscribe: (
    eventType: string,
    callback: (event: SystemEvent) => void,
  ) => void;
  unsubscribe: (
    eventType: string,
    callback: (event: SystemEvent) => void,
  ) => void;
}

// Define system interfaces without importing (to avoid circular deps)
// These interfaces use `any` to avoid circular dependency issues between
// systems (combat, vital point, trigram) that reference each other's types.
// Proper typing would require extracting shared types to a separate module.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface CombatSystemInterface {
  calculateDamage: (
    technique: any,
    attacker: any,
    defender: any,
    hitResult: any,
  ) => {
    baseDamage: number;
    modifierDamage: number;
    totalDamage: number;
    effectsApplied: readonly StatusEffect[];
    finalDefenderState?: any;
  };
  resolveAttack: (
    attacker: any,
    defender: any,
    technique: any,
    targetedVitalPointId?: string,
  ) => any;
  applyCombatResult: (
    result: any,
    attacker: any,
    defender: any,
  ) => { updatedAttacker: any; updatedDefender: any };
  getAvailableTechniques: (player: any) => readonly any[];
}

export interface VitalPointSystemInterface {
  processHit: (
    targetPosition: Position,
    technique: any,
    baseDamage: number,
    attackerArchetype: any,
    targetDimensions: { width: number; height: number },
    targetedVitalPointId?: string | null,
  ) => any;
  calculateHit: (
    technique: any,
    targetVitalPointId: string | null,
    accuracyRoll: number,
    attackerPosition: Position,
    defenderPosition: Position,
    defenderStance: any,
  ) => any;
  applyVitalPointEffects: (
    player: any,
    vitalPoint: any,
    intensityMultiplier?: number,
  ) => any;
}

export interface TrigramSystemInterface {
  getTechniqueForStance: (stance: any, archetype?: any) => any | undefined;
  calculateStanceEffectiveness: (
    attackerStance: any,
    defenderStance: any,
    technique?: any,
  ) => number;
  isValidTransition: (from: any, to: any) => boolean;
  getTransitionCost: (
    from: any,
    to: any,
    player?: any,
  ) => { ki: number; stamina: number; timeMs: number };
  recommendStance: (player: any, opponent?: any) => any;
}

export interface GameSystemManager {
  readonly combatSystem: CombatSystemInterface;
  readonly vitalPointSystem: VitalPointSystemInterface;
  readonly trigramSystem: TrigramSystemInterface;
  readonly inputSystem: InputSystemInterface;
  readonly audioSystem: AudioSystemInterface;
  readonly animationSystem?: AnimationSystemInterface;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  readonly physicsSystem?: PhysicsSystemInterface;
  readonly renderingSystem?: RenderingSystemInterface;
  readonly eventBus: EventBusInterface;
  initializeAll: () => Promise<void>;
  updateAll: (deltaTime: number) => void;
}

export interface SystemConfig {
  readonly debugMode?: boolean;
  readonly performanceMonitoring?: boolean;
}

export interface GameSystemState {
  readonly combat: CombatSystemConfig;
  readonly trigram: TrigramSystemConfig;
  readonly vitalPoint: VitalPointSystemConfig;
  readonly ai: AISystemConfig;
}

export interface SystemPerformance {
  readonly fps: number;
  readonly memoryUsage: number;
  readonly renderTime: number;
  readonly updateTime: number;
}

// Fix: Add missing type definitions
export type Timestamp = number;
export type EntityId = string;
export interface Velocity {
  readonly x: number;
  readonly y: number;
}

// Configuration for the VitalPointSystem
// Result from VitalPointSystem's hit calculation - unified with anatomy.ts version
// Combat system interface
// Vital point system interface
// Trigram system interface
// Input system interface
// Gamepad state
export interface GamepadState {
  readonly id: string;
  readonly axes: readonly number[];
  readonly buttons: readonly { pressed: boolean; value: number }[];
}

// Three.js uses built-in animation systems
// @deprecated Use Three.js animation system instead
export interface AnimationFrame {
  readonly texture: Texture;
  readonly duration: number;
}

// @deprecated Use Three.js animation system instead
export interface AnimationState {
  readonly currentAnimationName?: string;
  readonly currentFrameIndex: number;
  readonly isPlaying: boolean;
  readonly elapsedTimeInFrame: number;
}

// Physics system interface
// Physics entity configuration
export interface PhysicsEntityConfig {
  readonly position: Position;
  readonly velocity?: Velocity;
  readonly mass?: number;
  readonly friction?: number;
  readonly restitution?: number; // Bounciness
  readonly shape:
    | { type: "circle"; radius: number }
    | { type: "rectangle"; width: number; height: number };
  readonly isStatic?: boolean; // Cannot be moved by forces // Added
}

// Added PhysicsEntityState and CollisionData for PhysicsSystemInterface
export interface PhysicsEntityState {
  readonly position: Position;
  readonly velocity: Velocity;
  readonly acceleration?: Velocity;
  readonly angularVelocity?: number;
}

export interface CollisionData {
  readonly entityA: EntityId;
  readonly entityB: EntityId;
  readonly normal: Velocity; // Collision normal vector
  readonly penetration: number; // How much they are overlapping
}

// Rendering system interface (deprecated - use Three.js rendering)

// Game system manager
// System event base type
// Event bus interface for system communication
// General system configuration
// System-specific types for Korean martial arts combat

// Combat system interfaces
export interface CombatSystemConfig {
  readonly damageMultiplier: number;
  readonly criticalChance: number;
  readonly blockEffectiveness: number;
  readonly staminaDrainRate: number;
}

// Trigram system interfaces
export interface TrigramSystemConfig {
  readonly transitionSpeed: number;
  readonly energyCost: number;
  readonly effectivenessMatrix: Record<
    TrigramStance,
    Record<TrigramStance, number>
  >;
}

// Vital point system interfaces
// AI system interfaces
export interface AISystemConfig {
  readonly difficulty: "easy" | "medium" | "hard" | "expert";
  readonly reactionTime: number;
  readonly aggressiveness: number;
  readonly adaptability: number;
}

// Player archetype data
export const PLAYER_ARCHETYPES_DATA: Record<
  PlayerArchetype,
  PlayerArchetypeData
> = {
  [PlayerArchetype.MUSA]: {
    id: "musa",
    name: { korean: "무사 (Musa)", english: "Traditional Warrior" },
    description: {
      korean: "전통 무사의 길",
      english: "Path of the traditional warrior",
    },
    baseHealth: 120,
    baseKi: 100,
    baseStamina: 110,
    coreStance: TrigramStance.GEON,
    theme: {
      primary: KOREAN_COLORS.TRIGRAM_GEON_PRIMARY,
      secondary: KOREAN_COLORS.KOREAN_RED,
    },
    colors: {
      primary: KOREAN_COLORS.TRIGRAM_GEON_PRIMARY,
      secondary: KOREAN_COLORS.KOREAN_RED,
    },
    stats: {
      attackPower: 85,
      defense: 90,
      speed: 70,
      technique: 80,
    },
    favoredStances: [TrigramStance.GEON, TrigramStance.GAN],
    specialAbilities: ["Honor Strike", "Defensive Mastery"],
    philosophy: {
      korean: "명예와 정의의 길",
      english: "The way of honor and justice",
    },
  },

  [PlayerArchetype.AMSALJA]: {
    id: "amsalja",
    name: { korean: "암살자 (Amsalja)", english: "Shadow Assassin" },
    description: {
      korean: "그림자 속의 효율성",
      english: "Efficiency from the shadows",
    },
    baseHealth: 80,
    baseKi: 120,
    baseStamina: 100,
    coreStance: TrigramStance.SON,
    theme: {
      primary: KOREAN_COLORS.TRIGRAM_SON_PRIMARY,
      secondary: KOREAN_COLORS.UI_BACKGROUND_DARK,
    },
    colors: {
      primary: KOREAN_COLORS.TRIGRAM_SON_PRIMARY,
      secondary: KOREAN_COLORS.UI_BACKGROUND_DARK,
    },
    stats: {
      attackPower: 95,
      defense: 60,
      speed: 95,
      technique: 90,
    },
    favoredStances: [TrigramStance.SON, TrigramStance.GAM],
    specialAbilities: ["Shadow Strike", "Vital Point Mastery"],
    philosophy: {
      korean: "침묵과 정확성의 도",
      english: "The way of silence and precision",
    },
  },

  [PlayerArchetype.HACKER]: {
    id: "hacker",
    name: { korean: "해커 (Hacker)", english: "Cyber Warrior" },
    description: {
      korean: "정보를 통한 힘",
      english: "Power through information",
    },
    baseHealth: 90,
    baseKi: 130,
    baseStamina: 80,
    coreStance: TrigramStance.LI,
    theme: {
      primary: KOREAN_COLORS.PRIMARY_CYAN,
      secondary: KOREAN_COLORS.TRIGRAM_LI_PRIMARY,
    },
    colors: {
      primary: KOREAN_COLORS.PRIMARY_CYAN,
      secondary: KOREAN_COLORS.TRIGRAM_LI_PRIMARY,
    },
    stats: {
      attackPower: 75,
      defense: 70,
      speed: 85,
      technique: 95,
    },
    favoredStances: [TrigramStance.LI, TrigramStance.JIN],
    specialAbilities: ["System Override", "Digital Precision"],
    philosophy: {
      korean: "지식과 기술의 융합",
      english: "The fusion of knowledge and technology",
    },
  },

  [PlayerArchetype.JEONGBO_YOWON]: {
    id: "jeongbo_yowon",
    name: {
      korean: "정보요원 (Jeongbo Yowon)",
      english: "Intelligence Operative",
    },
    description: {
      korean: "관찰을 통한 지식",
      english: "Knowledge through observation",
    },
    baseHealth: 100,
    baseKi: 110,
    baseStamina: 100,
    coreStance: TrigramStance.TAE,
    theme: {
      primary: KOREAN_COLORS.TRIGRAM_TAE_PRIMARY,
      secondary: KOREAN_COLORS.UI_STEEL_GRAY,
    },
    colors: {
      primary: KOREAN_COLORS.TRIGRAM_TAE_PRIMARY,
      secondary: KOREAN_COLORS.UI_STEEL_GRAY,
    },
    stats: {
      attackPower: 80,
      defense: 85,
      speed: 80,
      technique: 85,
    },
    favoredStances: [TrigramStance.TAE, TrigramStance.GAN],
    specialAbilities: ["Intel Gathering", "Adaptive Combat"],
    philosophy: {
      korean: "적응과 전략의 예술",
      english: "The art of adaptation and strategy",
    },
  },

  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    id: "jojik_pokryeokbae",
    name: {
      korean: "조직폭력배 (Jojik Pokryeokbae)",
      english: "Organized Crime",
    },
    description: {
      korean: "무자비함을 통한 생존",
      english: "Survival through ruthlessness",
    },
    baseHealth: 110,
    baseKi: 90,
    baseStamina: 120,
    coreStance: TrigramStance.JIN,
    theme: {
      primary: KOREAN_COLORS.TRIGRAM_JIN_PRIMARY,
      secondary: KOREAN_COLORS.NEGATIVE_RED,
    },
    colors: {
      primary: KOREAN_COLORS.TRIGRAM_JIN_PRIMARY,
      secondary: KOREAN_COLORS.NEGATIVE_RED,
    },
    stats: {
      attackPower: 90,
      defense: 75,
      speed: 75,
      technique: 70,
    },
    favoredStances: [TrigramStance.JIN, TrigramStance.GON],
    specialAbilities: ["Brutal Force", "Street Fighting"],
    philosophy: {
      korean: "강함과 의지의 길",
      english: "The way of strength and will",
    },
  },
} as const;

// Base player stats

// Combat configuration

// Enhanced damage calculation constants

// Combat system constants for Korean martial arts


// Combat controls mapping - Enhanced with realistic combat focus
export const COMBAT_CONTROLS = {
  // Trigram stance system (1-8 keys) with authentic Korean martial arts techniques
  stanceControls: {
    "1": {
      stance: "geon" as TrigramStance,
      korean: "건",
      english: "Heaven",
      symbol: "☰",
      technique: {
        korean: "천둥벽력",
        english: "Thunder Strike",
      },
      combatFocus: {
        korean: "골격타격",
        english: "Bone-striking force",
      },
      combatEffects: {
        korean: "골절, 구조적 손상",
        english: "Fractures, structural damage",
      },
      description: {
        korean: "하늘의 힘으로 적의 뼈를 부수는 강력한 타격",
        english:
          "Powerful strikes that shatter enemy bones with heaven's force",
      },
    },
    "2": {
      stance: "tae" as TrigramStance,
      korean: "태",
      english: "Lake",
      symbol: "☱",
      technique: {
        korean: "유수연타",
        english: "Flowing Strike",
      },
      combatFocus: {
        korean: "관절조작",
        english: "Joint manipulation",
      },
      combatEffects: {
        korean: "탈구, 이동력 상실",
        english: "Dislocations, mobility loss",
      },
      description: {
        korean: "호수처럼 부드럽게 흘러 관절을 조작하는 기법",
        english: "Techniques that flow like water to manipulate joints",
      },
    },
    "3": {
      stance: "li" as TrigramStance,
      korean: "리",
      english: "Fire",
      symbol: "☲",
      technique: {
        korean: "화염지창",
        english: "Fire Spear",
      },
      combatFocus: {
        korean: "정밀신경타격",
        english: "Precise nerve strikes",
      },
      combatEffects: {
        korean: "일시마비, 감각상실",
        english: "Temporary paralysis, numbness",
      },
      description: {
        korean: "불꽃같은 정확성으로 신경계를 공격하는 치명적 기법",
        english:
          "Deadly techniques targeting the nervous system with fire-like precision",
      },
    },
    "4": {
      stance: "jin" as TrigramStance,
      korean: "진",
      english: "Thunder",
      symbol: "☳",
      technique: {
        korean: "벽력일섬",
        english: "Lightning Strike",
      },
      combatFocus: {
        korean: "기절기법",
        english: "Stunning techniques",
      },
      combatEffects: {
        korean: "방향감각상실, 의식잃음",
        english: "Disorientation, knockouts",
      },
      description: {
        korean: "번개처럼 빠른 충격으로 적의 의식을 차단",
        english: "Lightning-fast shocks that disrupt enemy consciousness",
      },
    },
    "5": {
      stance: "son" as TrigramStance,
      korean: "손",
      english: "Wind",
      symbol: "☴",
      technique: {
        korean: "선풍연격",
        english: "Whirlwind Combo",
      },
      combatFocus: {
        korean: "지속압박",
        english: "Continuous pressure",
      },
      combatEffects: {
        korean: "점진적 무력화",
        english: "Gradual incapacitation",
      },
      description: {
        korean: "바람처럼 끊임없는 연타로 적을 서서히 무력화",
        english:
          "Relentless wind-like strikes that gradually overwhelm the enemy",
      },
    },
    "6": {
      stance: "gam" as TrigramStance,
      korean: "감",
      english: "Water",
      symbol: "☵",
      technique: {
        korean: "수류반격",
        english: "Water Counter",
      },
      combatFocus: {
        korean: "혈류차단",
        english: "Blood flow restriction",
      },
      combatEffects: {
        korean: "순환장애",
        english: "Circulation disruption",
      },
      description: {
        korean: "물의 흐름을 끊듯 혈액순환을 차단하는 위험한 기법",
        english:
          "Dangerous techniques that disrupt blood circulation like stopping water flow",
      },
    },
    "7": {
      stance: "gan" as TrigramStance,
      korean: "간",
      english: "Mountain",
      symbol: "☶",
      technique: {
        korean: "반석방어",
        english: "Mountain Defense",
      },
      combatFocus: {
        korean: "방어반격",
        english: "Defensive counters",
      },
      combatEffects: {
        korean: "반격, 차단",
        english: "Counter-attacks, blocks",
      },
      description: {
        korean: "산처럼 견고한 방어에서 나오는 강력한 반격",
        english: "Powerful counters emerging from mountain-solid defense",
      },
    },
    "8": {
      stance: "gon" as TrigramStance,
      korean: "곤",
      english: "Earth",
      symbol: "☷",
      technique: {
        korean: "대지포옹",
        english: "Earth's Embrace",
      },
      combatFocus: {
        korean: "지면기법",
        english: "Ground techniques",
      },
      combatEffects: {
        korean: "투척, 넘어뜨리기",
        english: "Throws, takedowns",
      },
      description: {
        korean: "대지의 힘으로 적을 땅에 내동댕이치는 투척술",
        english:
          "Throwing techniques that slam enemies to the ground with earth's power",
      },
    },
  },

  // Movement controls with combat context
  movement: {
    WASD: {
      korean: "전술적 이동과 발놀림",
      english: "Tactical positioning and footwork",
    },
    ArrowKeys: {
      korean: "대체 이동 시스템",
      english: "Alternative movement system",
    },
  },

  // Combat actions matching DEFAULT_BINDINGS / unified input router
  combat: {
    SPACE: {
      korean: "현재 자세의 첫 기법 실행",
      english: "Execute first technique of current stance",
    },
    B: {
      korean: "방어 자세/차단 위치",
      english: "Defensive guard/block position",
    },
    V: {
      korean: "급소 표시 전환",
      english: "Toggle vital points overlay",
    },
    H: {
      korean: "발 바꿈 (앞발 전환)",
      english: "Switch lead foot",
    },
  },

  // System controls matching DEFAULT_BINDINGS / unified input router
  system: {
    ESC: {
      korean: "일시정지 메뉴",
      english: "Pause menu",
    },
    F1: {
      korean: "조작법 힌트 전환",
      english: "Toggle control hints",
    },
    M: {
      korean: "일시정지 메뉴",
      english: "Pause menu",
    },
  },
} as const;

// Damage types

// Combat phases

// Combat audio mapping

// Combat state transitions

// Training-specific combat constants

// Combat state transitions for training mode

// Technique execution results

// Combat effectiveness modifiers

// Combat resource costs

// Hit detection constants

// Status effect durations

export interface CombatControlsConfig {
  readonly stanceControls: Record<
    string,
    { stance: string; korean: string; technique: string }
  >;
  readonly movement: Record<string, string>;
  readonly combat: Record<string, string>;
  readonly system: Record<string, string>;
}

// Key mapping for easier lookup

/**
 * Get the stance associated with a given key.
 *
 * @param key - The key to lookup.
 * @returns The corresponding stance, or null if not found.

export interface CombatControlsConfig {
  readonly stanceControls: Record<
    string,
    { stance: string; korean: string; technique: string }
  >;
  readonly movement: Record<string, string>;
  readonly combat: Record<string, string>;
  readonly system: Record<string, string>;
}

// Input handling types
export interface InputEvent {
  readonly type: "keydown" | "keyup" | "pointerdown" | "pointerup";
  readonly key?: string;
  readonly position?: { x: number; y: number };
  readonly timestamp: number;
}

export interface CombatInput {
  readonly player: number;
  readonly action: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Combat input data varies by action type
  readonly data?: any;
}

// Gesture types
export interface Gesture {
  readonly type: "tap" | "hold" | "swipe" | "combo";
  readonly duration?: number;
  readonly direction?: "up" | "down" | "left" | "right";
  readonly sequence?: string[];
}


/**
 * Core game configuration constants for Black Trigram
 */

// Game configuration
const GAME_CONFIG = {
  // Canvas dimensions
  CANVAS_WIDTH: 1200,
  CANVAS_HEIGHT: 800,
  TARGET_FPS: 60,
  MIN_FPS: 30,

  // Combat settings
  ROUND_DURATION: 180, // seconds
  MAX_ROUNDS: 3,
  KO_THRESHOLD: 0,

  // Player settings
  BASE_HEALTH: 100,
  BASE_KI: 100,
  BASE_STAMINA: 100,

  // Player positions
  PLAYER_START_POS_X_1: 300,
  PLAYER_START_POS_X_2: 900,
  PLAYER_START_POS_Y: 400,

  // Physics
  GRAVITY: 9.8,
  FRICTION: 0.85,

  // UI settings
  UI_PADDING: 20,
  BUTTON_HEIGHT: 50,

  // Audio settings
  MASTER_VOLUME: 1.0,
  MUSIC_VOLUME: 0.7,
  SFX_VOLUME: 0.8,

  // Debug settings
  DEBUG_MODE: false,
  SHOW_HITBOXES: false,
  SHOW_VITAL_POINTS: false,
} as const;

// Add missing player colors

// Difficulty settings

// Game phases

// Game version and metadata

// Performance thresholds

// Combat timing constants

// Damage calculation constants

// Animation timings

// UI Layout constants

// Audio volume defaults

// Calculated constants based on GAME_CONFIG

// Player distance calculations
const PLAYER_DISTANCE =
  GAME_CONFIG.PLAYER_START_POS_X_2 - GAME_CONFIG.PLAYER_START_POS_X_1;

// Combat ranges
export const COMBAT_RANGES = {
  MELEE_RANGE: 80,
  CLOSE_RANGE: 120,
  MEDIUM_RANGE: 200,
  LONG_RANGE: 300,
  MAX_RANGE: PLAYER_DISTANCE,
} as const;

// Game state constants

// Input constants

// Visual effect constants

// Training mode constants

// Game mode configurations

// Performance settings

// Korean martial arts specific settings

export default GAME_CONFIG;
