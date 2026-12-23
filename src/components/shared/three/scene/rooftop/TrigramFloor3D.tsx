/**
 * Eight-trigram inlay (팔괘진) in the center of the fight area.
 *
 * All 36 bars are one instanced draw call. The trigram of the player's current
 * stance lights up in gold, so the floor doubles as a stance display.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 바닥팔괘진
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { TrigramStance } from "../../../../../types/common";
import { KOREAN_COLORS } from "../../../../../types/constants/colors";
import { createRingsGeometry, createTaegeukGeometry } from "./rooftopGeometry";
import { BAR_THICKNESS_RATIO, getTrigramBars } from "./trigramFloorLayout";

export interface TrigramFloor3DProps {
  readonly radius: number;
  /** Stance whose trigram is highlighted */
  readonly activeStance?: TrigramStance;
}

/** Heights stay below the fighters' contact shadows (0.012 m). */
const INLAY_HEIGHT = 0.006;
const IDLE_COLOR = new THREE.Color(KOREAN_COLORS.PRIMARY_CYAN).multiplyScalar(0.32);
const ACTIVE_COLOR = new THREE.Color(KOREAN_COLORS.ACCENT_GOLD).multiplyScalar(1.15);

export const TrigramFloor3D: React.FC<TrigramFloor3DProps> = ({ radius, activeStance }) => {
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const bars = useMemo(() => getTrigramBars(radius), [radius]);
  const geometry = useMemo(() => ({
    rings: createRingsGeometry([radius * 0.8, radius * 1.17, radius * 1.21], radius * 0.012),
    taegeuk: createTaegeukGeometry(radius * 0.26, KOREAN_COLORS.KOREAN_RED, KOREAN_COLORS.KOREAN_BLUE),
  }), [radius]);

  useEffect(() => () => {
    geometry.rings.dispose();
    geometry.taegeuk.dispose();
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

  return (
    <group name="trigram-floor">
      <instancedMesh ref={barsRef} name="trigram-bars" args={[undefined, undefined, bars.length]}>
        <boxGeometry args={[1, 0.002, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh name="trigram-rings" geometry={geometry.rings} position-y={INLAY_HEIGHT}>
        <meshBasicMaterial color={KOREAN_COLORS.ACCENT_GOLD} transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh name="taegeuk" geometry={geometry.taegeuk} position-y={INLAY_HEIGHT}>
        <meshBasicMaterial vertexColors transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
};
