/**
 * Eight-trigram inlay (팔괘진) in the center of the fight area.
 *
 * All 36 bars are one instanced draw call. The trigram of the player's current
 * stance lights up, while a segmented energy ring carries its color and makes
 * the floor read as an active combat interface.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 바닥팔괘진
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { TRIGRAM_DATA } from "../../../../../systems/trigram/types";
import type { TrigramStance } from "../../../../../types/common";
import { KOREAN_COLORS } from "../../../../../types/constants/colors";
import {
  createRingsGeometry,
  createSegmentedRingGeometry,
  createTaegeukGeometry,
} from "./rooftopGeometry";
import { BAR_THICKNESS_RATIO, getTrigramBars } from "./trigramFloorLayout";

export interface TrigramFloor3DProps {
  readonly radius: number;
  /** Stance whose trigram is highlighted */
  readonly activeStance?: TrigramStance;
  /** Archetype accent used when no stance is active. */
  readonly accentColor?: number;
  /** Freeze the energy-ring animation for reduced-motion players and weak GPUs. */
  readonly reducedMotion?: boolean;
}

/** Heights stay below the fighters' contact shadows (0.012 m). */
const INLAY_HEIGHT = 0.006;
const IDLE_COLOR = new THREE.Color(KOREAN_COLORS.PRIMARY_CYAN).multiplyScalar(0.32);
const ACTIVE_COLOR = new THREE.Color(KOREAN_COLORS.ACCENT_GOLD).multiplyScalar(1.15);

export const TrigramFloor3D: React.FC<TrigramFloor3DProps> = ({
  radius,
  activeStance,
  accentColor = KOREAN_COLORS.ACCENT_GOLD,
  reducedMotion = false,
}) => {
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const energyRef = useRef<THREE.Mesh>(null);
  const energyMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const elapsed = useRef(0);
  const bars = useMemo(() => getTrigramBars(radius), [radius]);
  const activeColor = useMemo(() => {
    const stanceColor = activeStance ? TRIGRAM_DATA[activeStance]?.theme.primary : undefined;
    return new THREE.Color(stanceColor ?? accentColor);
  }, [accentColor, activeStance]);
  const geometry = useMemo(() => ({
    rings: createRingsGeometry([radius * 0.8, radius * 1.17, radius * 1.21], radius * 0.012),
    energy: createSegmentedRingGeometry(radius * 1.28, radius * 0.018),
    taegeuk: createTaegeukGeometry(radius * 0.26, KOREAN_COLORS.KOREAN_RED, KOREAN_COLORS.KOREAN_BLUE),
  }), [radius]);

  useEffect(() => () => {
    for (const item of Object.values(geometry)) item.dispose();
  }, [geometry]);

  useLayoutEffect(() => {
    const mesh = barsRef.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    bars.forEach((bar, index) => {
      transform.position.set(bar.x, INLAY_HEIGHT, bar.z);
      transform.rotation.set(0, bar.rotationY, 0);
      transform.scale.set(bar.length, 1, radius * BAR_THICKNESS_RATIO);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [bars, radius]);

  useLayoutEffect(() => {
    const mesh = barsRef.current;
    if (!mesh) return;
    bars.forEach((bar, index) => {
      mesh.setColorAt(index, bar.stance === activeStance ? ACTIVE_COLOR : IDLE_COLOR);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bars, activeStance]);

  useFrame((_, delta) => {
    const mesh = energyRef.current;
    const material = energyMaterialRef.current;
    if (!mesh || !material) return;
    if (reducedMotion) {
      mesh.rotation.y = 0;
      material.opacity = 0.42;
      return;
    }
    elapsed.current += Math.min(delta, 0.1);
    mesh.rotation.y = elapsed.current * 0.42;
    material.opacity = 0.34 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed.current * 2.4));
  });

  return (
    <group name="trigram-floor">
      <instancedMesh ref={barsRef} name="trigram-bars" args={[undefined, undefined, bars.length]}>
        <boxGeometry args={[1, 0.002, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh name="trigram-rings" geometry={geometry.rings} position-y={INLAY_HEIGHT}>
        <meshBasicMaterial color={activeColor} transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh
        ref={energyRef}
        name="trigram-energy-ring"
        geometry={geometry.energy}
        position-y={INLAY_HEIGHT + 0.001}
      >
        <meshBasicMaterial
          ref={energyMaterialRef}
          color={activeColor}
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh name="taegeuk" geometry={geometry.taegeuk} position-y={INLAY_HEIGHT}>
        <meshBasicMaterial vertexColors transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
};
