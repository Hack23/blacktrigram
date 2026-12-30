/**
 * Canonical technique visual contracts (round-3).
 *
 * Pins the three deliberate visual upgrades of `buildCanonicalClipFromStyle`
 * without pinning raw pose numbers everywhere:
 *
 * 1. Retract follow-through — hips unwind toward guard on the retract
 *    keyframe instead of holding the peak pose until the neutral frame.
 * 2. Gaze spotting (시선 고정) — the head whips toward the target past turned
 *    hips on rotational techniques; square-hip techniques keep the plain
 *    guard head exactly as before.
 * 3. Trigram stance flavor (괘식 자세) — each of the eight stances shifts the
 *    pelvis by its signature offset, verified against an unprefixed baseline
 *    that runs through the identical pose branch.
 *
 * Structural invariants (8 staged keyframes: guard, load, chamber, launch,
 * peak, rechamber, settle, neutral; duration = final keyframe) guard the
 * timing wiring while these pose-level changes evolve. Tests address keys
 * by ROLE (located from the declared peak time), never by raw index, so
 * the staging can evolve without silently re-pinning poses.
 */

import { describe, expect, it } from "vitest";
import { ALL_ANIMATIONS } from "@/systems/animation";
import { BoneName } from "@/types/skeletal";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_STRIKE_SIGNATURES,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  canonicalPunchStylePose,
  getCanonicalCombatFamily,
  TRIGRAM_STANCE_PELVIS_OFFSET,
} from "./StanceAttackAnimations";
import { PUNCH_STYLE_BY_TECHNIQUE_ID, getPunchStyle } from "@/data/punchStyles";
import { getAnimationTypeForTechnique } from "@/data/techniqueMappings";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import type { AnimationType } from "../builders/MartialArtsConstants";

function getClip(name: string) {
  const clip =
    ALL_ANIMATIONS.get(name) ??
    CANONICAL_COMBAT_ANIMATIONS.get(name) ??
    CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(name);
  expect(clip, `clip ${name}`).toBeDefined();
  return clip!;
}

/** Staged roles of the canonical 8-key timeline, addressed from the peak. */
type KeyRole =
  | "guard"
  | "load"
  | "chamber"
  | "launch"
  | "peak"
  | "rechamber"
  | "settle"
  | "neutral";

function declaredPeakTime(name: string): number {
  const type = CANONICAL_COMBAT_ANIMATIONS.has(name)
    ? (name as AnimationType)
    : getAnimationTypeForTechnique(name);
  const timing = type ? getAnimationHitTiming(type) : undefined;
  expect(timing, `${name} hit timing`).toBeDefined();
  return timing!.hitWindow.peakTime;
}

function peakIndexOf(name: string): number {
  const clip = getClip(name);
  const peakTime = declaredPeakTime(name);
  return clip.keyframes.reduce((best, kf, i) =>
    Math.abs(kf.time - peakTime) <
    Math.abs(clip.keyframes[best].time - peakTime)
      ? i
      : best,
  0);
}

function roleIndex(name: string, role: KeyRole): number {
  const peak = peakIndexOf(name);
  switch (role) {
    case "guard":
      return 0;
    case "load":
      return 1;
    case "chamber":
      return peak - 2;
    case "launch":
      return peak - 1;
    case "peak":
      return peak;
    case "rechamber":
      return peak + 1;
    case "settle":
      return peak + 2;
    case "neutral":
      return getClip(name).keyframes.length - 1;
  }
}

function pelvisAt(name: string, role: KeyRole) {
  const index = roleIndex(name, role);
  const p = getClip(name).keyframes[index].bonePositions?.get(BoneName.PELVIS);
  expect(p, `${name} ${role} pelvis position`).toBeDefined();
  return p!;
}

function headYawAt(name: string, role: KeyRole) {
  const index = roleIndex(name, role);
  const h = getClip(name).keyframes[index].boneRotations.get(BoneName.HEAD);
  expect(h, `${name} ${role} head rotation`).toBeDefined();
  return h!.y;
}

function pelvisYawAt(name: string, role: KeyRole) {
  const index = roleIndex(name, role);
  const p = getClip(name).keyframes[index].boneRotations.get(BoneName.PELVIS);
  expect(p, `${name} ${role} pelvis rotation`).toBeDefined();
  return p!.y;
}

describe("canonical technique stance flavor (괘식 자세)", () => {
  it("exports exactly the eight trigram stance offsets", () => {
    expect(Object.keys(TRIGRAM_STANCE_PELVIS_OFFSET).sort()).toEqual([
      "gam",
      "gan",
      "geon",
      "gon",
      "jin",
      "li",
      "son",
      "tae",
    ]);
  });

  it("leaves unprefixed techniques at the raw family baseline", () => {
    // Straight-punch peak baseline from canonicalFamilyPose — no flavor delta.
    // The peak pelvis drives forward 5 cm (weight transfer into the strike)
    // with the hips turned — black-belt mechanics, not the old arm-only
    // 4 cm shuffle.
    const jab = pelvisAt("jab", "peak");
    expect(jab.x).toBeCloseTo(0, 6);
    expect(jab.y).toBeCloseTo(-0.03, 6);
    expect(jab.z).toBeCloseTo(0.05, 6);
  });

  it("adds each stance's signature offset on top of the authored punch pose", () => {
    // Punch techniques now author their own three-phase pelvis, so the stance
    // flavor is verified against the technique's *style* pose rather than a
    // shared "jab" baseline: clip pelvis = style pelvis + stance offset.
    const pairs: ReadonlyArray<readonly [string, string]> = [
      ["geon", "geon_heavenly_fist"],
      ["tae", "tae_flowing_strikes"],
      ["jin", "jin_lightning_flash"],
      ["son", "son_whirlwind_barrage"],
      ["gam", "gam_water_counter"],
      ["gan", "gan_counter_strike"],
      ["li", "li_temple_strike"],
    ];
    for (const [stance, technique] of pairs) {
      const style = getPunchStyle(technique);
      expect(style, `${technique} punch style`).toBeDefined();
      const authored =
        canonicalPunchStylePose(style!, "peak").pelvisOffset ?? [0, -0.03, 0];
      const delta = TRIGRAM_STANCE_PELVIS_OFFSET[stance];
      expect(delta, `table entry ${stance}`).toBeDefined();
      const pelvis = pelvisAt(technique, "peak");
      expect(pelvis.x, `${technique} dx`).toBeCloseTo(
        authored[0] + delta[0],
        6,
      );
      expect(pelvis.y, `${technique} dy`).toBeCloseTo(
        authored[1] + delta[1],
        6,
      );
      expect(pelvis.z, `${technique} dz`).toBeCloseTo(
        authored[2] + delta[2],
        6,
      );
    }
  });

  it("keeps every stance-resolved punch on its declared style", () => {
    // Regression guard for the style table: the technique IDs pinned above must
    // keep resolving to the same style, so a data edit cannot silently flatten
    // two stances back onto one pose.
    const expected: ReadonlyArray<readonly [string, string]> = [
      ["geon_heavenly_fist", "uppercut"],
      ["tae_flowing_strikes", "knife_hand"],
      ["jin_lightning_flash", "lead_straight"],
      ["son_whirlwind_barrage", "flurry"],
      ["gam_water_counter", "counter"],
      ["gan_counter_strike", "counter"],
      ["li_temple_strike", "backfist"],
    ];
    for (const [id, style] of expected) {
      expect(PUNCH_STYLE_BY_TECHNIQUE_ID[id], id).toBe(style);
    }
  });

  it("flavors the side-kick branch too (li drives forward into the lead)", () => {
    // li has no straight-punch technique (temple maps to the elbow family),
    // so pin its offset on the side/back kick branch instead: li_sidekick and
    // side_kick share the identical branch pose.
    expect(getCanonicalCombatFamily("li_sidekick")).toBe(
      getCanonicalCombatFamily("side_kick"),
    );
    const baseline = pelvisAt("side_kick", "peak");
    const pelvis = pelvisAt("li_sidekick", "peak");
    const delta = TRIGRAM_STANCE_PELVIS_OFFSET.li;
    expect(pelvis.x - baseline.x).toBeCloseTo(delta[0], 6);
    expect(pelvis.y - baseline.y).toBeCloseTo(delta[1], 6);
    expect(pelvis.z - baseline.z).toBeCloseTo(delta[2], 6);
  });

  it("flavors the sweep branch too (gon roots the reaping throw)", () => {
    expect(getCanonicalCombatFamily("gon_leg_sweep")).toBe(
      getCanonicalCombatFamily("sweep"),
    );
    const baseline = pelvisAt("sweep", "peak");
    const pelvis = pelvisAt("gon_leg_sweep", "peak");
    const delta = TRIGRAM_STANCE_PELVIS_OFFSET.gon;
    expect(pelvis.x - baseline.x).toBeCloseTo(delta[0], 6);
    expect(pelvis.y - baseline.y).toBeCloseTo(delta[1], 6);
    expect(pelvis.z - baseline.z).toBeCloseTo(delta[2], 6);
  });

  it("does not flavor DarkOps or generic AI techniques", () => {
    // darkops_/ai_ prefixes are deliberately absent from the flavor table,
    // so their pelvis must equal the raw family baseline of a same-branch
    // unprefixed clip. femoral_nerve_strike runs the low-kick branch with a
    // square hip, identical to plain low_kick apart from its own pose data —
    // the guard keyframe (t=0) is the clean comparison: both use the raw
    // canonical guard pelvis.
    const darkopsGuard = pelvisAt("darkops_femoral_nerve_strike", "guard");
    const lowKickGuard = pelvisAt("low_kick", "guard");
    expect(darkopsGuard.x).toBeCloseTo(lowKickGuard.x, 6);
    expect(darkopsGuard.y).toBeCloseTo(lowKickGuard.y, 6);
    expect(darkopsGuard.z).toBeCloseTo(lowKickGuard.z, 6);
  });
});

describe("canonical technique gaze spotting (시선 고정)", () => {
  it("keeps the guard head untouched at t=0", () => {
    expect(headYawAt("geon_roundhouse_kick", "guard")).toBeCloseTo(0.12, 6);
    expect(headYawAt("front_kick", "guard")).toBeCloseTo(0.12, 6);
  });

  it("whips the gaze past turned hips on rotational kicks", () => {
    for (const name of ["geon_roundhouse_kick", "li_sidekick"]) {
      const guard = headYawAt(name, "guard");
      const windup = headYawAt(name, "chamber");
      const peak = headYawAt(name, "peak");
      // The head counter-rotates the hip turn: its peak yaw runs against the
      // hips' turn direction, whichever leg the kick is driven by (a rear-leg
      // kick mirrors both the hips and the head). Peak must lead the windup and
      // the guard by a clear margin in that direction.
      const turn = Math.sign(pelvisYawAt(name, "peak"));
      expect(turn, `${name} hips turn`).not.toBe(0);
      expect(-turn * (peak - windup), `${name} spotting span`).toBeGreaterThan(0.15);
      expect(-turn * (peak - guard), `${name} peak vs guard`).toBeGreaterThan(0.1);
    }
  });

  it("keeps the head on the torso through a full spin instead of cranking the neck", () => {
    // The whole-body turn lives on the PELVIS (`bodyYaw`); the head must not
    // counter-rotate the spin, otherwise the neck would wind 200°+ and the
    // fighter would look backwards while spinning forwards.
    for (const name of ["tornado_kick", "jin_tornado_kick", "spinning_hook"]) {
      const clip = getClip(name);
      for (let index = 1; index < clip.keyframes.length - 1; index++) {
        const h = clip.keyframes[index].boneRotations.get(BoneName.HEAD);
        expect(
          Math.abs(h?.y ?? 0),
          `${name} head yaw at k${index}`,
        ).toBeLessThan(0.45);
      }
    }
  });
});

describe("canonical technique retract follow-through", () => {
  it("unwinds the hips toward guard instead of holding the peak", () => {
    const names = [
      // Rotational and linear kicks: peak yaw is squared off by ~half.
      // Spinning kicks are excluded — their body turn *continues* through the
      // retract (that is the spin) and is asserted separately.
      "geon_roundhouse_kick",
      "li_sidekick",
      "gon_leg_sweep",
      // Punches: the coil releases on the way back.
      "jab",
      "cross",
      "uppercut",
      // Elbow, knee, and block share the same three-phase contract.
      "geon_elbow_smash",
      "jin_knee_strike",
      "block",
    ];
    for (const name of names) {
      const peak = Math.abs(pelvisYawAt(name, "peak"));
      const retract = Math.abs(pelvisYawAt(name, "rechamber"));
      expect(peak, `${name} peak hip yaw`).toBeGreaterThanOrEqual(0.1);
      expect(retract, `${name} retract < peak`).toBeLessThan(peak);
      // Still mid-unwind (not snapped fully square) for rotational techniques.
      if (peak >= 0.5) {
        expect(retract, `${name} retract keeps some turn`).toBeGreaterThan(0.15);
      }
    }
  });

  it("returns the kicking leg toward the chamber on retract", () => {
    for (const name of ["geon_roundhouse_kick", "li_sidekick", "gon_leg_sweep"]) {
      const clip = getClip(name);
      const peak = clip.keyframes[roleIndex(name, "peak")].boneRotations.get(BoneName.FOOT_R);
      const retract = clip.keyframes[roleIndex(name, "rechamber")].boneRotations.get(BoneName.FOOT_R);
      expect(peak, `${name} peak FOOT_R`).toBeDefined();
      expect(retract, `${name} retract FOOT_R`).toBeDefined();
      const delta =
        Math.abs((retract!.x ?? 0) - (peak!.x ?? 0)) +
        Math.abs((retract!.y ?? 0) - (peak!.y ?? 0)) +
        Math.abs((retract!.z ?? 0) - (peak!.z ?? 0));
      expect(delta, `${name} leg return`).toBeGreaterThan(0.05);
    }
  });
});

describe("canonical aerial kicks (도약)", () => {
  const AERIAL = [
    "jumping_kick",
    "flying_kick",
    "jin_flying_sidekick",
    "jin_jumping_front_kick",
    "tornado_kick",
    "jin_tornado_kick",
  ];

  it("leaves the floor: crouch on windup, flight at peak, descent on retract", () => {
    for (const name of AERIAL) {
      const windup = pelvisAt(name, "chamber").y;
      const peak = pelvisAt(name, "peak").y;
      const retract = pelvisAt(name, "rechamber").y;
      expect(peak, `${name} flight height`).toBeGreaterThan(0.08);
      expect(peak - windup, `${name} rises from crouch`).toBeGreaterThan(0.15);
      expect(retract, `${name} descends from flight`).toBeLessThan(peak - 0.05);
    }
  });

  it("keeps grounded kicks on the floor", () => {
    for (const name of [
      "front_kick",
      "roundhouse_kick",
      "side_kick",
      "geon_axe_kick",
      "son_sweeping_low_kick",
      "li_sidekick",
    ]) {
      expect(
        pelvisAt(name, "peak").y,
        `${name} stays grounded`,
      ).toBeLessThanOrEqual(0.01);
    }
  });

  it("spins the tornado a real full turn instead of a wide roundhouse", () => {
    for (const name of ["tornado_kick", "jin_tornado_kick"]) {
      // The turn runs toward the back shoulder (the rear leg's side), which is
      // a negative yaw. Read the direction from the clip and check the turn
      // advances monotonically in that one direction.
      const dir = Math.sign(pelvisYawAt(name, "neutral") - pelvisYawAt(name, "guard"));
      expect(dir, `${name} turn direction`).toBe(-1);
      const windup = dir * pelvisYawAt(name, "chamber");
      const peak = dir * pelvisYawAt(name, "peak");
      const retract = dir * pelvisYawAt(name, "settle");
      const neutral = dir * pelvisYawAt(name, "neutral");
      // Continuous, monotonically increasing body yaw: the turn never unwinds
      // backwards, and the neutral frame finishes the revolution (2π ≡ 0).
      expect(windup, `${name} pre-coil`).toBeGreaterThan(0);
      expect(peak, `${name} peak turn`).toBeGreaterThan(windup + 1);
      expect(retract, `${name} retract keeps turning`).toBeGreaterThan(peak + 1);
      expect(
        dir * (pelvisYawAt(name, "neutral") - pelvisYawAt(name, "guard")),
        `${name} recovery completes the turn from guard`,
      ).toBeCloseTo(Math.PI * 2, 2);
      void neutral;
    }
  });

  it("pivots the support foot with the body during a spin", () => {
    // A spinning kick turns the planted foot with the fighter; the support
    // foot target is de-rotated into the spun body frame, so the boot ends up
    // on the opposite side of the body at the peak, not nailed to its start.
    for (const name of ["tornado_kick", "spinning_hook"]) {
      const clip = getClip(name);
      // The support is the front foot for a rear-leg kick.
      const bootAt = (role: KeyRole) =>
        clip.keyframes[roleIndex(name, role)].boneRotations.get(BoneName.FOOT_R)!;
      expect(bootAt("chamber"), `${name} support boot windup`).toBeDefined();
      const peak = bootAt("peak");
      expect(
        Math.abs(peak.y),
        `${name} support boot pivots`,
      ).toBeGreaterThan(0.6);
    }
  });
});

describe("canonical punch & elbow uniqueness (고유 기법)", () => {
  /** Peak-pose fingerprint: pelvis position + torso/head + striking-arm solves. */
  function peakFingerprint(name: string, clip: { keyframes: readonly unknown[] }) {
    const kf = clip.keyframes[peakIndexOf(name)] as {
      boneRotations: Map<BoneName, { x: number; y: number; z: number }>;
      bonePositions?: Map<BoneName, { x: number; y: number; z: number }>;
    };
    const parts: string[] = [];
    for (const bone of [
      BoneName.PELVIS,
      BoneName.SPINE_UPPER,
      BoneName.HEAD,
      BoneName.UPPER_ARM_R,
      BoneName.ELBOW_R,
      BoneName.UPPER_ARM_L,
      BoneName.ELBOW_L,
    ]) {
      const r = kf.boneRotations.get(bone);
      parts.push(
        r ? `${r.x.toFixed(3)},${r.y.toFixed(3)},${r.z.toFixed(3)}` : "-",
      );
    }
    const p = kf.bonePositions?.get(BoneName.PELVIS);
    parts.push(p ? `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}` : "-");
    return parts.join("|");
  }

  it("gives every canonical punch and elbow its own impact pose", () => {
    const canonicalNames = new Set([
      ...CANONICAL_COMBAT_ANIMATIONS.keys(),
      ...CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys(),
    ]);
    const seen = new Map<string, string>();
    const offenders: string[] = [];
    for (const [name, clip] of ALL_ANIMATIONS) {
      if (!canonicalNames.has(name)) continue;
      const family = getCanonicalCombatFamily(name);
      if (family !== "punch" && family !== "elbow") continue;
      const fp = peakFingerprint(name, clip);
      const prev = seen.get(fp);
      if (prev) offenders.push(`${prev} == ${name}`);
      else seen.set(fp, name);
    }
    expect(
      offenders,
      `duplicate impact poses:\n${offenders.join("\n")}`,
    ).toEqual([]);
    // 71 punch + 11 elbow canonical clips in the registry universe.
    expect(seen.size).toBeGreaterThanOrEqual(70); // runtime punch+elbow universe
  });

  it("gives every canonical hand strike its own windup, impact, and retract motion", () => {
    // Regression guard for the "every punch looks the same" defect: technique
    // clips are keyed per style and per technique, so no two hand strikes may
    // share a whole-clip motion fingerprint (all three pose keyframes).
    const handStrikeNames = [...CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys()].filter(
      (id) => getPunchStyle(id) !== undefined,
    );
    expect(handStrikeNames.length).toBeGreaterThanOrEqual(40);

    const fingerprints = new Map<string, string>();
    const collisions: string[] = [];
    for (const name of handStrikeNames) {
      const clip = getClip(name);
      const parts: string[] = [];
      for (const role of ["chamber", "peak", "settle"] as const) {
        const index = roleIndex(name, role);
        const kf = clip.keyframes[index] as {
          boneRotations: Map<BoneName, { x: number; y: number; z: number }>;
          leftHandPose?: string;
          rightHandPose?: string;
        };
        for (const bone of [
          BoneName.PELVIS,
          BoneName.SPINE_UPPER,
          BoneName.HEAD,
          BoneName.SHOULDER_L,
          BoneName.SHOULDER_R,
          BoneName.UPPER_ARM_L,
          BoneName.ELBOW_L,
          BoneName.UPPER_ARM_R,
          BoneName.ELBOW_R,
        ]) {
          const r = kf.boneRotations.get(bone);
          parts.push(
            r ? `${r.x.toFixed(4)},${r.y.toFixed(4)},${r.z.toFixed(4)}` : "-",
          );
        }
        parts.push(kf.leftHandPose ?? "-", kf.rightHandPose ?? "-");
      }
      const fp = parts.join("|");
      const prev = fingerprints.get(fp);
      if (prev) collisions.push(`${prev} == ${name}`);
      else fingerprints.set(fp, name);
    }
    expect(collisions, `duplicate hand-strike motions:\n${collisions.join("\n")}`).toEqual(
      [],
    );
  });

  it("reports a hand pose for every punch-family impact frame", () => {
    for (const [name, clip] of CANONICAL_TECHNIQUE_ID_ANIMATIONS) {
      const style = getPunchStyle(name);
      if (!style) continue;
      const peak = clip.keyframes[peakIndexOf(name)];
      expect(
        peak.rightHandPose ?? peak.leftHandPose,
        `${name} impact hand pose`,
      ).toBeDefined();
    }
  });

  it("keeps trigram-prefixed punch pelvises owned by the flavor table only", () => {
    // Signature entries must never fight TRIGRAM_STANCE_PELVIS_OFFSET.
    for (const [name, sig] of Object.entries(CANONICAL_STRIKE_SIGNATURES)) {
      if (/^(geon|tae|li|jin|son|gam|gan|gon)[_-]/.test(name)) {
        expect(sig.p, `${name} must not override flavor pelvis`).toBeUndefined();
      }
    }
  });
});

describe("canonical technique clip structure", () => {
  it("keeps eight staged keyframes with duration at the final frame", () => {
    for (const name of [
      "jab",
      "geon_roundhouse_kick",
      "geon_elbow_smash",
      "gan_counter_strike",
      "darkops_rear_choke",
    ]) {
      const clip = getClip(name);
      expect(clip.keyframes, `${name} keyframes`).toHaveLength(8);
      const times = clip.keyframes.map((kf) => kf.time);
      expect(times[0], `${name} starts at 0`).toBe(0);
      for (let i = 1; i < times.length; i++) {
        expect(times[i], `${name} time order at ${i}`).toBeGreaterThan(
          times[i - 1],
        );
      }
      expect(clip.duration, `${name} duration`).toBeCloseTo(times.at(-1)!, 6);
      expect(clip.loop, `${name} non-looping`).toBe(false);
    }
  });

  it("keeps every technique-id clip resolvable from both canonical maps", () => {
    for (const name of CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys()) {
      expect(ALL_ANIMATIONS.has(name), `${name} in ALL_ANIMATIONS`).toBe(true);
    }
  });
});
