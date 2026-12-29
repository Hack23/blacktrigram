import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import {
  BoneName,
  type SkeletalAnimation,
  type SkeletalRig,
} from "@/types/skeletal";
import { getArchetypePhysicalAttributes } from "@/data/archetypePhysicalAttributes";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import type { PhysicalAttributes } from "@/types";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
  getLegGeometryForAttributes,
} from "../builders/SkeletonRig";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../core/SkeletalPosePlayback";
import { CANONICAL_TECHNIQUE_ID_ANIMATIONS } from "./StanceAttackAnimations";
import { resolveGuardedClip } from "./GuardedMotion";

const SAMPLE_STEP = 0.01;
const MIN_INTERMEDIATE_ANGLE = 0.19;
const MAX_INTERMEDIATE_ANGLE = Math.PI - 0.24;
const SEGMENT_LENGTH_TOLERANCE = 0.003;

const techniques = KoreanTechniquesSystem.getAllTechniques();
const archetypes = Object.values(PlayerArchetype);

function angle(a: Vector3, b: Vector3): number {
  const denominator = a.length() * b.length();
  if (denominator < 1e-8) return Number.NaN;
  return Math.acos(
    Math.max(-1, Math.min(1, a.dot(b) / denominator)),
  );
}

function isAuthoredTime(times: readonly number[], time: number): boolean {
  return times.some((authored) => Math.abs(authored - time) < 1e-7);
}

function bone(rig: SkeletalRig, name: BoneName) {
  const result = rig.bones.get(name);
  if (!result) throw new Error(`Missing ${name} on test rig`);
  return result;
}

function positions(rig: SkeletalRig): Map<BoneName, Vector3> {
  const result = new Map<BoneName, Vector3>();
  for (const name of [
    BoneName.UPPER_ARM_L, BoneName.ELBOW_L, BoneName.HAND_L,
    BoneName.UPPER_ARM_R, BoneName.ELBOW_R, BoneName.HAND_R,
    BoneName.HIP_L, BoneName.KNEE_L, BoneName.FOOT_L,
    BoneName.HIP_R, BoneName.KNEE_R, BoneName.FOOT_R,
  ]) {
    result.set(name, getBoneWorldPosition(bone(rig, name)));
  }
  return result;
}

function jointAngles(p: ReadonlyMap<BoneName, Vector3>) {
  const get = (name: BoneName) => p.get(name)!;
  return {
    elbowL: angle(get(BoneName.UPPER_ARM_L).clone().sub(get(BoneName.ELBOW_L)), get(BoneName.HAND_L).clone().sub(get(BoneName.ELBOW_L))),
    elbowR: angle(get(BoneName.UPPER_ARM_R).clone().sub(get(BoneName.ELBOW_R)), get(BoneName.HAND_R).clone().sub(get(BoneName.ELBOW_R))),
    kneeL: angle(get(BoneName.HIP_L).clone().sub(get(BoneName.KNEE_L)), get(BoneName.FOOT_L).clone().sub(get(BoneName.KNEE_L))),
    kneeR: angle(get(BoneName.HIP_R).clone().sub(get(BoneName.KNEE_R)), get(BoneName.FOOT_R).clone().sub(get(BoneName.KNEE_R))),
  };
}

const SEGMENTS = [
  [BoneName.UPPER_ARM_L, BoneName.ELBOW_L],
  [BoneName.ELBOW_L, BoneName.HAND_L],
  [BoneName.UPPER_ARM_R, BoneName.ELBOW_R],
  [BoneName.ELBOW_R, BoneName.HAND_R],
  [BoneName.HIP_L, BoneName.KNEE_L],
  [BoneName.KNEE_L, BoneName.FOOT_L],
  [BoneName.HIP_R, BoneName.KNEE_R],
  [BoneName.KNEE_R, BoneName.FOOT_R],
] as const;

function resolvedClip(
  raw: SkeletalAnimation,
  stance: TrigramStance,
  attributes: PhysicalAttributes,
  laterality: "left" | "right" = "right",
): SkeletalAnimation {
  return resolveGuardedClip("attack", raw, {
    stance,
    laterality,
    attributes,
    legGeometry: getLegGeometryForAttributes(attributes),
  });
}

function unmarkedClip(clip: SkeletalAnimation): SkeletalAnimation {
  return {
    ...clip,
    keyframes: clip.keyframes.map((key) => ({
      ...key,
      boneRotations: new Map(key.boneRotations),
      bonePositions: new Map(key.bonePositions),
    })),
  };
}

function audit(
  raw: SkeletalAnimation,
  stance: TrigramStance,
  attributes: PhysicalAttributes,
  resolved: boolean,
): string[] {
  const clip = resolved
    ? resolvedClip(raw, stance, attributes)
    : raw;
  const rig = createScaledHumanoidRig(attributes);
  const playback = new SkeletalPosePlayback(rig);
  const pose = prepareSkeletalPose(clip);
  // The first four source keys are authored strike/guard poses and remain
  // verbatim. The fifth is neutral recovery, but its zero rotations must not
  // be allowed to produce a straight-limb singularity during playback.
  const protectedAuthored = raw.keyframes.slice(0, -1).map((key) => key.time);
  const bind = positions(rig);
  const lengths = SEGMENTS.map(([a, b]) => bind.get(a)!.distanceTo(bind.get(b)!));
  const failures: string[] = [];

  for (let time = 0; time <= clip.duration + 1e-9; time += SAMPLE_STEP) {
    playback.apply(pose, time);
    const p = positions(rig);
    const angles = jointAngles(p);
    if (!isAuthoredTime(protectedAuthored, time)) {
      for (const [joint, value] of Object.entries(angles)) {
        if (!Number.isFinite(value) || value < MIN_INTERMEDIATE_ANGLE || value > MAX_INTERMEDIATE_ANGLE) {
          failures.push(`${raw.name}@${time.toFixed(3)} ${joint}=${value}`);
        }
      }
    }
    SEGMENTS.forEach(([a, b], index) => {
      const error = Math.abs(p.get(a)!.distanceTo(p.get(b)!) - lengths[index]);
      if (error > SEGMENT_LENGTH_TOLERANCE) {
        failures.push(`${raw.name}@${time.toFixed(3)} ${a}->${b} length error=${error}`);
      }
    });
  }
  return failures;
}

describe("canonical continuous biomechanics", () => {
  it("keeps every resolved canonical technique out of singular intermediate joint poses", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.MUSA);
    const failures = techniques.flatMap((technique) => {
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
      return raw ? audit(raw, technique.stance, attributes, true) : [];
    });
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it("preserves limb lengths and joint limits in the known fold cases across archetypes", () => {
    const ids = [
      "gon_leg_sweep",
      "gon_sacrifice_throw",
      "geon_roundhouse_kick",
      "son_spinning_elbow",
      "darkops_femoral_nerve_strike",
      "jin_flying_sidekick",
    ];
    const failures = ids.flatMap((id) => {
      const technique = techniques.find((candidate) => candidate.id === id)!;
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)!;
      return archetypes.flatMap((archetype) =>
        audit(raw, technique.stance, getArchetypePhysicalAttributes(archetype), true),
      );
    });
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it("applies the same continuous limits to the raw five-key source clips", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.HACKER);
    const failures = ["gon_leg_sweep", "son_spinning_elbow", "geon_roundhouse_kick"].flatMap((id) => {
      const technique = techniques.find((candidate) => candidate.id === id)!;
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)!;
      return audit(raw, technique.stance, attributes, false);
    });
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it("returns resolved attacks to the same guard recovery endpoint", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.HACKER);
    const rig = createScaledHumanoidRig(attributes);
    const homeRig = createScaledHumanoidRig(attributes);
    const playback = new SkeletalPosePlayback(rig);
    const homePlayback = new SkeletalPosePlayback(homeRig);
    const failures: string[] = [];

    for (const technique of techniques) {
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
      if (!raw) continue;
      for (const laterality of ["right", "left"] as const) {
        const guard = {
          stance: technique.stance,
          laterality,
          attributes,
          legGeometry: getLegGeometryForAttributes(attributes),
        };
        const resolved = resolveGuardedClip("attack", raw, guard);
        const idle = resolveGuardedClip("idle", raw, guard);
        playback.apply(prepareSkeletalPose(resolved), resolved.duration);
        homePlayback.apply(prepareSkeletalPose(idle), 0);
        for (const [name, bone] of rig.bones) {
          const expectedBone = homeRig.bones.get(name)!;
          const positionError = getBoneWorldPosition(bone).distanceTo(
            getBoneWorldPosition(expectedBone),
          );
          const rotationError = Math.max(
            Math.abs(bone.rotation.x - expectedBone.rotation.x),
            Math.abs(bone.rotation.y - expectedBone.rotation.y),
            Math.abs(bone.rotation.z - expectedBone.rotation.z),
          );
          if (positionError > 1e-8 || rotationError > 1e-8) {
            failures.push(`${technique.id}/${laterality}:${name} position=${positionError} rotation=${rotationError}`);
          }
        }
      }
    }
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it("leaves protected authored strike and guard keys untouched", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.HACKER);
    const failures: string[] = [];
    const tolerance = 1e-8;

    for (const technique of techniques) {
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(technique.id);
      if (!raw) continue;
      const resolved = resolvedClip(raw, technique.stance, attributes);
      const authoredTimes = raw.keyframes.slice(0, -1).map((key) => key.time);

      for (const [label, clip] of [["raw", raw], ["resolved", resolved]] as const) {
        const rig = createScaledHumanoidRig(attributes);
        const baselineRig = createScaledHumanoidRig(attributes);
        const playback = new SkeletalPosePlayback(rig);
        const baseline = new SkeletalPosePlayback(baselineRig);
        const pose = prepareSkeletalPose(clip);
        const baselinePose = prepareSkeletalPose(unmarkedClip(clip));

        for (const time of authoredTimes) {
          if (!clip.keyframes.some((key) => Math.abs(key.time - time) < 1e-7)) {
            failures.push(`${technique.id}/${label}@${time} authored key missing`);
            continue;
          }
          playback.apply(pose, time);
          baseline.apply(baselinePose, time);
          for (const [name, bone] of rig.bones) {
            const expectedBone = baselineRig.bones.get(name)!;
            const positionError = getBoneWorldPosition(bone).distanceTo(
              getBoneWorldPosition(expectedBone),
            );
            const rotationError = Math.max(
              Math.abs(bone.rotation.x - expectedBone.rotation.x),
              Math.abs(bone.rotation.y - expectedBone.rotation.y),
              Math.abs(bone.rotation.z - expectedBone.rotation.z),
            );
            if (positionError > tolerance || rotationError > tolerance) {
              failures.push(`${technique.id}/${label}@${time}:${name} position=${positionError} rotation=${rotationError}`);
            }
          }
        }
      }
    }
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it("keeps interrupted crossfades away from singular limb poses", () => {
    const attributes = getArchetypePhysicalAttributes(PlayerArchetype.HACKER);
    const variants = (id: string) => {
      const technique = techniques.find((candidate) => candidate.id === id)!;
      const raw = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)!;
      return [
        { label: "raw", clip: raw },
        { label: "resolved", clip: resolvedClip(raw, technique.stance, attributes) },
      ];
    };
    const rig = createScaledHumanoidRig(attributes);
    const playback = new SkeletalPosePlayback(rig);
    const bind = positions(rig);
    const lengths = SEGMENTS.map(([a, b]) => bind.get(a)!.distanceTo(bind.get(b)!));
    const failures: string[] = [];
    const ids = [
      "gon_leg_sweep",
      "geon_roundhouse_kick",
      "son_spinning_elbow",
      "jin_flying_sidekick",
    ];
    const sampleTimes = (id: string, clip: SkeletalAnimation) => [
      ...new Set([
        ...CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)!.keyframes.map((key) => key.time),
        clip.duration * 0.5,
      ]),
    ];

    for (const sourceId of ids) {
      for (const targetId of ids) {
        for (const source of variants(sourceId)) {
          for (const target of variants(targetId)) {
            for (const sourceTime of sampleTimes(sourceId, source.clip)) {
              playback.apply(prepareSkeletalPose(source.clip), sourceTime);
              playback.capture();
              for (const targetTime of sampleTimes(targetId, target.clip)) {
                for (const weight of [0, 0.01, 0.1, 0.5, 0.9, 1]) {
                  playback.apply(prepareSkeletalPose(target.clip), targetTime, weight);
                  const p = positions(rig);
                  const angles = jointAngles(p);
                  const label = `${sourceId}/${source.label}@${sourceTime} -> ${targetId}/${target.label}@${targetTime} weight=${weight}`;
                  for (const [joint, value] of Object.entries(angles)) {
                    if (!Number.isFinite(value) || value < MIN_INTERMEDIATE_ANGLE || value > MAX_INTERMEDIATE_ANGLE) {
                      failures.push(`${label} ${joint}=${value}`);
                    }
                  }
                  SEGMENTS.forEach(([a, b], index) => {
                    const error = Math.abs(p.get(a)!.distanceTo(p.get(b)!) - lengths[index]);
                    if (error > SEGMENT_LENGTH_TOLERANCE) {
                      failures.push(`${label} ${a}->${b} length error=${error}`);
                    }
                  });
                }
              }
            }
          }
        }
      }
    }
    expect(failures.slice(0, 20)).toEqual([]);
  });
});
