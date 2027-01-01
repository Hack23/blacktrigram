/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * Face3D component with realistic facial features
 *
 * Renders facial features with expressions, eye tracking, and damage visualization:
 * - Eyes with pupils that track opponent
 * - Mouth that opens/closes based on expression
 * - Nose geometry
 * - Damage effects (bruises, swelling, bleeding)
 *
 * @module components/three/Face3D
 * @category 3D Components
 * @korean 얼굴3D컴포넌트
 */

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../types/constants";
import {
  EYE_OPENNESS,
  MOUTH_OPENNESS,
  type EyeProps,
  type Face3DProps,
  type MouthProps,
} from "../../../../types/facial";
import { mixColors } from "../../../../utils/colorHelpers";

/**
 * Head position offset from bone center
 * Since Face3D is rendered inside the head bone group,
 * this is a small offset to position the face correctly
 * @korean 머리위치오프셋
 */
const HEAD_POSITION_OFFSET = 0.1;

/** Clamp any damage/intensity input to [0, 1]; non-finite → 0. */
export const clampIntensity01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/** Eye openness for an expression, falling back to neutral (fully open). */
export const getEyeOpenness = (expression: string): number =>
  EYE_OPENNESS[expression as keyof typeof EYE_OPENNESS] ?? 1;

/** Mouth openness for an expression, falling back to neutral (closed-ish 0). */
export const getMouthOpenness = (expression: string): number =>
  MOUTH_OPENNESS[expression as keyof typeof MOUTH_OPENNESS] ?? 0;

/**
 * Normalized direction from the head toward the opponent (or forward
 * (0,0,1) when tracking is disabled or the position is unusable).
 * Non-finite coordinates and the degenerate opponent-at-head case fall
 * back to forward instead of propagating NaN into pupil positions.
 */
export const computeEyeDirection = (
  opponentPosition: { x: number; y: number; z: number } | null | undefined,
  enableEyeTracking: boolean,
): THREE.Vector3 => {
  const forward = new THREE.Vector3(0, 0, 1);
  if (!enableEyeTracking || !opponentPosition) return forward;
  const { x, y, z } = opponentPosition;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
    return forward;
  }
  const dir = new THREE.Vector3(x, y - HEAD_POSITION_OFFSET, z);
  if (dir.lengthSq() === 0) return forward;
  return dir.normalize();
};

/** Pupil offset for a look direction: tracks x fully, y at half range, same sign. */
export const computePupilOffset = (direction: THREE.Vector3): THREE.Vector3 => {
  const maxOffset = 0.015;
  const safe = (v: number) => (Number.isFinite(v) ? v : 0);
  return new THREE.Vector3(
    safe(direction.x) * maxOffset,
    safe(direction.y) * maxOffset * 0.5,
    0.03,
  );
};

/** Average bruise intensity in [0, 1] across cheeks/forehead/jaw. */
export const computeBruiseIntensity = (
  damage: {
    leftCheekBruise: number;
    rightCheekBruise: number;
    foreheadBruise: number;
    jawBruise: number;
  },
  enabled: boolean,
): number => {
  if (!enabled) return 0;
  return (
    (clampIntensity01(damage.leftCheekBruise) +
      clampIntensity01(damage.rightCheekBruise) +
      clampIntensity01(damage.foreheadBruise) +
      clampIntensity01(damage.jawBruise)) /
    4
  );
};

/** Uniform scale for a swelling indicator mesh. */
export const getSwellingScale = (swelling: number): number =>
  1 + clampIntensity01(swelling) * 0.5;

/** Opacity for a bleeding effect: clamped intensity × factor. */
export const getBleedingOpacity = (bleeding: number, factor: number): number =>
  clampIntensity01(bleeding) * factor;

/**
 * Eye component with pupil tracking and swelling
 *
 * Renders eye with adjustable openness, pupil tracking, and swelling effects.
 *
 * @param props - Eye component props
 * @returns Eye 3D mesh group
 *
 * @korean 눈컴포넌트
 */
const Eye: React.FC<EyeProps> = ({
  position,
  expression,
  lookDirection,
  swelling,
  side,
}) => {
  const eyeOpenness = useMemo(() => {
    return getEyeOpenness(expression);
  }, [expression]);

  const pupilOffset = useMemo(() => {
    const normalized = lookDirection.clone().normalize();
    return computePupilOffset(normalized);
  }, [lookDirection]);

  const safeSwelling = clampIntensity01(swelling);
  const swellingColor = 0x663366;

  return (
    <group position={position} name={`eye-${side}`}>
      {/* Eye white (sclera) */}
      <mesh scale={[1, eyeOpenness, 1]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshPhysicalMaterial
          color={0xffffff}
          roughness={0.1}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Pupil (tracks opponent) */}
      {eyeOpenness > 0.1 && (
        <mesh position={pupilOffset}>
          <sphereGeometry args={[0.015, 8, 8]} />
          <meshPhysicalMaterial
            color={0x000000}
            roughness={0.2}
            clearcoat={0.8}
          />
        </mesh>
      )}

      {/* Swelling indicator */}
      {safeSwelling > 0 && (
        <mesh scale={[getSwellingScale(safeSwelling), getSwellingScale(safeSwelling), 1]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial
            color={swellingColor}
            transparent
            opacity={safeSwelling * 0.6}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Mouth component with expression-based openness and bleeding
 *
 * Renders mouth that opens/closes based on expression.
 *
 * @param props - Mouth component props
 * @returns Mouth 3D mesh group
 *
 * @korean 입컴포넌트
 */
const Mouth: React.FC<MouthProps> = ({ position, expression, bleeding }) => {
  const mouthOpenness = useMemo(() => {
    return getMouthOpenness(expression);
  }, [expression]);

  const safeBleeding = clampIntensity01(bleeding);
  const bloodColor = KOREAN_COLORS.ACCENT_RED;

  return (
    <group position={position} name="mouth">
      {/* Mouth line */}
      <mesh scale={[0.08, mouthOpenness * 0.04 + 0.005, 0.01]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial color={0x330000} roughness={0.5} />
      </mesh>

      {/* Blood effect */}
      {safeBleeding > 0 && (
        <>
          {/* Blood on lip */}
          <mesh position={[0, -0.01, 0]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshPhysicalMaterial
              color={bloodColor}
              roughness={0.2}
              clearcoat={1.0}
              transparent
              opacity={getBleedingOpacity(safeBleeding, 0.9)}
            />
          </mesh>

          {/* Blood drip */}
          {safeBleeding > 0.5 && (
            <mesh position={[0, -0.03, 0]} scale={[0.5, 1, 0.5]}>
              <cylinderGeometry args={[0.005, 0.008, 0.04, 8]} />
              <meshPhysicalMaterial
                color={bloodColor}
                roughness={0.2}
                clearcoat={1.0}
                transparent
                opacity={getBleedingOpacity(safeBleeding, 0.7)}
              />
            </mesh>
          )}
        </>
      )}
    </group>
  );
};

/**
 * Nose component
 *
 * Simple geometric nose.
 *
 * @param position - Nose position
 * @param skinColor - Skin tone color
 * @param bleeding - Bleeding intensity (0-1)
 * @returns Nose 3D mesh
 *
 * @korean 코컴포넌트
 */
const Nose: React.FC<{
  position: [number, number, number];
  skinColor: number;
  bleeding: number;
}> = ({ position, skinColor, bleeding }) => {
  const safeBleeding = clampIntensity01(bleeding);
  const bloodColor = KOREAN_COLORS.ACCENT_RED;

  const noseMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: skinColor,
        roughness: 0.6,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.6,
        transmission: 0,
        thickness: 0.05,
        ior: 1.4,
        sheen: 0.1,
        sheenRoughness: 0.8,
        emissive: new THREE.Color(0xff6040),
        emissiveIntensity: 0.02,
      }),
    [skinColor]
  );

  useEffect(() => {
    return () => {
      noseMaterial.dispose();
    };
  }, [noseMaterial]);

  return (
    <group position={position} name="nose">
      {/* Nose */}
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.03, 0.06, 8]} />
        <primitive object={noseMaterial} attach="material" />
      </mesh>

      {/* Blood from nose */}
      {safeBleeding > 0 && (
        <mesh position={[0, -0.03, 0.01]}>
          <sphereGeometry args={[0.01, 6, 6]} />
          <meshBasicMaterial
            color={bloodColor}
            transparent
            opacity={getBleedingOpacity(safeBleeding, 0.8)}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Face3D component
 *
 * Main facial features component with head sphere, eyes, mouth, nose,
 * and damage visualization.
 *
 * @param props - Face3D props
 * @returns Face 3D mesh group
 *
 * @example
 * ```tsx
 * <Face3D
 *   expression={FacialExpression.PAINED}
 *   damage={damageState}
 *   opponentPosition={new THREE.Vector3(5, 2, 0)}
 *   headRotation={new THREE.Euler(0, 0, 0)}
 *   enableEyeTracking={true}
 * />
 * ```
 *
 * @korean 얼굴3D
 */
export const Face3D: React.FC<Face3DProps> = ({
  expression,
  damage,
  opponentPosition,
  headRotation,
  enableEyeTracking = true,
  enableDamageVisuals = true,
  isMobile = false,
  skinColor = 0xffdbac, // Default skin tone
}) => {
  const eyeDirection = useMemo(() => {
    if (
      enableEyeTracking &&
      opponentPosition &&
      (!Number.isFinite(opponentPosition.x) ||
        !Number.isFinite(opponentPosition.y) ||
        !Number.isFinite(opponentPosition.z))
    ) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "Face3D: opponentPosition has non-finite coordinates; defaulting eye direction forward."
        );
      }
    }
    return computeEyeDirection(opponentPosition, enableEyeTracking);
  }, [opponentPosition, enableEyeTracking]);

  const bruiseIntensity = useMemo(() => {
    return computeBruiseIntensity(damage, enableDamageVisuals);
  }, [damage, enableDamageVisuals]);

  const headColor = useMemo(() => {
    if (bruiseIntensity === 0) return skinColor;

    const bruiseColor = 0x663366;
    return mixColors(skinColor, bruiseColor, bruiseIntensity * 0.3);
  }, [skinColor, bruiseIntensity]);

  const headMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: headColor,
        roughness: 0.6,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.6,
        envMapIntensity: 0.5,
        transmission: 0,
        thickness: 0.1,
        ior: 1.4, // Index of refraction for skin
        sheen: 0.15, // Facial skin has more sheen
        sheenRoughness: 0.7,
        emissive: new THREE.Color(0xff6040),
        emissiveIntensity: 0.02,
      }),
    [headColor]
  );

  const earMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: headColor,
        roughness: 0.6,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.6,
        transmission: 0,
        thickness: 0.05,
        ior: 1.4,
        sheen: 0.1,
        sheenRoughness: 0.8,
        emissive: new THREE.Color(0xff6040),
        emissiveIntensity: 0.02,
      }),
    [headColor]
  );

  useEffect(() => {
    return () => {
      headMaterial.dispose();
      earMaterial.dispose();
    };
  }, [headMaterial, earMaterial]);

  return (
    <group
      position={[0, HEAD_POSITION_OFFSET, 0]}
      rotation={headRotation}
      name="face3d"
    >
      {/* Head sphere */}
      <mesh>
        <sphereGeometry args={[0.2, isMobile ? 12 : 16, isMobile ? 12 : 16]} />
        <primitive object={headMaterial} attach="material" />
      </mesh>

      {/* Left eye */}
      <Eye
        position={[-0.08, 0.05, 0.15]}
        expression={expression}
        lookDirection={eyeDirection}
        swelling={enableDamageVisuals ? damage.leftEyeSwelling : 0}
        side="left"
      />

      {/* Right eye */}
      <Eye
        position={[0.08, 0.05, 0.15]}
        expression={expression}
        lookDirection={eyeDirection}
        swelling={enableDamageVisuals ? damage.rightEyeSwelling : 0}
        side="right"
      />

      {/* Mouth */}
      <Mouth
        position={[0, -0.05, 0.15]}
        expression={expression}
        bleeding={enableDamageVisuals ? damage.mouthBleeding : 0}
      />

      {/* Nose */}
      <Nose
        position={[0, 0.02, 0.18]}
        skinColor={skinColor}
        bleeding={enableDamageVisuals ? damage.noseBleeding : 0}
      />

      {/* Ears (simple geometric shapes) */}
      {!isMobile && (
        <>
          {/* Left ear */}
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 6]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <primitive object={earMaterial} attach="material" />
          </mesh>

          {/* Right ear */}
          <mesh position={[0.2, 0, 0]} rotation={[0, 0, -Math.PI / 6]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <primitive object={earMaterial} attach="material" />
          </mesh>
        </>
      )}
    </group>
  );
};

export default Face3D;
