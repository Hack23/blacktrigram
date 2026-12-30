/**
 * Canonical kick visual contracts (발차기 유형별 동작).
 *
 * Pins the kick-specific mechanics that used to collapse into one shared
 * "kick" pose branch:
 *
 * 1. Axe kick (내려차기) raises the straight leg above the head and chops the
 *    heel down the centre line, instead of shooting forward like a front kick.
 * 2. Tornado kick (회오리차기) turns the whole body a full revolution and still
 *    lands the instep in front of the fighter — it is not a wide roundhouse.
 * 3. Every kick style has its own chamber, impact height, and recovery arc.
 * 4. Technique IDs that kick resolve to the clip of their authored style, so
 *    combat and training play the right animation.
 *
 * @module catalogs/canonicalKickStyles.test
 * @category Tests
 * @korean 발차기시각계약테스트
 */

import { describe, expect, it } from "vitest";
import { BoneName, type SkeletalAnimation } from "@/types/skeletal";
import {
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  KICK_STYLE_MECHANICS,
  canonicalKickFinalYaw,
  canonicalKickStylePose,
  getCanonicalCombatFamily,
} from "./StanceAttackAnimations";
import {
  KICK_STYLES,
  KICK_STYLE_BY_TECHNIQUE_ID,
  KICK_STYLE_INFO,
  getKickStyle,
} from "@/data/kickStyles";
import { getAnimationTypeForTechnique } from "@/data/techniqueMappings";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";

/** Foot height bands (metres) each style's authored impact frame must respect. */
const HEIGHT_BAND: Record<"low" | "mid" | "high", readonly [number, number]> = {
  low: [0, 0.6],
  mid: [0.5, 1.35],
  high: [1.15, 2.2],
};

function peakOf(style: (typeof KICK_STYLES)[number]) {
  return canonicalKickStylePose(style, "peak");
}

/** Striking foot of a style, from the taxonomy's kicking leg. */
function strikeFootOf(style: (typeof KICK_STYLES)[number]): "leftFoot" | "rightFoot" {
  return KICK_STYLE_INFO[style].leg === "left" ? "leftFoot" : "rightFoot";
}

function supportFootOf(style: (typeof KICK_STYLES)[number]): "leftFoot" | "rightFoot" {
  return strikeFootOf(style) === "leftFoot" ? "rightFoot" : "leftFoot";
}

function mustClip(id: string): SkeletalAnimation {
  const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id);
  expect(clip, `clip ${id}`).toBeDefined();
  if (!clip) throw new Error(`missing canonical clip ${id}`);
  return clip;
}

/** Peak keyframe index, located from the declared hit-window peak time
 * (canonical clips stage guard/load/chamber/launch/peak/rechamber/settle/
 * neutral, so the impact key is found by timing, never by raw index). */
function peakIndexOf(id: string): number {
  const clip = mustClip(id);
  const type = getAnimationTypeForTechnique(id);
  const timing = type ? getAnimationHitTiming(type) : undefined;
  expect(timing, `${id} hit timing`).toBeDefined();
  const peakTime = timing!.hitWindow.peakTime;
  return clip.keyframes.reduce((best, kf, i) =>
    Math.abs(kf.time - peakTime) <
    Math.abs(clip.keyframes[best].time - peakTime)
      ? i
      : best,
  0);
}

function lastIndexOf(id: string): number {
  return mustClip(id).keyframes.length - 1;
}

function clipPelvisYaw(id: string, index: number): number {
  const rot = mustClip(id).keyframes[index]?.boneRotations.get(BoneName.PELVIS);
  expect(rot, `${id} k${index} pelvis`).toBeDefined();
  if (!rot) throw new Error(`missing pelvis rotation in ${id} keyframe ${index}`);
  return rot.y;
}

function clipPelvisY(id: string, index: number): number {
  const pelvis = mustClip(id).keyframes[index]?.bonePositions.get(BoneName.PELVIS);
  if (!pelvis) throw new Error(`missing pelvis position in ${id} keyframe ${index}`);
  return pelvis.y;
}

describe("axe kick (내려차기)", () => {
  const windup = canonicalKickStylePose("axe", "windup");
  const peak = canonicalKickStylePose("axe", "peak");
  const retract = canonicalKickStylePose("axe", "retract");

  it("raises the rear heel above the head before the strike", () => {
    expect(windup.leftFoot[1]).toBeGreaterThan(1.7);
    expect(windup.leftFoot[2]).toBeLessThan(0.6);
  });

  it("chops downward and forward instead of kicking forward and up", () => {
    // Drop ≥0.24 m from the overhead raise to the temple-height chop. The
    // earlier 0.3 m pin forced the heel to 1.58 m — chest height on the
    // reference build, 14 cm under the temple point geon_axe_kick declares
    // (FK-verified in GeonTechniqueVisuals.test).
    expect(peak.leftFoot[1]).toBeLessThan(windup.leftFoot[1] - 0.24);
    expect(peak.leftFoot[2]).toBeGreaterThan(windup.leftFoot[2] + 0.3);
    expect(retract.leftFoot[1]).toBeLessThan(peak.leftFoot[1]);
  });

  it("keeps the hips square to the target and the front support foot planted", () => {
    const yaw = Math.abs(peak.pelvisRot?.[1] ?? 0);
    expect(yaw).toBeLessThan(0.4);
    expect(peak.bodyYaw ?? 0).toBe(0);
    expect(peak.rightFoot[1]).toBeCloseTo(0.04, 3);
  });

  it("lands in the game with a square-hip clip, unlike the roundhouse", () => {
    expect(Math.abs(clipPelvisYaw("geon_axe_kick", peakIndexOf("geon_axe_kick")))).toBeLessThan(0.4);
    expect(Math.abs(clipPelvisYaw("geon_roundhouse_kick", peakIndexOf("geon_roundhouse_kick")))).toBeGreaterThan(
      0.6,
    );
  });
});

describe("tornado kick (회오리차기)", () => {
  it("turns the whole body a full revolution toward the back shoulder", () => {
    const direction = Math.sign(canonicalKickFinalYaw("tornado"));
    // Turning on the back shoulder (the rear leg's side) is a negative yaw.
    expect(direction).toBe(-1);
    const fractions = (["windup", "peak", "retract"] as const).map(
      (phase) => direction * (canonicalKickStylePose("tornado", phase).bodyYaw ?? 0),
    );
    expect(fractions[0]).toBeGreaterThan(0);
    expect(fractions[1]).toBeGreaterThan(fractions[0] + 1);
    expect(fractions[2]).toBeGreaterThan(fractions[1] + 1);
    expect(canonicalKickFinalYaw("tornado")).toBeCloseTo(-Math.PI * 2, 8);
  });

  it("keeps the impact in front of the fighter through the spin", () => {
    const peak = canonicalKickStylePose("tornado", "peak");
    // The kicking foot is authored where it lands in fighter space and then
    // de-rotated into the spun body frame; rotate it back to read the contact
    // point. The instep must land ahead of the body (+Z) at chest height, which
    // is only possible if the rear leg swept the full arc.
    const yaw = peak.bodyYaw ?? 0;
    const [x, y, z] = peak.leftFoot;
    const worldX = x * Math.cos(yaw) + z * Math.sin(yaw);
    const worldZ = -x * Math.sin(yaw) + z * Math.cos(yaw);
    expect(Math.abs(worldX)).toBeLessThan(0.4);
    expect(worldZ).toBeGreaterThan(0.8);
    expect(y).toBeGreaterThan(1.05);
  });

  it("finishes the revolution on the recovery frame instead of unwinding", () => {
    const guard = clipPelvisYaw("jin_tornado_kick", 0);
    const neutral = clipPelvisYaw("jin_tornado_kick", lastIndexOf("jin_tornado_kick"));
    expect(neutral - guard).toBeCloseTo(-Math.PI * 2, 2);
    const direction = Math.sign(neutral - guard);
    const last = lastIndexOf("jin_tornado_kick");
    const peakIdx = peakIndexOf("jin_tornado_kick");
    // Monotonic through the clip along the turn: the body never spins back.
    // The launch key intentionally shares the peak's yaw (hips arrive at their
    // peak orientation while the limb is still extending — the whip
    // transfer), so keys are non-decreasing and the phase keys
    // (chamber → peak → settle → neutral) strictly increase.
    const along = Array.from({ length: last }, (_, i) =>
      direction * clipPelvisYaw("jin_tornado_kick", i + 1),
    );
    for (let i = 1; i < along.length; i += 1) {
      expect(along[i], `tornado k${i + 1}`).toBeGreaterThanOrEqual(along[i - 1]);
    }
    // along[] is 0-based over keys 1..last: chamber key (peakIdx-2) is along[peakIdx-3].
    expect(along[peakIdx - 3], "tornado chamber yaw").toBeLessThan(along[peakIdx - 1]);
    expect(along[peakIdx - 1], "tornado peak yaw").toBeLessThan(along[peakIdx + 1]);
    expect(along[peakIdx + 1], "tornado settle yaw").toBeLessThan(along[last - 1]);
  });

  it("is a real spin while the roundhouse stays a grounded pivot", () => {
    expect(Math.abs(clipPelvisYaw("jin_tornado_kick", peakIndexOf("jin_tornado_kick")))).toBeGreaterThan(2);
    expect(Math.abs(clipPelvisYaw("geon_roundhouse_kick", peakIndexOf("geon_roundhouse_kick")))).toBeLessThan(1.2);
    // Airborne at the peak, unlike the grounded roundhouse.
    const tornadoPeak = clipPelvisY("jin_tornado_kick", peakIndexOf("jin_tornado_kick"));
    const roundhousePeak = clipPelvisY("geon_roundhouse_kick", peakIndexOf("geon_roundhouse_kick"));
    expect(tornadoPeak).toBeGreaterThan(roundhousePeak + 0.1);
  });
});

describe("back kick (뒤차기)", () => {
  it("is a half turn toward the back shoulder, not a full revolution", () => {
    // The strike is a half turn (π) out, and the recovery turns back to the
    // guard, so the neutral key carries the full revolution (-2π ≡ guard).
    expect(KICK_STYLE_INFO.back.spin).toBeCloseTo(Math.PI, 8);
    expect(canonicalKickFinalYaw("back")).toBeCloseTo(-Math.PI * 2, 8);
  });

  it("turns the back to the target before the strike", () => {
    const peak = canonicalKickStylePose("back", "peak");
    expect(Math.abs(peak.bodyYaw ?? 0)).toBeGreaterThan(2.5);
  });

  it("drives the rear heel backwards through the target, not forwards", () => {
    const peak = canonicalKickStylePose("back", "peak");
    // The body faces away from the opponent (-Z) after the half turn, so the
    // heel must land on the opponent's side (+Z), behind the fighter.
    const yaw = peak.bodyYaw ?? 0;
    expect(Math.cos(yaw), "body faces away from the opponent").toBeLessThan(-0.5);
    const [x, y, z] = peak.leftFoot;
    const worldZ = -x * Math.sin(yaw) + z * Math.cos(yaw);
    expect(worldZ, "heel lands behind the fighter, on the opponent's side").toBeGreaterThan(0.5);
    expect(y).toBeGreaterThan(1.0);
    expect(y).toBeLessThan(1.35);
  });

  it("kicks with the rear leg while the front leg supports", () => {
    expect(strikeFootOf("back")).toBe("leftFoot");
    const peak = canonicalKickStylePose("back", "peak");
    expect(peak.rightFoot[1]).toBeCloseTo(0.04, 2);
  });
});

describe("kick style mechanics (발차기 유형)", () => {
  it("gives every style its own impact pose", () => {
    const fingerprints = KICK_STYLES.map((style) => {
      const pose = peakOf(style);
      return `${style}:${pose[strikeFootOf(style)].map((v) => v.toFixed(3)).join(",")}|${(pose.bodyYaw ?? 0).toFixed(3)}`;
    });
    expect(new Set(fingerprints).size).toBe(KICK_STYLES.length);
  });

  it("chambers the kicking leg away from its impact point", () => {
    for (const style of KICK_STYLES) {
      const windup = canonicalKickStylePose(style, "windup");
      const peak = peakOf(style);
      const key = strikeFootOf(style);
      const d = Math.hypot(
        peak[key][0] - windup[key][0],
        peak[key][1] - windup[key][1],
        peak[key][2] - windup[key][2],
      );
      expect(d, `${style} chamber → impact travel`).toBeGreaterThan(0.15);
    }
  });

  it("hits inside the height band its style declares", () => {
    for (const style of KICK_STYLES) {
      const peak = peakOf(style);
      const [min, max] = HEIGHT_BAND[KICK_STYLE_INFO[style].height];
      const height = peak[strikeFootOf(style)][1];
      expect(height, `${style} impact height`).toBeGreaterThanOrEqual(min - 0.02);
      expect(height, `${style} impact height`).toBeLessThanOrEqual(max);
    }
  });

  it("keeps the support foot on the floor for every grounded style", () => {
    for (const style of KICK_STYLES) {
      if (KICK_STYLE_INFO[style].aerial) continue;
      for (const phase of ["windup", "peak", "retract"] as const) {
        const pose = canonicalKickStylePose(style, phase);
        expect(pose[supportFootOf(style)][1], `${style} ${phase} support foot`).toBeCloseTo(
          0.04,
          2,
        );
      }
    }
  });

  it("turns the hips toward the target on rotational kicks", () => {
    // The rear leg's hip turn runs toward the rear side, so the magnitude is
    // what must read as a committed hip turn.
    for (const style of ["roundhouse", "side", "spinning_hook"] as const) {
      const peak = peakOf(style);
      expect(Math.abs(peak.pelvisRot?.[1] ?? 0), `${style} hip turn`).toBeGreaterThan(0.3);
    }
  });

  it("solves knee strikes through the knee family, not the kick family", () => {
    expect(getCanonicalCombatFamily("knee_kick")).toBe("knee");
    expect(getKickStyle("knee_kick")).toBe("knee");
    const peak = peakOf("knee");
    expect(peak.leftHandPose).toBe("grappling");
    expect(peak.rightHandPose).toBe("grappling");
    expect(Math.abs(peak.bodyYaw ?? 0)).toBe(0);
  });
});

describe("kick technique routing (기술 → 애니메이션)", () => {
  it("plays each kicking technique with the clip of its authored style", () => {
    for (const [id, style] of Object.entries(KICK_STYLE_BY_TECHNIQUE_ID)) {
      const clip = mustClip(id);
      expect(clip.name, `${id} clip name`).toBe(id);
      const spinning = KICK_STYLE_INFO[style].spin > 0;
      const peakYaw = Math.abs(clipPelvisYaw(id, peakIndexOf(id)));
      if (spinning) {
        expect(peakYaw, `${id} spins`).toBeGreaterThan(2);
      } else {
        expect(peakYaw, `${id} does not spin`).toBeLessThan(1.6);
      }
      const guard = clipPelvisYaw(id, 0);
      const recovery = clipPelvisYaw(id, lastIndexOf(id));
      expect(recovery - guard, `${id} recovery revolution`).toBeCloseTo(
        canonicalKickFinalYaw(style),
        2,
      );
    }
  });

  it("recovers to the authored guard instead of a rest-pose skeleton", () => {
    for (const [id, style] of Object.entries(KICK_STYLE_BY_TECHNIQUE_ID)) {
      if (KICK_STYLE_INFO[style].spin !== 0) continue;
      const clip = mustClip(id);
      const guard = clip.keyframes[0];
      const recovery = clip.keyframes.at(-1)!;
      for (const [bone, rotation] of guard.boneRotations) {
        const end = recovery.boneRotations.get(bone);
        expect(end, `${id} recovery ${bone}`).toBeDefined();
        expect(end!.x, `${id} recovery ${bone} x`).toBeCloseTo(rotation.x, 6);
        expect(end!.y, `${id} recovery ${bone} y`).toBeCloseTo(rotation.y, 6);
        expect(end!.z, `${id} recovery ${bone} z`).toBeCloseTo(rotation.z, 6);
      }
      expect(
        recovery.bonePositions.get(BoneName.PELVIS)?.equals(
          guard.bonePositions.get(BoneName.PELVIS)!,
        ),
        `${id} recovery pelvis`,
      ).toBe(true);
    }
  });

  it("authors a chamber, an impact, and a recovery for every style", () => {
    for (const style of KICK_STYLES) {
      const phases = KICK_STYLE_MECHANICS[style];
      for (const phase of ["windup", "peak", "retract"] as const) {
        expect(phases[phase].rightFoot, `${style} ${phase} foot`).toBeDefined();
        expect(phases[phase].pelvisRot, `${style} ${phase} hips`).toBeDefined();
      }
    }
  });
});
