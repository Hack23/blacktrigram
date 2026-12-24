/**
 * Korean throwing taxonomy (던지기 · 메치기 · 넘어뜨리기).
 *
 * 씨름 (Ssireum), 유도 (Yudo) and 합기도 (Hapkido) throws all used to render one
 * shared two-hand-forward pose, which is why a 허리치기 hip throw and a
 * 발걸기 leg reap animated identically. This table gives each throw family the
 * entry, the hip/shoulder loading direction and the finish it actually uses.
 *
 * @module data/throwStyles
 * @category Combat Data
 * @korean 던지기유형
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
 * Throw style identifiers.
 *
 * @korean 던지기유형식별자
 */
export const ThrowStyle = {
  /** 허리치기 — hip throw / hip wheel (유도 허리치기) */
  HIP_THROW: "hip_throw",
  /** 어깨치기 — shoulder throw / spiral shoulder throw */
  SHOULDER_THROW: "shoulder_throw",
  /** 발걸기 — leg reap, redirecting and rooting takedowns */
  LEG_REAP: "leg_reap",
  /** 희생던지기 — sacrifice throw (pull the opponent over your own fall) */
  SACRIFICE: "sacrifice",
  /** 몸메치기 — body-lock slam: lift and drop the opponent */
  BODY_DROP: "body_drop",
  /** 내려찍기 — mounted ground pound driven down onto a fallen opponent */
  MOUNT_PRESS: "mount_press",
} as const;

/** Union of every throw style identifier. */
export type ThrowStyle = (typeof ThrowStyle)[keyof typeof ThrowStyle];

/** Every throw style, in table order. */
export const THROW_STYLES: readonly ThrowStyle[] = Object.values(ThrowStyle);

/** How a throw attacker finishes the technique. */
export type ThrowFinish =
  | "hip_load" // hips under the centre of mass
  | "shoulder_load" // opponent loaded across the back
  | "reap" // leg blocks the opponent's step
  | "sacrifice" // attacker drops to the floor
  | "drop" // lift and drop straight down
  | "press"; // drive down from mount

/** Authored description of one throw style. */
export interface ThrowStyleInfo {
  /** English name */
  readonly english: string;
  /** Hangul name */
  readonly korean: string;
  /** Revised Romanization */
  readonly romanized: string;
  /** Korean art the style is authored from */
  readonly sourceArt: KoreanArt;
  /** How the technique finishes */
  readonly finish: ThrowFinish;
  /** Whether the attacker's hips drop below the opponent's centre */
  readonly dropsLow: boolean;
  /** Biomechanical principle */
  readonly principle: StylePrinciple;
}

/**
 * Authored metadata for every throw style.
 *
 * @korean 던지기유형정보
 */
export const THROW_STYLE_INFO: Readonly<Record<ThrowStyle, ThrowStyleInfo>> = {
  hip_throw: {
    english: "Hip Throw",
    korean: "허리치기",
    romanized: "heori-chigi",
    sourceArt: "Yudo",
    finish: "hip_load",
    dropsLow: true,
    principle: {
      korean: "상대를 등에 싣고 허리를 낮춰 골반으로 던진다.",
      english: "Load the opponent on your back and lower the hips to throw.",
    },
  },
  shoulder_throw: {
    english: "Shoulder Throw",
    korean: "어깨치기",
    romanized: "eokkae-chigi",
    sourceArt: "Yudo",
    finish: "shoulder_load",
    dropsLow: true,
    principle: {
      korean: "상대 팔을 잡아 어깨 위로 실어 회전하며 던진다.",
      english:
        "Trap the arm, load it across the shoulder, and rotate into the throw.",
    },
  },
  leg_reap: {
    english: "Leg Reap Takedown",
    korean: "발걸기",
    romanized: "bal-geolgi",
    sourceArt: "Ssireum",
    finish: "reap",
    dropsLow: false,
    principle: {
      korean: "상대 걸음에 발을 걸고 몸을 틀어 넘어뜨린다.",
      english: "Hook the opponent's stepping leg and rotate them to the floor.",
    },
  },
  sacrifice: {
    english: "Sacrifice Throw",
    korean: "희생던지기",
    romanized: "huisaeng-deonjigi",
    sourceArt: "Yudo",
    finish: "sacrifice",
    dropsLow: true,
    principle: {
      korean: "내 몸을 먼저 낮춰 상대를 위로 넘겨 던진다.",
      english: "Drop your own weight first so the opponent rotates over the top.",
    },
  },
  body_drop: {
    english: "Body Lock Slam",
    korean: "몸메치기",
    romanized: "mom-mechigi",
    sourceArt: "Ssireum",
    finish: "drop",
    dropsLow: false,
    principle: {
      korean: "허리를 감아 들어 올린 뒤 몸을 낮춰 내려 꽂는다.",
      english: "Wrap the waist, lift the opponent, then drop them straight down.",
    },
  },
  mount_press: {
    english: "Mounted Press",
    korean: "내려찍기",
    romanized: "naeryeo-jjikgi",
    sourceArt: "Gongkwon Yusul",
    finish: "press",
    dropsLow: true,
    principle: {
      korean: "누른 자세에서 체중을 실어 아래로 내려찍는다.",
      english: "From the mounted position, drive the body weight down.",
    },
  },
};

/** Throw style of a combat animation key (generic `AnimationType` names). */
export const THROW_STYLE_BY_ANIMATION_KEY: Readonly<
  Record<string, ThrowStyle>
> = {
  throw: ThrowStyle.HIP_THROW,
  hip_throw: ThrowStyle.HIP_THROW,
  hip_wheel_throw: ThrowStyle.HIP_THROW,
  ssireum_throw: ThrowStyle.SHOULDER_THROW,
  spiral_shoulder_throw: ThrowStyle.SHOULDER_THROW,
  takedown: ThrowStyle.LEG_REAP,
  redirect_throw: ThrowStyle.LEG_REAP,
  rooting_takedown: ThrowStyle.LEG_REAP,
  sacrifice_throw: ThrowStyle.SACRIFICE,
  silent_takedown: ThrowStyle.SACRIFICE,
  slam: ThrowStyle.BODY_DROP,
  body_lock_slam: ThrowStyle.BODY_DROP,
  body_lock_takedown: ThrowStyle.BODY_DROP,
  ground_pound: ThrowStyle.MOUNT_PRESS,
};

/** Throw style of a technique ID. */
export const THROW_STYLE_BY_TECHNIQUE_ID: Readonly<
  Record<string, ThrowStyle>
> = {
  gam_hip_throw: ThrowStyle.HIP_THROW,
  gam_redirect_throw: ThrowStyle.LEG_REAP,
  gon_ssireum_throw: ThrowStyle.SHOULDER_THROW,
  gon_sacrifice_throw: ThrowStyle.SACRIFICE,
  gon_body_lock_takedown: ThrowStyle.BODY_DROP,
  gon_ground_pound: ThrowStyle.MOUNT_PRESS,
  jeongbo_precision_takedown: ThrowStyle.LEG_REAP,
  jojik_brutal_takedown: ThrowStyle.LEG_REAP,
};

/**
 * Keyword fallbacks for throw keys not named in either table.
 *
 * @korean 던지기키워드
 */
const THROW_KEYWORD_STYLES: readonly (readonly [RegExp, ThrowStyle])[] = [
  [/ground_?pound|mount|press/, ThrowStyle.MOUNT_PRESS],
  [/sacrifice|silent_?takedown|sutemi/, ThrowStyle.SACRIFICE],
  [/slam|body_?lock|drop/, ThrowStyle.BODY_DROP],
  [/hip|heori|wheel/, ThrowStyle.HIP_THROW],
  [/shoulder|spiral|ssireum|eokkae/, ThrowStyle.SHOULDER_THROW],
  [/reap|takedown|redirect|rooting/, ThrowStyle.LEG_REAP],
];

/**
 * Resolve the throw style for a technique ID or animation key.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns The throw style, or `null` for non-throws
 *
 * @korean 던지기유형조회
 */
export function getThrowStyle(nameOrId: string | null | undefined): ThrowStyle | null {
  if (!nameOrId) return null;
  const key = normalizeStyleKey(nameOrId);
  if (isDefenseKey(key)) return null;
  const direct =
    THROW_STYLE_BY_TECHNIQUE_ID[key] ?? THROW_STYLE_BY_ANIMATION_KEY[key];
  if (direct) return direct;
  for (const [pattern, style] of THROW_KEYWORD_STYLES) {
    if (pattern.test(key)) return style;
  }
  return null;
}

/**
 * Bilingual label for a throw style, for tooltips and training callouts.
 *
 * @param style - Throw style
 * @returns `"허리치기 · Hip Throw"`
 *
 * @korean 던지기유형이름
 */
export function getThrowStyleLabel(style: ThrowStyle): string {
  const info = THROW_STYLE_INFO[style];
  return bilingualStyleLabel(info.korean, info.english);
}

/** Technique IDs authored with a given throw style. */
export function getTechniqueIdsForThrowStyle(
  style: ThrowStyle,
): readonly string[] {
  return THROW_STYLE_INDEX[style];
}

const THROW_STYLE_INDEX: Readonly<Record<ThrowStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(THROW_STYLES, THROW_STYLE_BY_TECHNIQUE_ID);
