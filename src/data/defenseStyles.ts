/**
 * Korean defence taxonomy (막기 · 받아넘기기).
 *
 * Blocks and parries were the second-largest collapse in the animation audit:
 * twelve block keys and six parry keys rendered from two shared poses. A
 * Taekwondo 아래막기 (low block) travels down and outward, a 합기도 흘리기
 * (deflection) redirects across the body, and a 받아넘기기 (parry) meets the
 * strike and rolls it past — each needs its own guard geometry.
 *
 * @module data/defenseStyles
 * @category Combat Data
 * @korean 방어유형
 */

import {
  type KoreanArt,
  type StylePrinciple,
  bilingualStyleLabel,
  indexTechniqueIdsByStyle,
  normalizeStyleKey,
} from "./styleCore";

/**
 * Defence style identifiers.
 *
 * @korean 방어유형식별자
 */
export const DefenseStyle = {
  /** 얼굴막기 — high block: forearm rising above the head */
  HIGH_BLOCK: "high_block",
  /** 가운데막기 — middle block: forearm across the chest */
  MIDDLE_BLOCK: "middle_block",
  /** 아래막기 — low block: forearm sweeping down past the hip */
  LOW_BLOCK: "low_block",
  /** 받아넘기기 — parry: meet the strike and roll it past the centre line */
  PARRY: "parry",
  /** 흘리기 — deflection: circular redirect across the body */
  DEFLECTION: "deflection",
  /** 받아잡기 — catch and grab: receive the limb and take the grip */
  CATCH: "catch",
} as const;

/** Union of every defence style identifier. */
export type DefenseStyle = (typeof DefenseStyle)[keyof typeof DefenseStyle];

/** Every defence style, in table order. */
export const DEFENSE_STYLES: readonly DefenseStyle[] = Object.values(DefenseStyle);

/** Whether a defence style answers a strike (parry family) or absorbs it. */
export type DefenseKind = "block" | "parry";

/** Authored description of one defence style. */
export interface DefenseStyleInfo {
  /** English name */
  readonly english: string;
  /** Hangul name */
  readonly korean: string;
  /** Revised Romanization */
  readonly romanized: string;
  /** Korean art the style is authored from */
  readonly sourceArt: KoreanArt;
  /** Block or parry */
  readonly kind: DefenseKind;
  /** Height band the forearm meets the strike in (metres) */
  readonly guardHeight: number;
  /** Biomechanical principle */
  readonly principle: StylePrinciple;
}

/**
 * Authored metadata for every defence style.
 *
 * @korean 방어유형정보
 */
export const DEFENSE_STYLE_INFO: Readonly<Record<DefenseStyle, DefenseStyleInfo>> = {
  high_block: {
    english: "High Block",
    korean: "얼굴막기",
    romanized: "eolgul-makgi",
    sourceArt: "Taekwondo",
    kind: "block",
    guardHeight: 1.56,
    principle: {
      korean: "아래에서 위로 팔뚝을 올려 머리 위 공격을 받아낸다.",
      english: "Drive the forearm upward from below to meet a head-level attack.",
    },
  },
  middle_block: {
    english: "Middle Block",
    korean: "가운데막기",
    romanized: "gaunde-makgi",
    sourceArt: "Taekwondo",
    kind: "block",
    guardHeight: 1.32,
    principle: {
      korean: "몸통 앞으로 팔뚝을 세워 가슴 높이 공격을 막는다.",
      english: "Set the forearm across the torso to stop a chest-level attack.",
    },
  },
  low_block: {
    english: "Low Block",
    korean: "아래막기",
    romanized: "arae-makgi",
    sourceArt: "Taekwondo",
    kind: "block",
    guardHeight: 1.02,
    principle: {
      korean: "팔뚝을 아래로 내리며 골반 앞에서 하단 공격을 쳐낸다.",
      english:
        "Sweep the forearm down past the hip to knock away a low attack.",
    },
  },
  parry: {
    english: "Parry",
    korean: "받아넘기기",
    romanized: "badaneomgigi",
    sourceArt: "Gongkwon Yusul",
    kind: "parry",
    guardHeight: 1.44,
    principle: {
      korean: "공격의 궤적을 맞받아 옆으로 흘려보낸다.",
      english: "Meet the line of the attack and roll it past your centre.",
    },
  },
  deflection: {
    english: "Circular Deflection",
    korean: "흘리기",
    romanized: "heulligi",
    sourceArt: "Hapkido",
    kind: "parry",
    guardHeight: 1.38,
    principle: {
      korean: "원을 그리며 팔을 돌려 힘을 옆으로 빼낸다.",
      english: "Trace a circle with the arm to draw the force aside.",
    },
  },
  catch: {
    english: "Catch & Grab",
    korean: "받아잡기",
    romanized: "bada-japgi",
    sourceArt: "Yudo",
    kind: "parry",
    guardHeight: 1.28,
    principle: {
      korean: "공격 팔을 받아채 그립을 잡고 즉시 반격한다.",
      english: "Receive the attacking limb, take the grip, and answer at once.",
    },
  },
};

/** Defence style of a combat animation key (generic `AnimationType` names). */
export const DEFENSE_STYLE_BY_ANIMATION_KEY: Readonly<
  Record<string, DefenseStyle>
> = {
  block: DefenseStyle.MIDDLE_BLOCK,
  high_block: DefenseStyle.HIGH_BLOCK,
  block_high: DefenseStyle.HIGH_BLOCK,
  block_low: DefenseStyle.LOW_BLOCK,
  low_block: DefenseStyle.LOW_BLOCK,
  grounding_defense: DefenseStyle.LOW_BLOCK,
  sweep_defense: DefenseStyle.LOW_BLOCK,
  iron_block: DefenseStyle.MIDDLE_BLOCK,
  rock_defense: DefenseStyle.MIDDLE_BLOCK,
  immovable_block: DefenseStyle.MIDDLE_BLOCK,
  explosive_block: DefenseStyle.HIGH_BLOCK,
  counter_fortress: DefenseStyle.MIDDLE_BLOCK,
  parry: DefenseStyle.PARRY,
  parry_counter: DefenseStyle.PARRY,
  precision_parry: DefenseStyle.PARRY,
  circular_parry: DefenseStyle.DEFLECTION,
  continuous_deflection: DefenseStyle.DEFLECTION,
  flowing_block: DefenseStyle.DEFLECTION,
  flow_defense: DefenseStyle.DEFLECTION,
  takedown_counter: DefenseStyle.CATCH,
  joint_lock_defense: DefenseStyle.CATCH,
};

/** Defence style of a technique ID. */
export const DEFENSE_STYLE_BY_TECHNIQUE_ID: Readonly<
  Record<string, DefenseStyle>
> = {
  gam_circular_parry: DefenseStyle.DEFLECTION,
  gam_flowing_block: DefenseStyle.DEFLECTION,
  // The three Gan defences are different blocks, not one pose at three
  // speeds: rock absorbs overhead (반석방어), iron wall stops the centre
  // line (철벽막기), and the immovable stance roots by sweeping low (부동자세).
  gan_rock_defense: DefenseStyle.HIGH_BLOCK,
  gan_iron_block: DefenseStyle.MIDDLE_BLOCK,
  gan_immovable_stance: DefenseStyle.LOW_BLOCK,
  musa_iron_defense: DefenseStyle.MIDDLE_BLOCK,
};

/**
 * Keyword fallbacks for defence keys not named in either table.
 *
 * @korean 방어키워드
 */
const DEFENSE_KEYWORD_STYLES: readonly (readonly [RegExp, DefenseStyle])[] = [
  [/high|upper|eolgul/, DefenseStyle.HIGH_BLOCK],
  [/low|arae|sweep|ground/, DefenseStyle.LOW_BLOCK],
  [/catch|grab|takedown_counter|joint_lock/, DefenseStyle.CATCH],
  [/circular|deflect|flow/, DefenseStyle.DEFLECTION],
  [/parry|counter/, DefenseStyle.PARRY],
  [/block|defense|fortress|immovable|iron/, DefenseStyle.MIDDLE_BLOCK],
];

/**
 * Resolve the defence style for a technique ID or animation key.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns The defence style, or `null` for non-defence keys
 *
 * @korean 방어유형조회
 */
export function getDefenseStyle(
  nameOrId: string | null | undefined,
): DefenseStyle | null {
  if (!nameOrId) return null;
  const key = normalizeStyleKey(nameOrId);
  const direct =
    DEFENSE_STYLE_BY_TECHNIQUE_ID[key] ?? DEFENSE_STYLE_BY_ANIMATION_KEY[key];
  if (direct) return direct;
  for (const [pattern, style] of DEFENSE_KEYWORD_STYLES) {
    if (pattern.test(key)) return style;
  }
  return null;
}

/**
 * Bilingual label for a defence style, for tooltips and training callouts.
 *
 * @param style - Defence style
 * @returns `"아래막기 · Low Block"`
 *
 * @korean 방어유형이름
 */
export function getDefenseStyleLabel(style: DefenseStyle): string {
  const info = DEFENSE_STYLE_INFO[style];
  return bilingualStyleLabel(info.korean, info.english);
}

/** Technique IDs authored with a given defence style. */
export function getTechniqueIdsForDefenseStyle(
  style: DefenseStyle,
): readonly string[] {
  return DEFENSE_STYLE_INDEX[style];
}

const DEFENSE_STYLE_INDEX: Readonly<Record<DefenseStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(DEFENSE_STYLES, DEFENSE_STYLE_BY_TECHNIQUE_ID);
