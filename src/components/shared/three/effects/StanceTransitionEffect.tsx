/**
 * StanceTransitionEffect - Smooth visual transition between trigram stances
 *
 * Manages the visual transition when a player changes stance, providing:
 * - 0.5s smooth color fade between old and new stance colors
 * - Expanding energy ring effect
 * - Bilingual stance name display synchronized with the ring
 *
 * @module components/three/StanceTransitionEffect
 * @category 3D Components
 * @korean 자세전환효과
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { TrigramStance } from "../../../../types/common";
import { FONT_FAMILY } from "../../../../types/constants";
import { colorUtils } from "../../../../types/constants/colors";
import {
  getStanceColor,
  getStanceNames,
} from "../../../../utils/stanceHelpers";

/**
 * Props for StanceTransitionEffect component
 */
export interface StanceTransitionEffectProps {
  /** Previous stance (for color interpolation) */
  readonly fromStance: TrigramStance | null;
  /** New stance being transitioned to */
  readonly toStance: TrigramStance;
  /** Callback when transition completes */
  readonly onTransitionComplete?: () => void;
  /** Transition duration in seconds (default: 0.5) */
  readonly duration?: number;
  /** Show stance name overlay (default: true) */
  readonly showNameOverlay?: boolean;
}

/**
 * StanceTransitionEffect Component
 *
 * Provides smooth visual feedback during stance changes:
 * 1. Expanding energy ring effect from player center
 * 2. Color interpolation from old to new stance
 * 3. Bilingual stance name overlay for the duration of the transition
 *
 * Performance optimized:
 * - Single animation frame callback
 * - Auto-cleanup after transition completes
 * - Reuses Three.js materials and geometries
 *
 * @example
 * ```tsx
 * <StanceTransitionEffect
 *   fromStance={TrigramStance.GEON}
 *   toStance={TrigramStance.TAE}
 *   onTransitionComplete={() => console.log('Transition done')}
 *   duration={0.5}
 * />
 * ```
 */
export const StanceTransitionEffect: React.FC<StanceTransitionEffectProps> = ({
  fromStance,
  toStance,
  onTransitionComplete,
  duration = 0.5,
  showNameOverlay = true,
}) => {
  const ringRef = useRef<THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>>(null);
  const startTimeRef = useRef<number | null>(null);
  const finished = useRef(false);
  const [visible, setVisible] = useState(true);

  const fromColor = useMemo(
    () => (fromStance ? getStanceColor(fromStance) : getStanceColor(toStance)),
    [fromStance, toStance]
  );
  const toColor = useMemo(() => getStanceColor(toStance), [toStance]);
  const stanceNames = useMemo(() => getStanceNames(toStance), [toStance]);


  useLayoutEffect(() => {
    startTimeRef.current = null;
    finished.current = false;
    setVisible(true);
  }, [fromStance, toStance]);

  useFrame((state) => {
    const ring = ringRef.current;
    if (finished.current || !ring) return;

    startTimeRef.current ??= state.clock.elapsedTime;
    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    const progress = duration > 0 && Number.isFinite(duration)
      ? THREE.MathUtils.clamp(elapsed / duration, 0, 1)
      : 1;
    ring.material.color.setHex(colorUtils.blend(fromColor, toColor, progress));
    // Keep the flash near the changing fighter rather than spanning both guards.
    ring.scale.setScalar(0.45 + 0.8 * (1 - (1 - progress) ** 2));
    ring.material.opacity = 0.85 * (1 - THREE.MathUtils.smoothstep(progress, 0, 1));

    if (progress >= 1.0) {
      finished.current = true;
      setVisible(false);
      onTransitionComplete?.();
    }
  });

  if (!visible) return null;
  const toColorHex = `#${toColor.toString(16).padStart(6, "0")}`;

  return (
    <group name="stance-transition-effect">
      {/* Expanding energy ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        name="transition-ring"
      >
        <ringGeometry args={[0.91, 1.0, 48]} />
        <meshBasicMaterial
          color={fromColor}
          transparent
          opacity={1.0}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Stance name overlay (Korean + English) */}
      {showNameOverlay && (
        <Html
          position={[0, 2.0, 0]}
          center
          distanceFactor={10}
          style={{
            pointerEvents: "none",
            userSelect: "none",
          }}
          data-testid="stance-name-overlay"
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              padding: "8px 16px",
              backgroundColor: "rgba(0, 0, 0, 0.7)",
              borderRadius: "8px",
              border: `2px solid ${toColorHex}`,
              boxShadow: `0 0 20px ${toColorHex}`,
              animation: `fadeInOut ${duration}s ease-in-out`,
            }}
          >
            {/* Korean name */}
            <div
              style={{
                fontSize: "24px",
                fontFamily: FONT_FAMILY.KOREAN,
                color: toColorHex,
                fontWeight: "bold",
                textShadow: `0 0 10px ${toColorHex}`,
              }}
            >
              {stanceNames.korean}
            </div>

            {/* English name */}
            <div
              style={{
                fontSize: "14px",
                fontFamily: FONT_FAMILY.KOREAN,
                color: toColorHex,
                fontWeight: "normal",
                opacity: 0.8,
              }}
            >
              {stanceNames.english}
            </div>
          </div>

          {/* CSS animation */}
          <style>
            {`
              @keyframes fadeInOut {
                0% { opacity: 0; transform: translateY(10px); }
                20% { opacity: 1; transform: translateY(0); }
                80% { opacity: 1; transform: translateY(0); }
                100% { opacity: 0; transform: translateY(-10px); }
              }
            `}
          </style>
        </Html>
      )}
    </group>
  );
};

export default StanceTransitionEffect;
