import { useFrame } from "@react-three/fiber";
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../types/constants";

/**
 * Defeat Animation 3D Component
 * Displays somber 3D particle effects for defeat screen
 * Uses blue/cyan tones to contrast with gold victory effects
 * Optimized for 60fps performance with object reuse
 */
/** Spherical-shell particle field: radius 2-5 around y=-1. Non-finite/negative counts degrade to 0. */
export function createDefeatParticlePositions(count: number): Float32Array {
  const safeCount =
    Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  const positions = new Float32Array(safeCount * 3);
  for (let i = 0; i < safeCount; i++) {
    const i3 = i * 3;
    const radius = 2 + Math.random() * 3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.cos(phi) - 1; // Lower starting position
    positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  return positions;
}

/** Root group yaw: slow somber rotation (0.15 rad/s). Non-finite time -> 0. */
export function getDefeatGroupRotationY(time: number): number {
  return Number.isFinite(time) ? time * 0.15 : 0;
}

/** Particle pulse scale: 1 +/- 0.1. Non-finite time -> neutral 1. */
export function getDefeatParticleScale(time: number): number {
  return Number.isFinite(time) ? 1 + Math.sin(time * 1.5) * 0.1 : 1;
}

/** Particle bob offset around -0.2. Non-finite time -> -0.2. */
export function getDefeatParticleY(time: number): number {
  return Number.isFinite(time) ? Math.sin(time * 0.5) * 0.3 - 0.2 : -0.2;
}

/** Counter-rotating spiral rings. Non-finite time -> neutral rotation. */
export function getDefeatSpiralRotation(time: number): { y: number; z: number } {
  if (!Number.isFinite(time)) return { y: 0, z: 0 };
  return { y: -time * 0.2, z: Math.sin(time * 0.3) * 0.2 };
}

export const DefeatAnimation3D: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const spiralRef = useRef<THREE.Group>(null);

  const [reusableScale] = useState(() => new THREE.Vector3());
  const [reusablePosition] = useState(() => new THREE.Vector3());

  // Fewer particles than victory for a subdued effect.
  const [particlePositions] = useState(() => createDefeatParticlePositions(100));

  useFrame((state) => {
    const time = state.clock.elapsedTime;

    if (groupRef.current) {
      groupRef.current.rotation.y = getDefeatGroupRotationY(time);
    }

    if (particlesRef.current) {
      reusableScale.setScalar(getDefeatParticleScale(time));
      particlesRef.current.scale.copy(reusableScale);

      reusablePosition.set(0, getDefeatParticleY(time), 0);
      particlesRef.current.position.copy(reusablePosition);
    }

    if (spiralRef.current) {
      const spiralRotation = getDefeatSpiralRotation(time);
      spiralRef.current.rotation.y = spiralRotation.y;
      spiralRef.current.rotation.z = spiralRotation.z;
    }
  });

  useEffect(() => {
    const group = groupRef.current;
    const particles = particlesRef.current;
    const spiral = spiralRef.current;

    return () => {
      if (particles) {
        particles.geometry?.dispose();
        if (particles.material) {
          (particles.material as THREE.Material).dispose();
        }
      }
      if (spiral?.children && Array.isArray(spiral.children)) {
        spiral.children.forEach((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose();
            if (child.material) {
              (child.material as THREE.Material).dispose();
            }
          }
        });
      }
      if (group?.children && Array.isArray(group.children)) {
        group.children.forEach((child) => {
          if (child === particles || child === spiral) {
            return;
          }

          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose();
            if (child.material) {
              (child.material as THREE.Material).dispose();
            }
          } else if (child instanceof THREE.Points) {
            child.geometry?.dispose();
            if (child.material) {
              (child.material as THREE.Material).dispose();
            }
          }
        });
      }
    };
  }, []);

  return (
    <group
      ref={groupRef}
      position={[0, 1, 0]}
      data-testid="defeat-animation-3d"
    >
      {/* Defeat particles - blue/cyan theme */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={100}
            itemSize={3}
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          color={new THREE.Color(KOREAN_COLORS.ACCENT_BLUE)}
          transparent
          opacity={0.6}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Descending spiral rings */}
      <group ref={spiralRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.5, 0.03, 12, 64]} />
          <meshBasicMaterial
            color={KOREAN_COLORS.PRIMARY_CYAN}
            transparent
            opacity={0.4}
          />
        </mesh>

        <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]} position={[0, -0.3, 0]}>
          <torusGeometry args={[2, 0.03, 12, 64]} />
          <meshBasicMaterial
            color={KOREAN_COLORS.ACCENT_BLUE}
            transparent
            opacity={0.3}
          />
        </mesh>

        <mesh rotation={[Math.PI / 2, Math.PI / 2, 0]} position={[0, -0.6, 0]}>
          <torusGeometry args={[2.5, 0.03, 12, 64]} />
          <meshBasicMaterial
            color={KOREAN_COLORS.PRIMARY_CYAN}
            transparent
            opacity={0.2}
          />
        </mesh>
      </group>

      {/* Central dimmed sphere */}
      <mesh>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial
          color={KOREAN_COLORS.ACCENT_BLUE}
          emissive={KOREAN_COLORS.ACCENT_BLUE}
          emissiveIntensity={0.8}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Outer faint glow */}
      <mesh>
        <sphereGeometry args={[0.7, 32, 32]} />
        <meshBasicMaterial
          color={KOREAN_COLORS.PRIMARY_CYAN}
          transparent
          opacity={0.15}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Point light for subdued glow effect */}
      <pointLight
        position={[0, 0, 0]}
        intensity={1.5}
        distance={8}
        color={KOREAN_COLORS.ACCENT_BLUE}
      />
    </group>
  );
};
