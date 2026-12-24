/**
 * Korean Punch-Style Taxonomy (주먹 기법 유형)
 *
 * Single source of truth for the *mechanical style* of every hand strike in
 * Black Trigram. The technique ID alone cannot describe how a strike travels
 * (a `*_strike` name says nothing about whether it is a straight, hook,
 * backfist, or palm-heel), so gameplay, animation, and UI resolve the style
 * from this table instead of guessing from English keywords.
 *
 * Each style carries the Korean term (한글), Revised Romanization, English
 * meaning, the striking hand, the biomechanical family used by the canonical
 * animation system, the authored hand pose, and the martial art it comes from.
 *
 * 한국 무술 주먹 기법을 유형으로 분류한 기준표.
 * 기술 이름이 아니라 실제 역학(직선·갈고리·등주먹·장권 등)으로 분류한다.
 *
 * @module data/punchStyles
 * @category Combat Data
 * @korean 주먹기법유형
 */

import {
  type KoreanArt,
  indexTechniqueIdsByStyle,
  isDefenseKey,
  normalizeStyleKey,
} from "./styleCore";

/**
 * Biomechanical family a punch style renders through.
 *
 * - `punch` — closed-fist strikes driven by the knuckles (정권·갈고리·등주먹 등)
 * - `pressure` — open-hand or precision strikes (장권·관수·손날·급소누르기 등)
 *
 * @korean 타격계열
 */
export type PunchFamily = "punch" | "pressure";

/** Striking hand for a punch style. */
export type PunchHand = "left" | "right" | "both";

/** Travel path of the striking limb. */
export type PunchArc =
  | "linear" // 직선 — straight thrust
  | "lateral" // 횡방향 — horizontal arc
  | "rising" // 상승 — low to high
  | "descending" // 하강 — high to low
  | "rotational" // 회전 — hip-driven swing
  | "pressing"; // 압박 — short press into a vital point

/**
 * Punch style identifiers.
 *
 * Values are stable strings because they are persisted in animation and test
 * fixtures; prefer adding a new style over renaming an existing one.
 *
 * @korean 주먹유형
 */
export const PunchStyle = {
  /** 정권지르기 — rear-hand straight punch (Taekwondo) */
  STRAIGHT: "straight",
  /** 반대정권지르기 — opposite (left) power straight */
  CROSS: "cross",
  /** 앞손지르기 — lead-hand straight snap (Taekwondo sparring) */
  LEAD_STRAIGHT: "lead_straight",
  /** 받아치기 — timed counter straight (Hapkido / Taekwondo) */
  COUNTER: "counter",
  /** 갈고리주먹 — horizontal hook (공권유술 / Gongkwon Yusul) */
  HOOK: "hook",
  /** 올려치기 — rising uppercut (Taekwondo) */
  UPPERCUT: "uppercut",
  /** 엎어지르기 — overhand descending punch (Taekwondo) */
  OVERHAND: "overhand",
  /** 등주먹치기 — backfist snap (Taekwondo) */
  BACKFIST: "backfist",
  /** 메주먹치기 — hammer-fist (Taekwondo / Hapkido) */
  HAMMER: "hammer",
  /** 일지권 — single-knuckle nerve strike (Hapkido 급소) */
  KNUCKLE: "knuckle",
  /** 손끝찌르기 — spear-hand thrust (Taekwondo 관수) */
  SPEAR_HAND: "spear_hand",
  /** 장권 — palm-heel strike (Taekwondo) */
  PALM_HEEL: "palm_heel",
  /** 손날치기 — knife-hand strike (Taekwondo / Hapkido) */
  KNIFE_HAND: "knife_hand",
  /** 급소누르기 — pressure-point press (Hapkido) */
  FINGER_PRESS: "finger_press",
  /** 두손밀기 — two-palm push (Taekkyon 밀기) */
  TWO_PALM_PUSH: "two_palm_push",
  /** 연타 — linked alternating strikes (Taekkyon 결련수) */
  FLURRY: "flurry",
} as const;

/** Union of every punch style identifier. */
export type PunchStyle = (typeof PunchStyle)[keyof typeof PunchStyle];

/**
 * Every punch style, in taxonomy order (straight → hook → vital-point press).
 *
 * @korean 주먹유형목록
 */
export const PUNCH_STYLES: readonly PunchStyle[] = Object.values(PunchStyle);

/**
 * Static description of one punch style.
 *
 * @korean 주먹유형정보
 */
export interface PunchStyleInfo {
  /** Korean term (한글) */
  readonly korean: string;
  /** Revised Romanization (로마자) */
  readonly romanized: string;
  /** English meaning */
  readonly english: string;
  /** Martial art the style is drawn from */
  readonly sourceArt: KoreanArt;
  /** Canonical animation family */
  readonly family: PunchFamily;
  /** Hand that delivers the strike */
  readonly hand: PunchHand;
  /** Authored hand pose (`HandPoseType` value) */
  readonly handPose: string;
  /** Travel path of the strike */
  readonly arc: PunchArc;
  /** One-line mechanical intent, bilingual */
  readonly principle: {
    readonly korean: string;
    readonly english: string;
  };
}

/**
 * Style metadata for every punch style.
 *
 * @korean 주먹유형설명
 */
export const PUNCH_STYLE_INFO: Readonly<Record<PunchStyle, PunchStyleInfo>> = {
  [PunchStyle.STRAIGHT]: {
    korean: "정권지르기",
    romanized: "jeonggwon-jireugi",
    english: "Straight Punch",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "linear",
    principle: {
      korean: "뒤 손을 골반 회전으로 직선 지르기",
      english: "Rear fist driven straight by hip rotation",
    },
  },
  [PunchStyle.CROSS]: {
    korean: "반대정권지르기",
    romanized: "bandae-jeonggwon-jireugi",
    english: "Reverse Straight",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "left",
    handPose: "fist",
    arc: "linear",
    principle: {
      korean: "뒤쪽 어깨를 돌려 반대 손으로 지르는 파워 직선",
      english: "Opposite-side power straight driven by the rear shoulder",
    },
  },
  [PunchStyle.LEAD_STRAIGHT]: {
    korean: "앞손지르기",
    romanized: "apson-jireugi",
    english: "Lead Straight",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "left",
    handPose: "fist",
    arc: "linear",
    principle: {
      korean: "앞 손으로 빠르게 거리를 재는 직선 타격",
      english: "Fast lead-hand straight that measures distance",
    },
  },
  [PunchStyle.COUNTER]: {
    korean: "받아치기",
    romanized: "badachigi",
    english: "Counter Strike",
    sourceArt: "Hapkido",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "linear",
    principle: {
      korean: "상대 공격을 흘리고 되받아치는 짧은 반격",
      english: "Short return strike after yielding to the attack",
    },
  },
  [PunchStyle.HOOK]: {
    korean: "갈고리주먹",
    romanized: "galgori-jumeok",
    english: "Hook Punch",
    sourceArt: "Gongkwon Yusul",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "lateral",
    principle: {
      korean: "팔꿈치를 높여 옆에서 감아 들어가는 횡타",
      english: "High-elbow horizontal arc into the jaw or liver",
    },
  },
  [PunchStyle.UPPERCUT]: {
    korean: "올려치기",
    romanized: "ollyeo-chigi",
    english: "Rising Uppercut",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "rising",
    principle: {
      korean: "무릎을 접었다 펴며 아래에서 턱으로 올려치는 타격",
      english: "Knee-load then rise, driving the fist up into the chin",
    },
  },
  [PunchStyle.OVERHAND]: {
    korean: "엎어지르기",
    romanized: "eop-eo-jireugi",
    english: "Overhand Punch",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "descending",
    principle: {
      korean: "어깨 위에서 대각선 아래로 내리찍는 강타",
      english: "Diagonal downward smash from above the shoulder",
    },
  },
  [PunchStyle.BACKFIST]: {
    korean: "등주먹치기",
    romanized: "deung-jumeok-chigi",
    english: "Backfist Strike",
    sourceArt: "Taekwondo",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "lateral",
    principle: {
      korean: "주먹등으로 관자놀이를 스치는 빠른 채찍 타격",
      english: "Whip-like snap landing the back of the fist on the temple",
    },
  },
  [PunchStyle.HAMMER]: {
    korean: "메주먹치기",
    romanized: "me-jumeok-chigi",
    english: "Hammer Fist",
    sourceArt: "Hapkido",
    family: "punch",
    hand: "right",
    handPose: "fist",
    arc: "descending",
    principle: {
      korean: "주먹 아래면으로 정수리·척추를 내려찍는 타격",
      english: "Bottom-of-fist blow down onto the crown or spine",
    },
  },
  [PunchStyle.KNUCKLE]: {
    korean: "일지권",
    romanized: "iljigwon",
    english: "Single-Knuckle Strike",
    sourceArt: "Hapkido",
    family: "pressure",
    hand: "right",
    handPose: "fist",
    arc: "linear",
    principle: {
      korean: "집게손가락 관절 하나로 신경·급소를 찌르는 타격",
      english: "One knuckle focused into a nerve or vital point",
    },
  },
  [PunchStyle.SPEAR_HAND]: {
    korean: "손끝찌르기",
    romanized: "sonkkeut-jjireugi",
    english: "Spear-Hand Thrust",
    sourceArt: "Taekwondo",
    family: "pressure",
    hand: "right",
    handPose: "spear_hand",
    arc: "linear",
    principle: {
      korean: "손끝을 모아 명치·후두를 관통하는 직선 찌르기",
      english: "Fingertips aligned to pierce the solar plexus or throat",
    },
  },
  [PunchStyle.PALM_HEEL]: {
    korean: "장권",
    romanized: "jang-gwon",
    english: "Palm-Heel Strike",
    sourceArt: "Taekwondo",
    family: "pressure",
    hand: "right",
    handPose: "palm_heel",
    arc: "linear",
    principle: {
      korean: "손바닥 아랫부분으로 턱·명치를 밀어치는 타격",
      english: "Heel of the palm driving into jaw or solar plexus",
    },
  },
  [PunchStyle.KNIFE_HAND]: {
    korean: "손날치기",
    romanized: "sonnal-chigi",
    english: "Knife-Hand Strike",
    sourceArt: "Tang Soo Do",
    // A rigid edge-of-hand strike is percussive, not a penetrating press.
    family: "punch",
    hand: "left",
    handPose: "knife_hand",
    arc: "lateral",
    principle: {
      korean: "손날을 세워 목·관자놀이를 베듯 치는 타격",
      english: "Rigid hand edge cutting into the neck or temple",
    },
  },
  [PunchStyle.FINGER_PRESS]: {
    korean: "급소누르기",
    romanized: "geupso-nureugi",
    english: "Vital-Point Press",
    sourceArt: "Hapkido",
    family: "pressure",
    hand: "right",
    handPose: "palm_heel",
    arc: "pressing",
    principle: {
      korean: "짧게 파고들어 혈도를 압박하는 정밀 타격",
      english: "Short penetrating press into a vital point",
    },
  },
  [PunchStyle.TWO_PALM_PUSH]: {
    korean: "두손밀기",
    romanized: "duson-milgi",
    english: "Two-Palm Push",
    sourceArt: "Taekkyon",
    family: "pressure",
    hand: "both",
    handPose: "palm_heel",
    arc: "linear",
    principle: {
      korean: "두 손바닥으로 상체를 밀어 균형을 무너뜨리는 기술",
      english: "Both palms shove the torso to break balance",
    },
  },
  [PunchStyle.FLURRY]: {
    korean: "연타",
    romanized: "yeonta",
    english: "Linked Flurry",
    sourceArt: "Taekkyon",
    family: "punch",
    hand: "both",
    handPose: "fist",
    arc: "rotational",
    principle: {
      korean: "좌우를 번갈아 이어치는 리듬 연타",
      english: "Rhythmic alternating strikes that never reset to guard",
    },
  },
} as const;

/**
 * Punch style for every technique whose strike lands with the hands.
 *
 * Covers every trigram and Dark Ops hand strike plus the archetype techniques
 * that strike with the hand. Kicks, knees, elbows, locks, throws, and blocks
 * are intentionally absent: their biomechanics are already unambiguous from
 * their `animationType`.
 *
 * The styles span the game's Korean arts — Taekwondo (정권·올려지르기·등주먹),
 * Tang Soo Do (수도), Hapkido (급소·메주먹), Taekkyon (밀기·연타), and
 * Gongkwon Yusul (갈고리주먹) — so a punch reads as the art that authored it.
 *
 * 손을 사용하는 모든 기술의 주먹 유형 (팔꿈치·발차기·관절기는 제외).
 *
 * @korean 기술별주먹유형
 */
export const PUNCH_STYLE_BY_TECHNIQUE_ID: Readonly<Record<string, PunchStyle>> =
  {
    // ☰ Geon (건) — Taekwondo power striking
    geon_heaven_strike: PunchStyle.OVERHAND,
    geon_heavenly_fist: PunchStyle.UPPERCUT,
    geon_palm_strike: PunchStyle.PALM_HEEL,

    // ☱ Tae (태) — Hapkido flowing hand work
    tae_flowing_strikes: PunchStyle.KNIFE_HAND,

    // ☲ Li (리) — precision vital-point striking
    li_flame_spear: PunchStyle.SPEAR_HAND,
    li_temple_strike: PunchStyle.BACKFIST,
    li_nerve_strike: PunchStyle.KNUCKLE,
    li_pressure_point: PunchStyle.FINGER_PRESS,
    li_solar_plexus_strike: PunchStyle.PALM_HEEL,

    // ☳ Jin (진) — explosive Taekwondo speed
    jin_lightning_flash: PunchStyle.LEAD_STRAIGHT,

    // ☴ Son (손) — Taekkyon rhythm and flow
    son_whirlwind_barrage: PunchStyle.FLURRY,
    son_rhythmic_strikes: PunchStyle.KNIFE_HAND,
    son_flowing_push: PunchStyle.TWO_PALM_PUSH,

    // ☵ Gam (감) — Hapkido yielding counters
    gam_water_counter: PunchStyle.COUNTER,

    // ☶ Gan (간) — Hapkido immovable counters
    gan_counter_strike: PunchStyle.COUNTER,

    // ── Dark Ops (암흑작전) — nerve and vital-point assassination ──
    darkops_nerve_paralysis: PunchStyle.KNUCKLE,
    darkops_liver_disruption: PunchStyle.HOOK,
    darkops_kidney_strike: PunchStyle.HOOK,
    darkops_throat_strike: PunchStyle.SPEAR_HAND,
    darkops_solar_plexus_paralyze: PunchStyle.FINGER_PRESS,
    darkops_brachial_plexus_strike: PunchStyle.KNUCKLE,
    darkops_spinal_strike: PunchStyle.HAMMER,
    darkops_temple_strike: PunchStyle.HOOK,
    darkops_ear_strike: PunchStyle.PALM_HEEL,
    darkops_eye_gouge: PunchStyle.SPEAR_HAND,

    // ── Archetype signature techniques (아키타입 고유 기술) ──
    musa_thunder_strike: PunchStyle.STRAIGHT,
    musa_dragon_fist: PunchStyle.KNUCKLE,
    musa_mountain_breaker: PunchStyle.HAMMER,
    amsalja_shadow_strike: PunchStyle.KNUCKLE,
    amsalja_nerve_strike: PunchStyle.KNUCKLE,
    amsalja_deadly_precision: PunchStyle.FINGER_PRESS,
    amsalja_silent_death: PunchStyle.SPEAR_HAND,
    hacker_electric_shock: PunchStyle.LEAD_STRAIGHT,
    hacker_data_strike: PunchStyle.FINGER_PRESS,
    hacker_cyber_overdrive: PunchStyle.FLURRY,
    hacker_system_crash: PunchStyle.PALM_HEEL,
    jeongbo_tactical_strike: PunchStyle.KNUCKLE,
    jeongbo_counter_intelligence: PunchStyle.COUNTER,
    jeongbo_psychological_warfare: PunchStyle.FINGER_PRESS,
    jeongbo_intelligence_strike: PunchStyle.SPEAR_HAND,
    jojik_street_brawl: PunchStyle.HOOK,
    jojik_improvised_weapon: PunchStyle.HAMMER,
    jojik_ruthless_assault: PunchStyle.HOOK,
  };

/**
 * Punch style for generic combat `AnimationType` keys.
 *
 * Used when only an animation key is available (AI fallbacks, legacy data).
 * Technique IDs always take precedence over these generic keys.
 *
 * @korean 애니메이션별주먹유형
 */
export const PUNCH_STYLE_BY_ANIMATION_KEY: Readonly<Record<string, PunchStyle>> =
  {
    jab: PunchStyle.STRAIGHT,
    straight: PunchStyle.STRAIGHT,
    cross: PunchStyle.CROSS,
    lightning_strike: PunchStyle.LEAD_STRAIGHT,
    flowing_cross: PunchStyle.KNIFE_HAND,
    counter_strike: PunchStyle.COUNTER,
    counter_attack: PunchStyle.COUNTER,
    water_counter: PunchStyle.COUNTER,
    rock_counter: PunchStyle.COUNTER,
    hook: PunchStyle.HOOK,
    uppercut: PunchStyle.UPPERCUT,
    thunderous_uppercut: PunchStyle.UPPERCUT,
    overhand: PunchStyle.OVERHAND,
    heaven_strike: PunchStyle.OVERHAND,
    backfist: PunchStyle.BACKFIST,
    temple_strike: PunchStyle.BACKFIST,
    hammer_fist: PunchStyle.HAMMER,
    hammer: PunchStyle.HAMMER,
    palm_strike: PunchStyle.PALM_HEEL,
    solar_plexus_strike: PunchStyle.PALM_HEEL,
    ear_strike: PunchStyle.PALM_HEEL,
    spear_hand_strike: PunchStyle.SPEAR_HAND,
    throat_strike: PunchStyle.SPEAR_HAND,
    eye_gouge: PunchStyle.SPEAR_HAND,
    nerve_strike: PunchStyle.KNUCKLE,
    nerve_strike_counter: PunchStyle.KNUCKLE,
    nerve_paralysis: PunchStyle.KNUCKLE,
    shadow_nerve_strike: PunchStyle.KNUCKLE,
    dragon_fist: PunchStyle.KNUCKLE,
    liver_disruption: PunchStyle.HOOK,
    pressure_point_strike: PunchStyle.FINGER_PRESS,
    pressure_point_chain: PunchStyle.FINGER_PRESS,
    pressure_counter: PunchStyle.FINGER_PRESS,
    flowing_push: PunchStyle.TWO_PALM_PUSH,
    rapid_barrage: PunchStyle.FLURRY,
    rhythmic_strikes: PunchStyle.KNIFE_HAND,
    shocking_counter: PunchStyle.COUNTER,
    shocking_hammer_fist: PunchStyle.HAMMER,
    avalanche_hammer: PunchStyle.HAMMER,
    mountain_breaker: PunchStyle.HAMMER,
    solar_plexus_spear: PunchStyle.SPEAR_HAND,
    phoenix_eye_strike: PunchStyle.SPEAR_HAND,
    li_solar_plexus: PunchStyle.PALM_HEEL,
    penetrating_palm_rush: PunchStyle.PALM_HEEL,
    tidal_wave_palm: PunchStyle.PALM_HEEL,
    stone_wall_thrust: PunchStyle.PALM_HEEL,
    geon_palm_strike: PunchStyle.PALM_HEEL,
    // 급소 타격 — nerve and vital-point strikes read as the hand shape that
    // delivers them: a one-knuckle press, a spear-hand thrust, or a hammer blow.
    jugular_strike: PunchStyle.SPEAR_HAND,
    larynx_crush: PunchStyle.SPEAR_HAND,
    occipital_strike: PunchStyle.HAMMER,
    spleen_rupture: PunchStyle.HOOK,
    brachial_plexus: PunchStyle.KNUCKLE,
    // AI / dark-ops generic attack keys: each is authored onto the punch style
    // its name describes instead of falling through to a plain straight punch.
    lightning_straight: PunchStyle.LEAD_STRAIGHT,
    thunder_strike: PunchStyle.HAMMER,
    electric_shock: PunchStyle.KNUCKLE,
    cyber_overdrive: PunchStyle.FLURRY,
    data_strike: PunchStyle.SPEAR_HAND,
    system_crash: PunchStyle.HAMMER,
    intelligence_strike: PunchStyle.KNUCKLE,
    psychological_warfare: PunchStyle.COUNTER,
    tactical_strike: PunchStyle.PALM_HEEL,
    ruthless_assault: PunchStyle.FLURRY,
    street_brawl: PunchStyle.HOOK,
    improvised_weapon: PunchStyle.OVERHAND,
    deadly_precision: PunchStyle.SPEAR_HAND,
    shadow_strike: PunchStyle.BACKFIST,
    silent_death: PunchStyle.KNIFE_HAND,
    gan_reversal_technique: PunchStyle.COUNTER,
    // 반격 계열 — every stance's counter answers with a timed straight.
    geon_counter: PunchStyle.COUNTER,
    fortress_counter_strike: PunchStyle.COUNTER,
    redirection_counter: PunchStyle.COUNTER,
    whirlpool_counter: PunchStyle.COUNTER,
    counter_intelligence: PunchStyle.COUNTER,
    flowing_river_strike: PunchStyle.FLURRY,
  };

/** Reverse index: punch style → technique IDs authored with it (sorted). */
const PUNCH_STYLE_INDEX: Readonly<Record<PunchStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(Object.values(PunchStyle), PUNCH_STYLE_BY_TECHNIQUE_ID);

/**
 * Resolve the punch style for a technique ID or generic animation key.
 *
 * Technique IDs win over generic animation keys so a technique keeps its
 * authored biomechanics even when its combat `AnimationType` is shared.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns The punch style, or `undefined` for non-hand techniques
 *
 * @korean 주먹유형조회
 */
export function getPunchStyle(
  nameOrId: string | null | undefined,
): PunchStyle | undefined {
  if (!nameOrId) return undefined;
  const key = normalizeStyleKey(nameOrId);
  // Defences borrow technique names (`counter_strike_defense`); they are blocks.
  if (isDefenseKey(key)) return undefined;
  return (
    PUNCH_STYLE_BY_TECHNIQUE_ID[key] ?? PUNCH_STYLE_BY_ANIMATION_KEY[key]
  );
}

/**
 * Biomechanical family for a technique ID or animation key.
 *
 * @param nameOrId - Technique ID or `AnimationType` key
 * @returns `punch`, `pressure`, or `undefined` for non-hand techniques
 *
 * @korean 주먹계열조회
 */
export function getPunchFamily(
  nameOrId: string | null | undefined,
): PunchFamily | undefined {
  const style = getPunchStyle(nameOrId);
  return style ? PUNCH_STYLE_INFO[style].family : undefined;
}

/**
 * Bilingual label for a punch style, for tooltips and training callouts.
 *
 * @param style - Punch style
 * @returns Hangul, romanization, and English meaning
 *
 * @korean 주먹유형이름
 */
export function getPunchStyleLabel(style: PunchStyle): {
  readonly korean: string;
  readonly romanized: string;
  readonly english: string;
} {
  const { korean, romanized, english } = PUNCH_STYLE_INFO[style];
  return { korean, romanized, english };
}

/**
 * All technique IDs that use a given punch style.
 *
 * @param style - Punch style
 * @returns Sorted technique IDs
 *
 * @korean 주먹유형별기술
 */
export function getTechniqueIdsForPunchStyle(
  style: PunchStyle,
): readonly string[] {
  return PUNCH_STYLE_INDEX[style];
}
