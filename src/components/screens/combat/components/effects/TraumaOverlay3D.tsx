/**
 * TraumaOverlay3D - Bone fracture markers and warning
 *
 * Bruises and cuts are painted onto the fighter itself (`fighterInjuries`), so
 * they follow the pose. Only fractures, which are not visible on the outside,
 * get a marker here, at less than 30% health.
 *
 * @module components/combat/TraumaOverlay3D
 * @category Combat Effects
 * @korean 외상오버레이3D
 */

import { Html } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS, FONT_FAMILY } from "../../../../../types/constants";
import { hexToRgbaString } from "../../../../../utils/colorUtils";
import { InjuryType, Injury } from "../../../../../types/injury";

/**
 * Props for TraumaOverlay3D component
 */
export interface TraumaOverlay3DProps {
  /** Character ID for injury tracking */
  readonly playerId: string;
  /** Current health (0-100) */
  readonly health: number;
  /** Active injuries to visualize */
  readonly injuries: readonly Injury[];
  /** Character position in world space */
  readonly characterPosition: [number, number, number];
  /** Smaller warning text */
  readonly isMobile?: boolean;
  /** Whether to show fracture indicators */
  readonly showFractures?: boolean;
}

export { InjuryType };
export type { Injury };

const FRACTURE_COLOR = KOREAN_COLORS.ACCENT_GOLD;

/** Gold ring and cross at the broken bone. */
const FractureMarker: React.FC<{
  injury: Injury;
  characterPosition: [number, number, number];
}> = ({ injury, characterPosition }) => {
  const position = injury.position.map((value, axis) => value + characterPosition[axis]) as [number, number, number];
  const size = 0.1 + injury.severity * 0.3;
  const bar = <boxGeometry args={[size * 2, 0.02, 0.02]} />;
  const gold = <meshBasicMaterial color={FRACTURE_COLOR} transparent opacity={0.8} />;
  return (
    <group position={position} data-testid={`injury-${injury.id}`}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size * 0.8, size, 16]} />
        <meshBasicMaterial color={FRACTURE_COLOR} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh>{bar}{gold}</mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>{bar}{gold}</mesh>
    </group>
  );
};

/**
 * FractureWarning - Html overlay warning for critical bone damage
 * 
 * Rendered as a styled Html overlay with Korean/English text and alert semantics.
 */
const FractureWarning: React.FC<{
  health: number;
  isMobile: boolean;
}> = ({ health, isMobile }) => {
  const warningOpacity = useMemo(() => {
    const rawOpacity = 0.5 + (30 - health) / 60; // 0.5 at 30% health, 1.0 at 0% health
    return Math.min(1, Math.max(0, rawOpacity));
  }, [health]);

  if (health >= 30) return null;

  return (
    <Html center position={[0, 2.5, 0]}>
      <div
        style={{
          padding: isMobile ? "8px 12px" : "10px 16px",
          backgroundColor: hexToRgbaString(FRACTURE_COLOR, warningOpacity * 0.3),
          border: `2px solid ${hexToRgbaString(FRACTURE_COLOR, 1)}`,
          borderRadius: "6px",
          fontSize: isMobile ? "12px" : "14px",
          color: hexToRgbaString(FRACTURE_COLOR, 1),
          fontWeight: "bold",
          textShadow: "0 0 4px rgba(0,0,0,0.8)",
          animation: "fracturePulse 1s ease-in-out infinite",
          fontFamily: FONT_FAMILY.KOREAN,
        }}
        data-testid="fracture-warning"
        role="alert"
        aria-live="assertive"
      >
        ⚠️ 골절위험 | Bone Fracture Risk
      </div>
      <style>
        {`
          @keyframes fracturePulse {
            0%, 100% { opacity: 0.7; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.05); }
          }
        `}
      </style>
    </Html>
  );
};

/** Shows the fractures of one fighter once health is critical. */
export const TraumaOverlay3D: React.FC<TraumaOverlay3DProps> = ({
  playerId,
  health,
  injuries,
  characterPosition,
  isMobile = false,
  showFractures = true,
}) => {
  const fractures = useMemo(
    () => injuries.filter((injury) =>
      injury.type === InjuryType.FRACTURE &&
      (injury.playerId === undefined || injury.playerId === playerId)),
    [injuries, playerId],
  );
  const isCritical = showFractures && health < 30 && fractures.length > 0;

  return (
    <group data-testid={`trauma-overlay-${playerId}`}>
      {isCritical && fractures.map((injury) => (
        <FractureMarker key={injury.id} injury={injury} characterPosition={characterPosition} />
      ))}
      {isCritical && <FractureWarning health={health} isMobile={isMobile} />}
    </group>
  );
};

export default TraumaOverlay3D;
