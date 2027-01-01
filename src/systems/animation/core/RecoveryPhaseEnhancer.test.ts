/**
 * Unit tests for RecoveryPhaseEnhancer (validateRecoveryPhase)
 *
 * Pins the recovery-phase contract: 150–250ms from peak to final keyframe,
 * ease-out/ease-in finish, and return to the authored guard or a neutral
 * pose (including a whole-turn pelvis yaw). Peak location comes from
 * declared hit timing when available, with a legacy third-to-last fallback.
 */

import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { validateRecoveryPhase } from "./RecoveryPhaseEnhancer";
import type {
  AnimationKeyframe,
  SkeletalAnimation,
} from "@/types/skeletal";

const PELVIS = "pelvis";
const CHEST = "chest";

type Rot = { x: number; y: number; z: number };

function keyframe(
  time: number,
  rotations: Record<string, Rot> = {},
  options: {
    easing?: AnimationKeyframe["easing"];
    positions?: Record<string, { x: number; y: number; z: number }>;
  } = {}
): AnimationKeyframe {
  return {
    time,
    boneRotations: new Map(
      Object.entries(rotations).map(([bone, r]) => [bone, new THREE.Euler(r.x, r.y, r.z)])
    ),
    bonePositions: new Map(
      Object.entries(options.positions ?? {}).map(
        ([bone, p]) => [bone, new THREE.Vector3(p.x, p.y, p.z)]
      )
    ),
    ...(options.easing !== undefined ? { easing: options.easing } : {}),
  };
}

function animation(
  name: string,
  keyframes: AnimationKeyframe[]
): SkeletalAnimation {
  return {
    name,
    koreanName: name,
    keyframes,
    duration: keyframes[keyframes.length - 1]?.time ?? 0,
    loop: false,
    type: "attack",
  };
}

/**
 * Legacy clip (unknown name): peak is the third-to-last keyframe, so a
 * 5-key clip peaking at 0.20s and ending at 0.40s recovers in 200ms.
 */
function legacyClip(
  overrides: {
    name?: string;
    times?: number[];
    firstRot?: Rot;
    lastRot?: Rot;
    /** Omit (undefined) for the ease-out default; pass null for no easing. */
    lastEasing?: AnimationKeyframe["easing"] | null;
    firstPositions?: Record<string, { x: number; y: number; z: number }>;
    lastPositions?: Record<string, { x: number; y: number; z: number }>;
    extraLastBone?: boolean;
  } = {}
): SkeletalAnimation {
  const times = overrides.times ?? [0, 0.1, 0.2, 0.3, 0.4];
  const firstRot = overrides.firstRot ?? { x: 0.4, y: 0, z: 0 };
  const lastRot = overrides.lastRot ?? { x: 0, y: 0, z: 0 };
  return animation(
    overrides.name ?? "legacy_unknown_clip",
    times.map((time, i) => {
      const isFirst = i === 0;
      const isLast = i === times.length - 1;
      const rotations: Record<string, Rot> = {
        [PELVIS]: isLast ? lastRot : isFirst ? firstRot : { x: 0.9, y: 0, z: 0 },
      };
      if (isLast && overrides.extraLastBone) {
        rotations[CHEST] = { x: 0, y: 0, z: 0 };
      }
      return keyframe(time, rotations, {
        easing: isLast
          ? overrides.lastEasing === null
            ? undefined
            : (overrides.lastEasing ?? "ease-out")
          : "linear",
        positions: isFirst ? overrides.firstPositions : isLast ? overrides.lastPositions : undefined,
      });
    })
  );
}

describe("validateRecoveryPhase", () => {
  describe("keyframe-count gate", () => {
    it("rejects animations with fewer than 3 keyframes without measuring recovery", () => {
      const clip = animation("legacy_unknown_clip", [
        keyframe(0, { [PELVIS]: { x: 0, y: 0, z: 0 } }),
        keyframe(0.2, { [PELVIS]: { x: 0, y: 0, z: 0 } }, { easing: "ease-out" }),
      ]);

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(false);
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0]).toContain("fewer than 3 keyframes");
      expect(result.recoveryDuration).toBe(0);
      expect(result.recoveryKeyframes).toBe(0);
    });

    it("accepts a minimal 3-keyframe clip measured from the first key", () => {
      // Legacy fallback peak = third-to-last = first keyframe.
      const clip = legacyClip({ times: [0, 0.1, 0.2] });

      const result = validateRecoveryPhase(clip);

      expect(result.recoveryDuration).toBeCloseTo(200, 10);
      expect(result.recoveryKeyframes).toBe(2);
      expect(result.isValid).toBe(true);
    });
  });

  describe("recovery duration band (150–250ms, legacy fallback peak)", () => {
    it("accepts the canonical 200ms recovery with 2 recovery keyframes", () => {
      const result = validateRecoveryPhase(legacyClip());

      expect(result.recoveryDuration).toBeCloseTo(200, 10);
      expect(result.recoveryKeyframes).toBe(2);
      expect(result.isValid).toBe(true);
      expect(result.issues).toEqual([]);
    });

    it("rejects recoveries shorter than 150ms", () => {
      const result = validateRecoveryPhase(
        legacyClip({ times: [0, 0.1, 0.2, 0.25, 0.3] })
      );

      expect(result.recoveryDuration).toBeCloseTo(100, 10);
      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("too short");
      expect(result.issues.join(" ")).toContain("150ms");
    });

    it("rejects recoveries longer than 250ms", () => {
      const result = validateRecoveryPhase(
        legacyClip({ times: [0, 0.1, 0.2, 0.35, 0.5] })
      );

      expect(result.recoveryDuration).toBeCloseTo(300, 10);
      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("too long");
      expect(result.issues.join(" ")).toContain("250ms");
    });

    it.each([
      { times: [0, 0.1, 0.175, 0.25], expectedMs: 150 }, // peak idx1 at 0.10
      { times: [0, 0.1, 0.225, 0.35], expectedMs: 250 },
    ])(
      "accepts a recovery of exactly $expectedMs ms (band edges inclusive)",
      ({ times, expectedMs }) => {
        const result = validateRecoveryPhase(legacyClip({ times }));

        expect(result.recoveryDuration).toBeCloseTo(expectedMs, 5);
        expect(result.isValid).toBe(true);
      }
    );
  });

  describe("peak located by declared hit timing", () => {
    // Jab peakTime = 0.15s; with keys at 0/0.15/0.20/0.27/0.35 the timed
    // peak (index 1) yields 200ms over 3 recovery keys, whereas the legacy
    // fallback (index 2, 0.20s) would yield 150ms over 2 keys.
    const timedClip = (name: string) =>
      animation(name, [
        keyframe(0, { [PELVIS]: { x: 0.4, y: 0, z: 0 } }),
        keyframe(0.15, { [PELVIS]: { x: 0.9, y: 0, z: 0 } }),
        keyframe(0.2, { [PELVIS]: { x: 0.5, y: 0, z: 0 } }),
        keyframe(0.27, { [PELVIS]: { x: 0.2, y: 0, z: 0 } }),
        keyframe(0.35, { [PELVIS]: { x: 0, y: 0, z: 0 } }, { easing: "ease-out" }),
      ]);

    it("uses the animation-type timing when the name is an AnimationType", () => {
      const result = validateRecoveryPhase(timedClip("jab"));

      expect(result.recoveryDuration).toBeCloseTo(200, 10);
      expect(result.recoveryKeyframes).toBe(3);
      expect(result.isValid).toBe(true);
    });

    it("resolves timing through the technique mapping for technique-named clips", () => {
      // jin_lightning_flash maps to AnimationType.JAB (peak 0.15s).
      const result = validateRecoveryPhase(timedClip("jin_lightning_flash"));

      expect(result.recoveryDuration).toBeCloseTo(200, 10);
      expect(result.recoveryKeyframes).toBe(3);
      expect(result.isValid).toBe(true);
    });
  });

  describe("final-keyframe easing", () => {
    it.each(["linear", "ease-in-out"] as const)(
      "rejects a %s finish",
      (easing) => {
        const result = validateRecoveryPhase(legacyClip({ lastEasing: easing }));

        expect(result.isValid).toBe(false);
        expect(result.issues.join(" ")).toContain("ease-out or ease-in");
        expect(result.issues.join(" ")).toContain(easing);
      }
    );

    it("rejects a missing finish easing", () => {
      const result = validateRecoveryPhase(legacyClip({ lastEasing: null }));

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("ease-out or ease-in");
    });

    it("accepts an ease-in finish", () => {
      const result = validateRecoveryPhase(legacyClip({ lastEasing: "ease-in" }));

      expect(result.isValid).toBe(true);
    });
  });

  describe("return to guard or neutral", () => {
    it("accepts returning to the authored (non-neutral) guard pose", () => {
      const guard = { x: 0.3, y: -0.2, z: 0.1 };
      const clip = legacyClip({
        firstRot: guard,
        lastRot: guard,
        firstPositions: { [PELVIS]: { x: 0, y: 1, z: 0 } },
        lastPositions: { [PELVIS]: { x: 0, y: 1, z: 0 } },
      });

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(true);
      expect(result.issues).toEqual([]);
    });

    it("treats a full 2π pelvis yaw as the same guard orientation", () => {
      const clip = legacyClip({
        firstRot: { x: 0, y: 2 * Math.PI, z: 0 },
        lastRot: { x: 0, y: 0, z: 0 },
      });

      // 0 vs 2π yaw are the same quaternion orientation, and the size/
      // position maps match, so this validates via the guard path.
      expect(validateRecoveryPhase(clip).isValid).toBe(true);
    });

    it("rejects a final pose that neither matches the guard nor is neutral", () => {
      const result = validateRecoveryPhase(
        legacyClip({ firstRot: { x: 0, y: 0, z: 0 }, lastRot: { x: 0.5, y: 0, z: 0 } })
      );

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("rejects when a first-keyframe bone is missing from the final keyframe", () => {
      const clip = animation("legacy_unknown_clip", [
        keyframe(0, { [PELVIS]: { x: 0.3, y: 0, z: 0 }, [CHEST]: { x: 0.1, y: 0, z: 0 } }),
        keyframe(0.1, { [PELVIS]: { x: 0.9, y: 0, z: 0 } }),
        keyframe(0.2, { [PELVIS]: { x: 0.9, y: 0, z: 0 } }),
        keyframe(0.3, { [PELVIS]: { x: 0.3, y: 0, z: 0 } }),
        keyframe(0.4, { [PELVIS]: { x: 0.3, y: 0, z: 0 } }, { easing: "ease-out" }),
      ]);

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("rejects when final bone positions moved away from the guard", () => {
      const clip = legacyClip({
        firstRot: { x: 0.3, y: 0, z: 0 },
        lastRot: { x: 0.3, y: 0, z: 0 },
        firstPositions: { [PELVIS]: { x: 0, y: 1, z: 0 } },
        lastPositions: { [PELVIS]: { x: 0.5, y: 1, z: 0 } },
      });

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("rejects when the final keyframe renamed a bone (same count, missing name)", () => {
      const clip = animation("legacy_unknown_clip", [
        keyframe(0, { [PELVIS]: { x: 0.3, y: 0, z: 0 }, [CHEST]: { x: 0.1, y: 0, z: 0 } }),
        keyframe(0.1, { [PELVIS]: { x: 0.9, y: 0, z: 0 } }),
        keyframe(0.2, { [PELVIS]: { x: 0.9, y: 0, z: 0 } }),
        keyframe(0.3, { [PELVIS]: { x: 0.3, y: 0, z: 0 } }),
        keyframe(0.4, { [PELVIS]: { x: 0.3, y: 0, z: 0 }, spine: { x: 0.1, y: 0, z: 0 } }, { easing: "ease-out" }),
      ]);

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("rejects when a guard bone position is absent from the final keyframe", () => {
      const clip = legacyClip({
        firstRot: { x: 0.3, y: 0, z: 0 },
        lastRot: { x: 0.3, y: 0, z: 0 },
        firstPositions: { [PELVIS]: { x: 0, y: 1, z: 0 } },
        lastPositions: { [CHEST]: { x: 0, y: 1, z: 0 } },
      });

      const result = validateRecoveryPhase(clip);

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("rejects a final pose tilted only on z (non-neutral roll)", () => {
      const result = validateRecoveryPhase(
        legacyClip({ firstRot: { x: 0, y: 0, z: 0 }, lastRot: { x: 0, y: 0, z: 0.5 } })
      );

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });

    it("accepts a whole-turn pelvis yaw via the neutral path when bone counts differ", () => {
      // Guard comparison is skipped (size mismatch); the pelvis 2π yaw is
      // accepted as neutral by the legacy rule.
      const result = validateRecoveryPhase(
        legacyClip({ lastRot: { x: 0, y: 2 * Math.PI, z: 0 }, extraLastBone: true })
      );

      expect(result.isValid).toBe(true);
    });

    it("rejects a pelvis yaw beyond the whole-turn tolerance", () => {
      const result = validateRecoveryPhase(
        legacyClip({ lastRot: { x: 0, y: 2 * Math.PI + 0.1, z: 0 }, extraLastBone: true })
      );

      expect(result.isValid).toBe(false);
      expect(result.issues.join(" ")).toContain("return to the authored guard or neutral");
    });
  });
});
