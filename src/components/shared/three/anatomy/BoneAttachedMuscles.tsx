/* eslint-disable react-refresh/only-export-components */
/**
 * Bone-attached muscle system for realistic muscle movement with skeleton
 *
 * Muscles are rendered as children of their parent bones, inheriting bone
 * transformations automatically for proper movement during animation.
 *
 * @module components/three/BoneAttachedMuscles
 * @category 3D Components
 * @korean 뼈부착근육시스템
 */

import { useFrame } from "@react-three/fiber";
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  ABS_LENGTH,
  ABS_RADIUS,
  BICEP_LENGTH,
  BICEP_RADIUS,
  CALF_LENGTH,
  CALF_RADIUS,
  CORE_LENGTH,
  CORE_RADIUS,
  ERECTOR_SPINAE_LENGTH,
  ERECTOR_SPINAE_RADIUS,
  FOREARM_LENGTH,
  FOREARM_RADIUS,
  GLUTE_LENGTH,
  GLUTE_RADIUS,
  HAMSTRING_LENGTH,
  HAMSTRING_RADIUS,
  HIP_FLEXOR_LENGTH,
  HIP_FLEXOR_RADIUS,
  LAT_LENGTH,
  LAT_RADIUS,
  OBLIQUES_LENGTH,
  OBLIQUES_RADIUS,
  PECTORALS_LENGTH,
  PECTORALS_RADIUS,
  QUAD_LENGTH,
  QUAD_RADIUS,
  SHOULDER_LENGTH,
  SHOULDER_RADIUS,
  TRAPEZIUS_LENGTH,
  TRAPEZIUS_RADIUS,
  TRICEP_LENGTH,
  TRICEP_RADIUS,
} from "../../../../constants/bodyDimensions";
import { KOREAN_COLORS } from "../../../../types/constants";
import type { MuscleGroupName } from "../../../../types/muscle";
import { DEFAULT_MUSCLE_CONFIG } from "../../../../types/muscle";

/**
 * Muscle attachment configuration
 *
 * Defines how a muscle is positioned relative to its parent bone.
 * Position is in local bone space, so muscles move with the bone.
 *
 * @korean 근육부착설정
 */
export interface MuscleAttachment {
  /** Muscle group name */
  readonly name: MuscleGroupName;
  /** Korean name for UI */
  readonly korean: string;
  /** English name for UI */
  readonly english: string;
  /** Local position offset from bone origin */
  readonly localOffset: THREE.Vector3;
  /** Local rotation relative to bone */
  readonly localRotation: THREE.Euler;
  /** Base scale when relaxed */
  readonly baseScale: THREE.Vector3;
  /** Max scale when fully flexed */
  readonly maxFlexScale: THREE.Vector3;
  /** Capsule geometry radius */
  readonly radius: number;
  /** Capsule geometry length */
  readonly length: number;
}

/**
 * Mapping of bone names to their attached muscles
 *
 * Each bone can have multiple muscles attached to it.
 * Positions are relative to the bone's local coordinate system.
 *
 * @korean 뼈근육매핑
 */
export const BONE_MUSCLE_MAP: Record<string, MuscleAttachment[]> = {
  shoulder_L: [
    {
      name: "SHOULDER_L",
      korean: "왼쪽어깨",
      english: "Left Shoulder",
      localOffset: new THREE.Vector3(-0.04, 0, 0),
      localRotation: new THREE.Euler(0, 0, Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.2, 1.15, 1.15),
      radius: SHOULDER_RADIUS,
      length: SHOULDER_LENGTH,
    },
  ],
  shoulder_R: [
    {
      name: "SHOULDER_R",
      korean: "오른쪽어깨",
      english: "Right Shoulder",
      localOffset: new THREE.Vector3(0.04, 0, 0),
      localRotation: new THREE.Euler(0, 0, -Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.2, 1.15, 1.15),
      radius: SHOULDER_RADIUS,
      length: SHOULDER_LENGTH,
    },
  ],

  upper_arm_L: [
    {
      name: "BICEP_L",
      korean: "왼쪽이두근",
      english: "Left Bicep",
      localOffset: new THREE.Vector3(-0.06, 0, 0.03),
      localRotation: new THREE.Euler(0, 0, Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.2, 1.1, 1.2),
      radius: BICEP_RADIUS,
      length: BICEP_LENGTH,
    },
    {
      name: "TRICEP_L",
      korean: "왼쪽삼두근",
      english: "Left Tricep",
      localOffset: new THREE.Vector3(-0.06, 0, -0.03),
      localRotation: new THREE.Euler(0, 0, Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.1, 1.15),
      radius: TRICEP_RADIUS,
      length: TRICEP_LENGTH,
    },
  ],
  upper_arm_R: [
    {
      name: "BICEP_R",
      korean: "오른쪽이두근",
      english: "Right Bicep",
      localOffset: new THREE.Vector3(0.06, 0, 0.03),
      localRotation: new THREE.Euler(0, 0, -Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.2, 1.1, 1.2),
      radius: BICEP_RADIUS,
      length: BICEP_LENGTH,
    },
    {
      name: "TRICEP_R",
      korean: "오른쪽삼두근",
      english: "Right Tricep",
      localOffset: new THREE.Vector3(0.06, 0, -0.03),
      localRotation: new THREE.Euler(0, 0, -Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.1, 1.15),
      radius: TRICEP_RADIUS,
      length: TRICEP_LENGTH,
    },
  ],

  forearm_L: [
    {
      name: "FOREARM_L",
      korean: "왼쪽전완근",
      english: "Left Forearm",
      localOffset: new THREE.Vector3(-0.05, 0, 0),
      localRotation: new THREE.Euler(0, 0, Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.05, 1.1),
      radius: FOREARM_RADIUS,
      length: FOREARM_LENGTH,
    },
  ],
  forearm_R: [
    {
      name: "FOREARM_R",
      korean: "오른쪽전완근",
      english: "Right Forearm",
      localOffset: new THREE.Vector3(0.05, 0, 0),
      localRotation: new THREE.Euler(0, 0, -Math.PI / 2),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.05, 1.1),
      radius: FOREARM_RADIUS,
      length: FOREARM_LENGTH,
    },
  ],

  spine_middle: [
    {
      name: "PECTORALS",
      korean: "대흉근",
      english: "Pectorals",
      localOffset: new THREE.Vector3(0, 0.08, 0.14),
      localRotation: new THREE.Euler(Math.PI / 2, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.2, 1.15),
      radius: PECTORALS_RADIUS,
      length: PECTORALS_LENGTH,
    },
    {
      name: "CORE",
      korean: "코어",
      english: "Core",
      localOffset: new THREE.Vector3(0, -0.04, 0.06),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: CORE_RADIUS,
      length: CORE_LENGTH,
    },
    {
      name: "ABS",
      korean: "복근",
      english: "Abdominals",
      localOffset: new THREE.Vector3(0, -0.18, 0.12),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: ABS_RADIUS,
      length: ABS_LENGTH,
    },
    {
      name: "OBLIQUES",
      korean: "복사근",
      english: "Obliques",
      localOffset: new THREE.Vector3(0, -0.1, 0.16),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: OBLIQUES_RADIUS,
      length: OBLIQUES_LENGTH,
    },
  ],

  pelvis: [
    {
      name: "HIP_FLEXOR_L",
      korean: "왼쪽고관절굴근",
      english: "Left Hip Flexor",
      localOffset: new THREE.Vector3(-0.05, 0.02, 0.03),
      localRotation: new THREE.Euler(0.2, 0, 0.15),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: HIP_FLEXOR_RADIUS,
      length: HIP_FLEXOR_LENGTH,
    },
    {
      name: "HIP_FLEXOR_R",
      korean: "오른쪽고관절굴근",
      english: "Right Hip Flexor",
      localOffset: new THREE.Vector3(0.05, 0.02, 0.03),
      localRotation: new THREE.Euler(0.2, 0, -0.15),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: HIP_FLEXOR_RADIUS,
      length: HIP_FLEXOR_LENGTH,
    },
    {
      name: "LOWER_ABS",
      korean: "하복근",
      english: "Lower Abdominals",
      localOffset: new THREE.Vector3(0, 0.01, 0.05),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: 0.05, // Lower abs - slightly larger than hip flexor
      length: 0.14,
    },
  ],

  spine_lower: [
    {
      name: "ERECTOR_SPINAE_L",
      korean: "왼쪽척추기립근",
      english: "Left Erector Spinae",
      localOffset: new THREE.Vector3(-0.03, 0.03, -0.04),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: ERECTOR_SPINAE_RADIUS,
      length: ERECTOR_SPINAE_LENGTH,
    },
    {
      name: "ERECTOR_SPINAE_R",
      korean: "오른쪽척추기립근",
      english: "Right Erector Spinae",
      localOffset: new THREE.Vector3(0.03, 0.03, -0.04),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.1, 1.1),
      radius: ERECTOR_SPINAE_RADIUS,
      length: ERECTOR_SPINAE_LENGTH,
    },
  ],

  spine_upper: [
    {
      name: "LAT_L",
      korean: "왼쪽광배근",
      english: "Left Latissimus",
      localOffset: new THREE.Vector3(-0.07, -0.01, -0.03),
      localRotation: new THREE.Euler(0, 0.2, 0.3),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.2, 1.1),
      radius: LAT_RADIUS,
      length: LAT_LENGTH,
    },
    {
      name: "LAT_R",
      korean: "오른쪽광배근",
      english: "Right Latissimus",
      localOffset: new THREE.Vector3(0.07, -0.01, -0.03),
      localRotation: new THREE.Euler(0, -0.2, -0.3),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.2, 1.1),
      radius: LAT_RADIUS,
      length: LAT_LENGTH,
    },
    {
      name: "TRAPEZIUS",
      korean: "승모근",
      english: "Trapezius",
      localOffset: new THREE.Vector3(0, 0.05, -0.04),
      localRotation: new THREE.Euler(-0.25, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.15, 1.1),
      radius: TRAPEZIUS_RADIUS,
      length: TRAPEZIUS_LENGTH,
    },
    {
      name: "RHOMBOID",
      korean: "능형근",
      english: "Rhomboid",
      localOffset: new THREE.Vector3(0, 0.01, -0.05),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.1, 1.1),
      radius: 0.04, // Rhomboid - slightly smaller than trapezius
      length: 0.14,
    },
  ],

  hip_L: [
    {
      name: "GLUTE_L",
      korean: "왼쪽둔근",
      english: "Left Glute",
      localOffset: new THREE.Vector3(-0.03, -0.02, -0.05),
      localRotation: new THREE.Euler(Math.PI / 2, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.15, 1.15),
      radius: GLUTE_RADIUS,
      length: GLUTE_LENGTH,
    },
  ],
  hip_R: [
    {
      name: "GLUTE_R",
      korean: "오른쪽둔근",
      english: "Right Glute",
      localOffset: new THREE.Vector3(0.03, -0.02, -0.05),
      localRotation: new THREE.Euler(Math.PI / 2, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.15, 1.15),
      radius: GLUTE_RADIUS,
      length: GLUTE_LENGTH,
    },
  ],

  thigh_L: [
    {
      name: "QUAD_L",
      korean: "왼쪽대퇴사두근",
      english: "Left Quadriceps",
      localOffset: new THREE.Vector3(0, -0.08, 0.03),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.1, 1.15),
      radius: QUAD_RADIUS,
      length: QUAD_LENGTH,
    },
    {
      name: "HAMSTRING_L",
      korean: "왼쪽햄스트링",
      english: "Left Hamstring",
      localOffset: new THREE.Vector3(0, -0.08, -0.03),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.12, 1.1, 1.12),
      radius: HAMSTRING_RADIUS,
      length: HAMSTRING_LENGTH,
    },
  ],
  thigh_R: [
    {
      name: "QUAD_R",
      korean: "오른쪽대퇴사두근",
      english: "Right Quadriceps",
      localOffset: new THREE.Vector3(0, -0.08, 0.03),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.15, 1.1, 1.15),
      radius: QUAD_RADIUS,
      length: QUAD_LENGTH,
    },
    {
      name: "HAMSTRING_R",
      korean: "오른쪽햄스트링",
      english: "Right Hamstring",
      localOffset: new THREE.Vector3(0, -0.08, -0.03),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.12, 1.1, 1.12),
      radius: HAMSTRING_RADIUS,
      length: HAMSTRING_LENGTH,
    },
  ],

  shin_L: [
    {
      name: "CALF_L",
      korean: "왼쪽종아리",
      english: "Left Calf",
      localOffset: new THREE.Vector3(0, -0.04, -0.01),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.08, 1.1),
      radius: CALF_RADIUS,
      length: CALF_LENGTH,
    },
  ],
  shin_R: [
    {
      name: "CALF_R",
      korean: "오른쪽종아리",
      english: "Right Calf",
      localOffset: new THREE.Vector3(0, -0.04, -0.01),
      localRotation: new THREE.Euler(0, 0, 0),
      baseScale: new THREE.Vector3(1.0, 1.0, 1.0),
      maxFlexScale: new THREE.Vector3(1.1, 1.08, 1.1),
      radius: CALF_RADIUS,
      length: CALF_LENGTH,
    },
  ],
};

import {
  MIN_MUSCLE_SCALE,
  MUSCLE_AMPLIFICATION_BASE,
  MUSCLE_AMPLIFICATION_EXPONENT,
  MUSCLE_GEOMETRY_NORMALIZATION,
  REFERENCE_MUSCLE_MASS,
} from "../../../../constants/bodyRenderingConstants";

/**
 * Calculate muscle scale factor based on muscle mass with proportional scaling.
 *
 * Linear scaling for realistic visual differences:
 * - 28kg (Hacker) → 0.84 scale (lean, defined)
 * - 30kg (Amsalja) → 0.89 scale (lean athlete)
 * - 32kg (Jeongbo) → 0.93 scale (fit operative)
 * - 35kg (Musa) → 1.0 scale (reference baseline)
 * - 48kg (Jojik) → 1.30 scale (massive, powerful)
 *
 * @param muscleMass - Muscle mass in kilograms (archetype range: 28-48kg)
 * @returns Scale factor for muscle geometry
 *
 * @korean 근육크기계산
 */
export const calculateMuscleScaleFactor = (muscleMass: number): number => {
  // Unusable mass (NaN/non-positive from partial attributes) falls back to
  // the reference mass instead of propagating NaN into mesh scales.
  const safeMass =
    Number.isFinite(muscleMass) && muscleMass > 0
      ? muscleMass
      : REFERENCE_MUSCLE_MASS;
  const massRatio = safeMass / REFERENCE_MUSCLE_MASS;
  const deviation = massRatio - 1.0;

  const exponentialDeviation =
    Math.sign(deviation) *
    Math.pow(Math.abs(deviation), MUSCLE_AMPLIFICATION_EXPONENT);

  return Math.max(
    MIN_MUSCLE_SCALE,
    1.0 + exponentialDeviation * MUSCLE_AMPLIFICATION_BASE,
  );
};

/**
 * Calculate fat layer opacity with expanded range for better distinction.
 *
 * Previous: 0.1-0.7 opacity (insufficient contrast)
 * New: 0.05-0.85 opacity (dramatic difference)
 *
 * @param fatMass - Fat mass in kilograms (archetype range: 10-22kg)
 * @returns Opacity value for fat layer (0.05-0.85)
 *
 * @korean 지방층투명도계산
 */
/**
 * Normalize fat mass to [0, 1] over the archetype range, mapping
 * non-finite input to 0. Clamping before any fractional power is
 * essential: `Math.pow` of a negative base with exponent 1.5 is NaN,
 * which previously turned fat-layer mesh scales into NaN for any
 * fighter leaner than 10kg (e.g. Amsalja at 9kg).
 */
function clampNormalizedFat(
  fatMass: number,
  minFat: number,
  maxFat: number,
): number {
  if (!Number.isFinite(fatMass)) return 0;
  const normalized = (fatMass - minFat) / (maxFat - minFat);
  return Math.min(1, Math.max(0, normalized));
}

export const calculateFatLayerOpacity = (fatMass: number): number => {
  const normalizedFat = clampNormalizedFat(fatMass, 10, 22);

  return Math.max(0.05, Math.min(0.85, 0.05 + normalizedFat * 0.8));
};

/**
 * Calculate fat layer thickness with non-linear scaling.
 *
 * Previous: 0.05-0.45 linear
 * New: 0.02-0.60 exponential (skinny = very thin, heavy = very thick)
 *
 * @param fatMass - Fat mass in kilograms (archetype range: 10-22kg)
 * @returns Scale increase for fat layer (0.02-0.60)
 *
 * @korean 지방층두께계산
 */
export const calculateFatLayerThickness = (fatMass: number): number => {
  const minFat = 10;
  const maxFat = 22;
  const normalizedFat = clampNormalizedFat(fatMass, minFat, maxFat);

  const exponentialFat = Math.pow(normalizedFat, 1.5);

  return Math.max(0.02, Math.min(0.6, 0.02 + exponentialFat * 0.58));
};

/**
 * Angular shake offset (radians) for exhausted muscle tremor at a given
 * clock time: a 20Hz sine with 0.02 rad amplitude, shared by the muscle
 * mesh and its fat layer so they tremble in phase.
 *
 * @korean 피로떨림계산
 */
export const computeExhaustionShake = (elapsedTime: number): number =>
  Math.sin(elapsedTime * 20 * Math.PI * 2) * 0.02;

/**
 * Z-rotation for a muscle/fat mesh on a given frame: the attachment's base
 * rotation, plus the exhaustion shake while shaking. A non-finite base or
 * elapsed time degrades to the base (or 0) instead of poisoning the mesh
 * rotation with NaN.
 */
export const resolveMuscleRotationZ = (
  isShaking: boolean,
  elapsedTime: number,
  baseRotationZ: number,
): number => {
  const base = Number.isFinite(baseRotationZ) ? baseRotationZ : 0;
  if (!isShaking) return base;
  const time = Number.isFinite(elapsedTime) ? elapsedTime : 0;
  return base + computeExhaustionShake(time);
};

/**
 * Props for BoneAttachedMuscle component
 *
 * @korean 뼈부착근육속성
 */
export interface BoneAttachedMuscleProps {
  /** Muscle attachment configuration */
  readonly attachment: MuscleAttachment;
  /** Tension level (0-1) for muscle flex */
  readonly tension: number;
  /** Whether muscle is shaking (exhausted state) */
  readonly isShaking: boolean;
  /** Muscle scale factor based on archetype */
  readonly muscleScaleFactor: number;
  /** Fat layer opacity */
  readonly fatLayerOpacity: number;
  /** Fat layer thickness multiplier */
  readonly fatLayerThickness: number;
}

/**
 * Single bone-attached muscle component
 *
 * Renders a muscle mesh that follows its parent bone's transformations.
 * Includes dynamic scaling based on tension and archetype.
 *
 * @korean 뼈부착근육컴포넌트
 */
export const BoneAttachedMuscle: React.FC<BoneAttachedMuscleProps> = ({
  attachment,
  tension,
  isShaking,
  muscleScaleFactor,
  fatLayerOpacity,
  fatLayerThickness,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const fatMeshRef = useRef<THREE.Mesh>(null);

  const roundedTension = Math.round(tension * 100) / 100;

  const currentScale = useMemo(() => {
    const t = Math.max(0, Math.min(1, roundedTension));
    const lerp = (start: number, end: number, factor: number) =>
      start + (end - start) * factor;

    return new THREE.Vector3(
      lerp(attachment.baseScale.x, attachment.maxFlexScale.x, t) *
        muscleScaleFactor,
      lerp(attachment.baseScale.y, attachment.maxFlexScale.y, t) *
        muscleScaleFactor,
      lerp(attachment.baseScale.z, attachment.maxFlexScale.z, t) *
        muscleScaleFactor,
    );
  }, [attachment, roundedTension, muscleScaleFactor]);

  const fatScale = useMemo(() => {
    return new THREE.Vector3(
      currentScale.x * (1 + fatLayerThickness),
      currentScale.y * (1 + fatLayerThickness),
      currentScale.z * (1 + fatLayerThickness),
    );
  }, [currentScale, fatLayerThickness]);

  const muscleColor = useMemo(() => {
    if (isShaking) {
      return KOREAN_COLORS.MUSCLE_EXHAUSTED;
    } else if (roundedTension > 0.7) {
      return KOREAN_COLORS.MUSCLE_FLEXED;
    }
    return KOREAN_COLORS.MUSCLE_TONE;
  }, [roundedTension, isShaking]);

  useFrame((state) => {
    if (!meshRef.current) return;

    const rotationZ = resolveMuscleRotationZ(
      isShaking,
      state.clock.elapsedTime,
      attachment.localRotation.z,
    );
    meshRef.current.rotation.z = rotationZ;
    if (isShaking && fatMeshRef.current) {
      fatMeshRef.current.rotation.z = rotationZ;
    }
  });

  return (
    <group
      position={
        attachment.localOffset
          .toArray()
          .map((v) => v * MUSCLE_GEOMETRY_NORMALIZATION) as [
          number,
          number,
          number,
        ]
      }
      rotation={[attachment.localRotation.x, attachment.localRotation.y, 0]}
    >
      {/* Main muscle mesh */}
      <mesh
        ref={meshRef}
        rotation={[0, 0, attachment.localRotation.z]}
        scale={currentScale.toArray()}
        castShadow
        receiveShadow
        name={`muscle-${attachment.name}`}
      >
        <capsuleGeometry
          args={[
            attachment.radius * MUSCLE_GEOMETRY_NORMALIZATION,
            attachment.length * MUSCLE_GEOMETRY_NORMALIZATION,
            8,
            16,
          ]}
        />
        <meshPhysicalMaterial
          color={muscleColor}
          metalness={0.02}
          roughness={0.85}
          clearcoat={0.08}
          clearcoatRoughness={0.6}
          envMapIntensity={0.3}
          sheen={0.15}
          sheenRoughness={0.8}
          sheenColor={muscleColor}
        />
      </mesh>

      {/* Fat layer (only visible when fat mass is significant) */}
      {fatLayerOpacity > 0.05 && (
        <mesh
          ref={fatMeshRef}
          rotation={[0, 0, attachment.localRotation.z]}
          scale={fatScale.toArray()}
          castShadow
          receiveShadow
          name={`fat-layer-${attachment.name}`}
        >
          <capsuleGeometry
            args={[
              attachment.radius * MUSCLE_GEOMETRY_NORMALIZATION,
              attachment.length * MUSCLE_GEOMETRY_NORMALIZATION,
              8,
              16,
            ]}
          />
          <meshStandardMaterial
            color={KOREAN_COLORS.SKIN_TONE}
            metalness={0.05}
            roughness={0.95}
            transparent={true}
            opacity={fatLayerOpacity}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Props for BoneMuscles component (renders all muscles for a bone)
 *
 * @korean 뼈근육들속성
 */
export interface BoneMusclesProps {
  /** Bone name to look up muscles for */
  readonly boneName: string;
  /** Map of muscle name to tension level */
  readonly muscleStates: Map<string, number>;
  /** Whether character is exhausted (triggers shaking) */
  readonly isExhausted: boolean;
  /** Physical attributes for scaling */
  readonly physicalAttributes?: {
    readonly muscleMass: number;
    readonly fatMass: number;
  };
}

/**
 * Renders all muscles attached to a specific bone
 *
 * Looks up muscle attachments by bone name and renders each one.
 * Muscles inherit the bone's transformations automatically.
 *
 * @korean 뼈근육들컴포넌트
 */
export const BoneMuscles: React.FC<BoneMusclesProps> = ({
  boneName,
  muscleStates,
  isExhausted,
  physicalAttributes,
}) => {
  const attachments = BONE_MUSCLE_MAP[boneName];

  const muscleScaleFactor = useMemo(() => {
    if (!physicalAttributes) return 1.0;
    return calculateMuscleScaleFactor(physicalAttributes.muscleMass);
  }, [physicalAttributes]);

  const fatLayerOpacity = useMemo(() => {
    if (!physicalAttributes) return 0.0;
    return calculateFatLayerOpacity(physicalAttributes.fatMass);
  }, [physicalAttributes]);

  const fatLayerThickness = useMemo(() => {
    if (!physicalAttributes) return 0.0;
    return calculateFatLayerThickness(physicalAttributes.fatMass);
  }, [physicalAttributes]);

  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <>
      {attachments.map((attachment) => {
        const tension = muscleStates.get(attachment.name) ?? 0;
        const isShaking =
          isExhausted &&
          tension > DEFAULT_MUSCLE_CONFIG.shakingTensionThreshold;

        return (
          <BoneAttachedMuscle
            key={attachment.name}
            attachment={attachment}
            tension={tension}
            isShaking={isShaking}
            muscleScaleFactor={muscleScaleFactor}
            fatLayerOpacity={fatLayerOpacity}
            fatLayerThickness={fatLayerThickness}
          />
        );
      })}
    </>
  );
};

export default BoneMuscles;
