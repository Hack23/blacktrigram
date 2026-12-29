/**
 * Basic Animations Module
 *
 * Core locomotion and state animations: Idle, Run, Walk, Fall
 * These are the foundational animations for character states.
 * Uses MartialArtsAnimationBuilder for readable, martial arts expert-friendly code.
 *
 * 기본 애니메이션 모듈 - 대기, 달리기, 걷기, 낙법
 *
 * @module systems/animation/BasicAnimations
 * @korean 기본애니메이션
 */

import type { SkeletalAnimation } from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";
import { MartialArtsAnimationBuilder } from "../builders/MartialArtsAnimationBuilder";
import {
  GROUND_FOOT_Y,
  canonicalPoseToKeyframe,
  type CanonicalPose,
} from "../builders/SkeletonRig";

// ═══════════════════════════════════════════════════════════════════════════
// DEFAULT STANCE WIDTH FOR BASIC ANIMATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Default shoulder width for basic animations (non-stance-specific)
 * Uses a neutral balanced width (1.1x) for general idle/movement
 * @korean 기본어깨너비
 */
const DEFAULT_SHOULDER_WIDTH_CM = 46;
const DEFAULT_STANCE_WIDTH_MULTIPLIER = 1.1; // Balanced like Li (Fire) stance

// ═══════════════════════════════════════════════════════════════════════════
// IDLE ANIMATIONS (대기 애니메이션)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Idle Breathing - 대기호흡
 *
 * Subtle breathing animation while standing ready.
 * Looping idle state with slight body movement.
 * Uses neutral balanced stance width (1.1x shoulder width).
 *
 * @korean 대기호흡애니메이션
 */
export const IDLE_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("idle", "대기")
    .asIdle(2.0, true)
    // Frame 0: Neutral resting pose (시작 자세)
    .at(0.0, "linear")
    .rotate(BoneName.PELVIS, 0.04, 0, 0)
    .rotate(BoneName.KNEE_L, -0.18, 0, 0)
    .rotate(BoneName.KNEE_R, -0.18, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.02, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.04, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.12, 0, -0.22)
    .rotate(BoneName.SHOULDER_R, 0.12, 0, 0.22)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.15, 1.40)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.15, -1.40)
    .rotate(BoneName.ELBOW_L, 0, 0.45, 0.55)
    .rotate(BoneName.ELBOW_R, 0, -0.45, -0.55)
    .rotate(BoneName.HEAD, -0.02, 0, 0)
    .position(BoneName.PELVIS, 0, 0, 0)
    .done<MartialArtsAnimationBuilder>()
    .withFootWidth(DEFAULT_STANCE_WIDTH_MULTIPLIER, DEFAULT_SHOULDER_WIDTH_CM)
    // Frame 1: Inhale rising — chest lifts, slight weight shift right (흡기 상승)
    .at(0.5, "ease-in-out")
    .rotate(BoneName.PELVIS, 0.05, 0, 0.015)
    .rotate(BoneName.KNEE_L, -0.16, 0, 0)
    .rotate(BoneName.KNEE_R, -0.2, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.04, 0, 0.01)
    .rotate(BoneName.SPINE_UPPER, 0.09, 0, 0.01)
    .rotate(BoneName.SHOULDER_L, 0.14, 0, -0.24)
    .rotate(BoneName.SHOULDER_R, 0.14, 0, 0.24)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.17, 1.38)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.17, -1.38)
    .rotate(BoneName.ELBOW_L, 0, 0.48, 0.58)
    .rotate(BoneName.ELBOW_R, 0, -0.48, -0.58)
    .rotate(BoneName.HEAD, -0.01, 0.02, 0)
    .position(BoneName.PELVIS, 0, 0.025, 0)
    .done<MartialArtsAnimationBuilder>()
    .withFootWidth(DEFAULT_STANCE_WIDTH_MULTIPLIER, DEFAULT_SHOULDER_WIDTH_CM)
    // Frame 2: Peak inhale — maximum chest expansion (최대 흡기)
    .at(1.0, "ease-in-out")
    .rotate(BoneName.PELVIS, 0.06, 0, 0)
    .rotate(BoneName.KNEE_L, -0.15, 0, 0)
    .rotate(BoneName.KNEE_R, -0.15, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.05, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.12, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.16, 0, -0.26)
    .rotate(BoneName.SHOULDER_R, 0.16, 0, 0.26)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.19, 1.36)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.19, -1.36)
    .rotate(BoneName.ELBOW_L, 0.02, 0.5, 0.6)
    .rotate(BoneName.ELBOW_R, 0.02, -0.5, -0.6)
    .rotate(BoneName.HEAD, 0, 0, 0)
    .position(BoneName.PELVIS, 0, 0.035, 0)
    .done<MartialArtsAnimationBuilder>()
    .withFootWidth(DEFAULT_STANCE_WIDTH_MULTIPLIER, DEFAULT_SHOULDER_WIDTH_CM)
    // Frame 3: Exhale settling — weight shifts left, body lowers (호기 하강)
    .at(1.5, "ease-in-out")
    .rotate(BoneName.PELVIS, 0.05, 0, -0.015)
    .rotate(BoneName.KNEE_L, -0.2, 0, 0)
    .rotate(BoneName.KNEE_R, -0.16, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.03, 0, -0.01)
    .rotate(BoneName.SPINE_UPPER, 0.06, 0, -0.01)
    .rotate(BoneName.SHOULDER_L, 0.13, 0, -0.23)
    .rotate(BoneName.SHOULDER_R, 0.13, 0, 0.23)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.16, 1.39)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.16, -1.39)
    .rotate(BoneName.ELBOW_L, 0, 0.46, 0.56)
    .rotate(BoneName.ELBOW_R, 0, -0.46, -0.56)
    .rotate(BoneName.HEAD, -0.01, -0.02, 0)
    .position(BoneName.PELVIS, 0, 0.01, 0)
    .done<MartialArtsAnimationBuilder>()
    .withFootWidth(DEFAULT_STANCE_WIDTH_MULTIPLIER, DEFAULT_SHOULDER_WIDTH_CM)
    // Frame 4: Return to neutral (중립 복귀)
    .at(2.0, "ease-in-out")
    .rotate(BoneName.PELVIS, 0.04, 0, 0)
    .rotate(BoneName.KNEE_L, -0.18, 0, 0)
    .rotate(BoneName.KNEE_R, -0.18, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.02, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.04, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.12, 0, -0.22)
    .rotate(BoneName.SHOULDER_R, 0.12, 0, 0.22)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.15, 1.40)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.15, -1.40)
    .rotate(BoneName.ELBOW_L, 0, 0.45, 0.55)
    .rotate(BoneName.ELBOW_R, 0, -0.45, -0.55)
    .rotate(BoneName.HEAD, -0.02, 0, 0)
    .position(BoneName.PELVIS, 0, 0, 0)
    .done<MartialArtsAnimationBuilder>()
    .withFootWidth(DEFAULT_STANCE_WIDTH_MULTIPLIER, DEFAULT_SHOULDER_WIDTH_CM)
    .build();

// ═══════════════════════════════════════════════════════════════════════════
// RUN ANIMATIONS (달리기 애니메이션)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Run Cycle - 달리기
 *
 * Full running gait cycle with arm swing and leg drive.
 * Looping animation for sprint movement.
 *
 * @korean 달리기애니메이션
 */
export const RUN_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("run", "달리기")
    .asMovement(0.5, true)
    // Frame 0: Right foot push-off, left leg driving forward (오른발 추진, 왼발 전진)
    .at(0.0, "ease-out")
    .rotate(BoneName.PELVIS, 0.18, 0.1, 0.03)
    .rotate(BoneName.HIP_L, -0.55, 0, 0)
    .rotate(BoneName.KNEE_L, -0.25, 0, 0)
    .rotate(BoneName.FOOT_L, 0.25, 0, 0)
    .rotate(BoneName.HIP_R, 0.65, 0, 0)
    .rotate(BoneName.KNEE_R, -1.0, 0, 0)
    .rotate(BoneName.FOOT_R, -0.45, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.55, 0, -0.1)
    .rotate(BoneName.ELBOW_L, 0, 0, -1.0)
    .rotate(BoneName.SHOULDER_R, -0.65, 0, 0.1)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.6)
    .rotate(BoneName.SPINE_LOWER, 0.12, -0.1, 0)
    .rotate(BoneName.SPINE_UPPER, 0.08, -0.06, 0)
    .rotate(BoneName.HEAD, -0.06, 0.04, 0)
    .position(BoneName.PELVIS, 0, 0.035, 0)
    .done<MartialArtsAnimationBuilder>()
    // Frame 1: Flight phase — both feet off ground (비행 단계)
    .at(0.125, "linear")
    .rotate(BoneName.PELVIS, 0.14, 0, 0)
    .rotate(BoneName.HIP_L, 0.05, 0, 0)
    .rotate(BoneName.KNEE_L, -0.9, 0, 0)
    .rotate(BoneName.FOOT_L, 0.05, 0, 0)
    .rotate(BoneName.HIP_R, 0.35, 0, 0)
    .rotate(BoneName.KNEE_R, -0.5, 0, 0)
    .rotate(BoneName.FOOT_R, 0.15, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.25, 0, -0.08)
    .rotate(BoneName.ELBOW_L, 0, 0, -0.8)
    .rotate(BoneName.SHOULDER_R, -0.35, 0, 0.08)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.7)
    .rotate(BoneName.SPINE_LOWER, 0.1, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.06, 0, 0)
    .rotate(BoneName.HEAD, -0.05, 0, 0)
    .position(BoneName.PELVIS, 0, 0.07, 0)
    .done<MartialArtsAnimationBuilder>()
    // Frame 2: Left foot push-off, right leg driving (mirror of frame 0)
    .at(0.25, "ease-out")
    .rotate(BoneName.PELVIS, 0.18, -0.1, -0.03)
    .rotate(BoneName.HIP_R, -0.55, 0, 0)
    .rotate(BoneName.KNEE_R, -0.25, 0, 0)
    .rotate(BoneName.FOOT_R, 0.25, 0, 0)
    .rotate(BoneName.HIP_L, 0.65, 0, 0)
    .rotate(BoneName.KNEE_L, -1.0, 0, 0)
    .rotate(BoneName.FOOT_L, -0.45, 0, 0)
    .rotate(BoneName.SHOULDER_R, 0.55, 0, 0.1)
    .rotate(BoneName.ELBOW_R, 0, 0, 1.0)
    .rotate(BoneName.SHOULDER_L, -0.65, 0, -0.1)
    .rotate(BoneName.ELBOW_L, 0, 0, -0.6)
    .rotate(BoneName.SPINE_LOWER, 0.12, 0.1, 0)
    .rotate(BoneName.SPINE_UPPER, 0.08, 0.06, 0)
    .rotate(BoneName.HEAD, -0.06, -0.04, 0)
    .position(BoneName.PELVIS, 0, 0.035, 0)
    .done<MartialArtsAnimationBuilder>()
    // Frame 3: Flight phase — mirror (비행 단계 반전)
    .at(0.375, "linear")
    .rotate(BoneName.PELVIS, 0.14, 0, 0)
    .rotate(BoneName.HIP_R, 0.05, 0, 0)
    .rotate(BoneName.KNEE_R, -0.9, 0, 0)
    .rotate(BoneName.FOOT_R, 0.05, 0, 0)
    .rotate(BoneName.HIP_L, 0.35, 0, 0)
    .rotate(BoneName.KNEE_L, -0.5, 0, 0)
    .rotate(BoneName.FOOT_L, 0.15, 0, 0)
    .rotate(BoneName.SHOULDER_R, 0.25, 0, 0.08)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.8)
    .rotate(BoneName.SHOULDER_L, -0.35, 0, -0.08)
    .rotate(BoneName.ELBOW_L, 0, 0, -0.7)
    .rotate(BoneName.SPINE_LOWER, 0.1, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.06, 0, 0)
    .rotate(BoneName.HEAD, -0.05, 0, 0)
    .position(BoneName.PELVIS, 0, 0.07, 0)
    .done<MartialArtsAnimationBuilder>()
    // Frame 4: Loop back to right foot push-off (순환)
    .at(0.5, "ease-out")
    .rotate(BoneName.PELVIS, 0.18, 0.1, 0.03)
    .rotate(BoneName.HIP_L, -0.55, 0, 0)
    .rotate(BoneName.KNEE_L, -0.25, 0, 0)
    .rotate(BoneName.FOOT_L, 0.25, 0, 0)
    .rotate(BoneName.HIP_R, 0.65, 0, 0)
    .rotate(BoneName.KNEE_R, -1.0, 0, 0)
    .rotate(BoneName.FOOT_R, -0.45, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.55, 0, -0.1)
    .rotate(BoneName.ELBOW_L, 0, 0, -1.0)
    .rotate(BoneName.SHOULDER_R, -0.65, 0, 0.1)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.6)
    .rotate(BoneName.SPINE_LOWER, 0.12, -0.1, 0)
    .rotate(BoneName.SPINE_UPPER, 0.08, -0.06, 0)
    .rotate(BoneName.HEAD, -0.06, 0.04, 0)
    .position(BoneName.PELVIS, 0, 0.035, 0)
    .done<MartialArtsAnimationBuilder>()
    .build();

/**
 * Walk Cycle - 걷기
 *
 * Full walking gait cycle with natural arm swing.
 * Looping animation for walking movement.
 * Uses MartialArtsAnimationBuilder (migrated from AnimationBuilder).
 *
 * @korean 걷기애니메이션
 */
export const WALK_ANIMATION: SkeletalAnimation = (() => {
  // Grounded IK guard walk: full two-step loop (0.8s). Stance feet sit at Y = GROUND_FOOT_Y
  // while the swinging foot arcs through the air; frame at 0.8s matches frame 0 exactly.
  const fractions = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
  const keyframes = fractions.map((f) => {
    const twoPiF = 2 * Math.PI * f;
    // Left foot stance phase on [0, 0.5], swing phase on (0.5, 1).
    const leftZ = 0.2 * Math.cos(twoPiF);
    const rightZ = -leftZ;
    // Smooth half-sine lift on each foot's swing interval for clean landing.
    const leftLift =
      f > 0.5 ? Math.sin(((f - 0.5) / 0.5) * Math.PI) * 0.12 : 0;
    const rightLift =
      f < 0.5 ? Math.sin((f / 0.5) * Math.PI) * 0.12 : 0;
    const bob = -0.035 - 0.015 * Math.cos(4 * Math.PI * f);
    const handCounter = 0.05 * Math.cos(twoPiF);
    const pose: CanonicalPose = {
      pelvisOffset: [0, Number(bob.toFixed(4)), 0],
      pelvisRot: [0.1, 0.05 * Math.sin(twoPiF), 0.025 * Math.sin(twoPiF)],
      spineLowerRot: [0.04, -0.03 * Math.sin(twoPiF), 0],
      spineMiddleRot: [0.03, 0, 0],
      spineUpperRot: [0.06, -0.05 * Math.sin(twoPiF), 0],
      headRot: [-0.08, 0.02 * Math.sin(twoPiF), 0],
      leftHand: [-0.17, 1.4 + handCounter * 0.5, 0.34 - handCounter],
      rightHand: [0.17, 1.42 - handCounter * 0.5, 0.32 + handCounter],
      shoulderLRot: [-0.52, 0, -0.06],
      shoulderRRot: [-0.5, 0, 0.06],
      leftFoot: [-0.27, GROUND_FOOT_Y + Number(leftLift.toFixed(4)), Number(leftZ.toFixed(4))],
      rightFoot: [0.27, GROUND_FOOT_Y + Number(rightLift.toFixed(4)), Number(rightZ.toFixed(4))],
      leftFootYaw: 0.1,
      rightFootYaw: -0.12,
      leftHandPose: "fist",
      rightHandPose: "fist",
    };
    return canonicalPoseToKeyframe(f === 1 ? 0.8 : Number((0.8 * f).toFixed(4)), pose, "ease-in-out");
  });
  return {
    name: "walk",
    koreanName: "걷기",
    keyframes,
    duration: 0.8,
    loop: true,
    type: "walk",
  };
})();

// ═══════════════════════════════════════════════════════════════════════════
// FALL ANIMATIONS (낙법 애니메이션)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Fall Forward - 전방낙법
 *
 * Forward fall animation (전방낙법 - Jeonbang Nakbeop).
 * Hands brace, body rotates to prone position.
 *
 * @korean 전방낙법애니메이션
 */
export const FALL_FORWARD_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("fall_forward", "전방낙법")
    .asMovement(0.4, false)
    .at(0.0, "linear")
    .rotate(BoneName.PELVIS, 0.3, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.2, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.3, 0, 0)
    .rotate(BoneName.KNEE_L, -0.3, 0, 0)
    .rotate(BoneName.KNEE_R, -0.3, 0, 0)
    .rotate(BoneName.UPPER_ARM_L, -0.25, 0.1, 1.15)
    .rotate(BoneName.UPPER_ARM_R, -0.25, -0.1, -1.15)
    .rotate(BoneName.ELBOW_L, 0, 0.6, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.6, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.1, "ease-in")
    .rotate(BoneName.PELVIS, 0.5, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.4, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.5, 0, 0)
    .rotate(BoneName.KNEE_L, -1.2, 0, 0)
    .rotate(BoneName.KNEE_R, -1.2, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.8, 0, -0.3)
    .rotate(BoneName.SHOULDER_R, 0.8, 0, 0.3)
    .rotate(BoneName.UPPER_ARM_L, -0.6, 0.12, 0.95)
    .rotate(BoneName.UPPER_ARM_R, -0.6, -0.12, -0.95)
    .rotate(BoneName.ELBOW_L, 0, 0.8, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.8, 0)
    .position(BoneName.PELVIS, 0, -0.2, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.25, "ease-in")
    .rotate(BoneName.PELVIS, 0.8, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.6, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.7, 0, 0)
    .rotate(BoneName.SHOULDER_L, 1.2, 0, -0.2)
    .rotate(BoneName.SHOULDER_R, 1.2, 0, 0.2)
    .rotate(BoneName.UPPER_ARM_L, -0.95, 0.15, 0.8)
    .rotate(BoneName.UPPER_ARM_R, -0.95, -0.15, -0.8)
    .rotate(BoneName.ELBOW_L, 0, 0.9, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.9, 0)
    .rotate(BoneName.HIP_L, 0.3, 0, 0)
    .rotate(BoneName.HIP_R, 0.3, 0, 0)
    .position(BoneName.PELVIS, 0, -0.4, 0.2)
    .done<MartialArtsAnimationBuilder>()
    .at(0.4, "ease-out")
    .rotate(BoneName.PELVIS, 1.57, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0.1, 0, 0)
    .rotate(BoneName.SPINE_UPPER, -0.1, 0, 0)
    .rotate(BoneName.HEAD, -0.3, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.3, 0, -0.8)
    .rotate(BoneName.SHOULDER_R, 0.3, 0, 0.8)
    .rotate(BoneName.UPPER_ARM_L, -0.9, 0.25, 0.75)
    .rotate(BoneName.UPPER_ARM_R, -0.9, -0.25, -0.75)
    .rotate(BoneName.ELBOW_L, 0, 0.7, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.7, 0)
    .rotate(BoneName.HIP_L, 0, 0, 0)
    .rotate(BoneName.HIP_R, 0, 0, 0)
    .rotate(BoneName.KNEE_L, 0, 0, 0)
    .rotate(BoneName.KNEE_R, 0, 0, 0)
    .position(BoneName.PELVIS, 0, -0.8, 0.3)
    .done<MartialArtsAnimationBuilder>()
    .build();

/**
 * Fall Backward - 후방낙법
 *
 * Backward fall animation (후방낙법 - Hubang Nakbeop).
 * Sit down, back impact, arms slap ground.
 *
 * @korean 후방낙법애니메이션
 */
export const FALL_BACKWARD_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("fall_backward", "후방낙법")
    .asMovement(0.5, false)
    .at(0.0, "linear")
    .rotate(BoneName.PELVIS, -0.2, 0, 0)
    .rotate(BoneName.SPINE_LOWER, -0.1, 0, 0)
    .rotate(BoneName.SPINE_UPPER, -0.2, 0, 0)
    .rotate(BoneName.KNEE_L, -0.2, 0, 0)
    .rotate(BoneName.KNEE_R, -0.2, 0, 0)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.1, 1.3)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.1, -1.3)
    .rotate(BoneName.ELBOW_L, 0, 0.4, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.4, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.12, "ease-in")
    .rotate(BoneName.PELVIS, -0.4, 0, 0)
    .rotate(BoneName.SPINE_LOWER, -0.3, 0, 0)
    .rotate(BoneName.SPINE_UPPER, -0.4, 0, 0)
    .rotate(BoneName.KNEE_L, -0.8, 0, 0)
    .rotate(BoneName.KNEE_R, -0.8, 0, 0)
    .rotate(BoneName.HIP_L, 0.5, 0, 0)
    .rotate(BoneName.HIP_R, 0.5, 0, 0)
    .rotate(BoneName.UPPER_ARM_L, 0.2, 0.12, 1.2)
    .rotate(BoneName.UPPER_ARM_R, 0.2, -0.12, -1.2)
    .rotate(BoneName.ELBOW_L, 0, 0.5, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.5, 0)
    .position(BoneName.PELVIS, 0, -0.15, -0.1)
    .done<MartialArtsAnimationBuilder>()
    .at(0.25, "ease-in")
    .rotate(BoneName.PELVIS, -0.6, 0, 0)
    .rotate(BoneName.SPINE_LOWER, -0.4, 0, 0)
    .rotate(BoneName.SPINE_UPPER, -0.5, 0, 0)
    .rotate(BoneName.HIP_L, 0.8, 0, 0)
    .rotate(BoneName.HIP_R, 0.8, 0, 0)
    .rotate(BoneName.KNEE_L, -0.4, 0, 0)
    .rotate(BoneName.KNEE_R, -0.4, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.4, 0, -0.5)
    .rotate(BoneName.SHOULDER_R, 0.4, 0, 0.5)
    .rotate(BoneName.UPPER_ARM_L, 0.3, 0.14, 1.05)
    .rotate(BoneName.UPPER_ARM_R, 0.3, -0.14, -1.05)
    .rotate(BoneName.ELBOW_L, 0, 0.4, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.4, 0)
    .position(BoneName.PELVIS, 0, -0.4, -0.15)
    .done<MartialArtsAnimationBuilder>()
    .at(0.38, "ease-in")
    .rotate(BoneName.PELVIS, -0.9, 0, 0)
    .rotate(BoneName.SPINE_LOWER, -0.6, 0, 0)
    .rotate(BoneName.SPINE_UPPER, -0.7, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0.6, 0, -0.8)
    .rotate(BoneName.SHOULDER_R, 0.6, 0, 0.8)
    .rotate(BoneName.UPPER_ARM_L, 0.25, 0.16, 0.85)
    .rotate(BoneName.UPPER_ARM_R, 0.25, -0.16, -0.85)
    .rotate(BoneName.ELBOW_L, 0, 0.3, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.3, 0)
    .rotate(BoneName.HEAD, 0.3, 0, 0)
    .position(BoneName.PELVIS, 0, -0.5, -0.2)
    .done<MartialArtsAnimationBuilder>()
    .at(0.5, "ease-out")
    .rotate(BoneName.PELVIS, -1.57, 0, 0)
    .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
    .rotate(BoneName.SPINE_UPPER, 0.1, 0, 0)
    .rotate(BoneName.HEAD, 0.2, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0, 0, -1.2)
    .rotate(BoneName.SHOULDER_R, 0, 0, 1.2)
    .rotate(BoneName.UPPER_ARM_L, 0.15, 0.2, 0.7)
    .rotate(BoneName.UPPER_ARM_R, 0.15, -0.2, -0.7)
    .rotate(BoneName.ELBOW_L, 0, 0.2, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.2, 0)
    .rotate(BoneName.HIP_L, 0, 0, 0)
    .rotate(BoneName.HIP_R, 0, 0, 0)
    .rotate(BoneName.KNEE_L, -0.2, 0, 0)
    .rotate(BoneName.KNEE_R, -0.2, 0, 0)
    .position(BoneName.PELVIS, 0, -0.7, -0.3)
    .done<MartialArtsAnimationBuilder>()
    .build();

/**
 * Fall Side Left - 좌측낙법
 *
 * Side fall to the left (측방낙법 - Cheukbang Nakbeop).
 * Shoulder/hip impact, arm slaps ground.
 *
 * @korean 좌측낙법애니메이션
 */
export const FALL_SIDE_LEFT_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("fall_side_left", "좌측낙법")
    .asMovement(0.45, false)
    .at(0.0, "linear")
    .rotate(BoneName.PELVIS, 0, 0, 0.2)
    .rotate(BoneName.SPINE_UPPER, 0, 0, 0.3)
    .rotate(BoneName.KNEE_L, -0.3, 0, 0)
    .rotate(BoneName.KNEE_R, -0.2, 0, 0)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.1, 1.25)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.1, -1.25)
    .rotate(BoneName.ELBOW_L, 0, 0.4, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.4, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.1, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, 0.5)
    .rotate(BoneName.SPINE_LOWER, 0, 0, 0.3)
    .rotate(BoneName.SPINE_UPPER, 0, 0, 0.5)
    .rotate(BoneName.HIP_L, 0.3, 0, 0.3)
    .rotate(BoneName.KNEE_L, -0.8, 0, 0)
    .rotate(BoneName.SHOULDER_L, 0, 0, -0.5)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.15, 1.15)
    .rotate(BoneName.UPPER_ARM_R, -0.2, -0.12, -1.1)
    .rotate(BoneName.ELBOW_L, 0, 0.5, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.5, 0)
    .position(BoneName.PELVIS, -0.1, -0.1, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.22, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, 1.0)
    .rotate(BoneName.SPINE_LOWER, 0, 0, 0.6)
    .rotate(BoneName.SPINE_UPPER, 0, 0, 0.8)
    .rotate(BoneName.SHOULDER_L, 0.3, 0, -0.9)
    .rotate(BoneName.UPPER_ARM_L, -0.1, 0.2, 1.0)
    .rotate(BoneName.UPPER_ARM_R, -0.4, -0.15, -0.95)
    .rotate(BoneName.ELBOW_L, 0, 0.6, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.6, 0)
    .rotate(BoneName.HIP_L, 0.4, 0, 0.5)
    .rotate(BoneName.HIP_R, -0.2, 0, 0)
    .position(BoneName.PELVIS, -0.2, -0.3, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.33, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, 1.3)
    .rotate(BoneName.SPINE_LOWER, 0, 0, 0.8)
    .rotate(BoneName.SPINE_UPPER, 0, 0, 1.0)
    .rotate(BoneName.SHOULDER_L, 0.2, 0, -1.2)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.22, 0.9)
    .rotate(BoneName.UPPER_ARM_R, -0.5, -0.18, -0.85)
    .rotate(BoneName.ELBOW_L, 0, 0.5, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.7, 0)
    .rotate(BoneName.HEAD, 0, 0, 0.3)
    .position(BoneName.PELVIS, -0.3, -0.5, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.45, "ease-out")
    // Keep the side roll in the frontal plane instead of yawing it into a prone pose.
    .rotate(BoneName.PELVIS, 0, 0, Math.PI / 2)
    .rotate(BoneName.SPINE_LOWER, 0, 0, 0.2)
    .rotate(BoneName.SPINE_UPPER, 0, 0, 0.3)
    .rotate(BoneName.HEAD, 0, 0, 0.2)
    .rotate(BoneName.SHOULDER_L, 0, 0, -1.4)
    .rotate(BoneName.SHOULDER_R, 0.3, 0, 0.2)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.24, 0.8)
    .rotate(BoneName.UPPER_ARM_R, -0.3, -0.2, -0.75)
    .rotate(BoneName.ELBOW_L, 0, 0.45, 0)
    .rotate(BoneName.ELBOW_R, 0, -0.45, 0)
    .rotate(BoneName.HIP_L, 0.2, 0, 0)
    .rotate(BoneName.HIP_R, -0.3, 0, 0)
    .rotate(BoneName.KNEE_L, -0.3, 0, 0)
    .rotate(BoneName.KNEE_R, -0.5, 0, 0)
    .position(BoneName.PELVIS, -0.4, -0.7, 0)
    .done<MartialArtsAnimationBuilder>()
    .build();

/**
 * Fall Side Right - 우측낙법
 *
 * Side fall to the right (측방낙법 - Cheukbang Nakbeop).
 * Mirror of left side fall.
 *
 * @korean 우측낙법애니메이션
 */
export const FALL_SIDE_RIGHT_ANIMATION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create("fall_side_right", "우측낙법")
    .asMovement(0.45, false)
    .at(0.0, "linear")
    .rotate(BoneName.PELVIS, 0, 0, -0.2)
    .rotate(BoneName.SPINE_UPPER, 0, 0, -0.3)
    .rotate(BoneName.KNEE_R, -0.3, 0, 0)
    .rotate(BoneName.KNEE_L, -0.2, 0, 0)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.1, -1.25)
    .rotate(BoneName.UPPER_ARM_L, 0, 0.1, 1.25)
    .rotate(BoneName.ELBOW_R, 0, -0.4, 0)
    .rotate(BoneName.ELBOW_L, 0, 0.4, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.1, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, -0.5)
    .rotate(BoneName.SPINE_LOWER, 0, 0, -0.3)
    .rotate(BoneName.SPINE_UPPER, 0, 0, -0.5)
    .rotate(BoneName.HIP_R, 0.3, 0, -0.3)
    .rotate(BoneName.KNEE_R, -0.8, 0, 0)
    .rotate(BoneName.SHOULDER_R, 0, 0, 0.5)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.15, -1.15)
    .rotate(BoneName.UPPER_ARM_L, -0.2, 0.12, 1.1)
    .rotate(BoneName.ELBOW_R, 0, -0.5, 0)
    .rotate(BoneName.ELBOW_L, 0, 0.5, 0)
    .position(BoneName.PELVIS, 0.1, -0.1, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.22, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, -1.0)
    .rotate(BoneName.SPINE_LOWER, 0, 0, -0.6)
    .rotate(BoneName.SPINE_UPPER, 0, 0, -0.8)
    .rotate(BoneName.SHOULDER_R, 0.3, 0, 0.9)
    .rotate(BoneName.UPPER_ARM_R, -0.1, -0.2, -1.0)
    .rotate(BoneName.UPPER_ARM_L, -0.4, 0.15, 0.95)
    .rotate(BoneName.ELBOW_R, 0, -0.6, 0)
    .rotate(BoneName.ELBOW_L, 0, 0.6, 0)
    .rotate(BoneName.HIP_R, 0.4, 0, -0.5)
    .rotate(BoneName.HIP_L, -0.2, 0, 0)
    .position(BoneName.PELVIS, 0.2, -0.3, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.33, "ease-in")
    .rotate(BoneName.PELVIS, 0, 0, -1.3)
    .rotate(BoneName.SPINE_LOWER, 0, 0, -0.8)
    .rotate(BoneName.SPINE_UPPER, 0, 0, -1.0)
    .rotate(BoneName.SHOULDER_R, 0.2, 0, 1.2)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.22, -0.9)
    .rotate(BoneName.UPPER_ARM_L, -0.5, 0.18, 0.85)
    .rotate(BoneName.ELBOW_R, 0, -0.5, 0)
    .rotate(BoneName.ELBOW_L, 0, 0.7, 0)
    .rotate(BoneName.HEAD, 0, 0, -0.3)
    .position(BoneName.PELVIS, 0.3, -0.5, 0)
    .done<MartialArtsAnimationBuilder>()
    .at(0.45, "ease-out")
    .rotate(BoneName.PELVIS, 0, 0, -Math.PI / 2)
    .rotate(BoneName.SPINE_LOWER, 0, 0, -0.2)
    .rotate(BoneName.SPINE_UPPER, 0, 0, -0.3)
    .rotate(BoneName.HEAD, 0, 0, -0.2)
    .rotate(BoneName.SHOULDER_R, 0, 0, 1.4)
    .rotate(BoneName.SHOULDER_L, 0.3, 0, -0.2)
    .rotate(BoneName.UPPER_ARM_R, 0, -0.24, -0.8)
    .rotate(BoneName.UPPER_ARM_L, -0.3, 0.2, 0.75)
    .rotate(BoneName.ELBOW_R, 0, -0.45, 0)
    .rotate(BoneName.ELBOW_L, 0, 0.45, 0)
    .rotate(BoneName.HIP_R, 0.2, 0, 0)
    .rotate(BoneName.HIP_L, -0.3, 0, 0)
    .rotate(BoneName.KNEE_R, -0.3, 0, 0)
    .rotate(BoneName.KNEE_L, -0.5, 0, 0)
    .position(BoneName.PELVIS, 0.4, -0.7, 0)
    .done<MartialArtsAnimationBuilder>()
    .build();

// ═══════════════════════════════════════════════════════════════════════════
// EXPORT BASIC ANIMATION MAP
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Map of all basic animations for easy access
 * 기본 애니메이션 맵
 */
export const BASIC_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> = new Map(
  [
    // Idle
    ["idle", IDLE_ANIMATION],

    // Locomotion
    ["walk", WALK_ANIMATION],
    ["run", RUN_ANIMATION],

    // Falls (낙법)
    ["fall_forward", FALL_FORWARD_ANIMATION],
    ["fall_backward", FALL_BACKWARD_ANIMATION],
    ["fall_side_left", FALL_SIDE_LEFT_ANIMATION],
    ["fall_side_right", FALL_SIDE_RIGHT_ANIMATION],
  ],
);
