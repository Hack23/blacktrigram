/**
 * Hand3D component with finger geometry for martial arts techniques
 *
 * Renders a hand with palm, thenar pad, knuckles and five fingers that
 * support Korean martial arts hand poses (Fist, Knife-hand, Spear-hand…).
 *
 * Frame contract: the component aligns itself to the anatomy bone frame
 * (distal axis ±X, dorsal +Y, palm facing −Y) so the fingers grow along
 * the forearm no matter which side is rendered. Inside that frame the hand
 * is modelled palm-up along +Y with the palm facing +Z, and each finger
 * curls toward +Z through chained MCP → PIP → DIP joints.
 *
 * Implements LOD (Level of Detail) for performance optimization:
 * - High detail (<5 units): three finger joints (4 segments per finger)
 * - Medium detail (5-15 units): two finger joints (3 segments)
 * - Low detail (>15 units): no finger detail (hand as single unit)
 *
 * @module components/three/Hand3D
 * @category 3D Components
 * @korean 손3D컴포넌트
 */

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../types/constants";
import type {
  FingerCurl,
  HandLODConfig,
  HandSide,
} from "../../../../types/hand-animation";

/**
 * Props for Hand3D component
 *
 * @korean 손3D속성
 */
export interface Hand3DProps {
  /**
   * Hand side (left or right)
   * @korean 손쪽
   */
  readonly side: HandSide;

  /**
   * Finger curl amounts (0-1 per finger)
   * @korean 손가락구부림
   */
  readonly fingerCurl: FingerCurl;

  /**
   * Distance from camera for LOD
   * @korean 카메라거리
   */
  readonly distanceFromCamera: number;

  /**
   * Wrist rotation, applied in the parent bone frame before the hand's
   * own frame alignment
   * @korean 손목회전
   */
  readonly wristRotation: THREE.Euler;

  /**
   * Whether hand is highlighted for vital point targeting
   * @korean 표시여부
   */
  readonly isHighlighted?: boolean;

  /**
   * Highlight mode for striking surfaces
   * @korean 표시모드
   */
  readonly highlightMode?:
    | "none"
    | "knuckles"
    | "palm"
    | "knife_edge"
    | "fingertips"
    | null;

  /**
   * Base skin color
   * @korean 피부색
   */
  readonly skinColor?: number;

  /**
   * Scale multiplier
   * @korean 크기배율
   */
  readonly scale?: number;
}

/**
 * Finger joint flexion at full curl (radians): MCP knuckle, PIP middle and
 * DIP tip joints. The tip keeps bending past the knuckle so a fist tucks
 * the fingertips against the palm instead of stopping at a right angle.
 */
const CURL = { mcp: 1.5, pip: 1.7, dip: 0.9 } as const;

/** Thumb joints: base flexion plus tip flexion (sum ≈ 1.6 rad at full curl). */
const THUMB_CURL = { base: 0.9, tip: 0.7 } as const;

/** Abduction of the thumb away from the palm at rest (radians, per side). */
const THUMB_SPLAY = 0.7 as const;

/**
 * Clamp a per-finger curl amount to [0, 1]. Non-finite values (partial
 * HandAnimationState fixtures) degrade to an open finger (0) instead of
 * rotating joints by NaN radians.
 *
 * @korean 손가락구부림제한
 */
export const sanitizeFingerCurl = (value: number | undefined): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value as number)) : 0;

/**
 * Clamp the hand scale multiplier to a usable positive value. Non-finite
 * or non-positive scales fall back to 1.0 so geometry args never go
 * negative/NaN.
 *
 * @korean 손크기배율제한
 */
export const sanitizeHandScale = (scale: number): number =>
  Number.isFinite(scale) && scale > 0 ? scale : 1.0;

/**
 * Determine LOD config based on camera distance.
 *
 * A non-finite distance (uninitialized camera state) resolves to the low
 * detail branch — the same outcome the previous bare comparisons produced
 * for NaN — rather than accidentally rendering the close-up finger chain.
 *
 * @param distance - Distance from camera
 * @returns LOD configuration
 * @korean LOD설정결정
 */
export const getHandLODConfig = (distance: number): HandLODConfig => {
  if (Number.isFinite(distance) && distance < 5) {
    return {
      detailLevel: "high",
      distanceThresholds: { high: 5, medium: 15, low: 100 },
      renderFingers: true,
      fingerSegments: 4,
    };
  } else if (Number.isFinite(distance) && distance < 15) {
    return {
      detailLevel: "medium",
      distanceThresholds: { high: 5, medium: 15, low: 100 },
      renderFingers: true,
      fingerSegments: 3,
    };
  } else {
    return {
      detailLevel: "low",
      distanceThresholds: { high: 5, medium: 15, low: 100 },
      renderFingers: false,
      fingerSegments: 0,
    };
  }
};

/**
 * Finger segment component
 *
 * Renders a single finger segment (proximal, intermediate, or distal
 * phalanx). The segment extends along +Y from its joint, so rotating the
 * parent group flexes the whole chain below it.
 *
 * @korean 손가락세그먼트컴포넌트
 */
interface FingerSegmentProps {
  readonly length: number;
  readonly radius: number;
  readonly color: number;
}

const FingerSegment: React.FC<FingerSegmentProps> = ({
  length,
  radius,
  color,
}) => {
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: color,
        metalness: 0,
        roughness: 0.6,
        clearcoat: 0.3,
        clearcoatRoughness: 0.5,
        transmission: 0,
        thickness: 0.1,
        ior: 1.4, // Index of refraction for skin
        sheen: 0.1, // Subtle skin sheen
        sheenRoughness: 0.8,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.02,
      }),
    [color],
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh position={[0, length / 2, 0]} castShadow receiveShadow>
      <capsuleGeometry args={[radius, length, 4, 8]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

/**
 * Single finger component with chained curl animation
 *
 * Joints nest so each level's rotation carries the segments below it:
 * MCP → PIP → DIP, flexing about X toward the palm (+Z).
 *
 * @korean 손가락컴포넌트
 */
interface FingerProps {
  readonly fingerName: string;
  readonly basePosition: [number, number, number];
  readonly curl: number;
  readonly segments: number;
  readonly isHighlighted: boolean;
  readonly skinColor: number;
  /** Hand scale multiplier (already sanitized by Hand3D) */
  readonly scale: number;
}

const Finger: React.FC<FingerProps> = ({
  fingerName,
  basePosition,
  curl,
  segments,
  isHighlighted,
  skinColor,
  scale,
}) => {
  // Only the four fingers render through this component — the thumb has
  // its own two-segment chain in Hand3D, so the previous "thumb" dimension
  // branches here were unreachable. Dimensions scale with the hand (the
  // fingers previously ignored `scale` while palm/thumb honored it).
  const dimensions = useMemo(() => {
    const baseLength = (fingerName === "pinky" ? 0.022 : 0.03) * scale;
    const baseRadius = (fingerName === "pinky" ? 0.006 : 0.007) * scale;

    return {
      proximalLength: baseLength,
      intermediateLength: baseLength * 0.75,
      distalLength: baseLength * 0.55,
      radius: baseRadius,
    };
  }, [fingerName, scale]);

  const highlightColor = isHighlighted ? KOREAN_COLORS.ACCENT_RED : skinColor;
  const hasIntermediate = segments >= 4;

  // Medium LOD folds the middle and tip joints into one so the fingertip
  // still reaches the same total flexion with fewer groups.
  const pipFlex = curl * (hasIntermediate ? CURL.pip : CURL.pip + CURL.dip);

  return (
    <group position={basePosition}>
      {/* Proximal phalanx (knuckle joint) — flexion about X curls toward +Z */}
      <group rotation={[curl * CURL.mcp, 0, 0]}>
        <FingerSegment
          length={dimensions.proximalLength}
          radius={dimensions.radius}
          color={highlightColor}
        />

        <group position={[0, dimensions.proximalLength, 0]}>
          {/* Intermediate phalanx (middle joint) — skipped for thumb/medium LOD */}
          <group rotation={[pipFlex, 0, 0]}>
            {hasIntermediate && (
              <FingerSegment
                length={dimensions.intermediateLength}
                radius={dimensions.radius * 0.9}
                color={highlightColor}
              />
            )}

            <group
              position={[
                0,
                hasIntermediate ? dimensions.intermediateLength : 0,
                0,
              ]}
            >
              {/* Distal phalanx (fingertip) */}
              <group
                rotation={[hasIntermediate ? curl * CURL.dip : 0, 0, 0]}
              >
                <FingerSegment
                  length={dimensions.distalLength}
                  radius={dimensions.radius * 0.7}
                  color={highlightColor}
                />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/**
 * Hand3D Component
 *
 * Complete hand with palm, thenar pad, knuckles and five fingers,
 * supporting Korean martial arts hand poses with LOD optimization.
 *
 * @example
 * ```tsx
 * <Hand3D
 *   side="right"
 *   fingerCurl={{
 *     thumb: 0.8,
 *     index: 1.0,
 *     middle: 1.0,
 *     ring: 1.0,
 *     pinky: 1.0,
 *   }}
 *   distanceFromCamera={3}
 *   wristRotation={new THREE.Euler(0, 0, 0)}
 *   isHighlighted={false}
 *   highlightMode="knuckles"
 * />
 * ```
 *
 * @korean 손3D컴포넌트
 */
export const Hand3D: React.FC<Hand3DProps> = ({
  side,
  fingerCurl,
  distanceFromCamera,
  wristRotation,
  isHighlighted = false,
  highlightMode = null,
  skinColor = 0xffdbac,
  scale = 1.0,
}) => {
  const lodConfig = useMemo(
    () => getHandLODConfig(distanceFromCamera),
    [distanceFromCamera],
  );

  const safeScale = sanitizeHandScale(scale);

  const sideMultiplier = side === "left" ? -1 : 1;

  const palmWidth = 0.085 * safeScale; // 8.5cm palm width
  const palmLength = 0.095 * safeScale; // 9.5cm palm/metacarpal length
  const palmThickness = 0.025 * safeScale; // 2.5cm palm thickness

  const highlightKnuckles = highlightMode === "knuckles";
  const highlightPalm = highlightMode === "palm";
  const highlightKnifeEdge = highlightMode === "knife_edge";
  const highlightFingertips = highlightMode === "fingertips";

  const palmColor =
    isHighlighted && highlightPalm ? KOREAN_COLORS.ACCENT_GOLD : skinColor;

  // Align the model frame (+Y fingers, +Z palm) with the anatomy bone
  // frame: distal ±X, dorsal +Y, palm −Y. Left mirrors across YZ.
  const mountRotation: [number, number, number] =
    side === "left" ? [Math.PI / 2, 0, Math.PI / 2] : [Math.PI / 2, 0, -Math.PI / 2];

  const fingerOffsets: ReadonlyArray<readonly [string, number]> = [
    ["index", 0.015],
    ["middle", 0.005],
    ["ring", -0.005],
    ["pinky", -0.015],
  ];

  return (
    <group
      rotation={[wristRotation.x, wristRotation.y, wristRotation.z]}
      name={`hand-3d-${side}`}
    >
      <group rotation={mountRotation} name={`hand-frame-${side}`}>
        {/* Wrist connector - smooth sphere bridging forearm to palm */}
        <mesh
          position={[0, -palmLength * 0.45, 0]}
          castShadow
          receiveShadow
          name={`hand-wrist-bridge-${side}`}
        >
          <sphereGeometry args={[palmWidth * 0.35, 8, 8]} />
          <meshPhysicalMaterial
            color={skinColor}
            metalness={0}
            roughness={0.6}
            clearcoat={0.3}
            clearcoatRoughness={0.5}
            transmission={0}
            thickness={0.1}
            ior={1.4}
            sheen={0.1}
            sheenRoughness={0.8}
            emissive={new THREE.Color(0xff6040)}
            emissiveIntensity={0.02}
          />
        </mesh>

        {/* Palm */}
        <mesh castShadow receiveShadow name={`hand-palm-${side}`}>
          <boxGeometry args={[palmWidth, palmLength, palmThickness]} />
          <meshPhysicalMaterial
            color={palmColor}
            metalness={0}
            roughness={0.6}
            clearcoat={0.3}
            clearcoatRoughness={0.5}
            transmission={0}
            thickness={0.1}
            ior={1.4} // Index of refraction for skin
            sheen={0.1} // Subtle skin sheen
            sheenRoughness={0.8}
            emissive={new THREE.Color(0xff6040)}
            emissiveIntensity={0.02}
          />
        </mesh>

        {/* Thenar pad: the thumb muscle bulge on the palmar side */}
        <mesh
          position={[
            sideMultiplier * palmWidth * 0.3,
            -palmLength * 0.15,
            palmThickness * 0.45,
          ]}
          castShadow
          receiveShadow
          name={`hand-thenar-${side}`}
        >
          <sphereGeometry args={[palmWidth * 0.22, 8, 6]} />
          <meshPhysicalMaterial
            color={skinColor}
            metalness={0}
            roughness={0.6}
            clearcoat={0.3}
            clearcoatRoughness={0.5}
            transmission={0}
            thickness={0.1}
            ior={1.4}
            sheen={0.1}
            sheenRoughness={0.8}
            emissive={new THREE.Color(0xff6040)}
            emissiveIntensity={0.02}
          />
        </mesh>

        {/* Knuckle row on the dorsal side of the MCP line */}
        {lodConfig.renderFingers &&
          fingerOffsets.map(([name, offset]) => (
            <mesh
              key={`knuckle-${name}`}
              position={[
                offset * sideMultiplier * safeScale,
                palmLength / 2,
                -palmThickness * 0.4,
              ]}
              castShadow
              receiveShadow
              name={`hand-knuckle-${name}-${side}`}
            >
              <sphereGeometry args={[0.008 * safeScale, 6, 5]} />
              <meshPhysicalMaterial
                color={
                  isHighlighted && highlightKnuckles
                    ? KOREAN_COLORS.ACCENT_GOLD
                    : skinColor
                }
                metalness={0}
                roughness={0.6}
                clearcoat={0.3}
                clearcoatRoughness={0.5}
                transmission={0}
                thickness={0.1}
                ior={1.4}
                sheen={0.1}
                sheenRoughness={0.8}
                emissive={new THREE.Color(0xff6040)}
                emissiveIntensity={0.02}
              />
            </mesh>
          ))}

        {/* Knife edge highlight (pinky side of hand) - emissive highlight for visibility */}
        {isHighlighted && highlightKnifeEdge && (
          <mesh
            position={[(-palmWidth / 2) * sideMultiplier, 0, 0]}
            castShadow
            receiveShadow
            name={`hand-knife-edge-${side}`}
          >
            <boxGeometry args={[0.005, palmLength, palmThickness]} />
            <meshPhysicalMaterial
              color={KOREAN_COLORS.ACCENT_GOLD}
              metalness={0.8}
              roughness={0.2}
              clearcoat={0.8}
              clearcoatRoughness={0.1}
              emissive={KOREAN_COLORS.ACCENT_GOLD}
              emissiveIntensity={2.0}
              transmission={0}
              thickness={0.05}
            />
          </mesh>
        )}

        {/* Render fingers based on LOD */}
        {lodConfig.renderFingers && (
          <>
            {/* Thumb: splayed off the radial-palmar corner, curling across */}
            <group
              position={[
                sideMultiplier * palmWidth * 0.42,
                -palmLength * 0.35,
                palmThickness * 0.5,
              ]}
              rotation={[
                sanitizeFingerCurl(fingerCurl.thumb) * THUMB_CURL.base,
                0,
                -sideMultiplier * THUMB_SPLAY,
              ]}
              name={`hand-thumb-${side}`}
            >
              <FingerSegment
                length={0.025 * safeScale}
                radius={0.009 * safeScale}
                color={
                  isHighlighted && highlightFingertips
                    ? KOREAN_COLORS.ACCENT_RED
                    : skinColor
                }
              />
              <group position={[0, 0.025 * safeScale, 0]}>
                <group rotation={[sanitizeFingerCurl(fingerCurl.thumb) * THUMB_CURL.tip, 0, 0]}>
                  <FingerSegment
                    length={0.014 * safeScale}
                    radius={0.007 * safeScale}
                    color={
                      isHighlighted && highlightFingertips
                        ? KOREAN_COLORS.ACCENT_RED
                        : skinColor
                    }
                  />
                </group>
              </group>
            </group>

            {/* Four fingers along the MCP line, index on the thumb side */}
            {fingerOffsets.map(([name, offset]) => (
              <Finger
                key={name}
                fingerName={name}
                basePosition={[
                  offset * sideMultiplier * scale,
                  palmLength / 2,
                  0,
                ]}
                curl={sanitizeFingerCurl(
                  fingerCurl[name as keyof FingerCurl],
                )}
                segments={lodConfig.fingerSegments}
                isHighlighted={
                  isHighlighted && (highlightFingertips || highlightKnuckles)
                }
                skinColor={skinColor}
                scale={safeScale}
              />
            ))}
          </>
        )}

        {/* Low detail: just palm, no fingers */}
        {!lodConfig.renderFingers && (
          <mesh
            position={[0, palmLength / 2, 0]}
            castShadow
            receiveShadow
            name={`hand-simple-${side}`}
          >
            <capsuleGeometry args={[palmWidth / 2, palmLength * 0.3, 4, 8]} />
            <meshStandardMaterial
              color={skinColor}
              metalness={0.1}
              roughness={0.8}
            />
          </mesh>
        )}
      </group>
    </group>
  );
};

export default Hand3D;
