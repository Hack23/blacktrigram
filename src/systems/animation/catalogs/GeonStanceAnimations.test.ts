/**
 * Geon Stance Animations Tests
 *
 * The catalog is now authored as fighter-local hand/foot goals and solved by
 * the shared IK foundation (`canonicalPoseToKeyframe` in SkeletonRig), so
 * these tests assert FK-relevant contracts: names/durations/loops of the
 * public contract, keyframe phases at the authored times, and world-space
 * striker positions measured by running each clip through the rig — the
 * same measurement TechniqueVitalAudit/StrikeProfile use. The previous
 * hand-authored Euler catalog pinned raw joint angles that produced
 * strikes behind the fighter; angles are no longer the contract, landing
 * is.
 *
 * @module systems/animation/catalogs/GeonStanceAnimations.test
 * @category Testing
 * @korean 건괘애니메이션테스트
 */

import { describe, it, expect } from "vitest";
import { BoneName } from "@/types/skeletal";
import { DEFAULT_BODY_ATTRIBUTES } from "@/systems/vitalpoint/VitalPointBodyMapping";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
} from "../builders/SkeletonRig";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../core/SkeletalPosePlayback";
import {
  GEON_IDLE_BREATHING,
  GEON_FORWARD_ADVANCE,
  GEON_DIAGONAL_POWER_STEP,
  GEON_HEAVEN_STRIKE,
  GEON_HEAVENLY_FIST_ANIMATION,
  GEON_OVERHEAD_HAMMER,
  GEON_FRONTAL_KICK,
  GEON_ROUNDHOUSE_KICK,
  GEON_AXE_KICK,
  GEON_PALM_STRIKE,
  GEON_ELBOW_SMASH,
  GEON_ANIMATIONS,
} from "./GeonStanceAnimations";
import type { SkeletalAnimation } from "@/types/skeletal";
import type { Vector3 } from "three";

/** Pelvis position offset of a keyframe, failing loudly when unkeyed. */
function pelvisAt(clip: SkeletalAnimation, index: number): Vector3 {
  const pelvis = clip.keyframes[index]?.bonePositions.get(BoneName.PELVIS);
  if (!pelvis) {
    throw new Error(`missing pelvis position in ${clip.name} keyframe ${index}`);
  }
  return pelvis;
}

/** FK world position of a best-effort bone (hand/foot chain end) at time t. */
function boneAt(
  clipDef: SkeletalAnimation,
  bone: BoneName,
  time: number,
): { x: number; y: number; z: number } {
  const rig = createScaledHumanoidRig(DEFAULT_BODY_ATTRIBUTES);
  const playback = new SkeletalPosePlayback(rig);
  playback.apply(prepareSkeletalPose(clipDef), time);
  const obj = rig.bones.get(bone);
  if (!obj) throw new Error(`rig missing bone ${bone}`);
  const p = getBoneWorldPosition(obj);
  return { x: p.x, y: p.y, z: p.z };
}

function distance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("GEON_IDLE_BREATHING", () => {
  it("should have correct duration for breathing cycle", () => {
    expect(GEON_IDLE_BREATHING.duration).toBe(2.5);
    expect(GEON_IDLE_BREATHING.loop).toBe(true);
  });

  it("should have Korean and English names", () => {
    expect(GEON_IDLE_BREATHING.name).toBe("geon_idle_breathing");
    expect(GEON_IDLE_BREATHING.koreanName).toBe("건괘 호흡 자세");
  });

  it("should include chest expansion keyframes", () => {
    expect(GEON_IDLE_BREATHING.keyframes.length).toBeGreaterThanOrEqual(3);
    const times = GEON_IDLE_BREATHING.keyframes.map((f) => f.time);
    expect(times).toContain(0);
    expect(times).toContain(1.25);
    expect(times).toContain(2.5);
    // Inhale keyframe leans the upper spine back.
    const inhale = GEON_IDLE_BREATHING.keyframes.find((f) => f.time === 0.625);
    expect(inhale?.boneRotations.get(BoneName.SPINE_UPPER)?.x).toBeLessThan(0.06);
  });

  it("should keep fists at chin height with feet planted", () => {
    const hand = boneAt(GEON_IDLE_BREATHING, BoneName.HAND_R, 0);
    expect(hand.y).toBeGreaterThan(1.2);
    expect(hand.y).toBeLessThan(1.7);
    const foot = boneAt(GEON_IDLE_BREATHING, BoneName.FOOT_R, 0);
    expect(foot.y).toBeLessThan(0.15);
  });
});

describe("GEON_FORWARD_ADVANCE", () => {
  it("should have correct frame count and timing", () => {
    expect(GEON_FORWARD_ADVANCE.duration).toBeCloseTo(0.667, 3);
    expect(GEON_FORWARD_ADVANCE.loop).toBe(false);
    expect(GEON_FORWARD_ADVANCE.keyframes.length).toBeGreaterThanOrEqual(3);
  });

  it("should have Korean and English names", () => {
    expect(GEON_FORWARD_ADVANCE.name).toBe("geon_forward_advance");
    expect(GEON_FORWARD_ADVANCE.koreanName).toBe("천둥 전진");
  });

  it("should move pelvis forward during advance", () => {
    const last = GEON_FORWARD_ADVANCE.keyframes.length - 1;
    expect(pelvisAt(GEON_FORWARD_ADVANCE, last).z).toBeGreaterThan(
      pelvisAt(GEON_FORWARD_ADVANCE, 0).z,
    );
  });
});

describe("GEON_DIAGONAL_POWER_STEP", () => {
  it("should have correct frame count and timing", () => {
    expect(GEON_DIAGONAL_POWER_STEP.duration).toBeCloseTo(0.778, 3);
    expect(GEON_DIAGONAL_POWER_STEP.loop).toBe(false);
    expect(GEON_DIAGONAL_POWER_STEP.keyframes.length).toBeGreaterThanOrEqual(3);
  });

  it("should have Korean and English names", () => {
    expect(GEON_DIAGONAL_POWER_STEP.name).toBe("geon_diagonal_power_step");
    expect(GEON_DIAGONAL_POWER_STEP.koreanName).toBe("대각선 강타보");
  });

  it("should move diagonally forward-left", () => {
    const last = GEON_DIAGONAL_POWER_STEP.keyframes.length - 1;
    const start = pelvisAt(GEON_DIAGONAL_POWER_STEP, 0);
    const end = pelvisAt(GEON_DIAGONAL_POWER_STEP, last);
    expect(end.z).toBeGreaterThan(start.z);
    expect(end.x).toBeLessThan(start.x);
  });
});

describe("GEON_HEAVEN_STRIKE", () => {
  it("should have correct frame count and timing", () => {
    expect(GEON_HEAVEN_STRIKE.duration).toBe(1.0);
    expect(GEON_HEAVEN_STRIKE.keyframes.length).toBeGreaterThanOrEqual(5);
  });

  it("should have Korean and English names", () => {
    expect(GEON_HEAVEN_STRIKE.name).toBe("geon_heaven_strike");
    expect(GEON_HEAVEN_STRIKE.koreanName).toBe("천둥벽력");
  });

  it("should have wind-up, strike, and recovery phases", () => {
    const keyframes = GEON_HEAVEN_STRIKE.keyframes;
    expect(keyframes[0].time).toBe(0);
    expect(keyframes.some((f) => f.time === 0.3)).toBe(true);
    expect(keyframes.some((f) => f.time === 0.45)).toBe(true);
    expect(keyframes.some((f) => f.time === 1.0)).toBe(true);
  });

  it("should raise the fist overhead before chopping down to the temple line", () => {
    const windup = boneAt(GEON_HEAVEN_STRIKE, BoneName.HAND_R, 0.3);
    expect(windup.y).toBeGreaterThan(1.7);
    const impact = boneAt(GEON_HEAVEN_STRIKE, BoneName.HAND_R, 0.45);
    expect(impact.y).toBeLessThan(windup.y);
    expect(impact.y).toBeGreaterThan(1.45);
    expect(impact.z).toBeGreaterThan(0.5);
  });
});

describe("GEON_HEAVENLY_FIST_ANIMATION", () => {
  it("should have correct frame count and timing", () => {
    expect(GEON_HEAVENLY_FIST_ANIMATION.duration).toBe(1.2);
    expect(GEON_HEAVENLY_FIST_ANIMATION.loop).toBe(false);
    expect(GEON_HEAVENLY_FIST_ANIMATION.keyframes.length).toBeGreaterThanOrEqual(5);
  });

  it("should have Korean and English names", () => {
    expect(GEON_HEAVENLY_FIST_ANIMATION.name).toBe("geon_heavenly_fist");
    expect(GEON_HEAVENLY_FIST_ANIMATION.koreanName).toBe("천권");
  });

  it("should uppercut from hip height to the jaw line", () => {
    const windup = boneAt(GEON_HEAVENLY_FIST_ANIMATION, BoneName.HAND_R, 0.3);
    const impact = boneAt(GEON_HEAVENLY_FIST_ANIMATION, BoneName.HAND_R, 0.5);
    expect(impact.y).toBeGreaterThan(windup.y + 0.15);
    expect(impact.y).toBeGreaterThan(1.4);
    expect(impact.z).toBeGreaterThan(0.6);
  });
});

describe("GEON_OVERHEAD_HAMMER", () => {
  it("should have correct frame count and timing", () => {
    expect(GEON_OVERHEAD_HAMMER.duration).toBe(1.2);
    expect(GEON_OVERHEAD_HAMMER.loop).toBe(false);
    expect(GEON_OVERHEAD_HAMMER.keyframes.length).toBeGreaterThanOrEqual(5);
  });

  it("should have Korean and English names", () => {
    expect(GEON_OVERHEAD_HAMMER.name).toBe("geon_overhead_hammer");
    expect(GEON_OVERHEAD_HAMMER.koreanName).toBe("천둥 망치타");
  });

  it("should chop downward onto the crown line", () => {
    const windup = boneAt(GEON_OVERHEAD_HAMMER, BoneName.HAND_R, 0.35);
    const impact = boneAt(GEON_OVERHEAD_HAMMER, BoneName.HAND_R, 0.55);
    expect(windup.y).toBeGreaterThan(1.7);
    expect(impact.y).toBeLessThan(windup.y);
    expect(impact.y).toBeGreaterThan(1.5);
    expect(impact.z).toBeGreaterThan(0.5);
  });
});

describe("GEON_FRONTAL_KICK", () => {
  it("should have correct duration and animation metadata", () => {
    expect(GEON_FRONTAL_KICK.duration).toBe(0.9);
    expect(GEON_FRONTAL_KICK.name).toBe("geon_frontal_kick");
    expect(GEON_FRONTAL_KICK.koreanName).toBe("앞차기");
  });

  it("should chamber the knee, then extend the shin to the solar plexus line", () => {
    const chamber = boneAt(GEON_FRONTAL_KICK, BoneName.FOOT_R, 0.3);
    expect(chamber.y).toBeGreaterThan(0.5);
    expect(chamber.z).toBeLessThan(0.75);
    const impact = boneAt(GEON_FRONTAL_KICK, BoneName.FOOT_R, 0.5);
    expect(impact.y).toBeGreaterThan(1.05);
    expect(impact.z).toBeGreaterThan(0.85);
    const knee = boneAt(GEON_FRONTAL_KICK, BoneName.KNEE_R, 0.5);
    expect(knee.y).toBeLessThan(impact.y + 0.15);
  });
});

describe("GEON_ROUNDHOUSE_KICK", () => {
  it("should have correct duration matching technique", () => {
    expect(GEON_ROUNDHOUSE_KICK.duration).toBe(1.1);
    expect(GEON_ROUNDHOUSE_KICK.name).toBe("geon_roundhouse_kick");
    expect(GEON_ROUNDHOUSE_KICK.koreanName).toBe("돌려차기");
  });

  it("should pivot the support foot as the hips open", () => {
    const start = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_L, 0);
    const peak = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_L, 0.55);
    expect(Math.abs(peak.x - start.x)).toBeGreaterThan(0.01);
    expect(peak.y).toBeLessThan(0.15);
  });

  it("should land the instep at rib height in front of the fighter", () => {
    const impact = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_R, 0.55);
    expect(impact.y).toBeGreaterThan(1.1);
    expect(impact.y).toBeLessThan(1.45);
    expect(impact.z).toBeGreaterThan(0.55);
  });

  it("should chamber above the hip and extend through impact", () => {
    const chamberHip = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.HIP_R, 0.35);
    const chamberKnee = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.KNEE_R, 0.35);
    const chamberFoot = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_R, 0.35);
    expect(chamberKnee.y).toBeGreaterThan(chamberHip.y + 0.15);
    expect(chamberKnee.y).toBeGreaterThan(chamberFoot.y + 0.2);

    const hip = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.HIP_R, 0.55);
    const knee = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.KNEE_R, 0.55);
    const foot = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_R, 0.55);
    const straight = distance(hip, knee) + distance(knee, foot);
    expect(distance(hip, foot) / straight).toBeGreaterThan(0.9);
    expect(knee.y).toBeLessThan(foot.y);
  });

  it("should retract through a bent chamber", () => {
    const impact = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_R, 0.55);
    const foot = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.FOOT_R, 0.8);
    const knee = boneAt(GEON_ROUNDHOUSE_KICK, BoneName.KNEE_R, 0.8);
    expect(foot.y).toBeLessThan(impact.y - 0.3);
    expect(knee.y).toBeGreaterThan(foot.y + 0.2);
  });
});

describe("GEON_AXE_KICK", () => {
  it("should have correct duration for complex technique", () => {
    expect(GEON_AXE_KICK.duration).toBe(1.2);
    expect(GEON_AXE_KICK.name).toBe("geon_axe_kick");
    expect(GEON_AXE_KICK.koreanName).toBe("내려차기");
  });

  it("should raise the heel overhead, then chop to the temple line", () => {
    const windup = boneAt(GEON_AXE_KICK, BoneName.FOOT_R, 0.45);
    expect(windup.y).toBeGreaterThan(1.8);
    expect(windup.z).toBeLessThan(0.5);
    const impact = boneAt(GEON_AXE_KICK, BoneName.FOOT_R, 0.7);
    expect(impact.y).toBeLessThan(windup.y - 0.15);
    expect(impact.y).toBeGreaterThan(1.55);
    expect(impact.z).toBeGreaterThan(0.5);
    const knee = boneAt(GEON_AXE_KICK, BoneName.KNEE_R, 0.7);
    expect(knee.y).toBeLessThan(impact.y);
  });

  it("should keep the raised and chopping legs straight", () => {
    for (const time of [0.45, 0.7]) {
      const hip = boneAt(GEON_AXE_KICK, BoneName.HIP_R, time);
      const knee = boneAt(GEON_AXE_KICK, BoneName.KNEE_R, time);
      const foot = boneAt(GEON_AXE_KICK, BoneName.FOOT_R, time);
      const straight = distance(hip, knee) + distance(knee, foot);
      expect(distance(hip, foot) / straight).toBeGreaterThan(0.9);
    }
  });

  it("should retract below the chop before returning to guard", () => {
    const impact = boneAt(GEON_AXE_KICK, BoneName.FOOT_R, 0.7);
    const foot = boneAt(GEON_AXE_KICK, BoneName.FOOT_R, 0.95);
    const knee = boneAt(GEON_AXE_KICK, BoneName.KNEE_R, 0.95);
    expect(foot.y).toBeLessThan(impact.y - 0.3);
    expect(knee.y).toBeGreaterThan(foot.y + 0.2);
  });
});

describe("GEON_PALM_STRIKE", () => {
  it("should have faster execution than closed fist techniques", () => {
    expect(GEON_PALM_STRIKE.duration).toBe(0.95);
    expect(GEON_PALM_STRIKE.duration).toBeLessThan(GEON_HEAVENLY_FIST_ANIMATION.duration);
  });

  it("should thrust the palm heel to the jaw line", () => {
    const impact = boneAt(GEON_PALM_STRIKE, BoneName.HAND_R, 0.5);
    expect(impact.y).toBeGreaterThan(1.4);
    expect(impact.z).toBeGreaterThan(0.7);
  });
});

describe("GEON_ELBOW_SMASH", () => {
  it("should have fastest execution for close-range technique", () => {
    expect(GEON_ELBOW_SMASH.duration).toBe(0.85);
    expect(GEON_ELBOW_SMASH.duration).toBeLessThan(GEON_PALM_STRIKE.duration);
  });

  it("should raise the elbow point to the jaw line at close range", () => {
    const impact = boneAt(GEON_ELBOW_SMASH, BoneName.ELBOW_R, 0.42);
    expect(impact.y).toBeGreaterThan(1.3);
    expect(impact.z).toBeGreaterThan(0.35);
    expect(impact.z).toBeLessThan(0.95);
  });
});

describe("GEON_ANIMATIONS Map", () => {
  it("should contain all Geon animations", () => {
    expect(GEON_ANIMATIONS.size).toBe(11);
    expect(GEON_ANIMATIONS.has("geon_idle_breathing")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_forward_advance")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_diagonal_power_step")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_heaven_strike")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_heavenly_fist")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_frontal_kick")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_roundhouse_kick")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_axe_kick")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_palm_strike")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_elbow_smash")).toBe(true);
    expect(GEON_ANIMATIONS.has("geon_overhead_hammer")).toBe(true);
  });

  it("should provide correct animation references", () => {
    expect(GEON_ANIMATIONS.get("geon_idle_breathing")).toBe(GEON_IDLE_BREATHING);
    expect(GEON_ANIMATIONS.get("geon_heaven_strike")).toBe(GEON_HEAVEN_STRIKE);
    expect(GEON_ANIMATIONS.get("geon_heavenly_fist")).toBe(
      GEON_HEAVENLY_FIST_ANIMATION
    );
    expect(GEON_ANIMATIONS.get("geon_overhead_hammer")).toBe(GEON_OVERHEAD_HAMMER);
  });

  it("should have all animations with proper structure", () => {
    GEON_ANIMATIONS.forEach((animation, key) => {
      expect(animation.name).toBe(key);
      expect(animation.koreanName).toBeTruthy();
      expect(animation.duration).toBeGreaterThan(0);
      expect(animation.keyframes.length).toBeGreaterThan(0);
    });
  });
});

describe("Geon Animations Performance", () => {
  it("all animation structures should be accessible in <20ms", () => {
    const start = performance.now();
    expect(GEON_IDLE_BREATHING.keyframes.length).toBeGreaterThan(0);
    expect(GEON_FORWARD_ADVANCE.keyframes.length).toBeGreaterThan(0);
    expect(GEON_DIAGONAL_POWER_STEP.keyframes.length).toBeGreaterThan(0);
    expect(GEON_HEAVEN_STRIKE.keyframes.length).toBeGreaterThan(0);
    expect(GEON_HEAVENLY_FIST_ANIMATION.keyframes.length).toBeGreaterThan(0);
    expect(GEON_OVERHEAD_HAMMER.keyframes.length).toBeGreaterThan(0);
    expect(GEON_FRONTAL_KICK.keyframes.length).toBeGreaterThan(0);
    expect(GEON_ROUNDHOUSE_KICK.keyframes.length).toBeGreaterThan(0);
    expect(GEON_AXE_KICK.keyframes.length).toBeGreaterThan(0);
    expect(GEON_PALM_STRIKE.keyframes.length).toBeGreaterThan(0);
    expect(GEON_ELBOW_SMASH.keyframes.length).toBeGreaterThan(0);
    const end = performance.now();
    expect(end - start).toBeLessThan(20);
  });
});
