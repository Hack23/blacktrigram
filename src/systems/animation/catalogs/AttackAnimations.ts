/**
 * Locomotion and stance-transition playback clips.
 *
 * These are the only attack-catalog clips still requested by the renderer or
 * the animation registry. Combat techniques live in StanceAttackAnimations.
 *
 * @module systems/animation/AttackAnimations
 * @category Animation System
 * @korean 공격애니메이션
 */

import { BoneName } from "@/types/skeletal";
import { AnimationBuilder } from "../builders/AnimationBuilder";

/**
 * Idle stance animation (대기 자세)
 *
 * Fighting stance with slight weight shift and breathing motion.
 *
 * Animation phases:
 * 1. Center (0.0s): Neutral fighting stance
 * 2. Weight left (0.8s): Shift weight to left leg
 * 3. Center (1.6s): Return to neutral
 * 4. Weight right (2.4s): Shift weight to right leg
 * 5. Center (3.0s): Return to neutral (loops)
 *
 * Duration: 3000ms (looping)
 *
 * @korean 대기자세애니메이션
 */
export const IDLE_STANCE_ANIMATION = AnimationBuilder.create("idle_stance")
  .withKoreanName("대기 자세")
  .withDuration(3.0)
  .withType("idle")
  .withLoop(true)
  .keyframe(0.0, "ease-in-out")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .keyframe(0.8, "ease-in-out")
  .rotate(BoneName.KNEE_L, -0.3, 0, 0)
  .rotate(BoneName.KNEE_R, -0.15, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, -0.05)
  .rotate(BoneName.SPINE_LOWER, -0.02, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, -0.03, 0, 0)
  .rotate(BoneName.SPINE_UPPER, -0.02, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, -0.02, 0, 0)
  .build()
  .keyframe(1.6, "ease-in-out")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0.02, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0.03, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0.02, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .keyframe(2.4, "ease-in-out")
  .rotate(BoneName.KNEE_L, -0.15, 0, 0)
  .rotate(BoneName.KNEE_R, -0.3, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0.05)
  .rotate(BoneName.SPINE_LOWER, -0.02, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, -0.03, 0, 0)
  .rotate(BoneName.SPINE_UPPER, -0.02, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0.02, 0, 0)
  .build()
  .keyframe(3.0, "ease-in-out")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .build();

/**
 * Forward dash animation (앞으로 돌진)
 *
 * Explosive forward movement with rapid knee extension and hip drive.
 *
 * Animation phases:
 * 1. Crouch (0.0s): Deep knee bend, ready to explode
 * 2. Drive (0.15s): Rapid knee extension, forward momentum
 * 3. Glide (0.3s): Extended stride position
 * 4. Recovery (0.4s): Return to stance
 *
 * Duration: 400ms
 *
 * @korean 앞으로돌진애니메이션
 */
export const FORWARD_DASH_ANIMATION = AnimationBuilder.create("forward_dash")
  .withKoreanName("앞으로 돌진")
  .withDuration(0.4)
  .withType("movement")
  .keyframe(0.0, "ease-in")
  .rotate(BoneName.KNEE_L, -0.8, 0, 0)
  .rotate(BoneName.KNEE_R, -0.8, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0.3, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0.25, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0.2, 0, 0)
  .rotate(BoneName.SHOULDER_L, -0.5, 0, -0.3)
  .rotate(BoneName.SHOULDER_R, -0.5, 0, 0.3)
  .position(BoneName.PELVIS, 0, -0.15, 0)
  .build()
  .keyframe(0.15, "ease-out")
  .rotate(BoneName.KNEE_L, -0.1, 0, 0)
  .rotate(BoneName.KNEE_R, -0.1, 0, 0)
  .rotate(BoneName.PELVIS, 0.2, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0.15, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0.1, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0.05, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.5)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.5)
  .position(BoneName.PELVIS, 0, 0.05, 0.8)
  .build()
  .keyframe(0.3, "linear")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.3, 0, -0.6)
  .rotate(BoneName.SHOULDER_R, 0.3, 0, 0.6)
  .position(BoneName.PELVIS, 0, 0, 1.2)
  .build()
  .keyframe(0.4, "ease-in")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_MIDDLE, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .build();

/**
 * Backward retreat animation (뒤로 물러서기)
 *
 * Coordinated leg backpedaling with defensive posture.
 *
 * Animation phases:
 * 1. Push back (0.0s): Back foot plants, front foot lifts
 * 2. Slide (0.2s): Smooth backward movement
 * 3. Plant (0.35s): Front foot plants
 * 4. Reset (0.45s): Return to guard stance
 *
 * Duration: 450ms
 *
 * @korean 뒤로물러서기애니메이션
 */
export const BACKWARD_RETREAT_ANIMATION = AnimationBuilder.create(
  "backward_retreat",
)
  .withKoreanName("뒤로 물러서기")
  .withDuration(0.45)
  .withType("movement")
  .keyframe(0.0, "ease-out")
  .rotate(BoneName.KNEE_R, -0.3, 0, 0)
  .rotate(BoneName.HIP_L, 0.2, 0, 0)
  .rotate(BoneName.KNEE_L, -0.4, 0, 0)
  .rotate(BoneName.SPINE_LOWER, -0.1, 0, 0)
  .rotate(BoneName.SPINE_UPPER, -0.05, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.6, 0, -0.9)
  .rotate(BoneName.SHOULDER_R, 0.6, 0, 0.9)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.3)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.3)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .keyframe(0.2, "linear")
  .rotate(BoneName.KNEE_R, -0.25, 0, 0)
  .rotate(BoneName.HIP_L, 0.1, 0, 0)
  .rotate(BoneName.KNEE_L, -0.3, 0, 0)
  .rotate(BoneName.SPINE_LOWER, -0.08, 0, 0)
  .rotate(BoneName.SPINE_UPPER, -0.04, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.6, 0, -0.9)
  .rotate(BoneName.SHOULDER_R, 0.6, 0, 0.9)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.3)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.3)
  .position(BoneName.PELVIS, 0, 0, -0.6)
  .build()
  .keyframe(0.35, "ease-in")
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.HIP_L, 0, 0, 0)
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0, 0, -0.8)
  .build()
  .keyframe(0.45, "ease-in")
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .rotate(BoneName.ELBOW_L, 0, 0, -1.2)
  .rotate(BoneName.ELBOW_R, 0, 0, 1.2)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .build();

/**
 * Side step animation (옆으로 스텝)
 *
 * Lateral hip shift with trailing leg for quick evasion.
 *
 * Animation phases:
 * 1. Shift left (0.0s): Weight to left leg
 * 2. Slide (0.15s): Right leg follows
 * 3. Plant (0.25s): Both feet grounded
 * 4. Reset (0.3s): Return to center
 *
 * Duration: 300ms
 *
 * @korean 옆으로스텝애니메이션
 */
export const SIDE_STEP_ANIMATION = AnimationBuilder.create("side_step")
  .withKoreanName("옆으로 스텝")
  .withDuration(0.3)
  .withType("movement")
  .keyframe(0.0, "ease-out")
  .rotate(BoneName.KNEE_L, -0.4, 0, 0)
  .rotate(BoneName.KNEE_R, -0.15, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, -0.15)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0.05)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0.08)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .position(BoneName.PELVIS, -0.3, -0.05, 0)
  .build()
  .keyframe(0.15, "linear")
  .rotate(BoneName.KNEE_L, -0.25, 0, 0)
  .rotate(BoneName.KNEE_R, -0.25, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, -0.08)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0.03)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0.04)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .position(BoneName.PELVIS, -0.5, 0, 0)
  .build()
  .keyframe(0.25, "ease-in")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .position(BoneName.PELVIS, -0.5, 0, 0)
  .build()
  .keyframe(0.3, "ease-in")
  .rotate(BoneName.KNEE_L, -0.2, 0, 0)
  .rotate(BoneName.KNEE_R, -0.2, 0, 0)
  .rotate(BoneName.PELVIS, 0, 0, 0)
  .rotate(BoneName.SPINE_LOWER, 0, 0, 0)
  .rotate(BoneName.SPINE_UPPER, 0, 0, 0)
  .rotate(BoneName.SHOULDER_L, 0.5, 0, -0.8)
  .rotate(BoneName.SHOULDER_R, 0.5, 0, 0.8)
  .position(BoneName.PELVIS, 0, 0, 0)
  .build()
  .build();
