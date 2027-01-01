/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * VitalPointMarker3D - Individual vital point marker with hover labels
 *
 * Provides interactive 3D markers for vital points with Korean-English bilingual labels
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import {
  getVitalPointAttachment,
  getVitalPointMarkerRadius,
  getVitalPointSeverityColor,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { BoneAttachedGroup } from "../../../shared/three/models/BoneAttachedGroup";
import { useSkeletalRigContext } from "../../../shared/three/models/SkeletalRigContext";
import { VitalPoint } from "../../../../systems/vitalpoint/types";
import type { PhysicalAttributes } from "../../../../types/common";
import { VitalPointSeverity } from "../../../../types/common";
import {
  FONT_FAMILY,
  KOREAN_COLORS,
  UI_DIMENSIONS,
} from "../../../../types/constants";
import {
  applyHtmlOverlayStyles,
  calculateDistanceFactor,
} from "../../../../utils/htmlOverlayHelpers";

/**
 * Props for VitalPointMarker3D component
 */
export interface VitalPointMarker3DProps {
  /** The vital point data to visualize */
  readonly vitalPoint: VitalPoint;
  /** Whether this vital point is currently selected */
  readonly isSelected: boolean;
  /** Whether training mode is active */
  readonly isTraining: boolean;
  /** Whether on mobile device (larger hit targets) */
  readonly isMobile?: boolean;
  /** Callback when vital point is clicked/hit */
  readonly onHit?: (vitalPointId: string) => void;
  /** Base size multiplier (for difficulty modes) */
  readonly sizeMultiplier?: number;
  /** Pulse angular frequency in rad/s (default: 6 selected, 4 in training mode) */
  readonly pulseFrequency?: number;
  /** Pulse amplitude, clamped to [0, 1] (default: 0.25 selected, 0.15 training) */
  readonly pulseAmplitude?: number;
  /** Maximum emissive intensity for selected/hovered state (default: 3.5) */
  readonly maxEmissiveIntensity?: number;
  /** Fighter build to align marker size with body mass */
  readonly physicalAttributes?: PhysicalAttributes;
  /**
   * Static bind-pose position used when no SkeletalRigContext is present.
   * Inside a SkeletalPlayer3D the marker instead tracks its anchor bone
   * every frame (position prop ignored).
   */
  readonly position3D?: readonly [number, number, number];
}

/**
 * Get display color for a vital point severity.
 * Uses the unified severity heat palette shared with VitalPointMarkers3D.
 */
const getSeverityColor = (severity: VitalPointSeverity): number => {
  return getVitalPointSeverityColor(severity);
};

/**
 * Base scale offset for pulsing animation
 * This value (1.15) ensures the marker pulses around a slightly enlarged baseline,
 * making the pulsing effect more visible without excessive size variation.
 * Used in useFrame hook for scale calculation (see line ~180).
 */
const PULSE_BASE_SCALE = 1.15;

/** Resolve + sanitize pulse config from mode defaults and prop overrides. */
export const resolvePulseConfig = (
  isTraining: boolean,
  isSelected: boolean,
  pulseFrequency?: number,
  pulseAmplitude?: number,
): { frequency: number; amplitude: number } => {
  const defaultFrequency = isTraining && !isSelected ? 4 : 6;
  const defaultAmplitude = isTraining && !isSelected ? 0.15 : 0.25;
  return {
    frequency:
      pulseFrequency !== undefined &&
      Number.isFinite(pulseFrequency) &&
      pulseFrequency > 0
        ? pulseFrequency
        : defaultFrequency,
    amplitude:
      pulseAmplitude !== undefined && Number.isFinite(pulseAmplitude)
        ? Math.min(1, Math.max(0, pulseAmplitude))
        : defaultAmplitude,
  };
};

/**
 * Pulsing marker scale at a point in time. Always within [0.1, 2.5] so a
 * large caller-supplied amplitude can never invert the mesh (negative
 * scale) or blow it up; non-finite elapsed times pause at the base scale.
 */
export const computePulseScale = (
  elapsedTime: number,
  frequency: number,
  amplitude: number,
): number => {
  if (!Number.isFinite(elapsedTime)) return PULSE_BASE_SCALE;
  const raw =
    Math.sin(elapsedTime * frequency) * amplitude + PULSE_BASE_SCALE;
  return Math.min(2.5, Math.max(0.1, raw));
};

/** Marker radius: base × mobile bonus × difficulty multiplier, sanitized. */
export const computeMarkerSize = (
  baseRadius: number,
  isMobile: boolean,
  sizeMultiplier?: number,
): number => {
  const safeBase =
    Number.isFinite(baseRadius) && baseRadius > 0 ? baseRadius : 0.02;
  const safeMultiplier =
    sizeMultiplier !== undefined &&
    Number.isFinite(sizeMultiplier) &&
    sizeMultiplier > 0
      ? sizeMultiplier
      : 1;
  return safeBase * (isMobile ? 1.5 : 1.0) * safeMultiplier;
};

/**
 * VitalPointMarker3D Component
 * Individual 3D marker with hover tooltip
 */
export const VitalPointMarker3D: React.FC<VitalPointMarker3DProps> = ({
  vitalPoint,
  isSelected,
  isTraining,
  isMobile = false,
  onHit,
  sizeMultiplier = 1.0,
  pulseFrequency,
  pulseAmplitude,
  maxEmissiveIntensity = 3.5,
  physicalAttributes,
  position3D,
}) => {
  const rigContext = useSkeletalRigContext();
  const { frequency: activePulseFrequency, amplitude: activePulseAmplitude } =
    resolvePulseConfig(isTraining, isSelected, pulseFrequency, pulseAmplitude);
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  // Anatomically-scaled base radius; mobile gets larger hit targets,
  // training difficulty scales via sizeMultiplier.
  const markerSize = useMemo(() => {
    const baseRadius = getVitalPointMarkerRadius(vitalPoint.severity, {
      physicalAttributes,
    });
    return computeMarkerSize(baseRadius, isMobile, sizeMultiplier);
  }, [vitalPoint.severity, physicalAttributes, isMobile, sizeMultiplier]);

  const targetScale = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  const attachment = useMemo(
    () =>
      getVitalPointAttachment(vitalPoint, {
        physicalAttributes: rigContext?.physicalAttributes ?? physicalAttributes,
        archetype: rigContext?.archetype,
      }),
    [rigContext, vitalPoint, physicalAttributes],
  );

  useFrame((state) => {
    if (!meshRef.current) return;

    if (isSelected || hovered) {
      const pulse = computePulseScale(
        state.clock.elapsedTime,
        activePulseFrequency,
        activePulseAmplitude,
      );
      meshRef.current.scale?.setScalar(pulse);
    } else {
      targetScale.set(1, 1, 1);
      meshRef.current.scale?.lerp(targetScale, 0.1);
    }
  });

  const color = useMemo(
    () => getSeverityColor(vitalPoint.severity),
    [vitalPoint.severity]
  );

  const markerMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: isSelected ? KOREAN_COLORS.ACCENT_GOLD : color,
        emissive: isSelected ? KOREAN_COLORS.ACCENT_GOLD : color,
        emissiveIntensity: isSelected || hovered ? maxEmissiveIntensity : 2.0,
        metalness: 0.9, // Increased metalness for more reflective appearance (was 0.8)
        roughness: 0.1, // Reduced roughness for stronger reflections (was 0.2)
        clearcoat: 1.0,
        clearcoatRoughness: 0.05, // Reduced for sharper clearcoat (was 0.1)
        transparent: true,
        opacity: isTraining ? 0.9 : 0.6,
        transmission: 0.1, // Slight transmission for glass-like effect
        thickness: 0.2,
        ior: 2.4, // High IOR for gem-like appearance
        sheen: 0.3, // Increased sheen
        sheenRoughness: 0.1,
      }),
    [isSelected, hovered, color, maxEmissiveIntensity, isTraining]
  );

  useEffect(() => {
    return () => {
      markerMaterial.dispose();
    };
  }, [markerMaterial]);

  const [screenWidth, setScreenWidth] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth
      : UI_DIMENSIONS.DEFAULT_SCREEN_WIDTH
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleResize = () => {
      setScreenWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const tooltipDistanceFactor = useMemo(() => {
    return calculateDistanceFactor(screenWidth, "text", isMobile);
  }, [screenWidth, isMobile]);

  const tooltipOverlayStyle = useMemo(() => {
    return applyHtmlOverlayStyles(
      "tooltip",
      false,
      tooltipDistanceFactor,
      true,
      false
    );
  }, [tooltipDistanceFactor]);

  const handleClick = useCallback(() => {
    if (isTraining && onHit) {
      onHit(vitalPoint.id);
    }
  }, [isTraining, onHit, vitalPoint.id]);

  const initialPosition: readonly [number, number, number] =
    position3D ?? attachment.desired;

  return (
    <BoneAttachedGroup
      attachment={attachment}
      skeleton={rigContext?.skeleton ?? null}
      rig={rigContext?.rig ?? null}
      fallbackPosition={initialPosition}
      name={`vital-point-attachment-${vitalPoint.id}`}
    >
      {/* Hit target sphere
          Note: Three.js 3D objects lack standard DOM accessibility (aria-label, role, etc.).
          For accessible alternatives, see keyboard shortcuts documented in the UI and
          consider future enhancements for screen reader support via Html overlays. */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        name={`vital-point-marker-${vitalPoint.id}`}
      >
        <sphereGeometry args={[markerSize, 16, 16]} />
        <primitive object={markerMaterial} attach="material" />
      </mesh>

      {/* Ring indicator for selected marker */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[markerSize * 1.2, markerSize * 1.5, 32]} />
          <meshBasicMaterial
            color={KOREAN_COLORS.ACCENT_GOLD}
            transparent
            opacity={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Hover tooltip with Korean-English labels */}
      {hovered && (
        <Html
          position={[0, markerSize + 0.2, 0]}
          center={tooltipOverlayStyle.center}
          distanceFactor={tooltipOverlayStyle.distanceFactor}
          occlude={tooltipOverlayStyle.occlude}
          style={{ pointerEvents: tooltipOverlayStyle.pointerEvents }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.9)",
              border: `2px solid ${isSelected ? "#ffd700" : "#00ffff"}`,
              borderRadius: "8px",
              padding: isMobile ? "6px 10px" : "8px 12px",
              fontFamily: FONT_FAMILY.KOREAN,
              whiteSpace: "nowrap",
              boxShadow: "0 0 15px rgba(0, 255, 255, 0.5)",
              transform: tooltipOverlayStyle.transform,
              zIndex: tooltipOverlayStyle.zIndex,
            }}
            data-testid={`vital-point-tooltip-${vitalPoint.id}`}
          >
            {/* Korean name */}
            <div
              style={{
                fontSize: isMobile ? "12px" : "14px",
                fontWeight: "bold",
                color: "#ffd700",
                marginBottom: "4px",
              }}
            >
              {vitalPoint.names.korean}
            </div>

            {/* English name */}
            <div
              style={{
                fontSize: isMobile ? "10px" : "11px",
                color: "#00ffff",
                marginBottom: "4px",
              }}
            >
              {vitalPoint.names.english}
            </div>

            {/* Romanized name */}
            <div
              style={{
                fontSize: isMobile ? "9px" : "10px",
                color: "#999999",
                fontStyle: "italic",
              }}
            >
              {vitalPoint.names.romanized}
            </div>

            {/* Severity indicator */}
            <div
              style={{
                fontSize: isMobile ? "9px" : "10px",
                color: `#${new THREE.Color(color).getHexString()}`,
                marginTop: "6px",
                borderTop: "1px solid rgba(255, 255, 255, 0.2)",
                paddingTop: "4px",
              }}
            >
              심각도 | {vitalPoint.severity}
            </div>
          </div>
        </Html>
      )}
    </BoneAttachedGroup>
  );
};

export default VitalPointMarker3D;
