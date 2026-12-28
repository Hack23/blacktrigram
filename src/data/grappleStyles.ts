/**
 * Korean grappling taxonomy (관절기 · 조르기 · 클린치).
 *
 * Every grapple clip used to render one shared "hands forward" pose, so a
 * Hapkido 손목꺾기 (wrist lock), a 유도 삼각조르기 (triangle choke) and a
 * 씨름 클린치 (body lock) were frame-for-frame identical. This table gives each
 * mechanical family its own authored grip geometry, torso rotation and stance,
 * the same way {@link ./punchStyles} and {@link ./kickStyles} do for strikes.
 *
 * @module data/grappleStyles
 * @category Combat Data
 * @korean 관절기유형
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
 * Grapple style identifiers.
 *
 * Values are stable strings: they are persisted in animation fixtures, so
 * prefer adding a style over renaming one.
 *
 * @korean 관절기유형식별자
 */
export const GrappleStyle = {
  /** 손목꺾기 — wrist lock / wrist twist (Hapkido, Gongkwon Yusul) */
  WRIST_LOCK: "wrist_lock",
  /** 소원꺾기 — small-circle wrist lock, the Hapkido signature */
  SMALL_CIRCLE: "small_circle",
  /** 손가락꺾기 — finger lock and finger break */
  FINGER_LOCK: "finger_lock",
  /** 팔꿈치꺾기 — elbow lock and hyperextension */
  ELBOW_LOCK: "elbow_lock",
  /** 팔꺾기 — arm bar / straight arm lock */
  ARM_BAR: "arm_bar",
  /** 어깨꺾기 — shoulder lock and shoulder manipulation */
  SHOULDER_LOCK: "shoulder_lock",
  /** 목꺾기 — cervical crank and jaw dislocation */
  NECK_CRANK: "neck_crank",
  /** 뒤조르기 — rear choke (rear naked, carotid, sleeper) */
  CHOKE_REAR: "choke_rear",
  /** 앞조르기 — front choke (guillotine, front headlock) */
  CHOKE_FRONT: "choke_front",
  /** 삼각조르기 — triangle choke from the guard */
  CHOKE_TRIANGLE: "choke_triangle",
  /** 클린치 — body lock, clinch, mountain lock (씨름 얼싸안기) */
  CLINCH: "clinch",
  /** 다리잡기 — leg pick and ankle pick (씨름 다리잡기) */
  LEG_PICK: "leg_pick",
} as const;

/** Union of every grapple style identifier. */
export type GrappleStyle = (typeof GrappleStyle)[keyof typeof GrappleStyle];

/** Every grapple style, in table order. */
export const GRAPPLE_STYLES: readonly GrappleStyle[] = Object.values(GrappleStyle);

/** Mechanical intent of a grapple style. */
export type GrappleKind = "lock" | "choke" | "clinch" | "pick";

/** Authored description of one grapple style. */
export interface GrappleStyleInfo {
  /** English name */
  readonly english: string;
  /** Hangul name */
  readonly korean: string;
  /** Revised Romanization */
  readonly romanized: string;
  /** Korean art the style is authored from */
  readonly sourceArt: KoreanArt;
  /** Mechanical intent */
  readonly kind: GrappleKind;
  /** Whether the grip is applied behind the opponent */
  readonly behind: boolean;
  /** Biomechanical principle */
  readonly principle: StylePrinciple;
}

/**
 * Authored metadata for every grapple style.
 *
 * @korean 관절기유형정보
 */
export const GRAPPLE_STYLE_INFO: Readonly<Record<GrappleStyle, GrappleStyleInfo>> = {
  wrist_lock: {
    english: "Wrist Lock",
    korean: "손목꺾기",
    romanized: "sonmok-kkeokgi",
    sourceArt: "Hapkido",
    kind: "lock",
    behind: false,
    principle: {
      korean: "손목을 바깥으로 비틀어 팔꿈치를 펴고 어깨를 고정한다.",
      english:
        "Twist the wrist outward so the elbow straightens and the shoulder locks.",
    },
  },
  small_circle: {
    english: "Small Circle Lock",
    korean: "소원꺾기",
    romanized: "sowon-kkeokgi",
    sourceArt: "Hapkido",
    kind: "lock",
    behind: false,
    principle: {
      korean: "작은 원을 그리며 손목을 돌려 상대의 중심을 무너뜨린다.",
      english:
        "Trace a small circle with the wrist to break the opponent's balance.",
    },
  },
  finger_lock: {
    english: "Finger Lock",
    korean: "손가락꺾기",
    romanized: "songarak-kkeokgi",
    sourceArt: "Hapkido",
    kind: "lock",
    behind: false,
    principle: {
      korean: "손가락을 하나씩 분리해 꺾어 손 전체를 통제한다.",
      english: "Isolate one finger and fold it back to control the whole hand.",
    },
  },
  elbow_lock: {
    english: "Elbow Lock",
    korean: "팔꿈치꺾기",
    romanized: "palkkumchi-kkeokgi",
    sourceArt: "Hapkido",
    kind: "lock",
    behind: false,
    principle: {
      korean: "팔꿈치를 몸 가까이 붙여 과신전으로 어깨까지 잠근다.",
      english:
        "Clamp the elbow against the body and hyperextend it into a shoulder lock.",
    },
  },
  arm_bar: {
    english: "Arm Bar",
    korean: "팔꺾기",
    romanized: "pal-kkeokgi",
    sourceArt: "Yudo",
    kind: "lock",
    behind: false,
    principle: {
      korean: "상대 팔을 곧게 펴 겨드랑이에 끼우고 아래로 눌러 잠근다.",
      english:
        "Straighten the arm, trap it under the armpit, and press down to lock it.",
    },
  },
  shoulder_lock: {
    english: "Shoulder Lock",
    korean: "어깨꺾기",
    romanized: "eokkae-kkeokgi",
    sourceArt: "Gongkwon Yusul",
    kind: "lock",
    behind: true,
    principle: {
      korean: "팔을 등 뒤로 돌려 어깨 관절을 비틀어 제압한다.",
      english: "Wring the arm behind the back to twist the shoulder joint.",
    },
  },
  neck_crank: {
    english: "Neck Crank",
    korean: "목꺾기",
    romanized: "mok-kkeokgi",
    sourceArt: "Gongkwon Yusul",
    kind: "lock",
    behind: false,
    principle: {
      korean: "머리와 턱을 함께 돌려 경추를 비틀어 균형을 무너뜨린다.",
      english:
        "Turn the head and jaw together to crank the cervical spine off balance.",
    },
  },
  choke_rear: {
    english: "Rear Choke",
    korean: "뒤조르기",
    romanized: "dwi-joreugi",
    sourceArt: "Yudo",
    kind: "choke",
    behind: true,
    principle: {
      korean: "등 뒤에서 팔을 목에 걸고 가슴을 밀어 넣어 조인다.",
      english:
        "From behind, thread the arm under the chin and squeeze the chest in.",
    },
  },
  choke_front: {
    english: "Front Choke",
    korean: "앞조르기",
    romanized: "ap-joreugi",
    sourceArt: "Gongkwon Yusul",
    kind: "choke",
    behind: false,
    principle: {
      korean: "머리를 겨드랑이에 넣고 아래로 눌러 기요틴으로 조인다.",
      english:
        "Tuck the head under the armpit and press down into a guillotine choke.",
    },
  },
  choke_triangle: {
    english: "Triangle Choke",
    korean: "삼각조르기",
    romanized: "samgak-joreugi",
    sourceArt: "Yudo",
    kind: "choke",
    behind: false,
    principle: {
      korean: "다리로 삼각형을 만들어 목과 한쪽 팔을 동시에 조인다.",
      english:
        "Lock a triangle with the legs to squeeze the neck and one arm together.",
    },
  },
  clinch: {
    english: "Clinch",
    korean: "클린치",
    romanized: "kullinchi",
    sourceArt: "Ssireum",
    kind: "clinch",
    behind: false,
    principle: {
      korean: "허리와 목덜미를 끌어안아 상대 중심을 몸에 붙인다.",
      english: "Wrap the waist and collar to glue the opponent's centre to you.",
    },
  },
  leg_pick: {
    english: "Leg Pick",
    korean: "다리잡기",
    romanized: "dari-japgi",
    sourceArt: "Ssireum",
    kind: "pick",
    behind: false,
    principle: {
      korean: "낮게 앉아 발목을 낚아채 상대 다리를 끌어당긴다.",
      english: "Drop low, snatch the ankle, and drag the opponent's leg away.",
    },
  },
};

/** Grapple style of a combat animation key (generic `AnimationType` names). */
export const GRAPPLE_STYLE_BY_ANIMATION_KEY: Readonly<
  Record<string, GrappleStyle>
> = {
  joint_lock: GrappleStyle.WRIST_LOCK,
  wrist_lock: GrappleStyle.WRIST_LOCK,
  wrist_lock_strike: GrappleStyle.WRIST_LOCK,
  wrist_twist_counter: GrappleStyle.WRIST_LOCK,
  small_circle_lock: GrappleStyle.SMALL_CIRCLE,
  finger_lock: GrappleStyle.FINGER_LOCK,
  finger_break: GrappleStyle.FINGER_LOCK,
  elbow_lock: GrappleStyle.ELBOW_LOCK,
  elbow_hyperextend: GrappleStyle.ELBOW_LOCK,
  arm_bar: GrappleStyle.ARM_BAR,
  flowing_arm_bar: GrappleStyle.ARM_BAR,
  shoulder_lock: GrappleStyle.SHOULDER_LOCK,
  shoulder_manipulation: GrappleStyle.SHOULDER_LOCK,
  cervical_twist: GrappleStyle.NECK_CRANK,
  jaw_dislocation: GrappleStyle.NECK_CRANK,
  choke: GrappleStyle.CHOKE_REAR,
  rear_naked_choke: GrappleStyle.CHOKE_REAR,
  carotid_choke: GrappleStyle.CHOKE_REAR,
  sleeper_hold: GrappleStyle.CHOKE_REAR,
  guillotine_choke: GrappleStyle.CHOKE_FRONT,
  triangle_choke: GrappleStyle.CHOKE_TRIANGLE,
  clinch: GrappleStyle.CLINCH,
  grapple: GrappleStyle.CLINCH,
  mountain_lock: GrappleStyle.CLINCH,
  earth_embrace: GrappleStyle.CLINCH,
  ankle_pick: GrappleStyle.LEG_PICK,
};

/** Grapple style of a technique ID. */
export const GRAPPLE_STYLE_BY_TECHNIQUE_ID: Readonly<
  Record<string, GrappleStyle>
> = {
  tae_wrist_lock: GrappleStyle.WRIST_LOCK,
  gam_wrist_twist_counter: GrappleStyle.WRIST_LOCK,
  darkops_wrist_lock: GrappleStyle.WRIST_LOCK,
  tae_small_circle: GrappleStyle.SMALL_CIRCLE,
  tae_finger_lock: GrappleStyle.FINGER_LOCK,
  tae_elbow_lock: GrappleStyle.ELBOW_LOCK,
  tae_arm_bar: GrappleStyle.ARM_BAR,
  tae_shoulder_lock: GrappleStyle.SHOULDER_LOCK,
  taekwondo_wrist_lock: GrappleStyle.WRIST_LOCK,
  darkops_jaw_dislocation: GrappleStyle.NECK_CRANK,
  darkops_silent_carotid: GrappleStyle.CHOKE_REAR,
  darkops_rear_choke: GrappleStyle.CHOKE_REAR,
  gan_mountain_stance_lock: GrappleStyle.CLINCH,
  gon_earth_embrace: GrappleStyle.CLINCH,
  gon_body_lock_takedown: GrappleStyle.CLINCH,
  gon_ankle_pick: GrappleStyle.LEG_PICK,
};

/**
 * Keyword fallbacks for grapple keys not named in either table.
 *
 * Order matters: the most specific mechanic is tested first so a
 * `small_circle_lock` never falls through to the generic wrist lock.
 *
 * @korean 관절기키워드
 */
const GRAPPLE_KEYWORD_STYLES: readonly (readonly [RegExp, GrappleStyle])[] = [
  [/small_?circle|sowon/, GrappleStyle.SMALL_CIRCLE],
  [/finger/, GrappleStyle.FINGER_LOCK],
  [/hyperextend|elbow_lock|palkkumchi/, GrappleStyle.ELBOW_LOCK],
  [/arm_?bar|straight_arm/, GrappleStyle.ARM_BAR],
  [/shoulder/, GrappleStyle.SHOULDER_LOCK],
  [/jaw|cervical|neck_?crank/, GrappleStyle.NECK_CRANK],
  [/guillotine|front_?choke|headlock/, GrappleStyle.CHOKE_FRONT],
  [/triangle/, GrappleStyle.CHOKE_TRIANGLE],
  [/choke|carotid|sleeper/, GrappleStyle.CHOKE_REAR],
  [/ankle|leg_?pick|dari_?japgi/, GrappleStyle.LEG_PICK],
  [/clinch|embrace|mountain_lock|body_lock/, GrappleStyle.CLINCH],
  [/wrist|joint_lock/, GrappleStyle.WRIST_LOCK],
];

/**
 * Resolve the grapple style for a technique ID or animation key.
 *
 * Technique IDs win over generic animation keys so an authored technique keeps
 * its biomechanics even when its combat `AnimationType` is shared. Defence keys
 * (`joint_lock_defense`) return `null`: they are blocks, not locks.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns The grapple style, or `null` for non-grapple keys
 *
 * @korean 관절기유형조회
 */
export function getGrappleStyle(nameOrId: string | null | undefined): GrappleStyle | null {
  if (!nameOrId) return null;
  const key = normalizeStyleKey(nameOrId);
  if (isDefenseKey(key)) return null;
  const direct =
    GRAPPLE_STYLE_BY_TECHNIQUE_ID[key] ?? GRAPPLE_STYLE_BY_ANIMATION_KEY[key];
  if (direct) return direct;
  for (const [pattern, style] of GRAPPLE_KEYWORD_STYLES) {
    if (pattern.test(key)) return style;
  }
  return null;
}

/**
 * Bilingual label for a grapple style, for tooltips and training callouts.
 *
 * @param style - Grapple style
 * @returns `"손목꺾기 · Wrist Lock"`
 *
 * @korean 관절기유형이름
 */
export function getGrappleStyleLabel(style: GrappleStyle): string {
  const info = GRAPPLE_STYLE_INFO[style];
  return bilingualStyleLabel(info.korean, info.english);
}

/** Technique IDs authored with a given grapple style. */
export function getTechniqueIdsForGrappleStyle(
  style: GrappleStyle,
): readonly string[] {
  return GRAPPLE_STYLE_INDEX[style];
}

const GRAPPLE_STYLE_INDEX: Readonly<Record<GrappleStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(GRAPPLE_STYLES, GRAPPLE_STYLE_BY_TECHNIQUE_ID);
