/**
 * GeonTechniqueVisuals - FK contracts for the seven ☰ Geon techniques
 *
 * TechniqueVitalAudit proves the global promises (timing ±60 ms, primary
 * target within a 0.25 m band, reach parity) across all 66 techniques.
 * Those tolerances are wide enough to hide the failures this suite exists
 * to prevent — a knee folded above the foot on a front kick, an axe kick
 * that chops at chest height, a hammer fist whose elbow leads the strike.
 * So for Geon specifically this suite pins the rendered pose itself,
 * measured by FK on the canonical clip Combat/Training actually play
 * (through resolveGuardedClip, as StrikeProfile does):
 *
 * 1. HEIGHT: the declared striker's height at the peak keyframe is within
 *    0.18 m of the technique's primary vital point (the gameplay band in
 *    VitalTargeting is 0.3 m at quality zero — 0.18 keeps quality ≥ ~0.4
 *    before difficulty/reach factors).
 * 2. TIMING: max striker extension lands within 60 ms of the declared
 *    hitWindow peakTime — except the axe kick, whose reach metric peaks
 *    during the overhead raise by construction; it is judged by its
 *    peak-keyframe pose instead (chopped height + straight diagonal leg).
 * 3. SHAPE: support foot stays planted at every keyframe; on the axe and
 *    front kicks the knee lies on the hip→foot line at peak (a straight
 *    leg), never folded above the foot.
 *
 * Leg kicks are driven by the rear leg (뒷발), so the striker is the left foot
 * and the support is the right. The striking leg is read from the kick
 * taxonomy (KICK_STYLE_INFO.leg) so this suite follows the same contract the
 * animation catalog uses.
 *
 * @module systems/animation/catalogs/GeonTechniqueVisuals
 * @korean 건기술자세검증
 */

import { describe, expect, it } from "vitest";
import { BoneName } from "@/types/skeletal";
import { TrigramStance } from "@/types/common";
import { GEON_TECHNIQUES } from "@/systems/trigram/techniques/GeonTechniques";
import { resolveTechniqueCombatAnimationType } from "@/data/techniqueMappings";
import { KICK_STYLE_BY_TECHNIQUE_ID, KICK_STYLE_INFO } from "../../../data/kickStyles";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "../builders/SkeletonRig";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../core/SkeletalPosePlayback";
import {
  getVitalPointBodyPosition,
  DEFAULT_BODY_ATTRIBUTES,
} from "@/systems/vitalpoint/VitalPointBodyMapping";
import { VITAL_POINTS_DATA } from "@/systems/vitalpoint/VitalPointsData";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "./StanceAttackAnimations";
import { resolveGuardedClip } from "./GuardedMotion";
import type { SkeletalAnimation } from "@/types/skeletal";
import type { KoreanTechnique } from "@/systems/vitalpoint/types";

const pointById = new Map(VITAL_POINTS_DATA.map((p) => [p.id, p]));

function pointHeight(pointId: string): number {
  const point = pointById.get(pointId);
  if (!point) throw new Error(`unknown vital point ${pointId}`);
  return getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes: DEFAULT_BODY_ATTRIBUTES,
  })[1];
}

/** Kicking leg a technique strikes with, from the kick taxonomy. */
function kickLegOf(technique: KoreanTechnique): "left" | "right" | null {
  const style = KICK_STYLE_BY_TECHNIQUE_ID[technique.id];
  if (!style) return null;
  return KICK_STYLE_INFO[style].leg === "left" ? "left" : "right";
}

function strikerBone(technique: KoreanTechnique): BoneName {
  if (technique.reachConfig.techniqueType === "elbow") return BoneName.ELBOW_R;
  if (technique.reachConfig.bodyPart === "leg") {
    return kickLegOf(technique) === "left" ? BoneName.FOOT_L : BoneName.FOOT_R;
  }
  return BoneName.HAND_R;
}

/** Foot, knee and hip bones of one leg. */
function legBones(side: "left" | "right") {
  return side === "left"
    ? { foot: BoneName.FOOT_L, knee: BoneName.KNEE_L, hip: BoneName.HIP_L }
    : { foot: BoneName.FOOT_R, knee: BoneName.KNEE_R, hip: BoneName.HIP_R };
}

function guardedClip(techniqueId: string): SkeletalAnimation {
  const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(techniqueId);
  if (!raw) throw new Error(`no canonical clip for ${techniqueId}`);
  return resolveGuardedClip("attack", raw, {
    stance: TrigramStance.GEON,
    laterality: "right",
    // Same leg geometry as the measurement rig (as production/StrikeProfile
    // resolve) so re-solved swing feet land where they are measured.
    legGeometry: getLegGeometryForAttributes(DEFAULT_BODY_ATTRIBUTES),
  });
}

interface Sample {
  readonly t: number;
  readonly striker: { x: number; y: number; z: number };
  readonly reach: number;
}

function sampleClip(
  clip: SkeletalAnimation,
  bone: BoneName,
): readonly Sample[] {
  const rig = createScaledHumanoidRig(DEFAULT_BODY_ATTRIBUTES);
  const playback = new SkeletalPosePlayback(rig);
  const pose = prepareSkeletalPose(clip);
  const strikerObj = rig.bones.get(bone);
  const pelvisObj = rig.bones.get(BoneName.PELVIS);
  if (!strikerObj || !pelvisObj) throw new Error(`rig missing ${bone}`);
  const samples: Sample[] = [];
  const step = 0.005;
  for (let t = 0; t <= clip.duration + 1e-9; t += step) {
    playback.apply(pose, t);
    const s = getBoneWorldPosition(strikerObj);
    const p = getBoneWorldPosition(pelvisObj);
    samples.push({
      t,
      striker: { x: s.x, y: s.y, z: s.z },
      reach: Math.hypot(s.x - p.x, s.z - p.z),
    });
  }
  return samples;
}

function boneAt(
  clip: SkeletalAnimation,
  bone: BoneName,
  time: number,
): { x: number; y: number; z: number } {
  const rig = createScaledHumanoidRig(DEFAULT_BODY_ATTRIBUTES);
  const playback = new SkeletalPosePlayback(rig);
  playback.apply(prepareSkeletalPose(clip), time);
  const obj = rig.bones.get(bone);
  if (!obj) throw new Error(`rig missing ${bone}`);
  const p = getBoneWorldPosition(obj);
  return { x: p.x, y: p.y, z: p.z };
}

function dist(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Declared hit-window peak for a technique, failing loudly on bad data. */
function declaredPeakTime(technique: KoreanTechnique): number {
  const animationType = resolveTechniqueCombatAnimationType(technique);
  if (!animationType) {
    throw new Error(`no combat animation type for ${technique.id}`);
  }
  const timing = getAnimationHitTiming(animationType);
  if (!timing) throw new Error(`no hit timing for ${technique.id}`);
  return timing.hitWindow.peakTime;
}

function primaryTargetOf(technique: KoreanTechnique): string {
  const primary = technique.targetVitalPointIds?.[0];
  if (!primary) throw new Error(`${technique.id} declares no vital targets`);
  return primary;
}

describe.each(GEON_TECHNIQUES)("Geon technique $id (FK contracts)", (technique) => {
  const clip = guardedClip(technique.id);
  const striker = strikerBone(technique);
  const declaredPeak = declaredPeakTime(technique);
  const peakKeyframe = clip.keyframes.reduce((a, b) =>
    Math.abs(b.time - declaredPeak) < Math.abs(a.time - declaredPeak) ? b : a,
  );
  const primaryTarget = primaryTargetOf(technique);

  it("lands its striker within 0.18 m of the primary vital point at the peak pose", () => {
    const atPeak = boneAt(clip, striker, peakKeyframe.time);
    const target = pointHeight(primaryTarget);
    expect(
      Math.abs(atPeak.y - target),
      `${technique.id}: striker height ${atPeak.y.toFixed(2)} vs ${primaryTarget} ${target.toFixed(2)}`,
    ).toBeLessThanOrEqual(0.18);
  });

  it("extends the striker toward the opponent at peak (reach > 0.45 m)", () => {
    const samples = sampleClip(clip, striker);
    const nearPeak = samples.reduce((a, b) =>
      Math.abs(b.t - peakKeyframe.time) < Math.abs(a.t - peakKeyframe.time)
        ? b
        : a,
    );
    expect(nearPeak.reach).toBeGreaterThan(0.45);
    expect(nearPeak.striker.z).toBeGreaterThan(0.3);
  });

  it("keeps the support foot planted at every keyframe", () => {
    // The foot that is not striking stays on the floor: the front foot for a
    // rear-leg kick. Hand techniques keep both feet planted.
    const leg = kickLegOf(technique);
    const supportBones =
      leg === null ? [BoneName.FOOT_L, BoneName.FOOT_R] : [legBones(leg === "left" ? "right" : "left").foot];
    for (const kf of clip.keyframes) {
      for (const bone of supportBones) {
        const support = boneAt(clip, bone, kf.time);
        expect(
          support.y,
          `${technique.id} kf@${kf.time.toFixed(2)} support foot y=${support.y.toFixed(2)}`,
        ).toBeLessThan(0.15);
      }
    }
  });

  if (technique.id !== "geon_axe_kick") {
    it("peaks max extension within 60 ms of the declared hit window", () => {
      const samples = sampleClip(clip, striker);
      const maxReach = samples.reduce((a, b) => (b.reach > a.reach ? b : a));
      expect(
        Math.abs(maxReach.t - declaredPeak),
        `${technique.id}: measured peak ${maxReach.t.toFixed(2)}s vs declared ${declaredPeak.toFixed(2)}s`,
      ).toBeLessThanOrEqual(0.06);
    });
  } else {
    it("chops at temple height along a straight diagonal leg (reach metric peaks during the raise)", () => {
      const { foot: footBone, knee: kneeBone, hip: hipBone } = legBones("left");
      const foot = boneAt(clip, footBone, peakKeyframe.time);
      const knee = boneAt(clip, kneeBone, peakKeyframe.time);
      const hip = boneAt(clip, hipBone, peakKeyframe.time);
      const straight = dist(hip, knee) + dist(knee, foot);
      const span = dist(hip, foot);
      // Knee on the hip→foot line: leg extended, not a folded knee raise.
      expect(span / straight).toBeGreaterThan(0.9);
      expect(knee.y).toBeLessThan(foot.y);
    });
  }
});

describe("Geon front kick leg line", () => {
  const technique = GEON_TECHNIQUES.find((t) => t.id === "geon_frontal_kick");
  if (!technique) throw new Error("geon_frontal_kick missing from GEON_TECHNIQUES");
  const clip = guardedClip(technique.id);
  const declaredPeak = declaredPeakTime(technique);

  it("keeps the knee below the foot line at peak (extended shin, no fold-over)", () => {
    const foot = boneAt(clip, BoneName.FOOT_L, declaredPeak);
    const knee = boneAt(clip, BoneName.KNEE_L, declaredPeak);
    const hip = boneAt(clip, BoneName.HIP_L, declaredPeak);
    const straight = dist(hip, knee) + dist(knee, foot);
    expect(dist(hip, foot) / straight).toBeGreaterThan(0.8);
    expect(knee.y).toBeLessThanOrEqual(foot.y + 0.15);
  });
});

describe("Geon roundhouse kick leg phases", () => {
  const technique = GEON_TECHNIQUES.find((t) => t.id === "geon_roundhouse_kick");
  if (!technique) throw new Error("geon_roundhouse_kick missing from GEON_TECHNIQUES");
  const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
  if (!raw) throw new Error("geon_roundhouse_kick missing from canonical clips");
  const clip = guardedClip(technique.id);
  const peakTime = declaredPeakTime(technique);
  // Canonical clips are staged 8-key timelines (guard, load, chamber,
  // launch, peak, rechamber, settle, neutral): locate the chamber and
  // rechamber keys by their authored time fractions instead of pinning
  // old 5-key indices (chamber at 45% of time-to-peak, rechamber at 35%
  // through the recovery), so the test tracks the staging contract.
  const keyNear = (time: number) =>
    raw.keyframes.reduce((a, b) =>
      Math.abs(b.time - time) < Math.abs(a.time - time) ? b : a,
    ).time;
  const chamberTime = keyNear(peakTime * 0.45);
  const retractTime = keyNear(peakTime + (raw.duration - peakTime) * 0.35);

  it("raises a high knee chamber above the hip before extending", () => {
    const hip = boneAt(clip, BoneName.HIP_L, chamberTime);
    const knee = boneAt(clip, BoneName.KNEE_L, chamberTime);
    const foot = boneAt(clip, BoneName.FOOT_L, chamberTime);
    const support = boneAt(clip, BoneName.FOOT_R, chamberTime);
    expect(knee.y).toBeGreaterThan(hip.y + 0.15);
    expect(knee.y).toBeGreaterThan(foot.y + 0.2);
    expect(support.y).toBeLessThan(0.15);
  });

  it("extends the striking leg through the rib-height impact", () => {
    const hip = boneAt(clip, BoneName.HIP_L, peakTime);
    const knee = boneAt(clip, BoneName.KNEE_L, peakTime);
    const foot = boneAt(clip, BoneName.FOOT_L, peakTime);
    const straight = dist(hip, knee) + dist(knee, foot);
    expect(dist(hip, foot) / straight).toBeGreaterThan(0.9);
    expect(knee.y).toBeLessThan(foot.y);
    expect(foot.y).toBeGreaterThan(1.1);
  });

  it("retracts through a bent chamber while keeping the support foot planted", () => {
    const peakFoot = boneAt(clip, BoneName.FOOT_L, peakTime);
    const foot = boneAt(clip, BoneName.FOOT_L, retractTime);
    const knee = boneAt(clip, BoneName.KNEE_L, retractTime);
    const support = boneAt(clip, BoneName.FOOT_R, retractTime);
    expect(foot.y).toBeLessThan(peakFoot.y - 0.3);
    expect(knee.y).toBeGreaterThan(foot.y + 0.2);
    expect(support.y).toBeLessThan(0.15);
  });
});
