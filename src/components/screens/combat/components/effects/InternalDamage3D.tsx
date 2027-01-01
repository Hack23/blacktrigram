/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * InternalDamage3D - Deep red organ pulses for Korean martial arts organ strikes
 *
 * Priority #4: Internal Damage Visualization
 * - Deep red organ pulses (liver, kidney, spleen, stomach, heart)
 * - Tissue deformation ripples
 * - Penetration depth visualization
 * - Critical organ damage feedback
 *
 * PERFORMANCE OPTIMIZATION (Object Pooling):
 * - Reduced allocations from ~120+ per effect to 2 pooled objects
 * - Pooling strategy:
 *   1. Temporary Color objects for particle initialization use pool
 *   2. Colors are copied to Float32Array (no ownership needed)
 *   3. All pooled objects released after particle system creation
 * - Estimated reduction:
 *   - Pulse particles: 60 Color allocations → 1 pooled object
 *   - Ripple particles: 30 Color allocations → 1 pooled object
 *   - Total: ~90 Color allocations per effect → 2 pooled objects
 *
 * Korean martial arts context (내장 공격 - Internal organ strikes):
 * - 간격 (Liver strike) - Right side body blow
 * - 신장격 (Kidney strike) - Lower back strike
 * - 비장격 (Spleen strike) - Left side body blow
 * - 명치격 (Solar plexus) - Stomach strike
 * - 심장격 (Heart strike) - Chest strike (critical)
 *
 * The simulation core (`createInternalDamageInstance` /
 * `stepInternalDamageInstance`) is framework-free and unit-tested directly;
 * the React component is a thin shell that owns instance lifecycles.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ThreeObjectPools } from '../../../../../utils/threeObjectPool';

/**
 * Organ types for Korean martial arts internal strikes
 */
export type OrganType = 'liver' | 'kidney' | 'spleen' | 'stomach' | 'heart';

/**
 * Penetration depth levels for organ damage
 */
export type PenetrationDepth = 'surface' | 'shallow' | 'deep' | 'critical';

/**
 * Individual internal damage effect
 */
export interface InternalDamageEffect {
  readonly id: string;
  readonly position: [number, number, number];
  readonly organType: OrganType;
  readonly penetrationDepth: PenetrationDepth;
  readonly startTime: number;
}

/**
 * Props for InternalDamage3D component
 */
export interface InternalDamage3DProps {
  readonly effects: readonly InternalDamageEffect[];
  readonly enabled?: boolean;
  readonly isMobile?: boolean;
  readonly onEffectComplete?: (id: string) => void;
}

const INTERNAL_DAMAGE_CONSTANTS = {
  PULSE_SPEED: 2.5, // m/s expansion rate

  PULSE_LIFETIME: 1.5, // seconds for pulse to complete
  RIPPLE_LIFETIME: 0.8, // seconds for tissue ripple

  MAX_RADIUS: {
    surface: 0.4,
    shallow: 0.7,
    deep: 1.0,
    critical: 1.2,
  },

  INTENSITY: {
    surface: 0.5,
    shallow: 0.8,
    deep: 1.2,
    critical: 1.5,
  },

  PULSE_PARTICLES: 60,
  RIPPLE_PARTICLES: 30,

  ORGAN_COLOR: 0x8b0000, // Dark red for organs
  RIPPLE_COLOR: 0xdc143c, // Crimson for tissue ripples

  EMISSIVE_INTENSITY: 0.8,
} as const;

/** Particle counts per device class (mobile = 50%). */
export const getParticleCounts = (
  isMobile: boolean,
): { pulseCount: number; rippleCount: number } => ({
  pulseCount: isMobile
    ? Math.floor(INTERNAL_DAMAGE_CONSTANTS.PULSE_PARTICLES * 0.5)
    : INTERNAL_DAMAGE_CONSTANTS.PULSE_PARTICLES,
  rippleCount: isMobile
    ? Math.floor(INTERNAL_DAMAGE_CONSTANTS.RIPPLE_PARTICLES * 0.5)
    : INTERNAL_DAMAGE_CONSTANTS.RIPPLE_PARTICLES,
});

/** Fallback depth for unknown values from untyped callers. */
export const DEFAULT_PENETRATION_DEPTH: PenetrationDepth = 'shallow';

/** Sanitize a penetration depth value (unknown → 'shallow'). */
export const sanitizePenetrationDepth = (
  depth: string,
): PenetrationDepth =>
  depth === 'surface' || depth === 'shallow' || depth === 'deep' || depth === 'critical'
    ? depth
    : DEFAULT_PENETRATION_DEPTH;

/** Maximum pulse radius for a (sanitized) penetration depth. */
export const getDepthMaxRadius = (depth: string): number =>
  INTERNAL_DAMAGE_CONSTANTS.MAX_RADIUS[sanitizePenetrationDepth(depth)];

/** Particle size intensity multiplier for a (sanitized) penetration depth. */
export const getDepthIntensity = (depth: string): number =>
  INTERNAL_DAMAGE_CONSTANTS.INTENSITY[sanitizePenetrationDepth(depth)];

/**
 * Animation progress in [0, 1] for an elapsed time and lifetime.
 * Negative/non-finite elapsed (future startTime, clock skew) → 0 instead of
 * a negative radius / opacity > 1.
 */
export const computeEffectProgress = (
  elapsedSeconds: number,
  lifetime: number,
): number => {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return 0;
  if (!Number.isFinite(lifetime) || lifetime <= 0) return 1;
  return Math.min(elapsedSeconds / lifetime, 1);
};

/** Elapsed seconds that mark the whole effect complete (both animations done). */
export const EFFECT_TOTAL_LIFETIME = Math.max(
  INTERNAL_DAMAGE_CONSTANTS.PULSE_LIFETIME,
  INTERNAL_DAMAGE_CONSTANTS.RIPPLE_LIFETIME,
);

/** Point on a sphere from spherical coordinates. */
export const computeSpherePoint = (
  phi: number,
  theta: number,
  radius: number,
): [number, number, number] => [
  radius * Math.sin(phi) * Math.cos(theta),
  radius * Math.sin(phi) * Math.sin(theta),
  radius * Math.cos(phi),
];

/**
 * Evenly-distributed directions on a sphere (Fibonacci lattice):
 * returns parallel phi/theta arrays of length `count`.
 */
export const computeFibonacciSphere = (
  count: number,
): { phis: Float32Array; thetas: Float32Array } => {
  const phis = new Float32Array(count);
  const thetas = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    phis[i] = Math.acos(1 - (2 * (i + 0.5)) / count);
    thetas[i] = Math.PI * (1 + Math.sqrt(5)) * i;
  }
  return { phis, thetas };
};

/**
 * Live simulation state for one internal-damage effect. Owns its THREE
 * objects (caller disposes via `disposeInternalDamageInstance`) plus the
 * per-particle direction data used by the stepper. Keeping counts here
 * (instead of reading component-level counts in useFrame) means toggling
 * `isMobile` mid-effect can never desync loop bounds from geometry size.
 */
export interface InternalDamageInstance {
  readonly effect: InternalDamageEffect;
  readonly pulseParticles: THREE.Points;
  readonly rippleParticles: THREE.Points;
  readonly pulsePhis: Float32Array;
  readonly pulseThetas: Float32Array;
  readonly rippleAngles: Float32Array;
  readonly pulseCount: number;
  readonly rippleCount: number;
}

const buildPoints = (
  count: number,
  colorHex: number,
  pointSize: number,
  blending: THREE.Blending,
  particleSize: number,
): THREE.Points => {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const tempColor = ThreeObjectPools.color.acquire();
  try {
    tempColor.set(colorHex);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tempColor.r;
      colors[i * 3 + 1] = tempColor.g;
      colors[i * 3 + 2] = tempColor.b;
      sizes[i] = particleSize;
    }
  } finally {
    ThreeObjectPools.color.release(tempColor);
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.PointsMaterial({
    size: pointSize,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  return new THREE.Points(geometry, material);
};

/** Create the THREE objects + direction data for one effect. */
export const createInternalDamageInstance = (
  effect: InternalDamageEffect,
  isMobile: boolean,
): InternalDamageInstance => {
  const { pulseCount, rippleCount } = getParticleCounts(isMobile);
  const depth = sanitizePenetrationDepth(effect.penetrationDepth);

  const pulseParticles = buildPoints(
    pulseCount,
    INTERNAL_DAMAGE_CONSTANTS.ORGAN_COLOR,
    0.05,
    THREE.AdditiveBlending,
    0.03 * getDepthIntensity(depth),
  );
  const rippleParticles = buildPoints(
    rippleCount,
    INTERNAL_DAMAGE_CONSTANTS.RIPPLE_COLOR,
    0.03,
    THREE.NormalBlending,
    0.02,
  );

  const position = Array.isArray(effect.position) ? effect.position : [0, 0, 0];
  pulseParticles.position.set(position[0] ?? 0, position[1] ?? 0, position[2] ?? 0);
  rippleParticles.position.copy(pulseParticles.position);

  const { phis, thetas } = computeFibonacciSphere(pulseCount);
  const rippleAngles = new Float32Array(rippleCount);
  for (let i = 0; i < rippleCount; i++) {
    rippleAngles[i] = (i / rippleCount) * Math.PI * 2;
  }

  return {
    effect,
    pulseParticles,
    rippleParticles,
    pulsePhis: phis,
    pulseThetas: thetas,
    rippleAngles,
    pulseCount,
    rippleCount,
  };
};

/**
 * Advance one instance to `elapsedSeconds` since its start: expands the
 * pulse sphere, ripples the ring plane, fades both materials.
 * Returns true once the full effect lifetime has elapsed.
 */
export const stepInternalDamageInstance = (
  instance: InternalDamageInstance,
  elapsedSeconds: number,
): boolean => {
  const pulseProgress = computeEffectProgress(
    elapsedSeconds,
    INTERNAL_DAMAGE_CONSTANTS.PULSE_LIFETIME,
  );
  const rippleProgress = computeEffectProgress(
    elapsedSeconds,
    INTERNAL_DAMAGE_CONSTANTS.RIPPLE_LIFETIME,
  );

  if (pulseProgress < 1.0) {
    const geometry = instance.pulseParticles.geometry;
    const positions = geometry.attributes.position.array as Float32Array;
    const radius =
      getDepthMaxRadius(instance.effect.penetrationDepth) * pulseProgress;
    for (let i = 0; i < instance.pulseCount; i++) {
      const [x, y, z] = computeSpherePoint(
        instance.pulsePhis[i],
        instance.pulseThetas[i],
        radius,
      );
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }
    geometry.attributes.position.needsUpdate = true;
    (instance.pulseParticles.material as THREE.PointsMaterial).opacity =
      1.0 - pulseProgress * 0.7;
  }

  if (rippleProgress < 1.0) {
    const geometry = instance.rippleParticles.geometry;
    const positions = geometry.attributes.position.array as Float32Array;
    const rippleRadius = 0.6 * rippleProgress;
    for (let i = 0; i < instance.rippleCount; i++) {
      const angle = instance.rippleAngles[i];
      positions[i * 3] = rippleRadius * Math.cos(angle);
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = rippleRadius * Math.sin(angle);
    }
    geometry.attributes.position.needsUpdate = true;
    (instance.rippleParticles.material as THREE.PointsMaterial).opacity =
      1.0 - rippleProgress;
  }

  return (
    Number.isFinite(elapsedSeconds) && elapsedSeconds >= EFFECT_TOTAL_LIFETIME
  );
};

/** Dispose all THREE resources owned by an instance. */
export const disposeInternalDamageInstance = (
  instance: InternalDamageInstance,
): void => {
  instance.pulseParticles.geometry.dispose();
  (instance.pulseParticles.material as THREE.Material).dispose();
  instance.rippleParticles.geometry.dispose();
  (instance.rippleParticles.material as THREE.Material).dispose();
};

/**
 * InternalDamage3D - Visualizes internal organ damage with deep red pulses
 *
 * Features:
 * - Expanding sphere pulses from organ impacts
 * - Tissue deformation ripples
 * - Penetration depth-based sizing
 * - Korean martial arts organ strike feedback
 * - Mobile optimization (50% particles)
 */
export const InternalDamage3D: React.FC<InternalDamage3DProps> = ({
  effects,
  enabled = true,
  isMobile = false,
  onEffectComplete,
}) => {
  const [effectInstances, setEffectInstances] = useState<
    Map<string, InternalDamageInstance>
  >(new Map());
  const completedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!enabled) return;

    setEffectInstances((prev) => {
      const updated = new Map(prev);

      effects.forEach((effect) => {
        if (!updated.has(effect.id)) {
          updated.set(effect.id, createInternalDamageInstance(effect, isMobile));
        }
      });

      const currentIds = new Set(effects.map((e) => e.id));
      Array.from(updated.keys()).forEach((id) => {
        if (!currentIds.has(id)) {
          const instance = updated.get(id);
          if (instance) disposeInternalDamageInstance(instance);
          updated.delete(id);
          completedIdsRef.current.delete(id);
        }
      });

      return updated;
    });
  }, [effects, enabled, isMobile]);

  const effectInstancesRef = useRef(effectInstances);
  useEffect(() => {
    effectInstancesRef.current = effectInstances;
  }, [effectInstances]);

  useEffect(() => {
    const instances = effectInstancesRef.current;
    const completed = completedIdsRef.current;
    return () => {
      instances.forEach(disposeInternalDamageInstance);
      completed.clear();
    };
  }, []); // Empty deps - cleanup on unmount only

  useFrame(() => {
    if (!enabled || effectInstances.size === 0) return;

    const now = Date.now();
    effectInstances.forEach((instance, id) => {
      const startTime = Number.isFinite(instance.effect.startTime)
        ? instance.effect.startTime
        : now;
      const elapsed = Math.max(0, (now - startTime) / 1000);
      const completed = stepInternalDamageInstance(instance, elapsed);
      // Notify exactly once per effect (previously this fired every frame
      // until the parent removed the effect, spamming state updates).
      if (completed && !completedIdsRef.current.has(id)) {
        completedIdsRef.current.add(id);
        onEffectComplete?.(id);
      }
    });
  });

  if (!enabled) return null;

  return (
    <>
      {Array.from(effectInstances.values()).map((instance) => (
        <React.Fragment key={instance.effect.id}>
          <primitive object={instance.pulseParticles} />
          <primitive object={instance.rippleParticles} />
        </React.Fragment>
      ))}
    </>
  );
};
