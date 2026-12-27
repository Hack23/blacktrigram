/**
 * ☳ Jin (진) - Thunder Stance Techniques
 *
 * Explosive power techniques based on Taekwondo jumping attacks.
 * Represents thunder's sudden, overwhelming force.
 *
 * 진괘 - 우레: 태권도 점프 공격 기술
 *
 * @module systems/trigram/techniques/JinTechniques
 * @korean 진괘기술
 */

import type { TrigramStanceTechnique } from "@/systems/vitalpoint";
import {
  CombatAttackType,
  DamageType,
  TrigramStance,
} from "../../../types/common";
import { AnimationType } from "../../animation";

/**
 * ☳ JIN (진) - THUNDER: Explosive Power
 *
 * High-impact jumping and spinning attacks.
 * Element: Thunder (우레)
 * Philosophy: Sudden overwhelming force, shock and awe
 *
 * @korean 진괘 - 우레: 폭발적인 힘 (태권도 점프 공격)
 */
export const JIN_TECHNIQUES: readonly TrigramStanceTechnique[] = [
  {
    id: "jin_lightning_flash",
    // The clip is a straight punch to the solar plexus; the jaw is a secondary target.
    targetVitalPointIds: ["torso_sternum", "head_jaw", "torso_heart"],
    name: {
      korean: "벽력일섬",
      english: "Lightning Flash",
      romanized: "byeokryeok_ilseom",
    },
    koreanName: "벽력일섬",
    englishName: "Lightning Flash",
    romanized: "byeokryeok_ilseom",
    description: {
      korean: "번개처럼 빠른 앞손 정권지르기. 상대가 반응하기 전에 명치에 꽂힌다",
      english:
        "Lightning-fast lead straight punch that lands on the solar plexus before the guard reacts",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.PUNCH,
    damageType: DamageType.BLUNT,
    damage: 24,
    kiCost: 10,
    staminaCost: 14,
    accuracy: 0.75,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.95,
    },
    executionTime: 700,
    recoveryTime: 1120,
    critChance: 0.12,
    critMultiplier: 1.6,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "punch", // Type: shared category
    animationId: "jin_lightning_flash", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.JAB,
    category: "light",
    range: "short",
  },
  {
    id: "jin_jumping_front_kick",
    targetVitalPointIds: ["torso_solar_plexus", "torso_heart"],
    name: {
      korean: "뛰어앞차기",
      english: "Jumping Front Kick",
      romanized: "ttwi-eo-ap-chagi",
    },
    koreanName: "뛰어앞차기",
    englishName: "Jumping Front Kick",
    romanized: "ttwi-eo-ap-chagi",
    description: {
      korean: "공중에서 가하는 폭발적인 앞차기",
      english: "Explosive jumping front kick from the air",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.KICK,
    damageType: DamageType.IMPACT,
    damage: 36,
    kiCost: 24,
    staminaCost: 32,
    accuracy: 0.72,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.15,
    },
    executionTime: 1470,
    recoveryTime: 1889,
    critChance: 0.22,
    critMultiplier: 2.1,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "jumping_kick", // Type: shared category
    animationId: "jin_jumping_front_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.JIN_JUMPING_FRONT_KICK,
    category: "heavy",
    range: "medium",
  },
  {
    id: "jin_tornado_kick",
    targetVitalPointIds: ["head_jaw", "head_temple", "torso_heart"],
    name: {
      korean: "회오리차기",
      english: "Tornado Kick",
      romanized: "hoe-ori-chagi",
    },
    koreanName: "회오리차기",
    englishName: "Tornado Kick",
    romanized: "hoe-ori-chagi",
    description: {
      korean: "360도 회전하며 가하는 폭발적인 발차기",
      english: "Explosive 360-degree spinning kick",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.KICK,
    damageType: DamageType.IMPACT,
    damage: 40,
    kiCost: 28,
    staminaCost: 35,
    accuracy: 0.68,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.15,
    },
    executionTime: 1540,
    recoveryTime: 2100,
    critChance: 0.25,
    critMultiplier: 2.3,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "kick", // Type: shared category
    animationId: "jin_tornado_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.TORNADO_KICK,
    category: "heavy",
    range: "medium",
  },
  {
    id: "jin_flying_sidekick",
    targetVitalPointIds: ["torso_solar_plexus", "torso_abs_center", "torso_bladder"],
    name: {
      korean: "날아차기",
      english: "Flying Sidekick",
      romanized: "nal-a-chagi",
    },
    koreanName: "날아차기",
    englishName: "Flying Sidekick",
    romanized: "nal-a-chagi",
    description: {
      korean: "공중에서 가하는 강력한 옆차기",
      english: "Powerful flying sidekick from the air",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.KICK,
    damageType: DamageType.IMPACT,
    damage: 38,
    kiCost: 26,
    staminaCost: 34,
    accuracy: 0.7,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.15,
    },
    executionTime: 1470,
    recoveryTime: 2029,
    critChance: 0.24,
    critMultiplier: 2.2,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "jumping_kick", // Type: shared category
    animationId: "jin_flying_sidekick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.JIN_FLYING_SIDEKICK,
    category: "heavy",
    range: "medium",
  },
  {
    id: "jin_back_kick",
    targetVitalPointIds: ["torso_solar_plexus", "torso_side_ribs_right", "torso_heart"],
    name: {
      korean: "뒤차기",
      english: "Back Kick",
      romanized: "dwi-chagi",
    },
    koreanName: "뒤차기",
    englishName: "Back Kick",
    romanized: "dwi-chagi",
    description: {
      korean: "뒤로 회전하며 가하는 강력한 뒤차기",
      english: "Powerful spinning back kick",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.KICK,
    damageType: DamageType.BLUNT,
    damage: 37,
    kiCost: 22,
    staminaCost: 30,
    accuracy: 0.74,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.1,
    },
    executionTime: 1190,
    recoveryTime: 1750,
    critChance: 0.28,
    critMultiplier: 2.3,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "kick", // Type: shared category
    animationId: "jin_back_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.BACK_KICK,
    category: "special",
    range: "medium",
  },
  {
    id: "jin_knee_strike",
    targetVitalPointIds: ["torso_groin", "torso_bladder", "torso_solar_plexus"],
    name: {
      korean: "무릎치기",
      english: "Knee Strike",
      romanized: "mureup-chigi",
    },
    koreanName: "무릎치기",
    englishName: "Knee Strike",
    romanized: "mureup-chigi",
    description: {
      korean: "폭발적인 무릎 공격으로 복부나 얼굴을 타격",
      english: "Explosive knee strike to abdomen or face",
    },
    stance: TrigramStance.JIN,
    type: CombatAttackType.KNEE,
    damageType: DamageType.BLUNT,
    damage: 35,
    kiCost: 20,
    staminaCost: 28,
    accuracy: 0.8,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "knee",
      baseExtension: 0.4,
    },
    executionTime: 840,
    recoveryTime: 1400,
    critChance: 0.18,
    critMultiplier: 1.9,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "knee_strike", // Type: shared category
    animationId: "jin_knee_strike", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.KNEE_STRIKE,
    category: "medium",
    range: "short",
  },
];
