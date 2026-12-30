/**
 * TrainingDummy3D - 3D training dummy with vital points
 *
 * Provides anatomically accurate training dummy using SkeletalPlayer3D
 * for Korean martial arts practice. Supports anatomy overlays and difficulty modes.
 *
 * Refactored to extend SkeletalPlayer3D for visual consistency with player characters.
 *
 * @module components/screens/training/TrainingDummy3D
 * @category 3D Components
 * @korean 훈련인형3D컴포넌트
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { getArchetypePhysicalAttributes } from "../../../../data/archetypePhysicalAttributes";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import { getVitalPointBodyPosition } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { VitalPoint } from "../../../../systems/vitalpoint/types";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { KOREAN_COLORS } from "../../../../types/constants";
import SkeletalPlayer3D from "../../../shared/three/models/SkeletalPlayer3D";
import VitalPointMarker3D from "./VitalPointMarker3D";

/**
 * Difficulty mode for training
 * @korean 난이도모드
 */
export type DifficultyMode = "easy" | "normal" | "hard";

/**
 * Props for TrainingDummy3D component
 * @korean 훈련인형3D속성
 */
export interface TrainingDummy3DProps {
  /** 3D world position of the dummy */
  readonly position: [number, number, number];
  /** Currently selected vital point for targeting */
  readonly selectedVitalPoint: string | null;
  /** Whether training is active */
  readonly isTraining: boolean;
  /** Current health of dummy (0-100) */
  readonly health?: number;
  /** Maximum health of dummy */
  readonly maxHealth?: number;
  /** Callback when vital point is hit */
  readonly onVitalPointHit?: (vitalPointId: string) => void;
  /** Callback when dummy is defeated */
  readonly onDefeated?: () => void;
  /** Difficulty mode (affects marker sizes) */
  readonly difficulty?: DifficultyMode;
  /** Number of vital points to display (3-70) */
  readonly vitalPointCount?: number;
  /** Whether on mobile device */
  readonly isMobile?: boolean;
  /** Archetype to display (affects body type and appearance) */
  readonly archetype?: PlayerArchetype;
  /** Show a translucent costume while an anatomy layer is active. */
  readonly anatomyActive?: boolean;
  /** Anatomy overlay strength in [0, 1]; also fades the costume x-ray. */
  readonly anatomyOpacity?: number;
  /** Current stance for the dummy */
  readonly stance?: TrigramStance;
  readonly opponentPosition?: readonly [number, number, number];
  /**
   * Extra overlays (e.g. the full VitalPointMarkers3D anatomy overlay)
   * rendered inside the dummy's SkeletalPlayer3D so they share its
   * transform and can bone-track via SkeletalRigContext.
   */
  readonly children?: React.ReactNode;
}

/**
 * Map a vital point to 3D position on the dummy.
 *
 * Placement uses the canonical bone-relative anatomy and the dummy archetype's
 * physical/costume build via {@link getVitalPointBodyPosition}. The sprite chart
 * coordinates remain only as legacy search/combat data.
 *
 * @param point - The vital point to place
 * @param archetype - Dummy archetype (determines body proportions)
 * @returns 3D coordinates [x, y, z] relative to dummy center
 * @korean 급소위치계산
 */
// eslint-disable-next-line react-refresh/only-export-components -- pure placement helper shared with tests
export const getVitalPointPosition = (
  point: VitalPoint,
  archetype: PlayerArchetype = PlayerArchetype.MUSA,
): [number, number, number] => {
  return getVitalPointBodyPosition(point.id, point.position, {
    physicalAttributes: getArchetypePhysicalAttributes(archetype),
    archetype,
  });
};

/**
 * Health bar component for training dummy
 *
 * Displays above the dummy with Korean cyberpunk styling.
 * @korean 훈련인형체력바
 */

const HEALTH_BAR_WIDTH = 1.2;
const HEALTH_BAR_HEIGHT = 0.1;

const DummyHealthBar: React.FC<{
  readonly health: number;
  readonly maxHealth: number;
  readonly position: [number, number, number];
}> = ({ health, maxHealth, position }) => {
  const healthPercent = Math.max(0, Math.min(100, (health / maxHealth) * 100));

  const bgGeometry = useMemo(
    () => new THREE.BoxGeometry(HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT, 0.02),
    [],
  );
  const healthGeometry = useMemo(
    () => new THREE.BoxGeometry(HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT, 0.02),
    [],
  );
  const borderGeometry = useMemo(
    () =>
      new THREE.BoxGeometry(
        HEALTH_BAR_WIDTH + 0.04,
        HEALTH_BAR_HEIGHT + 0.04,
        0.01,
      ),
    [],
  );

  const healthColor = useMemo(() => {
    if (healthPercent > 70) return KOREAN_COLORS.HEALTH_FULL;
    if (healthPercent > 40) return KOREAN_COLORS.HEALTH_MEDIUM;
    if (healthPercent > 20) return KOREAN_COLORS.HEALTH_LOW;
    return KOREAN_COLORS.HEALTH_CRITICAL;
  }, [healthPercent]);

  const healthScale: [number, number, number] = useMemo(
    () => [healthPercent / 100, 1, 1],
    [healthPercent],
  );

  useEffect(() => {
    return () => {
      bgGeometry.dispose();
      healthGeometry.dispose();
      borderGeometry.dispose();
    };
  }, [bgGeometry, healthGeometry, borderGeometry]);

  return (
    <group position={position} name="dummy-health-bar">
      {/* Background bar */}
      <mesh>
        <primitive object={bgGeometry} />
        <meshBasicMaterial
          color={KOREAN_COLORS.UI_BACKGROUND_DARK}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Health bar (scaled based on health, anchored to left edge) */}
      <mesh
        position={[
          -(HEALTH_BAR_WIDTH * (1 - healthPercent / 100)) / 2,
          0,
          0.01,
        ]}
        scale={healthScale}
      >
        <primitive object={healthGeometry} />
        <meshBasicMaterial color={healthColor} transparent opacity={0.9} />
      </mesh>

      {/* Border frame - outline using EdgesGeometry for crisp border */}
      <lineSegments>
        <edgesGeometry args={[borderGeometry]} />
        <lineBasicMaterial
          color={KOREAN_COLORS.PRIMARY_CYAN}
          transparent
          opacity={0.8}
        />
      </lineSegments>
    </group>
  );
};

/**
 * TrainingDummy3D Component
 *
 * Main training dummy using SkeletalPlayer3D for consistent visual appearance.
 * Displays vital points for martial arts practice with difficulty-based sizing.
 *
 * @example
 * ```tsx
 * <TrainingDummy3D
 *   position={[0, 0, 5]}
 *   selectedVitalPoint="temple"
 *   isTraining={true}
 *   health={75}
 *   difficulty="normal"
 *   onVitalPointHit={(id) => console.log(`Hit ${id}`)}
 * />
 * ```
 *
 * @korean 훈련인형3D컴포넌트
 */
export const TrainingDummy3D: React.FC<TrainingDummy3DProps> = ({
  position,
  selectedVitalPoint,
  isTraining,
  health = 100,
  maxHealth = 100,
  onVitalPointHit,
  onDefeated,
  difficulty = "normal",
  vitalPointCount = 12,
  isMobile = false,
  archetype = PlayerArchetype.MUSA,
  anatomyActive = false,
  anatomyOpacity = 0.6,
  stance = TrigramStance.GEON,
  opponentPosition,
  children,
}) => {
  const [isStunned, setIsStunned] = useState(false);

  const vitalPoints = useMemo(
    () =>
      KOREAN_VITAL_POINTS.slice(
        0,
        Math.min(vitalPointCount, KOREAN_VITAL_POINTS.length),
      ),
    [vitalPointCount],
  );

  const sizeMultiplier = useMemo(() => {
    switch (difficulty) {
      case "easy":
        return 1.5; // Larger targets
      case "normal":
        return 1.0; // Standard size
      case "hard":
        return 0.7; // Smaller targets
      default:
        return 1.0;
    }
  }, [difficulty]);

  const prevHealthRef = useRef(health);
  const [impactKey, setImpactKey] = useState(0);

  const onDefeatedRef = useRef(onDefeated);
  useEffect(() => {
    onDefeatedRef.current = onDefeated;
  }, [onDefeated]);

  useEffect(() => {
    const previousHealth = prevHealthRef.current;
    prevHealthRef.current = health;
    if (previousHealth > 0 && health <= 0) {
      onDefeatedRef.current?.();
    }

    if (health < previousHealth) {
      setImpactKey((key) => key + 1);
      setIsStunned(true);
      const timer = setTimeout(() => setIsStunned(false), 500);
      return () => clearTimeout(timer);
    }

    setIsStunned(false);
    return undefined;
  }, [health]);

  const handlePointHit = useCallback(
    (pointId: string) => {
      onVitalPointHit?.(pointId);
    },
    [onVitalPointHit],
  );

  return (
    <group position={position} name="training-dummy-3d">
      {/* SkeletalPlayer3D as the base character model */}
      <SkeletalPlayer3D
        playerId="training-dummy"
        archetype={archetype}
        anatomyActive={anatomyActive}
        anatomyOpacity={anatomyOpacity}
        stance={stance}
        position={[0, 0, 0]}
        rotation={opponentPosition ? Math.atan2(opponentPosition[0] - position[0], opponentPosition[2] - position[2]) : -Math.PI / 2}
        health={health}
        maxHealth={maxHealth}
        stamina={100}
        ki={50}
        balance="READY"
        pain={0}
        consciousness={100}
        isMobile={isMobile}
        currentAnimation={health <= 0 ? "ground_supine" : isStunned ? "hit" : "idle"}
        playbackKey={impactKey}
        isBlocking={false}
        isStunned={isStunned}
        showDetails={false}
        showStanceIndicator={false}
      >
        {/* Vital point markers live inside the fighter so they bone-track
            the rendered pose via SkeletalRigContext; position3D is the
            static fallback for contexts without a rig. */}
        {vitalPoints.map((point) => (
          <VitalPointMarker3D
            key={point.id}
            vitalPoint={point}
            isSelected={point.id === selectedVitalPoint}
            isTraining={isTraining}
            isMobile={isMobile}
            onHit={handlePointHit}
            sizeMultiplier={sizeMultiplier}
            physicalAttributes={getArchetypePhysicalAttributes(archetype)}
            position3D={getVitalPointPosition(point, archetype)}
          />
        ))}

        {/* Caller overlays (full anatomy/vital overlay) */}
        {children}
      </SkeletalPlayer3D>

      {/* Health bar above dummy */}
      {isTraining && (
        <DummyHealthBar
          health={health}
          maxHealth={maxHealth}
          position={[0, 2.3, 0]}
        />
      )}

    </group>
  );
};

export default TrainingDummy3D;
