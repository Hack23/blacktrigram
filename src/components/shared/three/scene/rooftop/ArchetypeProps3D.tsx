/**
 * ArchetypeProps3D - textured hero props for the rooftop dojang.
 *
 * One merged mesh carries every archetype-specific surface (screens, server
 * fronts, containers, leather, banners…) textured from the shared atlas in
 * `arenaSurfaceTextures`, plus a small instanced LED mesh, the archetype's
 * practical light, and its one moving accent (hacker holo-ring, command
 * radar scanner). Animated extras only run on tiers that can afford them;
 * the atlas mesh itself is a single draw call on every tier.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 원형별소품3D
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ArchetypeDojangTheme } from "./archetypeDojangThemes";
import { createArenaAtlasTextures } from "./arenaSurfaceTextures";
import { createArchetypePropsBuild } from "./archetypePropsGeometry";
import type { ArenaQuality } from "./arenaQuality";
import { createSegmentedRingGeometry } from "./rooftopGeometry";

export interface ArchetypeProps3DProps {
  readonly theme: ArchetypeDojangTheme;
  readonly worldWidth: number;
  readonly worldDepth: number;
  readonly quality: ArenaQuality;
  /** Freeze LED/holo animation for reduced-motion players. */
  readonly reducedMotion?: boolean;
}

export const ArchetypeProps3D: React.FC<ArchetypeProps3DProps> = ({
  theme,
  worldWidth,
  worldDepth,
  quality,
  reducedMotion = false,
}) => {
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const holoRef = useRef<THREE.Mesh>(null);
  const radarRef = useRef<THREE.Mesh>(null);
  const ledColor = useRef(new THREE.Color());

  const build = useMemo(
    () =>
      createArchetypePropsBuild({
        architecture: theme.architecture,
        worldWidth,
        worldDepth,
        primaryColor: theme.signage.primaryColor,
        accentColor: theme.signage.accentColor,
      }),
    [theme.architecture, theme.signage.accentColor, theme.signage.primaryColor, worldWidth, worldDepth],
  );

  const atlas = useMemo(
    () =>
      createArenaAtlasTextures({
        architecture: theme.architecture,
        primaryColor: theme.signage.primaryColor,
        accentColor: theme.signage.accentColor,
        mottoKorean: theme.signage.mottoKorean,
        secondaryText: theme.signage.signText.secondary,
        tertiaryText: theme.signage.signText.tertiary,
      }),
    [
      theme.architecture,
      theme.signage.accentColor,
      theme.signage.mottoKorean,
      theme.signage.primaryColor,
      theme.signage.signText.secondary,
      theme.signage.signText.tertiary,
    ],
  );

  const holoGeometry = useMemo(
    () => (build.holoRing ? createSegmentedRingGeometry(0.62, 0.035, 14) : null),
    [build.holoRing],
  );

  useEffect(() => {
    build.geometry.dispose();
  }, [build.geometry]);
  useEffect(() => {
    atlas.diffuse?.dispose();
    atlas.emissive?.dispose();
  }, [atlas]);
  useEffect(() => {
    holoGeometry?.dispose();
  }, [holoGeometry]);

  const detail = quality.practicalLights;

  // LED instances: matrices once, colors pulsed per frame (steady when paused).
  useLayoutEffect(() => {
    const mesh = ledsRef.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    build.leds.forEach((led, index) => {
      transform.position.set(...led.position);
      transform.scale.setScalar(led.scale);
      transform.rotation.set(0, 0, 0);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, color.setHex(led.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [build.leds, detail]);

  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime;
    if (detail && ledsRef.current) {
      const mesh = ledsRef.current;
      const color = ledColor.current;
      build.leds.forEach((led, index) => {
        if (reducedMotion) {
          color.setHex(led.color);
        } else {
          const pulse = 0.62 + 0.38 * Math.sin(time * 2.1 + led.phase * 1.7);
          color.setHex(led.color).multiplyScalar(pulse);
        }
        mesh.setColorAt(index, color);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (holoRef.current) {
      holoRef.current.rotation.y = reducedMotion ? 0 : time * 0.9;
    }
    if (radarRef.current && !reducedMotion) {
      radarRef.current.rotation.y = time * 1.4;
    }
  });

  if (build.geometry.getAttribute("position")?.count === 0) return null;

  const practical = detail ? build.practicalLight : undefined;

  return (
    <group name="archetype-props">
      <mesh name="archetype-prop-textures" geometry={build.geometry}>
        <meshStandardMaterial
          map={atlas.diffuse ?? undefined}
          emissiveMap={atlas.emissive ?? undefined}
          emissive={atlas.emissive ? 0xffffff : 0x000000}
          emissiveIntensity={1.15}
          color={atlas.diffuse ? 0xffffff : 0x8a97a3}
          roughness={0.62}
          metalness={0.32}
        />
      </mesh>
      {detail && build.leds.length > 0 && (
        <instancedMesh
          ref={ledsRef}
          name="prop-leds"
          args={[undefined, undefined, build.leds.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.032, 0.032, 0.032]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}
      {detail && build.holoRing && holoGeometry && (
        <mesh
          ref={holoRef}
          name="hacker-holo-ring"
          geometry={holoGeometry}
          position={build.holoRing.position as [number, number, number]}
        >
          <meshBasicMaterial
            color={build.holoRing.color}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      {detail && build.radarScanner && (
        <mesh
          ref={radarRef}
          name="command-radar-scanner"
          position={build.radarScanner.position as [number, number, number]}
        >
          <boxGeometry args={[1.75, 0.03, 0.08]} />
          <meshBasicMaterial
            color={build.radarScanner.color}
            transparent
            opacity={0.75}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      {practical && (
        <pointLight
          name="archetype-practical-light"
          position={practical.position as [number, number, number]}
          color={practical.color}
          intensity={practical.intensity}
          distance={practical.distance}
          decay={2}
        />
      )}
    </group>
  );
};
