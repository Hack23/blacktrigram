/**
 * VitalPointMarkers3D - 3D vital point visualization
 *
 * Renders anatomical vital points (급소) in 3D space around character models
 * with placement derived from each fighter's physical attributes
 * (height, shoulder width, weight) via {@link getVitalPointBodyPosition}.
 *
 * Visual style: compact glowing core + thin severity ring, severity heat
 * colors (green -> cyan -> gold -> orange -> red), gentle breathing pulse.
 *
 * Note: Displays points from KOREAN_VITAL_POINTS data (70 points).
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import {
  getLiveVitalPointPosition,
  getVitalPointAttachment,
  getVitalPointBodyPosition,
  getVitalPointMarkerRadius,
  getVitalPointSeverityColor,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import type { VitalPointAttachment } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { useSkeletalRigContext } from "../models/SkeletalRigContext";
import type { SkeletalRig } from "../../../../types/skeletal";
import { VitalPoint } from "../../../../systems/vitalpoint/types";
import type { PhysicalAttributes } from "../../../../types/common";
import { VitalPointSeverity } from "../../../../types/common";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";

/**
 * Body region filter options
 */
export type BodyRegionFilter = "all" | "head" | "torso" | "arms" | "legs";

/**
 * Props for the VitalPointMarkers3D component.
 * Controls visibility and interaction with anatomical targeting points.
 */
export interface VitalPointMarkers3DProps {
  /** 3D world position of the character [x, y, z]. Defaults to [0, 0, 0] */
  readonly position?: [number, number, number];
  /** Whether markers are visible. Defaults to true */
  readonly visible?: boolean;
  /** Selected vital point ID for highlighting */
  readonly selectedPoint?: string | null;
  /** Callback when a vital point is clicked */
  readonly onPointClick?: (vitalPointId: string) => void;
  /** Callback when a vital point is hovered */
  readonly onPointHover?: (vitalPointId: string | null) => void;
  /** Filter points by severity level */
  readonly severityFilter?: VitalPointSeverity[];
  /** Filter points by body region */
  readonly regionFilter?: BodyRegionFilter;
  /** Search query to filter points by name */
  readonly searchQuery?: string;
  /** Whether to show point labels with Korean names */
  readonly showLabels?: boolean;
  /** Scale multiplier for marker size. Defaults to 1.0 */
  readonly scale?: number;
  /** Whether to enable pulsing animation. Defaults to true */
  readonly animated?: boolean;
  /**
   * Fighter build used to align markers with the body.
   * Scales height, shoulder width and torso depth per archetype.
   */
  readonly physicalAttributes?: PhysicalAttributes;
}

const LABEL_STYLES = {
  padding: "4px 8px",
  borderRadius: "4px",
  fontSize: "10px",
  subtextSize: "8px",
  subtextOpacity: 0.8,
  borderWidth: "1px",
} as const;

/**
 * Convert color number to RGBA hex string
 * @param color - Color as number (e.g., 0xFF0000)
 * @param alpha - Alpha channel as hex string (e.g., "dd" for semi-transparent)
 * @returns RGBA hex string (e.g., "#ff0000dd")
 */
const colorToRgbaHex = (color: number, alpha: string = "ff"): string => {
  return `#${color.toString(16).padStart(6, "0")}${alpha}`;
};

/**
 * Individual Vital Point Marker Component
 */
interface VitalPointMarkerProps {
  readonly vitalPoint: VitalPoint;
  readonly position3D: [number, number, number];
  /** Live rig to track when bone-attached; null = static bind pose. */
  readonly rig?: SkeletalRig | null;
  /** Bone attachment (anchor bone + bone-local offset) for live tracking. */
  readonly attachment?: VitalPointAttachment | null;
  readonly selected: boolean;
  readonly hovered: boolean;
  readonly showLabel: boolean;
  readonly scale: number;
  readonly animated: boolean;
  readonly physicalAttributes?: PhysicalAttributes;
  readonly onHover: (hovered: boolean) => void;
  readonly onClick: () => void;
}

const VitalPointMarker: React.FC<VitalPointMarkerProps> = ({
  vitalPoint,
  position3D,
  rig,
  attachment,
  selected,
  hovered,
  showLabel,
  scale,
  animated,
  physicalAttributes,
  onHover,
  onClick,
}) => {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const livePosRef = useRef(new THREE.Vector3());

  useFrame((state) => {
    // Bone tracking runs every frame (independent of the pulse animation)
    // so the marker rides its anchor bone through the rendered pose.
    if (rig && attachment && groupRef.current) {
      const live = getLiveVitalPointPosition(attachment, rig, livePosRef.current);
      groupRef.current.position.set(live.x, live.y, live.z);
    }
    if (!animated && !selected && !hovered) return;

    // Gentle breathing pulse around 1.0 — never compounds with `scale`
    // (marker radius already includes the scale multiplier).
    const isHot = selected || hovered;
    const isUrgent =
      vitalPoint.severity === VitalPointSeverity.LETHAL ||
      vitalPoint.severity === VitalPointSeverity.CRITICAL;
    const amplitude = isHot ? 0.14 : isUrgent ? 0.07 : 0.04;
    const speed = isHot ? 5.5 : isUrgent ? 3.2 : 2.1;
    const pulse =
      1 + Math.sin(state.clock.elapsedTime * speed) * amplitude;

    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
    }

    if (ringRef.current && isHot) {
      ringRef.current.rotation.z += 0.04;
    }
  });

  const color = useMemo(() => {
    if (selected) return KOREAN_COLORS.ACCENT_GOLD;
    if (hovered) return KOREAN_COLORS.PRIMARY_CYAN;
    return getVitalPointSeverityColor(vitalPoint.severity);
  }, [selected, hovered, vitalPoint.severity]);

  const markerSize = useMemo(
    () =>
      getVitalPointMarkerRadius(vitalPoint.severity, {
        scale,
        physicalAttributes,
      }),
    [vitalPoint.severity, scale, physicalAttributes],
  );

  const isHot = selected || hovered;

  return (
    <group position={position3D}>
      {/* Compact glowing core */}
      <mesh
        ref={coreRef}
        onPointerOver={() => onHover(true)}
        onPointerOut={() => onHover(false)}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <sphereGeometry args={[markerSize, 12, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isHot ? 1.2 : 0.55}
          transparent
          opacity={isHot ? 1.0 : 0.9}
        />
      </mesh>

      {/* Thin targeting ring — always visible, spins when hot */}
      <mesh
        ref={ringRef}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
      >
        <ringGeometry
          args={[markerSize * 1.45, markerSize * 1.7, 24]}
        />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isHot ? 0.85 : 0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Label overlay */}
      {showLabel && isHot && (
        <Html
          position={[0, markerSize * 2.4, 0]}
          center
          distanceFactor={5}
          style={{
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          <div
            style={{
              background: colorToRgbaHex(color, "dd"),
              color: "#ffffff",
              padding: LABEL_STYLES.padding,
              borderRadius: LABEL_STYLES.borderRadius,
              fontSize: LABEL_STYLES.fontSize,
              fontFamily: FONT_FAMILY.KOREAN,
              whiteSpace: "nowrap",
              textAlign: "center",
              border: `${LABEL_STYLES.borderWidth} solid ${colorToRgbaHex(
                color
              )}`,
            }}
          >
            <div>{vitalPoint.names.korean}</div>
            <div
              style={{
                fontSize: LABEL_STYLES.subtextSize,
                opacity: LABEL_STYLES.subtextOpacity,
              }}
            >
              {vitalPoint.names.english}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * VitalPointMarkers3D Component
 * Renders all vital points as 3D markers around a character
 */
export const VitalPointMarkers3D: React.FC<VitalPointMarkers3DProps> = ({
  position = [0, 0, 0],
  visible = true,
  selectedPoint = null,
  onPointClick,
  onPointHover,
  severityFilter,
  regionFilter = "all",
  searchQuery = "",
  showLabels = true,
  scale = 1.0,
  animated = true,
  physicalAttributes,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<string | null>(null);
  // Inside a SkeletalPlayer3D the live rig drives bone-attached tracking;
  // `position`/`physicalAttributes` props only apply to the static fallback.
  const rigContext = useSkeletalRigContext();

  const visiblePoints = useMemo(() => {
    let points = [...KOREAN_VITAL_POINTS];

    if (severityFilter && severityFilter.length > 0) {
      points = points.filter((vp) => severityFilter.includes(vp.severity));
    }

    if (regionFilter !== "all") {
      if (regionFilter === "arms") {
        points = points.filter(
          (vp) =>
            vp.id.startsWith("arm_left_") || vp.id.startsWith("arm_right_")
        );
      } else if (regionFilter === "legs") {
        points = points.filter(
          (vp) =>
            vp.id.startsWith("leg_left_") || vp.id.startsWith("leg_right_")
        );
      } else {
        const prefix = `${regionFilter}_`;
        points = points.filter((vp) => vp.id.startsWith(prefix));
      }
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      points = points.filter(
        (vp) =>
          vp.names.korean.toLowerCase().includes(query) ||
          vp.names.english.toLowerCase().includes(query) ||
          vp.names.romanized.toLowerCase().includes(query) ||
          vp.id.toLowerCase().includes(query)
      );
    }

    return points;
  }, [severityFilter, regionFilter, searchQuery]);

  const handlePointHover = (vitalPointId: string, hovered: boolean) => {
    const newHovered = hovered ? vitalPointId : null;
    setHoveredPoint(newHovered);
    onPointHover?.(newHovered);
  };

  const handlePointClick = (vitalPointId: string) => {
    onPointClick?.(vitalPointId);
  };

  if (!visible) return null;

  return (
    <group position={rigContext ? [0, 0, 0] : position}>
      {visiblePoints.map((vitalPoint) => {
        const attachment = rigContext
          ? getVitalPointAttachment(vitalPoint, {
              physicalAttributes: rigContext.physicalAttributes,
            })
          : null;
        const position3D: [number, number, number] = attachment
          ? [...attachment.desired]
          : getVitalPointBodyPosition(vitalPoint.id, vitalPoint.position, {
              physicalAttributes,
            });

        return (
          <VitalPointMarker
            key={vitalPoint.id}
            vitalPoint={vitalPoint}
            position3D={position3D}
            rig={rigContext?.rig ?? null}
            attachment={attachment}
            selected={selectedPoint === vitalPoint.id}
            hovered={hoveredPoint === vitalPoint.id}
            showLabel={showLabels}
            scale={scale}
            animated={animated}
            physicalAttributes={physicalAttributes}
            onHover={(hovered) => handlePointHover(vitalPoint.id, hovered)}
            onClick={() => handlePointClick(vitalPoint.id)}
          />
        );
      })}
    </group>
  );
};

export default VitalPointMarkers3D;
