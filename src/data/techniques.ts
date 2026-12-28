/**
 * Technique definitions for all player archetypes.
 *
 * **Korean**: 기술 정의 (Technique Definitions)
 *
 * Each archetype has 3-5 unique techniques that reflect their combat philosophy
 * and specialization. Techniques are mapped to keyboard shortcuts Q-E-R-T-Y-F-G-Z-X-C.
 *
 * @module data/techniques
 * @category Combat System
 * @korean 기술데이터
 */

import { KoreanTechniquesSystem } from "../systems/trigram/KoreanTechniques";
import { KoreanTechnique } from "../systems/vitalpoint/types";
import {
  DamageType,
  PlayerArchetype,
  Technique,
  TechniqueKey,
  TrigramStance,
} from "../types";
import { AttackAnimationType } from "../types/skeletal";

/**
 * Technique definitions for 무사 (Musa) - Traditional Warrior.
 *
 * Philosophy: Honor through disciplined strength and overwhelming force.
 * Favored Stance: ☰ 건 (Geon) - Heaven
 */
export const MUSA_TECHNIQUES: readonly Technique[] = [
  {
    id: "musa_thunder_strike",
    targetVitalPointIds: ["head_temple", "head_jaw", "torso_heart"],
    name: {
      korean: "천둥벽력",
      english: "Thunder Strike",
    },
    description: {
      korean: "강력한 하늘의 힘으로 적을 강타합니다",
      english: "Strike with the power of heaven",
    },
    staminaCost: 15,
    kiCost: 10,
    damage: { min: 25, max: 35 },
    damageType: DamageType.BLUNT,
    cooldown: 1300, // animationDuration (800) + recovery (500)
    requiredStance: TrigramStance.GEON,
    keyboardShortcut: "Q",
    criticalChance: 0.25,
    animationDuration: 800,
    animation: {
      type: AttackAnimationType.PUNCH_HIGH,
    },
  },
  {
    id: "musa_iron_defense",
    targetVitalPointIds: [],
    name: {
      korean: "철벽방어",
      english: "Iron Defense",
    },
    description: {
      korean: "산처럼 굳건한 방어 자세를 취합니다",
      english: "Adopt an immovable defensive stance",
    },
    staminaCost: 10,
    kiCost: 8,
    damage: { min: 0, max: 5 },
    damageType: DamageType.IMPACT,
    cooldown: 1100, // animationDuration (600) + recovery (500)
    requiredStance: TrigramStance.GAN,
    keyboardShortcut: "T",
    specialEffect: "defense_boost",
    animationDuration: 600,
    animation: {
      type: AttackAnimationType.PUNCH_MID,
    },
  },
  {
    id: "musa_dragon_fist",
    targetVitalPointIds: ["head_jaw", "torso_heart", "head_throat"],
    name: {
      korean: "용권",
      english: "Dragon Fist",
    },
    description: {
      korean: "용의 기세로 적을 관통합니다",
      english: "Pierce through with dragon's might",
    },
    staminaCost: 18,
    kiCost: 12,
    damage: { min: 30, max: 40 },
    damageType: DamageType.PIERCING,
    cooldown: 1500, // animationDuration (1000) + recovery (500)
    keyboardShortcut: "E",
    targetsVitalPoint: true,
    criticalChance: 0.3,
    animationDuration: 1000,
    animation: {
      type: AttackAnimationType.PUNCH_MID,
    },
  },
  {
    id: "musa_mountain_breaker",
    targetVitalPointIds: ["torso_sternum", "torso_heart", "head_jaw"],
    name: {
      korean: "파산격",
      english: "Mountain Breaker",
    },
    description: {
      korean: "산을 깨뜨리는 강력한 일격",
      english: "A devastating blow that shatters mountains",
    },
    staminaCost: 20,
    kiCost: 15,
    damage: { min: 35, max: 50 },
    damageType: DamageType.CRUSHING,
    cooldown: 1700, // animationDuration (1200) + recovery (500)
    requiredStance: TrigramStance.GEON,
    keyboardShortcut: "R",
    criticalChance: 0.2,
    specialEffect: "armor_break",
    animationDuration: 1200,
    animation: {
      type: AttackAnimationType.PUNCH_HIGH,
    },
  },
];

/**
 * Technique definitions for 암살자 (Amsalja) - Shadow Assassin.
 *
 * Philosophy: Precision through stealth and vital point mastery.
 * Favored Stance: ☲ 리 (Li) - Fire
 */
export const AMSALJA_TECHNIQUES: readonly Technique[] = [
  {
    id: "amsalja_shadow_strike",
    targetVitalPointIds: ["head_side_neck", "head_throat", "head_temple"],
    name: {
      korean: "암영격",
      english: "Shadow Strike",
    },
    description: {
      korean: "그림자처럼 빠르게 급소를 노립니다",
      english: "Strike vital points with shadow speed",
    },
    staminaCost: 12,
    kiCost: 10,
    damage: { min: 20, max: 35 },
    damageType: DamageType.NERVE,
    cooldown: 1100, // animationDuration (600) + recovery (500)
    requiredStance: TrigramStance.LI,
    keyboardShortcut: "Q",
    targetsVitalPoint: true,
    criticalChance: 0.4,
    animationDuration: 600,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "amsalja_nerve_strike",
    targetVitalPointIds: ["torso_armpit_nerve", "head_side_neck", "arm_left_radial_nerve"],
    name: {
      korean: "신경타",
      english: "Nerve Strike",
    },
    description: {
      korean: "정확한 신경 타격으로 적을 마비시킵니다",
      english: "Paralyze the enemy with precise nerve strikes",
    },
    staminaCost: 15,
    kiCost: 12,
    damage: { min: 15, max: 25 },
    damageType: DamageType.NERVE,
    cooldown: 1200, // animationDuration (700) + recovery (500)
    keyboardShortcut: "T",
    targetsVitalPoint: true,
    specialEffect: "paralysis",
    animationDuration: 700,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "amsalja_deadly_precision",
    targetVitalPointIds: ["head_eye", "head_temple", "head_throat"],
    name: {
      korean: "치명정밀",
      english: "Deadly Precision",
    },
    description: {
      korean: "완벽한 정밀도로 치명적인 급소를 공격합니다",
      english: "Attack critical vital points with perfect accuracy",
    },
    staminaCost: 18,
    kiCost: 15,
    damage: { min: 25, max: 45 },
    damageType: DamageType.PRESSURE,
    cooldown: 1400, // animationDuration (900) + recovery (500)
    requiredStance: TrigramStance.LI,
    keyboardShortcut: "E",
    targetsVitalPoint: true,
    criticalChance: 0.5,
    animationDuration: 900,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "amsalja_silent_death",
    targetVitalPointIds: ["head_side_neck", "head_throat"],
    name: {
      korean: "무음살",
      english: "Silent Death",
    },
    description: {
      korean: "소리 없이 치명적인 일격을 가합니다",
      english: "Deliver a silent, lethal strike",
    },
    staminaCost: 22,
    kiCost: 18,
    damage: { min: 40, max: 60 },
    damageType: DamageType.NERVE,
    cooldown: 1500, // animationDuration (1000) + recovery (500)
    keyboardShortcut: "R",
    targetsVitalPoint: true,
    criticalChance: 0.6,
    specialEffect: "instant_kill_chance",
    animationDuration: 1000,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
];

/**
 * Technique definitions for 해커 (Hacker) - Cyber Warrior.
 *
 * Philosophy: Technology-enhanced combat with data-driven precision.
 * Favored Stance: ☳ 진 (Jin) - Thunder
 */
export const HACKER_TECHNIQUES: readonly Technique[] = [
  {
    id: "hacker_electric_shock",
    targetVitalPointIds: ["torso_heart", "torso_solar_plexus", "head_side_neck"],
    name: {
      korean: "전격",
      english: "Electric Shock",
    },
    description: {
      korean: "사이버 임플란트로 전기 충격을 가합니다",
      english: "Deliver electric shock via cyber implants",
    },
    staminaCost: 10,
    kiCost: 12,
    damage: { min: 18, max: 28 },
    damageType: DamageType.ELECTRIC,
    cooldown: 1000, // animationDuration (500) + recovery (500)
    requiredStance: TrigramStance.JIN,
    keyboardShortcut: "Q",
    specialEffect: "stun",
    animationDuration: 500,
    animation: {
      type: AttackAnimationType.PUNCH_MID,
    },
  },
  {
    id: "hacker_data_strike",
    targetVitalPointIds: ["head_temple", "torso_heart", "head_jaw"],
    name: {
      korean: "데이터 타격",
      english: "Data Strike",
    },
    description: {
      korean: "전투 데이터를 분석하여 최적의 공격을 수행합니다",
      english: "Analyze combat data for optimal attack",
    },
    staminaCost: 12,
    kiCost: 10,
    damage: { min: 22, max: 32 },
    damageType: DamageType.PIERCING,
    cooldown: 1200, // animationDuration (700) + recovery (500)
    keyboardShortcut: "T",
    targetsVitalPoint: true,
    criticalChance: 0.35,
    animationDuration: 700,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "hacker_cyber_overdrive",
    targetVitalPointIds: ["head_temple", "head_jaw", "torso_sternum"],
    name: {
      korean: "사이버 가속",
      english: "Cyber Overdrive",
    },
    description: {
      korean: "임플란트를 과부하시켜 초고속 공격을 수행합니다",
      english: "Overload implants for lightning-fast attacks",
    },
    staminaCost: 18,
    kiCost: 15,
    damage: { min: 15, max: 25 },
    damageType: DamageType.ELECTRIC,
    cooldown: 1700, // animationDuration (1200) + recovery (500)
    requiredStance: TrigramStance.JIN,
    keyboardShortcut: "E",
    specialEffect: "multi_hit",
    animationDuration: 1200,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT_RAPID,
    },
  },
  {
    id: "hacker_system_crash",
    targetVitalPointIds: ["torso_solar_plexus", "torso_heart", "head_jaw"],
    name: {
      korean: "시스템 크래시",
      english: "System Crash",
    },
    description: {
      korean: "적의 신경 시스템을 해킹하여 무력화합니다",
      english: "Hack the enemy's nervous system",
    },
    staminaCost: 20,
    kiCost: 18,
    damage: { min: 30, max: 45 },
    damageType: DamageType.PSYCHIC,
    cooldown: 1600, // animationDuration (1100) + recovery (500)
    keyboardShortcut: "R",
    targetsVitalPoint: true,
    specialEffect: "system_shutdown",
    animationDuration: 1100,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
];

/**
 * Technique definitions for 정보요원 (Jeongbo Yowon) - Intelligence Operative.
 *
 * Philosophy: Strategic analysis and exploiting weaknesses.
 * Favored Stance: ☵ 감 (Gam) - Water
 */
export const JEONGBO_YOWON_TECHNIQUES: readonly Technique[] = [
  {
    id: "jeongbo_tactical_strike",
    targetVitalPointIds: ["torso_sternum", "torso_heart", "head_jaw"],
    name: {
      korean: "전술타격",
      english: "Tactical Strike",
    },
    description: {
      korean: "적의 약점을 분석하여 전술적으로 공격합니다",
      english: "Analyze and strike enemy weaknesses tactically",
    },
    staminaCost: 12,
    kiCost: 10,
    damage: { min: 20, max: 30 },
    damageType: DamageType.PIERCING,
    cooldown: 1150, // animationDuration (650) + recovery (500)
    requiredStance: TrigramStance.GAM,
    keyboardShortcut: "Q",
    targetsVitalPoint: true,
    criticalChance: 0.3,
    animationDuration: 650,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "jeongbo_counter_intelligence",
    targetVitalPointIds: ["head_side_neck", "torso_armpit_nerve"],
    name: {
      korean: "역정보공작",
      english: "Counter Intelligence",
    },
    description: {
      korean: "적의 움직임을 읽고 반격합니다",
      english: "Read and counter enemy movements",
    },
    staminaCost: 10,
    kiCost: 12,
    damage: { min: 15, max: 30 },
    damageType: DamageType.IMPACT,
    cooldown: 1100, // animationDuration (600) + recovery (500)
    keyboardShortcut: "T",
    specialEffect: "counter_stance",
    animationDuration: 600,
    animation: {
      type: AttackAnimationType.PUNCH_MID,
    },
  },
  {
    id: "jeongbo_psychological_warfare",
    targetVitalPointIds: ["head_temple", "head_eye"],
    name: {
      korean: "심리전",
      english: "Psychological Warfare",
    },
    description: {
      korean: "적의 정신을 교란하여 약화시킵니다",
      english: "Disrupt enemy's mental state",
    },
    staminaCost: 15,
    kiCost: 15,
    damage: { min: 10, max: 20 },
    damageType: DamageType.PSYCHIC,
    cooldown: 1300, // animationDuration (800) + recovery (500)
    keyboardShortcut: "E",
    specialEffect: "confusion",
    animationDuration: 800,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "jeongbo_intelligence_strike",
    targetVitalPointIds: ["head_throat", "head_side_neck"],
    name: {
      korean: "정보타격",
      english: "Intelligence Strike",
    },
    description: {
      korean: "수집한 정보를 바탕으로 완벽한 공격을 수행합니다",
      english: "Execute perfect attack based on gathered intelligence",
    },
    staminaCost: 20,
    kiCost: 18,
    damage: { min: 35, max: 50 },
    damageType: DamageType.PIERCING,
    cooldown: 1500, // animationDuration (1000) + recovery (500)
    requiredStance: TrigramStance.GAM,
    keyboardShortcut: "R",
    targetsVitalPoint: true,
    criticalChance: 0.45,
    animationDuration: 1000,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
  {
    id: "jeongbo_precision_takedown",
    targetVitalPointIds: ["arm_right_shoulder", "torso_spine_mid", "arm_right_elbow"],
    name: {
      korean: "정밀제압",
      english: "Precision Takedown",
    },
    description: {
      korean: "무력한 적을 정밀하게 제압합니다 - 서명 기술",
      english: "Precisely takedown helpless opponent - Signature Move",
    },
    staminaCost: 25,
    kiCost: 20,
    damage: { min: 45, max: 65 },
    damageType: DamageType.PIERCING,
    cooldown: 1700, // animationDuration (1200) + recovery (500)
    requiredStance: TrigramStance.GAM,
    keyboardShortcut: "Y",
    targetsVitalPoint: true,
    criticalChance: 0.6,
    specialEffect: "signature_move",
    animationDuration: 1200,
    animation: {
      type: AttackAnimationType.PRESSURE_POINT,
    },
  },
];

/**
 * Technique definitions for 조직폭력배 (Jojik Pokryeokbae) - Organized Crime.
 *
 * Philosophy: Ruthless pragmatism and brutal efficiency.
 * Favored Stance: ☷ 곤 (Gon) - Earth
 */
export const JOJIK_POKRYEOKBAE_TECHNIQUES: readonly Technique[] = [
  {
    id: "jojik_street_brawl",
    targetVitalPointIds: ["head_jaw", "torso_heart", "head_temple"],
    name: {
      korean: "거리싸움",
      english: "Street Brawl",
    },
    description: {
      korean: "더러운 싸움으로 적을 제압합니다",
      english: "Overwhelm with dirty fighting",
    },
    staminaCost: 10,
    kiCost: 8,
    damage: { min: 18, max: 28 },
    damageType: DamageType.BLUNT,
    cooldown: 1100, // animationDuration (600) + recovery (500)
    requiredStance: TrigramStance.GON,
    keyboardShortcut: "Q",
    criticalChance: 0.25,
    animationDuration: 600,
    animation: {
      type: AttackAnimationType.PUNCH_MID,
    },
  },
  {
    id: "jojik_brutal_takedown",
    targetVitalPointIds: ["torso_spine_mid", "torso_lower_back", "arm_right_shoulder"],
    name: {
      korean: "잔혹제압",
      english: "Brutal Takedown",
    },
    description: {
      korean: "무자비하게 적을 쓰러뜨립니다",
      english: "Mercilessly takedown the enemy",
    },
    staminaCost: 15,
    kiCost: 10,
    damage: { min: 25, max: 35 },
    damageType: DamageType.CRUSHING,
    cooldown: 1300, // animationDuration (800) + recovery (500)
    keyboardShortcut: "T",
    specialEffect: "knockdown",
    animationDuration: 800,
    animation: {
      type: AttackAnimationType.ELBOW_STRIKE,
    },
  },
  {
    id: "jojik_improvised_weapon",
    targetVitalPointIds: ["torso_abs_center", "torso_heart", "head_jaw"],
    name: {
      korean: "즉석무기",
      english: "Improvised Weapon",
    },
    description: {
      korean: "주변 물건을 이용하여 공격합니다",
      english: "Attack using improvised objects",
    },
    staminaCost: 12,
    kiCost: 10,
    damage: { min: 22, max: 38 },
    damageType: DamageType.SHARP,
    cooldown: 1200, // animationDuration (700) + recovery (500)
    requiredStance: TrigramStance.GON,
    keyboardShortcut: "E",
    criticalChance: 0.3,
    specialEffect: "bleed",
    animationDuration: 700,
    animation: {
      type: AttackAnimationType.PUNCH_HIGH,
    },
  },
  {
    id: "jojik_ruthless_assault",
    targetVitalPointIds: ["head_temple", "head_jaw", "torso_sternum"],
    name: {
      korean: "무자비공격",
      english: "Ruthless Assault",
    },
    description: {
      korean: "자비 없이 적을 집중 공격합니다",
      english: "Relentlessly assault without mercy",
    },
    staminaCost: 22,
    kiCost: 12,
    damage: { min: 30, max: 55 },
    damageType: DamageType.CRUSHING,
    cooldown: 1800, // animationDuration (1300) + recovery (500)
    keyboardShortcut: "R",
    criticalChance: 0.35,
    specialEffect: "rage",
    animationDuration: 1300,
    animation: {
      type: AttackAnimationType.PUNCH_LOW,
    },
  },
];

/**
 * Get techniques for a specific player archetype.
 *
 * @param archetype - Player archetype
 * @returns Array of techniques for the archetype
 *
 * @public
 */
export function getTechniquesForArchetype(
  archetype: PlayerArchetype,
): readonly Technique[] {
  switch (archetype) {
    case PlayerArchetype.MUSA:
      return MUSA_TECHNIQUES;
    case PlayerArchetype.AMSALJA:
      return AMSALJA_TECHNIQUES;
    case PlayerArchetype.HACKER:
      return HACKER_TECHNIQUES;
    case PlayerArchetype.JEONGBO_YOWON:
      return JEONGBO_YOWON_TECHNIQUES;
    case PlayerArchetype.JOJIK_POKRYEOKBAE:
      return JOJIK_POKRYEOKBAE_TECHNIQUES;
    default:
      // Exhaustive check: if a new archetype is added, TypeScript will error here
      const _exhaustiveCheck: never = archetype;
      throw new Error(`Unknown archetype: ${_exhaustiveCheck}`);
  }
}

/**
 * Convert KoreanTechnique to Technique format for UI compatibility
 */
function convertKoreanToTechnique(koreanTech: KoreanTechnique): Technique {
  // Convert string damageType to DamageType enum
  const getDamageType = (type: string): DamageType => {
    // Map common string values to DamageType enum
    const typeMap: Record<string, DamageType> = {
      blunt: DamageType.BLUNT,
      physical: DamageType.BLUNT,
      piercing: DamageType.PIERCING,
      slashing: DamageType.SLASHING,
      crushing: DamageType.CRUSHING,
      impact: DamageType.IMPACT,
      joint: DamageType.JOINT,
      electric: DamageType.ELECTRIC,
      psychic: DamageType.PSYCHIC,
    };
    return typeMap[type.toLowerCase()] ?? DamageType.BLUNT;
  };

  return {
    id: koreanTech.id,
    name: {
      korean: koreanTech.koreanName || koreanTech.name.korean,
      english: koreanTech.englishName || koreanTech.name.english,
      romanized: koreanTech.romanized || koreanTech.name.romanized,
    },
    description: koreanTech.description,
    staminaCost: koreanTech.staminaCost,
    kiCost: koreanTech.kiCost,
    damage: {
      min: Math.floor(koreanTech.damage * 0.8),
      max: Math.ceil(koreanTech.damage * 1.2),
    },
    damageType: getDamageType(koreanTech.damageType),
    cooldown: koreanTech.recoveryTime + koreanTech.executionTime,
    requiredStance: koreanTech.stance,
    keyboardShortcut: "Q", // Placeholder; immediately overridden by getTechniquesForStanceAndArchetype()
    criticalChance: koreanTech.critChance,
    animationDuration: koreanTech.executionTime,
    animationId: koreanTech.animationId,
    animationCategory: koreanTech.animationCategory,
    animationType: koreanTech.animationType,
    category: koreanTech.category,
    range: koreanTech.range,
  };
}

/**
 * Complete authored catalog. The ten-slot compatibility adapter remains
 * available for older callers; screens select range-viable moves without it.
 */
export function getTechniqueCatalog(
  stance: TrigramStance,
  archetype: PlayerArchetype,
): readonly Technique[] {
  const shared = KoreanTechniquesSystem.getAllAvailableTechniques(stance, archetype)
    .map(convertKoreanToTechnique);
  const seen = new Set<string>();
  return [...shared, ...getTechniquesForArchetype(archetype)].filter((technique) => {
    if (seen.has(technique.id)) return false;
    seen.add(technique.id);
    return !technique.requiredStance || technique.requiredStance === stance;
  });
}

export const MAX_TECHNIQUES_PER_LOADOUT = 10;

export function isArchetypeExclusiveTechnique(techniqueId: string): boolean {
  return /^(darkops|musa|amsalja|hacker|jeongbo|jojik)_/.test(techniqueId);
}

/** Backward-compatible authored-order truncation for callers of this helper. */
export function selectLoadout(
  stanceTechniques: readonly Technique[],
  archetypeTechniques: readonly Technique[],
): readonly Technique[] {
  const shared = stanceTechniques.filter(t => !isArchetypeExclusiveTechnique(t.id));
  const signatures = [...archetypeTechniques, ...stanceTechniques.filter(t => isArchetypeExclusiveTechnique(t.id))]
    .filter((t, i, all) => all.findIndex(x => x.id === t.id) === i);
  const budget = Math.max(0, MAX_TECHNIQUES_PER_LOADOUT - Math.min(shared.length, 4));
  return [...shared.slice(0, MAX_TECHNIQUES_PER_LOADOUT - Math.min(signatures.length, budget)),
    ...signatures.slice(0, budget)];
}

/** Compatibility adapter. Does not hide range-viable moves. */
export function getTechniquesForStanceAndArchetype(
  stance: TrigramStance,
  archetype: PlayerArchetype,
): readonly Technique[] {
  return selectLoadout(
    KoreanTechniquesSystem.getAllAvailableTechniques(stance, archetype).map(convertKoreanToTechnique),
    getTechniquesForArchetype(archetype),
  ).map((technique, index) => ({
    ...technique,
    keyboardShortcut: (TECHNIQUE_KEYS[index] ?? technique.keyboardShortcut) as TechniqueKey,
  }));
}

const TECHNIQUE_KEYS = ["Q", "E", "R", "T", "Y", "F", "G", "Z", "X", "C"] as const;

/**
 * Get a specific technique by ID.
 *
 * @param techniqueId - Unique technique identifier
 * @returns Technique if found, undefined otherwise
 *
 * @public
 */
export function getTechniqueById(techniqueId: string): Technique | undefined {
  const allTechniques = [
    ...MUSA_TECHNIQUES,
    ...AMSALJA_TECHNIQUES,
    ...HACKER_TECHNIQUES,
    ...JEONGBO_YOWON_TECHNIQUES,
    ...JOJIK_POKRYEOKBAE_TECHNIQUES,
  ];

  return allTechniques.find((tech) => tech.id === techniqueId);
}

export default {
  getTechniquesForArchetype,
  getTechniquesForStanceAndArchetype,
  getTechniqueById,
};
