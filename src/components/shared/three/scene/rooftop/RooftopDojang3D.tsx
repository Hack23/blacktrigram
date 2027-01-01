/**
 * RooftopDojang3D - underground fight club on the roof of a Seoul skyscraper.
 *
 * Composition only: placement lives in `rooftopLayout`, shapes in
 * `rooftopGeometry`. The static scene is a handful of merged meshes; only subtle
 * ambient effects, rain and air traffic move.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 옥상지하도장
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useStreamedTexture } from "../../../../../hooks/useStreamedTexture";
import type { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import KoreanSignage3D from "../KoreanSignage3D";
import type { ArenaQuality } from "./arenaQuality";
import { getDojangTheme } from "./archetypeDojangThemes";
import {
  createGiwaRoofGeometry,
  createLanternGeometry,
  createSkylineGeometry,
  createStructureGeometry,
} from "./rooftopGeometry";
import { createRooftopLayout, type ArenaDiscipline, type Vec3 } from "./rooftopLayout";
import { SkyTraffic3D } from "./SkyTraffic3D";
import { TrigramFloor3D } from "./TrigramFloor3D";
import { createWetFloorMaterial } from "./wetFloorMaterial";

/** One copy of the floor image shows 4 x 4 mats of one meter. */
const FLOOR_TILE_METERS = 4;

export interface RooftopDojang3DProps {
  readonly worldWidth: number;
  readonly worldDepth: number;
  readonly quality: ArenaQuality;
  readonly discipline?: ArenaDiscipline;
  readonly activeStance?: TrigramStance;
  readonly reducedMotion?: boolean;
  /** Opponent archetype whose bespoke dojang theme is rendered. */
  readonly opponentArchetype?: PlayerArchetype;
}

/** Silk lanterns hanging from the cables, one instanced draw call. */
const Lanterns3D: React.FC<{ readonly positions: readonly Vec3[] }> = ({ positions }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => createLanternGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    positions.forEach((position, index) => mesh.setMatrixAt(index, matrix.makeTranslation(...position)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions]);
  return (
    <instancedMesh ref={ref} name="cheongsachorong" args={[geometry, undefined, positions.length]}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </instancedMesh>
  );
};

export const RooftopDojang3D: React.FC<RooftopDojang3DProps> = ({
  worldWidth,
  worldDepth,
  quality,
  discipline = "combat",
  activeStance,
  reducedMotion = false,
  opponentArchetype,
}) => {
  const theme = useMemo(() => getDojangTheme(opponentArchetype), [opponentArchetype]);
  const floorTime = useRef(0);
  const neonMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const layout = useMemo(
    () => createRooftopLayout(worldWidth, worldDepth, discipline, theme.signage),
    [worldWidth, worldDepth, discipline, theme.signage],
  );
  const geometry = useMemo(() => ({
    solids: createStructureGeometry(layout.solids),
    neon: createStructureGeometry(layout.neon),
    roof: createGiwaRoofGeometry(layout.gateRoof.width, layout.gateRoof.depth),
    skyline: createSkylineGeometry(),
  }), [layout]);
  const floor = useMemo(() => createWetFloorMaterial({
    signs: layout.signs,
    worldWidth,
    worldDepth,
    reflections: quality.wetReflections,
  }), [layout, worldWidth, worldDepth, quality.wetReflections]);

  useEffect(() => () => {
    for (const item of Object.values(geometry)) item.dispose();
  }, [geometry]);
  useEffect(() => () => floor.material.dispose(), [floor]);

  const { deck, bulkhead, gateRoof } = layout;
  const skylineTexture = useStreamedTexture(theme.textures.skyline);
  const wallTexture = useStreamedTexture(theme.textures.wall, { repeatX: bulkhead.size[0] / bulkhead.size[1] });
  const floorTexture = useStreamedTexture(theme.textures.floor, {
    repeatX: deck.width / FLOOR_TILE_METERS,
    repeatY: deck.depth / FLOOR_TILE_METERS,
  });
  useLayoutEffect(() => {
    floor.setTextures(floorTexture, skylineTexture);
  }, [floor, floorTexture, skylineTexture]);

  useFrame((_, delta) => {
    if (!reducedMotion) floorTime.current += Math.min(delta, 0.1);
    const time = reducedMotion ? 0 : floorTime.current;
    floor.setTime(time);
    if (neonMaterialRef.current) {
      // A slow, shallow breath keeps the arena alive without flashing.
      neonMaterialRef.current.color.setScalar(
        reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(time * 1.7),
      );
    }
  });

  return (
    <group
      name="rooftop-dojang"
      userData={{
        dojangArchetype: theme.archetype,
        location: theme.nameEnglish,
        motto: theme.signage.mottoEnglish,
      }}
    >
      <mesh name="seoul-skyline" geometry={geometry.skyline} frustumCulled={false}>
        <meshBasicMaterial
          key={skylineTexture ? "image" : "haze"}
          map={skylineTexture}
          color={skylineTexture ? 0xffffff : theme.hazeColor}
          vertexColors
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {theme.hasAirTraffic && quality.trafficLights > 0 && (
        <SkyTraffic3D
          key={quality.trafficLights}
          count={quality.trafficLights}
          paused={reducedMotion}
          primaryColor={theme.signage.primaryColor}
          accentColor={theme.signage.accentColor}
        />
      )}

      <mesh name="rooftop-deck" position-z={deck.centerZ} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[deck.width, deck.depth]} />
        <primitive object={floor.material} attach="material" />
      </mesh>
      <TrigramFloor3D
        radius={layout.trigramRadius}
        activeStance={activeStance}
        accentColor={theme.signage.primaryColor}
        reducedMotion={reducedMotion}
      />

      <mesh name="rooftop-structures" geometry={geometry.solids}>
        <meshStandardMaterial vertexColors roughness={0.78} metalness={0.2} />
      </mesh>
      <mesh name="rooftop-neon" geometry={geometry.neon}>
        <meshBasicMaterial ref={neonMaterialRef} vertexColors toneMapped={false} />
      </mesh>
      <mesh name="gate-roof" geometry={geometry.roof} position={gateRoof.position}>
        <meshStandardMaterial color={0x1d272c} roughness={0.5} metalness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh name="stairwell-bulkhead" position={bulkhead.position}>
        <boxGeometry args={bulkhead.size as [number, number, number]} />
        <meshStandardMaterial
          key={wallTexture ? "image" : "plain"}
          map={wallTexture}
          color={wallTexture ? 0xffffff : 0x1a2226}
          roughness={0.85}
          metalness={0.1}
        />
      </mesh>

      <Lanterns3D key={layout.lanterns.length} positions={layout.lanterns} />
      <KoreanSignage3D signs={layout.signs} animated={!reducedMotion} />
    </group>
  );
};
