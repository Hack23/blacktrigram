/**
 * Korean Kick-Style Taxonomy (발차기 기법 유형)
 *
 * Single source of truth for the *mechanical style* of every kick in Black
 * Trigram. A technique ID or `AnimationType` alone cannot describe how a kick
 * travels — `axe_kick` and `roundhouse_kick` are both "kicks" but one chops
 * straight down the centre line while the other sweeps a horizontal arc, and
 * `tornado_kick` only reads correctly if the *whole body* turns a full circle.
 *
 * Every style therefore carries its Korean term (한글), Revised Romanization,
 * English meaning, source art, kicking leg, striking surface of the foot,
 * target height, travel arc, biomechanical family, whether it leaves the floor,
 * how much body rotation the clip must show, and a bilingual principle.
 *
 * 한국 무술 발차기를 유형으로 분류한 기준표.
 * 기술 이름이 아니라 실제 역학(앞차기·돌려차기·내려차기·회오리차기 등)으로
 * 분류하고, 회전 발차기는 몸통 회전량까지 정의한다.
 *
 * @module data/kickStyles
 * @category Combat Data
 * @korean 발차기유형
 */

import { TECHNIQUE_MECHANICS } from "../systems/trigram/techniques/TechniqueMechanics";
import {
  type KoreanArt,
  bilingualStyleLabel,
  indexTechniqueIdsByStyle,
  isDefenseKey,
  normalizeStyleKey,
} from "./styleCore";

/**
 * Biomechanical family a kick style renders through.
 *
 * - `kick` — standing or aerial kicks delivered from one leg (앞차기·돌려차기 등)
 * - `low_kick` — kicks that attack below the waist (하단차기·다리걸기 등)
 * - `knee` — knee strikes, solved through the clinch (무릎차기)
 *
 * @korean 발차기계열
 */
export type KickFamily = "kick" | "low_kick" | "knee";

/**
 * Kicking leg for a kick style, in the canonical right-lead frame.
 *
 * `left` is the rear leg (뒷다리): most kicks are driven by the back leg, which
 * is the source of power in Korean kicking. `right` is the lead leg, used by
 * footwork and knee strikes. The animation catalog mirrors the authored
 * mechanics onto the rear leg for `left` styles, and a left-lead guard mirrors
 * the whole frame at resolve time.
 */
export type KickLeg = "left" | "right" | "both";

/**
 * Striking surface of the foot (발 부위).
 *
 * `ball` 앞꿈치 · `instep` 발등 · `blade` 발날 · `heel` 뒤꿈치 ·
 * `sole` 발바닥 · `shin` 정강이 · `knee` 무릎
 */
export type KickFoot =
  | "ball"
  | "instep"
  | "blade"
  | "heel"
  | "sole"
  | "shin"
  | "knee";

/** Target height band of a kick (차는 높이). */
export type KickHeight = "low" | "mid" | "high";

/** Travel path of the kicking limb (차는 궤적). */
export type KickArc =
  | "linear" // 직선 — straight thrust
  | "lateral" // 횡방향 — horizontal sweep
  | "rising" // 상승 — low to high
  | "descending" // 하강 — high to low (내려차기)
  | "rotational"; // 회전 — the body turns through the strike

/** Authoritative kick style identifiers. */
export const KICK_STYLES = [
  "front", // 앞차기
  "push", // 밀차기
  "roundhouse", // 돌려차기
  "low", // 하단돌려차기
  "low_achilles", // 아킬레스차기
  "low_kneecap", // 무릎뼈차기
  "low_femoral", // 허벅지차기
  "low_sciatic", // 좌골차기
  "side", // 옆차기
  "back", // 뒤차기
  "axe", // 내려차기
  "crescent", // 반달차기
  "spinning_hook", // 뒤후려차기
  "spinning_heel", // 뒤돌려차기
  "tornado", // 회오리차기
  "jumping_front", // 뛰어앞차기
  "flying_side", // 날아옆차기
  "sweep", // 다리걸기
  "stomp", // 짓밟기
  "footwork", // 발놀림
  "knee", // 무릎차기 (generic knee)
  "knee_clinch", // 클린치무릎
  "knee_kidney", // 신장무릎
  "knee_femoral", // 허벅지무릎
  "knee_flying", // 날아무릎
] as const;

/** One authoritative kick style. */
export type KickStyle = (typeof KICK_STYLES)[number];

/** Static description of a kick style. */
export interface KickStyleInfo {
  /** English name of the mechanical style. */
  readonly english: string;
  /** 한글 name of the mechanical style. */
  readonly korean: string;
  /** Revised Romanization of the Korean name. */
  readonly romanized: string;
  /** Korean art that authored the mechanics. */
  readonly sourceArt: KoreanArt;
  /** Kicking leg. */
  readonly leg: KickLeg;
  /** Striking surface. */
  readonly foot: KickFoot;
  /** Target height band. */
  readonly height: KickHeight;
  /** Travel arc. */
  readonly arc: KickArc;
  /** Biomechanical family the clip renders through. */
  readonly family: KickFamily;
  /** Whether the clip leaves the floor (도약). */
  readonly aerial: boolean;
  /**
   * Total whole-body rotation the clip must show, in radians (unsigned).
   *
   * `0` for grounded non-rotational kicks, `Math.PI * 2` for a full turn
   * (회오리차기·뒤후려차기·뒤돌려차기), and `Math.PI` for the half-turn back
   * kick (뒤차기). The turn direction is set by the animation catalog, which
   * turns the fighter toward the back shoulder. The rotation is authored on the
   * keyframe root (`bodyYaw`) so the fighter — including the planted support
   * foot — actually turns, instead of merely twisting the hips.
   */
  readonly spin: number;
  /** Bilingual mechanical principle of the kick. */
  readonly principle: {
    readonly korean: string;
    readonly english: string;
  };
}

/**
 * Full metadata for every kick style (17 styles).
 *
 * @korean 발차기유형정보
 */
export const KICK_STYLE_INFO: Readonly<Record<KickStyle, KickStyleInfo>> = {
  front: {
    english: "Front Kick",
    korean: "앞차기",
    romanized: "ap-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "ball",
    height: "mid",
    arc: "linear",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "무릎을 가슴까지 접어 올린 뒤 정강이를 뻗어 앞꿈치로 차는 기본 앞차기.",
      english:
        "Chamber the knee to the chest, then snap the shin out and strike with the ball of the foot.",
    },
  },
  push: {
    english: "Push Kick",
    korean: "밀차기",
    romanized: "mil-chagi",
    sourceArt: "Taekkyon",
    leg: "left",
    foot: "sole",
    height: "mid",
    arc: "linear",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "발끝을 세우지 않고 발바닥 전체로 상대를 밀어내는 택견의 밀차기.",
      english:
        "Taekkyon push kick: drive the whole sole into the target to break balance rather than pierce it.",
    },
  },
  roundhouse: {
    english: "Roundhouse Kick",
    korean: "돌려차기",
    romanized: "dollyo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "instep",
    height: "high",
    arc: "lateral",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "지지발을 돌리며 힙을 열어 발등으로 수평 궤도를 그리는 돌려차기.",
      english:
        "Pivot the support foot, open the hip, and whip the instep through a horizontal arc.",
    },
  },
  low: {
    english: "Low Roundhouse",
    korean: "하단돌려차기",
    romanized: "hadan-dollyo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "instep",
    height: "low",
    arc: "lateral",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "허벅지와 종아리를 노려 다리 움직임을 끊는 낮은 돌려차기.",
      english:
        "Low roundhouse into the thigh or calf that cuts the opponent's base out from under them.",
    },
  },
  low_achilles: {
    english: "Achilles Kick",
    korean: "아킬레스차기",
    romanized: "akilleseu-chagi",
    sourceArt: "Gongkwon Yusul",
    leg: "left",
    foot: "heel",
    height: "low",
    arc: "lateral",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "발뒤꿈치를 세워 아킬레스건을 옆에서 끊어 서 있는 다리를 무너뜨린다.",
      english:
        "Turn the heel into the Achilles tendon from the side to cut the planted leg.",
    },
  },
  low_kneecap: {
    english: "Kneecap Snap",
    korean: "무릎뼈차기",
    romanized: "mureuppyeo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "ball",
    height: "low",
    arc: "linear",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "발볼로 무릎뼈를 정면에서 걷어차 다리를 뒤로 꺾는다.",
      english:
        "Snap the ball of the foot straight into the kneecap so the leg buckles backwards.",
    },
  },
  low_femoral: {
    english: "Femoral Kick",
    korean: "허벅지차기",
    romanized: "heobeokji-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "instep",
    height: "mid", // thigh-height target (허벅지), despite the low_kick family
    arc: "lateral",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "발등으로 허벅지 안쪽 신경다발을 위에서 아래로 내리친다.",
      english:
        "Chop the instep down through the femoral nerve bundle on the inside thigh.",
    },
  },
  low_sciatic: {
    english: "Sciatic Kick",
    korean: "좌골차기",
    romanized: "jwago-chagi",
    sourceArt: "Gongkwon Yusul",
    leg: "left",
    foot: "shin",
    height: "low",
    arc: "lateral",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "정강이로 허벅지 뒤 좌골신경을 후방에서 걷어 찬다.",
      english:
        "Swing the shin across the back of the thigh to catch the sciatic nerve.",
    },
  },
  side: {
    english: "Side Kick",
    korean: "옆차기",
    romanized: "yeop-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "blade",
    height: "mid",
    arc: "lateral",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "몸을 옆으로 돌리고 발날을 세워 골반 높이로 찌르는 옆차기.",
      english:
        "Turn the hips side-on and thrust the blade of the foot into ribs or knee.",
    },
  },
  back: {
    english: "Back Kick",
    korean: "뒤차기",
    romanized: "dwi-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "heel",
    height: "mid",
    arc: "rotational",
    family: "kick",
    aerial: false,
    spin: Math.PI,
    principle: {
      korean:
        "몸을 180도 돌려 상대에게 등을 보인 채 뒤꿈치로 밀어차고 다시 돌아오는 뒤차기.",
      english:
        "Pivot a half turn so the back faces the target, drive the heel through it, then complete the turn to recover.",
    },
  },
  axe: {
    english: "Axe Kick",
    korean: "내려차기",
    romanized: "naeryeo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "heel",
    height: "high",
    arc: "descending",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "다리를 머리 위까지 곧게 들어 올린 뒤 뒤꿈치를 도끼처럼 아래로 내리찍는 내려차기.",
      english:
        "Raise the straight leg above the head, then chop the heel straight down like an axe.",
    },
  },
  crescent: {
    english: "Crescent Kick",
    korean: "반달차기",
    romanized: "bandal-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "blade",
    height: "high",
    arc: "lateral",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "바깥에서 안쪽으로 반달 모양으로 크게 휘둘러 발날로 스치는 반달차기.",
      english:
        "Swing the leg in a wide outside-in crescent and slice with the blade of the foot.",
    },
  },
  spinning_hook: {
    english: "Spinning Hook Kick",
    korean: "뒤후려차기",
    romanized: "dwi-huryeo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "heel",
    height: "high",
    arc: "rotational",
    family: "kick",
    aerial: true,
    spin: Math.PI * 2,
    principle: {
      korean:
        "몸을 한 바퀴 돌리며 다리를 옆으로 뻗어 뒤꿈치로 후려치는 뒤후려차기.",
      english:
        "Turn a full circle and lash the straight leg across so the heel hooks the head.",
    },
  },
  spinning_heel: {
    english: "Spinning Heel Kick",
    korean: "뒤돌려차기",
    romanized: "dwi-dollyo-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "heel",
    height: "mid",
    arc: "rotational",
    family: "kick",
    aerial: true,
    spin: Math.PI * 2,
    principle: {
      korean:
        "회전하며 등을 보였다가 뒤꿈치를 골반 높이로 내지르는 뒤돌려차기.",
      english:
        "Spin through the back and thrust the heel into the body at hip height on the way round.",
    },
  },
  tornado: {
    english: "Tornado Kick",
    korean: "회오리차기",
    romanized: "hoeori-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "instep",
    height: "high",
    arc: "rotational",
    family: "kick",
    aerial: true,
    spin: Math.PI * 2,
    principle: {
      korean:
        "도약해 몸을 360도 회전시키며 발등으로 수평으로 차는 회오리차기.",
      english:
        "Jump, spin the whole body a full turn, and land the instep through a horizontal arc.",
    },
  },
  jumping_front: {
    english: "Jumping Front Kick",
    korean: "뛰어앞차기",
    romanized: "ttwieo-ap-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "ball",
    height: "mid",
    arc: "linear",
    family: "kick",
    aerial: true,
    spin: 0,
    principle: {
      korean:
        "도약해 몸을 띄운 채 앞꿈치로 밀어차는 뛰어앞차기.",
      english:
        "Load the legs, leave the floor, and drive the ball of the foot through the target in flight.",
    },
  },
  flying_side: {
    english: "Flying Side Kick",
    korean: "날아옆차기",
    romanized: "nara-yeop-chagi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "blade",
    height: "mid",
    arc: "lateral",
    family: "kick",
    aerial: true,
    spin: 0,
    principle: {
      korean:
        "도약해 옆으로 날아가며 발날을 세워 찌르는 날아옆차기.",
      english:
        "Leap and throw the body sideways so the blade of the foot spears the target in the air.",
    },
  },
  sweep: {
    english: "Leg Sweep",
    korean: "다리걸기",
    romanized: "dari-geolgi",
    sourceArt: "Ssireum",
    leg: "left",
    foot: "shin",
    height: "low",
    arc: "rotational",
    family: "low_kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "몸을 낮추고 정강이로 상대의 지지 다리를 걸어 넘어뜨리는 씨름 다리걸기.",
      english:
        "Drop the hips and reap the support leg with the shin so the opponent loses their base.",
    },
  },
  stomp: {
    english: "Stomp",
    korean: "짓밟기",
    romanized: "jitbalgi",
    sourceArt: "Taekwondo",
    leg: "left",
    foot: "sole",
    height: "low",
    arc: "descending",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "무릎을 높이 들어 발바닥으로 아래를 내리누르는 짓밟기.",
      english:
        "Lift the knee high and drive the sole straight down onto a low or downed target.",
    },
  },
  footwork: {
    english: "Rapid Footwork",
    korean: "발놀림",
    romanized: "bal-nolrim",
    sourceArt: "Taekkyon",
    leg: "right",
    foot: "ball",
    height: "low",
    arc: "linear",
    family: "kick",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "낮게 빠르게 발을 놀려 상대의 정강이를 연달아 채는 택견 발놀림.",
      english:
        "Taekkyon footwork: quick low snaps off the lead leg that keep the shin under pressure.",
    },
  },
  knee: {
    english: "Knee Strike",
    korean: "무릎차기",
    romanized: "mureup-chagi",
    sourceArt: "Taekwondo",
    leg: "right",
    foot: "knee",
    height: "mid",
    arc: "rising",
    family: "knee",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "클린치에서 골반을 돌려 무릎을 끌어올려 명치를 받아치는 무릎차기.",
      english:
        "From the clinch, turn the hips and drive the knee up into the solar plexus.",
    },
  },
  knee_clinch: {
    english: "Clinch Knee",
    korean: "클린치무릎",
    romanized: "kullinchi-mureup",
    sourceArt: "Taekwondo",
    leg: "right",
    foot: "knee",
    height: "mid",
    arc: "rising",
    family: "knee",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "목덜미와 팔을 붙잡아 끌어내리며 무릎을 연달아 올리는 클린치 무릎.",
      english:
        "Grip the collar and arm, pull the opponent down, and drive repeated knees up into the body.",
    },
  },
  knee_kidney: {
    english: "Kidney Knee",
    korean: "신장무릎",
    romanized: "sinjang-mureup",
    sourceArt: "Taekwondo",
    leg: "right",
    foot: "knee",
    height: "mid",
    arc: "lateral",
    family: "knee",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "옆에서 허리를 붙잡고 옆구리를 향해 비스듬히 올리는 신장 타격 무릎.",
      english:
        "From a side body lock, angle the knee up into the kidney instead of straight ahead.",
    },
  },
  knee_femoral: {
    english: "Femoral Knee",
    korean: "허벅지무릎",
    romanized: "heobeokji-mureup",
    sourceArt: "Taekwondo",
    leg: "right",
    foot: "knee",
    height: "low",
    arc: "rising",
    family: "knee",
    aerial: false,
    spin: 0,
    principle: {
      korean:
        "상대 다리를 붙잡고 허벅지 신경다발을 향해 낮게 찍어 올리는 무릎.",
      english:
        "With the leg trapped, chop the knee low into the femoral nerve bundle of the thigh.",
    },
  },
  knee_flying: {
    english: "Flying Knee",
    korean: "날아무릎",
    romanized: "nara-mureup",
    sourceArt: "Taekwondo",
    leg: "right",
    foot: "knee",
    height: "mid",
    arc: "rising",
    family: "knee",
    aerial: true,
    spin: 0,
    principle: {
      korean:
        "도약해 몸을 띄운 채 무릎을 턱까지 끌어올려 내지르는 날아무릎.",
      english:
        "Leap off the floor and spear the knee up to chin height in flight.",
    },
  },
};

/**
 * Kick style for every technique ID that kicks (13 stance techniques plus the
 * Dark Ops low kicks).
 *
 * @korean 기술별발차기유형
 */
export const KICK_STYLE_BY_TECHNIQUE_ID: Readonly<Record<string, KickStyle>> = Object.fromEntries(
  Object.entries(TECHNIQUE_MECHANICS).map(([id, mechanics]) => [id, mechanics.style]),
) as Readonly<Record<string, KickStyle>>;

/**
 * Kick style for every kick `AnimationType` key (AI fallback clips and legacy
 * animation ids).
 *
 * @korean 애니메이션별발차기유형
 */
export const KICK_STYLE_BY_ANIMATION_KEY: Readonly<Record<string, KickStyle>> = {
  front_kick: "front",
  geon_frontal_kick: "front",
  push_kick: "push",
  roundhouse_kick: "roundhouse",
  geon_roundhouse: "roundhouse",
  geon_roundhouse_kick: "roundhouse",
  low_kick: "low",
  son_sweeping_low_kick: "low",
  femoral_nerve: "low_femoral",
  sciatic_nerve_strike: "low_sciatic",
  kneecap_strike: "low_kneecap",
  achilles_attack: "low_achilles",
  side_kick: "side",
  li_sidekick: "side",
  jin_flying_sidekick: "flying_side",
  back_kick: "back",
  jin_back_kick: "back",
  axe_kick: "axe",
  geon_axe_kick: "axe",
  crescent_kick: "crescent",
  spinning_hook: "spinning_hook",
  spinning_heel_kick: "spinning_heel",
  tornado_kick: "tornado",
  jin_tornado_kick: "tornado",
  jumping_kick: "jumping_front",
  flying_kick: "jumping_front",
  jin_jumping_front_kick: "jumping_front",
  movement_kick_feint: "front",
  son_rapid_footwork: "footwork",
  rapid_footwork: "footwork",
  sweep: "sweep",
  gon_leg_sweep: "sweep",
  ground_sweep_strike: "sweep",
  earthquake_stomp: "stomp",
  stomp: "stomp",
  knee_kick: "knee",
  knee_strike: "knee",
  flying_knee: "knee_flying",
  clinch_knee: "knee_clinch",
  kidney_knee: "knee_kidney",
  femoral_knee: "knee_femoral",
  explosive_knee: "knee",
};

/**
 * Conservative keyword rules used when a key is not in the explicit tables.
 *
 * Only keys that unambiguously name a kick surface or arc match here, so a
 * throw, block, punch, or stance never resolves into a kick.
 *
 * @korean 발차기키워드분류
 */
const KICK_KEYWORD_STYLES: ReadonlyArray<readonly [RegExp, KickStyle]> = [
  [/kneecap/, "low_kneecap"],
  [/tornado|hoeori/, "tornado"],
  [/spinning_?heel|dwi_?dollyo/, "spinning_heel"],
  [/spinning_?hook|dwi_?huryeo/, "spinning_hook"],
  [/axe|naeryeo/, "axe"],
  [/crescent|bandal/, "crescent"],
  [/roundhouse|dollyo/, "roundhouse"],
  [/push_?kick|mil_?chagi/, "push"],
  [/footwork|bal_?nolrim/, "footwork"],
  [/(leg_)?sweep|reap/, "sweep"],
  [/stomp|jitbal/, "stomp"],
  [/side_?kick|yeop_?chagi/, "side"],
  [/back_?kick|dwi_?chagi/, "back"],
  [/jumping|flying|nara_?|ttwieo_?/, "jumping_front"],
  [/front_?kick|ap_?chagi/, "front"],
  [/flying_?knee|nara_?mureup/, "knee_flying"],
  [/clinch_?knee/, "knee_clinch"],
  [/kidney_?knee/, "knee_kidney"],
  [/femoral_?knee/, "knee_femoral"],
  [/knee|mureup/, "knee"],
  [/achilles/, "low_achilles"],
  [/femoral/, "low_femoral"],
  [/sciatic/, "low_sciatic"],
  [/low_kick|low_?roundhouse|hadan/, "low"],
];

/** Cached reverse index: style → technique IDs authored with that style. */
const TECHNIQUE_IDS_BY_KICK_STYLE: Readonly<Record<KickStyle, readonly string[]>> =
  indexTechniqueIdsByStyle(KICK_STYLES, KICK_STYLE_BY_TECHNIQUE_ID);

/**
 * Resolve the kick style of a technique ID or animation key.
 *
 * Explicit tables win; the keyword rules are the fallback for AI-generated and
 * legacy animation ids (`spinning_hook`, `jumping_kick`, …).
 *
 * @param key - Technique ID or animation key
 * @returns The kick style, or `null` when `key` is not a kick
 *
 * @korean 발차기유형판별
 */
export function getKickStyle(key: string): KickStyle | null {
  const normalized = normalizeStyleKey(key);
  // Defences carry kick keywords but are not kicks ("sweep_defense" blocks a
  // sweep; it does not throw one).
  if (isDefenseKey(normalized)) return null;
  const direct =
    KICK_STYLE_BY_TECHNIQUE_ID[normalized] ??
    KICK_STYLE_BY_ANIMATION_KEY[normalized];
  if (direct) return direct;
  for (const [pattern, style] of KICK_KEYWORD_STYLES) {
    if (pattern.test(normalized)) return style;
  }
  return null;
}

/**
 * Biomechanical family of a kick key.
 *
 * @param key - Technique ID or animation key
 * @returns `kick`, `low_kick`, `knee`, or `null` when `key` is not a kick
 *
 * @korean 발차기계열판별
 */
export function getKickFamily(key: string): KickFamily | null {
  const style = getKickStyle(key);
  return style ? KICK_STYLE_INFO[style].family : null;
}

/**
 * Bilingual label for a kick style: `"내려차기 · Axe Kick"`.
 *
 * @korean 발차기유형라벨
 */
export function getKickStyleLabel(style: KickStyle): string {
  const info = KICK_STYLE_INFO[style];
  return bilingualStyleLabel(info.korean, info.english);
}

/** Whether a kick style leaves the floor (도약). */
export function isAerialKickStyle(style: KickStyle): boolean {
  return KICK_STYLE_INFO[style].aerial;
}

/** Total whole-body rotation (radians) a kick style must show. */
export function getKickSpin(style: KickStyle): number {
  return KICK_STYLE_INFO[style].spin;
}

/** Whether a kick style turns the whole body (회전 발차기). */
export function isSpinningKickStyle(style: KickStyle): boolean {
  return KICK_STYLE_INFO[style].spin > 0;
}

/** Technique IDs authored with a given kick style. */
export function getTechniqueIdsForKickStyle(style: KickStyle): readonly string[] {
  return TECHNIQUE_IDS_BY_KICK_STYLE[style];
}
