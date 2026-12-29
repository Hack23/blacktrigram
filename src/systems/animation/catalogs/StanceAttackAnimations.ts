/**
 * Stance-specific attack animations for Eight Trigram combat system
 *
 * Implements 24 unique attack animations (3 per stance) based on Korean martial arts
 * and I Ching philosophy. Each stance has 3 attack variations that reflect its
 * fundamental nature and combat characteristics.
 *
 * Coverage:
 * - 8 stances × 3 attack moves = 24 attack animations
 * - Bone-breaking strikes, joint manipulations, nerve strikes, and more
 * - Integration with existing AnimationStateMachine
 *
 * @module systems/animation/StanceAttackAnimations
 * @category Animation
 * @korean 자세공격애니메이션
 */

import { TrigramStance } from "@/types/common";
import type { SkeletalAnimation } from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";
import * as THREE from "three";
import {
  canonicalPoseToKeyframe,
  type CanonicalPose,
  type Vec3Tuple,
} from "../builders/SkeletonRig";
import { markBiomechanicalClip } from "../core/SkeletalPosePlayback";
import { AnimationType } from "../builders/MartialArtsConstants";
import { getAnimationHitTiming } from "../core/AnimationHitTiming";
import {
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  TECHNIQUE_TO_ANIMATION_TYPE,
  getAnimationTypeForTechnique,
} from "../../../data/techniqueMappings";
import {
  PUNCH_STYLE_INFO,
  type PunchStyle,
  getPunchFamily,
  getPunchStyle,
} from "../../../data/punchStyles";
import {
  KICK_STYLE_INFO,
  type KickStyle,
  getKickFamily,
  getKickStyle,
} from "../../../data/kickStyles";
import {
  type GrappleStyle,
  getGrappleStyle,
} from "../../../data/grappleStyles";
import { type ThrowStyle, getThrowStyle } from "../../../data/throwStyles";
import {
  type DefenseStyle,
  getDefenseStyle,
} from "../../../data/defenseStyles";
import { type ElbowStyle, getElbowStyle } from "../../../data/elbowStyles";

// =============================================================================
// ☰ GEON (Heaven) - Direct Force Attack Animations
// =============================================================================

/**
 * ☰ 건 (Geon) - Heaven Attack 1: Bone-Breaking Strike (뼈부러뜨리기 1)
 *
 * Powerful overhead descending strike targeting collarbone or shoulder.
 * Direct downward force with full body weight transfer.
 *
 * Enhanced with PR #1132 mobility improvements:
 * - Hip rotation (골반회전) for power generation (30% damage bonus)
 * - Segmented spine rotation (척추분절회전) for realistic torso twist
 * - Shoulder elevation (어깨들어올림) for overhead mechanics
 *
 * Duration: 350ms
 *
 * @korean 건뼈부러뜨리기1
 */
export const GEON_BONE_BREAKING_STRIKE_1: SkeletalAnimation = {
  name: "geon_bone_breaking_strike_1",
  koreanName: "건 뼈부러뜨리기 1",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        // Upper body coiled back, preparing for strike
        [BoneName.SHOULDER_R, new THREE.Euler(-1.2, -0.3, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        // Spine segments - wind-up phase with torso rotation
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.4, 0.1, "XYZ")], // Twist back
        [BoneName.SPINE_MIDDLE, new THREE.Euler(0, -0.3, 0, "XYZ")], // Mid-spine twist
        [BoneName.SPINE_LOWER, new THREE.Euler(0, -0.2, -0.1, "XYZ")], // Lower twist
        // Hip and pelvis - load phase
        [BoneName.PELVIS, new THREE.Euler(-0.1, -0.3, 0, "XYZ")], // Hip rotation back
        [BoneName.HIP_R, new THREE.Euler(0, -0.2, 0, "XYZ")], // Right hip engaged
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        // Strike impact - maximum power delivery
        [BoneName.SHOULDER_R, new THREE.Euler(0.8, -0.2, 0.7, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.1, "XYZ")],
        // Spine segments - explosive forward rotation
        [BoneName.SPINE_UPPER, new THREE.Euler(0.2, 0.5, -0.1, "XYZ")], // Forward twist peak
        [BoneName.SPINE_MIDDLE, new THREE.Euler(0.15, 0.4, 0, "XYZ")], // Mid-spine follows
        [BoneName.SPINE_LOWER, new THREE.Euler(0.1, 0.3, 0.05, "XYZ")], // Lower drives
        // Hip and pelvis - power generation phase (30% bonus)
        [BoneName.PELVIS, new THREE.Euler(0.1, 0.5, 0, "XYZ")], // Hip explosion forward
        [BoneName.HIP_R, new THREE.Euler(0, 0.3, 0, "XYZ")], // Right hip drives
        [BoneName.HIP_L, new THREE.Euler(0, 0.1, 0, "XYZ")], // Left hip supports
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 1.0)]]),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        // Recovery to guard position
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        // Spine segments - return to neutral
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_MIDDLE, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        // Hip and pelvis - reset
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.HIP_L, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☰ 건 (Geon) - Heaven Attack 2: Thunderous Uppercut (천둥어퍼컷)
 *
 * Rising strike targeting jaw or solar plexus with explosive upward force.
 * Uses leg drive and hip rotation for maximum power.
 *
 * Enhanced with PR #1132 mobility improvements:
 * - Strong hip rotation (골반회전) for upward power generation
 * - Knee drive (무릎밀어올림) for explosive leg power
 * - Spinal extension (척추확장) for upward trajectory
 *
 * Duration: 300ms
 *
 * @korean 건천둥어퍼컷
 */
export const GEON_THUNDEROUS_UPPERCUT: SkeletalAnimation = {
  name: "geon_thunderous_uppercut",
  koreanName: "건 천둥어퍼컷",
  duration: 0.3,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        // Arms chambered low, coiled for upward strike
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.5, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.4, "XYZ")],
        // Legs bent, loading power
        [BoneName.KNEE_L, new THREE.Euler(-0.8, 0, 0, "XYZ")], // Deep crouch
        [BoneName.KNEE_R, new THREE.Euler(-0.8, 0, 0, "XYZ")], // Deep crouch
        [BoneName.HIP_L, new THREE.Euler(-0.2, 0, 0, "XYZ")], // Hip flexed
        [BoneName.HIP_R, new THREE.Euler(-0.2, 0, 0, "XYZ")], // Hip flexed
        // Spine segments - slightly forward lean for loading
        [BoneName.SPINE_LOWER, new THREE.Euler(-0.15, -0.2, 0, "XYZ")], // Lower lean
        [BoneName.SPINE_MIDDLE, new THREE.Euler(-0.1, -0.1, 0, "XYZ")], // Mid lean
        [BoneName.SPINE_UPPER, new THREE.Euler(-0.05, 0, 0, "XYZ")], // Upper ready
        [BoneName.PELVIS, new THREE.Euler(-0.2, -0.3, 0, "XYZ")], // Pelvis loaded
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        // Strike rising - explosive upward motion
        [BoneName.SHOULDER_L, new THREE.Euler(-0.8, 0.3, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.3, "XYZ")],
        // Legs exploding upward - knee drive mechanics
        [BoneName.KNEE_L, new THREE.Euler(-0.1, 0, 0, "XYZ")], // Extending
        [BoneName.KNEE_R, new THREE.Euler(-0.1, 0, 0, "XYZ")], // Extending
        [BoneName.HIP_L, new THREE.Euler(0.1, 0.2, 0, "XYZ")], // Hip extension
        [BoneName.HIP_R, new THREE.Euler(0.1, 0.2, 0, "XYZ")], // Hip extension
        // Spine segments - explosive extension upward
        [BoneName.SPINE_LOWER, new THREE.Euler(-0.2, 0.4, 0, "XYZ")], // Drive upward
        [BoneName.SPINE_MIDDLE, new THREE.Euler(-0.15, 0.3, 0, "XYZ")], // Follow through
        [BoneName.SPINE_UPPER, new THREE.Euler(-0.1, 0.2, 0, "XYZ")], // Upper rises
        [BoneName.PELVIS, new THREE.Euler(0, 0.5, 0, "XYZ")], // Pelvis rotates up
      ]),
      bonePositions: new Map([
        [BoneName.HAND_L, new THREE.Vector3(0, 0.6, 0.5)],
      ]),
    },
    {
      time: 0.3,
      easing: "ease-in",
      boneRotations: new Map([
        // Recovery to guard
        [BoneName.SHOULDER_L, new THREE.Euler(-0.4, 0.2, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        // Legs stabilize
        [BoneName.KNEE_L, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.HIP_L, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(0, 0, 0, "XYZ")],
        // Spine segments - return to neutral
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_MIDDLE, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☰ 건 (Geon) - Heaven Attack 3: Crushing Elbow (파괴팔꿈치)
 *
 * Horizontal elbow strike with full torso rotation.
 * Targets temple, jaw, or ribs with overwhelming force.
 *
 * Duration: 280ms
 *
 * @korean 건파괴팔꿈치
 */
export const GEON_CRUSHING_ELBOW: SkeletalAnimation = {
  name: "geon_crushing_elbow",
  koreanName: "건 파괴팔꿈치",
  duration: 0.28,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.9, -0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.8, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.14,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, 0.5, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.1, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.9, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.6, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.ELBOW_R, new THREE.Vector3(0, 0, 0.7)],
      ]),
    },
    {
      time: 0.28,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.9, -0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.8, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.ELBOW_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☱ TAE (Lake) - Fluid Joint Manipulation Attacks
// =============================================================================

/**
 * ☱ 태 (Tae) - Lake Attack 1: Wrist Lock Strike (손목꺾기타격)
 *
 * Circular grabbing motion targeting opponent's wrist for control.
 * Fluid transition from strike to lock.
 *
 * Duration: 320ms
 *
 * @korean 태손목꺾기타격
 */
export const TAE_WRIST_LOCK_STRIKE: SkeletalAnimation = {
  name: "tae_wrist_lock_strike",
  koreanName: "태 손목꺾기타격",
  duration: 0.32,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.7, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.8, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.16,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 1.0, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.4, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(0.4, 0.6, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.4, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.32,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.7, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.0, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(0.6, 0.8, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☱ 태 (Tae) - Lake Attack 2: Flowing Arm Bar (유수팔걸이)
 *
 * Circular arm control transitioning into hyperextension.
 * Uses opponent's resistance against them.
 *
 * Duration: 380ms
 *
 * @korean 태유수팔걸이
 */
export const TAE_FLOWING_ARM_BAR: SkeletalAnimation = {
  name: "tae_flowing_arm_bar",
  koreanName: "태 유수팔걸이",
  duration: 0.38,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.7, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.6, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.5, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.7, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.19,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, 0.8, 0.7, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.4, 0.9, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.5, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.5, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.7)],
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0.7)],
      ]),
    },
    {
      time: 0.38,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.7, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.8, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.5, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.9, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0)],
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0)],
      ]),
    },
  ],
};

/**
 * ☱ 태 (Tae) - Lake Attack 3: Spiral Shoulder Throw (회오리어깨던지기)
 *
 * Rotating throw using circular hip and shoulder movement.
 * Fluid transition from contact to off-balance.
 *
 * Duration: 400ms
 *
 * @korean 태회오리어깨던지기
 */
export const TAE_SPIRAL_SHOULDER_THROW: SkeletalAnimation = {
  name: "tae_spiral_shoulder_throw",
  koreanName: "태 회오리어깨던지기",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.2, 0.8, 0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.5, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.2, 0.6, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.1, 0.7, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.8, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.8, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.6)]]),
    },
    {
      time: 0.28,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.5, 1.2, 0.9, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.3, 1.0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.15, 1.1, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.4, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.4, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☲ LI (Fire) - Precise Nerve Strike Attacks
// =============================================================================

/**
 * ☲ 리 (Li) - Fire Attack 1: Burning Finger Strike (화염지창 1)
 *
 * Precise fingertip strike targeting pressure points on neck or temple.
 * Lightning-fast extension with pinpoint accuracy.
 *
 * Duration: 250ms
 *
 * @korean 리화염지창1
 */
export const LI_BURNING_FINGER_STRIKE_1: SkeletalAnimation = {
  name: "li_burning_finger_strike_1",
  koreanName: "리 화염지창 1",
  duration: 0.25,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.6, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.2, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.1, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.1, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.85)],
      ]),
    },
    {
      time: 0.25,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.6, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.1, -0.1, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☲ 리 (Li) - Fire Attack 2: Solar Plexus Spear (태양신경총창)
 *
 * Precise thrust targeting solar plexus with rigid fingers.
 * Targets nerve cluster for breath disruption.
 *
 * Duration: 260ms
 *
 * @korean 리태양신경총창
 */
export const LI_SOLAR_PLEXUS_SPEAR: SkeletalAnimation = {
  name: "li_solar_plexus_spear",
  koreanName: "리 태양신경총창",
  duration: 0.26,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.7, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.4, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.13,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.1, 0.3, 0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.2, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(0.15, 0.25, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0.9)]]),
    },
    {
      time: 0.26,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.7, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(0.15, 0.2, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☲ 리 (Li) - Fire Attack 3: Phoenix Eye Strike (봉안권)
 *
 * Single-knuckle punch targeting vital points on face or throat.
 * Concentrated force through one extended knuckle.
 *
 * Duration: 240ms
 *
 * @korean 리봉안권
 */
export const LI_PHOENIX_EYE_STRIKE: SkeletalAnimation = {
  name: "li_phoenix_eye_strike",
  koreanName: "리 봉안권",
  duration: 0.24,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.11,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, 0, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.15, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.2, -0.15, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.25, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.24,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.1, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.2, -0.1, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☳ JIN (Thunder) - Explosive Power Attacks
// =============================================================================

/**
 * ☳ 진 (Jin) - Thunder Attack 1: Lightning Straight (벽력일섬)
 *
 * Explosive straight punch with sudden full-body burst.
 * Maximum speed and shocking impact.
 *
 * Duration: 200ms
 *
 * @korean 진벽력일섬
 */
export const JIN_LIGHTNING_STRAIGHT: SkeletalAnimation = {
  name: "jin_lightning_straight",
  koreanName: "진 벽력일섬",
  duration: 0.2,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.08,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, -0.1, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.05, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.4, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 1.0)]]),
    },
    {
      time: 0.2,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☳ 진 (Jin) - Thunder Attack 2: Shocking Hammer Fist (충격망치)
 *
 * Downward hammer strike with explosive drop of body weight.
 * Creates stunning impact.
 *
 * Duration: 220ms
 *
 * @korean 진충격망치
 */
export const JIN_SHOCKING_HAMMER_FIST: SkeletalAnimation = {
  name: "jin_shocking_hammer_fist",
  koreanName: "진 충격망치",
  duration: 0.22,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-1.4, -0.2, -0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.6, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.09,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.6, -0.1, 0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.15, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.9)]]),
    },
    {
      time: 0.22,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.4, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☳ 진 (Jin) - Thunder Attack 3: Explosive Knee (폭발무릎)
 *
 * Sudden knee strike with full leg drive and hip thrust.
 * Targets midsection with shocking power.
 *
 * Duration: 280ms
 *
 * @korean 진폭발무릎
 */
export const JIN_EXPLOSIVE_KNEE: SkeletalAnimation = {
  name: "jin_explosive_knee",
  koreanName: "진 폭발무릎",
  duration: 0.28,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.KNEE_R, new THREE.Euler(-0.4, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(-0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.05,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.KNEE_R, new THREE.Euler(-1.8, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.KNEE_R, new THREE.Euler(-2.2, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(0.7, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.15, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.KNEE_R, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.28,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.KNEE_R, new THREE.Euler(-0.4, 0, 0, "XYZ")],
        [BoneName.HIP_R, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.KNEE_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☴ SON (Wind) - Continuous Pressure Attacks
// =============================================================================

/**
 * ☴ 손 (Son) - Wind Attack 1: Whirlwind Combo (선풍연격 1)
 *
 * Rapid alternating hand strikes maintaining constant pressure.
 * Continuous flowing motion without pause.
 *
 * Duration: 400ms
 *
 * @korean 손선풍연격1
 */
export const SON_WHIRLWIND_COMBO_1: SkeletalAnimation = {
  name: "son_whirlwind_combo_1",
  koreanName: "손 선풍연격 1",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.13,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, 0, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.7)]]),
    },
    {
      time: 0.26,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.1, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0)],
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0.7)],
      ]),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.3, 0.2, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☴ 손 (Son) - Wind Attack 2: Pressure Point Chain (연속급소타격)
 *
 * Sequential pressure point strikes flowing from one target to next.
 * Maintains momentum through circular motion.
 *
 * Duration: 380ms
 *
 * @korean 손연속급소타격
 */
export const SON_PRESSURE_POINT_CHAIN: SkeletalAnimation = {
  name: "son_pressure_point_chain",
  koreanName: "손 연속급소타격",
  duration: 0.38,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.5, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.3, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.2, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.3, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(0.15, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0.6)]]),
    },
    {
      time: 0.24,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.2, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.15, -0.2, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0)],
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.6)],
      ]),
    },
    {
      time: 0.38,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.5, 0.5, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☴ 손 (Son) - Wind Attack 3: Penetrating Palm Rush (관통장타)
 *
 * Multiple palm strikes driving forward with relentless pressure.
 * Each strike flows into the next without stopping.
 *
 * Duration: 420ms
 *
 * @korean 손관통장타
 */
export const SON_PENETRATING_PALM_RUSH: SkeletalAnimation = {
  name: "son_penetrating_palm_rush",
  koreanName: "손 관통장타",
  duration: 0.42,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.14,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.05, 0, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.65)],
      ]),
    },
    {
      time: 0.28,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.05, 0, -0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.3, "XYZ")],
        [BoneName.WRIST_L, new THREE.Euler(-0.3, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0)],
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0.65)],
      ]),
    },
    {
      time: 0.42,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.1, 0.4, 0.3, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.0, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☵ GAM (Water) - Flow-Counter Attacks
// =============================================================================

/**
 * ☵ 감 (Gam) - Water Attack 1: Flowing River Strike (유수타격)
 *
 * Circular strike that follows and redirects opponent's energy.
 * Adapts mid-motion to openings.
 *
 * Duration: 340ms
 *
 * @korean 감유수타격
 */
export const GAM_FLOWING_RIVER_STRIKE: SkeletalAnimation = {
  name: "gam_flowing_river_strike",
  koreanName: "감 유수타격",
  duration: 0.34,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.7, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.9, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.17,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.1, 0.9, 0.7, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.4, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.4, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0.75)],
      ]),
    },
    {
      time: 0.34,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.7, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☵ 감 (Gam) - Water Attack 2: Tidal Wave Palm (파도장타)
 *
 * Sweeping palm strike that flows around defenses.
 * Uses circular motion to bypass guards.
 *
 * Duration: 360ms
 *
 * @korean 감파도장타
 */
export const GAM_TIDAL_WAVE_PALM: SkeletalAnimation = {
  name: "gam_tidal_wave_palm",
  koreanName: "감 파도장타",
  duration: 0.36,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.1, -0.8, -0.7, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.8, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.25, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, 0.5, 0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.4, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.35, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.4, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.7)]]),
    },
    {
      time: 0.36,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.1, -0.8, -0.7, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.9, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.25, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☵ 감 (Gam) - Water Attack 3: Whirlpool Counter (소용돌이반격)
 *
 * Spinning strike that uses opponent's momentum against them.
 * Full body rotation for maximum redirection.
 *
 * Duration: 380ms
 *
 * @korean 감소용돌이반격
 */
export const GAM_WHIRLPOOL_COUNTER: SkeletalAnimation = {
  name: "gam_whirlpool_counter",
  koreanName: "감 소용돌이반격",
  duration: 0.38,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.6, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.8, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.5, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, -0.4, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.19,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 1.0, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.5, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.8, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.6, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.38,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.6, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.9, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☶ GAN (Mountain) - Defensive Counter Attacks
// =============================================================================

/**
 * ☶ 간 (Gan) - Mountain Attack 1: Fortress Counter Strike (요새반격타)
 *
 * Solid counter punch from defensive stance with immovable base.
 * Power generated from stable mountain stance.
 *
 * Duration: 300ms
 *
 * @korean 간요새반격타
 */
export const GAN_FORTRESS_COUNTER_STRIKE: SkeletalAnimation = {
  name: "gan_fortress_counter_strike",
  koreanName: "간 요새반격타",
  duration: 0.3,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.4, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.4, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.1, 0, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.3, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.85)],
      ]),
    },
    {
      time: 0.3,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.4, -0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☶ 간 (Gan) - Mountain Attack 2: Avalanche Hammer (눈사태망치)
 *
 * Powerful overhead strike from high guard position.
 * Uses gravity and body weight like falling rocks.
 *
 * Duration: 350ms
 *
 * @korean 간눈사태망치
 */
export const GAN_AVALANCHE_HAMMER: SkeletalAnimation = {
  name: "gan_avalanche_hammer",
  koreanName: "간 눈사태망치",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-1.3, 0.3, 0.7, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.5, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(0.7, 0.2, 0.6, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.15, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0.9)]]),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☶ 간 (Gan) - Mountain Attack 3: Stone Wall Thrust (석벽관통)
 *
 * Immovable forward thrust with locked elbow and shoulder.
 * Unyielding linear force from stable base.
 *
 * Duration: 320ms
 *
 * @korean 간석벽관통
 */
export const GAN_STONE_WALL_THRUST: SkeletalAnimation = {
  name: "gan_stone_wall_thrust",
  koreanName: "간 석벽관통",
  duration: 0.32,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.6, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.6, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.16,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.15, -0.1, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.1, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.6, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.6, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.85)],
      ]),
    },
    {
      time: 0.32,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.6, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.6, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// ☷ GON (Earth) - Grounding/Takedown Attacks
// =============================================================================

/**
 * ☷ 곤 (Gon) - Earth Attack 1: Ground Sweep Strike (접지쓸기)
 *
 * Low sweeping leg attack targeting opponent's base.
 * Uses grounded center of gravity for stability.
 *
 * Duration: 380ms
 *
 * @korean 곤접지쓸기
 */
export const GON_GROUND_SWEEP_STRIKE: SkeletalAnimation = {
  name: "gon_ground_sweep_strike",
  koreanName: "곤 접지쓸기",
  duration: 0.38,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(-0.3, 0, -0.3, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.9, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.2, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.19,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(-0.1, 0, 0.5, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.2, 0.4, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.FOOT_R, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.38,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(-0.3, 0, -0.3, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.9, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.FOOT_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☷ 곤 (Gon) - Earth Attack 2: Earthquake Stomp (지진발구르기)
 *
 * Powerful downward stomp targeting opponent's foot or knee.
 * Uses full body weight dropped through leg.
 *
 * Duration: 320ms
 *
 * @korean 곤지진발구르기
 */
export const GON_EARTHQUAKE_STOMP: SkeletalAnimation = {
  name: "gon_earthquake_stomp",
  koreanName: "곤 지진발구르기",
  duration: 0.32,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.HIP_L, new THREE.Euler(0.8, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.6, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.16,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.HIP_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.0, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(-0.15, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(-0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.FOOT_L, new THREE.Vector3(0, 0, 0.7)]]),
    },
    {
      time: 0.32,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.HIP_L, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.9, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.0, 0, 0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.FOOT_L, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☷ 곤 (Gon) - Earth Attack 3: Rooting Takedown (뿌리내림꺾기)
 *
 * Low grabbing motion transitioning to ground takedown.
 * Uses low center of gravity to pull opponent down.
 *
 * Duration: 450ms
 *
 * @korean 곤뿌리내림꺾기
 */
export const GON_ROOTING_TAKEDOWN: SkeletalAnimation = {
  name: "gon_rooting_takedown",
  koreanName: "곤 뿌리내림꺾기",
  duration: 0.45,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, -0.5, -0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.9, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.1, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.5, 0.3, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.5, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.3, 0.2, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.7)]]),
    },
    {
      time: 0.32,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.6, 0.5, 0.6, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.6, -0.5, -0.6, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.4, 0.3, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.38,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.8, 0.3, 0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.8, -0.3, -0.4, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.6, 0.2, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.PELVIS, new THREE.Vector3(0, -0.3, 0.3)],
      ]),
    },
    {
      time: 0.45,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, -0.5, -0.6, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0.5, 0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.9, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.1, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// Extended Trigram Attacks - 2 Additional Per Stance (확장팔괘공격)
// =============================================================================

// ☰ GEON Extended Attacks
/**
 * ☰ 건 (Geon) - Heaven Attack 4: Descending Hammer (천둥망치)
 *
 * Overhead hammer fist strike with full body weight.
 * Targets crown, collarbone, or shoulder with devastating force.
 *
 * @korean 건천둥망치
 */
const GEON_DESCENDING_HAMMER: SkeletalAnimation = {
  name: "geon_descending_hammer",
  koreanName: "건 천둥망치",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-1.5, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.8, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(-0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.2,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.9, 0, 0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.3, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.15, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, -0.3, 0.8)],
      ]),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☰ 건 (Geon) - Heaven Attack 5: Splitting Palm (천지분리장)
 *
 * Powerful downward palm strike splitting through defenses.
 * Uses both hands in coordinated descending motion.
 *
 * @korean 건천지분리장
 */
const GEON_SPLITTING_PALM: SkeletalAnimation = {
  name: "geon_splitting_palm",
  koreanName: "건 천지분리장",
  duration: 0.38,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-1.2, -0.2, -0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-1.2, 0.2, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.5, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.5, 0, 0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.5, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.2, 0, 0.9)],
        [BoneName.HAND_L, new THREE.Vector3(-0.2, 0, 0.9)],
      ]),
    },
    {
      time: 0.38,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☱ TAE Extended Attacks
/**
 * ☱ 태 (Tae) - Lake Attack 4: Rippling Elbow (물결팔꿈치)
 *
 * Flowing elbow strike following circular motion.
 * Water-like adaptation to opponent's position.
 *
 * @korean 태물결팔꿈치
 */
const TAE_RIPPLING_ELBOW: SkeletalAnimation = {
  name: "tae_rippling_elbow",
  koreanName: "태 물결팔꿈치",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.8, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0.5, 0.5, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.4, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☱ 태 (Tae) - Lake Attack 5: Finger Lock Twist (손가락잠금비틀기)
 *
 * Quick finger grab transitioning to painful twist.
 * Targets small joints for control.
 *
 * @korean 태손가락잠금비틀기
 */
const TAE_FINGER_LOCK_TWIST: SkeletalAnimation = {
  name: "tae_finger_lock_twist",
  koreanName: "태 손가락잠금비틀기",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.2, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.4)]]),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0.2, 0, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.5)]]),
    },
    {
      time: 0.28,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.4, 0.5, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(1.2, 0.3, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☲ LI Extended Attacks
/**
 * ☲ 리 (Li) - Fire Attack 4: Temple Spike (관자놀이찌르기)
 *
 * Precise strike to temple pressure point.
 * Targets temporal artery for knockout.
 *
 * @korean 리관자놀이찌르기
 */
const LI_TEMPLE_SPIKE: SkeletalAnimation = {
  name: "li_temple_spike",
  koreanName: "리 관자놀이찌르기",
  duration: 0.28,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.5, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.4, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.4, 0.3, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.4, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0.5, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.3, 0.4, 0.7)],
      ]),
    },
    {
      time: 0.28,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☲ 리 (Li) - Fire Attack 5: Blazing Nerve Chain (연속혈도타격)
 *
 * Rapid consecutive strikes to multiple nerve points.
 * Fire-like speed targeting meridian lines.
 *
 * @korean 리연속혈도타격
 */
const LI_BLAZING_NERVE_CHAIN: SkeletalAnimation = {
  name: "li_blazing_nerve_chain",
  koreanName: "리 연속혈도타격",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.3, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.08,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.5, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.6)]]),
    },
    {
      time: 0.16,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0, -0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.5, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.2, -0.2, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_L, new THREE.Vector3(0, 0.2, 0.6)],
      ]),
    },
    {
      time: 0.24,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.4, 0.2, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.2, 0.2, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0.4, 0.7)],
      ]),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☳ JIN Extended Attacks
/**
 * ☳ 진 (Jin) - Thunder Attack 4: Thunder Clap Palm (뇌명장)
 *
 * Explosive double palm strike like thunderclap.
 * Creates shockwave-like impact.
 *
 * @korean 진뇌명장
 */
const JIN_THUNDER_CLAP_PALM: SkeletalAnimation = {
  name: "jin_thunder_clap_palm",
  koreanName: "진 뇌명장",
  duration: 0.32,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.5, -0.8, -0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.5, 0.8, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.8, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(-0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0.2, 0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, -0.2, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.1, 0, 0.8)],
        [BoneName.HAND_L, new THREE.Vector3(-0.1, 0, 0.8)],
      ]),
    },
    {
      time: 0.32,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.4, -0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.4, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☳ 진 (Jin) - Thunder Attack 5: Shocking Low Kick (벽력하단차기)
 *
 * Explosive low kick targeting knee or thigh.
 * Sudden burst of power to destabilize opponent.
 *
 * @korean 진벽력하단차기
 */
const JIN_SHOCKING_LOW_KICK: SkeletalAnimation = {
  name: "jin_shocking_low_kick",
  koreanName: "진 벽력하단차기",
  duration: 0.3,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.8, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.3, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(0.6, 0.5, 0.3, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.3, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.FOOT_R, new THREE.Vector3(0.3, 0, 0.7)],
      ]),
    },
    {
      time: 0.3,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.3, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☴ SON Extended Attacks
/**
 * ☴ 손 (Son) - Wind Attack 4: Gale Force Rush (폭풍돌진)
 *
 * Continuous forward pressure with rapid strikes.
 * Wind-like persistence overwhelming defense.
 *
 * @korean 손폭풍돌진
 */
const SON_GALE_FORCE_RUSH: SkeletalAnimation = {
  name: "son_gale_force_rush",
  koreanName: "손 폭풍돌진",
  duration: 0.45,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0.1)]]),
    },
    {
      time: 0.1,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.4, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.6)],
        [BoneName.PELVIS, new THREE.Vector3(0, 0, 0.2)],
      ]),
    },
    {
      time: 0.2,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0, -0.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.4, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.2, -0.2, -0.2, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_L, new THREE.Vector3(0, 0, 0.6)],
        [BoneName.PELVIS, new THREE.Vector3(0, 0, 0.3)],
      ]),
    },
    {
      time: 0.3,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.4, 0.2, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.2, 0.2, 0.2, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0, 0, 0.7)],
        [BoneName.PELVIS, new THREE.Vector3(0, 0, 0.4)],
      ]),
    },
    {
      time: 0.45,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☴ 손 (Son) - Wind Attack 5: Cutting Wind Palm (절풍장)
 *
 * Sharp horizontal palm slice like cutting wind.
 * Targets throat or brachial plexus.
 *
 * @korean 손절풍장
 */
const SON_CUTTING_WIND_PALM: SkeletalAnimation = {
  name: "son_cutting_wind_palm",
  koreanName: "손 절풍장",
  duration: 0.3,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.8, -0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.6, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, -0.5, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.12,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.2, 0.6, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, 0.3, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.4, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.3, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.4, 0.3, 0.6)],
      ]),
    },
    {
      time: 0.3,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.4, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.WRIST_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☵ GAM Extended Attacks
/**
 * ☵ 감 (Gam) - Water Attack 4: Undertow Pull (역류당기기)
 *
 * Grabbing motion pulling opponent off balance.
 * Uses water-like redirection of force.
 *
 * @korean 감역류당기기
 */
const GAM_UNDERTOW_PULL: SkeletalAnimation = {
  name: "gam_undertow_pull",
  koreanName: "감 역류당기기",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, 0, -0.2, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0, 0.2, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.8, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.1, 0, 0.5)],
        [BoneName.HAND_L, new THREE.Vector3(-0.1, 0, 0.5)],
      ]),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.3, -0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.4, 0.3, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.5, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.2, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☵ 감 (Gam) - Water Attack 5: Splash Knee (파도무릎)
 *
 * Rising knee strike with wave-like motion.
 * Flows through opponent's guard.
 *
 * @korean 감파도무릎
 */
const GAM_SPLASH_KNEE: SkeletalAnimation = {
  name: "gam_splash_knee",
  koreanName: "감 파도무릎",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(-0.2, 0.3, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.6, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.07,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(0.3, 0.3, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(0.8, 0.2, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.4, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.15, 0.2, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, -0.2, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.4, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.FOOT_R, new THREE.Vector3(0.2, 0.4, 0.5)],
      ]),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.HIP_R, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.3, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☶ GAN Extended Attacks
/**
 * ☶ 간 (Gan) - Mountain Attack 4: Iron Wall Block Strike (철벽반격)
 *
 * Heavy block transitioning to counter punch.
 * Immovable defense becoming offense.
 *
 * @korean 간철벽반격
 */
const GAN_IRON_WALL_BLOCK_STRIKE: SkeletalAnimation = {
  name: "gan_iron_wall_block_strike",
  koreanName: "간 철벽반격",
  duration: 0.4,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.5, 0.6, 0.8, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.8, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.4, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.18,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.4, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.4, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(0.5, 0, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.3, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0.3, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0.2, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.HAND_R, new THREE.Vector3(0, 0, 0.9)]]),
    },
    {
      time: 0.4,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.3, 0.3, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.2, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.2, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

/**
 * ☶ 간 (Gan) - Mountain Attack 5: Boulder Drop Elbow (낙석팔꿈치)
 *
 * Heavy descending elbow strike.
 * Mountain's weight crashing down.
 *
 * @korean 간낙석팔꿈치
 */
const GAN_BOULDER_DROP_ELBOW: SkeletalAnimation = {
  name: "gan_boulder_drop_elbow",
  koreanName: "간 낙석팔꿈치",
  duration: 0.35,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-1.2, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.2, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.6, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.6, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.15,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.6, 0, 0.4, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 2.0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.2, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
    {
      time: 0.35,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, 0, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.PELVIS, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.5, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-0.5, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map(),
    },
  ],
};

// ☷ GON Extended Attacks
/**
 * ☷ 곤 (Gon) - Earth Attack 4: Quicksand Grab (유사잡기)
 *
 * Low grabbing attack pulling opponent into ground.
 * Earth swallowing motion.
 *
 * @korean 곤유사잡기
 */
const GON_QUICKSAND_GRAB: SkeletalAnimation = {
  name: "gon_quicksand_grab",
  koreanName: "곤 유사잡기",
  duration: 0.45,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.4, 0, -0.2, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.4, 0, 0.2, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.3, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.2, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.PELVIS, new THREE.Vector3(0, -0.3, 0)],
      ]),
    },
    {
      time: 0.2,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.6, 0.3, 0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.6, -0.3, -0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.0, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.0, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.4, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.HAND_R, new THREE.Vector3(0.2, -0.2, 0.6)],
        [BoneName.HAND_L, new THREE.Vector3(-0.2, -0.2, 0.6)],
        [BoneName.PELVIS, new THREE.Vector3(0, -0.4, 0)],
      ]),
    },
    {
      time: 0.35,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(-0.3, -0.4, -0.3, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.3, 0.4, 0.3, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 1.5, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -1.5, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.PELVIS, new THREE.Vector3(0, -0.2, 0)],
      ]),
    },
    {
      time: 0.45,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, -0.5, -0.6, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0.5, 0.6, "XYZ")],
        [BoneName.ELBOW_R, new THREE.Euler(0, 0, 0.9, "XYZ")],
        [BoneName.ELBOW_L, new THREE.Euler(0, 0, -0.9, "XYZ")],
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.1, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

/**
 * ☷ 곤 (Gon) - Earth Attack 5: Tectonic Slam (지각충돌)
 *
 * Full body slam using low center of gravity.
 * Earth plate collision force.
 *
 * @korean 곤지각충돌
 */
const GON_TECTONIC_SLAM: SkeletalAnimation = {
  name: "gon_tectonic_slam",
  koreanName: "곤 지각충돌",
  duration: 0.5,
  loop: false,
  type: "attack",
  keyframes: [
    {
      time: 0.0,
      easing: "ease-out",
      boneRotations: new Map([
        [BoneName.SPINE_LOWER, new THREE.Euler(0.2, 0, 0, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.0, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.0, 0, 0, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(-0.4, -0.5, -0.5, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(-0.4, 0.5, 0.5, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.PELVIS, new THREE.Vector3(0, -0.2, 0)],
      ]),
    },
    {
      time: 0.2,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SPINE_LOWER, new THREE.Euler(0.4, 0.3, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.3, 0.2, 0, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(0.5, 0.3, 0.4, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.5, -0.3, -0.4, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-0.8, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.2, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([
        [BoneName.PELVIS, new THREE.Vector3(0, -0.1, 0.5)],
      ]),
    },
    {
      time: 0.35,
      easing: "linear",
      boneRotations: new Map([
        [BoneName.SPINE_LOWER, new THREE.Euler(0.5, 0.4, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0.4, 0.3, 0, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(0.6, 0.5, 0.5, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.6, -0.5, -0.5, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0.8)]]),
    },
    {
      time: 0.5,
      easing: "ease-in",
      boneRotations: new Map([
        [BoneName.SPINE_LOWER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SPINE_UPPER, new THREE.Euler(0, 0, 0, "XYZ")],
        [BoneName.SHOULDER_R, new THREE.Euler(0.3, -0.5, -0.6, "XYZ")],
        [BoneName.SHOULDER_L, new THREE.Euler(0.3, 0.5, 0.6, "XYZ")],
        [BoneName.KNEE_L, new THREE.Euler(-1.1, 0, 0, "XYZ")],
        [BoneName.KNEE_R, new THREE.Euler(-1.1, 0, 0, "XYZ")],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0)]]),
    },
  ],
};

// =============================================================================
// Exports and Helper Functions
// =============================================================================

/**
 * Map of all attack animations by stance
 *
 * Each stance has 5 unique attack animations that reflect its philosophy:
 * - GEON: Bone-breaking strikes with overwhelming force
 * - TAE: Fluid joint manipulation with circular motion
 * - LI: Precise nerve strikes targeting vital points
 * - JIN: Explosive power techniques with sudden bursts
 * - SON: Continuous pressure combo attacks
 * - GAM: Flow-counter attacks that redirect force
 * - GAN: Defensive counter-attacks from solid stance
 * - GON: Grounding/takedown attacks with low center
 *
 * @korean 자세별공격애니메이션
 */
export const ATTACK_ANIMATIONS_BY_STANCE: ReadonlyMap<
  TrigramStance,
  readonly SkeletalAnimation[]
> = new Map([
  [
    TrigramStance.GEON,
    [
      GEON_BONE_BREAKING_STRIKE_1,
      GEON_THUNDEROUS_UPPERCUT,
      GEON_CRUSHING_ELBOW,
      GEON_DESCENDING_HAMMER,
      GEON_SPLITTING_PALM,
    ] as const,
  ],
  [
    TrigramStance.TAE,
    [
      TAE_WRIST_LOCK_STRIKE,
      TAE_FLOWING_ARM_BAR,
      TAE_SPIRAL_SHOULDER_THROW,
      TAE_RIPPLING_ELBOW,
      TAE_FINGER_LOCK_TWIST,
    ] as const,
  ],
  [
    TrigramStance.LI,
    [
      LI_BURNING_FINGER_STRIKE_1,
      LI_SOLAR_PLEXUS_SPEAR,
      LI_PHOENIX_EYE_STRIKE,
      LI_TEMPLE_SPIKE,
      LI_BLAZING_NERVE_CHAIN,
    ] as const,
  ],
  [
    TrigramStance.JIN,
    [
      JIN_LIGHTNING_STRAIGHT,
      JIN_SHOCKING_HAMMER_FIST,
      JIN_EXPLOSIVE_KNEE,
      JIN_THUNDER_CLAP_PALM,
      JIN_SHOCKING_LOW_KICK,
    ] as const,
  ],
  [
    TrigramStance.SON,
    [
      SON_WHIRLWIND_COMBO_1,
      SON_PRESSURE_POINT_CHAIN,
      SON_PENETRATING_PALM_RUSH,
      SON_GALE_FORCE_RUSH,
      SON_CUTTING_WIND_PALM,
    ] as const,
  ],
  [
    TrigramStance.GAM,
    [
      GAM_FLOWING_RIVER_STRIKE,
      GAM_TIDAL_WAVE_PALM,
      GAM_WHIRLPOOL_COUNTER,
      GAM_UNDERTOW_PULL,
      GAM_SPLASH_KNEE,
    ] as const,
  ],
  [
    TrigramStance.GAN,
    [
      GAN_FORTRESS_COUNTER_STRIKE,
      GAN_AVALANCHE_HAMMER,
      GAN_STONE_WALL_THRUST,
      GAN_IRON_WALL_BLOCK_STRIKE,
      GAN_BOULDER_DROP_ELBOW,
    ] as const,
  ],
  [
    TrigramStance.GON,
    [
      GON_GROUND_SWEEP_STRIKE,
      GON_EARTHQUAKE_STOMP,
      GON_ROOTING_TAKEDOWN,
      GON_QUICKSAND_GRAB,
      GON_TECTONIC_SLAM,
    ] as const,
  ],
]);

/**
 * All attack animations in a single map for easy lookup
 *
 * @korean 모든공격애니메이션
 */
export const ALL_ATTACK_ANIMATIONS = new Map<string, SkeletalAnimation>([
  // GEON (Heaven)
  ["geon_bone_breaking_strike_1", GEON_BONE_BREAKING_STRIKE_1],
  ["geon_thunderous_uppercut", GEON_THUNDEROUS_UPPERCUT],
  ["geon_crushing_elbow", GEON_CRUSHING_ELBOW],
  ["geon_descending_hammer", GEON_DESCENDING_HAMMER],
  ["geon_splitting_palm", GEON_SPLITTING_PALM],
  // TAE (Lake)
  ["tae_wrist_lock_strike", TAE_WRIST_LOCK_STRIKE],
  ["tae_flowing_arm_bar", TAE_FLOWING_ARM_BAR],
  ["tae_spiral_shoulder_throw", TAE_SPIRAL_SHOULDER_THROW],
  ["tae_rippling_elbow", TAE_RIPPLING_ELBOW],
  ["tae_finger_lock_twist", TAE_FINGER_LOCK_TWIST],
  // LI (Fire)
  ["li_burning_finger_strike_1", LI_BURNING_FINGER_STRIKE_1],
  ["li_solar_plexus_spear", LI_SOLAR_PLEXUS_SPEAR],
  ["li_phoenix_eye_strike", LI_PHOENIX_EYE_STRIKE],
  ["li_temple_spike", LI_TEMPLE_SPIKE],
  ["li_blazing_nerve_chain", LI_BLAZING_NERVE_CHAIN],
  // JIN (Thunder)
  ["jin_lightning_straight", JIN_LIGHTNING_STRAIGHT],
  ["jin_shocking_hammer_fist", JIN_SHOCKING_HAMMER_FIST],
  ["jin_explosive_knee", JIN_EXPLOSIVE_KNEE],
  ["jin_thunder_clap_palm", JIN_THUNDER_CLAP_PALM],
  ["jin_shocking_low_kick", JIN_SHOCKING_LOW_KICK],
  // SON (Wind)
  ["son_whirlwind_combo_1", SON_WHIRLWIND_COMBO_1],
  ["son_pressure_point_chain", SON_PRESSURE_POINT_CHAIN],
  ["son_penetrating_palm_rush", SON_PENETRATING_PALM_RUSH],
  ["son_gale_force_rush", SON_GALE_FORCE_RUSH],
  ["son_cutting_wind_palm", SON_CUTTING_WIND_PALM],
  // GAM (Water)
  ["gam_flowing_river_strike", GAM_FLOWING_RIVER_STRIKE],
  ["gam_tidal_wave_palm", GAM_TIDAL_WAVE_PALM],
  ["gam_whirlpool_counter", GAM_WHIRLPOOL_COUNTER],
  ["gam_undertow_pull", GAM_UNDERTOW_PULL],
  ["gam_splash_knee", GAM_SPLASH_KNEE],
  // GAN (Mountain)
  ["gan_fortress_counter_strike", GAN_FORTRESS_COUNTER_STRIKE],
  ["gan_avalanche_hammer", GAN_AVALANCHE_HAMMER],
  ["gan_stone_wall_thrust", GAN_STONE_WALL_THRUST],
  ["gan_iron_wall_block_strike", GAN_IRON_WALL_BLOCK_STRIKE],
  ["gan_boulder_drop_elbow", GAN_BOULDER_DROP_ELBOW],
  // GON (Earth)
  ["gon_ground_sweep_strike", GON_GROUND_SWEEP_STRIKE],
  ["gon_earthquake_stomp", GON_EARTHQUAKE_STOMP],
  ["gon_rooting_takedown", GON_ROOTING_TAKEDOWN],
  ["gon_quicksand_grab", GON_QUICKSAND_GRAB],
  ["gon_tectonic_slam", GON_TECTONIC_SLAM],
]);

/**
 * Get attack animations for a specific stance
 *
 * @param stance - Trigram stance
 * @returns Array of 5 attack animations for the stance
 *
 * @example
 * ```typescript
 * const geonAttacks = getAttackAnimationsForStance(TrigramStance.GEON);
 * console.log(geonAttacks[0].koreanName); // "건 뼈부러뜨리기 1"
 * ```
 *
 * @korean 자세공격애니메이션가져오기
 */
export function getAttackAnimationsForStance(
  stance: TrigramStance,
): readonly SkeletalAnimation[] {
  return ATTACK_ANIMATIONS_BY_STANCE.get(stance) ?? [];
}

/**
 * Get an attack animation by name
 *
 * @param name - Animation name
 * @returns Skeletal animation or undefined
 *
 * @korean 공격애니메이션가져오기
 */
export function getAttackAnimation(
  name: string,
): SkeletalAnimation | undefined {
  return ALL_ATTACK_ANIMATIONS.get(name);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CANONICAL IK COMBAT & TECHNIQUE CLIPS
// ═══════════════════════════════════════════════════════════════════════════════
//
// Dedicated non-looping IK-authored clips for all 193 timed combat `AnimationType`
// values (every `AnimationType` except the 14 locomotion/idle/stance types) and all
// 87 technique IDs (66 Korean technique IDs ∪ 21 archetype `TechniqueId`s).
//
// Conventions (fighter-local space: ground Y = 0, forward = +Z, left = -X):
// - `CANONICAL_COMBAT_ANIMATIONS` keys are the 193 combat `AnimationType` strings
//   and populate `ANIMATION_REGISTRY` (so `getAnimationByType(at)` returns them).
//   Each clip has `.name === at` and a peak keyframe at exactly
//   `getAnimationHitTiming(at).hitWindow.peakTime`.
// - `CANONICAL_TECHNIQUE_ID_ANIMATIONS` keys are the 87 technique IDs. Each clip has
//   `.name === id`, is distinct from the shared `AnimationType` clip objects, and
//   peaks at `getAnimationHitTiming(getAnimationTypeForTechnique(id)).hitWindow.peakTime`
//   — the exact AnimationType and peakTime `useCombatActions` passes to
//   `CombatSystem.resolveAttack`.
// - All limb placement comes from `canonicalPoseToKeyframe` IK on `SkeletonRig`.
//   Five chronological keyframes: guard (0), windup, peak (`peakTime`), retract,
//   neutral recovery (`duration`), where `duration === keyframes.at(-1).time` and
//   `duration - peakTime` stays in [150, 250] ms so `validateRecoveryPhase` passes.

/** Non-combat `AnimationType` values that must NOT receive combat clips or timing. */
export const NON_COMBAT_ANIMATION_TYPES: ReadonlySet<string> = new Set([
  AnimationType.STEP_FORWARD,
  AnimationType.STEP_BACK,
  AnimationType.SIDESTEP,
  AnimationType.PIVOT,
  AnimationType.DUCK,
  AnimationType.LEAN,
  AnimationType.WALK,
  AnimationType.IDLE_STANCE,
  AnimationType.FORWARD_DASH,
  AnimationType.BACKWARD_RETREAT,
  AnimationType.SIDE_STEP,
  AnimationType.RECOVERY,
  AnimationType.IDLE,
  AnimationType.STANCE,
]);

export type CanonicalCombatFamily =
  | "punch"
  | "pressure"
  | "elbow"
  | "kick"
  | "low_kick"
  | "knee"
  | "throw"
  | "grapple"
  | "block"
  | "parry";

const CANONICAL_FAMILY_NAMES_KR: Record<CanonicalCombatFamily, string> = {
  punch: "권격",
  pressure: "급소 타격",
  elbow: "팔꿈치 타격",
  kick: "발차기",
  low_kick: "하단 발차기",
  knee: "무릎 타격",
  throw: "던지기",
  grapple: "관절기",
  block: "막기",
  parry: "받아넘기기",
};

const CANONICAL_SPECIAL_NAMES_KR: Readonly<Record<string, string>> = {
  jab: "잽",
  cross: "크로스",
  hook: "훅",
  uppercut: "어퍼컷",
  front_kick: "앞차기",
  roundhouse_kick: "돌려차기",
  side_kick: "옆차기",
  back_kick: "뒤차기",
  low_kick: "로우킥",
  spear_hand_strike: "창손 찌르기",
  palm_strike: "손바닥 타격",
  block: "기본 막기",
};

/** Linear kick keys in ALL_ANIMATIONS that intentionally keep hips square. */
const CANONICAL_LINEAR_KICK_KEYS: ReadonlySet<string> = new Set([
  "front_kick",
  "jumping_kick",
  "geon_frontal_kick",
  "geon_axe_kick",
  "jin_jumping_front_kick",
  "movement_kick_feint",
  "jin_shocking_low_kick",
]);

/** Result of name-based family classification: the family plus whether a keyword matched. */
interface FamilyClassification {
  readonly family: CanonicalCombatFamily;
  /** False only when nothing matched and the generic punch default was used. */
  readonly matched: boolean;
}

/**
 * Punch subtypes that count as an explicit match (they are deliberate strikes,
 * not the fall-through default).
 */
const PUNCH_SUBTYPE_PATTERN =
  /(hook|cross|uppercut|rising|hammer|overhand|axe_fist)/;

/**
 * Name-only classification of an AnimationType or technique ID into a
 * biomechanical family.
 *
 * `matched === false` means the name carried no keyword and the generic punch
 * default applies — {@link getCanonicalCombatFamily} may then defer to the
 * technique's declared combat AnimationType.
 */
function classifyCanonicalFamily(name: string): FamilyClassification {
  const n = name.toLowerCase();
  if (
    n.includes("elbow_lock") ||
    n.includes("hyperextend") ||
    n.includes("arm_bar") ||
    n.includes("jaw_dislocation") ||
    n.includes("dislocation")
  ) {
    return { family: "grapple", matched: true };
  }
  // Punch-style table wins next: a Korean punch style fully determines the
  // biomechanical family, so a backfist (`li_temple_strike`) is a punch and a
  // palm press (`geon_palm_strike`) is a pressure strike regardless of the
  // English words in the technique's name.
  const punchFamily = getPunchFamily(n);
  if (punchFamily) {
    return { family: punchFamily, matched: true };
  }
  // Reversal strikes are counters, not blocks: check before the block keywords.
  if (n.includes("counter_strike")) {
    return { family: "punch", matched: true };
  }
  if (
    n.includes("block") ||
    n.includes("defense") ||
    n.includes("fortress") ||
    n.includes("immovable") ||
    n.includes("takedown_counter") || // documented "Takedown defense" (gon)
    n === "iron_defense" ||
    n === "gan_immovable_stance" ||
    n === "musa_iron_defense"
  ) {
    return { family: "block", matched: true };
  }
  if (n.includes("parry") || n.includes("deflect")) {
    return { family: "parry", matched: true };
  }
  // Kick-style table next: it knows the difference between a knee strike and a
  // knee-high kick, and between a leg sweep and a sweep defence, so the
  // keyword heuristics below only handle keys the table does not know.
  const kickFamily = getKickFamily(n);
  if (kickFamily) {
    return { family: kickFamily, matched: true };
  }
  if (
    n.includes("sweep") ||
    n.includes("reap") ||
    n.includes("achilles") || // achilles attack severs the calf (darkops)
    n.includes("low_kick") ||
    n.includes("femoral") || // femoral nerve strike is a low kick (darkops)
    n.includes("sciatic") // sciatic nerve strike attacks the leg
  ) {
    return { family: "low_kick", matched: true };
  }
  if (
    n.includes("kick") ||
    n.includes("chagi") ||
    n.includes("roundhouse") ||
    n.includes("sidekick") ||
    n.includes("stomp") ||
    n.includes("spinning_hook") || // AI generic special: a spinning hook KICK (leg reach)
    n.includes("rapid_footwork") // Taekyon footwork chain (son_rapid_footwork + type key)
  ) {
    return { family: "kick", matched: true };
  }
  if (n.includes("knee")) {
    return { family: "knee", matched: true };
  }
  if (n.includes("elbow")) {
    return { family: "elbow", matched: true };
  }
  if (
    n.includes("throw") ||
    n.includes("slam") ||
    n.includes("takedown")
  ) {
    return { family: "throw", matched: true };
  }
  if (
    n.includes("lock") ||
    n.includes("choke") ||
    n.includes("clinch") ||
    n.includes("grapple") ||
    n.includes("embrace") ||
    n.includes("manipulation") ||
    n.includes("finger_break") ||
    n.includes("wrist_twist") ||
    n.includes("hold") ||
    n.includes("ankle_pick") ||
    n.includes("carotid") || // carotid CHOKE, not a pressure strike (darkops_silent_carotid)
    n.includes("cervical") // cervical twist neck crank
  ) {
    return { family: "grapple", matched: true };
  }
  if (
    n.includes("pressure") ||
    n.includes("nerve") ||
    n.includes("throat") ||
    n.includes("eye") ||
    n.includes("solar_plexus") ||
    n.includes("liver") ||
    n.includes("spleen") ||
    n.includes("jugular") ||
    n.includes("larynx") ||
    n.includes("occipital") ||
    n.includes("phoenix") ||
    n.includes("palm") ||
    n.includes("push") || // palm-heel push (son_flowing_push, FLOWING_PUSH)
    n.includes("spear_hand") ||
    n.includes("spear") || // spear-hand thrust (li_flame_spear)
    n.includes("brachial") || // brachial plexus nerve strike
    n.includes("ear") || // cupped-palm ear strike
    n.includes("finger_strike")
  ) {
    return { family: "pressure", matched: true };
  }
  if (PUNCH_SUBTYPE_PATTERN.test(n)) {
    return { family: "punch", matched: true };
  }
  return { family: "punch", matched: false };
}

/**
 * Classify an AnimationType or technique ID into a biomechanical family.
 *
 * Resolution order:
 *  1. Name keywords (e.g. "roundhouse" → kick, "wrist_lock" → grapple).
 *  2. When the name carries no keyword, the technique's declared combat
 *     `AnimationType` (via `getAnimationTypeForTechnique`) — so technique IDs
 *     like `li_temple_strike` (TEMPLE_ELBOW) or `gon_ground_pound` (SLAM)
 *     render their declared technique instead of the generic punch.
 *  3. Generic punch default.
 */
export function getCanonicalCombatFamily(name: string): CanonicalCombatFamily {
  const direct = classifyCanonicalFamily(name);
  if (direct.matched) return direct.family;
  const mappedType = getAnimationTypeForTechnique(name);
  if (mappedType) {
    const byType = classifyCanonicalFamily(String(mappedType));
    if (byType.matched) return byType.family;
  }
  return "punch";
}

/**
 * Kick style driving a combat clip, resolved from a technique ID, an
 * `AnimationType` key, or a keyword. Returns `null` for non-kicks.
 *
 * @korean 발차기유형해석
 */
export function resolveCanonicalKickStyle(name: string): KickStyle | null {
  return getKickStyle(name);
}

/** Families whose peak is delivered on one leg while FOOT_L stays planted. */
export function canonicalIsOneLegged(family: CanonicalCombatFamily): boolean {
  return family === "kick" || family === "low_kick" || family === "knee";
}

/** Planted FOOT_* target height giving level boot soles on all 5 archetypes. */
const PLANTED_FOOT_Y = 0.044;

/** Deeper floor contact when a punch loads the legs (uppercut/overhand/hammer). */
const LOADED_FOOT_Y = PLANTED_FOOT_Y - 0.006;

/** A style's pose overrides for one clip phase (merged over the canonical guard). */
type PunchPhasePose = Partial<CanonicalPose>;

/**
 * One punch style's authored mechanics across the whole clip.
 *
 * Unlike the older peak-only strike signatures, these overrides apply to the
 * windup, impact, *and* retract poses, so a Taekwondo backfist and a Hapkido
 * palm press differ throughout the motion — not just for a single frame.
 *
 * @korean 주먹유형역학
 */
export interface PunchStyleMechanics {
  readonly windup: PunchPhasePose;
  readonly peak: PunchPhasePose;
  readonly retract: PunchPhasePose;
}

/** Support-foot target height during one-legged kicks (slight heel/pivot shift). */
const KICK_SUPPORT_FOOT_Y = 0.04;

/**
 * Authored windup/impact/retract mechanics for every Korean punch style.
 *
 * Conventions match {@link canonicalGuardPose}: fighter-local space, forward
 * `+Z`, left `-X`, ground `Y = 0`. Hand targets are IK goals for the wrist
 * origin; elbow poles steer the striking arm's bend plane.
 *
 * 주먹 유형별 준비·정점·회수 자세 (팔꿈치 방향과 손 위치 포함).
 *
 * @korean 주먹유형역학표
 */
export const PUNCH_STYLE_MECHANICS: Readonly<
  Record<PunchStyle, PunchStyleMechanics>
> = {
  // 정권지르기 — rear straight, full hip drive (the baseline punch).
  straight: {
    windup: {
      pelvisRot: [0.08, -0.2, 0],
      rightHand: [0.2, 1.4, 0.3],
      rightElbowPole: [0.4, -0.85, 0.12],
      leftHand: [-0.18, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.04],
      pelvisRot: [0.06, -0.32, 0],
      rightHand: [0.12, 1.46, 0.84],
      rightElbowPole: [0.4, -0.85, 0.12],
      leftHand: [-0.18, 1.42, 0.32],
    },
    retract: {
      pelvisRot: [0.06, -0.08, 0],
      rightHand: [0.18, 1.44, 0.44],
      leftHand: [-0.18, 1.42, 0.32],
    },
  },

  // 반대정권지르기 — opposite (left) power straight: full shoulder unwind.
  cross: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.08, -0.52, 0],
      leftHand: [-0.22, 1.38, 0.22],
      leftElbowPole: [-0.4, -0.85, 0.15],
      rightHand: [0.2, 1.44, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.06],
      pelvisRot: [0.1, 0.36, 0],
      leftHand: [-0.06, 1.44, 0.92],
      leftElbowPole: [-0.4, -0.85, 0.15],
      rightHand: [0.2, 1.44, 0.28],
      leftFoot: [-0.2, PLANTED_FOOT_Y, -0.04],
    },
    retract: {
      pelvisRot: [0.09, 0.06, 0],
      leftHand: [-0.18, 1.42, 0.4],
      rightHand: [0.2, 1.44, 0.28],
    },
  },

  // 앞손지르기 — lead-hand snap: less hip rotation, faster recovery.
  lead_straight: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.07, 0.14, 0],
      leftHand: [-0.18, 1.4, 0.28],
      leftElbowPole: [-0.4, -0.85, 0.1],
      rightHand: [0.14, 1.46, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.05, 0.24, 0],
      leftHand: [-0.1, 1.44, 0.86],
      leftElbowPole: [-0.4, -0.85, 0.12],
      rightHand: [0.14, 1.46, 0.38],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, 0.1, 0],
      leftHand: [-0.16, 1.42, 0.4],
      rightHand: [0.14, 1.45, 0.4],
    },
  },

  // 받아치기 — weight settles back first, then a compact snapping return.
  counter: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.3, 0],
      rightHand: [0.22, 1.42, 0.26],
      rightElbowPole: [0.45, -0.7, 0.05],
      leftHand: [-0.12, 1.44, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.06, -0.2, 0],
      rightHand: [0.14, 1.46, 0.72],
      rightElbowPole: [0.42, -0.8, 0.15],
      leftHand: [-0.16, 1.44, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.035, 0.01],
      pelvisRot: [0.07, -0.04, 0],
      rightHand: [0.18, 1.44, 0.4],
      leftHand: [-0.16, 1.43, 0.32],
    },
  },

  // 갈고리주먹 — hips reverse past neutral; the fist swings on an arc.
  hook: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.06, -0.55, 0],
      rightHand: [0.24, 1.42, 0.46],
      rightElbowPole: [0.85, -0.3, -0.1],
      leftHand: [-0.14, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.05],
      pelvisRot: [0.08, 0.24, 0],
      rightHand: [0.02, 1.46, 0.78],
      rightElbowPole: [0.85, -0.25, 0.45],
      leftHand: [-0.14, 1.42, 0.32],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.07, 0, 0],
      rightHand: [0.2, 1.44, 0.44],
      rightElbowPole: [0.7, -0.27, 0.22],
      leftHand: [-0.14, 1.42, 0.32],
    },
  },

  // 올려치기 — knee/hip load, then the fist climbs from hip to chin.
  uppercut: {
    windup: {
      pelvisOffset: [0, -0.08, 0],
      pelvisRot: [0.1, 0.35, 0],
      spineUpperRot: [-0.02, -0.02, 0],
      rightHand: [0.18, 1.2, 0.5],
      rightElbowPole: [0.3, -1, 0.25],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    peak: {
      pelvisOffset: [0, -0.06, 0.05],
      pelvisRot: [0.04, -0.24, 0],
      spineUpperRot: [0.1, -0.04, 0],
      rightHand: [0.06, 1.56, 0.72],
      rightElbowPole: [0.35, -1, 0.25],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.06, -0.06, 0],
      rightHand: [0.2, 1.42, 0.4],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.21, PLANTED_FOOT_Y, -0.17],
      rightFoot: [0.21, PLANTED_FOOT_Y, 0.2],
    },
  },

  // 엎어지르기 — cocked above the guard, then driven down-forward.
  overhand: {
    windup: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.36, 0],
      spineUpperRot: [-0.1, -0.05, 0],
      rightHand: [0.28, 1.72, 0.34],
      rightElbowPole: [0.55, -0.5, 0.75],
      leftHand: [-0.14, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.06],
      pelvisRot: [0.12, -0.26, 0],
      spineUpperRot: [0.16, -0.1, 0],
      rightHand: [0.16, 1.4, 0.86],
      rightElbowPole: [0.55, -0.5, 0.75],
      leftHand: [-0.14, 1.42, 0.32],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.08, -0.06, 0],
      spineUpperRot: [0.04, -0.07, 0],
      rightHand: [0.2, 1.5, 0.44],
      leftHand: [-0.14, 1.42, 0.32],
    },
  },

  // 등주먹치기 — elbow flares high, fist whips across at temple height.
  backfist: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.05, 0.45, 0],
      rightHand: [0.3, 1.5, 0.26],
      rightElbowPole: [0.75, 0.35, 0.3],
      leftHand: [-0.16, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [0.07, -0.38, 0],
      rightHand: [0.5, 1.52, 0.78],
      rightElbowPole: [0.75, 0.35, 0.3],
      leftHand: [-0.16, 1.42, 0.32],
      shoulderRRot: [-0.32, 0, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      rightHand: [0.3, 1.46, 0.4],
      rightElbowPole: [0.7, 0.1, 0.24],
      leftHand: [-0.16, 1.42, 0.32],
    },
  },

  // 메주먹치기 — crown-high chamber, spine folds, fist drops vertically.
  hammer: {
    windup: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.3, 0],
      spineUpperRot: [-0.08, -0.04, 0],
      rightHand: [0.24, 1.62, 0.32],
      rightElbowPole: [0.4, -1, 0.4],
      leftHand: [-0.14, 1.4, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.05],
      pelvisRot: [0.1, -0.22, 0],
      spineUpperRot: [0.14, -0.08, 0],
      rightHand: [0.1, 1.32, 0.8],
      rightElbowPole: [0.4, -1, 0.4],
      leftHand: [-0.14, 1.4, 0.32],
      leftFoot: [-0.22, LOADED_FOOT_Y, -0.16],
      rightFoot: [0.21, LOADED_FOOT_Y, 0.22],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.04, 0],
      spineUpperRot: [0.03, -0.06, 0],
      rightHand: [0.2, 1.44, 0.44],
      leftHand: [-0.14, 1.4, 0.32],
    },
  },

  // 일지권 — minimal hip turn, one knuckle threaded down a nerve line.
  knuckle: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.14, 0],
      spineUpperRot: [0.02, -0.02, 0],
      rightHand: [0.22, 1.48, 0.24],
      rightElbowPole: [0.5, -0.8, -0.05],
      leftHand: [-0.2, 1.4, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.05, -0.18, 0],
      spineUpperRot: [0.03, -0.03, 0],
      rightHand: [0.1, 1.5, 0.9],
      rightElbowPole: [0.45, -0.9, 0.1],
      leftHand: [-0.18, 1.4, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.05, 0],
      rightHand: [0.2, 1.46, 0.42],
      leftHand: [-0.19, 1.4, 0.3],
    },
  },

  // 손끝찌르기 — squared shoulders, fingertips lead, opposite hand hikite.
  spear_hand: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.12, 0],
      rightHand: [0.26, 1.44, 0.2],
      rightElbowPole: [0.5, -0.8, -0.2],
      leftHand: [-0.16, 1.36, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.07],
      pelvisRot: [0.05, -0.3, 0],
      rightHand: [0.06, 1.48, 0.94],
      rightElbowPole: [0.35, -0.85, 0.2],
      leftHand: [-0.2, 1.34, 0.2],
      shoulderRRot: [-0.42, 0, 0.12],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightHand: [0.18, 1.44, 0.44],
      leftHand: [-0.18, 1.38, 0.3],
    },
  },

  // 장권 — palm heel drives from the shoulder line, wrist cocked back.
  palm_heel: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.06, 0.34, 0],
      rightHand: [0.24, 1.4, 0.22],
      rightElbowPole: [0.5, -0.8, -0.3],
      leftHand: [-0.16, 1.42, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.07],
      pelvisRot: [0.08, -0.3, 0],
      rightHand: [0.06, 1.4, 0.86],
      rightElbowPole: [0.35, -0.85, 0.12],
      leftHand: [-0.16, 1.42, 0.32],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.1, 0],
      rightHand: [0.2, 1.44, 0.46],
      leftHand: [-0.16, 1.42, 0.32],
    },
  },

  // 손날치기 — lead hand edge, shoulders keep the strike inside the guard.
  knife_hand: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.06, 0.2, 0],
      leftHand: [-0.24, 1.5, 0.24],
      leftElbowPole: [-0.6, -0.6, 0.1],
      rightHand: [0.14, 1.44, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.06, 0.3, 0],
      leftHand: [-0.06, 1.48, 0.86],
      leftElbowPole: [-0.45, -0.75, 0.2],
      rightHand: [0.16, 1.42, 0.34],
      shoulderLRot: [-0.36, 0, -0.18],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, 0.12, 0],
      leftHand: [-0.18, 1.44, 0.4],
      rightHand: [0.15, 1.43, 0.38],
    },
  },

  // 급소누르기 — short penetrating press, weight forward, hips almost square.
  finger_press: {
    windup: {
      pelvisOffset: [0, -0.03, -0.01],
      pelvisRot: [0.05, 0.08, 0],
      spineUpperRot: [0.04, 0, 0],
      rightHand: [0.18, 1.46, 0.34],
      rightElbowPole: [0.45, -0.9, 0],
      leftHand: [-0.18, 1.42, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.06],
      pelvisRot: [0.05, -0.1, 0],
      spineUpperRot: [0.08, -0.02, 0],
      rightHand: [0.08, 1.46, 0.74],
      rightElbowPole: [0.4, -0.95, 0.05],
      leftHand: [-0.18, 1.42, 0.34],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.05, -0.03, 0],
      rightHand: [0.18, 1.44, 0.42],
      leftHand: [-0.18, 1.42, 0.34],
    },
  },

  // 두손밀기 — Taekkyon shove: both palms press, hips square, weight forward.
  two_palm_push: {
    windup: {
      pelvisOffset: [0, -0.05, -0.04],
      pelvisRot: [0.08, 0.2, 0],
      leftHand: [-0.16, 1.4, 0.24],
      rightHand: [0.16, 1.4, 0.28],
      leftElbowPole: [-0.55, -0.85, -0.1],
      rightElbowPole: [0.55, -0.85, -0.1],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.08],
      pelvisRot: [0.08, -0.02, 0],
      // Palm goals raised for the grounded vital frame (sternum 1.58 m):
      // pelvis-frame goals land ~0.1 m lower in FK, so 1.38 goals put both
      // palms at chest height (1.27 m FK) under the sternum they target.
      leftHand: [-0.12, 1.62, 0.88],
      rightHand: [0.12, 1.62, 0.9],
      leftElbowPole: [-0.5, -0.8, 0.2],
      rightElbowPole: [0.5, -0.8, 0.2],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.08, 0.1, 0],
      leftHand: [-0.15, 1.4, 0.38],
      rightHand: [0.15, 1.4, 0.42],
      leftElbowPole: [-0.5, -0.85, 0],
      rightElbowPole: [0.5, -0.85, 0],
    },
  },

  // 연타 — torso keeps rotating; the second hand follows the first.
  flurry: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.28, 0],
      rightHand: [0.24, 1.42, 0.26],
      rightElbowPole: [0.5, -0.8, 0],
      leftHand: [-0.16, 1.44, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.06, -0.12, 0],
      spineUpperRot: [0.06, 0.25, 0],
      rightHand: [0.04, 1.48, 0.8],
      rightElbowPole: [0.4, -0.85, 0.15],
      leftHand: [-0.12, 1.44, 0.58],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.2, 0],
      rightHand: [0.18, 1.46, 0.46],
      leftHand: [-0.16, 1.42, 0.4],
    },
  },
};

/**
 * Authored windup/impact/retract mechanics for every Korean kick style.
 *
 * Conventions match {@link canonicalGuardPose}: fighter-local space, forward
 * `+Z`, left `-X`, ground `Y = 0`, LEFT leg planted as the support leg. The
 * right foot is the kicking foot; its target drives the whole leg chain, so the
 * chamber → extension → recovery arc is authored directly.
 *
 * `bodyYaw` is *not* set here — the clip builder adds the style's authored spin
 * (0 or a full turn) so every phase of a rotational kick turns the same amount
 * proportionally, and the neutral keyframe finishes the turn instead of
 * unwinding it.
 *
 * 주먹유형과 동일한 방식으로 발차기 유형별 준비·정점·회수 자세를 정의한다.
 * 지지발은 왼발, 차는 발은 오른발이며 회전량은 클립 생성 단계에서 더한다.
 *
 * @korean 발차기유형역학표
 */
export const KICK_STYLE_MECHANICS: Readonly<
  Record<KickStyle, PunchStyleMechanics>
> = {
  // 앞차기 — chamber the knee, then snap the shin straight out.
  front: {
    windup: {
      pelvisRot: [0.06, 0.16, 0],
      rightFoot: [0.14, 0.62, 0.24],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.12,
      rightHand: [0.2, 1.4, 0.36],
      leftHand: [-0.2, 1.38, 0.34],
    },
    peak: {
      // Support leg extends at contact (지지다리 신전): the pelvis rises
      // from the guard keyframe's −0.03 dip so the foot goal stays
      // reachable from deep guards (Geon/Li anchored pelvis sits
      // 0.11-0.17 m below neutral; without the rise the goal clamped
      // short and low against the solar plexus vital). Capped at offset
      // 0 — grounded-kick pelvis must not leave the floor in the raw clip.
      pelvisOffset: [0, 0.0, 0.03],
      pelvisRot: [-0.06, -0.18, 0],
      // Foot at solar-plexus height (명치 ~1.2 m on the reference build) with
      // the shin snapping horizontal — the previous 1.05 m goal sat beyond
      // straight-leg reach, so IK folded the knee above the foot and the
      // "kick" read as a knee lift with the toe dropped.
      rightFoot: [0.07, 1.2, 1.05],
      rightLegPole: [0.1, 0.45, 1],
      rightFootYaw: 0.05,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.34, 0.2],
      leftHand: [-0.22, 1.42, 0.3],
    },
    retract: {
      pelvisRot: [0.02, 0.02, 0],
      // Retract re-chambers at knee height (무릎을 끌어당김): the old low
      // retract goal let the slerp arc bow past peak extension ~10 ms
      // after contact at hip height (measured argmax h 0.99 vs peak 1.29).
      rightFoot: [0.1, 0.78, 0.3],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 밀차기 — high knee, flat sole, hips drive forward instead of snapping.
  push: {
    windup: {
      pelvisRot: [0.06, 0.14, 0],
      rightFoot: [0.12, 0.72, 0.2],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.1,
      rightHand: [0.2, 1.42, 0.4],
      leftHand: [-0.2, 1.4, 0.38],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.04, -0.1, 0],
      rightFoot: [0.06, 1.0, 1.02],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.38, 0.24],
      leftHand: [-0.24, 1.42, 0.28],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.03, 0.02, 0],
      rightFoot: [0.08, 0.55, 0.4],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.36],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 돌려차기 — chamber across the body, open the hip, whip the instep through.
  roundhouse: {
    windup: {
      pelvisRot: [0.06, 0.34, 0],
      // A reachable high chamber: the knee must rise above the hip before the
      // whip, rather than folding the foot into the hip with a low forward knee.
      rightFoot: [0.24, 0.7, 0.35],
      rightLegPole: [0, 1, 0.3],
      rightFootYaw: -0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.3,
      rightHand: [0.22, 1.44, 0.3],
      leftHand: [-0.18, 1.38, 0.42],
    },
    peak: {
      // Drive the pelvis back over the support foot while the instep whips
      // forward. This extends the leg through hip drive instead of buying
      // reach with an unreachable foot goal or leaving the knee folded.
      pelvisOffset: [0, -0.03, -0.21],
      pelvisRot: [-0.1, -0.9, 0],
      // Instep at floating-rib height (늑골 ~1.29 m) on the whip. The previous
      // 0.82 m goal with the pelvis forward left the hip-to-foot span short;
      // this reachable goal and backward weight drive give a straight strike
      // without increasing the fighter's root reach.
      rightFoot: [-0.05, 1.27, 0.87],
      rightLegPole: [0.1, 0.45, 1],
      rightFootYaw: -0.65,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.15,
      rightHand: [0.3, 1.3, 0.12],
      leftHand: [-0.24, 1.46, 0.44],
    },
    retract: {
      pelvisRot: [-0.04, -0.35, 0],
      rightFoot: [0.06, 0.66, 0.3],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.4, 0.28],
      leftHand: [-0.2, 1.4, 0.4],
    },
  },
  // 하단돌려차기 — same whip, but the arc stays below the waist.
  low: {
    windup: {
      pelvisRot: [0.05, 0.25, 0],
      rightFoot: [0.2, 0.34, 0.14],
      rightFootYaw: -0.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.36, 0.32],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.02, -0.5, 0],
      rightFoot: [-0.02, 0.4, 0.76],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.8,
      rightHand: [0.28, 1.3, 0.24],
      leftHand: [-0.22, 1.42, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, -0.2, 0],
      rightFoot: [0.12, 0.22, 0.2],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.4,
      rightHand: [0.24, 1.38, 0.3],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 아킬레스차기 — the heel opens wide and drives into the tendon from outside.
  low_achilles: {
    windup: {
      pelvisRot: [0.05, 0.32, -0.04],
      rightFoot: [0.28, 0.3, 0.05],
      rightFootYaw: -1.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.35,
      rightHand: [0.26, 1.34, 0.3],
      leftHand: [-0.18, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.06, 0.01],
      pelvisRot: [0.03, -0.55, -0.05],
      rightFoot: [0.16, 0.2, 0.52],
      rightFootYaw: -1.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.3, 1.28, 0.22],
      leftHand: [-0.24, 1.44, 0.38],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, -0.24, -0.02],
      rightFoot: [0.24, 0.2, 0.24],
      rightFootYaw: -0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.36, 0.28],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 무릎뼈차기 — a straight snap, so the hips stay square and the ball of the
  // foot spears forward instead of swinging across.
  low_kneecap: {
    windup: {
      pelvisRot: [0.06, 0.12, 0],
      rightFoot: [0.16, 0.44, 0.2],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.38, 0.34],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.05],
      pelvisRot: [0.04, -0.12, 0],
      rightFoot: [0.1, 0.46, 0.86],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.26, 1.34, 0.26],
      leftHand: [-0.2, 1.42, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.05, -0.08, 0],
      rightFoot: [0.14, 0.3, 0.24],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.24, 1.36, 0.3],
      leftHand: [-0.2, 1.4, 0.38],
    },
  },
  // 허벅지차기 — the instep chops *down* into the inner thigh, so the kicking
  // foot finishes lower than it starts and the hips lean over the target.
  low_femoral: {
    windup: {
      pelvisRot: [0.06, 0.4, 0.04],
      rightFoot: [0.28, 1.0, 0.16],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.3,
      rightHand: [0.28, 1.38, 0.3],
      leftHand: [-0.16, 1.42, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.08, 0.04],
      pelvisRot: [0.1, -0.6, 0.08],
      rightFoot: [0.05, 0.82, 0.58],
      rightFootYaw: -0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.9,
      rightHand: [0.3, 1.26, 0.2],
      leftHand: [-0.26, 1.44, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0.01],
      pelvisRot: [0.07, -0.26, 0.03],
      rightFoot: [0.2, 0.3, 0.22],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.36, 0.28],
      leftHand: [-0.2, 1.42, 0.36],
    },
  },
  // 좌골차기 — a shin swing that wraps behind the opponent, so the kicking foot
  // crosses past the centre line and the torso counter-rotates hard.
  low_sciatic: {
    windup: {
      pelvisRot: [0.05, 0.24, -0.03],
      rightFoot: [0.22, 0.3, 0.0],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.25,
      rightHand: [0.24, 1.36, 0.32],
      leftHand: [-0.2, 1.4, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.05, -0.75, -0.06],
      rightFoot: [-0.18, 0.24, 0.6],
      rightFootYaw: -1.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.32, 1.26, 0.18],
      leftHand: [-0.28, 1.46, 0.34],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0],
      pelvisRot: [0.04, -0.32, -0.02],
      rightFoot: [0.06, 0.24, 0.2],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.28, 1.32, 0.26],
      leftHand: [-0.24, 1.42, 0.34],
    },
  },
  // 옆차기 — chamber the heel at the chest, lean away, spear the blade out.
  side: {
    windup: {
      pelvisRot: [0.05, 0.15, -0.05],
      // Chamber at waist height: the slerp arc to the peak goal otherwise
      // reaches full forward extension ~15 ms early at hip height
      // (measured argmax h 1.04 vs peak 1.27).
      rightFoot: [0.2, 0.98, -0.1],
      rightFootYaw: 0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.18, 1.46, 0.24],
      leftHand: [-0.16, 1.34, 0.4],
    },
    peak: {
      // Support-leg extension rise, as in the front kick (capped at
      // offset 0 so the grounded clip keeps its pelvis on the floor).
      pelvisOffset: [0, 0.0, 0.02],
      pelvisRot: [-0.05, -0.58, -0.12],
      rightFoot: [0.3, 1.16, 1.0],
      rightFootYaw: 1.35,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.3,
      rightHand: [0.26, 1.36, 0.06],
      leftHand: [-0.26, 1.44, 0.3],
    },
    retract: {
      pelvisRot: [0.02, -0.2, -0.05],
      rightFoot: [0.22, 0.55, 0.2],
      rightFootYaw: 0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.24],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 뒤차기 — pivot a half turn (body yaw), then drive the heel backwards.
  back: {
    windup: {
      pelvisRot: [0.05, 0.3, 0],
      rightFoot: [0.18, 0.55, -0.05],
      rightFootYaw: 1.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.5,
      rightHand: [0.26, 1.42, 0.34],
      leftHand: [-0.24, 1.42, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [-0.06, -0.2, 0],
      rightFoot: [0.05, 1.26, 0.92],
      rightFootYaw: 2.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.2, 1.3, 0.5],
      leftHand: [-0.2, 1.35, 0.45],
    },
    retract: {
      pelvisRot: [0.02, 0.05, 0],
      rightFoot: [0.14, 0.5, 0.3],
      rightFootYaw: 1.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.22, 1.4, 0.36],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 내려차기 — raise the straight leg overhead, then chop the heel down.
  axe: {
    windup: {
      // Torso leans back to counter the raised leg (체중 중심 뒤로) instead of
      // standing square under a 1.9 m foot goal.
      pelvisRot: [-0.1, 0.12, 0],
      spineUpperRot: [-0.16, -0.02, 0],
      rightFoot: [0.05, 1.98, 0.24],
      // Knee pole up-forward: the raised leg is straight, knee pointing up
      // along the leg line (the default forward pole folds it under the shin).
      rightLegPole: [0, 0.95, 0.25],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.22, 1.5, 0.3],
      leftHand: [-0.2, 1.5, 0.28],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.12, -0.16, 0],
      spineUpperRot: [0.14, -0.06, 0],
      // Heel chops down the centre line at temple height along a near-straight
      // diagonal leg. The old [1.58, 0.74] goal was at full reach, so the
      // forward leg pole folded the knee low and the shin stood vertical —
      // a knee raise, not an axe blow.
      rightFoot: [0.04, 1.72, 0.72],
      rightLegPole: [0.05, 0.75, 0.55],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.26, 1.32, 0.42],
      leftHand: [-0.24, 1.34, 0.4],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.05, -0.1, 0],
      rightFoot: [0.06, 0.9, 0.5],
      rightLegPole: [0.1, 0.45, 0.8],
      rightFootYaw: 0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.24, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 반달차기 — outside-in crescent with the blade of the foot.
  crescent: {
    windup: {
      pelvisRot: [0.04, 0.4, -0.05],
      rightFoot: [0.6, 1.2, 0.35],
      rightFootYaw: 0.9,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.3,
      rightHand: [0.28, 1.44, 0.26],
      leftHand: [-0.18, 1.36, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.02, -0.55, 0.05],
      rightFoot: [-0.3, 1.5, 0.6],
      rightFootYaw: -0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.0,
      rightHand: [0.3, 1.32, 0.18],
      leftHand: [-0.24, 1.44, 0.42],
    },
    retract: {
      pelvisRot: [0.02, -0.2, 0],
      rightFoot: [0.1, 0.8, 0.4],
      rightFootYaw: -0.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.2, 1.4, 0.38],
    },
  },
  // 뒤후려차기 — full turn, straight leg lashed across at head height.
  spinning_hook: {
    windup: {
      pelvisRot: [0.05, 0.4, 0],
      rightFoot: [0.24, 0.55, 0.05],
      rightFootYaw: 0.6,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.44, 0.28],
      leftHand: [-0.26, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.05, -0.5, 0],
      rightFoot: [-0.12, 1.42, 0.78],
      rightFootYaw: -0.5,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.32, 1.28, 0.1],
      leftHand: [-0.26, 1.46, 0.4],
    },
    retract: {
      pelvisRot: [0.01, -0.2, 0],
      rightFoot: [0.12, 0.7, 0.2],
      rightFootYaw: -0.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.2, 1.42, 0.36],
    },
  },
  // 뒤돌려차기 — full turn, heel thrust at hip height on the way round.
  spinning_heel: {
    windup: {
      pelvisRot: [0.06, 0.45, 0],
      rightFoot: [0.2, 0.6, 0.0],
      rightFootYaw: 1.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.6,
      rightHand: [0.26, 1.42, 0.3],
      leftHand: [-0.24, 1.4, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [-0.08, -0.35, 0],
      rightFoot: [0.04, 1.0, 1.02],
      rightFootYaw: 1.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.1,
      rightHand: [0.24, 1.32, 0.18],
      leftHand: [-0.24, 1.42, 0.34],
    },
    retract: {
      pelvisRot: [0.02, -0.1, 0],
      rightFoot: [0.16, 0.55, 0.3],
      rightFootYaw: 0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.32],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 회오리차기 — jump, spin the whole body once, land the instep horizontally.
  tornado: {
    windup: {
      pelvisRot: [0.04, 0.45, 0],
      rightFoot: [0.26, 0.5, 0.05],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.26, 1.44, 0.28],
      leftHand: [-0.28, 1.4, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [-0.08, -0.4, 0],
      rightFoot: [-0.08, 1.52, 0.88],
      rightFootYaw: -0.7,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.34, 1.26, 0.14],
      leftHand: [-0.28, 1.46, 0.4],
    },
    retract: {
      pelvisRot: [-0.02, -0.15, 0],
      rightFoot: [0.1, 0.62, 0.25],
      rightFootYaw: -0.4,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.7,
      rightHand: [0.26, 1.38, 0.3],
      leftHand: [-0.22, 1.42, 0.36],
    },
  },
  // 뛰어앞차기 — the front kick, thrown in flight.
  jumping_front: {
    windup: {
      pelvisRot: [0.05, 0.18, 0],
      rightFoot: [0.12, 0.66, 0.26],
      rightFootYaw: -0.15,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.12,
      rightHand: [0.2, 1.42, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [-0.06, -0.2, 0],
      rightFoot: [0.05, 1.12, 0.98],
      rightFootYaw: 0.05,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.05,
      rightHand: [0.24, 1.32, 0.18],
      leftHand: [-0.22, 1.42, 0.3],
    },
    retract: {
      pelvisRot: [0.02, 0, 0],
      rightFoot: [0.1, 0.55, 0.3],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.1,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 날아옆차기 — the side kick, thrown sideways in flight.
  flying_side: {
    windup: {
      pelvisRot: [0.05, 0.25, -0.05],
      rightFoot: [0.2, 0.8, -0.05],
      rightFootYaw: 1.0,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.4,
      rightHand: [0.18, 1.46, 0.24],
      leftHand: [-0.16, 1.34, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.02, 0.03],
      pelvisRot: [-0.06, -0.58, -0.1],
      rightFoot: [0.32, 1.05, 1.05],
      rightFootYaw: 1.3,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 1.2,
      rightHand: [0.26, 1.34, 0.04],
      leftHand: [-0.26, 1.44, 0.3],
    },
    retract: {
      pelvisRot: [0.02, -0.2, -0.04],
      rightFoot: [0.2, 0.6, 0.2],
      rightFootYaw: 0.8,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.6,
      rightHand: [0.24, 1.4, 0.24],
      leftHand: [-0.2, 1.4, 0.36],
    },
  },
  // 다리걸기 — drop the hips and reap the support leg.
  sweep: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.04, 0.3, 0],
      rightFoot: [0.16, 0.3, 0.1],
      rightFootYaw: -0.3,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 0.3,
      rightHand: [0.26, 1.28, 0.3],
      leftHand: [-0.24, 1.3, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.13, 0.02],
      pelvisRot: [0.06, -0.85, 0],
      rightFoot: [-0.1, 0.14, 0.85],
      rightFootYaw: -0.6,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 1.0,
      rightHand: [0.34, 1.14, 0.2],
      leftHand: [-0.3, 1.2, 0.28],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0],
      pelvisRot: [0.04, -0.35, 0],
      rightFoot: [0.08, 0.2, 0.3],
      rightFootYaw: -0.4,
      leftFoot: [-0.24, KICK_SUPPORT_FOOT_Y, -0.02],
      leftFootYaw: 0.6,
      rightHand: [0.28, 1.3, 0.3],
      leftHand: [-0.24, 1.32, 0.32],
    },
  },
  // 짓밟기 — knee lift, then the sole drives straight down.
  stomp: {
    windup: {
      pelvisOffset: [0, -0.02, 0],
      pelvisRot: [0.04, 0.1, 0],
      rightFoot: [0.1, 0.86, 0.28],
      rightFootYaw: 0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.4, 0.34],
      leftHand: [-0.18, 1.34, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.04, -0.05, 0],
      rightFoot: [0.08, 0.16, 0.52],
      rightFootYaw: 0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.15,
      rightHand: [0.26, 1.32, 0.3],
      leftHand: [-0.22, 1.3, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.04, 0.05, 0],
      rightFoot: [0.1, 0.3, 0.28],
      rightFootYaw: 0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.02],
      leftFootYaw: 0.15,
      rightHand: [0.24, 1.38, 0.32],
      leftHand: [-0.2, 1.38, 0.34],
    },
  },
  // 발놀림 — quick low snaps off the lead leg, kept low and fast.
  footwork: {
    windup: {
      pelvisRot: [0.04, 0.14, 0],
      rightFoot: [0.12, 0.3, 0.16],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.12,
      rightHand: [0.22, 1.42, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.02, -0.15, 0],
      rightFoot: [0.06, 0.55, 0.72],
      rightFootYaw: -0.1,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.2,
      rightHand: [0.24, 1.38, 0.26],
      leftHand: [-0.2, 1.4, 0.36],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.04, -0.05, 0],
      rightFoot: [0.1, 0.25, 0.2],
      rightFootYaw: -0.2,
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.04],
      leftFootYaw: 0.15,
      rightHand: [0.22, 1.4, 0.34],
      leftHand: [-0.2, 1.4, 0.34],
    },
  },
  // 무릎차기 — clinch posture, hips turn, knee drives up.
  knee: {
    windup: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.04, 0.3, 0],
      rightFoot: [0.12, 0.16, -0.06],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.64],
      leftHand: [-0.14, 1.32, 0.64],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.06],
      pelvisRot: [0.04, -0.28, 0],
      rightFoot: [0.09, 0.56, 0.56],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.64],
      leftHand: [-0.14, 1.32, 0.64],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.05, 0],
      pelvisRot: [0.04, -0.1, 0],
      rightFoot: [0.12, 0.24, 0.05],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightHand: [0.14, 1.32, 0.6],
      leftHand: [-0.14, 1.32, 0.6],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },

  // 클린치무릎 — collar tie: the hands pull the opponent down while the knee
  // rises, so the pelvis sinks and travels forward instead of staying upright.
  knee_clinch: {
    windup: {
      pelvisOffset: [0, -0.07, -0.02],
      pelvisRot: [0.06, 0.22, 0],
      rightFoot: [0.1, 0.2, -0.05],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.5, 0.5],
      leftHand: [-0.12, 1.5, 0.5],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.12],
      pelvisRot: [0.06, -0.24, 0],
      rightFoot: [0.06, 0.7, 0.5],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.42, 0.46],
      leftHand: [-0.12, 1.42, 0.46],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightFoot: [0.1, 0.3, 0.06],
      leftFoot: [-0.18, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.12, 1.46, 0.48],
      leftHand: [-0.12, 1.46, 0.48],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 신장무릎 — side body lock: the torso is already turned away and the knee
  // travels up-and-out to the flank instead of straight down the centre line.
  knee_kidney: {
    windup: {
      pelvisOffset: [0, -0.05, -0.02],
      pelvisRot: [0.05, -0.5, 0.06],
      rightFoot: [0.16, 0.18, -0.04],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.16, 1.36, 0.5],
      leftHand: [-0.06, 1.3, 0.52],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.02, 0.08],
      pelvisRot: [0.05, -0.9, 0.1],
      rightFoot: [0.34, 0.6, 0.34],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.18, 1.34, 0.46],
      leftHand: [-0.02, 1.28, 0.5],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.05, -0.6, 0.06],
      rightFoot: [0.2, 0.26, 0],
      leftFoot: [-0.12, KICK_SUPPORT_FOOT_Y, 0.12],
      rightHand: [0.17, 1.35, 0.48],
      leftHand: [-0.05, 1.29, 0.51],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 허벅지무릎 — femoral chop: the grip sits on the trapped leg, so the hands
  // stay low and the whole body drops into the knee.
  knee_femoral: {
    windup: {
      pelvisOffset: [0, -0.1, -0.02],
      pelvisRot: [0.06, 0.26, 0],
      rightFoot: [0.12, 0.12, -0.06],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.16, 1.1, 0.5],
      leftHand: [-0.16, 1.08, 0.52],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    peak: {
      pelvisOffset: [0, -0.13, 0.1],
      pelvisRot: [0.06, -0.22, 0],
      rightFoot: [0.1, 0.32, 0.42],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.16, 1.02, 0.44],
      leftHand: [-0.16, 1.0, 0.46],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
    retract: {
      pelvisOffset: [0, -0.1, 0.02],
      pelvisRot: [0.06, -0.08, 0],
      rightFoot: [0.12, 0.2, 0.04],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.06],
      rightHand: [0.15, 1.06, 0.46],
      leftHand: [-0.15, 1.04, 0.48],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    },
  },
  // 날아무릎 — flying knee: a deep load, then both soles leave the floor and
  // the trailing leg tucks behind the striking knee.
  knee_flying: {
    windup: {
      pelvisOffset: [0, -0.12, 0.02],
      pelvisRot: [0.1, 0.3, 0],
      rightFoot: [0.1, 0.1, -0.1],
      leftFoot: [-0.16, KICK_SUPPORT_FOOT_Y, 0.1],
      rightHand: [0.14, 1.38, 0.5],
      leftHand: [-0.14, 1.36, 0.52],
    },
    peak: {
      pelvisOffset: [0, 0.22, 0.14],
      pelvisRot: [0.1, -0.3, 0],
      rightFoot: [0.08, 0.92, 0.5],
      leftFoot: [-0.12, 0.34, -0.16],
      rightHand: [0.16, 1.4, 0.5],
      leftHand: [-0.16, 1.42, 0.42],
    },
    retract: {
      pelvisOffset: [0, 0.05, 0.06],
      pelvisRot: [0.1, -0.12, 0],
      rightFoot: [0.1, 0.42, 0.2],
      leftFoot: [-0.14, 0.12, -0.02],
      rightHand: [0.15, 1.4, 0.46],
      leftHand: [-0.15, 1.42, 0.4],
    },
  },
};

/**
 * Fraction of a rotational style's total spin reached at each phase.
 *
 * The neutral frame carries the remaining rotation (`1.0`), so a full-turn kick
 * unwinds forwards instead of spinning back to the guard.
 *
 * @korean 발차기회전비율
 */
const KICK_SPIN_PHASE_FRACTIONS: Readonly<
  Record<"windup" | "peak" | "retract", number>
> = {
  windup: 0.1,
  peak: 0.44,
  retract: 0.88,
};

/**
 * Rotate a fighter-space point about the body's vertical axis.
 *
 * @korean 수직축회전
 */
function rotateAboutY(point: Vec3Tuple, yaw: number): Vec3Tuple {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
}

/**
 * Generic phase-keyed mechanics table: one authored pose delta per clip phase.
 *
 * Every discipline (주먹 punches, 발차기 kicks, 관절기 locks, 던지기 throws,
 * 막기 blocks) shares this shape, so a single helper can merge it over the
 * canonical guard and a single test can prove the styles stay distinct.
 *
 * @korean 유형역학표
 */
export type StyleMechanics<S extends string> = Readonly<
  Record<S, Readonly<Record<"windup" | "peak" | "retract", Partial<CanonicalPose>>>>
>;

/** Merge one style's authored phase delta over the canonical guard. */
function styledPose<S extends string>(
  table: StyleMechanics<S>,
  style: S,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  return { ...canonicalGuardPose(), ...table[style][phase] };
}

/**
 * Authored mechanics for every Korean grapple style (관절기 유형).
 *
 * Grapple techniques keep both feet planted — the control comes from the grip
 * geometry, the hip line and the spine, which is exactly what distinguishes a
 * 손목꺾기 from a 삼각조르기. LEFT/RIGHT hands are authored in fighter-local
 * space (forward `+Z`), so a rear choke sits high and tight while a leg pick
 * dives to ankle height.
 *
 * @korean 관절기유형역학표
 */
export const GRAPPLE_STYLE_MECHANICS: StyleMechanics<GrappleStyle> = {
  // 손목꺾기 — square hips, both hands on one wrist at chest height.
  wrist_lock: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.18, 0],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.22, 1.34, 0.5],
      leftHand: [-0.16, 1.3, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.05],
      pelvisRot: [0.07, -0.18, 0],
      headRot: [0.12, 0.1, 0],
      rightHand: [0.1, 1.3, 0.72],
      leftHand: [-0.1, 1.36, 0.6],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.06, 0],
      headRot: [0.1, 0.04, 0],
      rightHand: [0.18, 1.32, 0.44],
      leftHand: [-0.16, 1.36, 0.46],
    },
  },
  // 소원꺾기 — the wrist traces a circle, so the hands sweep across the body
  // while the torso counter-rotates through the whole clip.
  small_circle: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.3, 0.05],
      spineUpperRot: [0.05, 0.24, 0],
      headRot: [0.1, 0.2, 0],
      rightHand: [0.3, 1.4, 0.34],
      leftHand: [-0.12, 1.42, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.04],
      pelvisRot: [0.06, -0.35, -0.03],
      spineUpperRot: [0.05, -0.3, 0],
      headRot: [0.08, -0.24, 0],
      rightHand: [0.02, 1.4, 0.66],
      leftHand: [-0.26, 1.36, 0.52],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.12, 0],
      spineUpperRot: [0.05, -0.1, 0],
      headRot: [0.08, -0.06, 0],
      rightHand: [0.16, 1.38, 0.46],
      leftHand: [-0.2, 1.38, 0.44],
    },
  },
  // 손가락꺾기 — tiny grip, hands pulled close to the chest, chin tucked.
  finger_lock: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.1, 0.24, 0],
      headRot: [0.16, 0.08, 0],
      rightHand: [0.18, 1.24, 0.36],
      leftHand: [-0.08, 1.22, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.1, -0.24, 0],
      headRot: [0.22, 0.1, 0],
      rightHand: [0.08, 1.2, 0.5],
      leftHand: [-0.02, 1.24, 0.44],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.1, -0.08, 0],
      headRot: [0.18, 0.06, 0],
      rightHand: [0.14, 1.22, 0.4],
      leftHand: [-0.06, 1.24, 0.38],
    },
  },
  // 팔꿈치꺾기 — the elbow is clamped against the ribs and levered up.
  elbow_lock: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.34, 0],
      spineUpperRot: [0.12, 0.1, 0],
      headRot: [0.1, 0.14, 0],
      rightHand: [0.3, 1.5, 0.3],
      leftHand: [-0.02, 1.3, 0.44],
    },
    peak: {
      pelvisOffset: [0, -0.08, 0.04],
      pelvisRot: [0.12, -0.3, 0],
      spineUpperRot: [0.16, -0.12, 0],
      headRot: [0.14, -0.1, 0],
      // Press hand drives down behind the elbow point (팔꿈치 뒤를 누름)
      // at chest height while the free hand controls the extended wrist;
      // the old press goal floated at face height (1.58 m).
      rightHand: [0.14, 1.3, 0.52],
      leftHand: [-0.18, 1.34, 0.55],
    },
    retract: {
      pelvisOffset: [0, -0.06, 0],
      pelvisRot: [0.1, -0.1, 0],
      spineUpperRot: [0.13, -0.04, 0],
      headRot: [0.12, -0.04, 0],
      rightHand: [0.24, 1.52, 0.36],
      leftHand: [-0.02, 1.26, 0.46],
    },
  },
  // 팔꺾기 — arm straightened away from the body while the hips retreat.
  arm_bar: {
    windup: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.08, 0.4, 0],
      spineUpperRot: [0.12, 0.12, 0],
      headRot: [0.06, 0.16, 0],
      rightHand: [0.24, 1.46, 0.5],
      leftHand: [-0.08, 1.44, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.07, -0.06],
      pelvisRot: [0.1, -0.5, 0],
      spineUpperRot: [0.18, -0.16, 0],
      headRot: [0.08, -0.2, 0],
      rightHand: [0.1, 1.52, 0.78],
      leftHand: [-0.02, 1.5, 0.72],
    },
    retract: {
      pelvisOffset: [0, -0.05, -0.02],
      pelvisRot: [0.08, -0.2, 0],
      spineUpperRot: [0.14, -0.06, 0],
      headRot: [0.06, -0.08, 0],
      rightHand: [0.2, 1.46, 0.56],
      leftHand: [-0.06, 1.44, 0.5],
    },
  },
  // 어깨꺾기 — the torso turns away while the grip stays in front and low.
  shoulder_lock: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.2, 0],
      spineUpperRot: [0.05, -0.12, 0],
      headRot: [-0.04, -0.14, 0],
      rightHand: [0.26, 1.4, 0.44],
      leftHand: [-0.06, 1.36, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.03],
      pelvisRot: [0.08, 0.45, 0],
      spineUpperRot: [0.06, 0.3, 0],
      headRot: [-0.06, -0.3, 0],
      rightHand: [0.22, 1.44, 0.5],
      leftHand: [0.06, 1.3, 0.42],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.01],
      pelvisRot: [0.06, 0.16, 0],
      spineUpperRot: [0.05, 0.1, 0],
      headRot: [-0.04, -0.12, 0],
      rightHand: [0.24, 1.4, 0.46],
      leftHand: [-0.04, 1.34, 0.4],
    },
  },
  // 목꺾기 — both hands on the head, cranking the chin off the centre line.
  neck_crank: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.22, 0],
      headRot: [-0.04, 0.2, 0],
      rightHand: [0.16, 1.52, 0.42],
      leftHand: [-0.14, 1.5, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.06, -0.3, 0],
      spineUpperRot: [0.05, -0.14, 0],
      headRot: [-0.06, -0.4, 0.1],
      rightHand: [0.1, 1.6, 0.5],
      leftHand: [-0.06, 1.54, 0.46],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      headRot: [-0.05, -0.12, 0.04],
      rightHand: [0.14, 1.56, 0.44],
      leftHand: [-0.1, 1.52, 0.42],
    },
  },
  // 뒤조르기 — elbows flare wide, hands close behind the head, weight back.
  choke_rear: {
    windup: {
      pelvisOffset: [0, -0.04, -0.04],
      pelvisRot: [0.06, 0.12, 0],
      headRot: [-0.04, 0.06, 0],
      rightHand: [0.14, 1.54, 0.5],
      leftHand: [-0.14, 1.56, 0.46],
      rightElbowPole: [0.9, -0.2, 0.1],
      leftElbowPole: [-0.9, -0.2, 0.1],
    },
    peak: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.08, 0, 0],
      spineUpperRot: [0.14, 0, 0],
      headRot: [-0.06, 0, 0],
      rightHand: [0.1, 1.6, 0.56],
      leftHand: [-0.06, 1.62, 0.5],
      rightElbowPole: [0.95, -0.15, 0.05],
      leftElbowPole: [-0.95, -0.15, 0.05],
    },
    retract: {
      pelvisOffset: [0, -0.05, -0.03],
      pelvisRot: [0.07, 0.04, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [-0.05, 0.02, 0],
      rightHand: [0.12, 1.56, 0.5],
      leftHand: [-0.1, 1.58, 0.46],
      rightElbowPole: [0.9, -0.2, 0.08],
      leftElbowPole: [-0.9, -0.2, 0.08],
    },
  },
  // 앞조르기 — head trapped under the armpit, hands low, torso folded down.
  choke_front: {
    windup: {
      pelvisOffset: [0, -0.05, 0.02],
      pelvisRot: [0.12, 0.2, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.18, 0, 0],
      rightHand: [0.18, 1.2, 0.5],
      leftHand: [-0.1, 1.3, 0.46],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.1],
      pelvisRot: [0.16, -0.1, 0],
      spineUpperRot: [0.3, 0, 0],
      headRot: [0.24, 0, 0],
      rightHand: [0.12, 1.05, 0.6],
      leftHand: [-0.04, 1.15, 0.55],
    },
    retract: {
      pelvisOffset: [0, -0.06, 0.04],
      pelvisRot: [0.13, -0.02, 0],
      spineUpperRot: [0.24, 0, 0],
      headRot: [0.2, 0, 0],
      rightHand: [0.16, 1.12, 0.52],
      leftHand: [-0.08, 1.22, 0.48],
    },
  },
  // 삼각조르기 — one hand high on the head, the other clamping the arm while
  // the hips tilt under the opponent.
  choke_triangle: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.3, 0.08],
      spineUpperRot: [0.1, 0.14, 0.06],
      headRot: [0.12, 0.12, 0],
      rightHand: [0.2, 1.4, 0.44],
      leftHand: [-0.12, 1.36, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.06],
      pelvisRot: [0.12, -0.22, 0.1],
      spineUpperRot: [0.12, -0.16, 0.08],
      headRot: [0.16, 0.1, 0],
      rightHand: [0.16, 1.32, 0.52],
      leftHand: [-0.06, 1.46, 0.46],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.02],
      pelvisRot: [0.1, -0.06, 0.04],
      spineUpperRot: [0.1, -0.04, 0.03],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.18, 1.36, 0.46],
      leftHand: [-0.08, 1.4, 0.42],
    },
  },
  // 클린치 — arms wrap the waist, chest pressed in, hips driving forward.
  clinch: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.14, 0],
      headRot: [0.04, 0.06, 0],
      rightHand: [0.18, 1.24, 0.5],
      leftHand: [-0.18, 1.26, 0.48],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.1],
      pelvisRot: [0.08, -0.06, 0],
      spineUpperRot: [0.12, 0, 0],
      headRot: [0.02, 0.04, 0],
      rightHand: [0.1, 1.3, 0.62],
      leftHand: [-0.1, 1.32, 0.6],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.07, 0, 0],
      spineUpperRot: [0.08, 0, 0],
      headRot: [0.03, 0.04, 0],
      rightHand: [0.16, 1.28, 0.5],
      leftHand: [-0.16, 1.3, 0.5],
    },
  },
  // 다리잡기 — deep crouch, both hands diving to ankle height.
  leg_pick: {
    windup: {
      pelvisOffset: [0, -0.08, 0.02],
      pelvisRot: [0.12, 0.16, 0],
      spineLowerRot: [0.06, 0, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.18, 1.0, 0.48],
      leftHand: [-0.18, 0.98, 0.46],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.14],
      pelvisRot: [0.16, -0.12, 0],
      spineLowerRot: [0.1, 0, 0],
      spineMiddleRot: [0.14, 0, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.24, 0, 0],
      rightHand: [0.14, 0.62, 0.78],
      leftHand: [-0.14, 0.6, 0.74],
    },
    retract: {
      pelvisOffset: [0, -0.1, 0.06],
      pelvisRot: [0.13, -0.04, 0],
      spineLowerRot: [0.07, 0, 0],
      spineUpperRot: [0.14, 0, 0],
      headRot: [0.18, 0, 0],
      rightHand: [0.16, 0.86, 0.6],
      leftHand: [-0.16, 0.84, 0.58],
    },
  },
};

/**
 * Authored mechanics for every Korean throw style (던지기 유형).
 *
 * Each throw is authored around its loading direction: a 허리치기 turns the
 * back to the opponent and sinks the hips, an 어깨치기 loads the arm high
 * across the shoulder, a 발걸기 stays tall and rotates through the hooked leg,
 * a 희생던지기 drops the attacker first, a 몸메치기 lifts and slams, and a
 * 내려찍기 drives down from the mount. Both feet stay planted so the boots keep
 * floor contact through the whole clip.
 *
 * @korean 던지기유형역학표
 */
export const THROW_STYLE_MECHANICS: StyleMechanics<ThrowStyle> = {
  // 허리치기 — back turns in, hips drop under the opponent's centre of mass.
  hip_throw: {
    windup: {
      pelvisOffset: [0, -0.07, -0.02],
      pelvisRot: [0.1, 0.5, 0],
      spineUpperRot: [0.1, 0.18, 0],
      headRot: [-0.04, -0.2, 0],
      rightHand: [0.26, 1.34, 0.36],
      leftHand: [-0.2, 1.3, 0.4],
    },
    peak: {
      pelvisOffset: [0, -0.11, 0.06],
      pelvisRot: [0.12, -0.62, 0],
      spineUpperRot: [0.18, -0.12, 0],
      headRot: [-0.1, -0.3, 0],
      // Hands grip sleeve and lapel pulling down-forward across the turn;
      // the old side goals parked both hands at the thrower's own hips.
      rightHand: [0.14, 1.12, 0.52],
      leftHand: [-0.2, 1.22, 0.44],
    },
    retract: {
      pelvisOffset: [0, -0.08, 0.02],
      pelvisRot: [0.1, -0.2, 0],
      spineUpperRot: [0.12, -0.04, 0],
      headRot: [-0.06, -0.1, 0],
      rightHand: [0.28, 1.3, 0.34],
      leftHand: [-0.22, 1.28, 0.36],
    },
  },
  // 어깨치기 — the arm loads high across the back and the torso whips through.
  shoulder_throw: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.1, 0.6, 0],
      spineUpperRot: [0.16, 0.24, 0],
      headRot: [0.02, -0.24, 0],
      rightHand: [0.3, 1.44, 0.3],
      leftHand: [-0.14, 1.42, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.1, 0.04],
      pelvisRot: [0.16, -0.8, 0],
      spineUpperRot: [0.26, -0.18, 0],
      headRot: [0.1, -0.4, 0],
      // Ssireum grip (샅바잡기): lead hand belts the opponent's waist
      // forward-down, trail hand pulls the sleeve back-high; the old
      // lead goal sat at the thrower's own hip, gripping air.
      rightHand: [0.24, 1.42, 0.58],
      leftHand: [-0.28, 1.45, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.01],
      pelvisRot: [0.12, -0.3, 0],
      spineUpperRot: [0.18, -0.06, 0],
      headRot: [0.04, -0.14, 0],
      rightHand: [0.3, 1.34, 0.3],
      leftHand: [-0.2, 1.36, 0.38],
    },
  },
  // 발걸기 — stays tall, hooks the stepping leg and rotates the opponent over.
  leg_reap: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.24, 0],
      spineUpperRot: [0.08, 0.1, 0],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.1],
      rightFootYaw: 0.3,
      rightHand: [0.2, 1.36, 0.5],
      leftHand: [-0.16, 1.32, 0.48],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.08],
      pelvisRot: [0.08, -0.85, 0],
      spineUpperRot: [0.1, -0.16, 0],
      headRot: [0.02, -0.3, 0],
      rightFoot: [0.3, PLANTED_FOOT_Y, 0.46],
      leftFoot: [-0.2, PLANTED_FOOT_Y, -0.12],
      rightFootYaw: 1.1,
      rightHand: [0.14, 1.3, 0.6],
      leftHand: [-0.1, 1.42, 0.58],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.06, -0.3, 0],
      spineUpperRot: [0.08, -0.06, 0],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.26],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.1],
      rightFootYaw: 0.5,
      rightHand: [0.18, 1.34, 0.52],
      leftHand: [-0.14, 1.36, 0.5],
    },
  },
  // 희생던지기 — the attacker's own weight drops first, pulling the opponent over.
  // Fall-back sacrifice (뒤로 넘어지는 희생던지기): pelvis falls toward the
  // floor, spine reclines, feet plant into the opponent's hips to lever
  // them overhead. The previous peak was a standing crouch-pull (pelvis
  // −0.11, spine pitched forward, feet planted) — a different technique.
  sacrifice: {
    windup: {
      // The fall begins in the windup (weight already dropping, feet
      // leaving the floor to plant into the opponent) — starting the drop
      // only at peak drove the interpolated support foot ~3 cm under.
      pelvisOffset: [0, -0.34, -0.02],
      pelvisRot: [0.04, 0.3, 0],
      spineUpperRot: [-0.05, 0.12, 0],
      rightHand: [0.22, 1.3, 0.5],
      leftHand: [-0.2, 1.28, 0.46],
      rightFoot: [0.2, 0.2, 0.34],
      leftFoot: [-0.2, 0.17, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.62, 0.12],
      pelvisRot: [-0.18, -0.2, 0],
      spineLowerRot: [-0.12, 0, 0],
      spineMiddleRot: [-0.2, 0, 0],
      spineUpperRot: [-0.38, -0.06, 0],
      headRot: [-0.1, -0.06, 0],
      rightFoot: [0.2, 0.46, 0.55],
      leftFoot: [-0.2, 0.42, 0.5],
      rightHand: [0.22, 1.12, 0.6],
      leftHand: [-0.2, 1.08, 0.56],
    },
    retract: {
      pelvisOffset: [0, -0.45, 0.08],
      pelvisRot: [-0.08, -0.08, 0],
      spineUpperRot: [-0.15, 0, 0],
      headRot: [-0.04, 0, 0],
      rightFoot: [0.22, 0.25, 0.4],
      leftFoot: [-0.22, 0.22, 0.36],
      rightHand: [0.2, 1.1, 0.5],
      leftHand: [-0.18, 1.08, 0.48],
    },
  },
  // 몸메치기 — a small lift into a straight drop.
  body_drop: {
    windup: {
      pelvisOffset: [0, 0.02, -0.02],
      pelvisRot: [0.06, 0.2, 0],
      spineUpperRot: [0.06, 0.08, 0],
      rightHand: [0.2, 1.5, 0.44],
      leftHand: [-0.2, 1.5, 0.42],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.1],
      pelvisRot: [0.14, -0.16, 0],
      spineUpperRot: [0.26, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.16, 1.02, 0.66],
      leftHand: [-0.16, 1.0, 0.62],
    },
    retract: {
      pelvisOffset: [0, -0.07, 0.04],
      pelvisRot: [0.1, -0.04, 0],
      spineUpperRot: [0.16, 0, 0],
      headRot: [0.08, 0, 0],
      rightHand: [0.18, 1.2, 0.52],
      leftHand: [-0.18, 1.18, 0.5],
    },
  },
  // 내려찍기 — mounted, one hand pins, the other drives straight down.
  mount_press: {
    windup: {
      pelvisOffset: [0, -0.1, 0.02],
      pelvisRot: [0.16, 0.24, 0],
      spineUpperRot: [0.16, 0.1, 0],
      headRot: [0.16, 0.08, 0],
      rightHand: [0.16, 1.36, 0.4],
      leftHand: [-0.16, 1.2, 0.34],
    },
    peak: {
      pelvisOffset: [0, -0.14, 0.08],
      pelvisRot: [0.1, -0.18, 0],
      spineLowerRot: [0.14, 0, 0],
      spineMiddleRot: [0.2, 0, 0],
      spineUpperRot: [0.3, 0, 0],
      headRot: [0.2, 0, 0],
      rightHand: [0.1, 0.78, 0.62],
      leftHand: [-0.18, 1.0, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.12, 0.04],
      pelvisRot: [0.17, -0.04, 0],
      spineUpperRot: [0.2, 0, 0],
      headRot: [0.16, 0, 0],
      rightHand: [0.14, 1.05, 0.5],
      leftHand: [-0.17, 1.1, 0.32],
    },
  },
};

/**
 * Authored mechanics for every Korean defence style (막기·받아넘기기 유형).
 *
 * Blocks absorb on the forearm at their declared guard height (얼굴/가운데/아래)
 * while parries meet the line of the attack and roll it past; the catch style
 * receives the limb and takes the grip. Both feet stay planted.
 *
 * @korean 방어유형역학표
 */
export const DEFENSE_STYLE_MECHANICS: StyleMechanics<DefenseStyle> = {
  // 얼굴막기 — the forearm rises above the head to meet a descending strike.
  high_block: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.2, 0],
      headRot: [0.02, 0, 0],
      rightHand: [0.16, 1.3, 0.34],
      leftHand: [-0.14, 1.32, 0.3],
      shoulderRRot: [-0.8, 0, 0.06],
      shoulderLRot: [-0.8, 0, -0.06],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.05, -0.1, 0],
      headRot: [-0.1, 0, 0],
      rightHand: [0.12, 1.66, 0.42],
      leftHand: [-0.12, 1.62, 0.38],
      shoulderRRot: [-1.25, 0, 0.1],
      shoulderLRot: [-1.25, 0, -0.1],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.06, -0.16, 0],
      headRot: [-0.04, 0, 0],
      rightHand: [0.14, 1.5, 0.36],
      leftHand: [-0.14, 1.48, 0.34],
      shoulderRRot: [-0.9, 0, 0.06],
      shoulderLRot: [-0.9, 0, -0.06],
    },
  },
  // 가운데막기 — the forearm crosses the chest and stops a body-level strike.
  middle_block: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.28, 0],
      rightHand: [0.22, 1.32, 0.2],
      leftHand: [-0.1, 1.3, 0.28],
      shoulderRRot: [-0.7, 0, 0.06],
      shoulderLRot: [-0.6, 0, -0.06],
    },
    peak: {
      pelvisOffset: [0, -0.04, 0.03],
      pelvisRot: [0.06, -0.2, 0],
      headRot: [0.06, 0.04, 0],
      rightHand: [0.04, 1.34, 0.5],
      leftHand: [-0.18, 1.3, 0.42],
      shoulderRRot: [-0.9, 0, 0.1],
      shoulderLRot: [-0.7, 0, -0.06],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.12, 0],
      rightHand: [0.16, 1.34, 0.34],
      leftHand: [-0.14, 1.32, 0.34],
      shoulderRRot: [-0.75, 0, 0.07],
      shoulderLRot: [-0.62, 0, -0.06],
    },
  },
  // 아래막기 — the forearm sweeps down past the hip to knock a low attack away.
  low_block: {
    windup: {
      pelvisOffset: [0, -0.04, -0.01],
      pelvisRot: [0.06, -0.26, 0],
      headRot: [0.08, 0.04, 0],
      rightHand: [0.24, 1.42, 0.28],
      leftHand: [-0.14, 1.4, 0.3],
      shoulderRRot: [-0.55, 0, 0.06],
    },
    peak: {
      pelvisOffset: [0, -0.05, 0.02],
      pelvisRot: [0.07, -0.16, 0],
      headRot: [0.14, 0.06, 0],
      rightHand: [0.1, 1.0, 0.5],
      leftHand: [-0.16, 1.44, 0.34],
      shoulderRRot: [-0.2, 0, 0.14],
      shoulderLRot: [-0.6, 0, -0.06],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0],
      pelvisRot: [0.06, -0.22, 0],
      headRot: [0.1, 0.04, 0],
      rightHand: [0.18, 1.16, 0.38],
      leftHand: [-0.15, 1.42, 0.32],
      shoulderRRot: [-0.4, 0, 0.1],
    },
  },
  // 받아넘기기 — the lead hand meets the strike and rolls it across the centre.
  parry: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.18, 0],
      rightHand: [0.2, 1.36, 0.26],
      leftHand: [-0.12, 1.4, 0.3],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [0.06, -0.26, 0],
      spineUpperRot: [0.05, -0.16, 0],
      headRot: [0.04, -0.08, 0],
      rightHand: [-0.02, 1.46, 0.62],
      leftHand: [-0.24, 1.3, 0.5],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.2, 0],
      rightHand: [0.14, 1.42, 0.4],
      leftHand: [-0.18, 1.32, 0.4],
    },
  },
  // 흘리기 — a circular redirect that carries the strike across the body.
  deflection: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.24, 0],
      spineUpperRot: [0.05, 0.12, 0],
      rightHand: [0.3, 1.32, 0.28],
      leftHand: [-0.06, 1.44, 0.32],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.03],
      pelvisRot: [0.06, -0.36, 0],
      spineUpperRot: [0.05, 0.28, 0],
      headRot: [0, -0.2, 0],
      rightHand: [-0.12, 1.4, 0.6],
      leftHand: [-0.3, 1.32, 0.42],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.01],
      pelvisRot: [0.06, -0.1, 0],
      spineUpperRot: [0.05, 0.08, 0],
      headRot: [0, -0.06, 0],
      rightHand: [0.08, 1.4, 0.42],
      leftHand: [-0.2, 1.36, 0.38],
    },
  },
  // 받아잡기 — receive the limb, clamp it to the chest, hips sit back.
  catch: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.16, 0],
      rightHand: [0.22, 1.34, 0.36],
      leftHand: [-0.2, 1.3, 0.36],
    },
    peak: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.1, 0],
      spineUpperRot: [0.1, 0, 0],
      headRot: [0.06, 0, 0],
      rightHand: [0.06, 1.26, 0.5],
      leftHand: [-0.06, 1.3, 0.48],
    },
    retract: {
      pelvisOffset: [0, -0.04, -0.01],
      pelvisRot: [0.07, 0.14, 0],
      spineUpperRot: [0.06, 0, 0],
      rightHand: [0.14, 1.28, 0.42],
      leftHand: [-0.14, 1.3, 0.4],
    },
  },
};

/**
 * Authored mechanics for every Korean elbow style (팔꿈치 유형).
 *
 * The hand is deliberately kept close to the shoulder so the elbow point leads
 * the strike; `rightElbowPole` steers that point across, up, around, behind or
 * down through the clip.
 *
 * @korean 팔꿈치유형역학표
 */
export const ELBOW_STYLE_MECHANICS: StyleMechanics<ElbowStyle> = {
  // 수평팔꿈치 — torso drives through, elbow point travels across the centre.
  horizontal: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, 0.34, 0],
      rightHand: [0.32, 1.48, 0.22],
      rightElbowPole: [0.5, -0.3, 0.4],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.06],
      pelvisRot: [0.08, -0.7, 0],
      rightHand: [0.36, 1.58, 0.28],
      rightElbowPole: [0.6, 0.1, 1.0],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.07, -0.42, 0],
      rightHand: [0.26, 1.46, 0.34],
      rightElbowPole: [0.55, -0.1, 0.7],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 올려팔꿈치 — the hand starts low and the elbow drives up past chin height
  // while the legs extend.
  uppercut: {
    windup: {
      pelvisOffset: [0, -0.06, -0.02],
      pelvisRot: [0.12, 0.3, 0],
      rightHand: [0.3, 1.18, 0.26],
      // Elbow stays tucked at the ribs while coiled — the previous out-down
      // pole flared it ~0.6 m outboard like a chicken wing.
      rightElbowPole: [0.3, -0.85, 0.05],
      leftHand: [-0.16, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      pelvisOffset: [0, -0.02, 0.04],
      pelvisRot: [0.02, -0.6, 0],
      rightHand: [0.34, 1.66, 0.28],
      rightElbowPole: [0.45, 1.15, 0.4],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.008, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y - 0.008, 0.3],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, -0.36, 0],
      rightHand: [0.22, 1.38, 0.3],
      // Elbow re-chambers to the ribs on retract: pole down and in, so the
      // elbow point falls inside its peak reach instead of unfurling
      // outboard (FK showed x=0.62 at retract vs 0.42 at peak).
      rightElbowPole: [0.35, -0.6, 0.2],
      leftHand: [-0.16, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 돌려팔꿈치 — the whole pelvis turns through 85° so the elbow whips around.
  spinning: {
    windup: {
      pelvisOffset: [0, -0.04, -0.02],
      pelvisRot: [0.06, 0.7, 0],
      spineUpperRot: [0.06, 0.3, 0],
      rightHand: [0.34, 1.5, 0.06],
      rightElbowPole: [0.8, -0.1, -0.2],
      leftHand: [-0.12, 1.4, 0.42],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.24, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.08],
      pelvisRot: [0.08, -0.95, 0],
      spineUpperRot: [0.06, -0.6, 0],
      headRot: [0, -0.5, 0],
      rightHand: [0.28, 1.56, 0.34],
      rightElbowPole: [0.2, 0.2, 1.0],
      leftHand: [-0.2, 1.36, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.04, 0.02],
      pelvisRot: [0.07, -0.9, 0],
      spineUpperRot: [0.06, -0.2, 0],
      headRot: [0, -0.24, 0],
      rightHand: [0.3, 1.5, 0.24],
      rightElbowPole: [0.5, 0, 0.6],
      leftHand: [-0.16, 1.38, 0.36],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 뒤팔꿈치 — the torso turns away and the elbow is thrown behind the body.
  back: {
    windup: {
      pelvisOffset: [0, -0.03, -0.02],
      pelvisRot: [0.06, -0.4, 0],
      rightHand: [0.3, 1.46, 0.42],
      rightElbowPole: [0.6, 0, 0.8],
      leftHand: [-0.12, 1.4, 0.3],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.24],
    },
    peak: {
      pelvisOffset: [0, -0.03, 0.02],
      pelvisRot: [0.06, 0.7, 0],
      spineUpperRot: [0.06, 0.5, 0],
      headRot: [0, 0.4, 0],
      rightHand: [0.24, 1.52, 0.1],
      rightElbowPole: [0.4, 0, -1.0],
      leftHand: [-0.2, 1.38, 0.36],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.03, 0],
      pelvisRot: [0.06, 0.6, 0],
      spineUpperRot: [0.06, 0.16, 0],
      headRot: [0, 0.2, 0],
      rightHand: [0.26, 1.48, 0.26],
      rightElbowPole: [0.5, 0, -0.4],
      leftHand: [-0.18, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
  // 내려팔꿈치 — elbow cocked above the shoulder, then dropped onto the target.
  downward: {
    windup: {
      pelvisOffset: [0, -0.04, -0.03],
      pelvisRot: [0.08, 0.4, 0],
      rightHand: [0.34, 1.6, 0.16],
      rightElbowPole: [0.5, 1.0, -0.2],
      leftHand: [-0.14, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    peak: {
      pelvisOffset: [0, -0.07, 0.05],
      pelvisRot: [0.14, -0.45, 0],
      spineUpperRot: [0.16, -0.1, 0],
      headRot: [0.14, 0, 0],
      rightHand: [0.26, 1.22, 0.4],
      rightElbowPole: [0.35, 1.0, 0.5],
      leftHand: [-0.14, 1.38, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
    retract: {
      pelvisOffset: [0, -0.05, 0.01],
      pelvisRot: [0.1, -0.2, 0],
      spineUpperRot: [0.1, -0.04, 0],
      headRot: [0.08, 0, 0],
      rightHand: [0.3, 1.4, 0.32],
      rightElbowPole: [0.45, 0.5, 0.2],
      leftHand: [-0.14, 1.4, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    },
  },
};

/**
 * Build the canonical pose for a kick style at one phase.
 *
 * The style mechanics are merged over the shared canonical guard and, for
 * rotational styles, the phase's share of the body turn is added as
 * `bodyYaw` so the whole fighter (planted support foot included) actually
 * rotates.
 *
 * @param style - Kick style
 * @param phase - Clip phase
 * @returns Full canonical pose for the phase
 *
 * @korean 발차기유형자세생성
 */
export function canonicalKickStylePose(
  style: KickStyle,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const base = canonicalGuardPose();
  const mechanics = KICK_STYLE_MECHANICS[style][phase];
  const pose: CanonicalPose = { ...base, ...mechanics };
  const spin = KICK_STYLE_INFO[style].spin;
  if (!spin) return pose;
  const bodyYaw = spin * KICK_SPIN_PHASE_FRACTIONS[phase];
  // The support foot, arms and torso turn with the body (authored body-local),
  // but the kicking foot is authored *where it lands in fighter space*, so its
  // target is de-rotated into the spinning body frame here.
  return {
    ...pose,
    rightFoot: rotateAboutY(pose.rightFoot, -bodyYaw),
    bodyYaw,
  };
}

/**
 * Final body yaw a kick clip must carry on its neutral keyframe.
 *
 * @param style - Kick style, or `null` for a non-styled kick
 * @returns The style's total spin (`2π` for rotational kicks) or `0`
 *
 * @korean 발차기최종회전
 */
export function canonicalKickFinalYaw(style: KickStyle | null): number {
  return style ? KICK_STYLE_INFO[style].spin : 0;
}

/**
 * Build the canonical pose for a punch style at one phase.
 *
 * The style mechanics are merged over the shared canonical guard, then the
 * style's authored hand shape (주먹/관수/장권/손날 …) is applied at the impact
 * frame — the only keyframe read by `getTechniqueHandPose`.
 *
 * @param style - Punch style
 * @param phase - Clip phase
 * @returns Full canonical pose for the phase
 *
 * @korean 주먹유형자세생성
 */
export function canonicalPunchStylePose(
  style: PunchStyle,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const base = canonicalGuardPose();
  const mechanics = PUNCH_STYLE_MECHANICS[style];
  const pose = { ...base, ...mechanics[phase] };
  if (phase !== "peak") return pose;
  const info = PUNCH_STYLE_INFO[style];
  return {
    ...pose,
    leftHandPose:
      info.hand === "right" ? "fist" : info.handPose,
    rightHandPose:
      info.hand === "left" ? "fist" : info.handPose,
  };
}
function canonicalGuardPose(guardVariantY = 0): CanonicalPose {
  return {
    pelvisOffset: [0, -0.03, 0],
    pelvisRot: [0.08, -0.25 + guardVariantY, 0],
    spineLowerRot: [0.04, -0.04, 0],
    spineMiddleRot: [0.03, -0.04, 0],
    spineUpperRot: [0.06, -0.08, 0],
    headRot: [-0.06, 0.12, 0],
    leftHand: [-0.14, 1.41, 0.31],
    rightHand: [0.14, 1.44, 0.42],
    shoulderLRot: [-0.5, 0, -0.05],
    shoulderRRot: [-0.5, 0, 0.05],
    leftFoot: [-0.21, PLANTED_FOOT_Y, -0.18],
    rightFoot: [0.21, PLANTED_FOOT_Y, 0.2],
    leftFootYaw: -0.05,
    rightFootYaw: -0.1,
    leftHandPose: "fist",
    rightHandPose: "fist",
  };
}

/**
 * Trigram stance posture flavor (괘식 자세 차이): per-stance center-of-gravity
 * deltas applied to every pose keyframe of a technique clip so the eight
 * trigrams read differently at a glance — Geon rises, Gan roots, Jin springs,
 * Gam yields, Gon presses into the ground.
 *
 * Pelvis position deltas in meters (constant through the clip). Feet are
 * IK-solved to absolute world targets, so these never move the soles, and
 * shoulder guard rotations are untouched — both are pinned by combat tests.
 */
export const TRIGRAM_STANCE_PELVIS_OFFSET: Readonly<
  Record<string, readonly [number, number, number]>
> = {
  geon: [0, 0.012, 0.01], // ☰ heaven — tall, lifted intent
  tae: [0, -0.008, -0.006], // ☱ lake — relaxed settle
  li: [0, 0, 0.014], // ☲ fire — forward intent
  jin: [0, 0.008, 0.016], // ☳ thunder — spring-loaded
  son: [0.008, -0.004, 0], // ☴ wind — drifting lateral flow
  gam: [0, -0.014, -0.004], // ☵ water — yielding drop
  gan: [0, -0.02, -0.01], // ☶ mountain — rooted mass
  gon: [0, -0.026, 0.004], // ☷ earth — ground pressure
};

const TRIGRAM_STANCE_PREFIX = /^(geon|tae|li|jin|son|gam|gan|gon)[_-]/;

function applyTrigramStanceFlavor(
  pose: CanonicalPose,
  name: string,
): CanonicalPose {
  const match = TRIGRAM_STANCE_PREFIX.exec(name.toLowerCase());
  if (!match) return pose;
  const delta = TRIGRAM_STANCE_PELVIS_OFFSET[match[1]];
  if (!delta) return pose;
  const [dx, dy, dz] = pose.pelvisOffset ?? [0, -0.03, 0];
  return { ...pose, pelvisOffset: [dx + delta[0], dy + delta[1], dz + delta[2]] };
}

/**
 * Gaze spotting (시선 고정): the head does not rigidly inherit torso yaw.
 * During windup the gaze stays near guard (small counter-coil), at peak it
 * whips toward the target past the turned hips, and on retract it settles
 * back. Only poses with meaningful hip yaw (≥0.15 rad) are adjusted, so
 * square-hip techniques keep the plain guard head exactly as before.
 */
function applyCanonicalSpotting(
  pose: CanonicalPose,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const yaw = pose.pelvisRot?.[1];
  if (yaw === undefined || Math.abs(yaw) < 0.15) return pose;
  const head = pose.headRot ?? [-0.06, 0.12, 0];
  const factor = phase === "peak" ? 0.45 : phase === "windup" ? 0.15 : 0.2;
  return {
    ...pose,
    headRot: [head[0], head[1] - yaw * factor, head[2]] as Vec3Tuple,
  };
}

/** Pelvis height delta per phase for aerial kicks (crouch → flight → landing). */
const AERIAL_PELVIS_Y: Readonly<Record<"windup" | "peak" | "retract", number>> =
  {
    windup: -0.08,
    peak: 0.19,
    retract: 0.03,
  };

/**
 * Aerial kick airtime (도약): jumping, flying, and tornado kicks load with a
 * crouch, leave the floor at the peak (pelvis rises ~19 cm and the support
 * leg tucks to 0.20 m), and descend on the retract before the neutral frame
 * lands. Foot targets stay absolute — leg IK tracks them — so only these
 * clips' boot soles ever leave the ground (the costume sole contract exempts
 * them at the peak and requires genuine airborne clearance there).
 */
function applyJumpAirtime(
  pose: CanonicalPose,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  const [x, y, z] = pose.pelvisOffset ?? [0, -0.03, 0];
  const lf = pose.leftFoot ?? [-0.2, KICK_SUPPORT_FOOT_Y, 0.04];
  const supportY =
    phase === "peak" ? 0.2 : phase === "retract" ? 0.07 : lf[1];
  const leftFoot: Vec3Tuple = [lf[0], supportY, lf[2]];
  return {
    ...pose,
    pelvisOffset: [x, y + AERIAL_PELVIS_Y[phase], z],
    leftFoot,
  };
}

/** Whether a technique key runs the aerial (jump/fly/tornado) kick treatment. */
function isAerialKickKey(family: CanonicalCombatFamily, name: string): boolean {
  if (family !== "kick" && family !== "low_kick") return false;
  const k = name.toLowerCase();
  return k.includes("jumping") || k.includes("flying") || k.includes("tornado");
}

function canonicalPhaseBlend<T>(
  phase: "windup" | "peak" | "retract",
  windup: T,
  peak: T,
  retract: T,
): T {
  return phase === "windup" ? windup : phase === "peak" ? peak : retract;
}

/** Build the CanonicalPose for a family, key string, and phase. */
function canonicalFamilyPose(
  family: CanonicalCombatFamily,
  styleKey: string,
  phase: "windup" | "peak" | "retract",
  requireHipTurn: boolean,
): CanonicalPose {
  const base = canonicalGuardPose();
  const k = styleKey.toLowerCase();

  if (family === "kick" || family === "low_kick") {
    // Authored kick style (발차기 유형) wins: it fully determines the chamber,
    // the arc, the striking surface and the body rotation of the clip.
    const kickStyle = getKickStyle(styleKey);
    if (kickStyle) return canonicalKickStylePose(kickStyle, phase);

    const isLow =
      family === "low_kick" ||
      k.includes("low_kick") ||
      k.includes("shocking_low") ||
      k.includes("sweep");
    const supportFoot = (z: number): Vec3Tuple => [-0.2, KICK_SUPPORT_FOOT_Y, z];

    if (family === "low_kick" && (k.includes("sweep") || k.includes("reap") || k.includes("leg_sweep"))) {
      return {
        ...base,
        pelvisOffset:
          phase === "windup" ? [0, -0.05, -0.02] : [0, -0.1, 0.03],
        pelvisRot:
          phase === "windup"
            ? [0.04, 0.25, 0]
            : phase === "peak"
              ? [0.06, -0.95, 0]
              : [0.05, -0.45, 0],
        spineUpperRot: [0.12, -0.06, 0],
        leftFoot: [-0.22, KICK_SUPPORT_FOOT_Y, -0.02],
        rightFoot: canonicalPhaseBlend(
          phase,
          [0.12, 0.24, 0.24],
          [-0.06, 0.16, 0.86],
          [0.04, 0.2, 0.5],
        ),
        leftFootYaw: phase === "windup" ? 0.2 : phase === "peak" ? 1.2 : 0.7,
        rightHand: [0.22, 1.2, 0.36],
        leftHand: [-0.24, 1.2, 0.4],
      };
    }

    if (isLow) {
      return {
        ...base,
        pelvisOffset:
          phase === "windup" ? [0, -0.04, -0.03] : [0, -0.05, 0.02],
        pelvisRot:
          phase === "windup"
            ? [0.04, 0.2, 0]
            : phase === "peak"
              ? [0.04, -0.65, 0]
              : [0.04, -0.32, 0],
        leftFoot: supportFoot(0.04),
        rightFoot: canonicalPhaseBlend(
          phase,
          [0.08, 0.32, 0.28],
          [-0.02, 0.26, 0.8],
          [0.06, 0.3, 0.32],
        ),
        leftFootYaw: phase === "windup" ? 0.1 : phase === "peak" ? 0.9 : 0.5,
        rightHand: [0.28, 1.26, 0.32],
        leftHand: [-0.2, 1.38, 0.36],
      };
    }

    if (k.includes("axe")) {
      return {
        ...base,
        pelvisOffset:
          phase === "peak" ? [0, -0.04, 0.04] : [0, -0.04, -0.02],
        pelvisRot:
          phase === "windup"
            ? [0.02, -0.62, 0]
            : phase === "peak"
              ? [0.1, -0.62, 0]
              : [0.04, -0.3, 0],
        leftFoot: supportFoot(0.04),
        rightFoot: canonicalPhaseBlend(
          phase,
          [0.08, 1.5, 0.55],
          [0.06, 1.0, 1.02],
          [0.1, 0.62, 0.48],
        ),
        leftFootYaw: phase === "windup" ? 0.9 : 0.6,
        rightHand: [0.26, 1.3, 0.32],
        leftHand: [-0.22, 1.38, 0.36],
      };
    }

    if (
      k.includes("roundhouse") ||
      k.includes("heel") ||
      k.includes("crescent") ||
      k.includes("hook_kick") ||
      k.includes("spinning_hook") || // AI generic special: spinning hook KICK, not a hook punch
      k.includes("tornado")
    ) {
      // Tornado kick (회오리차기): a jumping spin — deep pre-coil, near-83°
      // hip whip at the peak, full support-foot pivot, chambered leg across
      // the body. Grounded roundhouse variants keep the moderate values.
      const isTornado = k.includes("tornado");
      const hipYaw = isTornado ? -1.4 : -0.8;
      return {
        ...base,
        pelvisOffset: phase === "peak" ? [0, -0.03, 0.02] : [0, -0.03, -0.01],
        pelvisRot:
          phase === "windup"
            ? [0.04, isTornado ? 0.55 : 0.28, 0]
            : phase === "peak"
              ? [-0.08, hipYaw, 0]
              : [-0.05, hipYaw * 0.45, 0],
        leftFoot: supportFoot(0.04),
        rightFoot: canonicalPhaseBlend(
          phase,
          isTornado ? [0.12, 0.5, 0.3] : [0.1, 0.62, 0.38],
          isTornado ? [-0.16, 1.16, 0.98] : [-0.05, 1.12, 1.1],
          [0.08, 0.7, 0.42],
        ),
        leftFootYaw:
          phase === "windup"
            ? isTornado
              ? 0.5
              : 0.3
            : phase === "peak"
              ? isTornado
                ? 1.55
                : 1.2
              : isTornado
                ? 0.9
                : 0.7,
        rightHand: [0.26, 1.26, 0.32],
        leftHand: [-0.24, 1.38, 0.4],
      };
    }

    if (k.includes("side") || k.includes("back")) {
      const isBack = k.includes("back") && !k.includes("back_hook");
      return {
        ...base,
        pelvisOffset:
          phase === "windup" ? [0, -0.04, -0.03] : [0, -0.03, 0],
        pelvisRot:
          phase === "windup"
            ? [0.06, 0.35, 0]
            : phase === "peak"
              ? [-0.12, isBack ? -1.15 : -0.95, -0.06]
              : [-0.07, (isBack ? -1.15 : -0.95) * 0.5, -0.03],
        leftFoot: supportFoot(0.04),
        rightFoot: canonicalPhaseBlend(
          phase,
          [0.12, 0.58, 0.34],
          [0.08, k.includes("back") ? 0.96 : 0.98, 1.08],
          [0.1, 0.55, 0.3],
        ),
        leftFootYaw: phase === "windup" ? 0.3 : phase === "peak" ? 1.2 : 0.7,
        rightHand: [0.28, 1.32, 0.32],
        leftHand: [-0.22, 1.36, 0.38],
      };
    }

    // Square-hip linear front / push / jumping / stomp kick.
    const isStomp = k.includes("stomp");
    const isJump = k.includes("jumping") || k.includes("flying");
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.03, -0.01] : [0, -0.03, 0.02],
      pelvisRot:
        phase === "windup"
          ? [0.04, requireHipTurn ? 0.3 : -0.06, 0]
          : phase === "peak"
            ? [-0.08, requireHipTurn ? -0.65 : isStomp ? -0.15 : -0.12, 0]
            : [
                -0.05,
                (requireHipTurn ? -0.65 : isStomp ? -0.15 : -0.12) * 0.5,
                0,
              ],
      leftFoot: supportFoot(0.04),
      rightFoot: canonicalPhaseBlend(
        phase,
        [0.1, 0.62, 0.38],
        isStomp
          ? [0.1, 0.18, 0.58]
          : [0.06, isJump ? 1.15 : 1.08, 1.12],
        [0.08, 0.58, 0.36],
      ),
      leftFootYaw: 0.1,
      rightHand: [0.28, 1.3, 0.3],
      leftHand: [-0.22, 1.4, 0.36],
    };
  }

  if (family === "knee") {
    const kneeStyle = getKickStyle(styleKey);
    if (kneeStyle) return canonicalKickStylePose(kneeStyle, phase);
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.05, -0.03] : [0, -0.04, 0.06],
      pelvisRot:
        phase === "windup"
          ? [0.04, 0.3, 0]
          : phase === "peak"
            ? [0.04, -0.28, 0]
            : [0.04, -0.1, 0],
      leftFoot: [-0.2, KICK_SUPPORT_FOOT_Y, 0.08],
      rightFoot: canonicalPhaseBlend(
        phase,
        [0.12, 0.16, -0.06],
        [0.09, 0.56, 0.56],
        [0.12, 0.24, 0.05],
      ),
      rightHand: [0.14, 1.32, 0.64],
      leftHand: [-0.14, 1.32, 0.64],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    };
  }

  if (family === "elbow") {
    // Authored elbow style (팔꿈치 유형) wins: the elbow point travels across,
    // up, around, behind or down depending on the technique.
    const elbowStyle = getElbowStyle(styleKey);
    if (elbowStyle) return styledPose(ELBOW_STYLE_MECHANICS, elbowStyle, phase);
    // Horizontal elbow strike (수평 팔꿈치): torso drives right side forward and the
    // right hand cocks high by the cheek so the elbow leads in front (+Z) of it.
    const rightHandPeak: Vec3Tuple = k.includes("uppercut") || k.includes("up")
      ? [0.34, 1.66, 0.28]
      : [0.36, 1.58, 0.28];
    const pelvisYawPeak = k.includes("uppercut") || k.includes("up") ? -0.6 : -0.7;
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.03, -0.02] : [0, -0.03, 0.06],
      pelvisRot:
        phase === "windup"
          ? [0.06, 0.34, 0]
          : phase === "peak"
            ? [0.08, pelvisYawPeak, 0]
            : [0.07, pelvisYawPeak * 0.6, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.32, 1.48, 0.22],
        rightHandPeak,
        [0.26, 1.46, 0.34],
      ),
      rightElbowPole:
        phase === "windup"
          ? [0.5, -0.3, 0.4]
          : phase === "peak"
            ? [0.6, 0.1, 1.0]
            : [0.55, -0.1, 0.7],
      leftHand: [-0.16, 1.42, 0.34],
      shoulderLRot: [-0.5, 0, -0.05],
      shoulderRRot: [-0.5, 0, 0.15],
      leftFoot: [-0.22, PLANTED_FOOT_Y, -0.12],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
    };
  }

  if (family === "throw") {
    // Authored throw style (던지기 유형) wins: it owns the loading direction and
    // the finish, so a 허리치기 hip throw and a 발걸기 reap differ throughout.
    const throwStyle = getThrowStyle(styleKey);
    if (throwStyle) return styledPose(THROW_STYLE_MECHANICS, throwStyle, phase);
    const isTakedown =
      k.includes("takedown") || k.includes("slam") || k.includes("ground");
    const handY = isTakedown ? 1.04 : 1.16;
    return {
      ...base,
      pelvisOffset: canonicalPhaseBlend(
        phase,
        [0, -0.05, -0.04],
        [0, -0.09, 0.12],
        [0, -0.07, 0.04],
      ),
      pelvisRot: canonicalPhaseBlend(
        phase,
        [0.06, 0.42, 0],
        [0.08, -0.72, 0],
        [0.08, -0.2, 0],
      ),
      spineUpperRot: [0.2, -0.08, 0],
      leftHand: canonicalPhaseBlend(
        phase,
        [-0.26, 1.48, 0.3],
        [-0.22, handY, 0.86],
        [-0.2, 1.32, 0.5],
      ),
      rightHand: canonicalPhaseBlend(
        phase,
        [0.28, 1.5, 0.4],
        [0.22, handY, 0.88],
        [0.2, 1.34, 0.52],
      ),
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.004, -0.04],
      rightFoot: [0.22, PLANTED_FOOT_Y - 0.004, 0.28],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    };
  }

  if (family === "grapple") {
    // Authored grapple style (관절기 유형) wins: grip geometry, hip line and
    // spine differ per lock, choke and clinch.
    const grappleStyle = getGrappleStyle(styleKey);
    if (grappleStyle) {
      return {
        ...styledPose(GRAPPLE_STYLE_MECHANICS, grappleStyle, phase),
        leftHandPose: "grappling",
        rightHandPose: "grappling",
      };
    }
    if (k.includes("ankle")) {
      return {
        ...base,
        pelvisOffset: [0, phase === "windup" ? -0.07 : -0.13, 0.14],
        pelvisRot: [0.08, -0.1, 0],
        spineLowerRot: [0.08, 0, 0],
        spineMiddleRot: [0.1, 0, 0],
        spineUpperRot: [0.24, 0, 0],
        leftFoot: [-0.24, PLANTED_FOOT_Y - 0.004, 0.1],
        rightFoot: [0.24, PLANTED_FOOT_Y - 0.004, -0.1],
        leftHand: canonicalPhaseBlend(
          phase,
          [-0.14, 1.2, 0.5],
          [-0.14, 0.62, 0.8],
          [-0.14, 0.98, 0.62],
        ),
        rightHand: canonicalPhaseBlend(
          phase,
          [0.16, 1.2, 0.5],
          [0.16, 0.64, 0.8],
          [0.16, 0.98, 0.62],
        ),
        leftHandPose: "grappling",
        rightHandPose: "grappling",
      };
    }
    const isChoke = k.includes("choke") || k.includes("carotid") || k.includes("guillotine") || k.includes("collar");
    const isWrist = k.includes("wrist") || k.includes("finger") || k.includes("lock");
    const handY = isChoke ? 1.46 : isWrist ? 1.28 : 1.36;
    const spread = isChoke ? 0.08 : isWrist ? 0.09 : 0.12;
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.04, -0.02] : [0, -0.05, 0.12],
      pelvisRot:
        phase === "windup"
          ? [0.06, 0.3, 0]
          : phase === "peak"
            ? [0.08, -0.14, 0]
            : [0.07, 0, 0],
      leftHand: canonicalPhaseBlend(
        phase,
        [-0.22, 1.42, 0.32],
        [-spread, handY, 0.8],
        [-0.18, 1.36, 0.48],
      ),
      rightHand: canonicalPhaseBlend(
        phase,
        [0.22, 1.42, 0.34],
        [spread, handY + 0.02, 0.82],
        [0.18, 1.38, 0.5],
      ),
      leftFoot: [-0.22, PLANTED_FOOT_Y, 0],
      rightFoot: [0.22, PLANTED_FOOT_Y, 0.26],
      leftHandPose: "grappling",
      rightHandPose: "grappling",
    };
  }

  if (family === "block" || family === "parry") {
    // Authored defence style (막기·받아넘기기 유형) wins: the guard height, the
    // forearm path and the redirect direction belong to the style.
    const defenseStyle = getDefenseStyle(styleKey);
    if (defenseStyle) {
      const pose = styledPose(DEFENSE_STYLE_MECHANICS, defenseStyle, phase);
      return defenseStyle === "catch"
        ? { ...pose, leftHandPose: "grappling", rightHandPose: "grappling" }
        : pose;
    }
    const isLow =
      family === "block" &&
      (k.includes("low") || k.includes("down") || k.includes("sweep"));
    const isParry = family === "parry";
    const peakHandY = isLow ? 1.1 : isParry ? 1.44 : 1.52;
    const peakHandZ = isLow ? 0.62 : isParry ? 0.66 : 0.62;
    const leftPeak: Vec3Tuple = isParry
      ? [-0.26, peakHandY, peakHandZ + 0.06]
      : [-0.1, peakHandY, peakHandZ];
    const rightPeak: Vec3Tuple = isParry
      ? [0.14, peakHandY, peakHandZ - 0.12]
      : [0.12, peakHandY + 0.02, peakHandZ];
    return {
      ...base,
      pelvisOffset: phase === "windup" ? [0, -0.04, -0.02] : [0, -0.04, 0.03],
      pelvisRot:
        phase === "windup"
          ? [0.08, -0.36, 0]
          : phase === "peak"
            ? [isLow ? 0.1 : 0.08, isParry ? -0.2 : -0.15, 0]
            : [0.08, -0.08, 0],
      leftHand: canonicalPhaseBlend(
        phase,
        [-0.14, 1.36, 0.28],
        leftPeak,
        [-0.12, 1.38, 0.4],
      ),
      rightHand: canonicalPhaseBlend(
        phase,
        [0.24, 1.32, 0.24],
        rightPeak,
        [0.2, 1.36, 0.38],
      ),
      shoulderLRot: [-0.65, 0, -0.06],
      shoulderRRot: [-0.65, 0, 0.06],
    };
  }

  // Hand strikes with an authored punch style render that style's mechanics
  // across windup, impact, and retract — this is what keeps a Taekwondo
  // backfist, a Hapkido palm press, and a Taekkyon push visibly distinct.
  if (family === "punch" || family === "pressure") {
    const punchStyle = getPunchStyle(k);
    if (punchStyle) return canonicalPunchStylePose(punchStyle, phase);
  }

  if (family === "pressure") {
    const isPalm =
      (k.includes("palm") || k.includes("ear") || k.includes("push")) &&
      !k.includes("spear");
    const handPose = isPalm ? "palm_heel" : "spear_hand";
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.04, -0.03] : [0, -0.04, 0.07],
      pelvisRot:
        phase === "windup"
          ? [0.06, 0.34, 0]
          : phase === "peak"
            ? [0.08, -0.3, 0]
            : [0.07, -0.1, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.24, 1.4, 0.22],
        [0.06, isPalm ? 1.4 : 1.48, 0.86],
        [0.2, 1.44, 0.46],
      ),
      rightHandPose: handPose,
      rightElbowPole:
        phase === "windup"
          ? [0.5, -0.8, -0.3]
          : phase === "peak"
            ? [0.35, -0.85, 0.12]
            : [0.42, -0.85, 0],
      leftHand: [-0.16, 1.42, 0.32],
    };
  }

  // Punch family: straight (jab / cross), hook, uppercut, overhand/hammer.
  const isCross = k.includes("cross");
  const isHook = k.includes("hook");
  const isUpper = k.includes("uppercut") || k.includes("rising");
  const isBackfist = k.includes("backfist");
  const isOverhand = k.includes("overhand");
  const isHammer =
    k.includes("hammer") ||
    k.includes("axe_fist") ||
    // 파산격: Musa's "Mountain Breaker" is a crushing descending blow (PUNCH_HIGH),
    // not a throw — render it as an overhand/hammer smash.
    k.includes("mountain_breaker");

  if (isBackfist) {
    // 뒤주먹 (backfist): the fist whips across in a horizontal arc with the
    // elbow flaring high-out — the back of the hand lands at temple height.
    return {
      ...base,
      pelvisOffset: phase === "peak" ? [0, -0.03, 0.03] : [0, -0.03, -0.01],
      pelvisRot:
        phase === "windup"
          ? [0.05, 0.45, 0]
          : phase === "peak"
            ? [0.07, -0.38, 0]
            : [0.06, -0.1, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.3, 1.5, 0.26],
        [0.5, 1.52, 0.78],
        [0.3, 1.46, 0.4],
      ),
      rightElbowPole: [0.75, 0.35, 0.3],
      leftHand: [-0.16, 1.42, 0.32],
    };
  }

  if (isOverhand) {
    // 오버핸드: cocked high over the guard, then driven down-forward at a
    // diagonal with the elbow above the wrist — the classic overhand right.
    return {
      ...base,
      pelvisOffset: phase === "peak" ? [0, -0.05, 0.06] : [0, -0.04, 0],
      pelvisRot:
        phase === "windup"
          ? [0.04, 0.36, 0]
          : phase === "peak"
            ? [0.12, -0.26, 0]
            : [0.08, -0.06, 0],
      spineUpperRot:
        phase === "windup"
          ? [-0.1, -0.05, 0]
          : phase === "peak"
            ? [0.16, -0.1, 0]
            : [0.04, -0.07, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.28, 1.72, 0.34],
        [0.16, 1.4, 0.86],
        [0.2, 1.5, 0.44],
      ),
      rightElbowPole: [0.55, -0.5, 0.75],
      leftHand: [-0.14, 1.42, 0.32],
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.006, -0.16],
      rightFoot: [0.21, PLANTED_FOOT_Y - 0.006, 0.22],
    };
  }

  if (isHook) {
    return {
      ...base,
      pelvisOffset: phase === "peak" ? [0, -0.04, 0.05] : [0, -0.04, -0.02],
      pelvisRot:
        phase === "windup"
          ? [0.06, -0.55, 0]
          : phase === "peak"
            ? [0.08, 0.24, 0]
            : [0.07, 0, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.24, 1.42, 0.46],
        [0.02, 1.46, 0.78],
        [0.2, 1.44, 0.44],
      ),
      rightElbowPole:
        phase === "windup"
          ? [0.85, -0.3, -0.1]
          : phase === "peak"
            ? [0.85, -0.25, 0.45]
            : [0.7, -0.27, 0.22],
      leftHand: [-0.14, 1.42, 0.32],
    };
  }

  if (isUpper) {
    return {
      ...base,
      pelvisOffset:
        phase === "windup" ? [0, -0.08, 0] : [0, -0.06, 0.05],
      pelvisRot:
        phase === "windup"
          ? [0.1, 0.35, 0]
          : phase === "peak"
            ? [0.04, -0.24, 0]
            : [0.06, -0.06, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.18, 1.2, 0.5],
        [0.06, 1.56, 0.72],
        [0.2, 1.42, 0.4],
      ),
      rightElbowPole:
        phase === "windup" ? [0.3, -1, 0.25] : [0.35, -1, 0.25],
      leftHand: [-0.14, 1.42, 0.34],
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.006, -0.16],
      rightFoot: [0.21, PLANTED_FOOT_Y - 0.006, 0.22],
    };
  }

  if (isHammer) {
    return {
      ...base,
      pelvisOffset: phase === "peak" ? [0, -0.05, 0.05] : [0, -0.04, 0],
      pelvisRot:
        phase === "windup"
          ? [0.04, 0.3, 0]
          : phase === "peak"
            ? [0.1, -0.22, 0]
            : [0.07, -0.04, 0],
      spineUpperRot:
        phase === "windup"
          ? [-0.08, -0.04, 0]
          : phase === "peak"
            ? [0.14, -0.08, 0]
            : [0.03, -0.06, 0],
      rightHand: canonicalPhaseBlend(
        phase,
        [0.24, 1.62, 0.32],
        [0.1, 1.32, 0.8],
        [0.2, 1.44, 0.44],
      ),
      rightElbowPole: [0.4, -1, 0.4],
      leftHand: [-0.14, 1.4, 0.32],
      leftFoot: [-0.22, PLANTED_FOOT_Y - 0.006, -0.16],
      rightFoot: [0.21, PLANTED_FOOT_Y - 0.006, 0.22],
    };
  }

  if (isCross) {
    return {
      ...base,
      pelvisOffset: phase === "windup" ? [0, -0.03, -0.02] : [0, -0.03, 0.06],
      pelvisRot:
        phase === "windup"
          ? [0.08, -0.52, 0]
          : phase === "peak"
            ? [0.1, 0.36, 0]
            : [0.09, 0.06, 0],
      leftHand: canonicalPhaseBlend(
        phase,
        [-0.22, 1.38, 0.22],
        [-0.06, 1.44, 0.92],
        [-0.18, 1.42, 0.4],
      ),
      leftElbowPole: [-0.4, -0.85, 0.15],
      rightHand: [0.2, 1.44, 0.28],
      shoulderRRot: [-0.5, 0, 0.05],
      leftFoot: [-0.2, PLANTED_FOOT_Y, -0.04],
    };
  }

  // Straight jab / straight punch family default.
  return {
    ...base,
    pelvisOffset: phase === "peak" ? [0, -0.03, 0.04] : [0, -0.03, 0],
    pelvisRot:
      phase === "windup"
        ? [0.08, -0.2, 0]
        : phase === "peak"
          ? [0.06, -0.32, 0]
          : [0.06, -0.08, 0],
    rightHand: canonicalPhaseBlend(
      phase,
      [0.2, 1.4, 0.3],
      [0.12, 1.46, 0.84],
      [0.18, 1.44, 0.44],
    ),
    rightElbowPole: [0.4, -0.85, 0.12],
    leftHand: [-0.18, 1.42, 0.32],
  };
}

/** Shared 19-bone rotation keys emitted by canonicalPoseToKeyframe. */
const CANONICAL_KEYFRAME_BONES: readonly BoneName[] = Array.from(
  canonicalPoseToKeyframe(0, canonicalGuardPose()).boneRotations.keys(),
) as BoneName[];

/** Neutral final keyframe (`복귀` recovery target, all rotations at 0). */
function canonicalNeutralKeyframe(time: number, bodyYaw = 0) {
  return {
    time,
    boneRotations: new Map(
      CANONICAL_KEYFRAME_BONES.map((bone) => [
        bone,
        new THREE.Euler(0, bone === BoneName.PELVIS ? bodyYaw : 0, 0, "XYZ"),
      ]),
    ),
    bonePositions: new Map([[BoneName.PELVIS, new THREE.Vector3(0, 0, 0)]]),
    easing: "ease-out" as const,
  };
}

const canonicalUsedDurMs = new Set<string>();

function canonicalDurationAfterPeak(
  peakTime: number,
  baseRecoverySec: number,
  fixed = false,
): number {
  if (fixed) {
    const dur = peakTime + baseRecoverySec;
    canonicalUsedDurMs.add(dur.toFixed(3));
    return dur;
  }
  let dur = Number((peakTime + baseRecoverySec).toFixed(3));
  while (dur - peakTime < 0.156) {
    dur = Number((dur + 0.001).toFixed(3));
  }
  while (canonicalUsedDurMs.has(dur.toFixed(3)) && dur - peakTime < 0.243) {
    dur = Number((dur + 0.001).toFixed(3));
  }
  canonicalUsedDurMs.add(dur.toFixed(3));
  return dur;
}

/**
 * Per-technique strike signatures (정수 구분): peak-pose deltas that give every
 * punch and elbow its own master-level mechanic — rising heaven fist, compact
 * counter snap, wide flurry rotation, dropping vital-line elbow, spinning
 * elbow, and so on. Applied only at the peak keyframe (the impact moment) so
 * anticipation/recovery stay shared while the strike itself is unique.
 *
 * NOTE: entries for trigram-prefixed techniques must NOT carry `p` (pelvis
 * offset) — their pelvis is owned by TRIGRAM_STANCE_PELVIS_OFFSET and the
 * flavor-pair tests pin it exactly.
 */
interface CanonicalStrikeSignature {
  /** Striking-hand delta at peak (right hand unless `side: "left"`). */
  readonly h?: Vec3Tuple;
  /** Striking elbow-pole delta at peak. */
  readonly e?: Vec3Tuple;
  /**
   * Left-hand delta at peak (right-lead signatures; ignored when
   * `side: "left"` since `h` already targets the left hand). Grapple
   * signatures use it to shape the guiding/controlling hand.
   */
  readonly lh?: Vec3Tuple;
  /** Left elbow-pole delta at peak (same convention as `lh`). */
  readonly le?: Vec3Tuple;
  /** Striking-foot delta at peak (kick families; right foot unless `side: "left"`). */
  readonly f?: Vec3Tuple;
  /** Pelvis offset delta at peak (forbidden on trigram-prefixed names). */
  readonly p?: Vec3Tuple;
  /** Upper-spine yaw delta at peak (torso commitment). */
  readonly sy?: number;
  /** Pelvis yaw delta at peak (hip drive direction). */
  readonly ry?: number;
  /** Which hand strikes (crosses land left). */
  readonly side?: "left";
}

export const CANONICAL_STRIKE_SIGNATURES: Readonly<
  Record<string, CanonicalStrikeSignature>
> = {
  // ── Electrical / explosive long thrusts (extreme reach, squared shoulders)
  lightning_strike: { h: [0, 0.05, 0.15], p: [0, 0, 0.04], sy: -0.1 },
  lightning_straight: { h: [0.05, 0, 0.12], p: [0.01, 0, 0.03], sy: -0.06, ry: 0.08 },
  thunder_strike: { h: [0, -0.05, 0.17], p: [0, 0, 0.05], sy: -0.14, ry: -0.1 },
  electric_shock: { h: [0.06, 0.03, 0.1], p: [0.02, 0, 0.02], sy: -0.08 },
  cyber_overdrive: { h: [0.05, 0.07, 0.12], p: [0.02, 0.01, 0.04], sy: -0.12, ry: 0.1 },
  system_crash: { h: [0.03, -0.07, 0.15], p: [0, -0.01, 0.06], sy: -0.16 },
  musa_thunder_strike: { h: [-0.04, 0.06, 0.16], p: [0, 0.01, 0.05], sy: -0.11, ry: -0.06 },
  hacker_electric_shock: { h: [0.08, 0.02, 0.08], p: [0.02, 0, 0.02], sy: -0.05, ry: 0.14 },
  hacker_cyber_overdrive: { h: [0.07, 0.09, 0.12], p: [0.03, 0.01, 0.03], sy: -0.13, ry: 0.18 },

  // ── Heaven-rising fists (천권: the fist climbs from the coil to the chin)
  heaven_strike: { h: [-0.02, 0.15, -0.05], e: [0, -0.15, 0], p: [0, 0.01, 0.01], sy: 0.06 },
  // 천권 올려치기: the fist climbs from the low chamber to UNDER the chin at
  // close range (goal z 0.48). The previous delta (+0.19/+0.24) put the goal
  // beyond arm reach at crown height — IK clamped it into a straight-arm
  // reach to 1.05 m that peaked 60 ms before the declared hit.
  geon_heavenly_fist: { h: [0, 0.38, 0.32], e: [0, 0.15, 0], sy: 0.1 },
  // 천둥벽력 엎어지르기: fist cocks overhead then drives DOWN-forward to the
  // temple line (goal z 0.72, y 1.58) with the elbow up behind the fist. The
  // previous delta lifted the goal unreachable overhead (+0.42) and dropped
  // the pole, folding the arm into a chicken-wing whose elbow led the fist.
  geon_heaven_strike: { h: [-0.13, 0.68, 0.16], e: [-0.1, 1.0, -0.85], sy: 0.03 },
  thunderous_uppercut: { h: [0.03, 0.13, -0.03], e: [0, -0.14, 0], p: [0, 0.02, 0.02], sy: 0.12 },

  // ── Counters (역격: weight settles back, short snapping return)
  counter_attack: { h: [-0.03, 0.02, -0.15], p: [0, 0, -0.04], ry: 0.14 },
  counter_strike: { h: [0.03, 0, -0.13], p: [0.01, 0, -0.03], ry: 0.1 },
  shocking_counter: { h: [0, 0.07, -0.11], e: [0, -0.08, 0], p: [0, 0.01, -0.02], ry: 0.16 },
  redirection_counter: { h: [-0.06, -0.03, -0.12], e: [0.05, 0.04, 0], p: [-0.02, 0, -0.03], ry: 0.2 },
  whirlpool_counter: { h: [-0.08, -0.05, -0.09], e: [0.07, 0.06, 0], p: [-0.02, -0.01, -0.02], ry: 0.24 },
  fortress_counter_strike: { h: [0.05, -0.02, -0.16], p: [0.02, 0, -0.05], ry: 0.08 },
  water_counter: { h: [-0.05, -0.07, -0.1], e: [0.06, 0.07, 0], p: [-0.02, -0.01, -0.04], ry: 0.18 },
  rock_counter: { h: [0.06, 0.03, -0.14], p: [0.02, 0, -0.04], ry: 0.06 },
  counter_intelligence: { h: [0.02, 0.06, -0.17], e: [0, -0.05, 0], p: [0, 0.01, -0.05], ry: 0.12 },
  jeongbo_counter_intelligence: { h: [0.04, 0.08, -0.19], e: [0, -0.06, 0], p: [0.01, 0.01, -0.06], ry: 0.15 },
  gan_counter_strike: { h: [-0.02, 0.46, -0.02], e: [0, -0.06, 0], sy: 0.09, ry: 0.07 },
  gan_reversal_technique: { h: [-0.07, 0.08, -0.08], e: [0.04, -0.07, 0], sy: 0.14, ry: 0.11 },
  geon_counter: { h: [0.07, 0.01, -0.15], sy: 0.04, ry: 0.05 },
  gam_water_counter: { h: [0.03, 0.44, -0.12], ry: 0.18 },

  // ── Precision targets (급소: narrow high line or dropped vital line)
  temple_strike: { h: [0.02, 0.12, 0.05], e: [0, -0.1, 0], p: [0, 0.01, 0.01], sy: -0.04 },
  intelligence_strike: { h: [0.01, 0.14, 0.03], e: [0, -0.12, 0], p: [0, 0.01, 0.02], sy: -0.07 },
  deadly_precision: { h: [-0.01, 0.16, 0.01], e: [0, -0.14, 0], p: [0, 0.02, 0], sy: -0.03 },
  shadow_strike: { h: [0.06, 0.1, 0.09], e: [0, -0.09, 0], p: [0.02, 0.01, 0.02], sy: -0.09, ry: -0.14 },
  silent_death: { h: [-0.04, 0.13, -0.03], e: [0, -0.11, 0], p: [-0.01, 0.01, -0.01], sy: -0.02 },
  tactical_strike: { h: [0.05, 0.09, 0.07], e: [0, -0.07, 0], p: [0.02, 0, 0.02], sy: -0.11 },
  data_strike: { h: [0.08, 0.08, 0.02], e: [0, -0.06, 0], p: [0.02, 0.01, 0.01], sy: -0.06, ry: 0.12 },
  psychological_warfare: { h: [0, 0.11, -0.04], e: [0, -0.09, 0], p: [0, 0.01, -0.02], sy: 0.05 },
  darkops_temple_strike: { h: [0.03, 0.58, 0.19], e: [0, -0.15, 0], p: [0, 0.02, 0.01], sy: -0.05 },
  darkops_kidney_strike: { h: [0.07, 0.24, 0.04], e: [0, 0.1, 0], p: [0.02, -0.01, 0.02], sy: -0.13 },
  darkops_spinal_strike: { h: [0.05, 0.52, -0.04], e: [0, -0.05, 0], p: [0.01, -0.02, 0.03], sy: -0.15 },

  // ── Flurries (연타: wide rotational commitment through the hips)
  rapid_barrage: { h: [0.11, 0.02, 0.05], p: [0.02, 0, 0.02], sy: 0.3 },
  rhythmic_strikes: { h: [-0.09, 0.04, 0.04], p: [-0.02, 0, 0.02], sy: -0.28 },
  son_rhythmic_strikes: { side: "left", h: [-0.06, 0.48, -0.06], sy: 0.34 },
  son_whirlwind_barrage: { h: [0.07, 0.5, 0.02], e: [-0.05, -0.05, 0], sy: 0.47 },
  ruthless_assault: { h: [0.13, 0.05, 0.09], p: [0.03, 0.01, 0.04], sy: 0.38 },
  street_brawl: { h: [-0.12, -0.04, 0.07], p: [-0.03, -0.01, 0.03], sy: -0.36 },
  jojik_street_brawl: { h: [-0.14, -0.06, 0.09], p: [-0.04, -0.01, 0.04], sy: -0.42 },
  jojik_ruthless_assault: { h: [0.15, 0.07, 0.11], p: [0.04, 0.01, 0.05], sy: 0.44 },
  improvised_weapon: { h: [0.09, 0.11, 0.03], e: [0, -0.08, 0], p: [0.01, 0.01, 0.01], sy: 0.26 },
  jojik_improvised_weapon: { h: [0.11, 0.13, 0.05], e: [0, -0.1, 0], p: [0.02, 0.01, 0.02], sy: 0.32 },

  // ── Flow / reach (유격: arcing, extended lines)
  flowing_river_strike: { h: [0.15, 0.03, 0.03], e: [-0.08, 0.05, 0], p: [0.03, 0, 0.01], sy: -0.18 },
  dragon_fist: { h: [0.11, 0.15, 0.11], e: [-0.06, -0.12, 0], p: [0.02, 0.01, 0.03], sy: 0.16 },
  musa_dragon_fist: { h: [0.13, 0.17, 0.13], e: [-0.07, -0.14, 0], p: [0.03, 0.01, 0.04], sy: 0.2 },
  stone_wall_thrust: { h: [-0.07, -0.02, 0.1], p: [-0.02, 0, 0.05], sy: -0.02 },
  flowing_cross: { side: "left", h: [0.17, 0.05, 0.05], e: [-0.06, 0.06, 0], p: [0.03, 0, 0.03], sy: 0.24 },
  // Hapkido flowing knife-hand chain (유수연타): lead edge opens to the neck,
  // torso keeps turning so the second strike is already loading.
  tae_flowing_strikes: { side: "left", h: [-0.04, 0.54, -0.1], e: [-0.05, 0.04, 0], sy: 0.16 },
  // ── Lightning lead snap (벽력일섬: the lead fist arrives before the guard moves)
  jin_lightning_flash: { side: "left", h: [-0.02, 0.46, -0.04], sy: -0.05, ry: 0.04 },

  // ── Liver / kidney hooks (간장·신장 갈고리): short rib-line rotation
  liver_disruption: { h: [-0.1, -0.07, 0.03], e: [0.07, 0.05, 0], sy: -0.15, ry: 0.08 },
  darkops_liver_disruption: { h: [-0.08, 0.32, 0.16], e: [0.06, 0.04, 0], sy: -0.12, ry: 0.06 },

  // ── Spear-hand thrusts (관수): fingertips extend past the knuckle line
  li_flame_spear: { h: [-0.02, 0.3, -0.08], e: [0, -0.03, 0], sy: -0.08 },
  darkops_throat_strike: { h: [-0.03, 0.34, 0.05], e: [0, -0.05, 0], sy: -0.04 },
  darkops_eye_gouge: { h: [-0.02, 0.6, 0.12], e: [0, -0.06, 0], sy: -0.03 },
  amsalja_silent_death: { h: [-0.04, 0.13, -0.03], e: [0, -0.11, 0], p: [-0.01, 0.01, -0.01], sy: -0.02 },
  jeongbo_intelligence_strike: { h: [0.01, 0.14, 0.03], e: [0, -0.12, 0], p: [0, 0.01, 0.02], sy: -0.07 },

  // ── Single-knuckle nerve lines (일지권): narrow, non-telegraphing line
  li_nerve_strike: { h: [0.02, 0.34, 0.03], e: [0, -0.05, 0], sy: -0.06 },
  darkops_nerve_paralysis: { h: [0.02, 0.3, 0.04], e: [0, -0.06, 0], p: [0, 0.01, 0.01], sy: -0.05 },
  darkops_brachial_plexus_strike: { h: [0.04, 0.38, 0.03], e: [0, -0.08, 0], p: [0.01, 0.01, 0.02], sy: -0.07 },
  amsalja_shadow_strike: { h: [0.06, 0.1, 0.09], e: [0, -0.09, 0], p: [0.02, 0.01, 0.02], sy: -0.09, ry: -0.14 },
  amsalja_nerve_strike: { h: [0.05, 0.12, 0.05], e: [0, -0.1, 0], p: [0.01, 0.01, 0.02], sy: -0.08 },
  jeongbo_tactical_strike: { h: [0.05, 0.09, 0.07], e: [0, -0.07, 0], p: [0.02, 0, 0.02], sy: -0.11 },

  // ── Vital-point presses (급소누르기): short, vertical, weight-forward
  li_pressure_point: { h: [0.0, 0.36, -0.08], e: [0, -0.02, 0], sy: -0.04 },
  darkops_solar_plexus_paralyze: { h: [0.0, -0.05, 0.07], e: [0, -0.03, 0], sy: -0.05 },
  amsalja_deadly_precision: { h: [-0.01, 0.16, 0.01], e: [0, -0.14, 0], p: [0, 0.02, 0], sy: -0.03 },
  hacker_data_strike: { h: [0.08, 0.08, 0.02], e: [0, -0.06, 0], p: [0.02, 0.01, 0.01], sy: -0.06, ry: 0.12 },
  jeongbo_psychological_warfare: { h: [0, 0.11, -0.04], e: [0, -0.09, 0], p: [0, 0.01, -0.02], sy: 0.05 },

  // ── Palm-heel drives (장권): heel leads, fingers cocked back
  // 장권: palm heel arrives at chin height from the shoulder line, elbow
  // carried high (pole lifted) so the forearm drives forward-up instead of
  // scooping from the ribs. Previous +0.30 lift pushed the goal to y 1.70.
  geon_palm_strike: { h: [-0.02, 0.56, -0.06], e: [0, 0.45, 0.1], sy: 0.05 },
  li_solar_plexus_strike: { h: [-0.03, 0.17, 0.03], e: [0, 0.03, 0], sy: 0.04 },
  darkops_ear_strike: { h: [-0.06, 0.58, -0.14], e: [0.04, 0.02, 0], sy: 0.08, ry: -0.08 },

  // ── Two-palm push (두손밀기): both palms land together, hips square
  son_flowing_push: { h: [0.02, 0.1, 0.05], e: [0, -0.04, 0], sy: -0.06 },

  // ── Vital-point strikes (급소: precise, angled off the base line)
  occipital_strike: { h: [-0.04, 0.1, -0.02], e: [0, -0.1, 0], sy: 0.08 },
  spleen_rupture: { h: [-0.06, -0.04, 0.03], p: [-0.02, 0, 0.02], ry: 0.12 },

  // ── Hammer / overhand power (hammer_fist is the branch baseline)
  shocking_hammer_fist: { h: [0.06, 0.07, 0.04], p: [0.02, 0.01, 0.03], sy: -0.1 },
  avalanche_hammer: { h: [0.12, -0.05, 0.11], p: [0.04, -0.01, 0.05], sy: -0.18 },
  mountain_breaker: { h: [-0.05, -0.09, 0.15], p: [-0.02, -0.02, 0.06], sy: -0.24 },
  musa_mountain_breaker: { h: [-0.07, -0.12, 0.18], p: [-0.03, -0.02, 0.07], sy: -0.3 },

  // ── Elbows (elbow_strike horizontal strike is the branch baseline)
  spinning_elbow: { h: [-0.1, 0, -0.05], e: [-0.05, -0.03, 0.22], p: [0, 0, 0.02], sy: 0.45, ry: 0.15 },
  temple_elbow: { h: [0.04, 0.14, 0], e: [0, -0.14, 0.05], p: [0, 0.01, 0.01], sy: -0.05 },
  spinning_back_elbow: { h: [0.13, 0, 0], e: [0.1, -0.07, 0.05], p: [0, 0, 0.02], sy: -0.45, ry: -0.12 },
  spinal_elbow: { h: [0.03, -0.13, 0], e: [0, -0.06, 0.06], p: [0, -0.01, 0.03], sy: -0.14 },
  brachial_elbow: { h: [0.05, 0.07, 0], e: [0, -0.05, 0.05], p: [0.01, 0, 0.01], sy: 0.08 },
  crushing_elbow: { h: [0.04, 0, 0.02], e: [0, -0.04, 0.08], p: [0.02, 0, 0.05], sy: -0.08, ry: 0.1 },
  // 팔꿈치치기 (rising elbow to the jaw): the uppercut mechanics hand goal
  // is drawn forward/down into a chamber beside the ribs and the elbow pole
  // is driven UP so the elbow point (the striker) rides to jaw height —
  // FK grid-probed (probe2): hand-forward + up-pole maximized elbow height
  // at 1.64 m guarded vs the 1.79 m jaw vital (dh −0.15).
  geon_elbow_smash: { h: [-0.12, -0.22, 0.12], e: [0, 0.85, 0], sy: -0.18, ry: 0.06 },
  li_temple_strike: { h: [0.05, 0.52, 0], e: [-0.03, -0.21, 0.06], sy: 0.12, ry: -0.05 },
  son_spinning_elbow: { h: [-0.13, 0.02, -0.04], e: [-0.04, -0.04, 0.44], sy: 0.42, ry: 0.2 },

  // ── Kick foot retunes (shared mechanics serve several heights) ──
  // Flying side kick (공중 옆차기) must reach the solar plexus in flight;
  // the shared flying_side goal sat 0.20 m low at full extension.
  jin_flying_sidekick: { f: [0, 0.22, -0.06] },
  // Taekyon footwork strike (품밟기 연속 발질) skims the lead knee (0.34 m);
  // the shared goal floated at mid-thigh height.
  son_rapid_footwork: { f: [0, -0.18, 0] },
  // Sweeping low kick (낮은 발질) must skim the shin (0.24 m), not chop at
  // mid-shin-plus — the shared low-kick goal sat 0.16 m high.
  son_sweeping_low_kick: { f: [0, -0.18, 0.04] },
  // Femoral nerve chop (대퇴신경 타격) lands on the thigh (0.63 m); the
  // shared low-kick goal peaked at hip height (0.95 m FK).
  darkops_femoral_nerve_strike: { f: [0, 0.04, 0] },
  // ── Grapple grips (관절기 마무리): peak hand geometry per technique ──
  // Silent carotid (무소리 경동맥 압박): one hand compresses the carotid
  // from the side, the other cups the head and guides it forward — vs the
  // rear choke's two-handed forearm clasp below.
  darkops_silent_carotid: { h: [0.08, 0.05, -0.09], lh: [0.08, 0.06, -0.09] },
  // Rear choke (뒤조르기): both hands clasp under the chin, elbows flare
  // to squeeze the forearm across the throat.
  darkops_rear_choke: { h: [0.02, -0.02, 0.02], lh: [0, -0.05, 0.03], e: [0.12, -0.05, 0.04], le: [-0.12, -0.05, 0.04] },
  // Grounded-frame retunes (vital heights moved +0.16 m when the raw bind
  // frame was replaced by the grounded frame — see VitalTargeting): kicks
  // whose shared goals sat low against their declared targets.
  jin_jumping_front_kick: { f: [0, 0.26, -0.08] },
  jin_tornado_kick: { f: [0, 0.24, -0.04] },
  geon_axe_kick: { f: [0, 0.38, -0.04] },
  // Scaled-probe retunes: with foot probing on the measurement rig, these
  // kicks' authored goals land ~0.2 m under their grounded vital targets.
  geon_frontal_kick: { f: [0, 0.18, 0] },
  geon_roundhouse_kick: { f: [0, 0.1, 0.03] },
  li_sidekick: { f: [0, 0.18, 0] },
  // Gon deep-stance sweep (발걸기 닮은 낮은 sweeping) must scythe at shin
  // height (0.40 m) — the authored slide skimmed the floor at 0.14 m once
  // probed on the scaled rig from the anchored deep pelvis.
  gon_leg_sweep: { f: [0, 0.22, 0] },
};

/** Add two pose-space deltas (undefined base = no-op). */
function addDelta(
  base: Vec3Tuple | undefined,
  delta: Vec3Tuple | undefined,
): Vec3Tuple | undefined {
  if (!delta) return base;
  const b = base ?? [0, 0, 0];
  return [b[0] + delta[0], b[1] + delta[1], b[2] + delta[2]];
}

/**
 * Apply the per-technique strike signature at the peak keyframe only.
 * Guard, windup, and retract stay on the shared family branch so timing and
 * anticipation read consistently while the impact pose is one of a kind.
 */
function applyStrikeSignature(
  pose: CanonicalPose,
  family: CanonicalCombatFamily,
  name: string,
  phase: "windup" | "peak" | "retract",
): CanonicalPose {
  if (phase !== "peak") return pose;
  const isKick = family === "kick" || family === "low_kick";
  if (
    !isKick &&
    family !== "punch" &&
    family !== "elbow" &&
    family !== "pressure" &&
    family !== "grapple" &&
    family !== "throw"
  ) {
    return pose;
  }
  const sig = CANONICAL_STRIKE_SIGNATURES[name];
  if (!sig) return pose;
  if (isKick && !sig.f) return pose;
  // Grapple/throw signatures shape the peak grip only; skip the copy when
  // the entry carries no hand/foot deltas for those families.
  if (
    !isKick &&
    (family === "grapple" || family === "throw") &&
    !sig.h &&
    !sig.lh &&
    !sig.e &&
    !sig.le &&
    !sig.f
  ) {
    return pose;
  }
  const left = sig.side === "left";
  const spine = pose.spineUpperRot ?? [0.06, 0.08, 0];
  const pelvisRot = pose.pelvisRot ?? [0.08, 0.22, 0];
  return {
    ...pose,
    rightHand: left ? pose.rightHand : (addDelta(pose.rightHand, sig.h) as Vec3Tuple),
    rightElbowPole: left
      ? pose.rightElbowPole
      : addDelta(pose.rightElbowPole, sig.e),
    leftHand: addDelta(pose.leftHand, left ? sig.h : sig.lh) as Vec3Tuple,
    leftElbowPole: addDelta(pose.leftElbowPole, left ? sig.e : sig.le),
    // Kick families: retune the striking foot's height/reach to the declared
    // target (e.g. a sweep that must skim the shin, a flying side kick that
    // must reach the solar plexus) without disturbing the shared mechanics.
    rightFoot: left ? pose.rightFoot : (addDelta(pose.rightFoot, sig.f) as Vec3Tuple),
    leftFoot: left ? (addDelta(pose.leftFoot, sig.f) as Vec3Tuple) : pose.leftFoot,
    pelvisOffset: addDelta(pose.pelvisOffset, sig.p) as Vec3Tuple,
    pelvisRot: sig.ry
      ? [pelvisRot[0], pelvisRot[1] + sig.ry, pelvisRot[2]]
      : pose.pelvisRot,
    spineUpperRot: sig.sy
      ? [spine[0], spine[1] + sig.sy, spine[2]]
      : pose.spineUpperRot,
  };
}

function buildCanonicalClipFromStyle(
  name: string,
  animationTypeForTiming: AnimationType,
  fixedRecoverySec?: number,
): SkeletalAnimation {
  const timing = getAnimationHitTiming(animationTypeForTiming);
  if (!timing) {
    throw new Error(`Missing hit timing for "${animationTypeForTiming}" ("${name}")`);
  }
  const { peakTime } = timing.hitWindow;
  const styleKey = name;
  const family = getCanonicalCombatFamily(styleKey);
  const clipKickStyle = getKickStyle(styleKey);
  const isDefense = family === "block" || family === "parry";
  const requireHipTurn =
    (name.includes("kick") || name.includes("chagi")) &&
    !CANONICAL_LINEAR_KICK_KEYS.has(name);

  let baseRecoverySec = fixedRecoverySec ?? 0.2;
  if (fixedRecoverySec === undefined) {
    // Deterministic spread inside [0.18, 0.23] s keeps recovery varied yet valid.
    baseRecoverySec = 0.18 + ((name.length * 7 + (styleKey.charCodeAt(0) ?? 0)) % 6) * 0.01;
  }
  const duration = canonicalDurationAfterPeak(
    peakTime,
    baseRecoverySec,
    fixedRecoverySec !== undefined,
  );

  // Windup (준비 동작) placement: the chamber/coil pose is reached at 45% of
  // the time-to-peak so it reads as a deliberate load (~100 ms on a typical
  // strike) instead of a 60 ms blur squeezed under the old hit-window cap.
  // The axe kick (내려차기) inverts the emphasis: the straight leg must rise
  // overhead under control while the chop down is the fast segment, so its
  // windup sits at 62% of the time-to-peak.
  const windupFraction = clipKickStyle === "axe" ? 0.62 : 0.45;
  let windup = Number((peakTime * windupFraction).toFixed(4));
  if (windup <= 0 || windup >= peakTime) {
    windup = Number((peakTime * 0.4).toFixed(4));
  }
  const recoverMid = Number(
    (peakTime + (duration - peakTime) * 0.45).toFixed(4),
  );

  const guardPose = applyTrigramStanceFlavor(
    canonicalGuardPose(((name.charCodeAt(0) % 11) - 5) * 0.014),
    name,
  );
  const aerial = clipKickStyle
    ? KICK_STYLE_INFO[clipKickStyle].aerial
    : isAerialKickKey(family, name);
  const phasePose = (phase: "windup" | "peak" | "retract"): CanonicalPose => {
    let pose = canonicalFamilyPose(family, styleKey, phase, requireHipTurn);
    if (aerial) pose = applyJumpAirtime(pose, phase);
    pose = applyStrikeSignature(pose, family, name, phase);
    pose = applyCanonicalSpotting(pose, phase);
    return applyTrigramStanceFlavor(pose, name);
  };
  // Easing profile (playback applies the *next* keyframe's easing to each
  // segment): chamber loads deliberately (ease-in-out), the strike segment
  // ACCELERATES into contact (ease-in — a limb that decelerates into the
  // target reads as a slow push, and its measured peak then precedes the
  // declared hit peak), and the retract settles back under control (ease-out).
  const keyframes = [
    canonicalPoseToKeyframe(0, guardPose, "ease-out"),
    canonicalPoseToKeyframe(windup, phasePose("windup"), "ease-in-out"),
    canonicalPoseToKeyframe(peakTime, phasePose("peak"), "ease-in"),
    canonicalPoseToKeyframe(recoverMid, phasePose("retract"), "ease-out"),
    canonicalNeutralKeyframe(duration, canonicalKickFinalYaw(clipKickStyle)),
  ];
  const clip: SkeletalAnimation = {
    name,
    koreanName:
      CANONICAL_SPECIAL_NAMES_KR[name] ?? CANONICAL_FAMILY_NAMES_KR[family],
    keyframes,
    duration,
    loop: false,
    type: isDefense ? "defense" : "attack",
  };
  markBiomechanicalClip(
    clip,
    // The fourth key is the recovery/retract pose. The fifth is the neutral
    // return, whose zero rotations otherwise make both limb chains exactly
    // straight; it must be corrected during playback just like an interior
    // sample, while the strike and guard keys remain verbatim.
    keyframes.slice(0, -1).map((key) => key.time),
  );
  return clip;
}

/** All combat `AnimationType` values in enum declaration order (193 values). */
export const CANONICAL_COMBAT_KEYS: readonly AnimationType[] = Object.values(
  AnimationType,
).filter(
  (v): v is AnimationType =>
    typeof v === "string" && !NON_COMBAT_ANIMATION_TYPES.has(v),
);

const CANONICAL_FIXED_RECOVERY_SEC: Readonly<Record<string, number>> = {
  cross: 0.22,
  elbow_strike: 0.16,
  knee_strike: 0.19,
  jab: 0.2,
};

/**
 * Canonical IK clips keyed by `AnimationType` string (193 entries). Each clip's
 * `.name === key`, `loop === false`, and has an exact keyframe at `hitWindow.peakTime`.
 */
export const CANONICAL_COMBAT_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  for (const key of CANONICAL_COMBAT_KEYS) {
    const k = String(key);
    map.set(k, buildCanonicalClipFromStyle(k, key, CANONICAL_FIXED_RECOVERY_SEC[k]));
  }
  return map;
})();

/** All 87 technique IDs (66 Korean technique IDs ∪ 21 archetype TechniqueIds). */
export const CANONICAL_TECHNIQUE_IDS: readonly string[] = Array.from(
  new Set([
    ...Object.keys(KOREAN_TECHNIQUE_ANIMATION_MAP),
    ...Object.keys(TECHNIQUE_TO_ANIMATION_TYPE),
  ]),
);

/**
 * Canonical IK technique-ID clips for all 87 technique IDs (`name === id`).
 * Every technique peaks at `getAnimationTypeForTechnique(id)`'s `peakTime`, which
 * is the exact `hitWindow.peakTime` used by `useCombatActions.handleAttack` and
 * `resolveAttack`. Clips are never placed under a wrong `AnimationType` key.
 */
export const CANONICAL_TECHNIQUE_ID_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = (() => {
  const map = new Map<string, SkeletalAnimation>();
  for (const id of CANONICAL_TECHNIQUE_IDS) {
    const mappedType = getAnimationTypeForTechnique(id);
    if (!mappedType || !getAnimationHitTiming(mappedType)) {
      throw new Error(`Technique "${id}" has no timed combat AnimationType`);
    }
    map.set(id, buildCanonicalClipFromStyle(id, mappedType));
  }
  return map;
})();
