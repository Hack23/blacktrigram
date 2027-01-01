/**
 * Air-traffic lights drifting between the towers behind the arena.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 도심비행체불빛
 */

import { useFrame } from "@react-three/fiber";
import React, { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../../types/constants/colors";

export interface SkyTraffic3DProps {
  readonly count: number;
  /** Hold the lights still for players who prefer reduced motion */
  readonly paused?: boolean;
  /** Archetype colors for outgoing and returning traffic. */
  readonly primaryColor?: number;
  readonly accentColor?: number;
}

const LANE_LENGTH = 130;
const GOLDEN_RATIO = 0.618034;

/** Deterministic lane for one light: neighbors never bunch up or overlap. */
function getLane(index: number) {
  const spread = (index * GOLDEN_RATIO) % 1;
  const direction = index % 2 === 0 ? 1 : -1;
  return {
    y: -5 + spread * 11,
    z: -42 - ((index * 7) % 30),
    speed: direction * (2.4 + spread * 3.2),
    phase: spread * LANE_LENGTH,
  };
}

export const SkyTraffic3D: React.FC<SkyTraffic3DProps> = ({
  count,
  paused = false,
  primaryColor = KOREAN_COLORS.ACCENT_GOLD,
  accentColor = KOREAN_COLORS.PRIMARY_RED,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const elapsed = useRef(0);
  const lanes = useMemo(() => Array.from({ length: count }, (_, index) => getLane(index)), [count]);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(
    lanes.flatMap(({ speed }) =>
      new THREE.Color(speed > 0 ? primaryColor : accentColor).toArray()),
  ), 3), [accentColor, lanes, primaryColor]);

  const place = useCallback((time: number) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    lanes.forEach(({ y, z, speed, phase }, index) => {
      const travelled = THREE.MathUtils.euclideanModulo(phase + time * speed, LANE_LENGTH);
      transform.position.set(travelled - LANE_LENGTH / 2, y, z);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [lanes, transform]);

  // Place the first frame immediately, including when paused or when the
  // quality tier changes the instance count. A paused traffic system then
  // resumes from its current position instead of jumping to the clock.
  useLayoutEffect(() => {
    elapsed.current = 0;
    place(0);
  }, [place]);

  useFrame((_, delta) => {
    if (paused) return;
    elapsed.current += Math.min(delta, 0.1);
    place(elapsed.current);
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="sky-traffic"
      args={[undefined, undefined, count]}
      instanceColor={colors}
      frustumCulled={false}
    >
      <boxGeometry args={[0.7, 0.07, 0.07]} />
      <meshBasicMaterial
        toneMapped={false}
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
};
