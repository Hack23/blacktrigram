/**
 * ☰ Geon (건) - Heaven Stance Animations
 *
 * Taekwondo power-stance clips: idle in a narrow walking guard (ap-seogi
 * flavor), advances, and the seven technique strikes. Every keyframe is
 * authored as fighter-local hand/foot goals and solved through the shared IK
 * foundation (`canonicalPoseToKeyframe`), so the feet plant on the ground,
 * the hands guard the chin, and a raised leg stays straight instead of
 * folding into a knee raise. Times, loops and Korean naming are unchanged
 * from the previous hand-authored Euler catalog; pose goals were re-derived
 * against the rig's FK (see GeonTechniqueVisuals.test for measured peaks).
 *
 * Note: CombatScreen3D/TrainingScreen3D play the canonical technique-ID
 * clips from StanceAttackAnimations (which win in ALL_ANIMATIONS); these
 * stance/movement clips and the legacy technique clips remain the fallback
 * layer and the source for stance idle/movement playback.
 *
 * 건괘 - 하늘: 태권도 자세 애니메이션
 *
 * @module systems/animation/catalogs/GeonStanceAnimations
 * @korean 건자세애니메이션
 */

import type { AnimationKeyframe, SkeletalAnimation } from "@/types/skeletal";
import {
  canonicalPoseToKeyframe,
  type CanonicalPose,
} from "../builders/SkeletonRig";

const GEON_GUARD: CanonicalPose = {
  pelvisOffset: [0, -0.03, 0],
  pelvisRot: [0.08, 0.22, 0],
  leftFoot: [-0.22, 0.046, 0.15],
  rightFoot: [0.23, 0.046, -0.15],
  leftFootYaw: 0.1,
  rightFootYaw: -0.12,
  leftHand: [-0.14, 1.42, 0.38],
  rightHand: [0.14, 1.45, 0.32],
  leftHandPose: "fist",
  rightHandPose: "fist",
};

function clip(
  name: string,
  koreanName: string,
  duration: number,
  poses: readonly (readonly [number, CanonicalPose, AnimationKeyframe["easing"]])[],
  type: SkeletalAnimation["type"] = "attack",
  loop = false,
): SkeletalAnimation {
  return {
    name,
    koreanName,
    duration,
    loop,
    type,
    keyframes: poses.map(([time, pose, easing]) =>
      canonicalPoseToKeyframe(time, pose, easing),
    ),
  };
}

/**
 * Geon idle: narrow walking guard, weight slightly forward, southpaws'
 * left lead. Feet staggered on the ground, fists at chin height, elbows
 * tucked — a generated breathing loop (AnimationBuilders), not hand Euler
 * angles that raised the hands above the head.
 *
 * 건괘 기본자세 - 높은 무게중심 앞발
 */
export const GEON_IDLE_ANIMATION: SkeletalAnimation = clip(
  "geon_idle_breathing",
  "건괘 호흡 자세",
  2.5,
  [
    [0, GEON_GUARD, undefined],
    [
      0.625,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.015, 0],
        spineUpperRot: [-0.02, 0.08, 0],
        rightHand: [0.14, 1.46, 0.33],
        leftHand: [-0.14, 1.43, 0.39],
      },
      "ease-in-out",
    ],
    [1.25, GEON_GUARD, "ease-in-out"],
    [
      1.875,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.045, 0],
        rightHand: [0.14, 1.44, 0.31],
        leftHand: [-0.14, 1.41, 0.37],
      },
      "ease-in-out",
    ],
    [2.5, GEON_GUARD, "ease-in-out"],
  ],
  "idle",
  true,
);
export const GEON_IDLE_BREATHING = GEON_IDLE_ANIMATION;

/**
 * Geon stance advance: one step forward, guard held throughout.
 *
 * 건괘 전진 보법
 */
const GEON_ADVANCE_ANIMATION: SkeletalAnimation = clip(
  "geon_forward_advance",
  "천둥 전진",
  0.667,
  [
    [0, GEON_GUARD, undefined],
    [
      0.333,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.05, 0.1],
        rightFoot: [0.23, 0.046, 0.15],
      },
      "ease-in-out",
    ],
    [
      0.667,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.03, 0.2],
        leftFoot: [-0.22, 0.046, 0.35],
        rightFoot: [0.23, 0.046, 0.05],
      },
      "ease-in-out",
    ],
  ],
  "movement",
);

/**
 * Geon diagonal step: forward-left entry on the same axis as an advancing
 * left lead.
 *
 * 건괘 대각선 보법
 */
const GEON_DIAGONAL_ANIMATION: SkeletalAnimation = clip(
  "geon_diagonal_power_step",
  "대각선 강타보",
  0.778,
  [
    [0, GEON_GUARD, undefined],
    [
      0.389,
      {
        ...GEON_GUARD,
        pelvisOffset: [-0.08, -0.05, 0.08],
        pelvisRot: [0.08, 0.32, 0],
        leftFoot: [-0.3, 0.046, 0.23],
      },
      "ease-in-out",
    ],
    [
      0.778,
      {
        ...GEON_GUARD,
        pelvisOffset: [-0.15, -0.03, 0.15],
        pelvisRot: [0.08, 0.22, 0],
        leftFoot: [-0.37, 0.046, 0.3],
      },
      "ease-in-out",
    ],
  ],
);


/**
 * 천권 (Heavenly Fist) — rising uppercut to the jaw line. The old FK clip
 * raised both hands symmetrically sideways (the "both arms up" dab).
 *
 * 올려지르기 - 아래에서 위로 치올리는 주먹
 */
export const GEON_HEAVENLY_FIST_ANIMATION = clip(
  "geon_heavenly_fist",
  "천권",
  1.2,
  [
    [0, GEON_GUARD, undefined],
    [
      0.3,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.28, 0.01],
        spineUpperRot: [-0.14, 0.1, 0],
        rightHand: [0.14, 1.18, 0.3],
        rightElbowPole: [0.35, -1, 0.1],
      },
      "ease-in-out",
    ],
    [
      0.5,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.06, 0.1],
        spineUpperRot: [0.1, -0.14, 0],
        rightHand: [0.05, 1.52, 0.84],
        rightElbowPole: [0.35, -1, 0.25],
      },
      "ease-in",
    ],
    [
      0.75,
      {
        ...GEON_GUARD,
        rightHand: [0.18, 1.42, 0.4],
        rightElbowPole: [0.4, -0.6, 0.4],
      },
      "ease-out",
    ],
    [1.2, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 천둥벽력 (Thunder Hammer) — overhead downward hammer fist to the crown.
 * The old FK clip struck backward (−Z): the opposite of its declared target.
 *
 * 머리 위에서 아래로 내리치는 해머 주먹
 */
const GEON_OVERHEAD_HAMMER_ANIMATION = clip(
  "geon_overhead_hammer",
  "천둥 망치타",
  1.2,
  [
    [0, GEON_GUARD, undefined],
    [
      0.35,
      {
        ...GEON_GUARD,
        spineUpperRot: [-0.14, -0.04, 0],
        rightHand: [0.2, 1.86, 0.42],
        rightElbowPole: [0.3, -0.5, -0.6],
      },
      "ease-in-out",
    ],
    [
      0.55,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.06, 0.1],
        spineUpperRot: [0.22, -0.08, 0],
        rightHand: [0.02, 1.66, 0.78],
        rightElbowPole: [0.35, -0.5, 0.1],
      },
      "ease-in",
    ],
    [
      0.8,
      { ...GEON_GUARD, rightHand: [0.2, 1.4, 0.4] },
      "ease-out",
    ],
    [1.2, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 앞차기 (Front Kick) — chambered snap kick to the solar plexus, ball of
 * the foot. The old clip kicked backward underground.
 *
 * 무릎을 들어 올려 정강이를 펴는 스냅 킥
 */
export const GEON_FRONTAL_KICK_ANIMATION = clip(
  "geon_frontal_kick",
  "앞차기",
  0.9,
  [
    [0, GEON_GUARD, undefined],
    [
      0.3,
      {
        ...GEON_GUARD,
        rightFoot: [0.1, 0.88, 0.5],
        rightFootYaw: 0.1,
      },
      "ease-in-out",
    ],
    [
      0.5,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.04, 0.06],
        pelvisRot: [0.06, -0.18, 0],
        rightFoot: [0.07, 1.2, 1.02],
        rightLegPole: [0.1, 0.45, 1],
        rightFootYaw: 0,
      },
      "ease-in",
    ],
    [
      0.7,
      {
        ...GEON_GUARD,
        rightFoot: [0.1, 0.7, 0.45],
        rightFootYaw: 0.1,
      },
      "ease-out",
    ],
    [0.9, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 돌려차기 (Roundhouse Kick) — pivot kick, instep to the ribs. No
 * 180° spin: support foot pivots ~45°, hips open, heel swings level.
 *
 * 지지발 축 회전 미들 킥
 */
const GEON_ROUNDHOUSE_KICK_ANIMATION = clip(
  "geon_roundhouse_kick",
  "돌려차기",
  1.1,
  [
    [0, GEON_GUARD, undefined],
    [
      0.35,
      {
        ...GEON_GUARD,
        pelvisRot: [0.08, 0.55, 0],
        rightFoot: [0.24, 0.7, 0.35],
        rightLegPole: [0, 1, 0.3],
        rightFootYaw: 0.5,
        leftFootYaw: 0.3,
        bodyYaw: 0.45,
      },
      "ease-in-out",
    ],
    [
      0.55,
      {
        ...GEON_GUARD,
        // Keep the whip reachable through hip drive rather than stretching
        // the foot goal beyond the fighter's root-reach contract.
        pelvisOffset: [0, -0.04, -0.3],
        pelvisRot: [-0.02, -0.55, 0.05],
        bodyYaw: -0.55,
        rightFoot: [-0.05, 1.27, 0.87],
        rightLegPole: [0.1, 0.45, 1],
        rightFootYaw: -0.7,
        leftFootYaw: 0.8,
      },
      "ease-in",
    ],
    [
      0.8,
      {
        ...GEON_GUARD,
        pelvisRot: [0.04, -0.1, 0],
        rightFoot: [0.12, 0.7, 0.45],
        rightFootYaw: -0.2,
        leftFootYaw: 0.3,
      },
      "ease-out",
    ],
    [1.1, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 내려차기 (Axe Kick) — straight leg overhead, heel chops down to the
 * temple. IK leg pole keeps the leg extended on its diagonal.
 *
 * 곧은 다리로 머리 위에서 아래로 찍는 도끼차기
 */
export const GEON_AXE_KICK_ANIMATION = clip(
  "geon_axe_kick",
  "내려차기",
  1.2,
  [
    [0, GEON_GUARD, undefined],
    [
      0.45,
      {
        ...GEON_GUARD,
        pelvisRot: [-0.1, 0.12, 0],
        spineUpperRot: [-0.16, -0.02, 0],
        rightFoot: [0.05, 1.98, 0.24],
        rightLegPole: [0, 0.95, 0.25],
        rightFootYaw: 0,
      },
      "ease-in-out",
    ],
    [
      0.7,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.05, 0.03],
        pelvisRot: [0.12, -0.16, 0],
        spineUpperRot: [0.14, -0.06, 0],
        rightFoot: [0.04, 1.72, 0.72],
        rightLegPole: [0.05, 0.75, 0.55],
        rightFootYaw: 0,
      },
      "ease-in",
    ],
    [
      0.95,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.04, 0.01],
        pelvisRot: [0.05, -0.1, 0],
        rightFoot: [0.06, 0.9, 0.5],
        rightLegPole: [0.1, 0.45, 0.8],
        rightFootYaw: 0,
      },
      "ease-out",
    ],
    [1.2, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 장권 (Palm Strike) — palm-heel thrust to the jaw/chin line, open hand.
 * The old clip raised both hands to a T-pose.
 *
 * 손바닥 뒤꿈치로 턱을 밀어 올리는 타격
 */
export const GEON_PALM_STRIKE_ANIMATION = clip(
  "geon_palm_strike",
  "장권",
  0.95,
  [
    [0, GEON_GUARD, undefined],
    [
      0.35,
      {
        ...GEON_GUARD,
        spineUpperRot: [-0.04, 0.12, 0],
        rightHand: [0.16, 1.3, 0.35],
        rightHandPose: "open",
        rightElbowPole: [0.45, -0.8, 0],
      },
      "ease-in-out",
    ],
    [
      0.5,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.02, 0.12],
        spineUpperRot: [0.06, -0.08, 0],
        rightHand: [0.03, 1.52, 0.9],
        rightHandPose: "open",
        rightElbowPole: [0.45, -0.8, 0],
      },
      "ease-in",
    ],
    [
      0.7,
      {
        ...GEON_GUARD,
        rightHand: [0.14, 1.42, 0.42],
        rightHandPose: "open",
      },
      "ease-out",
    ],
    [0.95, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 천둥주먹 (Heaven Strike) — committed overhand hammer to the temple line.
 * The old FK clip struck backward and downward at hip height.
 *
 * 관자놀이를 겨냥한 오버핸드 해머
 */
export const GEON_HEAVEN_STRIKE_ANIMATION = clip(
  "geon_heaven_strike",
  "천둥벽력",
  1.0,
  [
    [0, GEON_GUARD, undefined],
    [
      0.3,
      {
        ...GEON_GUARD,
        spineUpperRot: [-0.16, 0.05, 0],
        rightHand: [0.2, 1.88, 0.4],
        rightElbowPole: [0.3, -0.5, -0.6],
      },
      "ease-in-out",
    ],
    [
      0.45,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.04, 0.1],
        spineUpperRot: [0.24, -0.1, 0.06],
        rightHand: [0.02, 1.62, 0.78],
        rightElbowPole: [0.35, -0.5, 0.1],
      },
      "ease-in",
    ],
    [
      0.65,
      { ...GEON_GUARD, rightHand: [0.2, 1.42, 0.42] },
      "ease-out",
    ],
    [1.0, GEON_GUARD, "ease-in-out"],
  ],
);

/**
 * 팔꿈치치기 (Elbow Smash) — rising elbow to the jaw at clinch range, with
 * the hand pulled back to ear level (the old clip left both hands orbiting
 * above the head).
 *
 * 근거리에서 팔꿈치 끝을 올려치는 타격
 */
export const GEON_ELBOW_SMASH_ANIMATION = clip(
  "geon_elbow_smash",
  "팔꿈치치기",
  0.85,
  [
    [0, GEON_GUARD, undefined],
    [
      0.28,
      {
        ...GEON_GUARD,
        spineUpperRot: [0.05, 0.2, 0.08],
        rightHand: [0.3, 1.24, 0.28],
        rightElbowPole: [0.5, -0.25, 0.55],
      },
      "ease-in-out",
    ],
    [
      0.42,
      {
        ...GEON_GUARD,
        pelvisOffset: [0, -0.02, 0.06],
        spineUpperRot: [0.16, -0.22, 0.1],
        rightHand: [0.28, 1.2, 0.3],
        rightElbowPole: [0.5, -0.25, 0.55],
      },
      "ease-in",
    ],
    [
      0.6,
      {
        ...GEON_GUARD,
        rightHand: [0.28, 1.44, 0.34],
        rightElbowPole: [0.5, -0.25, 0.55],
      },
      "ease-out",
    ],
    [0.85, GEON_GUARD, "ease-in-out"],
  ],
);

export const GEON_FORWARD_ADVANCE = GEON_ADVANCE_ANIMATION;
export const GEON_DIAGONAL_POWER_STEP = GEON_DIAGONAL_ANIMATION;
export const GEON_OVERHEAD_HAMMER = GEON_OVERHEAD_HAMMER_ANIMATION;
export const GEON_FRONTAL_KICK = GEON_FRONTAL_KICK_ANIMATION;
export const GEON_ROUNDHOUSE_KICK = GEON_ROUNDHOUSE_KICK_ANIMATION;
export const GEON_AXE_KICK = GEON_AXE_KICK_ANIMATION;
export const GEON_PALM_STRIKE = GEON_PALM_STRIKE_ANIMATION;
export const GEON_HEAVEN_STRIKE = GEON_HEAVEN_STRIKE_ANIMATION;
export const GEON_ELBOW_SMASH = GEON_ELBOW_SMASH_ANIMATION;

/** Name-keyed map mirroring the original catalog contract. */
export const GEON_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> = new Map([
  ["geon_idle_breathing", GEON_IDLE_ANIMATION],
  ["geon_forward_advance", GEON_FORWARD_ADVANCE],
  ["geon_diagonal_power_step", GEON_DIAGONAL_POWER_STEP],
  ["geon_heaven_strike", GEON_HEAVEN_STRIKE],
  ["geon_heavenly_fist", GEON_HEAVENLY_FIST_ANIMATION],
  ["geon_frontal_kick", GEON_FRONTAL_KICK],
  ["geon_roundhouse_kick", GEON_ROUNDHOUSE_KICK],
  ["geon_axe_kick", GEON_AXE_KICK],
  ["geon_palm_strike", GEON_PALM_STRIKE],
  ["geon_overhead_hammer", GEON_OVERHEAD_HAMMER],
  ["geon_elbow_smash", GEON_ELBOW_SMASH],
]);

