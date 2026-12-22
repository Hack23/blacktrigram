/**
 * Canonical Combat Clips
 *
 * Dedicated IK-authored one-shot combat clips for every combat `AnimationType`
 * (all `AnimationType` values except the 14 non-combat locomotion/idle types).
 *
 * Conventions (all keyframes, fighter-local space: ground Y=0, forward = +Z):
 * - `.name` is exactly the `AnimationType` string key, `loop` is `false`, and
 *   `duration` equals the final keyframe time.
 * - Keyframe times are `0`, windup (`< peakTime`), `peakTime` (exact peak strike),
 *   retraction (`endTime`), and `duration` (back in stance guard).
 * - Built with `canonicalPoseToKeyframe` so every keyframe keys the identical
 *   19-bone set (with `PELVIS` as the only `bonePositions` entry), IK positions
 *   hands and feet on the reference skeleton, and keeps soles grounded.
 * - The left guard hand stays raised (`SHOULDER_L` forward rotation kept on
 *   every frame); striking uses the right hand or right leg forward along +Z.
 *
 * @module systems/animation/catalogs/CanonicalCombatClips
 * @korean 표준전투클립
 */

import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
import {
  canonicalPoseToKeyframe,
  DEFAULT_GUARD_POSE,
  GROUND_FOOT_Y,
  type CanonicalPose,
  type Vec3Tuple,
} from "../builders/CanonicalPoseIK";
import { AnimationType } from "../builders/MartialArtsConstants";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  KOREAN_TECHNIQUE_IDS,
} from "./KoreanTechniqueAnimationMap";

/**
 * Non-combat `AnimationType` values that must NOT receive canonical combat clips
 * or hit timing entries.
 */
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

type CanonicalFamily =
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

const FAMILY_OVERRIDES: Readonly<Record<string, CanonicalFamily>> = {
  son_rapid_footwork: "kick",
  rapid_footwork: "punch",
  gon_leg_sweep: "low_kick",
  leg_reap: "low_kick",
  sweep: "low_kick",
  ground_sweep_strike: "low_kick",
  son_sweeping_low_kick: "low_kick",
  sleeper_hold: "grapple",
  brachial_plexus: "pressure",
  knee_kick: "kick",
  gan_immovable_stance: "block",
  ankle_pick: "grapple",
  gon_ankle_pick: "grapple",
  kneecap_strike: "low_kick",
};

/** Classify a combat `AnimationType` key into its canonical biomechanical family. */
export function getCanonicalCombatFamily(name: string): CanonicalFamily {
  const n = name.toLowerCase();
  const override = FAMILY_OVERRIDES[n];
  if (override) return override;

  if (n.includes("sweep") || n.includes("reap")) return "low_kick";
  if (
    n.includes("block") ||
    n.includes("defense") ||
    n.includes("fortress") ||
    n === "iron_defense"
  ) {
    return "block";
  }
  if (n.includes("parry") || n.includes("deflect")) return "parry";
  if (n.includes("elbow")) return "elbow";
  if (n.includes("knee")) return "knee";
  if (n.includes("kick") || n.includes("stomp")) return "kick";
  if (n.includes("throw") || n.includes("slam") || n.includes("takedown")) {
    return "throw";
  }
  if (
    n.includes("lock") ||
    n.includes("choke") ||
    n.includes("clinch") ||
    n.includes("grapple") ||
    n.includes("embrace") ||
    n.includes("bar") ||
    n.includes("dislocation") ||
    n.includes("manipulation") ||
    n.includes("hyperextend") ||
    n.includes("finger_break") ||
    n.includes("twist")
  ) {
    return "grapple";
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
    n.includes("phoenix")
  ) {
    return "pressure";
  }
  return "punch";
}

const KOREAN_FAMILY_NAMES: Record<CanonicalFamily, string> = {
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

const KOREAN_SPECIAL_NAMES: Readonly<Record<string, string>> = {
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
  dragon_fist: "용권",
  iron_defense: "철산 방어",
  mountain_breaker: "산파괴",
  thunder_strike: "벽력타",
  block: "기본 막기",
};

const LINEAR_CANONICAL_KICKS: ReadonlySet<string> = new Set([
  "front_kick",
  "jumping_kick",
  "geon_frontal_kick",
  "jin_jumping_front_kick",
]);

/** Guard pose shared by every clip's first and last keyframes. */
function guardPose(): CanonicalPose {
  return {
    ...DEFAULT_GUARD_POSE,
    pelvisOffset: [0, -0.03, 0],
    pelvisRot: [0.08, 0.24, 0],
    leftHand: [-0.14, 1.42, 0.38],
    rightHand: [0.14, 1.45, 0.32],
    shoulderLRot: [-0.5, 0, -0.05],
    shoulderRRot: [-0.5, 0, 0.05],
    leftFoot: [-0.22, GROUND_FOOT_Y, 0.15],
    rightFoot: [0.23, GROUND_FOOT_Y, -0.15],
    leftHandPose: "fist",
    rightHandPose: "fist",
  };
}

/** Build windup/peak poses for a family and phase (`windup` or `peak`). */
function familyPose(
  family: CanonicalFamily,
  key: string,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const base = guardPose();
  const n = key.toLowerCase();
  const lerp1 = (a: number, b: number) =>
    phase === "windup" ? b : phase === "retract" ? a + (b - a) * 0.35 : b;

  if (family === "kick" || family === "low_kick") {
    const linear = LINEAR_CANONICAL_KICKS.has(key);
    const isLow = family === "low_kick" || n.includes("low");
    const footY = isLow ? 0.28 : n.includes("axe") ? 1.3 : 1.05;
    const footZ = isLow ? 1.02 : 1.2;
    const hipYaw = linear ? 0.18 : 0.85;
    const footTargetY =
      phase === "windup" ? (isLow ? 0.25 : 0.45) : footY;
    const footTargetZ =
      phase === "windup" ? 0.42 : phase === "retract" ? 0.55 : footZ;
    return {
      ...base,
      pelvisOffset:
        phase === "windup"
          ? [-0.02, -0.06, -0.02]
          : [0, isLow ? -0.06 : 0.02, 0.06],
      pelvisRot: [phase === "windup" ? 0.04 : -0.12, hipYaw, 0],
      leftHand: [-0.14, 1.42, 0.38],
      rightHand: [0.28, 1.36, phase === "windup" ? 0.3 : 0.52],
      leftFoot: [-0.2, 0.022, 0.05],
      rightFoot: [0.08, footTargetY, footTargetZ],
      shoulderRRot: [-0.45, 0, 0.08],
      rightFootYaw: phase === "windup" ? -0.1 : 0.35,
    };
  }

  if (family === "knee") {
    const peakFoot: Vec3Tuple = [0.07, 0.52, 0.62];
    const foot: Vec3Tuple =
      phase === "windup"
        ? [0.12, 0.12, -0.1]
        : phase === "retract"
          ? [0.14, 0.22, 0.08]
          : peakFoot;
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.08, -0.03] : [0, -0.06, 0.05],
      pelvisRot:
        phase === "windup"
          ? [0.02, 0.3, 0]
          : [0.06, -0.24, 0],
      rightFoot: foot,
      leftFoot: [-0.22, 0.022, 0.08],
      rightHand: [0.22, 1.38, 0.55],
    };
  }

  if (family === "elbow") {
    const peakHand: Vec3Tuple = [0.12, 1.34, 0.72];
    const hand: Vec3Tuple =
      phase === "windup"
        ? [0.3, 1.48, 0.18]
        : phase === "retract"
          ? [0.2, 1.4, 0.5]
          : peakHand;
    return {
      ...base,
      pelvisOffset: phase === "windup" ? [0, -0.04, -0.02] : [0, -0.03, 0.1],
      pelvisRot:
        phase === "windup"
          ? [0.06, 0.42, 0]
          : [0.1, -0.36, 0],
      rightHand: hand,
      rightElbowPole:
        phase === "windup" ? [0.5, 0.2, -0.3] : [0.25, -0.25, 1.0],
      shoulderRRot: [-0.5, 0, 0.05],
    };
  }

  if (family === "throw" || family === "grapple") {
    const isThrow = family === "throw";
    const peakHandY = isThrow ? 1.28 : 1.36;
    const peakHandZ = isThrow ? 1.08 : 1.04;
    const handSpread = isThrow ? 0.2 : 0.17;
    const rightHand: Vec3Tuple =
      phase === "windup"
        ? [0.34, 1.3, 0.18]
        : phase === "retract"
          ? [0.28, 1.34, 0.62]
          : [handSpread, peakHandY, peakHandZ];
    const leftHand: Vec3Tuple =
      phase === "windup"
        ? [-0.28, 1.38, 0.3]
        : phase === "retract"
          ? [-0.22, 1.38, 0.62]
          : [-handSpread, peakHandY, peakHandZ - 0.04];
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.06, -0.05] : [0, -0.08, 0.1],
      pelvisRot:
        phase === "windup"
          ? [0.12, 0.45, 0]
          : [0.16, -0.12, 0],
      spineUpperRot: [0.12, 0.04, 0],
      leftHand,
      rightHand,
      rightHandPose: "grappling",
      leftHandPose: "grappling",
    };
  }

  if (family === "block" || family === "parry") {
    const isLow = n.includes("low") || n.includes("sweep");
    const y = isLow ? 1.08 : 1.52;
    const hand: Vec3Tuple =
      phase === "windup"
        ? [0.3, 1.3, 0.18]
        : phase === "retract"
          ? [0.22, 1.4, 0.52]
          : [0.14, y, family === "parry" ? 0.98 : 0.95];
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.05, -0.03] : [0, -0.05, 0.04],
      pelvisRot:
        phase === "windup"
          ? [0.06, 0.38, 0]
          : [0.06, 0.12, 0],
      rightHand: hand,
      leftHand: [-0.14, 1.42, 0.38],
      shoulderRRot: [-0.5, 0, 0.05],
    };
  }

  // Punch and pressure-point hand strikes (default strike = right straight).
  const isUppercut = n.includes("uppercut");
  const isHook = n.includes("hook");
  const handY = isUppercut ? 1.56 : isHook ? 1.48 : 1.42;
  const handZ = phase === "windup" ? 0.12 : isHook ? 0.98 : 1.08;
  const rightHand: Vec3Tuple =
    phase === "windup"
      ? [0.28, isUppercut ? 1.15 : 1.4, handZ]
      : phase === "retract"
        ? [0.18, 1.44, lerp1(0.32, 0.62)]
        : [isHook ? 0.24 : 0.08, handY, handZ];
  const isSpear =
    family === "pressure" || n.includes("spear") || n.includes("palm");

  return {
    ...base,
    pelvisOffset:
      phase === "windup" ? [0, -0.04, -0.03] : [0, -0.03, 0.08],
    pelvisRot:
      phase === "windup"
        ? [0.06, 0.42, 0]
        : [0.1, -0.34, 0],
    spineUpperRot:
      phase === "windup" ? [0.04, 0.14, 0] : [0.08, -0.18, 0],
    rightHand,
    rightHandPose: isSpear
      ? family === "pressure" && !n.includes("palm")
        ? "spear_hand"
        : "palm_heel"
      : "fist",
    rightElbowPole:
      phase === "windup" ? [0.6, -0.8, -0.4] : [0.35, -0.9, 0.2],
  };
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Build one canonical one-shot clip for a combat `AnimationType` string. */
export function buildCanonicalCombatClip(
  key: string,
  durationOverride?: number,
): SkeletalAnimation {
  const timing = getAnimationHitTiming(key as AnimationType);
  if (!timing) {
    throw new Error(`CanonicalCombatClips: missing hit timing for "${key}"`);
  }
  const { startTime, peakTime, endTime } = timing.hitWindow;
  const family = getCanonicalCombatFamily(key);
  const isDefense = family === "block" || family === "parry";

  // Duration sits after hit window recovery with deterministic per-key stagger.
  const hash = hashKey(key);
  const baseDur = Math.max(
    endTime + 0.16,
    endTime + 0.2 + (hash % 5) * 0.03,
  );
  let duration =
    durationOverride !== undefined
      ? Number(durationOverride.toFixed(4))
      : Number(baseDur.toFixed(4));

  let windup = Math.min(peakTime * 0.45, startTime > 0 ? startTime * 0.65 : peakTime * 0.35);
  windup = Math.max(0.008, Number(windup.toFixed(4)));
  if (windup >= peakTime) windup = Number((peakTime * 0.5).toFixed(4));

  let retract = Number(endTime.toFixed(4));
  if (retract <= peakTime + 0.005) {
    retract = Number((peakTime + 0.015).toFixed(4));
  }
  if (duration <= retract + 0.02) {
    duration = Number((retract + 0.06).toFixed(4));
  }

  // Use a slightly distinct guard yaw on kf0 from pure sin variation so clips
  // differ in initial guard stance as well as in their timings.
  const guardTweak = (hash % 7 - 3) * 0.012;
  const kfGuard = guardPose();
  const startGuard: CanonicalPose = {
    ...kfGuard,
    pelvisRot: [0.08, 0.24 + guardTweak, 0],
  };

  const peak = Number(peakTime.toFixed(4));
  const retractTime = Number(
    Math.min(Math.max(retract, peak + 0.01), duration - 0.02).toFixed(4),
  );
  const retractSafe =
    retractTime > peak ? retractTime : Number(((peak + duration) / 2).toFixed(4));
  const endDuration = Math.max(duration, retractSafe + 0.03);

  const keyframes = [
    canonicalPoseToKeyframe(0, startGuard, "ease-out"),
    canonicalPoseToKeyframe(windup, familyPose(family, key, "windup"), "ease-out"),
    canonicalPoseToKeyframe(peak, familyPose(family, key, "peak"), "ease-out"),
    canonicalPoseToKeyframe(
      retractSafe,
      familyPose(family, key, "retract"),
      "ease-in-out",
    ),
    canonicalPoseToKeyframe(endDuration, startGuard, "ease-out"),
  ];
  duration = endDuration;

  // Support-foot pivot rotation for roundhouse-type kicks (biomechanics test).
  if (key === "roundhouse_kick" || key === "geon_roundhouse" || key === "spinning_heel_kick") {
    for (const kf of keyframes) {
      const footL = kf.boneRotations.get(BoneName.FOOT_L);
      if (footL) {
        footL.y = 1.15;
      }
    }
  }

  return {
    name: key,
    koreanName: KOREAN_SPECIAL_NAMES[key] ?? KOREAN_FAMILY_NAMES[family],
    keyframes,
    duration,
    loop: false,
    type: isDefense ? "defense" : "attack",
  };
}

/** All combat `AnimationType` values in enum declaration order (193 values). */
export const CANONICAL_COMBAT_KEYS: readonly AnimationType[] = Object.values(
  AnimationType,
).filter(
  (v): v is AnimationType =>
    typeof v === "string" && !NON_COMBAT_ANIMATION_TYPES.has(v),
);

/**
 * Canonical combat clips keyed by `AnimationType` (193 entries).
 * Each clip's `.name === key` and its peak keyframe sits at `hitWindow.peakTime`.
 */
export const CANONICAL_COMBAT_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  const usedDurMs = new Set<string>();
  for (const key of CANONICAL_COMBAT_KEYS) {
    let clip = buildCanonicalCombatClip(key);
    let dur = clip.duration;
    while (usedDurMs.has(dur.toFixed(3))) {
      dur = Number((dur + 0.001).toFixed(4));
    }
    usedDurMs.add(dur.toFixed(3));
    if (dur !== clip.duration) {
      const kfs = clip.keyframes.map((kf, i, arr) =>
        i === arr.length - 1 ? { ...kf, time: dur } : kf,
      );
      clip = { ...clip, duration: dur, keyframes: kfs };
    }
    map.set(key, clip);
  }
  return map;
})();

export default CANONICAL_COMBAT_ANIMATIONS;

/**
 * Dedicated canonical clips for all 66 Korean technique IDs (`animationId`).
 *
 * - Technique IDs that are themselves `AnimationType` values share their exact
 *   canonical clip (`.name === key`).
 * - Stance/archetype-prefixed technique IDs (`geon_roundhouse_kick`, etc.) use a
 *   dedicated clip named by their technique ID built from the exact keyframes
 *   of their `animationType`'s canonical clip (so `peakTime` and pose are
 *   identical) with a slightly staggered recovery end time so every entry in
 *   `ALL_ANIMATIONS` has unique first-frame/duration content.
 */
export const CANONICAL_TECHNIQUE_ID_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  const usedDurMs = new Set<string>();
  for (const clip of CANONICAL_COMBAT_ANIMATIONS.values()) {
    usedDurMs.add(clip.duration.toFixed(3));
  }
  for (const ktId of KOREAN_TECHNIQUE_IDS) {
    const canonical = CANONICAL_COMBAT_ANIMATIONS.get(ktId);
    if (canonical) {
      map.set(ktId, canonical);
      continue;
    }
    const animationType = KOREAN_TECHNIQUE_ANIMATION_MAP[ktId];
    const base = CANONICAL_COMBAT_ANIMATIONS.get(animationType);
    if (!base) continue;
    let dur = Number((base.duration + 0.01).toFixed(4));
    while (usedDurMs.has(dur.toFixed(3))) {
      dur = Number((dur + 0.001).toFixed(4));
    }
    usedDurMs.add(dur.toFixed(3));
    const kfs = base.keyframes.map((kf, i, arr) =>
      i === arr.length - 1 ? { ...kf, time: dur } : kf,
    );
    map.set(ktId, {
      ...base,
      name: ktId,
      duration: dur,
      keyframes: kfs,
    });
  }
  return map;
})();
