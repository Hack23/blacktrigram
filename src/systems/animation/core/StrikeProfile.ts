/**
 * StrikeProfile - FK-measured contact facts for combat animations
 *
 * **Korean**: 타격 프로파일 (Strike Profile)
 *
 * The declared hit windows in `AnimationHitTiming` say WHEN a strike should
 * land; this module measures WHERE the striking limb actually is at that
 * moment by forward-kinematics-sampling the canonical combat clip through
 * the same `resolveGuardedClip` path the renderer uses.
 *
 * Combat systems previously estimated reach from limb lengths × authored
 * multipliers, which systematically overestimated true reach (median ~1.6×
 * the FK-measured striker position), producing hits that visually connect
 * with empty air. The measured profiles here are the ground truth the
 * reach calculator and vital-point resolution calibrate against.
 *
 * Measurement rig: a fighter built from `DEFAULT_BODY_ATTRIBUTES`
 * (178cm reference). Profiles scale to other builds by limb/height ratios
 * (see `scaleStrikeProfile`).
 *
 * @module systems/animation/core/StrikeProfile
 * @category Animation
 * @korean 타격프로파일
 */

import type { PhysicalAttributes, PhysicalReachConfig } from "@/types";
import { TrigramStance } from "@/types/common";
import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "../builders/SkeletonRig";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "../catalogs/StanceAttackAnimations";
import { resolveGuardedClip } from "../catalogs/GuardedMotion";
import { getAnimationHitTiming } from "./AnimationHitTiming";

import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "./SkeletalPosePlayback";

/**
 * Leg geometry of the measurement build itself. Guard fitting re-solves leg
 * IK against the renderer's geometry; resolving measurements with the
 * default geometry while FK-sampling on the scaled reference rig shifted
 * re-solved swing feet by ~0.1 m (see GuardedMotion pinSupportFoot).
 */
const MEASUREMENT_LEG_GEOMETRY = getLegGeometryForAttributes(
  DEFAULT_BODY_ATTRIBUTES,
);
import { DEFAULT_BODY_ATTRIBUTES } from "@/systems/vitalpoint/VitalPointBodyMapping";
import { Vector3 } from "three";

/** End-effector bones that can deliver a strike. */
export const STRIKER_BONES = [
  BoneName.HAND_L,
  BoneName.HAND_R,
  BoneName.ELBOW_L,
  BoneName.ELBOW_R,
  BoneName.FOOT_L,
  BoneName.FOOT_R,
  BoneName.KNEE_L,
  BoneName.KNEE_R,
] as const;

/**
 * Striker-bone candidacy for a technique, from its DECLARED reach config:
 * a knee strike's contact surface is the knee (the foot trails below it),
 * an elbow strike's is the elbow point, a kick's is the foot, and
 * everything else is the hand — so measured height/reach describe the limb
 * that actually makes contact, not whichever bone travels farthest.
 * Single source for measurement (here), reach (PhysicalReachCalculator),
 * vital quality (VitalTargeting) and the FK audit suites; classification
 * by technique-id substring diverged (tae_elbow_lock is a hand lock).
 */
export function preferredStrikerBones(
  reachConfig: PhysicalReachConfig | undefined,
): readonly BoneName[] {
  if (reachConfig?.techniqueType === "knee") {
    return [BoneName.KNEE_L, BoneName.KNEE_R];
  }
  if (reachConfig?.techniqueType === "elbow") {
    return [BoneName.ELBOW_L, BoneName.ELBOW_R];
  }
  if (reachConfig?.bodyPart === "leg") {
    return [BoneName.FOOT_L, BoneName.FOOT_R];
  }
  return [BoneName.HAND_L, BoneName.HAND_R];
}

/**
 * FK-measured contact facts for one combat AnimationType.
 * Heights/reaches are in the measurement fighter's root frame (meters):
 * forward = +Z, up = +Y, ground = 0.
 */
export interface StrikeProfile {
  readonly animationType: AnimationType;
  /** Declared hit-window peak (seconds, from AnimationHitTiming). */
  readonly declaredPeakTime: number;
  /** Time (s) at which the striker reaches max extension beyond its start pose. */
  readonly measuredPeakTime: number;
  /** Bone that extends farthest relative to its own start pose. */
  readonly strikerBone: BoneName;
  /** Striker height at the declared peak (m above ground). */
  readonly heightAtPeak: number;
  /** Striker horizontal reach from fighter root at the declared peak (m). */
  readonly reachAtPeak: number;
  /** Striker forward (+Z) offset from fighter root at the declared peak (m). */
  readonly forwardAtPeak: number;
  /** Striker height at its own max-extension moment (m). */
  readonly heightAtMaxReach: number;
  /** Fraction of max extension achieved at the declared peak (0..1+). */
  readonly extensionFractionAtPeak: number;
  /** Clip duration (s). */
  readonly duration: number;
}

const profileCache = new Map<AnimationType, StrikeProfile | undefined>();

interface FrameRow {
  readonly t: number;
  readonly ext: Record<string, number>;
  readonly reachRoot: Record<string, number>;
  readonly fwd: Record<string, number>;
  readonly height: Record<string, number>;
}

/** Unwrap a lookup the measurement algorithm guarantees, with a named failure. */
function mustGet<K, V>(map: ReadonlyMap<K, V>, key: K, what: string): V {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`StrikeProfile: ${what} missing for ${String(key)}`);
  }
  return value;
}

function sampleResolvedClip(clip: SkeletalAnimation): FrameRow[] {
  const rig = createScaledHumanoidRig(DEFAULT_BODY_ATTRIBUTES);
  const playback = new SkeletalPosePlayback(rig);
  const pose = prepareSkeletalPose(clip);
  const frames: FrameRow[] = [];
  const step = 0.005;
  const pelvis = new Vector3();
  const pelvisBone = mustGet(rig.bones, BoneName.PELVIS, "pelvis bone");
  const strikerBones = STRIKER_BONES.map((bone) => ({
    bone,
    obj: mustGet(rig.bones, bone, "striker bone"),
  }));
  for (let t = 0; t <= clip.duration + 1e-9; t += step) {
    playback.apply(pose, t);
    pelvis.copy(getBoneWorldPosition(pelvisBone));
    const ext: Record<string, number> = {};
    const reachRoot: Record<string, number> = {};
    const fwd: Record<string, number> = {};
    const height: Record<string, number> = {};
    for (const { bone, obj } of strikerBones) {
      const p = getBoneWorldPosition(obj);
      // Extension is *forward* position from the fighter root: radial
      // distance penalizes strikes launched from a wide guard (the striking
      // foot starts planted far lateral in e.g. GON stance, and hands start
      // extended in the guard), which made planted feet and counter-
      // swinging elbows "win" over the actual striking limb. Pelvis sway is
      // part of the strike (weight transfer), so it counts in the travel.
      ext[bone] = p.z;
      reachRoot[bone] = Math.hypot(p.x, p.z);
      fwd[bone] = p.z;
      height[bone] = p.y;
    }
    frames.push({ t: Math.round(t * 1000) / 1000, ext, reachRoot, fwd, height });
  }
  return frames;
}

/**
 * Measure the strike profile of a resolved clip against a declared peak.
 * Exported for the audit suite, which measures technique clips (not only
 * AnimationType clips) through the identical code path.
 *
 * `preferredBones` restricts striker candidacy for families whose striking
 * bone does not win raw horizontal extension (knees drive upward, spinning
 * elbows rotate in place) — the audit passes the family's real striker.
 */
export function measureStrikeProfile(
  animationType: AnimationType,
  resolvedClip: SkeletalAnimation,
  declaredPeakTime: number,
  preferredBones: readonly BoneName[] = STRIKER_BONES,
): StrikeProfile {
  const frames = sampleResolvedClip(resolvedClip);
  const pkIdx = Math.min(
    frames.length - 1,
    Math.max(0, Math.round(declaredPeakTime / 0.005)),
  );
  // Per-bone baseline is the chambered low point before contact (minimum
  // forward position up to the declared peak), not frame 0: the guard hand
  // starts extended and the striking foot may start planted wide, so both
  // would otherwise mask the actual strike travel.
  const baselineByBone = new Map<BoneName, number>();
  const bestByBone = new Map<BoneName, { gain: number; t: number; height: number }>();
  for (const bone of preferredBones) {
    let baseline = Infinity;
    for (let i = 0; i <= pkIdx; i++) {
      baseline = Math.min(baseline, frames[i].ext[bone]);
    }
    baselineByBone.set(bone, baseline);
    let best = { gain: -Infinity, t: 0, height: 0 };
    for (const f of frames) {
      const e = f.ext[bone] - baseline;
      if (e > best.gain) best = { gain: e, t: f.t, height: f.height[bone] };
    }
    bestByBone.set(bone, best);
  }
  // Striker identity is decided at the contact moment: score combines how
  // far forward the bone sits at the peak with how far it traveled from its
  // chamber. Travel alone lets a guard hand swinging from a crossed-back
  // start out-travel the striking hand; position alone lets a lead guard
  // hand that never chambers win. The striking limb leads on both.
  const peakGain = (b: BoneName): number =>
    frames[pkIdx].ext[b] - mustGet(baselineByBone, b, "baseline");
  const strikerScore = (b: BoneName): number =>
    frames[pkIdx].ext[b] + peakGain(b);
  let striker: BoneName = preferredBones[0];
  let bestScore = -Infinity;
  for (const bone of preferredBones) {
    const score = strikerScore(bone);
    if (score > bestScore) {
      bestScore = score;
      striker = bone;
    }
  }
  let maxExt = peakGain(striker);
  if (maxExt <= 0.02) {
    // Degenerate peaks (e.g. pure blocks): fall back to whole-clip travel.
    maxExt = -Infinity;
    for (const [bone, best] of bestByBone) {
      if (best.gain > maxExt) {
        maxExt = best.gain;
        striker = bone;
      }
    }
  }
  // An elbow only counts as the striker when it leads its own hand at
  // contact (true elbow strikes); when the hand is beyond the elbow the
  // hand is the contact surface (punches whose elbow happens to travel
  // farther). Knees have no end-effector override: in a knee strike the
  // foot trails below the knee and never leads it.
  const endEffectorOf = (b: BoneName): BoneName | undefined =>
    b === BoneName.ELBOW_R
      ? BoneName.HAND_R
      : b === BoneName.ELBOW_L
        ? BoneName.HAND_L
        : undefined;
  const endEffector = endEffectorOf(striker);
  if (endEffector !== undefined && maxExt > 0.02) {
    const eeBest = bestByBone.get(endEffector);
    // The hand/foot is the contact surface only when it is literally beyond
    // the joint at contact; in a true elbow/knee strike the joint leads and
    // the end-effector trails below/behind it.
    if (
      eeBest &&
      frames[pkIdx].ext[endEffector] > frames[pkIdx].ext[striker]
    ) {
      striker = endEffector;
    }
  }
  const strikerBest = mustGet(bestByBone, striker, "striker best");
  // Extension fraction is measured against the striker's own whole-clip max.
  const maxExtFinal = strikerBest.gain;
  const tMax = strikerBest.t;
  const heightAtMax = strikerBest.height;
  const fPk = frames[pkIdx];
  const extensionFractionAtPeak =
    maxExtFinal > 0.001
      ? (fPk.ext[striker] -
          mustGet(baselineByBone, striker, "baseline")) /
        maxExtFinal
      : 0;
  return {
    animationType,
    declaredPeakTime,
    measuredPeakTime: tMax,
    strikerBone: striker,
    heightAtPeak: fPk.height[striker],
    reachAtPeak: fPk.reachRoot[striker],
    forwardAtPeak: fPk.fwd[striker],
    heightAtMaxReach: heightAtMax,
    extensionFractionAtPeak,
    duration: resolvedClip.duration,
  };
}

const techniqueProfileCache = new Map<string, StrikeProfile | undefined>();

/**
 * Get the measured strike profile for a specific technique's canonical clip
 * (the clip CombatScreen3D actually renders for that technique), resolved
 * through the guard path with the technique's own stance.
 *
 * Technique clips carry per-technique strike signatures, so their contact
 * geometry can differ measurably from the shared AnimationType clip —
 * reach must follow the rendered technique clip.
 *
 * @param techniqueId - Technique identifier (e.g. "gon_leg_sweep")
 * @param stance - The technique's own stance (guard fitting)
 * @param animationType - Combat AnimationType the technique resolves to
 */
export function getTechniqueStrikeProfile(
  techniqueId: string,
  stance: TrigramStance,
  animationType: AnimationType,
  preferredBones: readonly BoneName[] = STRIKER_BONES,
): StrikeProfile | undefined {
  // animationType belongs in the key: the profile is measured against that
  // type's declared peak time, and a timing-less type caches `undefined` —
  // omitting it let one bad query poison every later valid query for the
  // same technique/stance/bones.
  const cacheKey = `${techniqueId}|${stance}|${animationType}|${preferredBones.join(",")}`;
  if (techniqueProfileCache.has(cacheKey)) {
    return techniqueProfileCache.get(cacheKey);
  }
  const timing = getAnimationHitTiming(animationType);
  const rawClip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(techniqueId);
  if (!timing || !rawClip) {
    techniqueProfileCache.set(cacheKey, undefined);
    return undefined;
  }
  const resolved = resolveGuardedClip("attack", rawClip, {
    stance,
    laterality: "right",
    legGeometry: MEASUREMENT_LEG_GEOMETRY,
    attributes: DEFAULT_BODY_ATTRIBUTES,
  });
  const profile = measureStrikeProfile(
    animationType,
    resolved,
    timing.hitWindow.peakTime,
    preferredBones,
  );
  techniqueProfileCache.set(cacheKey, profile);
  return profile;
}

/**
 * Get the measured strike profile for a combat AnimationType's canonical
 * clip, resolved through the gameplay guard-fitting path.
 *
 * Returns undefined for types without a canonical clip or declared hit
 * window (callers fall back to legacy estimation).
 */
export function getStrikeProfile(
  animationType: AnimationType,
): StrikeProfile | undefined {
  const cached = profileCache.get(animationType);
  if (cached !== undefined || profileCache.has(animationType)) return cached;

  const timing = getAnimationHitTiming(animationType);
  const rawClip = CANONICAL_COMBAT_ANIMATIONS.get(animationType);
  if (!timing || !rawClip) {
    profileCache.set(animationType, undefined);
    return undefined;
  }
  const resolved = resolveGuardedClip("attack", rawClip, {
    stance: TrigramStance.GEON,
    laterality: "right",
    legGeometry: MEASUREMENT_LEG_GEOMETRY,
    attributes: DEFAULT_BODY_ATTRIBUTES,
  });
  // Knee and elbow AnimationTypes deliver contact with the joint point,
  // but their clinch/frame hands travel as far forward — unrestricted
  // measurement named a gripping hand the "striker" for knee_strike
  // (hand_L at the declared peak), so reach/height calibration described
  // the wrong limb. Restrict candidacy to the delivering joint (the same
  // rule `preferredStrikerBones` applies from a technique's reach config;
  // here the enum value itself is exact, so the match cannot misfire).
  const typeName = String(animationType);
  const preferredBones = typeName.includes("knee")
    ? [BoneName.KNEE_L, BoneName.KNEE_R]
    : typeName.includes("elbow")
      ? [BoneName.ELBOW_L, BoneName.ELBOW_R]
      : STRIKER_BONES;
  const profile = measureStrikeProfile(
    animationType,
    resolved,
    timing.hitWindow.peakTime,
    preferredBones,
  );
  profileCache.set(animationType, profile);
  return profile;
}

/** Whether a striker bone belongs to the arm or leg chain. */
function strikerLimb(strikerBone: BoneName): "arm" | "leg" {
  return strikerBone === BoneName.HAND_L ||
    strikerBone === BoneName.HAND_R ||
    strikerBone === BoneName.ELBOW_L ||
    strikerBone === BoneName.ELBOW_R
    ? "arm"
    : "leg";
}

/**
 * Scale a measured profile from the reference build to a fighter's build:
 * reach scales with the striking limb's length; height scales with overall
 * stature (the strike targets the opponent's body, measured in the
 * attacker's own frame — height band checks compare against the defender's
 * point heights, each scaled by its own build).
 */
export function scaleStrikeHeight(
  profile: StrikeProfile,
  attributes: PhysicalAttributes,
): number {
  const ratio =
    attributes.totalHeight / DEFAULT_BODY_ATTRIBUTES.totalHeight;
  return profile.heightAtPeak * ratio;
}

export function scaleStrikeReach(
  profile: StrikeProfile,
  attributes: PhysicalAttributes,
): number {
  const ref =
    strikerLimb(profile.strikerBone) === "arm"
      ? DEFAULT_BODY_ATTRIBUTES.armLength
      : DEFAULT_BODY_ATTRIBUTES.legLength;
  const own =
    strikerLimb(profile.strikerBone) === "arm"
      ? attributes.armLength
      : attributes.legLength;
  return profile.reachAtPeak * (own / ref);
}

