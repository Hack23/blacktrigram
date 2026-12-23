/**
 * AtmosphericParticles3D - night rain over the arena.
 *
 * Streaks fall in the vertex shader: the buffers are uploaded once and the CPU
 * only advances a single time uniform per frame.
 *
 * @korean 야간빗줄기
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import { createRainGeometry, createRainMaterial, RAIN_HEIGHT } from "./rooftop/rain";

export interface AtmosphericParticles3DProps {
  /** Number of rain streaks. Defaults to 500 */
  readonly count?: number;
  /** Width and depth of the rain volume in meters. Defaults to 26 */
  readonly spread?: number;
  /** Fall speed in meters per second. Defaults to 11 */
  readonly speed?: number;
}

export const AtmosphericParticles3D: React.FC<AtmosphericParticles3DProps> = ({
  count = 500,
  spread = 26,
  speed = 11,
}) => {
  const geometry = useMemo(() => createRainGeometry(count, spread), [count, spread]);
  const material = useMemo(() => createRainMaterial(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const rainRef = useRef<THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);

  useFrame(({ clock }) => {
    if (!rainRef.current) return;
    // Wrapping keeps the uniform small, so mobile GPUs do not lose precision.
    rainRef.current.material.uniforms.uFall.value = (clock.elapsedTime * speed) % RAIN_HEIGHT;
  });

  return (
    <lineSegments ref={rainRef} name="rain" geometry={geometry} material={material} frustumCulled={false} />
  );
};

export default AtmosphericParticles3D;
