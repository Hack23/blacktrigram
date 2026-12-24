/**
 * Canonical style coverage & distinctness (유형 적용 검증).
 *
 * The audit that motivated this suite found 167 canonical clips collapsed into
 * 37 duplicate groups: every grapple rendered one pose, every throw another, the
 * blocks and parries only two, and 38 keys fell through to a generic straight
 * punch. These tests pin the fix:
 *
 *  1. every canonical clip resolves a style inside its own biomechanical family;
 *  2. two clips may only be frame-identical when they resolve the *same* style
 *     (that is genuine aliasing, e.g. `knee_kick` == `knee_strike`);
 *  3. each style animates three genuinely different poses, and the impact pose
 *     differs from the canonical guard;
 *  4. the per-discipline style counts stay pinned so a new technique cannot
 *     silently reuse an existing style.
 */

import { describe, expect, it } from "vitest";
import { DEFENSE_STYLES, getDefenseStyle } from "../../../data/defenseStyles";
import { ELBOW_STYLES, getElbowStyle } from "../../../data/elbowStyles";
import { GRAPPLE_STYLES, getGrappleStyle } from "../../../data/grappleStyles";
import { KICK_STYLES, getKickStyle } from "../../../data/kickStyles";
import { PUNCH_STYLE_INFO, getPunchStyle } from "../../../data/punchStyles";
import { THROW_STYLES, getThrowStyle } from "../../../data/throwStyles";
import { BoneName } from "../../../types/skeletal";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  DEFENSE_STYLE_MECHANICS,
  ELBOW_STYLE_MECHANICS,
  GRAPPLE_STYLE_MECHANICS,
  THROW_STYLE_MECHANICS,
  canonicalKickStylePose,
  canonicalPunchStylePose,
  getCanonicalCombatFamily,
} from "./StanceAttackAnimations";

type Family = ReturnType<typeof getCanonicalCombatFamily>;

/** Style id a canonical clip renders through, resolved per family. */
function styleOf(name: string): string | null {
  const family = getCanonicalCombatFamily(name);
  switch (family) {
    case "kick":
    case "low_kick":
    case "knee":
      return getKickStyle(name);
    case "punch":
    case "pressure":
      return getPunchStyle(name) ?? null;
    case "elbow":
      return getElbowStyle(name);
    case "grapple":
      return getGrappleStyle(name);
    case "throw":
      return getThrowStyle(name);
    case "block":
    case "parry":
      return getDefenseStyle(name);
    default:
      return null;
  }
}

const ALL_CANONICAL_CLIPS: readonly (readonly [string, { keyframes: readonly { boneRotations: Map<string, { x: number; y: number; z: number }>; bonePositions?: Map<string, { x: number; y: number; z: number }> }[] }])[] = [
  ...CANONICAL_COMBAT_ANIMATIONS,
  ...CANONICAL_TECHNIQUE_ID_ANIMATIONS,
];

const FINGERPRINT_BONES = [
  BoneName.PELVIS,
  BoneName.SPINE_UPPER,
  BoneName.HAND_L,
  BoneName.HAND_R,
  BoneName.ELBOW_L,
  BoneName.ELBOW_R,
  BoneName.FOOT_L,
  BoneName.FOOT_R,
];

/** Full-clip fingerprint: every striking limb through generational . */
function fingerprint(clip: (typeof ALL_CANONICAL_CLIPS)[number][1]): string {
  const parts: string[] = [];
  for (const index of [1, 2, 3]) {
    const frame = clip.keyframes[index];
    for (const bone of FINGERPRINT_BONES) {
      const rot = frame.boneRotations.get(bone);
      parts.push(
        rot
          ? `${rot.x.toFixed(3)},${rot.y.toFixed(3)},${rot.z.toFixed(3)}`
          : "-",
      );
    }
    const pelvis = frame.bonePositions?.get(BoneName.PELVIS);
    parts.push(pelvis ? `${pelvis.y.toFixed(3)}` : "-");
  }
  return parts.join("|");
}

/** Every styled family a canonical clip can belong to. */
const STYLED_FAMILIES: readonly Family[] = [
  "punch",
  "pressure",
  "elbow",
  "kick",
  "low_kick",
  "knee",
  "throw",
  "grapple",
  "block",
  "parry",
];

describe("canonical style coverage (유형 적용)", () => {
  it("renders every canonical clip through an authored style", () => {
    const unstyled = [...new Set(ALL_CANONICAL_CLIPS.map(([name]) => name))]
      .filter((name) => STYLED_FAMILIES.includes(getCanonicalCombatFamily(name)))
      .filter((name) => styleOf(name) === null)
      .sort();
    expect(unstyled).toEqual([]);
  });

  it("resolves each style through its own family's table", () => {
    for (const name of CANONICAL_COMBAT_ANIMATIONS.keys()) {
      const family = getCanonicalCombatFamily(name);
      const style = styleOf(name);
      expect(style, `${name} (${family})`).not.toBeNull();
      if (family === "kick" || family === "low_kick" || family === "knee") {
        expect(KICK_STYLES).toContain(style as never);
      } else if (family === "punch" || family === "pressure") {
        expect(Object.keys(PUNCH_STYLE_INFO)).toContain(style);
      } else if (family === "elbow") {
        expect(ELBOW_STYLES).toContain(style as never);
      } else if (family === "grapple") {
        expect(GRAPPLE_STYLES).toContain(style as never);
      } else if (family === "throw") {
        expect(THROW_STYLES).toContain(style as never);
      } else if (family === "block" || family === "parry") {
        expect(DEFENSE_STYLES).toContain(style as never);
      }
    }
  });

  it("never collapses two different styles into one identical clip", () => {
    const groups = new Map<string, string[]>();
    for (const [name, clip] of ALL_CANONICAL_CLIPS) {
      const key = fingerprint(clip);
      const list = groups.get(key);
      if (list) list.push(name);
      else groups.set(key, [name]);
    }
    const collisions: string[] = [];
    for (const names of groups.values()) {
      if (names.length < 2) continue;
      const styles = new Set(names.map((name) => styleOf(name)));
      if (styles.size > 1) {
        collisions.push(`${[...styles].join(" ≠ ")}: ${names.join(" == ")}`);
      }
    }
    expect(collisions).toEqual([]);
  });

  it("pins the number of styles authored per discipline", () => {
    expect(KICK_STYLES).toHaveLength(25);
    expect(Object.keys(PUNCH_STYLE_INFO)).toHaveLength(16);
    expect(ELBOW_STYLES).toHaveLength(5);
    expect(GRAPPLE_STYLES).toHaveLength(12);
    expect(THROW_STYLES).toHaveLength(6);
    expect(DEFENSE_STYLES).toHaveLength(6);
  });
});

describe("style mechanics (유형 역학)", () => {
  const TABLES = [
    {
      name: "grapple",
      styles: GRAPPLE_STYLES,
      table: GRAPPLE_STYLE_MECHANICS,
    },
    { name: "throw", styles: THROW_STYLES, table: THROW_STYLE_MECHANICS },
    { name: "defence", styles: DEFENSE_STYLES, table: DEFENSE_STYLE_MECHANICS },
    { name: "elbow", styles: ELBOW_STYLES, table: ELBOW_STYLE_MECHANICS },
  ] as const;

  it.each(TABLES)("$name authors three distinct phases per style", ({ styles, table }) => {
    for (const style of styles) {
      const mechanics = table[style as never] as Readonly<
        Record<"windup" | "peak" | "retract", unknown>
      >;
      const phases = (["windup", "peak", "retract"] as const).map((phase) =>
        JSON.stringify(mechanics[phase]),
      );
      expect(new Set(phases).size, `${style} phases`).toBe(3);
      expect(JSON.stringify(mechanics.peak)).not.toBe(
        JSON.stringify(mechanics.windup),
      );
    }
  });

  it("keeps every style's impact pose visually distinct", () => {
    const poses = new Map<string, string>();
    const push = (label: string, pose: unknown) => {
      const key = JSON.stringify(pose);
      const clash = poses.get(key);
      expect(clash, `${label} duplicates ${clash}`).toBeUndefined();
      poses.set(key, label);
    };
    for (const style of GRAPPLE_STYLES) {
      push(`grapple:${style}`, GRAPPLE_STYLE_MECHANICS[style].peak);
    }
    for (const style of THROW_STYLES) {
      push(`throw:${style}`, THROW_STYLE_MECHANICS[style].peak);
    }
    for (const style of DEFENSE_STYLES) {
      push(`defence:${style}`, DEFENSE_STYLE_MECHANICS[style].peak);
    }
    for (const style of ELBOW_STYLES) {
      push(`elbow:${style}`, ELBOW_STYLE_MECHANICS[style].peak);
    }
    for (const style of KICK_STYLES) {
      push(`kick:${style}`, canonicalKickStylePose(style, "peak"));
    }
  });

  it.each(TABLES)("$name peak differs from the canonical guard", ({ styles, table }) => {
    for (const style of styles) {
      const peak = (table[style as never] as Record<string, unknown>).peak;
      expect(JSON.stringify(peak)).not.toBe("{}");
      const keys = Object.keys(peak as Record<string, unknown>);
      expect(keys.length, `${style} authored fields`).toBeGreaterThan(1);
    }
  });

  it("keeps authored punch peaks distinct from each other", () => {
    const punches = Object.keys(PUNCH_STYLE_INFO) as (keyof typeof PUNCH_STYLE_INFO)[];
    const seen = new Set<string>();
    for (const style of punches) {
      const pose = canonicalPunchStylePose(style, "peak");
      seen.add(JSON.stringify([pose.rightHand, pose.leftHand, pose.pelvisRot]));
    }
    expect(seen.size).toBe(punches.length);
  });
});
