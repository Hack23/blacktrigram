/**
 * Air-traffic lights drifting between the towers behind the arena.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 도심비행체불빛
 */

import { useFrame } from "@react-three/fiber";
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../../types/constants/colors";

export interface SkyTraffic3DProps {
  readonly count: number;
  /** Hold the lights still for players who prefer reduced motion */
  readonly paused?: boolean;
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

export const SkyTraffic3D: React.FC<SkyTraffic3DProps> = ({ count, paused = false }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const isPlaced = useRef(false);
  const lanes = useMemo(() => Array.from({ length: count }, (_, index) => getLane(index)), [count]);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(
    lanes.flatMap(({ speed }) =>
      new THREE.Color(speed > 0 ? KOREAN_COLORS.ACCENT_GOLD : KOREAN_COLORS.PRIMARY_RED).toArray()),
  ), 3), [lanes]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || (paused && isPlaced.current)) return;
    const time = paused ? 0 : clock.elapsedTime;
    lanes.forEach(({ y, z, speed, phase }, index) => {
      const travelled = THREE.MathUtils.euclideanModulo(phase + time * speed, LANE_LENGTH);
      transform.position.set(travelled - LANE_LENGTH / 2, y, z);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    isPlaced.current = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="sky-traffic"
      args={[undefined, undefined, count]}
      instanceColor={colors}
      frustumCulled={false}
    >
      <boxGeometry args={[0.55, 0.07, 0.07]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};
