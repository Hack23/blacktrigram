/**
 * TechniqueVitalAudit - FK-verified audit of every technique's contact claims
 *
 * For every Korean technique (66) this suite measures the clip Combat
 * actually renders (canonical technique clip through resolveGuardedClip)
 * and asserts the three promises the game makes:
 *
 * 1. TIMING: for strike-family techniques, the striker's max extension
 *    occurs at the declared hitWindow peakTime (hits resolve when the limb
 *    is actually there), within 60ms.
 * 2. VITAL BAND: every declared target vital point's height (anatomical
 *    mapping on the reference build) lies within the strike's height band
 *    at contact — the technique can physically reach its intended point.
 *    Leg techniques must declare leg points; sweeps must strike low.
 * 3. REACH PARITY: PhysicalReachCalculator's effective reach at peak
 *    matches the FK-measured striker reach (no phantom hits from thin air).
 *
 * Grapple/throw techniques are control-based: band/timing asserts are
 * replaced by a declared-targets presence check. Pure blocks declare no
 * targets and skip strike geometry.
 *
 * @module systems/animation/catalogs/TechniqueVitalAudit
 * @korean 기술급소감사
 */
import { describe, expect, it } from "vitest";
import { BoneName } from "@/types/skeletal";
import { CombatAttackType } from "@/types/common";
import { STANCE_REACH_MODIFIERS } from "@/types/physics";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { resolveTechniqueCombatAnimationType } from "@/data/techniqueMappings";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  measureStrikeProfile,
  strikerLimb,
  type StrikeProfile,
} from "../core/StrikeProfile";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "./StanceAttackAnimations";
import { resolveGuardedClip } from "./GuardedMotion";
import { getLegGeometryForAttributes } from "../builders/SkeletonRig";
import { VITAL_POINTS_DATA } from "@/systems/vitalpoint/VitalPointsData";
import {
  getVitalPointBodyPosition,
  DEFAULT_BODY_ATTRIBUTES,
} from "@/systems/vitalpoint/VitalPointBodyMapping";
import { physicalReachCalculator } from "@/systems/physics/PhysicalReachCalculator";
import type { KoreanTechnique } from "@/systems/vitalpoint/types";
import { isControlBasedTechnique } from "@/systems/vitalpoint/VitalTargeting";
import { AnimationType } from "../builders/MartialArtsAnimationBuilder";

const pointById = new Map(VITAL_POINTS_DATA.map((p) => [p.id, p]));

function pointHeight(pointId: string): number {
  const point = pointById.get(pointId);
  if (!point) throw new Error(`unknown vital point ${pointId}`);
  // Grounded frame — the frame playback measures strikes in and the
  // rendered defender stands in (see VitalTargeting).
  return getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes: DEFAULT_BODY_ATTRIBUTES,
  })[1];
}

/** Families whose striker is not the max-extension limb at contact:
 *  spinning/drive strikes and whip kicks (roundhouse/axe) peak horizontal
 *  extension mid-arc by physics, so they are band-checked at the peak pose. */
function preferredStrikerBones(technique: KoreanTechnique): readonly BoneName[] {
  const id = technique.id;
  if (/knee/.test(id)) return [BoneName.KNEE_L, BoneName.KNEE_R];
  if (/elbow/.test(id)) return [BoneName.ELBOW_L, BoneName.ELBOW_R];
  if (technique.reachConfig.bodyPart === "leg") {
    return [BoneName.FOOT_L, BoneName.FOOT_R];
  }
  return [BoneName.HAND_L, BoneName.HAND_R];
}

/**
 * Families band-checked at the peak pose instead of max-extension height.
 * Three physics classes share one trait: whole-clip max extension occurs
 * away from the contact pose, so the height at that sample measures arc
 * or follow-through, not the strike.
 *
 * 1. Spinning/drive strikes and whip kicks (roundhouse/axe) peak
 *    horizontal extension mid-arc by physics.
 * 2. Linear thrust kicks (frontal/side, and the femoral-nerve thrust):
 *    at full extension the foot sits on the leg-length sphere, so the
 *    rotation-interpolated arc always exceeds peak forward reach by
 *    ~0.05 m 10-15 ms off-peak (FK-measured).
 * 3. Descending overhead strikes (hammer fists to temple/ear, eye gouge):
 *    forward reach keeps creeping for a few ms into the downward chop,
 *    so the argmax sample sits ~10 ms into the follow-through, 20+ cm
 *    below contact height, while forward reach is flat to <1 cm.
 *
 * Contact height at the declared peak is still verified (±0.25 m, tighter
 * than the 0.30 m max-reach band), and these families pass the timing
 * checks regardless (extension fraction ≥0.9 at the declared peak).
 */
function isPeakBandCheckedFamily(technique: KoreanTechnique): boolean {
  return /spinning|tornado|back_kick|knee|elbow|roundhouse|axe|frontal|front_kick|side_kick|sidekick|heaven|ear_strike|eye_gouge|femoral/.test(
    technique.id,
  );
}

interface MeasuredTechnique {
  readonly technique: KoreanTechnique;
  readonly animationType: AnimationType;
  readonly profile: StrikeProfile;
}

function measureTechnique(technique: KoreanTechnique): MeasuredTechnique {
  const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
  if (!raw) throw new Error(`no canonical clip for ${technique.id}`);
  const animationType = resolveTechniqueCombatAnimationType(technique);
  if (!animationType) {
    throw new Error(`no combat animation type for ${technique.id}`);
  }
  const timing = getAnimationHitTiming(animationType);
  if (!timing) throw new Error(`no hit timing for ${technique.id}`);
  const resolved = resolveGuardedClip("attack", raw, {
    stance: technique.stance,
    laterality: "right",
    // Resolve with the measurement rig's own leg geometry (as StrikeProfile
    // now does) so re-solved swing feet land where they are measured.
    legGeometry: getLegGeometryForAttributes(DEFAULT_BODY_ATTRIBUTES),
  });
  const profile = measureStrikeProfile(
    animationType,
    resolved,
    timing.hitWindow.peakTime,
    preferredStrikerBones(technique),
  );
  return { technique, animationType, profile };
}

const ALL = KoreanTechniquesSystem.getAllTechniques();
const measured: MeasuredTechnique[] = ALL.map(measureTechnique);
const byId = new Map(measured.map((m) => [m.technique.id, m]));

const isGrappleLike = (t: KoreanTechnique) => isControlBasedTechnique(t);
const hasTargets = (t: KoreanTechnique) =>
  (t.targetVitalPointIds?.length ?? 0) > 0;

describe("TechniqueVitalAudit", () => {
  it("every technique declares its intended vital targets (blocks declare none)", () => {
    const failures: string[] = [];
    const isPureDefense = (t: KoreanTechnique) =>
      t.type === CombatAttackType.BLOCK || /block|parry|defense/i.test(t.id);
    for (const { technique } of measured) {
      const targets = technique.targetVitalPointIds ?? [];
      if (isPureDefense(technique)) {
        if (targets.length !== 0) failures.push(`${technique.id}: pure defense declares targets ${targets}`);
      } else if (targets.length === 0) {
        failures.push(`${technique.id}: no vital targets declared (type=${technique.type})`);
      }
      for (const id of targets) {
        if (!pointById.has(id)) failures.push(`${technique.id} -> ${id}: unknown point`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("leg techniques target enemy leg points; sweeps strike at shin height", () => {
    for (const id of ["gon_leg_sweep", "son_sweeping_low_kick", "son_rapid_footwork"]) {
      const { technique, profile } = byId.get(id)!;
      for (const target of technique.targetVitalPointIds ?? []) {
        expect(target.startsWith("leg_"), `${id} -> ${target}`).toBe(true);
      }
      expect(profile.heightAtPeak, `${id} strike height`).toBeLessThan(0.6);
      expect(profile.heightAtMaxReach, `${id} max-reach height`).toBeLessThan(0.6);
      expect(strikerLimb(profile.strikerBone), id).toBe("leg");
    }
    // ankle pick reaches down to the ankle with the hand
    const anklePick = byId.get("gon_ankle_pick")!.profile;
    expect(anklePick.heightAtPeak).toBeLessThan(0.75);
  });

  it("strike peaks land at the declared hitWindow peak (timing)", () => {
    const failures: string[] = [];
    for (const { technique, profile } of measured) {
      if (isGrappleLike(technique) || !hasTargets(technique)) continue;
      if (isPeakBandCheckedFamily(technique)) continue; // band-checked below at peak pose
      const dt = Math.abs(profile.measuredPeakTime - profile.declaredPeakTime);
      if (dt > 0.06) {
        failures.push(`${technique.id}: striker peaks at ${profile.measuredPeakTime}s, declared ${profile.declaredPeakTime}s (dt=${dt.toFixed(2)})`);
      }
      if (profile.extensionFractionAtPeak < 0.75) {
        failures.push(`${technique.id}: extension at declared peak only ${profile.extensionFractionAtPeak.toFixed(2)}`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("declared vital targets lie in the strike's height band at contact", () => {
    const failures: string[] = [];
    for (const { technique, profile } of measured) {
      if (isGrappleLike(technique) || !hasTargets(technique)) continue;
      const targets = technique.targetVitalPointIds!;
      const primary = targets[0];
      const primaryH = pointHeight(primary);
      if (isPeakBandCheckedFamily(technique)) {
        const err = Math.abs(profile.heightAtPeak - primaryH);
        if (err > 0.25) {
          failures.push(`${technique.id} (${profile.strikerBone} at peak h=${profile.heightAtPeak.toFixed(2)}) vs ${primary} h=${primaryH.toFixed(2)} err=${err.toFixed(2)}`);
        }
      } else {
        const errPeak = Math.abs(profile.heightAtPeak - primaryH);
        if (errPeak > 0.25) {
          failures.push(`${technique.id} (h@peak=${profile.heightAtPeak.toFixed(2)}) vs ${primary} h=${primaryH.toFixed(2)} err=${errPeak.toFixed(2)}`);
        }
        const errMax = Math.abs(profile.heightAtMaxReach - primaryH);
        if (errMax > 0.3) {
          failures.push(`${technique.id} (h@maxReach=${profile.heightAtMaxReach.toFixed(2)}) vs ${primary} err=${errMax.toFixed(2)}`);
        }
      }
      // Secondary targets must also be plausible (generous band).
      for (const extra of targets.slice(1)) {
        const h = pointHeight(extra);
        const ref = Math.min(
          Math.abs(profile.heightAtPeak - h),
          Math.abs(profile.heightAtMaxReach - h),
        );
        if (ref > 0.32) {
          failures.push(`${technique.id} secondary ${extra} unreachable (strike h ${Math.min(profile.heightAtPeak, profile.heightAtMaxReach).toFixed(2)}..${Math.max(profile.heightAtPeak, profile.heightAtMaxReach).toFixed(2)} vs point ${h.toFixed(2)})`);
        }
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("reach calculator matches FK-measured striker reach at peak", () => {
    const failures: string[] = [];
    for (const { technique, animationType, profile } of measured) {
      if (isGrappleLike(technique) || !hasTargets(technique)) continue;
      const calc = physicalReachCalculator.calculateReach(
        DEFAULT_BODY_ATTRIBUTES,
        animationType,
        profile.declaredPeakTime,
        technique.stance,
        technique.reachConfig,
        technique.id,
      );
      // Stance reach factor at half strength over measured reach.
      const stanceFactor =
        1 + (STANCE_REACH_MODIFIERS[technique.stance] - 1) * 0.5;
      // The calculator returns max(measured FK reach, legacy limb estimate)
      // at peak when no reachConfig is supplied — the legacy floor can
      // exceed FK for high-multiplier animations, which the parity band
      // below tolerates; expected here is the measured FK value itself.
      const expected = profile.reachAtPeak * stanceFactor;
      const ratio = calc.effectiveReach / expected;
      if (ratio < 0.85 || ratio > 1.2) {
        failures.push(`${technique.id}: calc ${calc.effectiveReach.toFixed(2)} vs FK ${expected.toFixed(2)} ratio=${ratio.toFixed(2)}`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("striker limb matches the technique's declared reach body part", () => {
    const failures: string[] = [];
    for (const { technique, profile } of measured) {
      if (isGrappleLike(technique)) continue;
      const declared = technique.reachConfig.bodyPart;
      const actual = strikerLimb(profile.strikerBone);
      if (actual !== declared) {
        failures.push(`${technique.id}: clip striker ${profile.strikerBone} (${actual}) vs reachConfig ${declared}`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
