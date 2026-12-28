/**
 * ☰ Geon (건) - Heaven Stance Techniques
 *
 * Direct force techniques based on Taekwondo power strikes.
 * Represents heavenly power and direct, decisive action.
 *
 * Animation resolution: each technique's `animationId` (== its `id`) resolves
 * to the canonical IK clip in `CANONICAL_TECHNIQUE_ID_ANIMATIONS`
 * (StanceAttackAnimations), which CombatScreen3D and TrainingScreen3D both
 * play. The hand-strike/kick *style* of a technique is declared in
 * `data/punchStyles`, `data/kickStyles` and `data/elbowStyles`; per-technique
 * peak-pose deltas live in `CANONICAL_STRIKE_SIGNATURES`. FK-measured contact
 * contracts for every technique below are pinned in
 * `GeonTechniqueVisuals.test.ts` — change targets, styles or signatures and
 * that suite is the place that proves the rendered strike still lands true.
 *
 * 건괘 - 하늘: 태권도 강력한 타격 기술
 *
 * @module systems/trigram/techniques/GeonTechniques
 * @korean 건괘기술
 */

import type { TrigramStanceTechnique } from "@/systems/vitalpoint";
import {
  CombatAttackType,
  DamageType,
  TrigramStance,
} from "../../../types/common";
import { AnimationType } from "../../animation";

/**
 * ☰ GEON (건) - HEAVEN: Direct Force Techniques
 *
 * Taekwondo-based power strikes emphasizing direct force.
 * Element: Heaven (하늘)
 * Philosophy: Swift, decisive action with heavenly power
 *
 * @korean 건괘 - 하늘: 직접적인 힘의 기술 (태권도 타격)
 */
export const GEON_TECHNIQUES: readonly TrigramStanceTechnique[] = [
  {
    id: "geon_heaven_strike",
    targetVitalPointIds: ["head_temple", "head_crown", "head_jaw"],
    name: {
      korean: "천둥벽력",
      english: "Thunder Strike",
      romanized: "cheondung_byeokryeok",
    },
    koreanName: "천둥벽력",
    englishName: "Thunder Strike",
    romanized: "cheondung_byeokryeok",
    description: {
      korean:
        "태권도 엎어지르기. 어깨 높이에서 주먹을 세워 아래로 내리찍는 강력한 타격",
      english:
        "Taekwondo overhand smash: the fist cocks above the shoulder and drives down",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.PUNCH,
    damageType: DamageType.BLUNT,
    damage: 30,
    kiCost: 15,
    staminaCost: 20,
    accuracy: 0.8,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.95,
    },
    executionTime: 1120,
    recoveryTime: 1680,
    critChance: 0.1,
    critMultiplier: 1.5,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "punch", // Type: shared category
    animationId: "geon_heaven_strike", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.SHOCKING_HAMMER_FIST,
    category: "medium",
    range: "short",
  },
  {
    id: "geon_heavenly_fist",
    targetVitalPointIds: ["head_throat", "head_jaw", "torso_heart"],
    name: {
      korean: "천권",
      english: "Heavenly Fist",
      romanized: "cheon-gwon",
    },
    koreanName: "천권",
    englishName: "Heavenly Fist",
    romanized: "cheon-gwon",
    description: {
      korean:
        "태권도 올려지르기. 낮은 자세에서 주먹을 위로 뻗어 턱을 노리는 상향 타격",
      english:
        "Taekwondo upward punch (ollyeo jireugi): the fist rises from a low chamber to the jaw",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.PUNCH,
    damageType: DamageType.BLUNT,
    damage: 28,
    kiCost: 12,
    staminaCost: 15,
    accuracy: 0.85,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.95,
    },
    executionTime: 840,
    recoveryTime: 1260,
    critChance: 0.12,
    critMultiplier: 1.6,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "punch", // Type: shared category
    animationId: "geon_heavenly_fist", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.GEON_HEAVENLY_FIST,
    category: "medium",
    range: "short",
  },
  {
    id: "geon_frontal_kick",
    targetVitalPointIds: ["torso_solar_plexus", "torso_abs_center", "torso_bladder"],
    name: {
      korean: "앞차기",
      english: "Front Kick",
      romanized: "ap-chagi",
    },
    koreanName: "앞차기",
    englishName: "Front Kick",
    romanized: "ap-chagi",
    description: {
      korean:
        "태권도 앞차기. 무릎을 가슴 높이로 들어 올린 뒤(준비동작) 정강이를 펴며 발끝공으로 명치·복부를 찌르는 스냅 킥",
      english:
        "Taekwondo front kick (ap-chagi): knee chambers to chest height, then the shin snaps straight so the ball of the foot spears the solar plexus/abdomen",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.KICK,
    damageType: DamageType.BLUNT,
    damage: 32,
    kiCost: 18,
    staminaCost: 22,
    accuracy: 0.82,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.05,
    },
    executionTime: 980,
    recoveryTime: 1400,
    critChance: 0.15,
    critMultiplier: 1.7,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "kick", // Type: shared category
    animationId: "geon_frontal_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.GEON_FRONTAL_KICK,
    category: "medium",
    range: "medium",
  },
  {
    id: "geon_roundhouse_kick",
    targetVitalPointIds: ["torso_side_ribs_right", "torso_abs_center", "torso_navel"],
    name: {
      korean: "돌려차기",
      english: "Roundhouse Kick",
      romanized: "dolryeo-chagi",
    },
    koreanName: "돌려차기",
    englishName: "Roundhouse Kick",
    romanized: "dolryeo-chagi",
    description: {
      korean:
        "태권도 돌려차기. 지지발을 축으로 돌리며 엉덩이를 열어 발등(정강이)으로 늑골·복부를 휘둘러 차는 미들 킥",
      english:
        "Taekwondo roundhouse kick (dolryeo-chagi): pivot on the supporting foot, open the hip and whip the instep/shin horizontally into the ribs and abdomen — a pivot kick, not a spinning kick",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.KICK,
    damageType: DamageType.BLUNT,
    damage: 35,
    kiCost: 20,
    staminaCost: 25,
    accuracy: 0.78,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.05,
      exposureWindow: {
        exposedLimb: "right_leg",
        // Fraction of executionTime at which the kicking leg is extended:
        // the canonical clip peaks at 0.27 s of the 1.12 s execution, so the
        // 0.5 fraction (560 ms) opened the counter window after the clip had
        // already returned to guard at ~0.50 s.
        startTime: 0.24,
        duration: 320,
        vulnerabilityMultiplier: 1.9,
        allowsBreaking: true,
      },
    },
    executionTime: 1120,
    recoveryTime: 1540,
    critChance: 0.18,
    critMultiplier: 1.8,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "kick", // Type: shared category
    animationId: "geon_roundhouse_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.GEON_ROUNDHOUSE,
    category: "medium",
    range: "medium",
  },
  {
    id: "geon_axe_kick",
    // The descending boot meets the temple at contact; the crown is the secondary high target.
    targetVitalPointIds: ["head_temple", "head_crown"],
    name: {
      korean: "내려차기",
      english: "Axe Kick",
      romanized: "naeryeo-chagi",
    },
    koreanName: "내려차기",
    englishName: "Axe Kick",
    romanized: "naeryeo-chagi",
    description: {
      korean:
        "태권도 내려차기. 곧은 다리를 머리 위로 올린 뒤 발뒤꿈치로 관자놀이·정수리를 위에서 아래로 찍어 내리는 도끼차기",
      english:
        "Taekwondo axe kick (naeryeo-chagi): the straight leg rises overhead with no chamber, then the heel chops down onto the temple/crown",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.KICK,
    damageType: DamageType.CRUSHING,
    damage: 38,
    kiCost: 22,
    staminaCost: 28,
    accuracy: 0.75,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.0,
    },
    executionTime: 1470,
    recoveryTime: 1680,
    critChance: 0.2,
    critMultiplier: 2.0,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "kick", // Type: shared category
    animationId: "geon_axe_kick", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.AXE_KICK,
    category: "heavy",
    range: "medium",
  },
  {
    id: "geon_palm_strike",
    targetVitalPointIds: ["head_jaw", "head_chin", "torso_sternum"],
    name: {
      korean: "장권",
      english: "Palm Strike",
      romanized: "jang-gwon",
    },
    koreanName: "장권",
    englishName: "Palm Strike",
    romanized: "jang-gwon",
    description: {
      korean: "태권도 장권으로 턱이나 명치를 타격하는 손바닥 공격",
      english: "Taekwondo palm heel strike targeting jaw or solar plexus",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.STRIKE,
    damageType: DamageType.PRESSURE,
    damage: 30,
    kiCost: 14,
    staminaCost: 18,
    accuracy: 0.88,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.9,
    },
    executionTime: 910,
    recoveryTime: 1330,
    critChance: 0.25,
    critMultiplier: 2.0,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "strike", // Type: shared category
    animationId: "geon_palm_strike", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.GEON_PALM_STRIKE,
    category: "special",
    range: "short",
  },
  {
    id: "geon_elbow_smash",
    targetVitalPointIds: ["head_jaw", "torso_sternum", "torso_collarbone_left"],
    name: {
      korean: "팔꿈치치기",
      english: "Elbow Smash",
      romanized: "palkkumchi-chigi",
    },
    koreanName: "팔꿈치치기",
    englishName: "Elbow Smash",
    romanized: "palkkumchi-chigi",
    description: {
      korean:
        "근거리 팔꿈치치기. 몸통 회전으로 팔꿈치 끝을 돌려 턱·쇄골을 올려치는 타격",
      english:
        "Close-range elbow strike (palkkumchi-chigi): torso torque drives the elbow point up into the jaw line and collarbone at clinch range",
    },
    stance: TrigramStance.GEON,
    type: CombatAttackType.ELBOW,
    damageType: DamageType.BLUNT,
    damage: 33,
    kiCost: 16,
    staminaCost: 20,
    accuracy: 0.86,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "elbow",
      baseExtension: 0.5,
    },
    executionTime: 770,
    recoveryTime: 1190,
    critChance: 0.16,
    critMultiplier: 1.8,
    // NEW ARCHITECTURE: Separate type (category) from ID (unique)
    animationCategory: "elbow_strike", // Type: shared category
    animationId: "geon_elbow_smash", // ID: unique 1-1 mapping
    // Legacy field for backward compatibility
    animationType: AnimationType.CRUSHING_ELBOW,
    category: "medium",
    range: "short",
  },
];
