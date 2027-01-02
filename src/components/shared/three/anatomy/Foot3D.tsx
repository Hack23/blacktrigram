/**
 * Foot3D component with anatomically accurate foot geometry
 *
 * Renders detailed 3D foot with proper dimensions for martial arts stances
 * and kicks. Supports left/right feet with Korean skin tone coloring.
 *
 * Implements anatomically correct foot proportions:
 * - Length: ~26-29cm (varies by archetype)
 * - Width: ~10cm at widest point
 * - Height: ~8cm at ankle
 *
 * @module components/three/Foot3D
 * @category 3D Components
 * @korean 발3D컴포넌트
 */

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../types/constants";

/**
 * Props for Foot3D component
 *
 * @korean 발3D속성
 */
export interface Foot3DProps {
  /**
   * Foot side (left or right)
   * @korean 발쪽
   */
  readonly side: "left" | "right";

  /**
   * Base skin color
   * @korean 피부색
   */
  readonly skinColor?: number;

  /**
   * Scale multiplier (based on archetype physical attributes)
   * @korean 크기배율
   */
  readonly scale?: number;

  /**
   * Whether foot is highlighted (e.g., during kicks)
   * @korean 표시여부
   */
  readonly isHighlighted?: boolean;
}

/**
 * Foot3D Component
 *
 * Complete foot geometry with anatomically correct dimensions suitable
 * for Korean martial arts stance visualization and kick animations.
 *
 * Design notes:
 * - Main foot body is box-shaped with rounded edges
 * - Toe area is slightly elevated and separated
 * - Heel is wider than toe area for stability
 * - Dimensions scale with archetype (Amsalja: smaller, Jojik: larger)
 *
 * @example
 * ```tsx
 * <Foot3D
 *   side="right"
 *   skinColor={0xffdbac}
 *   scale={1.0}
 *   isHighlighted={false}
 * />
 * ```
 *
 * @korean 발3D컴포넌트
 */
/** Dimensions of the foot model at a given scale multiplier. */
export interface FootDimensions {
  readonly footLength: number;
  readonly footWidth: number;
  readonly footHeight: number;
  readonly toeLength: number;
  readonly toeWidth: number;
  readonly toeHeight: number;
  readonly heelLength: number;
}

/**
 * Compute foot dimensions for a scale multiplier.
 *
 * Non-finite or non-positive scales fall back to 1.0 so geometry arguments
 * never become negative or NaN when a caller passes an uninitialized
 * archetype scale.
 *
 * @korean 발치수계산
 */
export const getFootDimensions = (scale: number): FootDimensions => {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1.0;
  const footLength = 0.26 * safeScale; // 26cm base length
  const footWidth = 0.1 * safeScale; // 10cm width
  const footHeight = 0.08 * safeScale; // 8cm height at ankle

  return {
    footLength,
    footWidth,
    footHeight,
    toeLength: footLength * 0.3,
    toeWidth: footWidth * 0.9, // Slightly narrower than heel
    toeHeight: footHeight * 0.6, // Lower profile
    heelLength: footLength * 0.7,
  };
};

export const Foot3D: React.FC<Foot3DProps> = ({
  side,
  skinColor = 0xffdbac,
  scale = 1.0,
  isHighlighted = false,
}) => {
  const footDimensions = useMemo(() => getFootDimensions(scale), [scale]);

  const footColor = useMemo(() => {
    if (isHighlighted) {
      return KOREAN_COLORS.ACCENT_GOLD;
    }
    return skinColor;
  }, [isHighlighted, skinColor]);

  const skinMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: footColor,
        metalness: 0,
        roughness: 0.8,
        clearcoat: 0.3,
        clearcoatRoughness: 0.5,
        transmission: 0,
        thickness: 0.1,
        ior: 1.4, // Index of refraction for skin
        sheen: 0.1, // Subtle skin sheen
        sheenRoughness: 0.8,
        emissive: new THREE.Color(footColor),
        emissiveIntensity: isHighlighted ? 0.3 : 0.02,
      }),
    [footColor, isHighlighted],
  );

  useEffect(() => {
    return () => {
      skinMaterial.dispose();
    };
  }, [skinMaterial]);

  return (
    <group name={`foot-3d-${side}`}>
      {/* Ankle connector - larger sphere that bridges shin body surface to foot */}
      <mesh
        position={[0, 0, 0]}
        castShadow
        receiveShadow
        name={`foot-ankle-bridge-${side}`}
      >
        <sphereGeometry args={[footDimensions.footHeight * 0.6, 10, 10]} />
        <primitive object={skinMaterial} attach="material" />
      </mesh>

      {/* Ankle-to-heel transition cylinder */}
      <mesh
        position={[
          0,
          -footDimensions.footHeight * 0.2,
          footDimensions.heelLength * 0.1,
        ]}
        castShadow
        receiveShadow
        name={`foot-ankle-transition-${side}`}
      >
        <cylinderGeometry
          args={[
            footDimensions.footHeight * 0.5, // Top radius matches ankle sphere
            footDimensions.footWidth * 0.45, // Bottom matches heel width
            footDimensions.footHeight * 0.4,
            8,
          ]}
        />
        <primitive object={skinMaterial} attach="material" />
      </mesh>

      {/* Main heel/midfoot body - capsule for smooth organic shape */}
      <mesh
        position={[
          0,
          -footDimensions.footHeight * 0.4,
          footDimensions.heelLength * 0.2,
        ]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
        name={`foot-heel-${side}`}
      >
        <capsuleGeometry
          args={[
            footDimensions.footWidth * 0.45, // Radius
            footDimensions.heelLength * 0.5, // Length (shorter than full heel - caps add length)
            4,
            8,
          ]}
        />
        <primitive object={skinMaterial} attach="material" />
      </mesh>

      {/* Toe area - capsule for rounded toe shape */}
      <mesh
        position={[
          0,
          -footDimensions.footHeight * 0.35 + footDimensions.toeHeight * 0.2,
          footDimensions.heelLength * 0.7 + footDimensions.toeLength / 2,
        ]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
        name={`foot-toes-${side}`}
      >
        <capsuleGeometry
          args={[
            footDimensions.toeWidth * 0.35, // Narrower radius for tapered toes
            footDimensions.toeLength * 0.4, // Shorter length
            4,
            8,
          ]}
        />
        <primitive object={skinMaterial} attach="material" />
      </mesh>
    </group>
  );
};

export default Foot3D;
