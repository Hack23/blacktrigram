/**
 * Skeleton rig implementation for articulated body model
 *
 * Creates and manages humanoid skeletal rig with 28 bones for realistic
 * martial arts animations. Implements bone hierarchy following Korean martial
 * arts body mechanics.
 *
 * Now supports dynamic scaling based on player physical attributes for
 * anatomically accurate body proportions per archetype.
 *
 * @module systems/animation/SkeletonRig
 * @category Animation System
 * @korean 골격시스템
 */

import { PhysicalAttributes } from "@/types/common";
import type {
  Bone,
  BoneChain,
  JointConstraint,
  SkeletalRig,
  AnimationKeyframe,
} from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";
import {
  calculateSkeletonDimensions,
  cmToMeters,
} from "@/utils/characterScaling";
import * as THREE from "three";

/**
 * Create a bone with default rest pose
 *
 * Helper function to create a bone with position, rotation, and scale.
 * Sets up rest pose for animation blending.
 *
 * @param name - Unique bone identifier
 * @param parent - Parent bone (null for root)
 * @param position - Local position relative to parent [x, y, z]
 * @param length - Bone length for rendering
 * @returns Newly created bone
 *
 * @korean 뼈생성
 */
export const createBone = (
  name: string,
  parent: Bone | null,
  position: [number, number, number],
  length = 0.1,
): Bone => {
  const pos = new THREE.Vector3(position[0], position[1], position[2]);
  const rot = new THREE.Euler(0, 0, 0);
  const scale = new THREE.Vector3(1, 1, 1);

  const bone: Bone = {
    name,
    parent,
    position: pos.clone(),
    rotation: rot.clone(),
    scale: scale.clone(),
    children: [],
    length,
    restPosition: pos.clone(),
    restRotation: rot.clone(),
  };

  // Add to parent's children
  if (parent) {
    parent.children.push(bone);
  }

  return bone;
};

/**
 * Create complete humanoid skeletal rig
 *
 * Creates 28-bone humanoid skeleton following Korean martial arts anatomy:
 * - 1 root (pelvis)
 * - 3 spine bones
 * - 2 head bones (neck, head)
 * - 12 arm bones (6 per arm)
 * - 10 leg bones (5 per leg)
 *
 * Total: 28 bones (under 30 bone limit for 60fps performance)
 *
 * @returns Complete skeletal rig with bone hierarchy
 *
 * @example
 * ```typescript
 * const rig = createHumanoidRig();
 * const rightHand = rig.bones.get(BoneName.HAND_R);
 * console.log(`Hand position: ${rightHand?.position}`);
 * ```
 *
 * @korean 인간형골격생성
 */
export const createHumanoidRig = (): SkeletalRig => {
  // Root (pelvis) - center of mass at hip height
  // Pelvis height = sum of leg segments (hip + thigh + knee + shin + foot)
  // = 0.1 + 0.3 + 0.3 + 0.3 + 0.1 = 1.1 to have feet at Y=0
  const root = createBone(BoneName.PELVIS, null, [0, 1.1, 0], 0.15);

  // Spine chain (3 bones)
  const spine1 = createBone(BoneName.SPINE_LOWER, root, [0, 0.15, 0], 0.2);
  const spine2 = createBone(BoneName.SPINE_MIDDLE, spine1, [0, 0.2, 0], 0.2);
  const spine3 = createBone(BoneName.SPINE_UPPER, spine2, [0, 0.2, 0], 0.2);

  // Head chain (2 bones)
  const neck = createBone(BoneName.NECK, spine3, [0, 0.15, 0], 0.1);
  const head = createBone(BoneName.HEAD, neck, [0, 0.2, 0], 0.2);

  // Left arm chain (6 bones)
  const leftShoulder = createBone(
    BoneName.SHOULDER_L,
    spine3,
    [-0.15, 0.1, 0],
    0.1,
  );
  const leftUpperArm = createBone(
    BoneName.UPPER_ARM_L,
    leftShoulder,
    [-0.15, 0, 0],
    0.25,
  );
  const leftElbow = createBone(
    BoneName.ELBOW_L,
    leftUpperArm,
    [-0.25, 0, 0],
    0.05,
  );
  const leftForearm = createBone(
    BoneName.FOREARM_L,
    leftElbow,
    [-0.25, 0, 0],
    0.25,
  );
  const leftWrist = createBone(
    BoneName.WRIST_L,
    leftForearm,
    [-0.15, 0, 0],
    0.05,
  );
  const leftHand = createBone(BoneName.HAND_L, leftWrist, [-0.08, 0, 0], 0.08);

  // Right arm chain (6 bones - mirror of left)
  const rightShoulder = createBone(
    BoneName.SHOULDER_R,
    spine3,
    [0.15, 0.1, 0],
    0.1,
  );
  const rightUpperArm = createBone(
    BoneName.UPPER_ARM_R,
    rightShoulder,
    [0.15, 0, 0],
    0.25,
  );
  const rightElbow = createBone(
    BoneName.ELBOW_R,
    rightUpperArm,
    [0.25, 0, 0],
    0.05,
  );
  const rightForearm = createBone(
    BoneName.FOREARM_R,
    rightElbow,
    [0.25, 0, 0],
    0.25,
  );
  const rightWrist = createBone(
    BoneName.WRIST_R,
    rightForearm,
    [0.15, 0, 0],
    0.05,
  );
  const rightHand = createBone(BoneName.HAND_R, rightWrist, [0.08, 0, 0], 0.08);

  // Left leg chain (5 bones)
  const leftHip = createBone(BoneName.HIP_L, root, [-0.1, -0.1, 0], 0.1);
  const leftThigh = createBone(BoneName.THIGH_L, leftHip, [0, -0.3, 0], 0.3);
  const leftKnee = createBone(BoneName.KNEE_L, leftThigh, [0, -0.3, 0], 0.05);
  const leftShin = createBone(BoneName.SHIN_L, leftKnee, [0, -0.3, 0], 0.3);
  const leftFoot = createBone(BoneName.FOOT_L, leftShin, [0, -0.1, 0.1], 0.15);

  // Right leg chain (5 bones - mirror of left)
  const rightHip = createBone(BoneName.HIP_R, root, [0.1, -0.1, 0], 0.1);
  const rightThigh = createBone(BoneName.THIGH_R, rightHip, [0, -0.3, 0], 0.3);
  const rightKnee = createBone(BoneName.KNEE_R, rightThigh, [0, -0.3, 0], 0.05);
  const rightShin = createBone(BoneName.SHIN_R, rightKnee, [0, -0.3, 0], 0.3);
  const rightFoot = createBone(
    BoneName.FOOT_R,
    rightShin,
    [0, -0.1, 0.1],
    0.15,
  );

  // Create bone map for fast lookup
  const bones = new Map<string, Bone>([
    [BoneName.PELVIS, root],
    [BoneName.SPINE_LOWER, spine1],
    [BoneName.SPINE_MIDDLE, spine2],
    [BoneName.SPINE_UPPER, spine3],
    [BoneName.NECK, neck],
    [BoneName.HEAD, head],
    [BoneName.SHOULDER_L, leftShoulder],
    [BoneName.UPPER_ARM_L, leftUpperArm],
    [BoneName.ELBOW_L, leftElbow],
    [BoneName.FOREARM_L, leftForearm],
    [BoneName.WRIST_L, leftWrist],
    [BoneName.HAND_L, leftHand],
    [BoneName.SHOULDER_R, rightShoulder],
    [BoneName.UPPER_ARM_R, rightUpperArm],
    [BoneName.ELBOW_R, rightElbow],
    [BoneName.FOREARM_R, rightForearm],
    [BoneName.WRIST_R, rightWrist],
    [BoneName.HAND_R, rightHand],
    [BoneName.HIP_L, leftHip],
    [BoneName.THIGH_L, leftThigh],
    [BoneName.KNEE_L, leftKnee],
    [BoneName.SHIN_L, leftShin],
    [BoneName.FOOT_L, leftFoot],
    [BoneName.HIP_R, rightHip],
    [BoneName.THIGH_R, rightThigh],
    [BoneName.KNEE_R, rightKnee],
    [BoneName.SHIN_R, rightShin],
    [BoneName.FOOT_R, rightFoot],
  ]);

  return {
    root,
    bones,
    boneCount: bones.size,
  };
};

/**
 * Create humanoid rig with dynamic scaling based on physical attributes.
 *
 * **Korean**: 신체 속성 기반 골격 생성 (Physical Attributes-Based Skeleton Creation)
 *
 * Creates a 28-bone humanoid skeleton with bone lengths scaled according to
 * the fighter's physical attributes. This allows each archetype to have
 * anatomically accurate body proportions that affect combat hitboxes, vital
 * point positioning, and visual representation.
 *
 * ## Visual Amplification
 *
 * The scaling system applies amplification factors to create distinct visual
 * silhouettes while maintaining anatomical realism:
 *
 * - **2.5x limb amplification**: Makes reach differences clearly visible
 * - **1.15x shoulder amplification**: Creates recognizable body width differences
 * - **1.5x height amplification**: Subtle overall size differences
 *
 * ### Archetype Silhouettes Created
 *
 * The following table shows the effective shoulder span after amplification
 * (full span = offset * 2). Values show raw attribute → amplified visual span.
 *
 * | Archetype | Shoulders (Raw → Amplified Span) | Height | Silhouette |
 * |-----------|----------------------------------|--------|------------|
 * | Hacker    | 43cm → 49.5cm | 175cm | Compact, narrow |
 * | Amsalja   | 44cm → 50.6cm | 186cm | Tall, lean |
 * | Jeongbo   | 45cm → 51.8cm | 179cm | Balanced |
 * | Musa      | 46cm → 52.9cm | 180cm | Athletic |
 * | Jojik     | 54cm → 62.1cm | 188cm | Massive, wide |
 *
 * Note: Amplified span = raw width * 1.15 (shoulder amplification factor)
 * Percentage differences remain constant, but absolute gaps are amplified:
 * - Raw gap: Jojik (54cm) - Hacker (43cm) = 11cm
 * - Amplified gap: 62.1cm - 49.5cm = 12.6cm (15% larger absolute difference)
 *
 * @param attributes - Physical attributes to scale the skeleton
 * @returns Complete skeletal rig with scaled bone dimensions
 *
 * @example
 * ```typescript
 * import { AMSALJA_PHYSICAL } from "@/data/archetypePhysicalAttributes";
 *
 * // Create skeleton for lean assassin archetype
 * const amsaljaRig = createScaledHumanoidRig(AMSALJA_PHYSICAL);
 * // Results in taller skeleton with longer limbs, narrower shoulders
 * // Height: 186cm, Legs: 102cm, Arms: 82cm, Shoulders: 44cm
 *
 * // Create skeleton for heavy brawler archetype
 * const jojikRig = createScaledHumanoidRig(JOJIK_PHYSICAL);
 * // Results in stockier skeleton with wider shoulders, thicker torso
 * // Height: 188cm, Legs: 100cm, Arms: 84cm, Shoulders: 54cm (25% wider!)
 * ```
 *
 * @korean 크기조정된인간형골격생성
 */
export const createScaledHumanoidRig = (
  attributes: PhysicalAttributes,
): SkeletalRig => {
  // Calculate anatomically correct bone dimensions in meters
  const dims = calculateSkeletonDimensions(attributes);

  // Calculate shoulder offset (half of shoulder width) in meters
  const shoulderOffsetMeters = cmToMeters(attributes.shoulderWidth) / 2;
  const hipOffsetMeters = cmToMeters(attributes.shoulderWidth) * 0.35; // Hips are ~70% of shoulder width

  // Root (pelvis) - position at pelvis height (ground + leg length + foot)
  // This ensures feet are at Y=0
  const root = createBone(
    BoneName.PELVIS,
    null,
    [0, dims.pelvisHeight, 0],
    dims.hip,
  );

  // Spine chain (3 bones) - using actual torso segment lengths
  const spine1 = createBone(
    BoneName.SPINE_LOWER,
    root,
    [0, dims.spineLower * 0.5, 0], // Start half a segment up from pelvis
    dims.spineLower,
  );
  const spine2 = createBone(
    BoneName.SPINE_MIDDLE,
    spine1,
    [0, dims.spineMiddle, 0],
    dims.spineMiddle,
  );
  const spine3 = createBone(
    BoneName.SPINE_UPPER,
    spine2,
    [0, dims.spineUpper, 0],
    dims.spineUpper,
  );

  // Head chain (2 bones) - using actual neck and head sizes
  const neck = createBone(
    BoneName.NECK,
    spine3,
    [0, dims.neck * 0.5, 0], // Start from top of spine
    dims.neck,
  );
  const head = createBone(
    BoneName.HEAD,
    neck,
    [0, dims.head * 0.75, 0], // Head center offset
    dims.head,
  );

  // Left arm chain (6 bones) - using actual arm segment lengths
  const leftShoulder = createBone(
    BoneName.SHOULDER_L,
    spine3,
    [-shoulderOffsetMeters * 0.7, dims.neck * 0.3, 0], // Shoulder starts inward from edge
    dims.shoulder,
  );
  const leftUpperArm = createBone(
    BoneName.UPPER_ARM_L,
    leftShoulder,
    [-dims.shoulder, 0, 0], // Extend outward by shoulder length
    dims.upperArm,
  );
  const leftElbow = createBone(
    BoneName.ELBOW_L,
    leftUpperArm,
    [-dims.upperArm, 0, 0], // End of upper arm
    dims.elbow,
  );
  const leftForearm = createBone(
    BoneName.FOREARM_L,
    leftElbow,
    [-dims.elbow, 0, 0], // Past elbow joint
    dims.forearm,
  );
  const leftWrist = createBone(
    BoneName.WRIST_L,
    leftForearm,
    [-dims.forearm, 0, 0], // End of forearm
    dims.wrist,
  );
  const leftHand = createBone(
    BoneName.HAND_L,
    leftWrist,
    [-dims.wrist, 0, 0], // Past wrist
    dims.hand,
  );

  // Right arm chain (6 bones - mirror of left)
  const rightShoulder = createBone(
    BoneName.SHOULDER_R,
    spine3,
    [shoulderOffsetMeters * 0.7, dims.neck * 0.3, 0],
    dims.shoulder,
  );
  const rightUpperArm = createBone(
    BoneName.UPPER_ARM_R,
    rightShoulder,
    [dims.shoulder, 0, 0],
    dims.upperArm,
  );
  const rightElbow = createBone(
    BoneName.ELBOW_R,
    rightUpperArm,
    [dims.upperArm, 0, 0],
    dims.elbow,
  );
  const rightForearm = createBone(
    BoneName.FOREARM_R,
    rightElbow,
    [dims.elbow, 0, 0],
    dims.forearm,
  );
  const rightWrist = createBone(
    BoneName.WRIST_R,
    rightForearm,
    [dims.forearm, 0, 0],
    dims.wrist,
  );
  const rightHand = createBone(
    BoneName.HAND_R,
    rightWrist,
    [dims.wrist, 0, 0],
    dims.hand,
  );

  // Left leg chain (5 bones) - using actual leg segment lengths
  const leftHip = createBone(
    BoneName.HIP_L,
    root,
    [-hipOffsetMeters, -dims.hip * 0.5, 0],
    dims.hip,
  );
  const leftThigh = createBone(
    BoneName.THIGH_L,
    leftHip,
    [0, -dims.hip, 0], // Drop down from hip
    dims.thigh,
  );
  const leftKnee = createBone(
    BoneName.KNEE_L,
    leftThigh,
    [0, -dims.thigh, 0], // End of thigh
    dims.knee,
  );
  const leftShin = createBone(
    BoneName.SHIN_L,
    leftKnee,
    [0, -dims.knee, 0], // Past knee
    dims.shin,
  );
  const leftFoot = createBone(
    BoneName.FOOT_L,
    leftShin,
    [0, -dims.shin, dims.foot * 0.5], // End of shin, slight forward for foot
    dims.foot,
  );

  // Right leg chain (5 bones - mirror of left)
  const rightHip = createBone(
    BoneName.HIP_R,
    root,
    [hipOffsetMeters, -dims.hip * 0.5, 0],
    dims.hip,
  );
  const rightThigh = createBone(
    BoneName.THIGH_R,
    rightHip,
    [0, -dims.hip, 0],
    dims.thigh,
  );
  const rightKnee = createBone(
    BoneName.KNEE_R,
    rightThigh,
    [0, -dims.thigh, 0],
    dims.knee,
  );
  const rightShin = createBone(
    BoneName.SHIN_R,
    rightKnee,
    [0, -dims.knee, 0],
    dims.shin,
  );
  const rightFoot = createBone(
    BoneName.FOOT_R,
    rightShin,
    [0, -dims.shin, dims.foot * 0.5],
    dims.foot,
  );

  // Create bone map for fast lookup
  const bones = new Map<string, Bone>([
    [BoneName.PELVIS, root],
    [BoneName.SPINE_LOWER, spine1],
    [BoneName.SPINE_MIDDLE, spine2],
    [BoneName.SPINE_UPPER, spine3],
    [BoneName.NECK, neck],
    [BoneName.HEAD, head],
    [BoneName.SHOULDER_L, leftShoulder],
    [BoneName.UPPER_ARM_L, leftUpperArm],
    [BoneName.ELBOW_L, leftElbow],
    [BoneName.FOREARM_L, leftForearm],
    [BoneName.WRIST_L, leftWrist],
    [BoneName.HAND_L, leftHand],
    [BoneName.SHOULDER_R, rightShoulder],
    [BoneName.UPPER_ARM_R, rightUpperArm],
    [BoneName.ELBOW_R, rightElbow],
    [BoneName.FOREARM_R, rightForearm],
    [BoneName.WRIST_R, rightWrist],
    [BoneName.HAND_R, rightHand],
    [BoneName.HIP_L, leftHip],
    [BoneName.THIGH_L, leftThigh],
    [BoneName.KNEE_L, leftKnee],
    [BoneName.SHIN_L, leftShin],
    [BoneName.FOOT_L, leftFoot],
    [BoneName.HIP_R, rightHip],
    [BoneName.THIGH_R, rightThigh],
    [BoneName.KNEE_R, rightKnee],
    [BoneName.SHIN_R, rightShin],
    [BoneName.FOOT_R, rightFoot],
  ]);

  return {
    root,
    bones,
    boneCount: bones.size,
  };
};

/**
 * Joint constraints for anatomically correct movement
 *
 * Defines rotation limits for each joint to prevent unrealistic poses.
 * Based on human anatomy and Korean martial arts biomechanics.
 *
 * @korean 관절제약조건들
 */
export const JOINT_CONSTRAINTS: JointConstraint[] = [
  // Elbow joints - can only bend one direction
  {
    boneName: BoneName.ELBOW_L,
    minRotation: new THREE.Vector3(0, 0, -2.4), // ~-137 degrees
    maxRotation: new THREE.Vector3(0, 0, 0),
    canTwist: false,
  },
  {
    boneName: BoneName.ELBOW_R,
    minRotation: new THREE.Vector3(0, 0, 0),
    maxRotation: new THREE.Vector3(0, 0, 2.4), // ~137 degrees
    canTwist: false,
  },

  // Knee joints - can only bend backward
  {
    boneName: BoneName.KNEE_L,
    minRotation: new THREE.Vector3(-2.4, 0, 0), // ~-137 degrees
    maxRotation: new THREE.Vector3(0, 0, 0),
    canTwist: false,
  },
  {
    boneName: BoneName.KNEE_R,
    minRotation: new THREE.Vector3(-2.4, 0, 0), // ~-137 degrees
    maxRotation: new THREE.Vector3(0, 0, 0),
    canTwist: false,
  },

  // Shoulder joints - full range of motion
  {
    boneName: BoneName.SHOULDER_L,
    minRotation: new THREE.Vector3(-1.5, -1.5, -3.0),
    maxRotation: new THREE.Vector3(1.5, 1.5, 3.0),
    canTwist: true,
  },
  {
    boneName: BoneName.SHOULDER_R,
    minRotation: new THREE.Vector3(-1.5, -1.5, -3.0),
    maxRotation: new THREE.Vector3(1.5, 1.5, 3.0),
    canTwist: true,
  },

  // Hip joints - large range for kicks
  {
    boneName: BoneName.HIP_L,
    minRotation: new THREE.Vector3(-1.8, -0.8, -1.5),
    maxRotation: new THREE.Vector3(1.8, 0.8, 1.5),
    canTwist: true,
  },
  {
    boneName: BoneName.HIP_R,
    minRotation: new THREE.Vector3(-1.8, -0.8, -1.5),
    maxRotation: new THREE.Vector3(1.8, 0.8, 1.5),
    canTwist: true,
  },

  // Neck - moderate range
  {
    boneName: BoneName.NECK,
    minRotation: new THREE.Vector3(-0.5, -0.8, -0.5),
    maxRotation: new THREE.Vector3(0.5, 0.8, 0.5),
    canTwist: true,
  },

  // Spine bones - limited rotation for realism
  {
    boneName: BoneName.SPINE_LOWER,
    minRotation: new THREE.Vector3(-0.3, -0.5, -0.3),
    maxRotation: new THREE.Vector3(0.3, 0.5, 0.3),
    canTwist: true,
  },
  {
    boneName: BoneName.SPINE_MIDDLE,
    minRotation: new THREE.Vector3(-0.3, -0.5, -0.3),
    maxRotation: new THREE.Vector3(0.3, 0.5, 0.3),
    canTwist: true,
  },
  {
    boneName: BoneName.SPINE_UPPER,
    minRotation: new THREE.Vector3(-0.3, -0.5, -0.3),
    maxRotation: new THREE.Vector3(0.3, 0.5, 0.3),
    canTwist: true,
  },
];

/**
 * Bone chains for IK (Inverse Kinematics)
 *
 * Defines logical bone chains for limbs, used for IK solving
 * and animation retargeting.
 *
 * @korean 뼈체인들
 */
export const BONE_CHAINS: BoneChain[] = [
  // Left arm chain
  {
    name: "left_arm",
    startBone: BoneName.SHOULDER_L,
    endBone: BoneName.HAND_L,
    bones: [
      BoneName.SHOULDER_L,
      BoneName.UPPER_ARM_L,
      BoneName.ELBOW_L,
      BoneName.FOREARM_L,
      BoneName.WRIST_L,
      BoneName.HAND_L,
    ],
  },

  // Right arm chain
  {
    name: "right_arm",
    startBone: BoneName.SHOULDER_R,
    endBone: BoneName.HAND_R,
    bones: [
      BoneName.SHOULDER_R,
      BoneName.UPPER_ARM_R,
      BoneName.ELBOW_R,
      BoneName.FOREARM_R,
      BoneName.WRIST_R,
      BoneName.HAND_R,
    ],
  },

  // Left leg chain
  {
    name: "left_leg",
    startBone: BoneName.HIP_L,
    endBone: BoneName.FOOT_L,
    bones: [
      BoneName.HIP_L,
      BoneName.THIGH_L,
      BoneName.KNEE_L,
      BoneName.SHIN_L,
      BoneName.FOOT_L,
    ],
  },

  // Right leg chain
  {
    name: "right_leg",
    startBone: BoneName.HIP_R,
    endBone: BoneName.FOOT_R,
    bones: [
      BoneName.HIP_R,
      BoneName.THIGH_R,
      BoneName.KNEE_R,
      BoneName.SHIN_R,
      BoneName.FOOT_R,
    ],
  },

  // Spine chain
  {
    name: "spine",
    startBone: BoneName.PELVIS,
    endBone: BoneName.HEAD,
    bones: [
      BoneName.PELVIS,
      BoneName.SPINE_LOWER,
      BoneName.SPINE_MIDDLE,
      BoneName.SPINE_UPPER,
      BoneName.NECK,
      BoneName.HEAD,
    ],
  },
];

/**
 * Apply joint constraints to bone rotation
 *
 * Clamps bone rotation to anatomically correct ranges.
 * Prevents unrealistic poses like backward-bending elbows.
 *
 * @param bone - Bone to constrain
 * @param constraints - Joint constraint to apply
 *
 * @korean 관절제약적용
 */
export const applyJointConstraint = (
  bone: Bone,
  constraint: JointConstraint,
): void => {
  // Clamp X rotation
  bone.rotation.x = Math.max(
    constraint.minRotation.x,
    Math.min(constraint.maxRotation.x, bone.rotation.x),
  );

  // Clamp Y rotation
  bone.rotation.y = Math.max(
    constraint.minRotation.y,
    Math.min(constraint.maxRotation.y, bone.rotation.y),
  );

  // Clamp Z rotation
  bone.rotation.z = Math.max(
    constraint.minRotation.z,
    Math.min(constraint.maxRotation.z, bone.rotation.z),
  );
};

// Reusable matrix objects for world transform calculations (avoid allocations in useFrame)
const tempMatrix = new THREE.Matrix4();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3();

/**
 * Get world position of bone
 *
 * Calculates absolute world position by traversing parent chain.
 * Uses proper matrix multiplication to account for parent rotations.
 *
 * @param bone - Bone to get world position for
 * @returns World position as Vector3
 *
 * @korean 뼈의세계위치구하기
 */
export const getBoneWorldPosition = (bone: Bone): THREE.Vector3 => {
  // Build the bone chain from root to this bone
  const boneChain: Bone[] = [];
  let currentBone: Bone | null = bone;
  while (currentBone) {
    boneChain.unshift(currentBone);
    currentBone = currentBone.parent;
  }

  // Compose world matrix by multiplying all local transforms
  const worldMatrix = new THREE.Matrix4();
  worldMatrix.identity();

  for (const b of boneChain) {
    tempMatrix.compose(
      b.position,
      tempQuaternion.setFromEuler(b.rotation),
      b.scale,
    );
    worldMatrix.multiply(tempMatrix);
  }

  // Extract world position from composed matrix
  const worldPos = new THREE.Vector3();
  worldMatrix.decompose(worldPos, tempQuaternion, tempScale);
  return worldPos;
};

/**
 * Get world rotation of bone
 *
 * Calculates absolute world rotation by traversing parent chain.
 * Uses proper quaternion multiplication for correct rotation composition.
 *
 * @param bone - Bone to get world rotation for
 * @returns World rotation as Euler
 *
 * @korean 뼈의세계회전구하기
 */
export const getBoneWorldRotation = (bone: Bone): THREE.Euler => {
  // Build the bone chain from root to this bone
  const boneChain: Bone[] = [];
  let currentBone: Bone | null = bone;
  while (currentBone) {
    boneChain.unshift(currentBone);
    currentBone = currentBone.parent;
  }

  // Compose world rotation by multiplying quaternions (proper rotation composition)
  const worldQuat = new THREE.Quaternion();
  worldQuat.identity();

  for (const b of boneChain) {
    tempQuaternion.setFromEuler(b.rotation);
    worldQuat.multiply(tempQuaternion);
  }

  // Convert back to Euler
  const worldRot = new THREE.Euler();
  worldRot.setFromQuaternion(worldQuat);
  return worldRot;
};

/**
 * Reset bone to rest pose
 *
 * Resets bone position and rotation to default rest pose.
 * Useful for animation blending and initialization.
 *
 * @param bone - Bone to reset
 *
 * @korean 뼈를기본자세로초기화
 */
export const resetBoneToRestPose = (bone: Bone): void => {
  bone.position.copy(bone.restPosition);
  bone.rotation.copy(bone.restRotation);
  bone.scale.set(1, 1, 1);
};

/**
 * Reset entire rig to rest pose
 *
 * Resets all bones in rig to rest pose.
 *
 * @param rig - Skeletal rig to reset
 *
 * @korean 골격을기본자세로초기화
 */
export const resetRigToRestPose = (rig: SkeletalRig): void => {
  rig.bones.forEach((bone) => {
    resetBoneToRestPose(bone);
  });
};

/**
 * Create hand bones with 5 fingers
 *
 * Creates detailed hand structure with 5 fingers (thumb, index, middle, ring, pinky),
 * attached to an existing hand/palm bone.
 * Each finger has 3-4 bones for realistic animation.
 *
 * Finger bone structure:
 * - Thumb: 3 bones (metacarpal, proximal, distal) - no intermediate
 * - Other fingers: 4 bones (metacarpal, proximal, intermediate, distal)
 *
 * Total created by this function: 19 finger bones per hand (3 thumb + 4*4 other fingers),
 * all attached to the provided hand bone.
 *
 * @param handBone - Parent hand bone (acts as the palm/root for finger bones)
 * @param side - Hand side ("left" or "right")
 * @returns Map of finger bones added to the rig
 *
 * @korean 손뼈생성
 */
export const createHandBones = (
  handBone: Bone,
  side: "left" | "right",
): Map<string, Bone> => {
  const fingerBones = new Map<string, Bone>();

  // Hand orientation: left hand extends to -X, right hand extends to +X
  const sideMultiplier = side === "left" ? -1 : 1;

  // Thumb (3 bones) - offset slightly toward palm center and forward
  const thumbMeta = createBone(
    `${
      BoneName[`THUMB_META_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    handBone,
    [0.015 * sideMultiplier, 0.02, 0.01],
    0.025,
  );
  const thumbProx = createBone(
    `${
      BoneName[`THUMB_PROX_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    thumbMeta,
    [0.015 * sideMultiplier, 0.015, 0.01],
    0.02,
  );
  const thumbDist = createBone(
    `${
      BoneName[`THUMB_DIST_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    thumbProx,
    [0.01 * sideMultiplier, 0.01, 0],
    0.015,
  );

  fingerBones.set(thumbMeta.name, thumbMeta);
  fingerBones.set(thumbProx.name, thumbProx);
  fingerBones.set(thumbDist.name, thumbDist);

  // Index finger (4 bones)
  const indexMeta = createBone(
    `${
      BoneName[`INDEX_META_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    handBone,
    [0.015 * sideMultiplier, 0.06, 0],
    0.03,
  );
  const indexProx = createBone(
    `${
      BoneName[`INDEX_PROX_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    indexMeta,
    [0, 0.025, 0],
    0.025,
  );
  const indexInter = createBone(
    `${
      BoneName[`INDEX_INTER_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    indexProx,
    [0, 0.02, 0],
    0.02,
  );
  const indexDist = createBone(
    `${
      BoneName[`INDEX_DIST_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    indexInter,
    [0, 0.015, 0],
    0.015,
  );

  fingerBones.set(indexMeta.name, indexMeta);
  fingerBones.set(indexProx.name, indexProx);
  fingerBones.set(indexInter.name, indexInter);
  fingerBones.set(indexDist.name, indexDist);

  // Middle finger (4 bones) - longest finger
  const middleMeta = createBone(
    `${
      BoneName[`MIDDLE_META_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    handBone,
    [0.005 * sideMultiplier, 0.065, 0],
    0.035,
  );
  const middleProx = createBone(
    `${
      BoneName[`MIDDLE_PROX_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    middleMeta,
    [0, 0.03, 0],
    0.03,
  );
  const middleInter = createBone(
    `${
      BoneName[`MIDDLE_INTER_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    middleProx,
    [0, 0.025, 0],
    0.025,
  );
  const middleDist = createBone(
    `${
      BoneName[`MIDDLE_DIST_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    middleInter,
    [0, 0.02, 0],
    0.02,
  );

  fingerBones.set(middleMeta.name, middleMeta);
  fingerBones.set(middleProx.name, middleProx);
  fingerBones.set(middleInter.name, middleInter);
  fingerBones.set(middleDist.name, middleDist);

  // Ring finger (4 bones)
  const ringMeta = createBone(
    `${
      BoneName[`RING_META_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    handBone,
    [-0.005 * sideMultiplier, 0.06, 0],
    0.03,
  );
  const ringProx = createBone(
    `${
      BoneName[`RING_PROX_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    ringMeta,
    [0, 0.025, 0],
    0.025,
  );
  const ringInter = createBone(
    `${
      BoneName[`RING_INTER_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    ringProx,
    [0, 0.02, 0],
    0.02,
  );
  const ringDist = createBone(
    `${
      BoneName[`RING_DIST_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    ringInter,
    [0, 0.015, 0],
    0.015,
  );

  fingerBones.set(ringMeta.name, ringMeta);
  fingerBones.set(ringProx.name, ringProx);
  fingerBones.set(ringInter.name, ringInter);
  fingerBones.set(ringDist.name, ringDist);

  // Pinky finger (4 bones) - shortest finger
  const pinkyMeta = createBone(
    `${
      BoneName[`PINKY_META_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    handBone,
    [-0.015 * sideMultiplier, 0.05, 0],
    0.025,
  );
  const pinkyProx = createBone(
    `${
      BoneName[`PINKY_PROX_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    pinkyMeta,
    [0, 0.02, 0],
    0.02,
  );
  const pinkyInter = createBone(
    `${
      BoneName[`PINKY_INTER_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    pinkyProx,
    [0, 0.015, 0],
    0.015,
  );
  const pinkyDist = createBone(
    `${
      BoneName[`PINKY_DIST_${side.toUpperCase()[0]}` as keyof typeof BoneName]
    }`,
    pinkyInter,
    [0, 0.01, 0],
    0.01,
  );

  fingerBones.set(pinkyMeta.name, pinkyMeta);
  fingerBones.set(pinkyProx.name, pinkyProx);
  fingerBones.set(pinkyInter.name, pinkyInter);
  fingerBones.set(pinkyDist.name, pinkyDist);

  return fingerBones;
};

/**
 * Create humanoid rig with optional hand bones
 *
 * Creates complete skeletal rig with optional detailed hand bones.
 * Hand bones can be excluded for performance (LOD system).
 *
 * @param includeHandBones - Whether to include detailed hand bones (default: false)
 * @returns Complete skeletal rig with or without hand bones
 *
 * @korean 손뼈포함골격생성
 */
export const createHumanoidRigWithHands = (
  includeHandBones: boolean = false,
): SkeletalRig => {
  // Create base rig
  const baseRig = createHumanoidRig();

  // If hand bones not requested, return base rig
  if (!includeHandBones) {
    return baseRig;
  }

  // Get hand bones from base rig
  const leftHand = baseRig.bones.get(BoneName.HAND_L);
  const rightHand = baseRig.bones.get(BoneName.HAND_R);

  if (!leftHand || !rightHand) {
    console.warn("Hand bones not found in base rig");
    return baseRig;
  }

  // Create finger bones
  const leftFingerBones = createHandBones(leftHand, "left");
  const rightFingerBones = createHandBones(rightHand, "right");

  // Add finger bones to rig bone map
  leftFingerBones.forEach((bone, name) => {
    baseRig.bones.set(name, bone);
  });
  rightFingerBones.forEach((bone, name) => {
    baseRig.bones.set(name, bone);
  });

  return {
    ...baseRig,
    boneCount: baseRig.bones.size,
  };
};

/**
 * Torso rotation constraints for anatomically correct upper/lower body movement
 *
 * Defines limits and behavior for independent torso rotation relative to hips,
 * enabling realistic strafing and lateral movement while facing opponent.
 *
 * Korean terminology:
 * - 허리회전 (Heorhwoejeon) - Torso rotation
 * - 해부학적제약 (Haebuhakjeok Jeyak) - Anatomical constraints
 *
 * @korean 허리회전제약조건
 */
export const TORSO_CONSTRAINTS = {
  /**
   * Maximum torso rotation relative to hips (radians)
   * ±90° = π/2 radians - anatomically safe rotation limit
   *
   * @korean 최대회전각도
   */
  MAX_ROTATION: Math.PI / 2,

  /**
   * Minimum torso rotation relative to hips (radians)
   * -90° = -π/2 radians
   *
   * @korean 최소회전각도
   */
  MIN_ROTATION: -Math.PI / 2,

  /**
   * Target interpolation time in seconds
   * 200ms provides smooth, natural rotation feel
   *
   * @korean 보간시간
   */
  INTERPOLATION_TIME: 0.2,

  /**
   * Power modifier range for hip rotation
   * [min, max] = [10%, 30%] damage bonus from proper hip engagement
   *
   * @korean 파워배율범위
   */
  POWER_MODIFIER_RANGE: [0.1, 0.3] as const,
} as const;

/**
 * Calculate torso rotation to face opponent while moving
 *
 * Determines optimal torso rotation angle to keep upper body facing opponent
 * while hips/legs are oriented in movement direction. Enforces anatomical
 * constraints (±90° max rotation).
 *
 * @param currentPosition - Player's current world position
 * @param opponentPosition - Opponent's current world position
 * @param _movementDirection - Direction of player movement (reserved for future use)
 * @param hipRotation - Current hip/pelvis rotation in radians
 * @returns Torso rotation in radians relative to hips (clamped to ±90°)
 *
 * @example
 * ```typescript
 * const playerPos = new THREE.Vector3(0, 0, 0);
 * const opponentPos = new THREE.Vector3(0, 0, 5); // Directly in front along Z+
 * const moveDir = new THREE.Vector3(0, 0, 1); // Moving forward
 * const hipRot = 0; // Hips facing forward (Z+)
 *
 * const torsoRot = calculateTorsoRotation(playerPos, opponentPos, moveDir, hipRot);
 * // Returns 0 (opponent is already aligned with hips)
 * ```
 *
 * @korean 상대를향한허리회전계산
 */
export function calculateTorsoRotation(
  currentPosition: THREE.Vector3,
  opponentPosition: THREE.Vector3,
  _movementDirection: THREE.Vector3,
  hipRotation: number,
): number {
  // Calculate angle to opponent
  const directionToOpponent = opponentPosition
    .clone()
    .sub(currentPosition)
    .normalize();
  // Use atan2(x, z) - X is horizontal, Z is forward/back in Three.js
  const angleToOpponent = Math.atan2(
    directionToOpponent.x,
    directionToOpponent.z,
  );

  // Calculate torso rotation relative to hips
  let torsoRotation = angleToOpponent - hipRotation;

  // Normalize to -π to π range
  while (torsoRotation > Math.PI) torsoRotation -= 2 * Math.PI;
  while (torsoRotation < -Math.PI) torsoRotation += 2 * Math.PI;

  // Apply anatomical constraints (±90°)
  torsoRotation = Math.max(
    TORSO_CONSTRAINTS.MIN_ROTATION,
    Math.min(TORSO_CONSTRAINTS.MAX_ROTATION, torsoRotation),
  );

  return torsoRotation;
}

/**
 * Calculate damage modifier from hip rotation
 *
 * Determines power bonus applied to techniques based on hip rotation angle.
 * Greater hip rotation generates more power through proper biomechanics,
 * with strikes benefiting most from full rotation.
 *
 * @param hipRotationAngle - Hip rotation angle in radians (typically from torso twist)
 * @param techniqueType - Type of technique ('strike', 'throw', or 'joint')
 * @returns Damage multiplier (1.0-1.3 for strikes, 1.0-1.1 for throws/joints)
 *
 * @example
 * ```typescript
 * // Full hip rotation on strike technique
 * const modifier = calculateHipRotationPowerModifier(Math.PI / 2, 'strike');
 * // Returns 1.30 (30% damage bonus)
 *
 * // Half rotation on throw
 * const throwMod = calculateHipRotationPowerModifier(Math.PI / 4, 'throw');
 * // Returns 1.05 (5% damage bonus)
 * ```
 *
 * @korean 허리회전으로인한데미지배율계산
 */
export function calculateHipRotationPowerModifier(
  hipRotationAngle: number,
  techniqueType: "strike" | "throw" | "joint",
): number {
  // Normalize rotation to 0-1 range (0 = no rotation, 1 = max rotation)
  // Clamp to max rotation first to handle any values exceeding ±90°
  const clampedAngle = Math.max(
    -TORSO_CONSTRAINTS.MAX_ROTATION,
    Math.min(TORSO_CONSTRAINTS.MAX_ROTATION, Math.abs(hipRotationAngle)),
  );
  const normalizedRotation = clampedAngle / TORSO_CONSTRAINTS.MAX_ROTATION;

  // Strikes benefit most from hip rotation (up to 30% bonus)
  // Throws get moderate benefit (up to 10% bonus)
  // Joint locks get minimal benefit (up to 10% bonus)
  const baseModifier = techniqueType === "strike" ? 0.3 : 0.1;

  return 1.0 + normalizedRotation * baseModifier;
}

// ═══════════════════════════════════════════════════════════════════════════
// CANONICAL TWO-BONE INVERSE KINEMATICS POSES (folded into rig builder)
// ═══════════════════════════════════════════════════════════════════════════
/**
 * Canonical Pose IK Helpers (two-bone analytic IK on the reference MUSA scaled rig).
 *
 * Conventions:
 * - Fighter-local space: ground at Y = 0, forward along +Z, left at -X.
 * - Only PELVIS receives a bonePositions offset; limbs are placed via rotations.
 * - All keyframes of a clip share the exact same keyed bone set.
 */

export type Vec3Tuple = readonly [number, number, number];
export type KeyframeEasing = NonNullable<AnimationKeyframe["easing"]>;

interface V3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Q {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
const tupleToV3 = (t: Vec3Tuple): V3 => v3(t[0], t[1], t[2]);
const addV3 = (a: V3, b: V3): V3 => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const subV3 = (a: V3, b: V3): V3 => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const scaleV3 = (a: V3, s: number): V3 => v3(a.x * s, a.y * s, a.z * s);
const dotV3 = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const lenSqV3 = (a: V3): number => a.x * a.x + a.y * a.y + a.z * a.z;
const lenV3 = (a: V3): number => Math.sqrt(lenSqV3(a));

function normV3(a: V3): V3 {
  const l = lenV3(a);
  return l > 0 ? scaleV3(a, 1 / l) : v3(0, 0, 0);
}

/** Multiply two quaternions (applies b first, then a). */
function mulQ(a: Q, b: Q): Q {
  const { x: ax, y: ay, z: az, w: aw } = a;
  const { x: bx, y: by, z: bz, w: bw } = b;
  return {
    x: ax * bw + aw * bx + ay * bz - az * by,
    y: ay * bw + aw * by + az * bx - ax * bz,
    z: az * bw + aw * bz + ax * by - ay * bx,
    w: aw * bw - ax * bx - ay * by - az * bz,
  };
}

/** Inverse of a unit quaternion (conjugate). */
function invQ(q: Q): Q {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function normQ(q: Q): Q {
  const l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
  return l > 0 ? { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l } : { x: 0, y: 0, z: 0, w: 1 };
}

/** Euler XYZ (radians) -> quaternion, matching THREE.Quaternion.setFromEuler. */
function eulerToQuat(v: Vec3Tuple): Q {
  const [x, y, z] = v;
  const c1 = Math.cos(x / 2);
  const c2 = Math.cos(y / 2);
  const c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2);
  const s2 = Math.sin(y / 2);
  const s3 = Math.sin(z / 2);
  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  };
}

/** Rotate vector by unit quaternion, matching THREE.Vector3.applyQuaternion. */
function applyQuat(v: V3, q: Q): V3 {
  const { x, y, z } = v;
  const { x: qx, y: qy, z: qz, w: qw } = q;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return v3(
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  );
}

/** Shortest-arc quaternion, matching THREE.Quaternion.setFromUnitVectors. */
function quatFromUnitVectors(from: V3, to: V3): Q {
  let r = dotV3(from, to) + 1;
  let x: number;
  let y: number;
  let z: number;
  if (r < 1e-8) {
    r = 0;
    if (Math.abs(from.x) > Math.abs(from.z)) {
      x = -from.y;
      y = from.x;
      z = 0;
    } else {
      x = 0;
      y = -from.z;
      z = from.y;
    }
  } else {
    x = from.y * to.z - from.z * to.y;
    y = from.z * to.x - from.x * to.z;
    z = from.x * to.y - from.y * to.x;
  }
  return normQ({ x, y, z, w: r });
}

/** Unit quaternion -> Euler XYZ tuple, matching THREE.Euler.setFromQuaternion('XYZ'). */
function quatToEulerTuple(q: Q): Vec3Tuple {
  const { x, y, z, w } = q;
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;

  const m11 = 1 - (yy + zz);
  const m12 = xy - wz;
  const m13 = xz + wy;
  const m22 = 1 - (xx + zz);
  const m23 = yz - wx;
  const m32 = yz + wx;
  const m33 = 1 - (xx + yy);

  const ey = Math.asin(clamp(m13, -1, 1));
  let ex: number;
  let ez: number;
  if (Math.abs(m13) < 0.9999999) {
    ex = Math.atan2(-m23, m33);
    ez = Math.atan2(-m12, m11);
  } else {
    ex = Math.atan2(m32, m22);
    ez = 0;
  }
  return [ex, ey, ez];
}

function toEuler(v: Vec3Tuple): THREE.Euler {
  return new THREE.Euler(v[0], v[1], v[2], "XYZ");
}

/** Reference rig rest offsets (MUSA scaled humanoid, from createScaledHumanoidRig). */
const REST = {
  pelvis: v3(0, 1.01, 0),
  spineLower: v3(0, 0.09833333333333333, 0),
  spineMiddle: v3(0, 0.19666666666666666, 0),
  spineUpper: v3(0, 0.19666666666666666, 0),
  shoulderL: v3(-0.161, 0.033, 0),
  shoulderR: v3(0.161, 0.033, 0),
  upperArmL: v3(-0.115, 0, 0),
  upperArmR: v3(0.115, 0, 0),
} as const;

/** Humerus length (UPPER_ARM origin → ELBOW origin) in meters. */
const L1_ARM = 0.4235;
/** Forearm + wrist + hand offset sum along local X (ELBOW origin → HAND origin). */
const L2_ARM = 0.4365;
/** Hip-to-knee vertical span in HIP frame (THIGH 0.09 + KNEE 0.528). */
const L1_LEG = 0.618;
/** Knee-to-foot local vector in KNEE frame (SHIN 0.045 + FOOT 0.432 along -Y, +0.025 Z). */
const L2_LEG_VEC = v3(0, -0.477, 0.025);
const L2_LEG = lenV3(L2_LEG_VEC);
/** Ground height of FOOT_* target for a level sole at Y = 0 on fighter costumes. */
export const GROUND_FOOT_Y = 0.046;

/**
 * Leg segment geometry the IK solver plans against.
 *
 * The constants above were measured from the Musa (무사) scaled rig, so feet
 * solved with them land exactly only on that body: on a taller archetype the
 * same rotations overshoot/undershoot by the segment-length ratio and the
 * playback sole clamp has to absorb the error. `getLegGeometryForAttributes`
 * derives the same measurements from any archetype's physical attributes
 * using the rig builder's own formulas, so guard feet, steps and gaits can
 * be solved for the body that actually wears them.
 *
 * @korean 다리골격치수
 */
export interface LegGeometry {
  /** Cache key distinguishing this geometry from the default. */
  readonly id: string;
  /** Rest height of the pelvis root (dims.pelvisHeight). */
  readonly pelvisRestY: number;
  /** Lateral offset of each hip joint from the pelvis origin. */
  readonly hipHalfWidth: number;
  /** Hip joint drop below the pelvis origin. */
  readonly hipDrop: number;
  /** Hip origin to knee origin distance along the thigh chain. */
  readonly l1: number;
  /** Knee origin to foot origin vector in the knee (bind) frame. */
  readonly l2Vec: Vec3Tuple;
  /** Length of `l2Vec`. */
  readonly l2: number;
  /** Unit shin direction in the knee bind frame. */
  readonly bindShinDir: Vec3Tuple;
}

const bindShinTuple = (v: V3): Vec3Tuple => {
  const n = normV3(v);
  return [n.x, n.y, n.z];
};

/** Musa-scaled geometry the authored catalog was solved with. */
export const DEFAULT_LEG_GEOMETRY: LegGeometry = {
  id: "default",
  pelvisRestY: 1.01,
  hipHalfWidth: 0.161,
  hipDrop: 0.045,
  l1: L1_LEG,
  l2Vec: [0, -0.477, 0.025],
  l2: L2_LEG,
  bindShinDir: bindShinTuple(L2_LEG_VEC),
};

/**
 * Leg geometry for one archetype, derived with the scaled-rig builder's own
 * formulas (`calculateSkeletonDimensions`, hip offset = 35% of shoulder
 * width) so the solver plans for the rig that will play the clip. For Musa
 * attributes this reproduces `DEFAULT_LEG_GEOMETRY` exactly.
 *
 * @korean 체형별다리치수
 */
export function getLegGeometryForAttributes(
  attributes: PhysicalAttributes,
): LegGeometry {
  const dims = calculateSkeletonDimensions(attributes);
  const l2Vec: Vec3Tuple = [0, -(dims.knee + dims.shin), dims.foot * 0.5];
  const l2V = tupleToV3(l2Vec);
  return {
    id: `leg-${attributes.legLength}-${attributes.shoulderWidth}-${attributes.totalHeight}`,
    pelvisRestY: dims.pelvisHeight,
    hipHalfWidth: cmToMeters(attributes.shoulderWidth) * 0.35,
    hipDrop: dims.hip * 0.5,
    l1: dims.hip + dims.thigh,
    l2Vec,
    l2: lenV3(l2V),
    bindShinDir: bindShinTuple(l2V),
  };
}

export interface CanonicalPose {
  /**
   * Whole-body rotation about +Y in fighter space (radians).
   *
   * Unlike `pelvisRot.y` — which turns the hips *under* a planted stance — this
   * rotates the entire fighter, including both foot targets, so a spinning kick
   * (회오리차기·뒤후려차기) actually turns a full circle instead of looking like
   * a wide roundhouse. Author it as a continuous angle (0 → 2π) so the keys
   * interpolate forwards; a final value of 2π is orientation-identical to 0.
   *
   * @korean 몸통회전
   */
  readonly bodyYaw?: number;
  /** Pelvis offset from rest height (default [0, -0.03, 0]). */
  readonly pelvisOffset?: Vec3Tuple;
  readonly pelvisRot?: Vec3Tuple;
  readonly spineLowerRot?: Vec3Tuple;
  readonly spineMiddleRot?: Vec3Tuple;
  readonly spineUpperRot?: Vec3Tuple;
  readonly headRot?: Vec3Tuple;
  /** Target position of HAND_L origin in fighter space (ground Y = 0, forward +Z). */
  readonly leftHand: Vec3Tuple;
  /** Target position of HAND_R origin in fighter space. */
  readonly rightHand: Vec3Tuple;
  /** Local Euler XYZ rotation applied to SHOULDER_L (parent of UPPER_ARM_L). */
  readonly shoulderLRot?: Vec3Tuple;
  readonly shoulderRRot?: Vec3Tuple;
  /** Elbow pole direction in fighter-local frame (direction elbow points toward). */
  readonly leftElbowPole?: Vec3Tuple;
  readonly rightElbowPole?: Vec3Tuple;
  /**
   * Knee pole direction in pelvis frame (direction the knee points toward).
   * Defaults to forward (+Z, kneecap forward). Legs raised overhead — the axe
   * kick (내려차기) — need an up-forward pole or the shin folds into a knee raise.
   */
  readonly leftLegPole?: Vec3Tuple;
  readonly rightLegPole?: Vec3Tuple;
  /** Target position of FOOT_L origin in fighter space (planted ground Y = GROUND_FOOT_Y, ~0.046). */
  readonly leftFoot: Vec3Tuple;
  /** Target position of FOOT_R origin in fighter space. */
  readonly rightFoot: Vec3Tuple;
  /** Foot yaw angle (radians around +Y) in pelvis frame. */
  readonly leftFootYaw?: number;
  readonly rightFootYaw?: number;
  /** Explicit bone Euler overrides applied after IK (never bonePositions). */
  readonly overrides?: ReadonlyArray<readonly [string, Vec3Tuple]>;
  readonly leftHandPose?: string;
  readonly rightHandPose?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function solveTwoBoneBend(
  targetVec: V3,
  l1: number,
  l2: number,
  minReach: number,
): { u: V3; d: number; a: number; h: number } {
  const rawLen = lenV3(targetVec);
  const u = rawLen > 1e-6 ? scaleV3(targetVec, 1 / rawLen) : v3(0, 0, 1);
  const d = clamp(rawLen, minReach, l1 + l2 - 0.012);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { u, d, a, h };
}

/**
 * Solve arm chain given spine/torso quaternions.
 * Returns local Euler rotations for UPPER_ARM and ELBOW.
 */
function solveArm(options: {
  sideSign: -1 | 1;
  pelvisPos: V3;
  qPelvis: Q;
  qSL: Q;
  qSM: Q;
  qSU: Q;
  qShoulder: Q;
  shoulderRest: V3;
  upperArmRest: V3;
  handTarget: V3;
  poleDirection: V3;
}): { upperArm: THREE.Euler; elbow: THREE.Euler } {
  const s = options.sideSign;
  // World-space chain: pelvis -> spine_lower -> spine_middle -> spine_upper -> shoulder
  const qPelSL = mulQ(options.qPelvis, options.qSL);
  const pSL = addV3(options.pelvisPos, applyQuat(REST.spineLower, options.qPelvis));
  const pSM = addV3(pSL, applyQuat(REST.spineMiddle, qPelSL));
  const qPelSLM = mulQ(qPelSL, options.qSM);
  const pSU = addV3(pSM, applyQuat(REST.spineUpper, qPelSLM));
  const qTorso = mulQ(qPelSLM, options.qSU);
  const pShoulder = addV3(pSU, applyQuat(options.shoulderRest, qTorso));
  // SHOULDER_* local rotation is on SHOULDER bone; UPPER_ARM is its child.
  const qUpperParent = mulQ(qTorso, options.qShoulder);
  const pHumerusOrigin = addV3(pShoulder, applyQuat(options.upperArmRest, qUpperParent));

  // Express target in SHOULDER bone's local frame (parent frame of UPPER_ARM).
  const invUpperParent = invQ(qUpperParent);
  const targetInShoulder = applyQuat(subV3(options.handTarget, pHumerusOrigin), invUpperParent);
  const poleInShoulder = applyQuat(options.poleDirection, invUpperParent);

  const { u, d, a, h } = solveTwoBoneBend(
    targetInShoulder,
    L1_ARM,
    L2_ARM,
    0.22,
  );
  const perpRaw = addV3(poleInShoulder, scaleV3(u, -dotV3(poleInShoulder, u)));
  const perp = normV3(lenSqV3(perpRaw) < 1e-8 ? v3(0, -1, 0) : perpRaw);

  const elbowOffset = addV3(scaleV3(u, a), scaleV3(perp, h));
  const bindArmDir = v3(s, 0, 0);
  const qU = quatFromUnitVectors(bindArmDir, normV3(elbowOffset));

  const reachTarget = scaleV3(u, d);
  const forearmVec = subV3(reachTarget, elbowOffset);
  const foreDirInHumerus =
    lenSqV3(forearmVec) > 1e-10
      ? applyQuat(normV3(forearmVec), invQ(qU))
      : v3(s, 0, 0);

  const qE = quatFromUnitVectors(bindArmDir, foreDirInHumerus);
  return { upperArm: toEuler(quatToEulerTuple(qU)), elbow: toEuler(quatToEulerTuple(qE)) };
}

/**
 * Solve leg chain relative to pelvis. HIP rotation carries thigh+knee offset;
 * KNEE rotation aims the shin so FOOT origin lands on target; FOOT stays level.
 */
function solveLeg(options: {
  sideSign: -1 | 1;
  hipRest: V3;
  footTarget: V3;
  pelvisPos: V3;
  qPelvis: Q;
  footYaw: number;
  footPitch?: number;
  /** Knee pole direction in pelvis frame (direction the knee points toward). */
  legPole?: V3;
  geometry: LegGeometry;
}): { hip: THREE.Euler; knee: THREE.Euler; foot: THREE.Euler } {
  const s = options.sideSign;
  const pHipWorld = addV3(options.pelvisPos, applyQuat(options.hipRest, options.qPelvis));
  const invPelvis = invQ(options.qPelvis);
  // Vector from hip joint to foot target expressed in pelvis frame.
  const toFoot = applyQuat(subV3(options.footTarget, pHipWorld), invPelvis);

  // Default pole points forward (kneecap forward in guard/chamber) — correct
  // for planted and chambered legs, wrong for a straight leg raised overhead
  // (axe kick), where a forward pole folds the knee under the shin into a
  // knee-raise shape. Styles that raise the leg author their own pole.
  const polePelvis = normV3(options.legPole ?? v3(s * 0.12, 0.15, 1));
  const { u, d, a, h } = solveTwoBoneBend(
    toFoot,
    options.geometry.l1,
    options.geometry.l2,
    0.35,
  );
  const perpRaw = addV3(polePelvis, scaleV3(u, -dotV3(polePelvis, u)));
  const perp = normV3(lenSqV3(perpRaw) < 1e-8 ? v3(s, 0, 0) : perpRaw);

  const kneeFromHip = addV3(scaleV3(u, a), scaleV3(perp, h));
  const qHip = quatFromUnitVectors(v3(0, -1, 0), normV3(kneeFromHip));

  const shinDirPelvisRaw = subV3(scaleV3(u, d), kneeFromHip);
  const shinDirPelvis = normV3(lenSqV3(shinDirPelvisRaw) < 1e-10 ? v3(0, -1, 0) : shinDirPelvisRaw);
  const shinDirInHip = applyQuat(shinDirPelvis, invQ(qHip));
  const qKnee = quatFromUnitVectors(
    tupleToV3(options.geometry.bindShinDir),
    shinDirInHip,
  );

  const qHipKnee = mulQ(qHip, qKnee);
  const qDesiredFoot = eulerToQuat([options.footPitch ?? 0, options.footYaw, 0]);
  const qFoot = mulQ(invQ(qHipKnee), qDesiredFoot);

  return {
    hip: toEuler(quatToEulerTuple(qHip)),
    knee: toEuler(quatToEulerTuple(qKnee)),
    foot: toEuler(quatToEulerTuple(qFoot)),
  };
}

/** Foot placement for one pose, in fighter space (ground Y = 0, forward +Z). */
export interface LegTargets {
  readonly pelvisOffset: Vec3Tuple;
  readonly pelvisRot: Vec3Tuple;
  readonly leftFoot: Vec3Tuple;
  readonly rightFoot: Vec3Tuple;
  readonly leftFootYaw?: number;
  readonly rightFootYaw?: number;
  /** Ankle pitch in radians (+ = heel strike/toe up, - = ball-first/toe down). */
  readonly leftFootPitch?: number;
  readonly rightFootPitch?: number;
  /** Knee pole direction in pelvis frame; defaults to forward (+Z). */
  readonly leftLegPole?: Vec3Tuple;
  readonly rightLegPole?: Vec3Tuple;
}

/**
 * Solve both leg chains so level feet land on their targets.
 *
 * Shared by technique keyframes, stance guards, steps and gaits, so every pose
 * plants its feet the same way.
 *
 * @korean 다리역운동학
 */
export function solveLegRotations(
  targets: LegTargets,
  geometry: LegGeometry = DEFAULT_LEG_GEOMETRY,
): [BoneName, THREE.Euler][] {
  const qPelvis = eulerToQuat(targets.pelvisRot);
  const pelvisPos = addV3(
    v3(0, geometry.pelvisRestY, 0),
    tupleToV3(targets.pelvisOffset),
  );
  const left = solveLeg({
    sideSign: -1,
    hipRest: v3(-geometry.hipHalfWidth, -geometry.hipDrop, 0),
    footTarget: tupleToV3(targets.leftFoot),
    pelvisPos,
    qPelvis,
    footYaw: targets.leftFootYaw ?? 0.1,
    footPitch: targets.leftFootPitch,
    legPole: targets.leftLegPole ? tupleToV3(targets.leftLegPole) : undefined,
    geometry,
  });
  const right = solveLeg({
    sideSign: 1,
    hipRest: v3(geometry.hipHalfWidth, -geometry.hipDrop, 0),
    footTarget: tupleToV3(targets.rightFoot),
    pelvisPos,
    qPelvis,
    footYaw: targets.rightFootYaw ?? -0.12,
    footPitch: targets.rightFootPitch,
    legPole: targets.rightLegPole ? tupleToV3(targets.rightLegPole) : undefined,
    geometry,
  });
  return [
    [BoneName.HIP_L, left.hip],
    [BoneName.KNEE_L, left.knee],
    [BoneName.FOOT_L, left.foot],
    [BoneName.HIP_R, right.hip],
    [BoneName.KNEE_R, right.knee],
    [BoneName.FOOT_R, right.foot],
  ];
}

/** Default left-lead martial arts guard in fighter space (forward = +Z). */
export const DEFAULT_GUARD_POSE: CanonicalPose = {
  pelvisOffset: [0, -0.03, 0],
  pelvisRot: [0.08, 0.22, 0],
  spineLowerRot: [0.04, 0.04, 0],
  spineMiddleRot: [0.03, 0.04, 0],
  spineUpperRot: [0.06, 0.08, 0],
  headRot: [-0.06, -0.08, 0],
  leftHand: [-0.14, 1.42, 0.38],
  rightHand: [0.14, 1.45, 0.32],
  shoulderLRot: [-0.5, 0, -0.05],
  shoulderRRot: [-0.5, 0, 0.05],
  leftFoot: [-0.22, GROUND_FOOT_Y, 0.15],
  rightFoot: [0.23, GROUND_FOOT_Y, -0.15],
  leftFootYaw: 0.1,
  rightFootYaw: -0.12,
};

/**
 * Convert a target pose into an `AnimationKeyframe` with IK-driven limb rotations.
 * All keyframes of a clip should use `CanonicalPoseIK.toKeyframe` so they share
 * the exact same bone key set.
 */
export function canonicalPoseToKeyframe(
  time: number,
  partial: CanonicalPose,
  easing: KeyframeEasing = "ease-out",
  legGeometry: LegGeometry = DEFAULT_LEG_GEOMETRY,
): AnimationKeyframe {
  const pelvisOffset = partial.pelvisOffset ?? [0, -0.03, 0];
  const pelvisRotTuple = partial.pelvisRot ?? [0.08, 0.22, 0];
  const slTuple = partial.spineLowerRot ?? [0.04, 0.04, 0];
  const smTuple = partial.spineMiddleRot ?? [0.03, 0.04, 0];
  const suTuple = partial.spineUpperRot ?? [0.06, 0.08, 0];
  const headTuple = partial.headRot ?? [-0.06, -0.08, 0];
  const shLTuple = partial.shoulderLRot ?? [-0.5, 0, -0.05];
  const shRTuple = partial.shoulderRRot ?? [-0.5, 0, 0.05];

  // Whole-body yaw (몸통회전): rotates the pelvis *and* every absolute target
  // into the same spun frame, so a spinning kick turns the planted support foot
  // with the body instead of winding the leg around a fixed target.
  const bodyYaw = partial.bodyYaw ?? 0;
  const qBodyYaw = eulerToQuat([0, bodyYaw, 0]);
  // Additive yaw keeps the PELVIS track continuous (0 → 2π) so the keys
  // interpolate forwards; the local tilt is small enough that composing it in
  // world axes is visually identical to rotating it with the body.
  const pelvisRotWorld: Vec3Tuple = bodyYaw
    ? [pelvisRotTuple[0], pelvisRotTuple[1] + bodyYaw, pelvisRotTuple[2]]
    : pelvisRotTuple;
  const qPelvis = eulerToQuat(pelvisRotWorld);
  const toSpun = (v: Vec3Tuple): V3 =>
    bodyYaw ? applyQuat(tupleToV3(v), qBodyYaw) : tupleToV3(v);
  const toSpunTuple = (v: Vec3Tuple): Vec3Tuple => {
    const p = toSpun(v);
    return [p.x, p.y, p.z] as Vec3Tuple;
  };

  const qSL = eulerToQuat(slTuple);
  const qSM = eulerToQuat(smTuple);
  const qSU = eulerToQuat(suTuple);
  const pelvisPos = addV3(
    v3(0, legGeometry.pelvisRestY, 0),
    tupleToV3(pelvisOffset),
  );

  const leftArm = solveArm({
    sideSign: -1,
    pelvisPos,
    qPelvis,
    qSL,
    qSM,
    qSU,
    qShoulder: eulerToQuat(shLTuple),
    shoulderRest: REST.shoulderL,
    upperArmRest: REST.upperArmL,
    handTarget: toSpun(partial.leftHand),
    poleDirection: toSpun(partial.leftElbowPole ?? [-0.45, -1, -0.15]),
  });
  const rightArm = solveArm({
    sideSign: 1,
    pelvisPos,
    qPelvis,
    qSL,
    qSM,
    qSU,
    qShoulder: eulerToQuat(shRTuple),
    shoulderRest: REST.shoulderR,
    upperArmRest: REST.upperArmR,
    handTarget: toSpun(partial.rightHand),
    poleDirection: toSpun(partial.rightElbowPole ?? [0.45, -1, -0.15]),
  });

  const legs = solveLegRotations(
    {
      pelvisOffset,
      pelvisRot: pelvisRotWorld,
      leftFoot: toSpunTuple(partial.leftFoot),
      rightFoot: toSpunTuple(partial.rightFoot),
      leftFootYaw: partial.leftFootYaw,
      rightFootYaw: partial.rightFootYaw,
      // Leg poles are pelvis-frame directions: the pelvis rotation (incl.
      // bodyYaw) already carries them, so they are passed through unspun.
      leftLegPole: partial.leftLegPole,
      rightLegPole: partial.rightLegPole,
    },
    legGeometry,
  );

  const boneRotations = new Map<string, THREE.Euler>([
    [BoneName.PELVIS, toEuler(pelvisRotWorld)],
    [BoneName.SPINE_LOWER, toEuler(slTuple)],
    [BoneName.SPINE_MIDDLE, toEuler(smTuple)],
    [BoneName.SPINE_UPPER, toEuler(suTuple)],
    [BoneName.HEAD, toEuler(headTuple)],
    [BoneName.SHOULDER_L, toEuler(shLTuple)],
    [BoneName.UPPER_ARM_L, leftArm.upperArm],
    [BoneName.ELBOW_L, leftArm.elbow],
    [BoneName.WRIST_L, new THREE.Euler(0, 0, 0, "XYZ")],
    [BoneName.SHOULDER_R, toEuler(shRTuple)],
    [BoneName.UPPER_ARM_R, rightArm.upperArm],
    [BoneName.ELBOW_R, rightArm.elbow],
    [BoneName.WRIST_R, new THREE.Euler(0, 0, 0, "XYZ")],
    ...legs,
  ]);

  for (const [bone, rot] of partial.overrides ?? []) {
    boneRotations.set(bone, toEuler(rot));
  }

  // Only PELVIS has a position track (offset from rest); feet stay at restPosition.
  const bonePositions = new Map<string, THREE.Vector3>([
    [BoneName.PELVIS, new THREE.Vector3(pelvisOffset[0], pelvisOffset[1], pelvisOffset[2])],
  ]);

  return {
    time,
    boneRotations,
    bonePositions,
    easing,
    ...(partial.leftHandPose ? { leftHandPose: partial.leftHandPose } : {}),
    ...(partial.rightHandPose ? { rightHandPose: partial.rightHandPose } : {}),
  };
}

export const CanonicalPoseIK = {
  toKeyframe: canonicalPoseToKeyframe,
  DEFAULT_GUARD_POSE,
  GROUND_FOOT_Y,
} as const;
