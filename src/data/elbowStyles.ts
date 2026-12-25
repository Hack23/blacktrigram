/**
 * Korean elbow taxonomy (팔꿈치 유형).
 *
 * All ten canonical elbow clips used to share one horizontal swing (with a
 * single "uppercut" variant), so a 관자놀이 내려팔꿈치 and a 돌려팔꿈치 rendered
 * identically. Each elbow style now owns the travel direction of the elbow, the
 * hand placement that keeps the point exposed, and the torso rotation that
 * drives it.
 *
 * @module data/elbowStyles
 * @category Combat Data
 * @korean 팔꿈치유형
 */

import {
  type KoreanArt,
  type StylePrinciple,
  bilingualStyleLabel,
  indexTechniqueIdsByStyle,
  isDefenseKey,
  normalizeStyleKey,
} from "./styleCore";

/**
 * Elbow style identifiers.
 *
 * @korean 팔꿈치유형식별자
 */
export const ElbowStyle = {
  /** 수평팔꿈치 — horizontal swing across the centre line */
  HORIZONTAL: "horizontal",
  /** 올려팔꿈치 — rising elbow driven up under the chin */
  UPPERCUT: "uppercut",
  /** 돌려팔꿈치 — spinning elbow, the torso turns through the strike */
  SPINNING: "spinning",
  /** 뒤팔꿈치 — back elbow thrown behind the body */
  BACK: "back",
  /** 내려팔꿈치 — descending elbow onto the temple or spine */
  DOWNWARD: "downward",
} as const;

/** Union of every elbow style identifier. */
export type ElbowStyle = (typeof ElbowStyle)[keyof typeof ElbowStyle];

/** Every elbow style, in table order. */
export const ELBOW_STYLES: readonly ElbowStyle[] = Object.values(ElbowStyle);

/** Direction the elbow point travels at impact. */
export type ElbowDirection = "across" | "up" | "around" | "behind" | "down";

/** Authored description of one elbow style. */
export interface ElbowStyleInfo {
  /** English name */
  readonly english: string;
  /** Hangul name */
  readonly korean: string;
  /** Revised Romanization */
  readonly romanized: string;
  /** Korean art the style is authored from */
  readonly sourceArt: KoreanArt;
  /** Travel direction of the elbow point */
  readonly direction: ElbowDirection;
  /** Peak pelvis yaw (radians) that drives the strike */
  readonly peakYaw: number;
  /** Biomechanical principle */
  readonly principle: StylePrinciple;
}

/**
 * Authored metadata for every elbow style.
 *
 * @korean 팔꿈치유형정보
 */
export const ELBOW_STYLE_INFO: Readonly<Record<ElbowStyle, ElbowStyleInfo>> = {
  horizontal: {
    english: "Horizontal Elbow",
    korean: "수평팔꿈치",
    romanized: "supyeong-palkkumchi",
    sourceArt: "Taekwondo",
    direction: "across",
    peakYaw: -0.7,
    principle: {
      korean: "골반을 돌려 팔꿈치 끝을 옆으로 내지른다.",
      english: "Turn the hips and drive the point of the elbow across.",
    },
  },
  uppercut: {
    english: "Rising Elbow",
    korean: "올려팔꿈치",
    romanized: "ollyeo-palkkumchi",
    sourceArt: "Taekwondo",
    direction: "up",
    peakYaw: -0.6,
    principle: {
      korean: "무릎을 펴며 팔꿈치를 턱 아래로 밀어 올린다.",
      english: "Extend the legs and drive the elbow up under the chin.",
    },
  },
  spinning: {
    english: "Spinning Elbow",
    korean: "돌려팔꿈치",
    romanized: "dollyeo-palkkumchi",
    sourceArt: "Gongkwon Yusul",
    direction: "around",
    peakYaw: -1.5,
    principle: {
      korean: "몸을 크게 돌려 회전력을 팔꿈치에 싣는다.",
      english: "Rotate the whole body so the elbow carries the spin.",
    },
  },
  back: {
    english: "Back Elbow",
    korean: "뒤팔꿈치",
    romanized: "dwi-palkkumchi",
    sourceArt: "Gongkwon Yusul",
    direction: "behind",
    peakYaw: 1.2,
    principle: {
      korean: "몸을 돌린 뒤 팔꿈치를 등 뒤로 내지른다.",
      english: "Turn away, then throw the elbow straight back.",
    },
  },
  downward: {
    english: "Descending Elbow",
    korean: "내려팔꿈치",
    romanized: "naeryeo-palkkumchi",
    sourceArt: "Hapkido",
    direction: "down",
    peakYaw: -0.45,
    principle: {
      korean: "높이 든 팔꿈치를 체중과 함께 아래로 내려찍는다.",
      english: "Raise the elbow high, then drop it down with the body weight.",
    },
  },
};

/** Elbow style of a combat animation key (generic `AnimationType` names). */
export const ELBOW_STYLE_BY_ANIMATION_KEY: Readonly<
  Record<string, ElbowStyle>
> = {
  elbow_strike: ElbowStyle.HORIZONTAL,
  elbow_uppercut: ElbowStyle.UPPERCUT,
  spinning_elbow: ElbowStyle.SPINNING,
  spinning_back_elbow: ElbowStyle.BACK,
  temple_elbow: ElbowStyle.DOWNWARD,
  spinal_elbow: ElbowStyle.DOWNWARD,
  crushing_elbow: ElbowStyle.DOWNWARD,
  brachial_elbow: ElbowStyle.HORIZONTAL,
};

/** Elbow style of a technique ID. */
export const ELBOW_STYLE_BY_TECHNIQUE_ID: Readonly<
  Record<string, ElbowStyle>
> = {
  geon_elbow_smash: ElbowStyle.UPPERCUT, // rising smash to the jaw line
  son_spinning_elbow: ElbowStyle.SPINNING,
};

/**
 * Keyword fallbacks for elbow keys not named in either table.
 *
 * @korean 팔꿈치키워드
 */
const ELBOW_KEYWORD_STYLES: readonly (readonly [RegExp, ElbowStyle])[] = [
  [/spinning_back|back_elbow|dwi_?palkkumchi/, ElbowStyle.BACK],
  [/spinning|dollyeo/, ElbowStyle.SPINNING],
  [/temple|spinal|crushing|smash|down|naeryeo/, ElbowStyle.DOWNWARD],
  [/uppercut|up|rising|ollyeo/, ElbowStyle.UPPERCUT],
  [/elbow|palkkumchi/, ElbowStyle.HORIZONTAL],
];

/**
 * Resolve the elbow style for a technique ID or animation key.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns The elbow style, or `null` for non-elbow keys
 *
 * @korean 팔꿈치유형조회
 */
export function getElbowStyle(
  nameOrId: string | null | undefined,
): ElbowStyle | null {
  if (!nameOrId) return null;
  const key = normalizeStyleKey(nameOrId);
  // A defence borrows the technique's name: `elbow_lock_defense` blocks an
  // elbow lock, it is not one.
  if (isDefenseKey(key)) return null;
  const direct =
    ELBOW_STYLE_BY_TECHNIQUE_ID[key] ?? ELBOW_STYLE_BY_ANIMATION_KEY[key];
  if (direct) return direct;
  for (const [pattern, style] of ELBOW_KEYWORD_STYLES) {
    if (pattern.test(key)) return style;
  }
  return null;
}

/**
 * Bilingual label for an elbow style, for tooltips and training callouts.
 *
 * @param style - Elbow style
 * @returns `"수평팔꿈치 · Horizontal Elbow"`
 *
 * @korean 팔꿈치유형이름
 */
export function getElbowStyleLabel(style: ElbowStyle): string {
  const info = ELBOW_STYLE_INFO[style];
  return bilingualStyleLabel(info.korean, info.english);
}

/** Technique IDs authored with a given elbow style. */
export function getTechniqueIdsForElbowStyle(
  style: ElbowStyle,
): readonly string[] {
  return ELBOW_STYLE_INDEX[style];
}

const ELBOW_STYLE_INDEX: Readonly<Record<ElbowStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(ELBOW_STYLES, ELBOW_STYLE_BY_TECHNIQUE_ID);
