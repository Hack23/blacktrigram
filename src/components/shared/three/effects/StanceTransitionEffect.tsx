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
import { hexColorToCSS } from "../../../../utils/colorUtils";
import {
  getStanceColor,
  getStanceNames,
} from "../../../../utils/stanceHelpers";

/**
 * Props for StanceTransitionEffect component
 */
/**
 * Transition progress in [0, 1] from elapsed/duration.
 *
 * A non-positive or non-finite duration completes immediately (progress 1)
 * rather than dividing by zero and leaving the ring visible forever; a
 * negative elapsed (clock skew) clamps to 0; a non-finite elapsed also
 * completes, so a broken clock cannot strand the effect on screen.
 */
export function computeTransitionProgress(
  elapsedSeconds: number,
  durationSeconds: number,
): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 1;
  if (!Number.isFinite(elapsedSeconds)) return 1;
  return THREE.MathUtils.clamp(elapsedSeconds / durationSeconds, 0, 1);
}

/** Sanitize a progress value into [0, 1]; non-finite counts as complete. */
function sanitizeProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 1;
  return THREE.MathUtils.clamp(progress, 0, 1);
}

/** Expanding ring scale: 0.45 at rest, easing out to 1.25 at completion. */
export function computeRingScale(progress: number): number {
  const p = sanitizeProgress(progress);
  return 0.45 + 0.8 * (1 - (1 - p) ** 2);
}

/** Ring opacity: 0.85 fading smoothly to 0 as the transition completes. */
export function computeRingOpacity(progress: number): number {
  const p = sanitizeProgress(progress);
  return 0.85 * (1 - THREE.MathUtils.smoothstep(p, 0, 1));
}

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
    const progress = computeTransitionProgress(elapsed, duration);
    ring.material.color.setHex(colorUtils.blend(fromColor, toColor, progress));
    // Keep the flash near the changing fighter rather than spanning both guards.
    ring.scale.setScalar(computeRingScale(progress));
    ring.material.opacity = computeRingOpacity(progress);

    if (progress >= 1.0) {
      finished.current = true;
      setVisible(false);
      onTransitionComplete?.();
    }
  });

  if (!visible) return null;
  const toColorHex = hexColorToCSS(toColor);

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
