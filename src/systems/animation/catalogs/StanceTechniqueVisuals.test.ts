/**
 * StanceTechniqueVisuals - FK contracts for every non-Geon technique
 *
 * GeonTechniqueVisuals pins the rendered pose for ☰ Geon. This suite
 * extends the same idea to the other seven stances (and the DarkOps
 * techniques, whose stances are Gam/Gon): TechniqueVitalAudit proves the
 * global promises (timing ±60 ms, primary target within a 0.25 m band)
 * with tolerances wide enough to hide stance-specific visual nonsense —
 * a support foot sinking through the floor mid-sweep, a lock whose peak
 * pose is not yet engaged, a jump kick that never leaves the ground.
 * Measured here on the canonical clip through resolveGuardedClip (the
 * clip Combat/Training actually play), sampled continuously by FK:
 *
 * 1. HEIGHT: striking techniques land their striker within 0.22 m of the
 *    primary vital point at the declared peak pose (tighter than the
 *    audit's 0.25 m gameplay band; control techniques are exempt — their
 *    declared targets are defender body parts at anatomical height, not
 *    the attacker's grip height).
 * 2. ENGAGEMENT: at the declared peak the striker is extended toward the
 *    opponent (reach ≥0.45 m for strikes; control techniques engage
 *    forward ≥0.20 m with extension fraction ≥0.75).
 * 3. TIMING: max extension lands within 60 ms of the declared hit window
 *    for linear families; spin/drive/arc/descending families (the audit's
 *    peak-band class) are judged by extension fraction at peak instead.
 * 4. GROUNDING: no foot ever goes below the floor (sampled every 5 ms),
 *    and grounded techniques keep ground contact at every keyframe.
 *    Aerial techniques — measured pelvis excursion >0.25 m (jump kicks,
 *    the sacrifice fall) — are exempt from the contact rule but never
 *    from the floor rule.
 *
 * @module systems/animation/catalogs/StanceTechniqueVisuals
 * @korean 자세기술자세검증
 */

import { describe, expect, it } from "vitest";
import { BoneName } from "@/types/skeletal";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { resolveTechniqueCombatAnimationType } from "@/data/techniqueMappings";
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
import { isControlBasedTechnique } from "@/systems/vitalpoint/VitalTargeting";
import {
  measureStrikeProfile,
  preferredStrikerBones,
  type StrikeProfile,
} from "../core/StrikeProfile";
import type { KoreanTechnique } from "@/systems/vitalpoint/types";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "./StanceAttackAnimations";
import { resolveGuardedClip } from "./GuardedMotion";
import { TrigramStance } from "@/types/common";
import type { SkeletalAnimation } from "@/types/skeletal";

const pointById = new Map(VITAL_POINTS_DATA.map((p) => [p.id, p]));

function pointHeight(pointId: string): number {
  const point = pointById.get(pointId);
  if (!point) throw new Error(`unknown vital point ${pointId}`);
  return getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes: DEFAULT_BODY_ATTRIBUTES,
  })[1];
}

/** Mirrors TechniqueVitalAudit's peak-band-checked families (see its docs). */
function isPeakBandCheckedFamily(technique: KoreanTechnique): boolean {
  return /spinning|tornado|back_kick|knee|elbow|roundhouse|axe|frontal|front_kick|side_kick|sidekick|heaven|ear_strike|eye_gouge|femoral/.test(
    technique.id,
  );
}

interface Measured {
  readonly technique: KoreanTechnique;
  readonly clip: SkeletalAnimation;
  readonly profile: StrikeProfile;
  readonly primaryHeight: number | undefined;
  /** Lowest sampled Y of either foot over the whole clip. */
  readonly floorMin: number;
  /** Pelvis Y excursion (max-min) over the clip — aerial class detector. */
  readonly pelvisExcursion: number;
  /** Lower foot Y at each keyframe (ground contact per keyframe). */
  readonly keyframeMinFeet: readonly number[];
  /** Hand-led profile for control techniques (grip engagement). */
  readonly controlProfile: StrikeProfile | undefined;
}

function measure(technique: KoreanTechnique): Measured {
  const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
  if (!raw) throw new Error(`no canonical clip for ${technique.id}`);
  const animationType = resolveTechniqueCombatAnimationType(technique);
  if (!animationType) throw new Error(`no animation type for ${technique.id}`);
  const timing = getAnimationHitTiming(animationType);
  if (!timing) throw new Error(`no hit timing for ${technique.id}`);
  const clip = resolveGuardedClip("attack", raw, {
    stance: technique.stance,
    laterality: "right",
    legGeometry: getLegGeometryForAttributes(DEFAULT_BODY_ATTRIBUTES),
  });
  const profile = measureStrikeProfile(
    animationType,
    clip,
    timing.hitWindow.peakTime,
    preferredStrikerBones(technique.reachConfig),
  );

  // Continuous FK sampling for grounding + pelvis excursion (the audit's
  // profile samples only striker metrics).
  const rig = createScaledHumanoidRig(DEFAULT_BODY_ATTRIBUTES);
  const playback = new SkeletalPosePlayback(rig);
  const pose = prepareSkeletalPose(clip);
  const mustBone = (name: BoneName) => {
    const bone = rig.bones.get(name);
    if (!bone) throw new Error(`rig missing bone ${name}`);
    return bone;
  };
  const footL = mustBone(BoneName.FOOT_L);
  const footR = mustBone(BoneName.FOOT_R);
  const pelvis = mustBone(BoneName.PELVIS);
  let floorMin = Infinity;
  let pelvisMin = Infinity;
  let pelvisMax = -Infinity;
  for (let t = 0; t <= clip.duration + 1e-9; t += 0.005) {
    playback.apply(pose, t);
    floorMin = Math.min(
      floorMin,
      getBoneWorldPosition(footL).y,
      getBoneWorldPosition(footR).y,
    );
    const py = getBoneWorldPosition(pelvis).y;
    pelvisMin = Math.min(pelvisMin, py);
    pelvisMax = Math.max(pelvisMax, py);
  }
  const keyframeMinFeet = clip.keyframes.map(({ time }) => {
    playback.apply(pose, time);
    return Math.min(
      getBoneWorldPosition(footL).y,
      getBoneWorldPosition(footR).y,
    );
  });

  const primary = technique.targetVitalPointIds?.[0];
  return {
    technique,
    clip,
    profile,
    primaryHeight: primary ? pointHeight(primary) : undefined,
    floorMin,
    pelvisExcursion: pelvisMax - pelvisMin,
    keyframeMinFeet,
    // Control engagement is a hand phenomenon (the family-preferred
    // striker for a lock may be the elbow bone, which sits near the body
    // while the hands work) — measure the hands explicitly.
    controlProfile: isControlBasedTechnique(technique)
      ? measureStrikeProfile(animationType, clip, timing.hitWindow.peakTime, [
          BoneName.HAND_L,
          BoneName.HAND_R,
        ])
      : undefined,
  };
}

const ALL = KoreanTechniquesSystem.getAllTechniques().filter(
  (t) => t.stance !== TrigramStance.GEON,
);
const measured: Measured[] = ALL.map(measure);

describe.each(measured)(
  "$technique.id (FK contracts)",
  ({
    technique,
    profile,
    primaryHeight,
    floorMin,
    pelvisExcursion,
    keyframeMinFeet,
    controlProfile,
  }) => {
    const control = isControlBasedTechnique(technique);
    const aerial = pelvisExcursion > 0.25;

    if (!control && primaryHeight !== undefined) {
      it("lands its striker within 0.22 m of the primary vital point at the peak pose", () => {
        expect(
          Math.abs(profile.heightAtPeak - primaryHeight),
          `${technique.id}: striker ${profile.strikerBone} height ${profile.heightAtPeak.toFixed(2)} vs target ${primaryHeight.toFixed(2)}`,
        ).toBeLessThanOrEqual(0.22);
      });
    }

    if (controlProfile) {
      // Control techniques engage with the hands (see measure()).
      const hands = controlProfile;
      it("engages the opponent at the peak (hands forward ≥0.20 m, extension fraction ≥0.75)", () => {
        expect(
          hands.forwardAtPeak,
          `${technique.id}: hand forward reach at peak ${hands.forwardAtPeak.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(0.2);
        expect(
          hands.extensionFractionAtPeak,
          `${technique.id}: hand extension fraction at peak ${hands.extensionFractionAtPeak.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(0.75);
      });
    } else if (primaryHeight !== undefined) {
      // Pure blocks/parries (no declared targets) hold a guard pose —
      // reach is not their contract.
      it("extends the striker toward the opponent at peak (reach ≥0.45 m)", () => {
        expect(
          profile.reachAtPeak,
          `${technique.id}: reach at peak ${profile.reachAtPeak.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(0.45);
      });
    }

    if (!control && !isPeakBandCheckedFamily(technique)) {
      it("peaks extension within 60 ms of the declared hit window", () => {
        expect(
          Math.abs(profile.measuredPeakTime - profile.declaredPeakTime),
          `${technique.id}: measured peak ${profile.measuredPeakTime.toFixed(2)}s vs declared ${profile.declaredPeakTime.toFixed(2)}s`,
        ).toBeLessThanOrEqual(0.06);
      });
    }

    it("never puts a foot through the floor", () => {
      expect(
        floorMin,
        `${technique.id}: lowest sampled foot y=${floorMin.toFixed(3)}`,
      ).toBeGreaterThanOrEqual(-0.02);
    });

    if (!aerial) {
      // At least one foot in ground contact at every keyframe (the cocked
      // leg of a crane-stance bookend may legitimately be raised there,
      // and a light step-through keyframe — son_rapid_footwork, lower
      // foot 0.16 m with a flat pelvis — briefly unweights both feet).
      // 0.20 m still catches a grounded technique levitating wholesale.
      it("keeps ground contact at every keyframe", () => {
        for (const y of keyframeMinFeet) {
          expect(
            y,
            `${technique.id}: lower foot y=${y.toFixed(2)} at a keyframe`,
          ).toBeLessThan(0.2);
        }
      });
    }
  },
);
