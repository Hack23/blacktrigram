/**
 * Canonical Korean martial-arts combat and technique animations.
 *
 * The combat map owns every timed AnimationType; the technique map owns every
 * named technique ID. Both use the same IK-authored motion and hit-timing
 * contracts as combat and training playback.
 *
 * @module systems/animation/StanceAttackAnimations
 * @category Animation
 * @korean 자세공격애니메이션
 */

import type { SkeletalAnimation } from "@/types/skeletal";
import {
  canonicalPoseToKeyframe,
  type CanonicalPose,
  type Vec3Tuple,
} from "../builders/SkeletonRig";
import { markBiomechanicalClip } from "../core/SkeletalPosePlayback";
import { AnimationType } from "../builders/MartialArtsConstants";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  TECHNIQUE_TO_ANIMATION_TYPE,
  getAnimationTypeForTechnique,
} from "../../../data/techniqueMappings";
import {
  PUNCH_STYLE_INFO,
  type PunchStyle,
  getPunchFamily,
  getPunchStyle,
} from "../../../data/punchStyles";
import {
  KICK_STYLE_INFO,
  type KickStyle,
  getKickFamily,
  getKickStyle,
} from "../../../data/kickStyles";
import {
  type GrappleStyle,
  getGrappleStyle,
} from "../../../data/grappleStyles";
import { type ThrowStyle, getThrowStyle } from "../../../data/throwStyles";
import {
  type DefenseStyle,
  getDefenseStyle,
} from "../../../data/defenseStyles";
import { type ElbowStyle, getElbowStyle } from "../../../data/elbowStyles";

// ═══════════════════════════════════════════════════════════════════════════════
// CANONICAL IK COMBAT & TECHNIQUE CLIPS
// ═══════════════════════════════════════════════════════════════════════════════
//
// Dedicated non-looping IK-authored clips for all 193 timed combat `AnimationType`
// values (every `AnimationType` except the 14 locomotion/idle/stance types) and all
// 87 technique IDs (66 Korean technique IDs ∪ 21 archetype `TechniqueId`s).
//
// Conventions (fighter-local space: ground Y = 0, forward = +Z, left = -X):
// - `CANONICAL_COMBAT_ANIMATIONS` keys are the 193 combat `AnimationType` strings
//   and populate `ANIMATION_REGISTRY` (so `getAnimationByType(at)` returns them).
//   Each clip has `.name === at` and a peak keyframe at exactly
//   `getAnimationHitTiming(at).hitWindow.peakTime`.
// - `CANONICAL_TECHNIQUE_ID_ANIMATIONS` keys are the 87 technique IDs. Each clip has
//   `.name === id`, is distinct from the shared `AnimationType` clip objects, and
//   peaks at `getAnimationHitTiming(getAnimationTypeForTechnique(id)).hitWindow.peakTime`
//   — the exact AnimationType and peakTime `useCombatActions` passes to
//   `CombatSystem.resolveAttack`.
// - All limb placement comes from `canonicalPoseToKeyframe` IK on `SkeletonRig`.
//   Eight chronological keyframes staging the kinetic chain: guard (0), load
//   (weight/coil, striking limb still at guard), chamber, launch (hips at
//   peak values, striking limb ~43% extended), peak (`peakTime`), rechamber
//   (striking limb pulled back while hips stay turned), settle, and neutral
//   recovery (`duration`), where `duration === keyframes.at(-1).time` and
//   `duration - peakTime` stays in [150, 250] ms so `validateRecoveryPhase`
//   passes.

/** Non-combat `AnimationType` values that must NOT receive combat clips or timing. */
export const NON_COMBAT_ANIMATION_TYPES: ReadonlySet<string> = new Set([
  AnimationType.STEP_FORWARD,
  AnimationType.STEP_BACK,
  AnimationType.SIDESTEP,
  AnimationType.PIVOT,
  AnimationType.DUCK,
  AnimationType.LEAN,
  AnimationType.WALK,
  AnimationType.IDLE_STANCE,
  AnimationType.FORWARD_DASH,
  AnimationType.BACKWARD_RETREAT,
  AnimationType.SIDE_STEP,
  AnimationType.RECOVERY,
  AnimationType.IDLE,
  AnimationType.STANCE,
]);

export type CanonicalCombatFamily =
  | "punch"
  | "pressure"
  | "elbow"
  | "kick"
  | "low_kick"
  | "knee"
  | "throw"
  | "grapple"
  | "block"
  | "parry";

const CANONICAL_FAMILY_NAMES_KR: Record<CanonicalCombatFamily, string> = {
  punch: "권격",
  pressure: "급소 타격",
  elbow: "팔꿈치 타격",
  kick: "발차기",
  low_kick: "하단 발차기",
  knee: "무릎 타격",
  throw: "던지기",
  grapple: "관절기",
  block: "막기",
  parry: "받아넘기기",
};

const CANONICAL_SPECIAL_NAMES_KR: Readonly<Record<string, string>> = {
  jab: "잽",
  cross: "크로스",
  hook: "훅",
  uppercut: "어퍼컷",
  front_kick: "앞차기",
  roundhouse_kick: "돌려차기",
  side_kick: "옆차기",
  back_kick: "뒤차기",
  low_kick: "로우킥",
  spear_hand_strike: "창손 찌르기",
  palm_strike: "손바닥 타격",
  block: "기본 막기",
};

/** Result of name-based family classification: the family plus whether a keyword matched. */
interface FamilyClassification {
  readonly family: CanonicalCombatFamily;
  /** False only when nothing matched and the generic punch default was used. */
  readonly matched: boolean;
}

/**
 * Punch subtypes that count as an explicit match (they are deliberate strikes,
 * not the fall-through default).
 */
const PUNCH_SUBTYPE_PATTERN =
  /(hook|cross|uppercut|rising|hammer|overhand|axe_fist)/;

/**
 * Name-only classification of an AnimationType or technique ID into a
 * biomechanical family.
 *
 * `matched === false` means the name carried no keyword and the generic punch
 * default applies — {@link getCanonicalCombatFamily} may then defer to the
 * technique's declared combat AnimationType.
 */
function classifyCanonicalFamily(name: string): FamilyClassification {
  const n = name.toLowerCase();
  if (
    n.includes("elbow_lock") ||
    n.includes("hyperextend") ||
    n.includes("arm_bar") ||
    n.includes("jaw_dislocation") ||
    n.includes("dislocation")
  ) {
    return { family: "grapple", matched: true };
  }
  // Punch-style table wins next: a Korean punch style fully determines the
  // biomechanical family, so a backfist (`li_temple_strike`) is a punch and a
  // palm press (`geon_palm_strike`) is a pressure strike regardless of the
  // English words in the technique's name.
  const punchFamily = getPunchFamily(n);
  if (punchFamily) {
    return { family: punchFamily, matched: true };
  }
  // Reversal strikes are counters, not blocks: check before the block keywords.
  if (n.includes("counter_strike")) {
    return { family: "punch", matched: true };
  }
  if (
    n.includes("block") ||
    n.includes("defense") ||
    n.includes("fortress") ||
    n.includes("immovable") ||
    n.includes("takedown_counter") || // documented "Takedown defense" (gon)
    n === "iron_defense" ||
    n === "gan_immovable_stance" ||
    n === "musa_iron_defense"
  ) {
    return { family: "block", matched: true };
  }
  if (n.includes("parry") || n.includes("deflect")) {
    return { family: "parry", matched: true };
  }
  // Kick-style table next: it knows the difference between a knee strike and a
  // knee-high kick, and between a leg sweep and a sweep defence, so the
  // keyword heuristics below only handle keys the table does not know.
  const kickFamily = getKickFamily(n);
  if (kickFamily) {
    return { family: kickFamily, matched: true };
  }
  if (
    n.includes("sweep") ||
    n.includes("reap") ||
    n.includes("achilles") || // achilles attack severs the calf (darkops)
    n.includes("low_kick") ||
    n.includes("femoral") || // femoral nerve strike is a low kick (darkops)
    n.includes("sciatic") // sciatic nerve strike attacks the leg
  ) {
    return { family: "low_kick", matched: true };
  }
  if (
    n.includes("kick") ||
    n.includes("chagi") ||
    n.includes("roundhouse") ||
    n.includes("sidekick") ||
    n.includes("stomp") ||
    n.includes("spinning_hook") || // AI generic special: a spinning hook KICK (leg reach)
    n.includes("rapid_footwork") // Taekyon footwork chain (son_rapid_footwork + type key)
  ) {
    return { family: "kick", matched: true };
  }
  if (n.includes("knee")) {
    return { family: "knee", matched: true };
  }
  if (n.includes("elbow")) {
    return { family: "elbow", matched: true };
  }
  if (
    n.includes("throw") ||
    n.includes("slam") ||
    n.includes("takedown")
  ) {
    return { family: "throw", matched: true };
  }
  if (
    n.includes("lock") ||
    n.includes("choke") ||
    n.includes("clinch") ||
    n.includes("grapple") ||
    n.includes("embrace") ||
    n.includes("manipulation") ||
    n.includes("finger_break") ||
    n.includes("wrist_twist") ||
    n.includes("hold") ||
    n.includes("ankle_pick") ||
    n.includes("carotid") || // carotid CHOKE, not a pressure strike (darkops_silent_carotid)
    n.includes("cervical") // cervical twist neck crank
  ) {
    return { family: "grapple", matched: true };
  }
  if (
    n.includes("pressure") ||
    n.includes("nerve") ||
    n.includes("throat") ||
    n.includes("eye") ||
    n.includes("solar_plexus") ||
    n.includes("liver") ||
    n.includes("spleen") ||
    n.includes("jugular") ||
    n.includes("larynx") ||
    n.includes("occipital") ||
    n.includes("phoenix") ||
    n.includes("palm") ||
    n.includes("push") || // palm-heel push (son_flowing_push, FLOWING_PUSH)
    n.includes("spear_hand") ||
    n.includes("spear") || // spear-hand thrust (li_flame_spear)
    n.includes("brachial") || // brachial plexus nerve strike
    n.includes("ear") || // cupped-palm ear strike
    n.includes("finger_strike")
  ) {
    return { family: "pressure", matched: true };
  }
  if (PUNCH_SUBTYPE_PATTERN.test(n)) {
    return { family: "punch", matched: true };
  }
  return { family: "punch", matched: false };
}

/**
 * Classify an AnimationType or technique ID into a biomechanical family.
 *
 * Resolution order:
 *  1. Name keywords (e.g. "roundhouse" → kick, "wrist_lock" → grapple).
 *  2. When the name carries no keyword, the technique's declared combat
 *     `AnimationType` (via `getAnimationTypeForTechnique`) — so technique IDs
 *     like `li_temple_strike` (TEMPLE_ELBOW) or `gon_ground_pound` (SLAM)
 *     render their declared technique instead of the generic punch.
 *  3. Generic punch default.
 */
export function getCanonicalCombatFamily(name: string): CanonicalCombatFamily {
  const direct = classifyCanonicalFamily(name);
  if (direct.matched) return direct.family;
  const mappedType = getAnimationTypeForTechnique(name);
  if (mappedType) {
    const byType = classifyCanonicalFamily(String(mappedType));
    if (byType.matched) return byType.family;
  }
  return "punch";
}

/** Planted FOOT_* target height giving level boot soles on all 5 archetypes. */
const PLANTED_FOOT_Y = 0.044;

/** Deeper floor contact when a punch loads the legs (uppercut/overhand/hammer). */
const LOADED_FOOT_Y = PLANTED_FOOT_Y - 0.006;

/** A style's pose overrides for one clip phase (merged over the canonical guard). */
type PunchPhasePose = Partial<CanonicalPose>;

/**
 * One punch style's authored mechanics across the whole clip.
 *
 * Unlike the older peak-only strike signatures, these overrides apply to the
 * windup, impact, *and* retract poses, so a Taekwondo backfist and a Hapkido
 * palm press differ throughout the motion — not just for a single frame.
 *
 * @korean 주먹유형역학
 */
export interface PunchStyleMechanics {
  readonly windup: PunchPhasePose;
  readonly peak: PunchPhasePose;
  readonly retract: PunchPhasePose;
}

/** Support-foot target height during one-legged kicks (slight heel/pivot shift). */
const KICK_SUPPORT_FOOT_Y = 0.04;
/**
 * Forward body travel (+Z) a grounded rear-leg kick carries into its strike,
 * in meters. The pelvis and the striker's target move together, so the strike
 * keeps its reach from the hips while the whole body drives toward the target
 * instead of only swinging the leg. The planted support foot is pinned to the
 * guard by `pinSupportFoot`, so the hips simply travel over it.
 */
const KICK_FORWARD_TRAVEL = 0.18;
/** Share of the travel the body keeps while recovering back to the guard. */
const KICK_RECOVERY_TRAVEL_SHARE = 0.5;

/**
 * Authored windup/impact/retract mechanics for every Korean punch style.
 *
 * Conventions match {@link canonicalGuardPose}: fighter-local space, forward
 * `+Z`, left `-X`, ground `Y = 0`. Hand targets are IK goals for the wrist
 * origin; elbow poles steer the striking arm's bend plane.
 *
 * 주먹 유형별 준비·정점·회수 자세 (팔꿈치 방향과 손 위치 포함).
 *
 * @korean 주먹유형역학표
 */
export const PUNCH_STYLE_MECHANICS: Readonly<
  Record<PunchStyle, PunchStyleMechanics>
> = {
  // 정권지르기 — rear straight, full hip drive (the baseline punch).
  straight: {
    windup: {
      pelvisRot: [0.08, -0.22, 0],
      // Jab fires FROM the guard: the fist barely pulls back (telegraphing
      // a jab is a beginner tell) and the hips stay near square.
      rightHand: [0.17, 1.42, 0.34],
      rightElbowPole: [0.32, -0.55, -0.25],
      leftHand: [-0.18, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.06, -0.3, 0],
      // Black-belt jab: the pelvis drives 5 cm forward (weight transfer)
      // while the hips turn, and the fist goal sits on the shoulder line so
      // the elbow snaps straight (~140° interior) at contact. The goal is
      // tuned to keep the forward reach just inside the side kick on the
      // longest-limb archetype — the punch<kick hierarchy is FK-audited per
      // archetype, so the jab stops millimetres short of the kick reach.
      rightHand: [0.0, 1.42, 0.995],
      rightElbowPole: [0.3, -0.4, -0.45],
      leftHand: [-0.18, 1.42, 0.32],
    },
    retract: {
      pelvisRot: [0.06, -0.08, 0],
      rightHand: [0.18, 1.44, 0.44],
      leftHand: [-0.18, 1.42, 0.32],
    },
  },

  // 반대정권지르기 — opposite (left) power straight: full shoulder unwind.
  cross: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.08, -0.7, 0],
      leftHand: [-0.18, 1.4, 0.28],
      leftElbowPole: [-0.32, -0.55, -0.2],
      rightHand: [0.2, 1.44, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.12],
      pelvisRot: [0.1, 0.6, 0],
      leftHand: [-0.04, 1.44, 1.13],
      leftElbowPole: [-0.3, -0.4, -0.45],
      rightHand: [0.2, 1.44, 0.28],
      leftFoot: [-0.2, PLANTED_FOOT_Y, -0.04],
    },
    retract: {
      pelvisRot: [0.09, 0.06, 0],
      leftHand: [-0.18, 1.42, 0.4],
      rightHand: [0.2, 1.44, 0.28],
    },
  },

  // 앞손지르기 — lead-hand snap: less hip rotation, faster recovery.
  lead_straight: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.07, 0.22, 0],
      leftHand: [-0.18, 1.4, 0.28],
      leftElbowPole: [-0.4, -0.85, 0.1],
      rightHand: [0.14, 1.46, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.09],
      pelvisRot: [0.05, 0.45, 0],
      leftHand: [-0.08, 1.44, 1.04],
      leftElbowPole: [-0.3, -0.4, -0.45],
      rightHand: [0.14, 1.46, 0.38],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, 0.1, 0],
      leftHand: [-0.16, 1.42, 0.4],
      rightHand: [0.14, 1.45, 0.4],
    },
  },

  // 받아치기 — weight settles back first, then a compact snapping return.
  counter: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.4, 0],
      rightHand: [0.22, 1.42, 0.26],
      rightElbowPole: [0.45, -0.7, 0.05],
      leftHand: [-0.12, 1.44, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.09],
      pelvisRot: [0.06, -0.4, 0],
      rightHand: [0.12, 1.45, 1.0],
      rightElbowPole: [0.42, -0.8, 0.15],
      leftHand: [-0.16, 1.44, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.035, 0.01],
      pelvisRot: [0.07, -0.04, 0],
      rightHand: [0.18, 1.44, 0.4],
      leftHand: [-0.16, 1.43, 0.32],
    },
  },

  // 갈고리주먹 — hips reverse past neutral; the fist swings on an arc.
  hook: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.06, -0.7, 0],
      rightHand: [0.24, 1.42, 0.46],
      rightElbowPole: [0.85, -0.3, -0.1],
      leftHand: [-0.14, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.1],
      pelvisRot: [0.08, 0.5, 0],
      // Fist lands beside the jaw, not pushing through the centre line:
      // the old frontal goal measured as a bent straight push (FK elbow
      // 118° with the fist on the midline). The goal now sits lateral at
      // temple height with the elbow flared, so the arc is a hook.
      rightHand: [0.14, 1.46, 0.8],
      rightElbowPole: [0.9, -0.2, 0.3],
      leftHand: [-0.14, 1.42, 0.32],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.07, 0, 0],
      rightHand: [0.2, 1.44, 0.44],
      rightElbowPole: [0.7, -0.27, 0.22],
      leftHand: [-0.14, 1.42, 0.32],
    },
  },

  // 올려치기 — knee/hip load, then the fist climbs from hip to chin.
  uppercut: {
    windup: {
      // Deeper load: the pelvis drops 11 cm and the fist sinks to hip
      // height so the peak rise is driven by the legs, not the shoulder
      // (FK previously measured only +2 cm of pelvis travel load→peak
      // with unchanged knee bend — an arm-only uppercut).
      pelvisOffset: [0, -0.11, 0],
      pelvisRot: [0.1, 0.45, 0],
      spineUpperRot: [-0.02, -0.02, 0],
      rightHand: [0.18, 1.16, 0.5],
      rightElbowPole: [0.3, -1, 0.25],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    peak: {
      // Legs drive back up (−11 cm load → −2 cm peak = 9 cm rise with
      // knees extending); the fist climbs from hip to chin on that rise.
      pelvisOffset: [0, -0.02, 0.1],
      pelvisRot: [0.04, -0.45, 0],
      spineUpperRot: [0.1, -0.04, 0],
      rightHand: [0.06, 1.56, 0.84],
      rightElbowPole: [0.35, -1, 0.25],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.06, -0.06, 0],
      rightHand: [0.2, 1.42, 0.4],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.21, PLANTED_FOOT_Y, -0.17],
      rightFoot: [0.21, PLANTED_FOOT_Y, 0.2],
    },
  },

  // 엎어지르기 — cocked above the guard, then driven down-forward.
  overhand: {
    windup: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.45, 0],
      spineUpperRot: [-0.1, -0.05, 0],
      rightHand: [0.28, 1.72, 0.34],
      rightElbowPole: [0.55, -0.5, 0.75],
      leftHand: [-0.14, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.12],
      pelvisRot: [0.12, -0.5, 0],
      spineUpperRot: [0.16, -0.1, 0],
      rightHand: [0.16, 1.4, 1.0],
      rightElbowPole: [0.55, -0.5, 0.75],
      leftHand: [-0.14, 1.42, 0.32],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.08, -0.06, 0],
      spineUpperRot: [0.04, -0.07, 0],
      rightHand: [0.2, 1.5, 0.44],
      leftHand: [-0.14, 1.42, 0.32],
    },
  },

  // 등주먹치기 — elbow flares high, fist whips across at temple height.
  backfist: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.05, 0.55, 0],
      rightHand: [0.3, 1.5, 0.26],
      rightElbowPole: [0.75, 0.35, 0.3],
      leftHand: [-0.16, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.09],
      pelvisRot: [0.07, -0.6, 0],
      rightHand: [0.5, 1.52, 0.92],
      rightElbowPole: [0.75, 0.35, 0.3],
      leftHand: [-0.16, 1.42, 0.32],
      shoulderRRot: [-0.32, 0, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      rightHand: [0.3, 1.46, 0.4],
      rightElbowPole: [0.7, 0.1, 0.24],
      leftHand: [-0.16, 1.42, 0.32],
    },
  },

  // 메주먹치기 — crown-high chamber, spine folds, fist drops vertically.
  hammer: {
    windup: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.4, 0],
      spineUpperRot: [-0.08, -0.04, 0],
      rightHand: [0.24, 1.62, 0.32],
      rightElbowPole: [0.4, -1, 0.4],
      leftHand: [-0.14, 1.4, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.11],
      pelvisRot: [0.1, -0.45, 0],
      spineUpperRot: [0.14, -0.08, 0],
      rightHand: [0.1, 1.32, 0.94],
      rightElbowPole: [0.4, -1, 0.4],
      leftHand: [-0.14, 1.4, 0.32],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.04, 0],
      spineUpperRot: [0.03, -0.06, 0],
      rightHand: [0.2, 1.44, 0.44],
      leftHand: [-0.14, 1.4, 0.32],
    },
  },

  // 일지권 — minimal hip turn, one knuckle threaded down a nerve line.
  knuckle: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.2, 0],
      spineUpperRot: [0.02, -0.02, 0],
      rightHand: [0.22, 1.48, 0.24],
      rightElbowPole: [0.5, -0.8, -0.05],
      leftHand: [-0.2, 1.4, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.1],
      pelvisRot: [0.05, -0.35, 0],
      spineUpperRot: [0.03, -0.03, 0],
      rightHand: [0.1, 1.5, 1.02],
      rightElbowPole: [0.45, -0.9, 0.1],
      leftHand: [-0.18, 1.4, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.05, 0],
      rightHand: [0.2, 1.46, 0.42],
      leftHand: [-0.19, 1.4, 0.3],
    },
  },

  // 손끝찌르기 — squared shoulders, fingertips lead, opposite hand hikite.
  spear_hand: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.18, 0],
      rightHand: [0.26, 1.44, 0.2],
      rightElbowPole: [0.5, -0.8, -0.2],
      leftHand: [-0.16, 1.36, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.12],
      pelvisRot: [0.05, -0.5, 0],
      rightHand: [0.06, 1.48, 1.06],
      rightElbowPole: [0.35, -0.85, 0.2],
      leftHand: [-0.2, 1.34, 0.2],
      shoulderRRot: [-0.42, 0, 0.12],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightHand: [0.18, 1.44, 0.44],
      leftHand: [-0.18, 1.38, 0.3],
    },
  },

  // 장권 — palm heel drives from the shoulder line, wrist cocked back.
  palm_heel: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.06, 0.42, 0],
      rightHand: [0.24, 1.4, 0.22],
      rightElbowPole: [0.5, -0.8, -0.3],
      leftHand: [-0.16, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.12],
      pelvisRot: [0.08, -0.5, 0],
      rightHand: [0.06, 1.4, 1.0],
      rightElbowPole: [0.35, -0.85, 0.12],
      leftHand: [-0.16, 1.42, 0.32],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.1, 0],
      rightHand: [0.2, 1.44, 0.46],
      leftHand: [-0.16, 1.42, 0.32],
    },
  },

  // 손날치기 — lead hand edge, shoulders keep the strike inside the guard.
  knife_hand: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.06, 0.28, 0],
      leftHand: [-0.24, 1.5, 0.24],
      leftElbowPole: [-0.6, -0.6, 0.1],
      rightHand: [0.14, 1.44, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.1],
      pelvisRot: [0.06, 0.5, 0],
      leftHand: [-0.06, 1.48, 1.0],
      leftElbowPole: [-0.45, -0.75, 0.2],
      rightHand: [0.16, 1.42, 0.34],
      shoulderLRot: [-0.36, 0, -0.18],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, 0.12, 0],
      leftHand: [-0.18, 1.44, 0.4],
      rightHand: [0.15, 1.43, 0.38],
    },
  },

  // 급소누르기 — short penetrating press, weight forward, hips almost square.
  finger_press: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.05, 0.1, 0],
      spineUpperRot: [0.04, 0, 0],
      rightHand: [0.18, 1.46, 0.34],
      rightElbowPole: [0.45, -0.9, 0],
      leftHand: [-0.18, 1.42, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.1],
      pelvisRot: [0.05, -0.25, 0],
      spineUpperRot: [0.08, -0.02, 0],
      rightHand: [0.08, 1.46, 0.86],
      rightElbowPole: [0.4, -0.95, 0.05],
      leftHand: [-0.18, 1.42, 0.34],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.05, -0.03, 0],
      rightHand: [0.18, 1.44, 0.42],
      leftHand: [-0.18, 1.42, 0.34],
    },
  },

  // 두손밀기 — Taekkyon shove: both palms press, hips square, weight forward.
  two_palm_push: {
    windup: {
      pelvisOffset: [0, -0.05, -0.04],
      pelvisRot: [0.08, 0.25, 0],
      leftHand: [-0.16, 1.4, 0.24],
      rightHand: [0.16, 1.4, 0.28],
      leftElbowPole: [-0.55, -0.85, -0.1],
      rightElbowPole: [0.55, -0.85, -0.1],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.14],
      pelvisRot: [0.08, 0.15, 0],
      // Palm goals raised for the grounded vital frame (sternum 1.58 m):
      // pelvis-frame goals land ~0.1 m lower in FK, so 1.38 goals put both
      // palms at chest height (1.27 m FK) under the sternum they target.
      leftHand: [-0.12, 1.62, 1.0],
      rightHand: [0.12, 1.62, 1.02],
      leftElbowPole: [-0.5, -0.8, 0.2],
      rightElbowPole: [0.5, -0.8, 0.2],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.08, 0.1, 0],
      leftHand: [-0.15, 1.4, 0.38],
      rightHand: [0.15, 1.4, 0.42],
      leftElbowPole: [-0.5, -0.85, 0],
      rightElbowPole: [0.5, -0.85, 0],
    },
  },

  // 연타 — torso keeps rotating; the second hand follows the first.
  flurry: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.35, 0],
      rightHand: [0.24, 1.42, 0.26],
      rightElbowPole: [0.5, -0.8, 0],
      leftHand: [-0.16, 1.44, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.1],
      pelvisRot: [0.06, -0.3, 0],
      spineUpperRot: [0.06, 0.25, 0],
      rightHand: [0.04, 1.48, 0.93],
      rightElbowPole: [0.4, -0.85, 0.15],
      leftHand: [-0.12, 1.44, 0.58],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.2, 0],
      rightHand: [0.18, 1.46, 0.46],
      leftHand: [-0.16, 1.42, 0.4],
    },
  },
};

/**
 * Authored windup/impact/retract mechanics for every Korean kick style.
 *
 * Conventions match {@link canonicalGuardPose}: fighter-local space, forward
 * `+Z`, left `-X`, ground `Y = 0`, LEFT leg planted as the support leg. The
 * right foot is the kicking foot; its target drives the whole leg chain, so the
 * chamber → extension → recovery arc is authored directly.
 *
 * `bodyYaw` is *not* set here — the clip builder adds the style's authored spin
 * (0 or a full turn) so every phase of a rotational kick turns the same amount
 * proportionally, and the neutral keyframe finishes the turn instead of
 * unwinding it.
 *
 * 주먹유형과 동일한 방식으로 발차기 유형별 준비·정점·회수 자세를 정의한다.
 * 지지발은 왼발, 차는 발은 오른발이며 회전량은 클립 생성 단계에서 더한다.
 *
 * @korean 발차기유형역학표
 */
export const KICK_STYLE_MECHANICS: Readonly<
  Record<KickStyle, PunchStyleMechanics>
> = {
  // 앞차기 — chamber the knee, then snap the shin straight out.
  front: {
    windup: {
      pelvisRot: [0.06, 0.16, 0],
      rightFoot: [0.14, 0.68, 0.26],
      rightLegPole: [0.08, 0.55, 0.85],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.12,
      rightHand: [0.2, 1.4, 0.36],
      leftHand: [-0.2, 1.38, 0.34],
    },
    peak: {
      // Support leg extends at contact (지지다리 신전): the pelvis rises
      // from the guard keyframe's −0.03 dip so the foot goal stays
      // reachable from deep guards (Geon/Li anchored pelvis sits
      // 0.11-0.17 m below neutral; without the rise the goal clamped
      // short and low against the solar plexus vital). Capped at offset
      // 0 — grounded-kick pelvis must not leave the floor in the raw clip.
      pelvisOffset: [0, 0.0, 0.03],
      pelvisRot: [-0.06, -0.18, 0],
      // Foot at solar-plexus height (명치 ~1.2 m on the reference build) with
      // the shin snapping straight along the thigh line. FK lessons: a
      // goal beyond leg span folds the knee above the foot, while a goal
      // well inside span lets the pole fold the knee under the shin
      // (125°). The goal therefore sits just inside span at the original
      // pole — knee on the thigh line at contact (FK-audited in the
      // visuals suite).
      rightFoot: [0.07, 1.21, 1.04],
      rightLegPole: [0.1, 0.45, 1],
      rightFootYaw: 0.05,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.34, 0.2],
      leftHand: [-0.22, 1.42, 0.3],
    },
    retract: {
      pelvisRot: [0.02, 0.02, 0],
      // Retract re-chambers at knee height (무릎을 끌어당김): the old low
      // retract goal let the slerp arc bow past peak extension ~10 ms
      // after contact at hip height (measured argmax h 0.99 vs peak 1.29).
      rightFoot: [0.1, 0.78, 0.3],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 밀차기 — high knee, flat sole, hips drive forward instead of snapping.
  push: {
    windup: {
      pelvisRot: [0.06, 0.14, 0],
      rightFoot: [0.12, 0.72, 0.2],
      rightLegPole: [0.06, 0.5, 0.85],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.1,
      rightHand: [0.2, 1.42, 0.4],
      leftHand: [-0.2, 1.4, 0.38],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.04, -0.1, 0],
      rightFoot: [0.06, 1.0, 1.02],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.38, 0.24],
      leftHand: [-0.24, 1.42, 0.28],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.03, 0.02, 0],
      rightFoot: [0.08, 0.55, 0.4],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.36],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 돌려차기 — chamber across the body, open the hip, whip the instep through.
  roundhouse: {
    windup: {
      pelvisRot: [0.06, 0.34, 0],
      // A reachable high chamber: the knee must rise above the hip before the
      // whip, rather than folding the foot into the hip with a low forward knee.
      rightFoot: [0.24, 0.7, 0.35],
      rightLegPole: [0, 1, 0.3],
      rightFootYaw: -0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.3,
      rightHand: [0.22, 1.44, 0.3],
      leftHand: [-0.18, 1.38, 0.42],
    },
    peak: {
      // Drive the pelvis forward over the support foot (the front foot, since
      // the rear leg whips) while the instep comes through. This extends the
      // leg through hip drive instead of buying reach with an unreachable foot
      // goal or leaving the knee folded. A backward drive would lift the pinned
      // front support off the guard.
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [-0.1, -0.9, 0],
      // Instep at floating-rib height (늑골 ~1.29 m) on the whip. The previous
      // 0.82 m goal with the pelvis forward left the hip-to-foot span short;
      // this reachable goal and backward weight drive give a straight strike
      // without increasing the fighter's root reach.
      // Near-max-reach goal: roundhouse straightness is span-driven
      // (0.74 m tucked the knee to ~109°; 0.87 m lands ~154°+).
      rightFoot: [-0.05, 1.27, 0.87],
      rightLegPole: [0.1, 0.45, 1],
      rightFootYaw: -0.65,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.15,
      rightHand: [0.3, 1.3, 0.12],
      // Lead hand stays bent at the cheek through the whip: the old goal
      // swung it across the body until FK measured a straight 161° lead
      // arm at contact — a dropped guard, not counter-balance. The hand
      // now parks beside the jaw with the elbow tucked down-back.
      leftHand: [-0.15, 1.42, 0.32],
      leftElbowPole: [-0.55, -0.85, 0.05],
    },
    retract: {
      pelvisRot: [-0.04, -0.35, 0],
      rightFoot: [0.06, 0.66, 0.3],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.4, 0.28],
      leftHand: [-0.2, 1.4, 0.4],
    },
  },
  // 하단돌려차기 — same whip, but the arc stays below the waist.
  low: {
    windup: {
      pelvisRot: [0.05, 0.25, 0],
      rightFoot: [0.2, 0.34, 0.14],
      rightFootYaw: -0.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.36, 0.32],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.02, -0.5, 0],
      // Shin wraps down onto the thigh (a low roundhouse contacts with
      // the shin across the leg, knee bent ~90°): the pole drives the
      // knee out along the sweep so the shin lands across the thigh
      // instead of chopping straight down under a folded knee.
      rightFoot: [-0.02, 0.44, 0.82],
      rightLegPole: [0.08, 0.3, 0.95],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.8,
      rightHand: [0.28, 1.3, 0.24],
      leftHand: [-0.22, 1.42, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, -0.2, 0],
      rightFoot: [0.12, 0.22, 0.2],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.4,
      rightHand: [0.24, 1.38, 0.3],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 아킬레스차기 — the heel opens wide and drives into the tendon from outside.
  low_achilles: {
    windup: {
      pelvisRot: [0.05, 0.32, -0.04],
      rightFoot: [0.28, 0.3, 0.05],
      rightFootYaw: -1.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.35,
      rightHand: [0.26, 1.34, 0.3],
      leftHand: [-0.18, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.06, 0.01],
      pelvisRot: [0.03, -0.55, -0.05],
      rightFoot: [0.16, 0.2, 0.52],
      rightFootYaw: -1.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.3, 1.28, 0.22],
      leftHand: [-0.24, 1.44, 0.38],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, -0.24, -0.02],
      rightFoot: [0.24, 0.2, 0.24],
      rightFootYaw: -0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.36, 0.28],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 무릎뼈차기 — a straight snap, so the hips stay square and the ball of the
  // foot spears forward instead of swinging across.
  low_kneecap: {
    windup: {
      pelvisRot: [0.06, 0.12, 0],
      rightFoot: [0.16, 0.44, 0.2],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.38, 0.34],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.04, -0.12, 0],
      rightFoot: [0.1, 0.46, 0.86],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.26, 1.34, 0.26],
      leftHand: [-0.2, 1.42, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.05, -0.08, 0],
      rightFoot: [0.14, 0.3, 0.24],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.24, 1.36, 0.3],
      leftHand: [-0.2, 1.4, 0.38],
    },
  },
  // 허벅지차기 — the instep chops *down* into the inner thigh, so the kicking
  // foot finishes lower than it starts and the hips lean over the target.
  low_femoral: {
    windup: {
      pelvisRot: [0.06, 0.4, 0.04],
      rightFoot: [0.28, 1.0, 0.16],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.3,
      rightHand: [0.28, 1.38, 0.3],
      leftHand: [-0.16, 1.42, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.08, 0.04],
      pelvisRot: [0.1, -0.6, 0.08],
      rightFoot: [0.05, 0.82, 0.58],
      rightFootYaw: -0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.9,
      rightHand: [0.3, 1.26, 0.2],
      leftHand: [-0.26, 1.44, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0.01],
      pelvisRot: [0.07, -0.26, 0.03],
      rightFoot: [0.2, 0.3, 0.22],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.36, 0.28],
      leftHand: [-0.2, 1.42, 0.36],
    },
  },
  // 좌골차기 — a shin swing that wraps behind the opponent, so the kicking foot
  // crosses past the centre line and the torso counter-rotates hard.
  low_sciatic: {
    windup: {
      pelvisRot: [0.05, 0.24, -0.03],
      rightFoot: [0.22, 0.3, 0.0],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.25,
      rightHand: [0.24, 1.36, 0.32],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.05, -0.75, -0.06],
      rightFoot: [-0.18, 0.24, 0.6],
      rightFootYaw: -1.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.32, 1.26, 0.18],
      leftHand: [-0.28, 1.46, 0.34],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0],
      pelvisRot: [0.04, -0.32, -0.02],
      rightFoot: [0.06, 0.24, 0.2],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.28, 1.32, 0.26],
      leftHand: [-0.24, 1.42, 0.34],
    },
  },
  // 옆차기 — chamber the heel at the chest, lean away, spear the blade out.
  side: {
    windup: {
      pelvisRot: [0.05, 0.15, -0.05],
      // Chamber at waist height beside the hip: the slerp arc to the peak
      // goal otherwise reaches full forward extension ~15 ms early at hip
      // height (measured argmax h 1.04 vs peak 1.27). The foot goal stays
      // reachable beside the pelvis — the old z=-0.10 goal clamped behind
      // the body into a high knee raise.
      rightFoot: [0.26, 0.9, 0.1],
      rightLegPole: [0.1, 0.55, 0.85],
      rightFootYaw: 0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.18, 1.46, 0.24],
      leftHand: [-0.16, 1.34, 0.4],
    },
    peak: {
      // Support-leg extension rise, as in the front kick (capped at
      // offset 0 so the grounded clip keeps its pelvis on the floor).
      pelvisOffset: [0, 0.0, 0.02],
      pelvisRot: [-0.05, -0.58, -0.12],
      // Extended spear: goal near max leg span so the kicking leg lands
      // straight and outranges the (now fully extended) jab in FK truth.
      rightFoot: [0.32, 1.24, 1.16],
      // Knee pole along the leg line: without it the default forward pole
      // folded the shin under the thigh (measured 125° at contact — a bent
      // push, not a spearing side kick).
      rightLegPole: [0.12, 0.35, 1],
      rightFootYaw: 1.35,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.3,
      rightHand: [0.26, 1.36, 0.06],
      leftHand: [-0.26, 1.44, 0.3],
    },
    retract: {
      pelvisRot: [0.02, -0.2, -0.05],
      rightFoot: [0.22, 0.55, 0.2],
      rightFootYaw: 0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.24],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 뒤차기 — a half turn toward the back shoulder (body yaw), then the rear heel
  // is driven straight back through the target. Opponents stand on +z. After the
  // half turn the fighter faces away (-z) and the back faces the opponent, so the
  // heel goal sits at +z: that is the back kick. A full turn would bring the same
  // +z goal in front of the fighter, which reads as a front kick.
  back: {
    windup: {
      pelvisRot: [0.05, 0.3, 0],
      rightFoot: [0.18, 0.55, -0.05],
      rightFootYaw: 1.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.42, 0.34],
      leftHand: [-0.24, 1.42, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [-0.06, -0.2, 0],
      rightFoot: [0.05, 1.3, 0.9],
      rightFootYaw: 2.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.18, 1.36, 0.36],
      leftHand: [-0.18, 1.38, 0.34],
    },
    retract: {
      pelvisRot: [0.02, 0.05, 0],
      rightFoot: [0.14, 0.5, 0.3],
      rightFootYaw: 1.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.22, 1.4, 0.36],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 내려차기 — raise the straight leg overhead, then chop the heel down.
  axe: {
    windup: {
      // Torso leans back to counter the raised leg (체중 중심 뒤로) instead of
      // standing square under a 1.9 m foot goal.
      pelvisRot: [-0.1, 0.12, 0],
      spineUpperRot: [-0.16, -0.02, 0],
      rightFoot: [0.05, 1.98, 0.24],
      // Knee pole up-forward: the raised leg is straight, knee pointing up
      // along the leg line (the default forward pole folds it under the shin).
      rightLegPole: [0, 0.95, 0.25],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.22, 1.5, 0.3],
      leftHand: [-0.2, 1.5, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.12, -0.16, 0],
      spineUpperRot: [0.14, -0.06, 0],
      // Heel chops down the centre line at temple height along a near-straight
      // diagonal leg. The old [1.58, 0.74] goal was at full reach, so the
      // forward leg pole folded the knee low and the shin stood vertical —
      // a knee raise, not an axe blow. Measured FK at this [1.72, 0.72]
      // goal: knee 149° on the diagonal — a straight-leg chop (a shorter
      // goal only adds IK slack and folds the knee toward the pole, 110°).
      rightFoot: [0.04, 1.72, 0.72],
      rightLegPole: [0.05, 0.75, 0.55],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.26, 1.32, 0.42],
      leftHand: [-0.24, 1.34, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.05, -0.1, 0],
      rightFoot: [0.06, 0.9, 0.5],
      rightLegPole: [0.1, 0.45, 0.8],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.24, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 반달차기 — outside-in crescent with the blade of the foot.
  crescent: {
    windup: {
      pelvisRot: [0.04, 0.4, -0.05],
      rightFoot: [0.6, 1.2, 0.35],
      rightFootYaw: 0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.3,
      rightHand: [0.28, 1.44, 0.26],
      leftHand: [-0.18, 1.36, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.02, -0.55, 0.05],
      rightFoot: [-0.3, 1.5, 0.6],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.3, 1.32, 0.18],
      leftHand: [-0.24, 1.44, 0.42],
    },
    retract: {
      pelvisRot: [0.02, -0.2, 0],
      rightFoot: [0.1, 0.8, 0.4],
      rightFootYaw: -0.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.2, 1.4, 0.38],
    },
  },
  // 뒤후려차기 — full turn, straight leg lashed across at head height.
  spinning_hook: {
    windup: {
      pelvisRot: [0.05, 0.4, 0],
      rightFoot: [0.24, 0.55, 0.05],
      rightFootYaw: 0.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.44, 0.28],
      leftHand: [-0.26, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.05, -0.5, 0],
      // Near-max-reach goal (~1.05 m hip span): the straight-leg heel
      // strike needs the span, not a tucked goal (a 0.66 m goal bent the
      // knee to 111°; bend angle is span-driven, the pole only sets the
      // knee plane — pelvis-frame azimuth ~60° keeps the knee up-forward).
      rightFoot: [-0.12, 1.42, 0.84],
      rightLegPole: [0.61, 0.5, 0.35],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.32, 1.28, 0.1],
      leftHand: [-0.26, 1.46, 0.4],
    },
    retract: {
      pelvisRot: [0.01, -0.2, 0],
      rightFoot: [0.12, 0.7, 0.2],
      rightFootYaw: -0.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.2, 1.42, 0.36],
    },
  },
  // 뒤돌려차기 — full turn, heel thrust at hip height on the way round.
  spinning_heel: {
    windup: {
      pelvisRot: [0.06, 0.45, 0],
      rightFoot: [0.2, 0.6, 0.0],
      rightFootYaw: 1.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.6,
      rightHand: [0.26, 1.42, 0.3],
      leftHand: [-0.24, 1.4, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [-0.08, -0.35, 0],
      rightFoot: [0.04, 1.0, 1.02],
      rightLegPole: [-0.35, 0.45, -0.66],
      rightFootYaw: 1.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      // Support foot pivots on the ball through the spin (baked FOOT_L yaw
      // FK-verified ≥1.0 rad like the other spin styles; 1.1 baked to 0.91).
      leftFootYaw: 1.25,
      rightHand: [0.24, 1.32, 0.18],
      leftHand: [-0.24, 1.42, 0.34],
    },
    retract: {
      pelvisRot: [0.02, -0.1, 0],
      rightFoot: [0.16, 0.55, 0.3],
      rightFootYaw: 0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.32],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 회오리차기 — jump, spin the whole body once, land the instep horizontally.
  tornado: {
    windup: {
      pelvisRot: [0.04, 0.45, 0],
      rightFoot: [0.26, 0.5, 0.05],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.26, 1.44, 0.28],
      leftHand: [-0.28, 1.4, 0.3],
    },
    peak: {
      // Airborne extension: the pelvis drives up through the spin so the
      // instep can reach the head line (resolved foot height was ~1.45 m
      // vs the 1.79 m jaw target — the generic jump bump alone, anchored
      // to the low Jin guard in the fit, could not buy the height).
      pelvisOffset: [0, 0.06, 0.02],
      pelvisRot: [-0.08, -0.4, 0],
      rightFoot: [-0.08, 1.52, 0.88],
      rightLegPole: [-0.33, 0.5, -0.62],
      rightFootYaw: -0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.34, 1.26, 0.14],
      leftHand: [-0.28, 1.46, 0.4],
    },
    retract: {
      pelvisRot: [-0.02, -0.15, 0],
      rightFoot: [0.1, 0.62, 0.25],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.22, 1.42, 0.36],
    },
  },
  // 뛰어앞차기 — the front kick, thrown in flight.
  jumping_front: {
    windup: {
      pelvisRot: [0.05, 0.18, 0],
      rightFoot: [0.12, 0.66, 0.26],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.12,
      rightHand: [0.2, 1.42, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [-0.06, -0.2, 0],
      rightFoot: [0.05, 1.12, 0.98],
      rightFootYaw: 0.05,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.32, 0.18],
      leftHand: [-0.22, 1.42, 0.3],
    },
    retract: {
      pelvisRot: [0.02, 0, 0],
      rightFoot: [0.1, 0.55, 0.3],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 날아옆차기 — the side kick, thrown sideways in flight.
  flying_side: {
    windup: {
      pelvisRot: [0.05, 0.25, -0.05],
      rightFoot: [0.2, 0.8, -0.05],
      rightFootYaw: 1.0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.18, 1.46, 0.24],
      leftHand: [-0.16, 1.34, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.02, 0.03],
      pelvisRot: [-0.06, -0.58, -0.1],
      rightFoot: [0.32, 1.05, 1.05],
      rightFootYaw: 1.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.26, 1.34, 0.04],
      leftHand: [-0.26, 1.44, 0.3],
    },
    retract: {
      pelvisRot: [0.02, -0.2, -0.04],
      rightFoot: [0.2, 0.6, 0.2],
      rightFootYaw: 0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.24],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 다리걸기 — drop the hips and reap the support leg.
  sweep: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.04, 0.3, 0],
      rightFoot: [0.16, 0.3, 0.1],
      rightFootYaw: -0.3,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 0.3,
      rightHand: [0.26, 1.28, 0.3],
      leftHand: [-0.24, 1.3, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.13, 0.02],
      pelvisRot: [0.06, -0.85, 0],
      rightFoot: [-0.1, 0.14, 0.85],
      rightFootYaw: -0.6,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 1.0,
      rightHand: [0.34, 1.14, 0.2],
      leftHand: [-0.3, 1.2, 0.28],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0],
      pelvisRot: [0.04, -0.35, 0],
      rightFoot: [0.08, 0.2, 0.3],
      rightFootYaw: -0.4,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 0.6,
      rightHand: [0.28, 1.3, 0.3],
      leftHand: [-0.24, 1.32, 0.32],
    },
  },
  // 짓밟기 — knee lift, then the sole drives straight down.
  stomp: {
    windup: {
      pelvisOffset: [0, -0.02, 0],
      pelvisRot: [0.04, 0.1, 0],
      rightFoot: [0.1, 0.86, 0.28],
      rightFootYaw: 0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.4, 0.34],
      leftHand: [-0.18, 1.34, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.04, -0.05, 0],
      rightFoot: [0.08, 0.16, 0.52],
      rightFootYaw: 0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.15,
      rightHand: [0.26, 1.32, 0.3],
      leftHand: [-0.22, 1.3, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.05, 0],
      rightFoot: [0.1, 0.3, 0.28],
      rightFootYaw: 0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.15,
      rightHand: [0.24, 1.38, 0.32],
      leftHand: [-0.2, 1.38, 0.34],
    },
  },
  // 발놀림 — quick low snaps off the lead leg, kept low and fast.
  footwork: {
    windup: {
      pelvisRot: [0.04, 0.14, 0],
      rightFoot: [0.12, 0.3, 0.16],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.12,
      rightHand: [0.22, 1.42, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.02, -0.15, 0],
      rightFoot: [0.06, 0.55, 0.72],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.38, 0.26],
      leftHand: [-0.2, 1.4, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.04, -0.05, 0],
      rightFoot: [0.1, 0.25, 0.2],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 무릎차기 — clinch posture, hips turn, knee drives up.
  knee: {
    windup: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.04, 0.3, 0],
      // Chamber lifts the striking foot clear of the floor and tucks it
      // under the coming thigh — the old ground-level windup read as a
      // standing leg that suddenly teleported upward at the peak.
      rightFoot: [0.12, 0.3, 0.02],
      rightLegPole: [0.05, 0.85, 0.5],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.64],
      leftHand: [-0.14, 1.32, 0.64],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      // Hips drive forward over the planted support foot and the raised
      // knee leads well ahead of the body (knee point ~0.64 m reach, 0.87 m
      // high -> groin band) instead of the previous upright tuck, which
      // left the knee joint 0.35 m out on the shorter anatomical thigh.
      pelvisOffset: [0, -0.04, 0.2],
      pelvisRot: [0.04, -0.28, 0],
      rightFoot: [0.08, 0.5, 0.5],
      // Knee pole up-forward drives the knee joint itself to the target
      // height; the default forward pole collapsed the knee to ankle height
      // from deep-stances (measured 0.09 m in Gon).
      rightLegPole: [0.08, 0.25, 0.65],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.64],
      leftHand: [-0.14, 1.32, 0.64],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.05, 0],
      pelvisRot: [0.04, -0.1, 0],
      rightFoot: [0.12, 0.24, 0.05],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.6],
      leftHand: [-0.14, 1.32, 0.6],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },

  // 클린치무릎 — collar tie: the hands pull the opponent down while the knee
  // rises, so the pelvis sinks and travels forward instead of staying upright.
  knee_clinch: {
    windup: {
      pelvisOffset: [0, -0.07, -0.02],
      pelvisRot: [0.06, 0.22, 0],
      rightFoot: [0.1, 0.2, -0.05],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.5, 0.5],
      leftHand: [-0.12, 1.5, 0.5],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.12],
      pelvisRot: [0.06, -0.24, 0],
      rightFoot: [0.06, 0.7, 0.5],
      rightLegPole: [0.08, 0.75, 0.6],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.42, 0.46],
      leftHand: [-0.12, 1.42, 0.46],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightFoot: [0.1, 0.3, 0.06],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.46, 0.48],
      leftHand: [-0.12, 1.46, 0.48],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 신장무릎 — side body lock: the torso is already turned away and the knee
  // travels up-and-out to the flank instead of straight down the centre line.
  knee_kidney: {
    windup: {
      pelvisOffset: [0, -0.05, -0.02],
      pelvisRot: [0.05, -0.5, 0.06],
      rightFoot: [0.16, 0.18, -0.04],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.16, 1.36, 0.5],
      leftHand: [-0.06, 1.3, 0.52],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.02, 0.08],
      pelvisRot: [0.05, -0.9, 0.1],
      rightFoot: [0.34, 0.6, 0.34],
      rightLegPole: [0.35, 0.7, 0.5],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.18, 1.34, 0.46],
      leftHand: [-0.02, 1.28, 0.5],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.05, -0.6, 0.06],
      rightFoot: [0.2, 0.26, 0],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.17, 1.35, 0.48],
      leftHand: [-0.05, 1.29, 0.51],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 허벅지무릎 — femoral chop: the grip sits on the trapped leg, so the hands
  // stay low and the whole body drops into the knee.
  knee_femoral: {
    windup: {
      pelvisOffset: [0, -0.1, -0.02],
      pelvisRot: [0.06, 0.26, 0],
      rightFoot: [0.12, 0.12, -0.06],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.16, 1.1, 0.5],
      leftHand: [-0.16, 1.08, 0.52],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.13, 0.1],
      pelvisRot: [0.06, -0.22, 0],
      rightFoot: [0.1, 0.32, 0.42],
      rightLegPole: [0.08, 0.7, 0.55],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.16, 1.02, 0.44],
      leftHand: [-0.16, 1.0, 0.46],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.1, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightFoot: [0.12, 0.2, 0.04],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.15, 1.06, 0.46],
      leftHand: [-0.15, 1.04, 0.48],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 날아무릎 — flying knee: a deep load, then both soles leave the floor and
  // the trailing leg tucks behind the striking knee.
  knee_flying: {
    windup: {
      pelvisOffset: [0, -0.12, 0.02],
      pelvisRot: [0.1, 0.3, 0],
      rightFoot: [0.1, 0.1, -0.1],
      leftFoot: [-0.16, KICK_SUPPORT_FOOT_Y, 0.1],
      rightHand: [0.14, 1.38, 0.5],
      leftHand: [-0.14, 1.36, 0.52],
    },
    peak: {
      pelvisOffset: [0, 0.22, 0.14],
      pelvisRot: [0.1, -0.3, 0],
      rightFoot: [0.08, 0.92, 0.5],
      rightLegPole: [0.08, 0.6, 0.7],
      leftFoot: [-0.12, 0.34, -0.16],
      rightHand: [0.16, 1.4, 0.5],
      leftHand: [-0.16, 1.42, 0.42],
    },
    retract: {
      pelvisOffset: [0, 0.05, 0.06],
      pelvisRot: [0.1, -0.12, 0],
      rightFoot: [0.1, 0.42, 0.2],
      leftFoot: [-0.14, 0.12, -0.02],
      rightHand: [0.15, 1.4, 0.46],
      leftHand: [-0.15, 1.42, 0.4],
    },
  },
};

/**
 * Fraction of a rotational style's total spin reached at each phase.
 *
 * The neutral frame carries the remaining rotation (`1.0`), so a full-turn kick
 * unwinds forwards instead of spinning back to the guard.
 *
 * @korean 발차기회전비율
 */
const KICK_SPIN_PHASE_FRACTIONS: Readonly<
  Record<"windup" | "peak" | "retract", number>
> = {
  windup: 0.1,
  peak: 0.44,
  retract: 0.88,
};

/**
 * Spin timing for styles whose turn is a different shape from a full revolution.
 *
 * A back kick (뒤차기) is a half turn: the back has to face the target at the
 * strike, so the turn is front-loaded and completes on the retract. The
 * recovery then turns the body back to the guard.
 *
 * @korean 발차기유형회전비율
 */
const KICK_SPIN_FRACTIONS_BY_STYLE: Partial<
  Readonly<Record<KickStyle, Readonly<Record<"windup" | "peak" | "retract", number>>>>
> = {
  back: { windup: 0.15, peak: 0.9, retract: 1 },
};

/**
 * Sign of a rotational back-leg kick's turn. The fighter turns toward the back
 * shoulder (the rear leg's side) so the rear leg sweeps round with the hips.
 * For a right-lead guard that is a negative yaw.
 *
 * @korean 뒤어깨방향회전
 */
const BACK_SHOULDER_TURN = -1;

/**
 * Whether a kick style strikes with the rear (back) leg (뒷다리).
 *
 * Mechanics are authored for the right (lead) leg and mirrored here for every
 * style whose taxonomy leg is `left`. Footwork and knee strikes stay on the
 * lead leg by principle.
 *
 * @korean 뒷다리차기여부
 */
function isBackLegKickStyle(style: KickStyle): boolean {
  return KICK_STYLE_INFO[style].leg === "left";
}

/**
 * Signed whole-body turn of a kick style (radians, 0 for non-rotational).
 *
 * @korean 발차기몸통회전
 */
function kickBodyTurn(style: KickStyle): number {
  const spin = KICK_STYLE_INFO[style].spin;
  if (!spin) return 0;
  return isBackLegKickStyle(style) ? BACK_SHOULDER_TURN * spin : spin;
}

/** Negate a fighter-space point's x (mirror across the sagittal plane). */
function mirrorTupleX(v: Vec3Tuple): Vec3Tuple {
  return [-v[0], v[1], v[2]];
}

/** Mirror a Euler-style rotation: keep the forward bend, negate yaw and roll. */
function mirrorRotationTuple(v: Vec3Tuple): Vec3Tuple {
  return [v[0], -v[1], -v[2]];
}

/**
 * Move a kick's authored right-leg mechanics onto the rear (left) leg.
 *
 * Targets are absolute in fighter space, so the rear leg's kick is the mirror
 * image of the authored one: x flips, z (forward reach) is unchanged, the
 * former striking foot becomes the left (rear) foot and the former support
 * becomes the right (front) support. The rear foot therefore starts behind the
 * body and drives forward past the support leg to land in front, which is how a
 * back-leg front kick, roundhouse or axe kick is delivered.
 *
 * @korean 뒷다리발차기전환
 */
function swapKickingLeg(pose: CanonicalPose): CanonicalPose {
  const base = canonicalGuardPose();
  const rightFoot = pose.rightFoot ?? base.rightFoot;
  const leftFoot = pose.leftFoot ?? base.leftFoot;
  const swapped: CanonicalPose = {
    ...pose,
    leftFoot: mirrorTupleX(rightFoot),
    rightFoot: mirrorTupleX(leftFoot),
    leftFootYaw: -(pose.rightFootYaw ?? base.rightFootYaw ?? 0),
    rightFootYaw: -(pose.leftFootYaw ?? base.leftFootYaw ?? 0),
    leftLegPole: pose.rightLegPole ? mirrorTupleX(pose.rightLegPole) : undefined,
    rightLegPole: pose.leftLegPole ? mirrorTupleX(pose.leftLegPole) : undefined,
    pelvisRot: mirrorRotationTuple(pose.pelvisRot ?? base.pelvisRot ?? [0, 0, 0]),
  };
  return {
    ...swapped,
    ...(pose.spineUpperRot ? { spineUpperRot: mirrorRotationTuple(pose.spineUpperRot) } : {}),
    ...(pose.headRot ? { headRot: mirrorRotationTuple(pose.headRot) } : {}),
  };
}

/**
 * Rotate a fighter-space point about the body's vertical axis.
 *
 * @korean 수직축회전
 */
function rotateAboutY(point: Vec3Tuple, yaw: number): Vec3Tuple {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
}

/**
 * Generic phase-keyed mechanics table: one authored pose delta per clip phase.
 *
 * Every discipline (주먹 punches, 발차기 kicks, 관절기 locks, 던지기 throws,
 * 막기 blocks) shares this shape, so a single helper can merge it over the
 * canonical guard and a single test can prove the styles stay distinct.
 *
 * @korean 유형역학표
 */
export type StyleMechanics<S extends string> = Readonly<
  Record<S, Readonly<Record<"windup" | "peak" | "retract", Partial<CanonicalPose>>>>
>;

/** Merge one style's authored phase delta over the canonical guard. */
function styledPose<S extends string>(
  table: StyleMechanics<S>,
  style: S,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  return { ...canonicalGuardPose(), ...table[style][phase] };
}

/**
 * Authored mechanics for every Korean grapple style (관절기 유형).
 *
 * Grapple techniques keep both feet planted — the control comes from the grip
 * geometry, the hip line and the spine, which is exactly what distinguishes a
 * 손목꺾기 from a 삼각조르기. LEFT/RIGHT hands are authored in fighter-local
 * space (forward `+Z`), so a rear choke sits high and tight while a leg pick
 * dives to ankle height.
 *
 * @korean 관절기유형역학표
 */
export const GRAPPLE_STYLE_MECHANICS: StyleMechanics<GrappleStyle> = {
  // 손목꺾기 — square hips, both hands on one wrist at chest height.
  wrist_lock: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.18, 0],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.22, 1.34, 0.5],
      leftHand: [-0.16, 1.3, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.05],
      pelvisRot: [0.07, -0.18, 0],
      headRot: [0.12, 0.1, 0],
      rightHand: [0.1, 1.3, 0.72],
      leftHand: [-0.1, 1.36, 0.6],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.06, 0],
      headRot: [0.1, 0.04, 0],
      rightHand: [0.18, 1.32, 0.44],
      leftHand: [-0.16, 1.36, 0.46],
    },
  },
  // 소원꺾기 — the wrist traces a circle, so the hands sweep across the body
  // while the torso counter-rotates through the whole clip.
  small_circle: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.3, 0.05],
      spineUpperRot: [0.05, 0.24, 0],
      headRot: [0.1, 0.2, 0],
      rightHand: [0.3, 1.4, 0.34],
      leftHand: [-0.12, 1.42, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.04],
      pelvisRot: [0.06, -0.35, -0.03],
      spineUpperRot: [0.05, -0.3, 0],
      headRot: [0.08, -0.24, 0],
      rightHand: [0.02, 1.4, 0.66],
      leftHand: [-0.26, 1.36, 0.52],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.12, 0],
      spineUpperRot: [0.05, -0.1, 0],
      headRot: [0.08, -0.06, 0],
      rightHand: [0.16, 1.38, 0.46],
      leftHand: [-0.2, 1.38, 0.44],
    },
  },
  // 손가락꺾기 — tiny grip, hands pulled close to the chest, chin tucked.
  finger_lock: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.1, 0.24, 0],
      headRot: [0.16, 0.08, 0],
      rightHand: [0.18, 1.24, 0.36],
      leftHand: [-0.08, 1.22, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.1, -0.24, 0],
      headRot: [0.22, 0.1, 0],
      rightHand: [0.08, 1.2, 0.5],
      leftHand: [-0.02, 1.24, 0.44],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.1, -0.08, 0],
      headRot: [0.18, 0.06, 0],
      rightHand: [0.14, 1.22, 0.4],
      leftHand: [-0.06, 1.24, 0.38],
    },
  },
  // 팔꿈치꺾기 — the elbow is clamped against the ribs and levered up.
  elbow_lock: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.34, 0],
      spineUpperRot: [0.12, 0.1, 0],
      headRot: [0.1, 0.14, 0],
      rightHand: [0.3, 1.5, 0.3],
      leftHand: [-0.02, 1.3, 0.44],
    },
    peak: {
      pelvisOffset: [0, -0.08, 0.04],
      pelvisRot: [0.12, -0.3, 0],
      spineUpperRot: [0.16, -0.12, 0],
      headRot: [0.14, -0.1, 0],
      // Press hand drives down behind the elbow point (팔꿈치 뒤를 누름)
      // at chest height while the free hand controls the extended wrist;
      // the old press goal floated at face height (1.58 m).
      rightHand: [0.14, 1.3, 0.52],
      leftHand: [-0.18, 1.34, 0.55],
    },
    retract: {
      pelvisOffset: [0, -0.06, 0],
      pelvisRot: [0.1, -0.1, 0],
      spineUpperRot: [0.13, -0.04, 0],
      headRot: [0.12, -0.04, 0],
      rightHand: [0.24, 1.52, 0.36],
      leftHand: [-0.02, 1.26, 0.46],
    },
  },
  // 팔꺾기 — arm straightened away from the body while the hips retreat.
  arm_bar: {
    windup: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.08, 0.4, 0],
      spineUpperRot: [0.12, 0.12, 0],
      headRot: [0.06, 0.16, 0],
      rightHand: [0.24, 1.46, 0.5],
      leftHand: [-0.08, 1.44, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.07, -0.06],
      pelvisRot: [0.1, -0.5, 0],
      spineUpperRot: [0.18, -0.16, 0],
      headRot: [0.08, -0.2, 0],
      rightHand: [0.1, 1.52, 0.78],
      leftHand: [-0.02, 1.5, 0.72],
    },
    retract: {
      pelvisOffset: [0, -0.05, -0.02],
      pelvisRot: [0.08, -0.2, 0],
      spineUpperRot: [0.14, -0.06, 0],
      headRot: [0.06, -0.08, 0],
      rightHand: [0.2, 1.46, 0.56],
      leftHand: [-0.06, 1.44, 0.5],
    },
  },
  // 어깨꺾기 — the torso turns away while the grip stays in front and low.
  shoulder_lock: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.2, 0],
      spineUpperRot: [0.05, -0.12, 0],
      headRot: [-0.04, -0.14, 0],
      rightHand: [0.26, 1.4, 0.44],
      leftHand: [-0.06, 1.36, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.08, 0.45, 0],
      spineUpperRot: [0.06, 0.3, 0],
      headRot: [-0.06, -0.3, 0],
      rightHand: [0.22, 1.44, 0.5],
      leftHand: [0.06, 1.3, 0.42],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.06, 0.16, 0],
      spineUpperRot: [0.05, 0.1, 0],
      headRot: [-0.04, -0.12, 0],
      rightHand: [0.24, 1.4, 0.46],
      leftHand: [-0.04, 1.34, 0.4],
    },
  },
  // 목꺾기 — both hands on the head, cranking the chin off the centre line.
  neck_crank: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.22, 0],
      headRot: [-0.04, 0.2, 0],
      rightHand: [0.16, 1.52, 0.42],
      leftHand: [-0.14, 1.5, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.06, -0.3, 0],
      spineUpperRot: [0.05, -0.14, 0],
      headRot: [-0.06, -0.4, 0.1],
      rightHand: [0.1, 1.6, 0.5],
      leftHand: [-0.06, 1.54, 0.46],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      headRot: [-0.05, -0.12, 0.04],
      rightHand: [0.14, 1.56, 0.44],
      leftHand: [-0.1, 1.52, 0.42],
    },
  },
  // 뒤조르기 — elbows flare wide, hands close behind the head, weight back.
  choke_rear: {
    windup: {
      pelvisOffset: [0, -0.04, -0.04],
      pelvisRot: [0.06, 0.12, 0],
      headRot: [-0.04, 0.06, 0],
      rightHand: [0.14, 1.54, 0.5],
      leftHand: [-0.14, 1.56, 0.46],
      rightElbowPole: [0.9, -0.2, 0.1],
      leftElbowPole: [-0.9, -0.2, 0.1],
    },
    peak: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.08, 0, 0],
      spineUpperRot: [0.14, 0, 0],
      headRot: [-0.06, 0, 0],
      rightHand: [0.1, 1.6, 0.56],
      leftHand: [-0.06, 1.62, 0.5],
      rightElbowPole: [0.95, -0.15, 0.05],
      leftElbowPole: [-0.95, -0.15, 0.05],
    },
    retract: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.07, 0.04, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [-0.05, 0.02, 0],
      rightHand: [0.12, 1.56, 0.5],
      leftHand: [-0.1, 1.58, 0.46],
      rightElbowPole: [0.9, -0.2, 0.08],
      leftElbowPole: [-0.9, -0.2, 0.08],
    },
  },
  // 앞조르기 — head trapped under the armpit, hands low, torso folded down.
  choke_front: {
    windup: {
      pelvisOffset: [0, -0.05, 0.02],
      pelvisRot: [0.12, 0.2, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.18, 0, 0],
      rightHand: [0.18, 1.2, 0.5],
      leftHand: [-0.1, 1.3, 0.46],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.1],
      pelvisRot: [0.16, -0.1, 0],
      spineUpperRot: [0.3, 0, 0],
      headRot: [0.24, 0, 0],
      rightHand: [0.12, 1.05, 0.6],
      leftHand: [-0.04, 1.15, 0.55],
    },
    retract: {
      pelvisOffset: [0, -0.06, 0.04],
      pelvisRot: [0.13, -0.02, 0],
      spineUpperRot: [0.24, 0, 0],
      headRot: [0.2, 0, 0],
      rightHand: [0.16, 1.12, 0.52],
      leftHand: [-0.08, 1.22, 0.48],
    },
  },
  // 삼각조르기 — one hand high on the head, the other clamping the arm while
  // the hips tilt under the opponent.
  choke_triangle: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.3, 0.08],
      spineUpperRot: [0.1, 0.14, 0.06],
      headRot: [0.12, 0.12, 0],
      rightHand: [0.2, 1.4, 0.44],
      leftHand: [-0.12, 1.36, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.06],
      pelvisRot: [0.12, -0.22, 0.1],
      spineUpperRot: [0.12, -0.16, 0.08],
      headRot: [0.16, 0.1, 0],
      rightHand: [0.16, 1.32, 0.52],
      leftHand: [-0.06, 1.46, 0.46],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.1, -0.06, 0.04],
      spineUpperRot: [0.1, -0.04, 0.03],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.18, 1.36, 0.46],
      leftHand: [-0.08, 1.4, 0.42],
    },
  },
  // 클린치 — arms wrap the waist, chest pressed in, hips driving forward.
  clinch: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.14, 0],
      headRot: [0.04, 0.06, 0],
      rightHand: [0.18, 1.24, 0.5],
      leftHand: [-0.18, 1.26, 0.48],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.1],
      pelvisRot: [0.08, -0.06, 0],
      spineUpperRot: [0.12, 0, 0],
      headRot: [0.02, 0.04, 0],
      rightHand: [0.1, 1.3, 0.62],
      leftHand: [-0.1, 1.32, 0.6],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.07, 0, 0],
      spineUpperRot: [0.08, 0, 0],
      headRot: [0.03, 0.04, 0],
      rightHand: [0.16, 1.28, 0.5],
      leftHand: [-0.16, 1.3, 0.5],
    },
  },
  // 다리잡기 — deep crouch, both hands diving to ankle height.
  leg_pick: {
    windup: {
      pelvisOffset: [0, -0.08, 0.02],
      pelvisRot: [0.12, 0.16, 0],
      spineLowerRot: [0.06, 0, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.18, 1.0, 0.48],
      leftHand: [-0.18, 0.98, 0.46],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.14],
      pelvisRot: [0.16, -0.12, 0],
      spineLowerRot: [0.1, 0, 0],
      spineMiddleRot: [0.14, 0, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.24, 0, 0],
      rightHand: [0.14, 0.62, 0.78],
      leftHand: [-0.14, 0.6, 0.74],
    },
    retract: {
      pelvisOffset: [0, -0.1, 0.06],
      pelvisRot: [0.13, -0.04, 0],
      spineLowerRot: [0.07, 0, 0],
      spineUpperRot: [0.14, 0, 0],
      headRot: [0.18, 0, 0],
      rightHand: [0.16, 0.86, 0.6],
      leftHand: [-0.16, 0.84, 0.58],
    },
  },
};

/**
 * Authored mechanics for every Korean throw style (던지기 유형).
 *
 * Each throw is authored around its loading direction: a 허리치기 turns the
 * back to the opponent and sinks the hips, an 어깨치기 loads the arm high
 * across the shoulder, a 발걸기 stays tall and rotates through the hooked leg,
 * a 희생던지기 drops the attacker first, a 몸메치기 lifts and slams, and a
 * 내려찍기 drives down from the mount. Both feet stay planted so the boots keep
 * floor contact through the whole clip.
 *
 * @korean 던지기유형역학표
 */
export const THROW_STYLE_MECHANICS: StyleMechanics<ThrowStyle> = {
  // 허리치기 — back turns in, hips drop under the opponent's centre of mass.
  hip_throw: {
    windup: {
      pelvisOffset: [0, -0.07, -0.02],
      pelvisRot: [0.1, 0.5, 0],
      spineUpperRot: [0.1, 0.18, 0],
      headRot: [-0.04, -0.2, 0],
      rightHand: [0.26, 1.34, 0.36],
      leftHand: [-0.2, 1.3, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.11, 0.06],
      pelvisRot: [0.12, -0.62, 0],
      spineUpperRot: [0.18, -0.12, 0],
      headRot: [-0.1, -0.3, 0],
      // Hands grip sleeve and lapel pulling down-forward across the turn;
      // the old side goals parked both hands at the thrower's own hips.
      rightHand: [0.14, 1.12, 0.52],
      leftHand: [-0.2, 1.22, 0.44],
    },
    retract: {
      pelvisOffset: [0, -0.08, 0.02],
      pelvisRot: [0.1, -0.2, 0],
      spineUpperRot: [0.12, -0.04, 0],
      headRot: [-0.06, -0.1, 0],
      rightHand: [0.28, 1.3, 0.34],
      leftHand: [-0.22, 1.28, 0.36],
    },
  },
  // 어깨치기 — the arm loads high across the back and the torso whips through.
  shoulder_throw: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.6, 0],
      spineUpperRot: [0.16, 0.24, 0],
      headRot: [0.02, -0.24, 0],
      rightHand: [0.3, 1.44, 0.3],
      leftHand: [-0.14, 1.42, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.04],
      pelvisRot: [0.16, -0.8, 0],
      spineUpperRot: [0.26, -0.18, 0],
      headRot: [0.1, -0.4, 0],
      // Ssireum grip (샅바잡기): lead hand belts the opponent's waist
      // forward-down, trail hand pulls the sleeve back-high; the old
      // lead goal sat at the thrower's own hip, gripping air.
      rightHand: [0.24, 1.42, 0.58],
      leftHand: [-0.28, 1.45, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.01],
      pelvisRot: [0.12, -0.3, 0],
      spineUpperRot: [0.18, -0.06, 0],
      headRot: [0.04, -0.14, 0],
      rightHand: [0.3, 1.34, 0.3],
      leftHand: [-0.2, 1.36, 0.38],
    },
  },
  // 발걸기 — stays tall, hooks the stepping leg and rotates the opponent over.
  leg_reap: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.24, 0],
      spineUpperRot: [0.08, 0.1, 0],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.1],
      rightFootYaw: 0.3,
      rightHand: [0.2, 1.36, 0.5],
      leftHand: [-0.16, 1.32, 0.48],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.08],
      pelvisRot: [0.08, -0.85, 0],
      spineUpperRot: [0.1, -0.16, 0],
      headRot: [0.02, -0.3, 0],
      rightFoot: [0.3, PLANTED_FOOT_Y, 0.46],
      leftFoot: [-0.2, PLANTED_FOOT_Y, -0.12],
      rightFootYaw: 1.1,
      rightHand: [0.14, 1.3, 0.6],
      leftHand: [-0.1, 1.42, 0.58],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.06, -0.3, 0],
      spineUpperRot: [0.08, -0.06, 0],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.26],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.1],
      rightFootYaw: 0.5,
      rightHand: [0.18, 1.34, 0.52],
      leftHand: [-0.14, 1.36, 0.5],
    },
  },
  // 희생던지기 — the attacker's own weight drops first, pulling the opponent over.
  // Fall-back sacrifice (뒤로 넘어지는 희생던지기): pelvis falls toward the
  // floor, spine reclines, feet plant into the opponent's hips to lever
  // them overhead. The previous peak was a standing crouch-pull (pelvis
  // −0.11, spine pitched forward, feet planted) — a different technique.
  sacrifice: {
    windup: {
      // The fall begins in the windup (weight already dropping, feet
      // leaving the floor to plant into the opponent) — starting the drop
      // only at peak drove the interpolated support foot ~3 cm under.
      pelvisOffset: [0, -0.34, -0.02],
      pelvisRot: [0.04, 0.3, 0],
      spineUpperRot: [-0.05, 0.12, 0],
      rightHand: [0.22, 1.3, 0.5],
      leftHand: [-0.2, 1.28, 0.46],
      rightFoot: [0.2, 0.2, 0.34],
      leftFoot: [-0.2, 0.17, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.62, 0.12],
      pelvisRot: [-0.18, -0.2, 0],
      spineLowerRot: [-0.12, 0, 0],
      spineMiddleRot: [-0.2, 0, 0],
      spineUpperRot: [-0.38, -0.06, 0],
      headRot: [-0.1, -0.06, 0],
      rightFoot: [0.2, 0.46, 0.55],
      leftFoot: [-0.2, 0.42, 0.5],
      rightHand: [0.22, 1.12, 0.6],
      leftHand: [-0.2, 1.08, 0.56],
    },
    retract: {
      pelvisOffset: [0, -0.45, 0.08],
      pelvisRot: [-0.08, -0.08, 0],
      spineUpperRot: [-0.15, 0, 0],
      headRot: [-0.04, 0, 0],
      rightFoot: [0.22, 0.25, 0.4],
      leftFoot: [-0.22, 0.22, 0.36],
      rightHand: [0.2, 1.1, 0.5],
      leftHand: [-0.18, 1.08, 0.48],
    },
  },
  // 몸메치기 — a small lift into a straight drop.
  body_drop: {
    windup: {
      pelvisOffset: [0, 0.02, -0.02],
      pelvisRot: [0.06, 0.2, 0],
      spineUpperRot: [0.06, 0.08, 0],
      rightHand: [0.2, 1.5, 0.44],
      leftHand: [-0.2, 1.5, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.1],
      pelvisRot: [0.14, -0.16, 0],
      spineUpperRot: [0.26, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.16, 1.02, 0.66],
      leftHand: [-0.16, 1.0, 0.62],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.04],
      pelvisRot: [0.1, -0.04, 0],
      spineUpperRot: [0.16, 0, 0],
      headRot: [0.08, 0, 0],
      rightHand: [0.18, 1.2, 0.52],
      leftHand: [-0.18, 1.18, 0.5],
    },
  },
  // 내려찍기 — mounted, one hand pins, the other drives straight down.
  mount_press: {
    windup: {
      pelvisOffset: [0, -0.1, 0.02],
      pelvisRot: [0.16, 0.24, 0],
      spineUpperRot: [0.16, 0.1, 0],
      headRot: [0.16, 0.08, 0],
      rightHand: [0.16, 1.36, 0.4],
      leftHand: [-0.16, 1.2, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.08],
      pelvisRot: [0.1, -0.18, 0],
      spineLowerRot: [0.14, 0, 0],
      spineMiddleRot: [0.2, 0, 0],
      spineUpperRot: [0.3, 0, 0],
      headRot: [0.2, 0, 0],
      rightHand: [0.1, 0.78, 0.62],
      leftHand: [-0.18, 1.0, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.12, 0.04],
      pelvisRot: [0.17, -0.04, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.14, 1.05, 0.5],
      leftHand: [-0.17, 1.1, 0.32],
    },
  },
};

/**
 * Authored mechanics for every Korean defence style (막기·받아넘기기 유형).
 *
 * Blocks absorb on the forearm at their declared guard height (얼굴/가운데/아래)
 * while parries meet the line of the attack and roll it past; the catch style
 * receives the limb and takes the grip. Both feet stay planted.
 *
 * @korean 방어유형역학표
 */
export const DEFENSE_STYLE_MECHANICS: StyleMechanics<DefenseStyle> = {
  // 얼굴막기 — the forearm rises above the head to meet a descending strike.
  high_block: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.2, 0],
      headRot: [0.02, 0, 0],
      rightHand: [0.16, 1.3, 0.34],
      leftHand: [-0.14, 1.32, 0.3],
      shoulderRRot: [-0.8, 0, 0.06],
      shoulderLRot: [-0.8, 0, -0.06],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.05, -0.1, 0],
      headRot: [-0.1, 0, 0],
      rightHand: [0.12, 1.66, 0.42],
      leftHand: [-0.12, 1.62, 0.38],
      shoulderRRot: [-1.25, 0, 0.1],
      shoulderLRot: [-1.25, 0, -0.1],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.06, -0.16, 0],
      headRot: [-0.04, 0, 0],
      rightHand: [0.14, 1.5, 0.36],
      leftHand: [-0.14, 1.48, 0.34],
      shoulderRRot: [-0.9, 0, 0.06],
      shoulderLRot: [-0.9, 0, -0.06],
    },
  },
  // 가운데막기 — the forearm crosses the chest and stops a body-level strike.
  middle_block: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.28, 0],
      rightHand: [0.22, 1.32, 0.2],
      leftHand: [-0.1, 1.3, 0.28],
      shoulderRRot: [-0.7, 0, 0.06],
      shoulderLRot: [-0.6, 0, -0.06],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.06, -0.2, 0],
      headRot: [0.06, 0.04, 0],
      rightHand: [0.04, 1.34, 0.5],
      leftHand: [-0.18, 1.3, 0.42],
      shoulderRRot: [-0.9, 0, 0.1],
      shoulderLRot: [-0.7, 0, -0.06],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.12, 0],
      rightHand: [0.16, 1.34, 0.34],
      leftHand: [-0.14, 1.32, 0.34],
      shoulderRRot: [-0.75, 0, 0.07],
      shoulderLRot: [-0.62, 0, -0.06],
    },
  },
  // 아래막기 — the forearm sweeps down past the hip to knock a low attack away.
  low_block: {
    windup: {
      pelvisOffset: [0, -0.04, -0.01],
      pelvisRot: [0.06, -0.26, 0],
      headRot: [0.08, 0.04, 0],
      rightHand: [0.24, 1.42, 0.28],
      leftHand: [-0.14, 1.4, 0.3],
      shoulderRRot: [-0.55, 0, 0.06],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.02],
      pelvisRot: [0.07, -0.16, 0],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.1, 1.0, 0.5],
      leftHand: [-0.16, 1.44, 0.34],
      shoulderRRot: [-0.2, 0, 0.14],
      shoulderLRot: [-0.6, 0, -0.06],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.06, -0.22, 0],
      headRot: [0.1, 0.04, 0],
      rightHand: [0.18, 1.16, 0.38],
      leftHand: [-0.15, 1.42, 0.32],
      shoulderRRot: [-0.4, 0, 0.1],
    },
  },
  // 받아넘기기 — the lead hand meets the strike and rolls it across the centre.
  parry: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.18, 0],
      rightHand: [0.2, 1.36, 0.26],
      leftHand: [-0.12, 1.4, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [0.06, -0.26, 0],
      spineUpperRot: [0.05, -0.16, 0],
      headRot: [0.04, -0.08, 0],
      rightHand: [-0.02, 1.46, 0.62],
      leftHand: [-0.24, 1.3, 0.5],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.2, 0],
      rightHand: [0.14, 1.42, 0.4],
      leftHand: [-0.18, 1.32, 0.4],
    },
  },
  // 흘리기 — a circular redirect that carries the strike across the body.
  deflection: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.24, 0],
      spineUpperRot: [0.05, 0.12, 0],
      rightHand: [0.3, 1.32, 0.28],
      leftHand: [-0.06, 1.44, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [0.06, -0.36, 0],
      spineUpperRot: [0.05, 0.28, 0],
      headRot: [0, -0.2, 0],
      rightHand: [-0.12, 1.4, 0.6],
      leftHand: [-0.3, 1.32, 0.42],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      spineUpperRot: [0.05, 0.08, 0],
      headRot: [0, -0.06, 0],
      rightHand: [0.08, 1.4, 0.42],
      leftHand: [-0.2, 1.36, 0.38],
    },
  },
  // 받아잡기 — receive the limb, clamp it to the chest, hips sit back.
  catch: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.16, 0],
      rightHand: [0.22, 1.34, 0.36],
      leftHand: [-0.2, 1.3, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.1, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [0.06, 0, 0],
      rightHand: [0.06, 1.26, 0.5],
      leftHand: [-0.06, 1.3, 0.48],
    },
    retract: {
      pelvisOffset: [0, -0.04, -0.01],
      pelvisRot: [0.07, 0.14, 0],
      spineUpperRot: [0.06, 0, 0],
      rightHand: [0.14, 1.28, 0.42],
      leftHand: [-0.14, 1.3, 0.4],
    },
  },
};

/**
 * Authored mechanics for every Korean elbow style (팔꿈치 유형).
 *
 * The hand is deliberately kept close to the shoulder so the elbow point leads
 * the strike; `rightElbowPole` steers that point across, up, around, behind or
 * down through the clip.
 *
 * @korean 팔꿈치유형역학표
 */
export const ELBOW_STYLE_MECHANICS: StyleMechanics<ElbowStyle> = {
  // 수평팔꿈치 — torso drives through, elbow point travels across the centre.
  horizontal: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.34, 0],
      rightHand: [0.32, 1.48, 0.22],
      rightElbowPole: [0.5, -0.3, 0.4],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    peak: {
      // Slightly more forward weight and a straighter outboard pole: the
      // elbow point clears 0.5 m on every build including the compact Hacker
      // arm, while staying level with the shoulder.
      pelvisOffset: [0, -0.03, 0.1],
      pelvisRot: [0.08, -0.7, 0],
      rightHand: [0.36, 1.58, 0.28],
      rightElbowPole: [0.6, 0.1, 1.1],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.07, -0.42, 0],
      rightHand: [0.26, 1.46, 0.34],
      rightElbowPole: [0.55, -0.1, 0.7],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 올려팔꿈치 — the hand starts low and the elbow drives up past chin height
  // while the legs extend.
  uppercut: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.12, 0.3, 0],
      rightHand: [0.3, 1.18, 0.26],
      // Elbow stays tucked at the ribs while coiled — the previous out-down
      // pole flared it ~0.6 m outboard like a chicken wing.
      rightElbowPole: [0.3, -0.85, 0.05],
      leftHand: [-0.16, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      // Weight drives forward onto the lead foot as the elbow chops up, so
      // the elbow point itself clears 0.4 m in front of the fighter root on
      // every build (the old upright torso kept it at 0.28-0.33 m on the
      // shorter anatomical arm).
      pelvisOffset: [0, -0.02, 0.1],
      pelvisRot: [0.16, -0.6, 0],
      rightHand: [0.34, 1.58, 0.28],
      rightElbowPole: [0.45, 1.15, 0.5],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.008, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y - 0.008, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, -0.36, 0],
      rightHand: [0.22, 1.38, 0.3],
      // Elbow re-chambers to the ribs on retract: pole mostly DOWN with a
      // small outboard component, so the folded arm hangs the elbow below
      // the shoulder instead of winging it out (FK: the previous [0.35,-0.6]
      // pole still put the settle elbow at radius 0.60 m vs 0.56 m at peak,
      // with x=0.59 m outboard of a shoulder at x~0.3 m).
      rightElbowPole: [0.15, -0.8, 0.2],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 돌려팔꿈치 — the whole pelvis turns through 85° so the elbow whips around.
  spinning: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.06, 0.7, 0],
      spineUpperRot: [0.06, 0.3, 0],
      rightHand: [0.34, 1.5, 0.06],
      rightElbowPole: [0.8, -0.1, -0.2],
      leftHand: [-0.12, 1.4, 0.42],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.08],
      pelvisRot: [0.08, -0.95, 0],
      spineUpperRot: [0.06, -0.6, 0],
      headRot: [0, -0.5, 0],
      rightHand: [0.28, 1.56, 0.34],
      rightElbowPole: [0.2, 0.2, 1.0],
      leftHand: [-0.2, 1.36, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.9, 0],
      spineUpperRot: [0.06, -0.2, 0],
      headRot: [0, -0.24, 0],
      rightHand: [0.3, 1.5, 0.24],
      rightElbowPole: [0.5, 0, 0.6],
      leftHand: [-0.16, 1.38, 0.36],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 뒤팔꿈치 — the torso turns away and the elbow is thrown behind the body.
  back: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.4, 0],
      rightHand: [0.3, 1.46, 0.42],
      rightElbowPole: [0.6, 0, 0.8],
      leftHand: [-0.12, 1.4, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, 0.7, 0],
      spineUpperRot: [0.06, 0.5, 0],
      headRot: [0, 0.4, 0],
      rightHand: [0.24, 1.52, 0.1],
      rightElbowPole: [0.4, 0, -1.0],
      leftHand: [-0.2, 1.38, 0.36],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.06, 0.6, 0],
      spineUpperRot: [0.06, 0.16, 0],
      headRot: [0, 0.2, 0],
      rightHand: [0.26, 1.48, 0.26],
      rightElbowPole: [0.5, 0, -0.4],
      leftHand: [-0.18, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 내려팔꿈치 — elbow cocked above the shoulder, then dropped onto the target.
  downward: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.4, 0],
      rightHand: [0.34, 1.6, 0.16],
      rightElbowPole: [0.5, 1.0, -0.2],
      leftHand: [-0.14, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    peak: {
      // The dropping elbow drives the fist well below chin height (hand y
      // 1.08 goal -> ~1.28 m max on the tallest build) and the body commits
      // forward so the elbow point clears 0.5 m even on the Hacker build.
      pelvisOffset: [0, -0.07, 0.09],
      pelvisRot: [0.14, -0.45, 0],
      spineUpperRot: [0.16, -0.1, 0],
      headRot: [0.14, 0, 0],
      rightHand: [0.26, 1.08, 0.5],
      rightElbowPole: [0.35, 1.0, 0.5],
      leftHand: [-0.14, 1.38, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0.01],
      pelvisRot: [0.1, -0.2, 0],
      spineUpperRot: [0.1, -0.04, 0],
      headRot: [0.08, 0, 0],
      rightHand: [0.3, 1.4, 0.32],
      // Recovery re-chambers the elbow DOWN at the ribs: the previous
      // up-out pole kept the elbow winged wide through rechamber/settle
      // (FK radius 0.68 m vs 0.56 m at peak — recovery read as more
      // extended than the strike itself).
      rightElbowPole: [0.35, -0.55, 0.25],
      leftHand: [-0.14, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
};

/**
 * Whether a kick drives its body forward into the strike. Rear-leg kicks
 * that do not turn the body travel forward; back and spinning kicks turn the
 * fighter, and knee and footwork strikes keep the lead leg.
 */
function travelsForward(style: KickStyle): boolean {
  return isBackLegKickStyle(style) && kickBodyTurn(style) === 0;
}

/**
 * Carry a forward kick's body travel: nothing in the chamber, the full travel
 * at the strike, and half of it on the way back to the guard. The striker's
 * target travels with the pelvis so its reach from the hips is unchanged.
 */
function withForwardTravel(
  pose: CanonicalPose,
  style: KickStyle,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  if (!travelsForward(style)) return pose;
  const share = phase === "peak" ? 1 : phase === "retract" ? KICK_RECOVERY_TRAVEL_SHARE : 0;
  if (share === 0) return pose;
  const travel = KICK_FORWARD_TRAVEL * share;
  const pelvis = pose.pelvisOffset ?? [0, -0.03, 0];
  const striker = pose.leftFoot ?? canonicalGuardPose().leftFoot;
  return {
    ...pose,
    pelvisOffset: [pelvis[0], pelvis[1], pelvis[2] + travel],
    leftFoot: [striker[0], striker[1], striker[2] + travel],
  };
}

/**
 * Build the canonical pose for a kick style at one phase.
 *
 * The style mechanics are merged over the shared canonical guard and, for
 * rotational styles, the phase's share of the body turn is added as
 * `bodyYaw` so the whole fighter (planted support foot included) actually
 * rotates.
 *
 * @param style - Kick style
 * @param phase - Clip phase
 * @returns Full canonical pose for the phase
 *
 * @korean 발차기유형자세생성
 */
export function canonicalKickStylePose(
  style: KickStyle,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const base = canonicalGuardPose();
  const authored: CanonicalPose = {
    ...base,
    ...KICK_STYLE_MECHANICS[style][phase],
  };
  const mirrored = isBackLegKickStyle(style) ? swapKickingLeg(authored) : authored;
  const pose = withForwardTravel(mirrored, style, phase);
  const turn = kickBodyTurn(style);
  if (!turn) return pose;
  const fractions = KICK_SPIN_FRACTIONS_BY_STYLE[style] ?? KICK_SPIN_PHASE_FRACTIONS;
  const bodyYaw = turn * fractions[phase];
  // The arms and torso turn with the body (authored body-local), and the
  // striker's target is authored in the turned frame, so it is de-rotated
  // into the spinning body frame here. The support foot is NOT de-rotated:
  // a spinning kick pivots on the planted ball of the support foot, so it
  // stays where the guard put it in fighter space while the hips turn over
  // it. De-rotating it orbited the foot across the centre line (x +0.19 →
  // −0.08 on a back kick), a slide the guard-fit pin then refused to hold.
  // Leg poles are PELVIS-frame directions (the solver's native frame):
  // spin styles author them directly in pelvis frame, unlike the feet.
  const strikerIsLeft = isBackLegKickStyle(style);
  return {
    ...pose,
    rightFoot: strikerIsLeft ? pose.rightFoot : rotateAboutY(pose.rightFoot, -bodyYaw),
    leftFoot: strikerIsLeft ? rotateAboutY(pose.leftFoot, -bodyYaw) : pose.leftFoot,
    bodyYaw,
  };
}

/**
 * Final body yaw a kick clip must carry on its neutral keyframe.
 *
 * @param style - Kick style, or `null` for a non-styled kick
 * @returns The style's signed total turn (`±2π` full revolutions, `±π` for a back kick) or `0`
 *
 * @korean 발차기최종회전
 */
export function canonicalKickFinalYaw(style: KickStyle | null): number {
  if (!style) return 0;
  const turn = kickBodyTurn(style);
  // A half-turn strike (뒤차기) faces away from the opponent at the kick, so
  // the recovery turns the body back to the guard. The neutral key therefore
  // carries the full revolution (the same guard orientation), and the clip
  // still hands back the stance it started from.
  return Math.abs(turn) === Math.PI ? 2 * turn : turn;
}

/**
 * Build the canonical pose for a punch style at one phase.
 *
 * The style mechanics are merged over the shared canonical guard, then the
 * style's authored hand shape (주먹/관수/장권/손날 …) is applied at the impact
 * frame — the only keyframe read by `getTechniqueHandPose`.
 *
 * @param style - Punch style
 * @param phase - Clip phase
 * @returns Full canonical pose for the phase
 *
 * @korean 주먹유형자세생성
 */
export function canonicalPunchStylePose(
  style: PunchStyle,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const base = canonicalGuardPose();
  const mechanics = PUNCH_STYLE_MECHANICS[style];
  const pose = { ...base, ...mechanics[phase] };
  if (phase !== "peak") return pose;
  const info = PUNCH_STYLE_INFO[style];
  return {
    ...pose,
    leftHandPose:
      info.hand === "right" ? "fist" : info.handPose,
    rightHandPose:
      info.hand === "left" ? "fist" : info.handPose,
  };
}
function canonicalGuardPose(guardVariantY = 0): CanonicalPose {
  return {
    pelvisOffset: [0, -0.03, 0],
    pelvisRot: [0.08, -0.25 + guardVariantY, 0],
    spineLowerRot: [0.04, -0.04, 0],
    spineMiddleRot: [0.03, -0.04, 0],
    spineUpperRot: [0.06, -0.08, 0],
    headRot: [-0.06, 0.12, 0],
    leftHand: [-0.14, 1.41, 0.31],
    rightHand: [0.14, 1.44, 0.42],
    shoulderLRot: [-0.5, 0, -0.05],
    shoulderRRot: [-0.5, 0, 0.05],
    leftFoot: [-0.21, PLANTED_FOOT_Y, -0.18],
    rightFoot: [0.21, PLANTED_FOOT_Y, 0.2],
    leftFootYaw: -0.05,
    rightFootYaw: -0.1,
    leftHandPose: "fist",
    rightHandPose: "fist",
  };
}

/**
 * Trigram stance posture flavor (괘식 자세 차이): per-stance center-of-gravity
 * deltas applied to every pose keyframe of a technique clip so the eight
 * trigrams read differently at a glance — Geon rises, Gan roots, Jin springs,
 * Gam yields, Gon presses into the ground.
 *
 * Pelvis position deltas in meters (constant through the clip). Feet are
 * IK-solved to absolute world targets, so these never move the soles, and
 * shoulder guard rotations are untouched — both are pinned by combat tests.
 */
export const TRIGRAM_STANCE_PELVIS_OFFSET: Readonly<
  Record<string, readonly [number, number, number]>
> = {
  geon: [0, 0.012, 0.01], // ☰ heaven — tall, lifted intent
  tae: [0, -0.008, -0.006], // ☱ lake — relaxed settle
  li: [0, 0, 0.014], // ☲ fire — forward intent
  jin: [0, 0.008, 0.016], // ☳ thunder — spring-loaded
  son: [0.008, -0.004, 0], // ☴ wind — drifting lateral flow
  gam: [0, -0.014, -0.004], // ☵ water — yielding drop
  gan: [0, -0.02, -0.01], // ☶ mountain — rooted mass
  gon: [0, -0.026, 0.004], // ☷ earth — ground pressure
};

const TRIGRAM_STANCE_PREFIX = /^(geon|tae|li|jin|son|gam|gan|gon)[_-]/;

function applyTrigramStanceFlavor(
  pose: CanonicalPose,
  name: string,
): CanonicalPose {
  const match = TRIGRAM_STANCE_PREFIX.exec(name.toLowerCase());
  if (!match) return pose;
  const delta = TRIGRAM_STANCE_PELVIS_OFFSET[match[1]];
  if (!delta) return pose;
  const [dx, dy, dz] = pose.pelvisOffset ?? [0, -0.03, 0];
  return { ...pose, pelvisOffset: [dx + delta[0], dy + delta[1], dz + delta[2]] };
}

/**
 * Gaze spotting (시선 고정): the head does not rigidly inherit torso yaw.
 * During windup the gaze stays near guard (small counter-coil), at peak it
 * whips toward the target past the turned hips, and on retract it settles
 * back. Only poses with meaningful hip yaw (≥0.15 rad) are adjusted, so
 * square-hip techniques keep the plain guard head exactly as before.
 */
function applyCanonicalSpotting(
  pose: CanonicalPose,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const yaw = pose.pelvisRot?.[1];
  if (yaw === undefined || Math.abs(yaw) < 0.15) return pose;
  const head = pose.headRot ?? [-0.06, 0.12, 0];
  const factor = phase === "peak" ? 0.45 : phase === "windup" ? 0.15 : 0.2;
  return {
    ...pose,
    headRot: [head[0], head[1] - yaw * factor, head[2]] as Vec3Tuple,
  };
}

/** Pelvis height delta per phase for aerial kicks (crouch → flight → landing). */
const AERIAL_PELVIS_Y: Readonly<Record<"windup" | "peak" | "retract", number>> =
  {
    windup: -0.08,
    peak: 0.19,
    retract: 0.03,
  };

/**
 * Aerial kick airtime (도약): jumping, flying, and tornado kicks load with a
 * crouch, leave the floor at the peak (pelvis rises ~19 cm and the support
 * leg tucks to 0.20 m), and descend on the retract before the neutral frame
 * lands. Foot targets stay absolute — leg IK tracks them — so only these
 * clips' boot soles ever leave the ground (the costume sole contract exempts
 * them at the peak and requires genuine airborne clearance there).
 */
function applyJumpAirtime(
  pose: CanonicalPose,
  phase: "windup" | "peak" | "retract",
  supportSide: "left" | "right",
): CanonicalPose {
  const [x, y, z] = pose.pelvisOffset ?? [0, -0.03, 0];
  const fallback: Vec3Tuple =
    supportSide === "left" ? [-0.2, KICK_SUPPORT_FOOT_Y, 0.04] : [0.2, KICK_SUPPORT_FOOT_Y, 0.04];
  const sf = (supportSide === "left" ? pose.leftFoot : pose.rightFoot) ?? fallback;
  const supportY =
    phase === "peak" ? 0.2 : phase === "retract" ? 0.07 : sf[1];
  const support: Vec3Tuple = [sf[0], supportY, sf[2]];
  return {
    ...pose,
    pelvisOffset: [x, y + AERIAL_PELVIS_Y[phase], z],
    ...(supportSide === "left" ? { leftFoot: support } : { rightFoot: support }),
  };
}

/** Whether a family/key strikes with the rear leg (kick family only). */
function isBackLegStrike(family: CanonicalCombatFamily, styleKey: string): boolean {
  if (family !== "kick" && family !== "low_kick") return false;
  return isBackLegKickStyle(getKickStyle(styleKey) ?? "front");
}

/** Whether a technique key runs the aerial (jump/fly/tornado) kick treatment. */
function isAerialKickKey(family: CanonicalCombatFamily, name: string): boolean {
  if (family !== "kick" && family !== "low_kick") return false;
  const k = name.toLowerCase();
  return k.includes("jumping") || k.includes("flying") || k.includes("tornado");
}

/**
 * Build the CanonicalPose for a family, key string, and phase.
 *
 * Every canonical name resolves to an authored style in its family table
 * (pinned by canonicalStyleCoverage), so dispatch is a table lookup with a
 * family-default style as the total fallback — the previous per-keyword
 * fallback branches duplicated the style tables verbatim and were
 * unreachable for every one of the 280 canonical clips.
 */
function canonicalFamilyPose(
  family: CanonicalCombatFamily,
  styleKey: string,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  switch (family) {
    case "kick":
    case "low_kick":
      return canonicalKickStylePose(getKickStyle(styleKey) ?? "front", phase);
    case "knee":
      return canonicalKickStylePose(getKickStyle(styleKey) ?? "knee", phase);
    case "punch":
      return canonicalPunchStylePose(
        getPunchStyle(styleKey) ?? "straight",
        phase,
      );
    case "pressure":
      return canonicalPunchStylePose(
        getPunchStyle(styleKey) ?? "spear_hand",
        phase,
      );
    case "elbow":
      return styledPose(
        ELBOW_STYLE_MECHANICS,
        getElbowStyle(styleKey) ?? "horizontal",
        phase,
      );
    case "throw":
      return styledPose(
        THROW_STYLE_MECHANICS,
        getThrowStyle(styleKey) ?? "hip_throw",
        phase,
      );
    case "grapple": {
      const pose = styledPose(
        GRAPPLE_STYLE_MECHANICS,
        getGrappleStyle(styleKey) ?? "wrist_lock",
        phase,
      );
      return { ...pose, leftHandPose: "grappling", rightHandPose: "grappling" };
    }
    case "block":
    case "parry": {
      const defenseStyle = getDefenseStyle(styleKey) ?? "middle_block";
      const pose = styledPose(DEFENSE_STYLE_MECHANICS, defenseStyle, phase);
      return defenseStyle === "catch"
        ? { ...pose, leftHandPose: "grappling", rightHandPose: "grappling" }
        : pose;
    }
  }
}

/**
 * End a technique on its guard recovery pose rather than an unrelated rest
 * skeleton. The guard fitter normally replaces this bookend, so its sample
 * must describe the same guard it replaces: interpolating toward zero rotations
 * moves every unplanted limb through its rest pose before the final guard snap.
 * `bodyYaw` keeps a full-body kick's completed revolutions in the pelvis track
 * and rotates the absolute foot/hand targets with the body.
 */
function canonicalNeutralKeyframe(
  time: number,
  bodyYaw: number,
  guard: CanonicalPose,
) {
  return canonicalPoseToKeyframe(time, { ...guard, bodyYaw }, "ease-out");
}

/**
 * Recovery time after the declared peak, by family and strike speed.
 *
 * Recovery is part of the technique's identity: a jab snaps back to guard
 * in 160 ms while an axe kick needs 240 ms to re-chamber and land. The old
 * builder derived recovery from a hash of the clip name, so a jab and a
 * spinning kick could draw the same recovery by accident. Every value
 * stays inside the [150, 250] ms band `validateRecoveryPhase` enforces.
 */
function canonicalRecoverySec(
  family: CanonicalCombatFamily,
  name: string,
): number {
  // Named combat contracts (AnimationRegistry recovery-timing pin):
  // elbow 160ms < jab 200ms < cross 220ms, knee 190ms.
  if (name === "cross") return 0.22;
  if (name === "jab") return 0.2;
  switch (family) {
    case "punch":
    case "pressure": {
      const style = getPunchStyle(name);
      if (
        style === "lead_straight" ||
        style === "counter" ||
        style === "backfist" ||
        style === "knuckle" ||
        style === "finger_press"
      ) {
        return 0.16;
      }
      if (
        style === "hook" ||
        style === "uppercut" ||
        style === "overhand" ||
        style === "hammer"
      ) {
        return 0.2;
      }
      return 0.19;
    }
    case "elbow":
      return 0.16;
    case "knee":
      return 0.19;
    case "kick":
    case "low_kick": {
      const style = getKickStyle(name);
      if (
        style === "axe" ||
        style === "tornado" ||
        style === "spinning_hook" ||
        style === "spinning_heel" ||
        style === "flying_side" ||
        style === "jumping_front"
      ) {
        return 0.24;
      }
      if (style === "footwork" || style === "low" || style === "low_kneecap") {
        return 0.18;
      }
      return 0.22;
    }
    case "block":
    case "parry":
      return 0.16;
    case "grapple":
    case "throw":
      return 0.21;
  }
}

/** Which limbs carry the strike (vs. guarding/support), from pose travel. */
interface StrikingLimbs {
  readonly leftHand: boolean;
  readonly rightHand: boolean;
  readonly leftFoot: boolean;
  readonly rightFoot: boolean;
}

function tupleDistance(a: Vec3Tuple, b: Vec3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Identify the striking limbs by chamber→peak travel: the limb that moves
 * decisively more than its pair carries the strike. When both limbs travel
 * together (blocks, grapples, two-palm pushes) both are striking/support
 * working limbs and stage together.
 */
function detectStrikingLimbs(
  chamber: CanonicalPose,
  peak: CanonicalPose,
): StrikingLimbs {
  const pair = (l: number, r: number, threshold: number) => {
    if (Math.max(l, r) < threshold) return { left: false, right: false };
    if (l >= threshold && r >= threshold && Math.min(l, r) >= 0.65 * Math.max(l, r)) {
      return { left: true, right: true };
    }
    return l > r ? { left: true, right: false } : { left: false, right: true };
  };
  const hands = pair(
    tupleDistance(chamber.leftHand, peak.leftHand),
    tupleDistance(chamber.rightHand, peak.rightHand),
    0.12,
  );
  const feet = pair(
    tupleDistance(chamber.leftFoot, peak.leftFoot),
    tupleDistance(chamber.rightFoot, peak.rightFoot),
    0.15,
  );
  return {
    leftHand: hands.left,
    rightHand: hands.right,
    leftFoot: feet.left,
    rightFoot: feet.right,
  };
}

function lerpTuple(
  a: Vec3Tuple | undefined,
  b: Vec3Tuple | undefined,
  f: number,
): Vec3Tuple | undefined {
  if (!a) return b;
  if (!b) return a;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function lerpScalar(
  a: number | undefined,
  b: number | undefined,
  f: number,
): number | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return a + (b - a) * f;
}

/**
 * Blend two target poses into a staged intermediate pose.
 *
 * Proximal fields (pelvis, spine, head, shoulders) travel toward `b` at
 * `fProximal`; striking-limb fields travel toward `c` at `fStriking`;
 * guard/support limbs toward `b` at `fGuard`. Passing different targets
 * per group is what stages the kinetic chain: hips can already be turned
 * at the launch key while the shin is still chambered, and the striking
 * limb can re-chamber on the way back while the hips are still turned.
 */
function blendStagedPose(
  a: CanonicalPose,
  b: CanonicalPose,
  c: CanonicalPose,
  limbs: StrikingLimbs,
  fProximal: number,
  fStriking: number,
  fGuard: number,
): CanonicalPose {
  const handL = limbs.leftHand ? fStriking : fGuard;
  const handR = limbs.rightHand ? fStriking : fGuard;
  const footL = limbs.leftFoot ? fStriking : fProximal;
  const footR = limbs.rightFoot ? fStriking : fProximal;
  // Hand/foot targets (and elbow poles) are authored in the spinning body
  // frame: for spin styles each phase pre-de-rotates its targets by that
  // phase's bodyYaw. Blend in fighter space instead — rotate each target
  // out by its own phase yaw, lerp, then de-rotate by the blended yaw — so
  // a planted support foot stays planted instead of orbiting with the body.
  const bodyYaw = lerpScalar(a.bodyYaw, b.bodyYaw, fProximal);
  const spin = (v: Vec3Tuple | undefined, yaw: number | undefined) =>
    v && yaw ? rotateAboutY(v, yaw) : v;
  const unspin = (v: Vec3Tuple | undefined) =>
    v && bodyYaw ? rotateAboutY(v, -bodyYaw) : v;
  const blendTarget = (
    av: Vec3Tuple,
    cv: Vec3Tuple,
    aYaw: number | undefined,
    cYaw: number | undefined,
    f: number,
  ): Vec3Tuple =>
    unspin(lerpTuple(spin(av, aYaw), spin(cv, cYaw), f)) as Vec3Tuple;
  const blendPole = (
    av: Vec3Tuple | undefined,
    cv: Vec3Tuple | undefined,
    aYaw: number | undefined,
    cYaw: number | undefined,
    f: number,
  ): Vec3Tuple | undefined =>
    av && cv ? blendTarget(av, cv, aYaw, cYaw, f) : lerpTuple(av, cv, f);
  const pose: CanonicalPose = {
    bodyYaw,
    pelvisOffset: lerpTuple(a.pelvisOffset, b.pelvisOffset, fProximal),
    pelvisRot: lerpTuple(a.pelvisRot, b.pelvisRot, fProximal),
    spineLowerRot: lerpTuple(a.spineLowerRot, b.spineLowerRot, fProximal),
    spineMiddleRot: lerpTuple(a.spineMiddleRot, b.spineMiddleRot, fProximal),
    spineUpperRot: lerpTuple(a.spineUpperRot, b.spineUpperRot, fProximal),
    headRot: lerpTuple(a.headRot, b.headRot, fProximal),
    shoulderLRot: lerpTuple(a.shoulderLRot, b.shoulderLRot, fProximal),
    shoulderRRot: lerpTuple(a.shoulderRRot, b.shoulderRRot, fProximal),
    leftHand: blendTarget(a.leftHand, c.leftHand, a.bodyYaw, c.bodyYaw, handL),
    rightHand: blendTarget(a.rightHand, c.rightHand, a.bodyYaw, c.bodyYaw, handR),
    // Elbow poles follow the proximal (b) target, not the striking (c)
    // target: at the rechamber key the hand pulls back to its chamber
    // while the elbow must already be dropping toward its tucked retract
    // direction — chasing the chamber pole kept the elbow winged wide
    // through the whole recovery (FK radius peaked AFTER the strike).
    leftElbowPole: blendPole(a.leftElbowPole, b.leftElbowPole, a.bodyYaw, b.bodyYaw, handL),
    rightElbowPole: blendPole(a.rightElbowPole, b.rightElbowPole, a.bodyYaw, b.bodyYaw, handR),
    leftFoot: blendTarget(a.leftFoot, c.leftFoot, a.bodyYaw, c.bodyYaw, footL),
    rightFoot: blendTarget(a.rightFoot, c.rightFoot, a.bodyYaw, c.bodyYaw, footR),
    leftLegPole: lerpTuple(a.leftLegPole, c.leftLegPole, footL),
    rightLegPole: lerpTuple(a.rightLegPole, c.rightLegPole, footR),
    leftFootYaw: lerpScalar(a.leftFootYaw, c.leftFootYaw, footL),
    rightFootYaw: lerpScalar(a.rightFootYaw, c.rightFootYaw, footR),
    leftHandPose: handL > 0.5 ? c.leftHandPose : a.leftHandPose,
    rightHandPose: handR > 0.5 ? c.rightHandPose : a.rightHandPose,
    overrides: fStriking > 0.5 ? c.overrides : a.overrides,
  };
  return pose;
}

/**
 * Per-technique strike signatures (정수 구분): peak-pose deltas that give every
 * punch and elbow its own master-level mechanic — rising heaven fist, compact
 * counter snap, wide flurry rotation, dropping vital-line elbow, spinning
 * elbow, and so on. Applied only at the peak keyframe (the impact moment) so
 * anticipation/recovery stay shared while the strike itself is unique.
 *
 * NOTE: entries for trigram-prefixed techniques must NOT carry `p` (pelvis
 * offset) — their pelvis is owned by TRIGRAM_STANCE_PELVIS_OFFSET and the
 * flavor-pair tests pin it exactly.
 */
interface CanonicalStrikeSignature {
  /** Striking-hand delta at peak (right hand unless `side: "left"`). */
  readonly h?: Vec3Tuple;
  /** Striking elbow-pole delta at peak. */
  readonly e?: Vec3Tuple;
  /**
   * Left-hand delta at peak (right-lead signatures; ignored when
   * `side: "left"` since `h` already targets the left hand). Grapple
   * signatures use it to shape the guiding/controlling hand.
   */
  readonly lh?: Vec3Tuple;
  /** Left elbow-pole delta at peak (same convention as `lh`). */
  readonly le?: Vec3Tuple;
  /** Striking-foot delta at peak (kick families; right foot unless `side: "left"`). */
  readonly f?: Vec3Tuple;
  /** Pelvis offset delta at peak (forbidden on trigram-prefixed names). */
  readonly p?: Vec3Tuple;
  /** Upper-spine yaw delta at peak (torso commitment). */
  readonly sy?: number;
  /** Pelvis yaw delta at peak (hip drive direction). */
  readonly ry?: number;
  /** Which hand strikes (crosses land left). */
  readonly side?: "left";
}

export const CANONICAL_STRIKE_SIGNATURES: Readonly<
  Record<string, CanonicalStrikeSignature>
> = {
  // ── Electrical / explosive long thrusts (extreme reach, squared shoulders)
  lightning_strike: { h: [0, 0.05, 0.15], p: [0, 0, 0.04], sy: -0.1 },
  lightning_straight: { h: [0.05, 0, 0.12], p: [0.01, 0, 0.03], sy: -0.06, ry: 0.08 },
  thunder_strike: { h: [0, -0.05, 0.17], p: [0, 0, 0.05], sy: -0.14, ry: -0.1 },
  electric_shock: { h: [0.06, 0.03, 0.1], p: [0.02, 0, 0.02], sy: -0.08 },
  cyber_overdrive: { h: [0.05, 0.07, 0.12], p: [0.02, 0.01, 0.04], sy: -0.12, ry: 0.1 },
  system_crash: { h: [0.03, -0.07, 0.15], p: [0, -0.01, 0.06], sy: -0.16 },
  musa_thunder_strike: { h: [-0.04, 0.06, 0.16], p: [0, 0.01, 0.05], sy: -0.11, ry: -0.06 },
  hacker_electric_shock: { h: [0.08, 0.02, 0.08], p: [0.02, 0, 0.02], sy: -0.05, ry: 0.14 },
  hacker_cyber_overdrive: { h: [0.07, 0.09, 0.12], p: [0.03, 0.01, 0.03], sy: -0.13, ry: 0.18 },

  // ── Heaven-rising fists (천권: the fist climbs from the coil to the chin)
  heaven_strike: { h: [-0.02, 0.15, -0.05], e: [0, -0.15, 0], p: [0, 0.01, 0.01], sy: 0.06 },
  // 천권 올려치기: the fist climbs from the low chamber to UNDER the chin at
  // close range (goal z 0.48). The previous delta (+0.19/+0.24) put the goal
  // beyond arm reach at crown height — IK clamped it into a straight-arm
  // reach to 1.05 m that peaked 60 ms before the declared hit.
  geon_heavenly_fist: { h: [0, 0.38, 0.32], e: [0, 0.15, 0], sy: 0.1 },
  // 천둥벽력 엎어지르기: fist cocks overhead then drives DOWN-forward to the
  // temple line (goal z 0.72, y 1.58) with the elbow up behind the fist. The
  // previous delta lifted the goal unreachable overhead (+0.42) and dropped
  // the pole, folding the arm into a chicken-wing whose elbow led the fist.
  geon_heaven_strike: { h: [-0.13, 0.68, 0.16], e: [-0.1, 1.0, -0.85], sy: 0.03 },
  thunderous_uppercut: { h: [0.03, 0.13, -0.03], e: [0, -0.14, 0], p: [0, 0.02, 0.02], sy: 0.12 },

  // ── Counters (역격: weight settles back, short snapping return)
  counter_attack: { h: [-0.03, 0.02, -0.15], p: [0, 0, -0.04], ry: 0.14 },
  counter_strike: { h: [0.03, 0, -0.13], p: [0.01, 0, -0.03], ry: 0.1 },
  shocking_counter: { h: [0, 0.07, -0.11], e: [0, -0.08, 0], p: [0, 0.01, -0.02], ry: 0.16 },
  redirection_counter: { h: [-0.06, -0.03, -0.12], e: [0.05, 0.04, 0], p: [-0.02, 0, -0.03], ry: 0.2 },
  whirlpool_counter: { h: [-0.08, -0.05, -0.09], e: [0.07, 0.06, 0], p: [-0.02, -0.01, -0.02], ry: 0.24 },
  fortress_counter_strike: { h: [0.05, -0.02, -0.16], p: [0.02, 0, -0.05], ry: 0.08 },
  water_counter: { h: [-0.05, -0.07, -0.1], e: [0.06, 0.07, 0], p: [-0.02, -0.01, -0.04], ry: 0.18 },
  rock_counter: { h: [0.06, 0.03, -0.14], p: [0.02, 0, -0.04], ry: 0.06 },
  counter_intelligence: { h: [0.02, 0.06, -0.17], e: [0, -0.05, 0], p: [0, 0.01, -0.05], ry: 0.12 },
  jeongbo_counter_intelligence: { h: [0.04, 0.08, -0.19], e: [0, -0.06, 0], p: [0.01, 0.01, -0.06], ry: 0.15 },
  gan_counter_strike: { h: [-0.02, 0.46, -0.02], e: [0, -0.06, 0], sy: 0.09, ry: 0.07 },
  gan_reversal_technique: { h: [-0.07, 0.08, -0.08], e: [0.04, -0.07, 0], sy: 0.14, ry: 0.11 },
  geon_counter: { h: [0.07, 0.01, -0.15], sy: 0.04, ry: 0.05 },
  gam_water_counter: { h: [0.03, 0.44, -0.12], ry: 0.18 },

  // ── Precision targets (급소: narrow high line or dropped vital line)
  temple_strike: { h: [0.02, 0.12, 0.05], e: [0, -0.1, 0], p: [0, 0.01, 0.01], sy: -0.04 },
  intelligence_strike: { h: [0.01, 0.14, 0.03], e: [0, -0.12, 0], p: [0, 0.01, 0.02], sy: -0.07 },
  deadly_precision: { h: [-0.01, 0.16, 0.01], e: [0, -0.14, 0], p: [0, 0.02, 0], sy: -0.03 },
  shadow_strike: { h: [0.06, 0.1, 0.09], e: [0, -0.09, 0], p: [0.02, 0.01, 0.02], sy: -0.09, ry: -0.14 },
  silent_death: { h: [-0.04, 0.13, -0.03], e: [0, -0.11, 0], p: [-0.01, 0.01, -0.01], sy: -0.02 },
  tactical_strike: { h: [0.05, 0.09, 0.07], e: [0, -0.07, 0], p: [0.02, 0, 0.02], sy: -0.11 },
  data_strike: { h: [0.08, 0.08, 0.02], e: [0, -0.06, 0], p: [0.02, 0.01, 0.01], sy: -0.06, ry: 0.12 },
  psychological_warfare: { h: [0, 0.11, -0.04], e: [0, -0.09, 0], p: [0, 0.01, -0.02], sy: 0.05 },
  darkops_temple_strike: { h: [0.03, 0.58, 0.19], e: [0, -0.15, 0], p: [0, 0.02, 0.01], sy: -0.05 },
  darkops_kidney_strike: { h: [0.07, 0.24, 0.04], e: [0, 0.1, 0], p: [0.02, -0.01, 0.02], sy: -0.13 },
  darkops_spinal_strike: { h: [0.05, 0.52, -0.04], e: [0, -0.05, 0], p: [0.01, -0.02, 0.03], sy: -0.15 },

  // ── Flurries (연타: wide rotational commitment through the hips)
  rapid_barrage: { h: [0.11, 0.02, 0.05], p: [0.02, 0, 0.02], sy: 0.3 },
  rhythmic_strikes: { h: [-0.09, 0.04, 0.04], p: [-0.02, 0, 0.02], sy: -0.28 },
  son_rhythmic_strikes: { side: "left", h: [-0.06, 0.48, -0.06], sy: 0.34 },
  // 선풍연격: the rear (right) hand is the measured striker, so the lead
  // left hand stays chambered low instead of reaching temple height alongside
  // it — the old 0.5 lift put the left hand 0.36 m under the temple at the
  // moment it "won" the striker pick, hiding the real fist at 1.70 m.
  son_whirlwind_barrage: { h: [0.07, 0.5, 0.02], e: [-0.05, -0.05, 0], lh: [0, -0.2, -0.3], sy: 0.47 },
  ruthless_assault: { h: [0.13, 0.05, 0.09], p: [0.03, 0.01, 0.04], sy: 0.38 },
  street_brawl: { h: [-0.12, -0.04, 0.07], p: [-0.03, -0.01, 0.03], sy: -0.36 },
  jojik_street_brawl: { h: [-0.14, -0.06, 0.09], p: [-0.04, -0.01, 0.04], sy: -0.42 },
  jojik_ruthless_assault: { h: [0.15, 0.07, 0.11], p: [0.04, 0.01, 0.05], sy: 0.44 },
  improvised_weapon: { h: [0.09, 0.11, 0.03], e: [0, -0.08, 0], p: [0.01, 0.01, 0.01], sy: 0.26 },
  jojik_improvised_weapon: { h: [0.11, 0.13, 0.05], e: [0, -0.1, 0], p: [0.02, 0.01, 0.02], sy: 0.32 },

  // ── Flow / reach (유격: arcing, extended lines)
  flowing_river_strike: { h: [0.15, 0.03, 0.03], e: [-0.08, 0.05, 0], p: [0.03, 0, 0.01], sy: -0.18 },
  dragon_fist: { h: [0.11, 0.15, 0.11], e: [-0.06, -0.12, 0], p: [0.02, 0.01, 0.03], sy: 0.16 },
  musa_dragon_fist: { h: [0.13, 0.17, 0.13], e: [-0.07, -0.14, 0], p: [0.03, 0.01, 0.04], sy: 0.2 },
  stone_wall_thrust: { h: [-0.07, -0.02, 0.1], p: [-0.02, 0, 0.05], sy: -0.02 },
  flowing_cross: { side: "left", h: [0.17, 0.05, 0.05], e: [-0.06, 0.06, 0], p: [0.03, 0, 0.03], sy: 0.24 },
  // Hapkido flowing knife-hand chain (유수연타): lead edge opens to the neck,
  // torso keeps turning so the second strike is already loading.
  tae_flowing_strikes: { side: "left", h: [-0.04, 0.54, -0.1], e: [-0.05, 0.04, 0], sy: 0.16 },
  // ── Lightning lead snap (벽력일섬: the lead fist arrives before the guard moves)
  jin_lightning_flash: { side: "left", h: [-0.02, 0.46, -0.04], sy: -0.05, ry: 0.04 },

  // ── Liver / kidney hooks (간장·신장 갈고리): short rib-line rotation
  liver_disruption: { h: [-0.1, -0.07, 0.03], e: [0.07, 0.05, 0], sy: -0.15, ry: 0.08 },
  darkops_liver_disruption: { h: [-0.08, 0.32, 0.16], e: [0.06, 0.04, 0], sy: -0.12, ry: 0.06 },

  // ── Spear-hand thrusts (관수): fingertips extend past the knuckle line
  li_flame_spear: { h: [-0.02, 0.3, -0.08], e: [0, -0.03, 0], sy: -0.08 },
  darkops_throat_strike: { h: [-0.03, 0.34, 0.05], e: [0, -0.05, 0], sy: -0.04 },
  darkops_eye_gouge: { h: [-0.02, 0.6, 0.12], e: [0, -0.06, 0], sy: -0.03 },
  amsalja_silent_death: { h: [-0.04, 0.13, -0.03], e: [0, -0.11, 0], p: [-0.01, 0.01, -0.01], sy: -0.02 },
  jeongbo_intelligence_strike: { h: [0.01, 0.14, 0.03], e: [0, -0.12, 0], p: [0, 0.01, 0.02], sy: -0.07 },

  // ── Single-knuckle nerve lines (일지권): narrow, non-telegraphing line
  li_nerve_strike: { h: [0.02, 0.34, 0.03], e: [0, -0.05, 0], sy: -0.06 },
  darkops_nerve_paralysis: { h: [0.02, 0.3, 0.04], e: [0, -0.06, 0], p: [0, 0.01, 0.01], sy: -0.05 },
  darkops_brachial_plexus_strike: { h: [0.04, 0.38, 0.03], e: [0, -0.08, 0], p: [0.01, 0.01, 0.02], sy: -0.07 },
  amsalja_shadow_strike: { h: [0.06, 0.1, 0.09], e: [0, -0.09, 0], p: [0.02, 0.01, 0.02], sy: -0.09, ry: -0.14 },
  amsalja_nerve_strike: { h: [0.05, 0.12, 0.05], e: [0, -0.1, 0], p: [0.01, 0.01, 0.02], sy: -0.08 },
  jeongbo_tactical_strike: { h: [0.05, 0.09, 0.07], e: [0, -0.07, 0], p: [0.02, 0, 0.02], sy: -0.11 },

  // ── Vital-point presses (급소누르기): short, vertical, weight-forward
  li_pressure_point: { h: [0.0, 0.36, -0.08], e: [0, -0.02, 0], sy: -0.04 },
  darkops_solar_plexus_paralyze: { h: [0.0, -0.05, 0.07], e: [0, -0.03, 0], sy: -0.05 },
  amsalja_deadly_precision: { h: [-0.01, 0.16, 0.01], e: [0, -0.14, 0], p: [0, 0.02, 0], sy: -0.03 },
  hacker_data_strike: { h: [0.08, 0.08, 0.02], e: [0, -0.06, 0], p: [0.02, 0.01, 0.01], sy: -0.06, ry: 0.12 },
  jeongbo_psychological_warfare: { h: [0, 0.11, -0.04], e: [0, -0.09, 0], p: [0, 0.01, -0.02], sy: 0.05 },

  // ── Palm-heel drives (장권): heel leads, fingers cocked back
  // 장권: palm heel arrives at chin height from the shoulder line, elbow
  // carried high (pole lifted) so the forearm drives forward-up instead of
  // scooping from the ribs. Previous +0.30 lift pushed the goal to y 1.70.
  geon_palm_strike: { h: [-0.02, 0.56, -0.06], e: [0, 0.45, 0.1], sy: 0.05 },
  li_solar_plexus_strike: { h: [-0.03, 0.17, 0.03], e: [0, 0.03, 0], sy: 0.04 },
  darkops_ear_strike: { h: [-0.06, 0.58, -0.14], e: [0.04, 0.02, 0], sy: 0.08, ry: -0.08 },

  // ── Two-palm push (두손밀기): both palms land together, hips square
  son_flowing_push: { h: [0.02, 0.1, 0.05], e: [0, -0.04, 0], sy: -0.06 },

  // ── Vital-point strikes (급소: precise, angled off the base line)
  occipital_strike: { h: [-0.04, 0.1, -0.02], e: [0, -0.1, 0], sy: 0.08 },
  spleen_rupture: { h: [-0.06, -0.04, 0.03], p: [-0.02, 0, 0.02], ry: 0.12 },

  // ── Hammer / overhand power (hammer_fist is the branch baseline)
  shocking_hammer_fist: { h: [0.06, 0.07, 0.04], p: [0.02, 0.01, 0.03], sy: -0.1 },
  avalanche_hammer: { h: [0.12, -0.05, 0.11], p: [0.04, -0.01, 0.05], sy: -0.18 },
  mountain_breaker: { h: [-0.05, -0.09, 0.15], p: [-0.02, -0.02, 0.06], sy: -0.24 },
  musa_mountain_breaker: { h: [-0.07, -0.12, 0.18], p: [-0.03, -0.02, 0.07], sy: -0.3 },

  // ── Elbows (elbow_strike horizontal strike is the branch baseline)
  spinning_elbow: { h: [-0.1, 0, -0.05], e: [-0.05, -0.03, 0.22], p: [0, 0, 0.02], sy: 0.45, ry: 0.15 },
  temple_elbow: { h: [0.04, 0.14, 0], e: [0, -0.14, 0.05], p: [0, 0.01, 0.01], sy: -0.05 },
  spinning_back_elbow: { h: [0.13, 0, 0], e: [0.1, -0.07, 0.05], p: [0, 0, 0.02], sy: -0.45, ry: -0.12 },
  spinal_elbow: { h: [0.03, -0.13, 0], e: [0, -0.06, 0.06], p: [0, -0.01, 0.03], sy: -0.14 },
  brachial_elbow: { h: [0.05, 0.07, 0], e: [0, -0.05, 0.05], p: [0.01, 0, 0.01], sy: 0.08 },
  crushing_elbow: { h: [0.04, 0, 0.02], e: [0, -0.04, 0.08], p: [0.02, 0, 0.05], sy: -0.08, ry: 0.1 },
  // 팔꿈치치기 (rising elbow to the jaw): the uppercut mechanics hand goal
  // is drawn forward/down into a chamber beside the ribs and the elbow pole
  // is driven UP so the elbow point (the striker) rides to jaw height —
  // FK grid-probed (probe2): hand-forward + up-pole maximized elbow height
  // at 1.64 m guarded vs the 1.79 m jaw vital (dh −0.15).
  // 팔꿈치치기: the hand draws forward-up into the elbow point so the elbow
  // leads 0.48 m from the hip line at jaw height (0.43 m before the retune;
  // the outward pole kept the joint beside the body instead of in front).
  geon_elbow_smash: { h: [0.02, -0.16, 0.42], e: [0, -0.15, 0.55], sy: -0.18, ry: 0.06 },
  li_temple_strike: { h: [0.05, 0.52, 0], e: [-0.03, -0.21, 0.06], sy: 0.12, ry: -0.05 },
  // 돌려팔꿈치: the elbow pole drives UP with the turn so the elbow point
  // rides to temple height (1.56 m vs the 1.72 m temple on the shorter arm;
  // the old level pole left it at 1.49 m).
  son_spinning_elbow: { h: [-0.13, 0.3, -0.04], e: [-0.04, 0.4, 0.44], sy: 0.42, ry: 0.2 },

  // ── Kick foot retunes (shared mechanics serve several heights) ──
  // Flying side kick (공중 옆차기) must reach the solar plexus in flight;
  // the shared flying_side goal sat 0.20 m low at full extension.
  jin_flying_sidekick: { f: [0, 0.22, -0.06] },
  // Taekyon footwork strike (품밟기 연속 발질) skims the lead knee (0.34 m);
  // the shared goal floated at mid-thigh height.
  son_rapid_footwork: { f: [0, -0.18, 0] },
  // Sweeping low kick (낮은 발질) must skim the shin (0.24 m), not chop at
  // mid-shin-plus — the shared low-kick goal sat 0.16 m high.
  son_sweeping_low_kick: { f: [0, -0.18, 0.04] },
  // Femoral nerve chop (대퇴신경 타격) lands on the thigh (0.63 m); the
  // shared low-kick goal peaked at hip height (0.95 m FK).
  darkops_femoral_nerve_strike: { f: [0, 0.04, 0] },
  // ── Grapple grips (관절기 마무리): peak hand geometry per technique ──
  // Silent carotid (무소리 경동맥 압박): one hand compresses the carotid
  // from the side, the other cups the head and guides it forward — vs the
  // rear choke's two-handed forearm clasp below.
  darkops_silent_carotid: { h: [0.08, 0.05, -0.09], lh: [0.08, 0.06, -0.09] },
  // Rear choke (뒤조르기): both hands clasp under the chin, elbows flare
  // to squeeze the forearm across the throat.
  darkops_rear_choke: { h: [0.02, -0.02, 0.02], lh: [0, -0.05, 0.03], e: [0.12, -0.05, 0.04], le: [-0.12, -0.05, 0.04] },
  // Grounded-frame retunes (vital heights moved +0.16 m when the raw bind
  // frame was replaced by the grounded frame — see VitalTargeting): kicks
  // whose shared goals sat low against their declared targets.
  jin_jumping_front_kick: { f: [0, 0.26, -0.08] },
  // Jin back kick (뒤차기) targets the torso heart high (1.55 m); the shared
  // back-kick goal lands ~0.35 m under it from Jin's guard height.
  jin_back_kick: { f: [0, 0.22, -0.04] },
  jin_tornado_kick: { f: [0, 0.6, -0.08] },
  // Axe kick (내려차기) peaks at temple height; the narrower anatomical hip
  // spacing lowered the pelvis line ~1 cm, so the goal lifts to match.
  geon_axe_kick: { f: [0.04, 0.46, 0.02] },
  // Scaled-probe retunes: with foot probing on the measurement rig, these
  // kicks' authored goals land ~0.2 m under their grounded vital targets.
  geon_frontal_kick: { f: [0, 0.18, 0] },
  geon_roundhouse_kick: { f: [0, 0.1, 0.03] },
  li_sidekick: { f: [0, 0.18, 0] },
  // Gon deep-stance sweep (발걸기 닮은 낮은 sweeping) must scythe at shin
  // height (0.40 m) — the authored slide skimmed the floor at 0.14 m once
  // probed on the scaled rig from the anchored deep pelvis.
  gon_leg_sweep: { f: [0, 0.22, 0] },
};

/** Add two pose-space deltas (undefined base = no-op). */
function addDelta(
  base: Vec3Tuple | undefined,
  delta: Vec3Tuple | undefined,
): Vec3Tuple | undefined {
  if (!delta) return base;
  const b = base ?? [0, 0, 0];
  return [b[0] + delta[0], b[1] + delta[1], b[2] + delta[2]];
}

/**
 * Apply the per-technique strike signature at the peak keyframe only.
 * Guard, windup, and retract stay on the shared family branch so timing and
 * anticipation read consistently while the impact pose is one of a kind.
 */
function applyStrikeSignature(
  pose: CanonicalPose,
  family: CanonicalCombatFamily,
  name: string,
  phase: "windup" | "peak" | "retract",
  backLeg = false,
): CanonicalPose {
  if (phase !== "peak") return pose;
  const isKick = family === "kick" || family === "low_kick";
  if (
    !isKick &&
    family !== "punch" &&
    family !== "elbow" &&
    family !== "pressure" &&
    family !== "grapple" &&
    family !== "throw"
  ) {
    return pose;
  }
  const sig = CANONICAL_STRIKE_SIGNATURES[name];
  if (!sig) return pose;
  if (isKick && !sig.f) return pose;
  // Grapple/throw signatures shape the peak grip only; skip the copy when
  // the entry carries no hand/foot deltas for those families.
  if (
    !isKick &&
    (family === "grapple" || family === "throw") &&
    !sig.h &&
    !sig.lh &&
    !sig.e &&
    !sig.le &&
    !sig.f
  ) {
    return pose;
  }
  const left = sig.side === "left";
  const spine = pose.spineUpperRot ?? [0.06, 0.08, 0];
  const pelvisRot = pose.pelvisRot ?? [0.08, 0.22, 0];
  return {
    ...pose,
    rightHand: left ? pose.rightHand : (addDelta(pose.rightHand, sig.h) as Vec3Tuple),
    rightElbowPole: left
      ? pose.rightElbowPole
      : addDelta(pose.rightElbowPole, sig.e),
    leftHand: addDelta(pose.leftHand, left ? sig.h : sig.lh) as Vec3Tuple,
    leftElbowPole: addDelta(pose.leftElbowPole, left ? sig.e : sig.le),
    // Kick families: retune the striking foot's height/reach to the declared
    // target (e.g. a sweep that must skim the shin, a flying side kick that
    // must reach the solar plexus) without disturbing the shared mechanics.
    // A back-leg kick's foot retune lands on the rear (left) foot, mirrored in
    // x like the mechanics it adjusts.
    rightFoot:
      isKick && backLeg
        ? pose.rightFoot
        : left
          ? pose.rightFoot
          : (addDelta(pose.rightFoot, sig.f) as Vec3Tuple),
    leftFoot:
      isKick && backLeg
        ? (addDelta(pose.leftFoot, sig.f ? mirrorTupleX(sig.f) : undefined) as Vec3Tuple)
        : left
          ? (addDelta(pose.leftFoot, sig.f) as Vec3Tuple)
          : pose.leftFoot,
    pelvisOffset: addDelta(pose.pelvisOffset, sig.p) as Vec3Tuple,
    pelvisRot: sig.ry
      ? [pelvisRot[0], pelvisRot[1] + sig.ry, pelvisRot[2]]
      : pose.pelvisRot,
    spineUpperRot: sig.sy
      ? [spine[0], spine[1] + sig.sy, spine[2]]
      : pose.spineUpperRot,
  };
}

function buildCanonicalClipFromStyle(
  name: string,
  animationTypeForTiming: AnimationType,
): SkeletalAnimation {
  const timing = getAnimationHitTiming(animationTypeForTiming);
  if (!timing) {
    throw new Error(`Missing hit timing for "${animationTypeForTiming}" ("${name}")`);
  }
  const { peakTime } = timing.hitWindow;
  const styleKey = name;
  const family = getCanonicalCombatFamily(styleKey);
  const clipKickStyle = getKickStyle(styleKey);
  const isDefense = family === "block" || family === "parry";
  const duration = Number((peakTime + canonicalRecoverySec(family, name)).toFixed(3));

  // Chamber (준비 동작) placement: the chamber/coil pose is reached at 45% of
  // the time-to-peak so it reads as a deliberate load (~100 ms on a typical
  // strike) instead of a 60 ms blur squeezed under the old hit-window cap.
  // The axe kick (내려차기) inverts the emphasis: the straight leg must rise
  // overhead under control while the chop down is the fast segment, so its
  // chamber sits at 62% of the time-to-peak.
  const windupFraction = clipKickStyle === "axe" ? 0.62 : 0.45;
  let windup = Number((peakTime * windupFraction).toFixed(4));
  if (windup <= 0 || windup >= peakTime) {
    windup = Number((peakTime * 0.4).toFixed(4));
  }
  const recovery = duration - peakTime;
  const loadTime = Number((windup * 0.5).toFixed(4));
  const launchTime = Number((windup + (peakTime - windup) * 0.6).toFixed(4));
  const rechamberTime = Number((peakTime + recovery * 0.35).toFixed(4));
  const settleTime = Number((peakTime + recovery * 0.68).toFixed(4));

  const guardRaw = canonicalGuardPose(((name.charCodeAt(0) % 11) - 5) * 0.014);
  const guardPose = applyTrigramStanceFlavor(guardRaw, name);
  const aerial = clipKickStyle
    ? KICK_STYLE_INFO[clipKickStyle].aerial
    : isAerialKickKey(family, name);
  const backLeg = isBackLegStrike(family, styleKey);
  // Turn → jump → kick (뒤 회전발차기): an aerial spin finishes its turn on the
  // floor. The takeoff (the pelvis rise) waits for the launch key, so the rise
  // overlaps the kick rather than the turn.
  const turnsBeforeJump = aerial && clipKickStyle !== null && kickBodyTurn(clipKickStyle) !== 0;
  const rawPose = (phase: "windup" | "peak" | "retract"): CanonicalPose => {
    let pose = canonicalFamilyPose(family, styleKey, phase);
    // The windup (chamber) stays grounded for turning spins: airtime there
    // lifted both feet during the load blend, before the turn had finished.
    const airborneHere = !turnsBeforeJump || phase !== "windup";
    if (aerial && airborneHere) pose = applyJumpAirtime(pose, phase, backLeg ? "right" : "left");
    pose = applyStrikeSignature(pose, family, name, phase, backLeg);
    return pose;
  };
  const chamber = rawPose("windup");
  const peak = rawPose("peak");
  const retract = rawPose("retract");
  const limbs = detectStrikingLimbs(chamber, peak);
  // Staged intermediates (운동 사슬 단계화): the load key settles weight and
  // coils the hips while the striking limb is still at guard; the launch
  // key has the hips/spine already at their peak values while the striking
  // limb is only ~43% extended (the fraction that keeps striker speed
  // continuous across the ease-in→linear segment boundary — the whip
  // transfer, hips decelerating as the limb accelerates); the rechamber
  // key then pulls the striking limb 75% back to its RETRACT pose while
  // the hips are still turned (recovery returns via the retract/guard
  // path — rechambering toward the windup pose dragged hands down to
  // hip height and winged elbows wide), and the settle key completes the
  // retract pose before the guard frame, instead of unwinding at once.
  const spot = (
    pose: CanonicalPose,
    phase: "windup" | "peak" | "retract",
  ): CanonicalPose =>
    applyTrigramStanceFlavor(applyCanonicalSpotting(pose, phase), name);
  const load = spot(
    blendStagedPose(guardRaw, chamber, chamber, limbs, 0.8, 0.15, 0.4),
    "windup",
  );
  const launchBlend = spot(
    blendStagedPose(chamber, peak, peak, limbs, 1.0, 0.43, 1.0),
    "peak",
  );
  const launch: CanonicalPose = turnsBeforeJump
    ? {
        ...launchBlend,
        pelvisOffset: [
          launchBlend.pelvisOffset?.[0] ?? 0,
          chamber.pelvisOffset?.[1] ?? -0.03,
          launchBlend.pelvisOffset?.[2] ?? 0,
        ],
      }
    : launchBlend;
  // Knee strikes recover by lowering the leg back under the hip before
  // planting; pulling 85% to the planted retract foot in the first
  // recovery beat snapped the knee forward past its impact point from
  // deep stances (FK: knee z overshoot 0.38 m in Gon), so the knee
  // family rechambers at a gentler rate and plants at the settle key.
  const rechamberRate = family === "knee" ? 0.55 : 0.85;
  const rechamber = spot(
    blendStagedPose(peak, retract, retract, limbs, 0.8, rechamberRate, 0.3),
    "retract",
  );
  const settle = spot(
    blendStagedPose(peak, retract, retract, limbs, 1.0, 1.0, 0.85),
    "retract",
  );
  // Easing profile (playback applies the *next* keyframe's easing to each
  // segment): preparation loads deliberately (ease-in-out), the launch
  // segment ACCELERATES (ease-in) and the limb whips through contact on a
  // linear segment — a limb that decelerates into the target reads as a
  // slow push, and its measured peak then precedes the declared hit peak.
  // Rechamber pulls back fast and settles under control (ease-out).
  const keyframes = [
    canonicalPoseToKeyframe(0, guardPose, "ease-out"),
    canonicalPoseToKeyframe(loadTime, load, "ease-in-out"),
    canonicalPoseToKeyframe(windup, spot(chamber, "windup"), "ease-in-out"),
    canonicalPoseToKeyframe(launchTime, launch, "ease-in"),
    canonicalPoseToKeyframe(peakTime, spot(peak, "peak"), "linear"),
    canonicalPoseToKeyframe(rechamberTime, rechamber, "ease-out"),
    canonicalPoseToKeyframe(settleTime, settle, "ease-out"),
    canonicalNeutralKeyframe(
      duration,
      canonicalKickFinalYaw(clipKickStyle),
      guardPose,
    ),
  ];
  const clip: SkeletalAnimation = {
    name,
    koreanName:
      CANONICAL_SPECIAL_NAMES_KR[name] ?? CANONICAL_FAMILY_NAMES_KR[family],
    keyframes,
    duration,
    loop: false,
    type: isDefense ? "defense" : "attack",
  };
  markBiomechanicalClip(
    clip,
    // Every key except the last: the neutral return's zero rotations
    // otherwise make both limb chains exactly straight, so it must be
    // corrected during playback just like an interior sample, while the
    // authored keys remain verbatim.
    keyframes.slice(0, -1).map((key) => key.time),
  );
  return clip;
}

/** All combat `AnimationType` values in enum declaration order (193 values). */
export const CANONICAL_COMBAT_KEYS: readonly AnimationType[] = Object.values(
  AnimationType,
).filter(
  (v): v is AnimationType =>
    typeof v === "string" && !NON_COMBAT_ANIMATION_TYPES.has(v),
);

/**
 * Canonical IK clips keyed by `AnimationType` string (193 entries). Each clip's
 * `.name === key`, `loop === false`, and has an exact keyframe at `hitWindow.peakTime`.
 */
export const CANONICAL_COMBAT_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  for (const key of CANONICAL_COMBAT_KEYS) {
    const k = String(key);
    map.set(k, buildCanonicalClipFromStyle(k, key));
  }
  return map;
})();

/** All 87 technique IDs (66 Korean technique IDs ∪ 21 archetype TechniqueIds). */
export const CANONICAL_TECHNIQUE_IDS: readonly string[] = Array.from(
  new Set([
    ...Object.keys(KOREAN_TECHNIQUE_ANIMATION_MAP),
    ...Object.keys(TECHNIQUE_TO_ANIMATION_TYPE),
  ]),
);

/**
 * Canonical IK technique-ID clips for all 87 technique IDs (`name === id`).
 * Every technique peaks at `getAnimationTypeForTechnique(id)`'s `peakTime`, which
 * is the exact `hitWindow.peakTime` used by `useCombatActions.handleAttack` and
 * `resolveAttack`. Clips are never placed under a wrong `AnimationType` key.
 */
export const CANONICAL_TECHNIQUE_ID_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  for (const id of CANONICAL_TECHNIQUE_IDS) {
    const mappedType = getAnimationTypeForTechnique(id);
    if (!mappedType || !getAnimationHitTiming(mappedType)) {
      throw new Error(`Technique "${id}" has no timed combat AnimationType`);
    }
    map.set(id, buildCanonicalClipFromStyle(id, mappedType));
  }
  return map;
})();

/** Resolve an attack by technique ID or combat AnimationType. */
export function getAttackAnimation(
  name: string,
): SkeletalAnimation | undefined {
  return CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(name) ??
    CANONICAL_COMBAT_ANIMATIONS.get(name);
}
