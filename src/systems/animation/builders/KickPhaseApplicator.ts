/**
 * Kick/Knee Phase Application Utilities
 *
 * Applies kick and knee phases from `KICK_PHASES` / `KNEE_PHASES` to a
 * keyframe. Phases are authored for the RIGHT leg in rig-true signs
 * for the T-pose SkeletonRig (legs along -Y at rest):
 * - Hip flexion (thigh forward) is X-negative; knee flexion is
 *   X-positive; hip abduction is Z-positive for the right leg.
 * - Mirroring to the left leg negates Y and Z (sagittal mirror);
 *   flexion axes (X) keep their sign. Pelvis yaw/tilt and spine
 *   yaw/lean negate with the kicking leg.
 *
 * One applicator serves front/roundhouse/side/back/axe/low/push/
 * crescent/hook/spinning/tornado kicks and clinch knees: every phase
 * shares this shape, so the previous per-family applicators (which
 * duplicated the same bone writes with subtly different mirroring —
 * roundhouse ignored ankle/support, side-kick leaned the wrong way)
 * are folded into this single path. Rotation-only: phases never set
 * limb position offsets, which would stretch segments in FK playback.
 *
 * @module systems/animation/KickPhaseApplicator
 * @korean 발차기단계적용기
 */

import { BoneName } from "@/types/skeletal";
import type { KeyframeConfig } from "./KeyframeConfig";
import { KICK_PHASES, KNEE_PHASES } from "./MartialArtsConstants";

/**
 * Phase shape shared by all kick/knee phases (right-leg authored).
 * `pelvisY` overrides `pelvis[1]` when present.
 */
export interface KickPhase {
  readonly hip: readonly [number, number, number];
  readonly knee: readonly [number, number, number];
  readonly ankle?: readonly [number, number, number];
  readonly supportKnee?: readonly [number, number, number];
  readonly pelvis?: readonly [number, number, number];
  readonly pelvisY?: number;
  /** Relative upper-spine yaw (negative = into the turn for right leg). */
  readonly spineY?: number;
  /** Relative upper-spine lateral lean Z (positive = away from right leg). */
  readonly spineLean?: number;
}

/** Phase name keys */
export type KickPhaseName = keyof typeof KICK_PHASES;

/** Knee phase name keys */
export type KneePhaseName = keyof typeof KNEE_PHASES;

/** Kicking-leg side */
export type KickSide = "left" | "right";

type Vec3 = readonly [number, number, number];

/** Sagittal mirror for a left-side bone rotation: (x, -y, -z). */
function mirror(v: Vec3): Vec3 {
  return [v[0], -v[1], -v[2]];
}

/**
 * Apply a kick/knee phase to a KeyframeConfig (rotation-only).
 *
 * @param kf - KeyframeConfig to apply phase to
 * @param phase - Phase data (right-leg authored)
 * @param options - Side selection and foot-highlight anatomy option
 */
export function applyKickPhaseToConfig(
  kf: KeyframeConfig,
  phase: KickPhase,
  options: {
    readonly side?: KickSide;
    readonly highlightKickingFoot?: boolean;
  } = {},
): void {
  const { side = "right", highlightKickingFoot = false } = options;
  const isRight = side === "right";
  const m = (v: Vec3): Vec3 => (isRight ? v : mirror(v));

  const hipBone = isRight ? BoneName.HIP_R : BoneName.HIP_L;
  const kneeBone = isRight ? BoneName.KNEE_R : BoneName.KNEE_L;
  const footBone = isRight ? BoneName.FOOT_R : BoneName.FOOT_L;
  const supportKneeBone = isRight ? BoneName.KNEE_L : BoneName.KNEE_R;

  const [hx, hy, hz] = m(phase.hip);
  kf.rotate(hipBone, hx, hy, hz);
  const [kx, ky, kz] = m(phase.knee);
  kf.rotate(kneeBone, kx, ky, kz);

  if (phase.supportKnee) {
    const [x, y, z] = m(phase.supportKnee);
    kf.rotate(supportKneeBone, x, y, z);
  }

  if (phase.pelvis) {
    const pelvisYRaw =
      typeof phase.pelvisY === "number" ? phase.pelvisY : phase.pelvis[1];
    const [px, , pz] = m([phase.pelvis[0], pelvisYRaw, phase.pelvis[2]]);
    kf.rotate(BoneName.PELVIS, px, pelvisYRaw * (isRight ? 1 : -1), pz);
  }

  if (phase.ankle) {
    const [ax, ay, az] = m(phase.ankle);
    kf.rotate(footBone, ax, ay, az);
  }

  // Relative spine contribution only — the pelvis carries the turn.
  // Keeping spine Y/lean small and relative is what stops the old
  // pelvis+spine corkscrew (near-full turns stacked on every bone).
  if (phase.spineY !== undefined || phase.spineLean !== undefined) {
    const flip = isRight ? 1 : -1;
    kf.rotate(
      BoneName.SPINE_UPPER,
      0,
      (phase.spineY ?? 0) * flip,
      (phase.spineLean ?? 0) * flip,
    );
  }

  if (highlightKickingFoot) {
    kf.setFootHighlight(side, true);
  }
}

/** Get a kick phase by name. */
export function getKickPhase(phaseName: KickPhaseName): KickPhase {
  return KICK_PHASES[phaseName];
}

/** Get a knee phase by name. */
export function getKneePhase(phaseName: KneePhaseName): KickPhase {
  return KNEE_PHASES[phaseName];
}
