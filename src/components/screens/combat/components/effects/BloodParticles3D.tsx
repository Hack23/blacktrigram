/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * BloodParticles3D - Realistic blood splatter particle system
 *
 * Creates physics-based blood particles that spray from impact points with gravity,
 * creating pools on the arena floor. Optimized for 60fps with instanced rendering.
 *
 * Features:
 * - Gravity-based particle physics
 * - Blood pool accumulation on floor
 * - 10-second fade-out for pools
 * - Instanced rendering for performance
 * - Mobile-optimized particle counts
 *
 * NOTE (integration): the combat screen currently renders blood via
 * BloodViscosity3D (see CombatParticleEffects3D). This component is the
 * alternate splatter implementation retained as public library surface
 * (`components` barrel / npm `./components` export); it is fully tested
 * but not mounted in-game to avoid double-rendering blood effects.
 *
 * @module components/combat/BloodParticles3D
 * @category Combat Effects
 * @korean 피입자3D
 */

import { Points, PointMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useRef, useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../../types/constants";
import { ThreeObjectPools } from "../../../../../utils/threeObjectPool";

/**
 * Blood particle data structure for efficient simulation
 *
 * PERFORMANCE: position and velocity now use pooled Vector3 objects
 * that are acquired on particle creation and released on expiration
 */
export interface BloodParticle {
  /** Current position [x, y, z] - POOLED Vector3 */
  position: THREE.Vector3;
  /** Current velocity [x, y, z] - POOLED Vector3 */
  velocity: THREE.Vector3;
  /** Particle lifetime in seconds */
  lifetime: number;
  /** Time elapsed since creation */
  age: number;
  /** Whether particle has settled on floor */
  settled: boolean;
  /** Flag to track if vectors are pooled and need release */
  isPooled: boolean;
  /** Owning effect id (pool particles are purged with their effect) */
  effectId: string;
}

/**
 * Blood splatter effect configuration
 */
export interface BloodSplatterEffect {
  /** Unique identifier */
  readonly id: string;
  /** Origin position in 3D world space */
  readonly position: [number, number, number];
  /** Impact direction for splatter */
  readonly direction: [number, number, number];
  /** Intensity of effect (0.0 to 1.0) */
  readonly intensity: number;
  /** Timestamp when effect was created */
  readonly startTime: number;
}

/**
 * Props for BloodParticles3D component
 */
export interface BloodParticles3DProps {
  /** Active blood splatter effects to render */
  readonly effects: readonly BloodSplatterEffect[];
  /** Whether to enable blood effects (violence settings) */
  readonly enabled?: boolean;
  /** Mobile device mode (reduced particle count) */
  readonly isMobile?: boolean;
  /** Callback when effect completes */
  readonly onEffectComplete?: (effectId: string) => void;
}

/**
 * Performance and physics constants
 */
export const BLOOD_CONSTANTS = {
  /** Gravity acceleration (m/s²) */
  GRAVITY: -9.8,
  /** Maximum particles per splatter effect */
  MAX_PARTICLES_DESKTOP: 300,
  MAX_PARTICLES_MOBILE: 100,
  /** Particle lifetime in seconds */
  PARTICLE_LIFETIME: 2.0,
  /** Blood pool fade duration in seconds */
  POOL_FADE_DURATION: 10.0,
  /** Initial velocity range */
  VELOCITY_MIN: 2.0,
  VELOCITY_MAX: 5.0,
  /** Spread angle in radians */
  SPREAD_ANGLE: Math.PI / 3,
  /** Floor Y position */
  FLOOR_Y: 0.0,
  /** Particle size */
  PARTICLE_SIZE: 0.05,
  /**
   * Maximum per-frame delta time (seconds) used to clamp the blood physics update.
   *
   * We cap the simulation step at ~33ms (1/30) to avoid the classic
   * "spiral of death" when the frame rate drops: very large timesteps can
   * cause unstable motion, particles tunneling through the floor, or
   * visually exaggerated splatter. Treating anything below 30fps as
   * "slow motion" for this effect keeps the blood behavior stable even
   * on slower devices. If the engine's minimum target frame rate changes,
   * adjust this threshold accordingly.
   */
  MAX_DELTA: 1 / 30,
} as const;

/** Total particles the render buffer must hold for the current effect set. */
export const getBloodBufferParticleCount = (
  maxParticlesPerEffect: number,
  effectCount: number,
): number => {
  const perEffect =
    Number.isFinite(maxParticlesPerEffect) && maxParticlesPerEffect > 0
      ? Math.floor(maxParticlesPerEffect)
      : 0;
  const effects = Number.isFinite(effectCount) && effectCount > 0
    ? Math.ceil(effectCount)
    : 0;
  // At least one effect's worth so the buffer is never zero-sized.
  return perEffect * Math.max(1, effects);
};

/** Clamp an effect intensity to [0, 1]; non-finite → 0 (no particles). */
export const clampBloodIntensity = (intensity: number): number =>
  Number.isFinite(intensity) ? Math.min(1, Math.max(0, intensity)) : 0;

/**
 * Sanitize a frame delta for physics: clamp into [0, MAX_DELTA].
 * NaN/negative deltas become 0 (previously NaN poisoned every particle).
 */
export const sanitizeBloodDelta = (delta: number): number =>
  Number.isFinite(delta)
    ? Math.min(Math.max(delta, 0), BLOOD_CONSTANTS.MAX_DELTA)
    : 0;

const sanitizeComponent = (value: number): number =>
  Number.isFinite(value) ? value : 0;

/**
 * Generate initial particles for a blood splatter effect
 *
 * PERFORMANCE OPTIMIZATION: Uses ThreeObjectPools for ALL Vector3 allocations
 *
 * Pooling Strategy (UPDATED):
 * - Acquire temp vectors for calculations (baseDir, origin, axis vectors) - RELEASED
 * - Acquire position/velocity from pool for particle ownership - MUST BE RELEASED on expiration
 *
 * Memory Impact:
 * - Before: 600 Vector3 allocations per splatter (2 per particle × 300)
 * - After: 5 temp vectors (reused) + particles use pooled vectors (released on expiration)
 * - Reduction: ~99.2% fewer allocations (600 → 5 temp + pooled reuse)
 *
 * @param effect - Blood splatter effect configuration
 * @param maxParticles - Maximum number of particles to generate
 * @returns Array of blood particles with ALL vectors from pool (must be released later)
 */
export const generateBloodParticles = (
  effect: BloodSplatterEffect,
  maxParticles: number
): BloodParticle[] => {
  const particles: BloodParticle[] = [];
  const safeMax =
    Number.isFinite(maxParticles) && maxParticles > 0
      ? Math.floor(maxParticles)
      : 0;
  // Clamp intensity: >1 previously generated more than maxParticles per
  // effect, overflowing the shared render buffer.
  const particleCount = Math.floor(safeMax * clampBloodIntensity(effect.intensity));
  if (particleCount <= 0) return particles;

  const baseDir = ThreeObjectPools.vector3.acquire();
  const origin = ThreeObjectPools.vector3.acquire();
  const direction = ThreeObjectPools.vector3.acquire();
  const yAxis = ThreeObjectPools.vector3.acquire();
  const zAxis = ThreeObjectPools.vector3.acquire();

  const dirComponents = Array.isArray(effect.direction) ? effect.direction : [];
  baseDir.set(
    sanitizeComponent(dirComponents[0] ?? 0),
    sanitizeComponent(dirComponents[1] ?? 0),
    sanitizeComponent(dirComponents[2] ?? 0),
  );
  if (baseDir.lengthSq() === 0) {
    baseDir.set(0, 1, 0);
  } else {
    baseDir.normalize();
  }

  const posComponents = Array.isArray(effect.position) ? effect.position : [];
  origin.set(
    sanitizeComponent(posComponents[0] ?? 0),
    sanitizeComponent(posComponents[1] ?? 0),
    sanitizeComponent(posComponents[2] ?? 0),
  );
  yAxis.set(0, 1, 0);
  zAxis.set(0, 0, 1);

  for (let i = 0; i < particleCount; i++) {
    const spreadAngle = BLOOD_CONSTANTS.SPREAD_ANGLE;
    const phi = (Math.random() - 0.5) * spreadAngle;
    const theta = Math.random() * Math.PI * 2;

    direction.copy(baseDir);
    direction.applyAxisAngle(yAxis, phi);
    direction.applyAxisAngle(zAxis, theta);

    const speed =
      BLOOD_CONSTANTS.VELOCITY_MIN +
      Math.random() * (BLOOD_CONSTANTS.VELOCITY_MAX - BLOOD_CONSTANTS.VELOCITY_MIN);

    const particlePosition = ThreeObjectPools.vector3.acquire();
    const particleVelocity = ThreeObjectPools.vector3.acquire();

    particlePosition.copy(origin);
    particleVelocity.copy(direction).multiplyScalar(speed);

    particles.push({
      position: particlePosition,
      velocity: particleVelocity,
      lifetime: BLOOD_CONSTANTS.PARTICLE_LIFETIME,
      age: 0,
      settled: false,
      isPooled: true, // Mark as pooled for cleanup
      effectId: effect.id,
    });
  }

  ThreeObjectPools.vector3.release(baseDir);
  ThreeObjectPools.vector3.release(origin);
  ThreeObjectPools.vector3.release(direction);
  ThreeObjectPools.vector3.release(yAxis);
  ThreeObjectPools.vector3.release(zAxis);

  return particles;
};

/** Release a particle's pooled vectors (idempotent via the isPooled flag). */
export const releaseBloodParticle = (particle: BloodParticle): void => {
  if (particle.isPooled) {
    ThreeObjectPools.vector3.release(particle.position);
    ThreeObjectPools.vector3.release(particle.velocity);
    particle.isPooled = false;
  }
};

export type BloodStepStatus = "flying" | "settled" | "expired";

/**
 * Advance one flying particle by `delta` (already sanitized).
 * - flying: still airborne (caller keeps it in the effect list)
 * - settled: hit the floor this step and was appended to `pool`
 * - expired: exceeded its airborne lifetime (vectors already released)
 */
export const stepBloodParticle = (
  particle: BloodParticle,
  delta: number,
  pool: BloodParticle[],
): BloodStepStatus => {
  particle.age += delta;

  if (particle.age >= particle.lifetime) {
    releaseBloodParticle(particle);
    return "expired";
  }

  particle.velocity.y += BLOOD_CONSTANTS.GRAVITY * delta;
  particle.position.addScaledVector(particle.velocity, delta);

  if (particle.position.y <= BLOOD_CONSTANTS.FLOOR_Y) {
    particle.position.y = BLOOD_CONSTANTS.FLOOR_Y;
    particle.velocity.set(0, 0, 0);
    particle.settled = true;
    particle.lifetime = BLOOD_CONSTANTS.POOL_FADE_DURATION;
    particle.age = 0;
    pool.push(particle);
    return "settled";
  }

  return "flying";
};

/**
 * Age one settled pool particle by `delta`.
 * Returns true while the particle is alive (age < lifetime); expired pool
 * particles have their pooled vectors released exactly once.
 */
export const agePoolParticle = (
  particle: BloodParticle,
  delta: number,
): boolean => {
  particle.age += delta;
  if (particle.age >= particle.lifetime) {
    releaseBloodParticle(particle);
    return false;
  }
  return true;
};

/**
 * BloodParticles3D Component
 *
 * Renders realistic blood splatter effects using physics-based particle simulation.
 * Optimized for performance with instanced rendering and efficient physics updates.
 *
 * @example
 * ```tsx
 * const [bloodEffects, setBloodEffects] = useState<BloodSplatterEffect[]>([]);
 *
 * // On hit event
 * const handleHit = (position: [number, number, number], direction: [number, number, number]) => {
 *   setBloodEffects([...bloodEffects, {
 *     id: generateId(),
 *     position,
 *     direction,
 *     intensity: 0.8,
 *     startTime: Date.now(),
 *   }]);
 * };
 *
 * <BloodParticles3D
 *   effects={bloodEffects}
 *   enabled={violenceSettings.blood}
 *   isMobile={isMobile}
 *   onEffectComplete={(id) => {
 *     setBloodEffects(prev => prev.filter(e => e.id !== id));
 *   }}
 * />
 * ```
 */
export const BloodParticles3D: React.FC<BloodParticles3DProps> = ({
  effects,
  enabled = true,
  isMobile = false,
  onEffectComplete,
}) => {
  const particlesRef = useRef<Map<string, BloodParticle[]>>(new Map());
  const poolParticlesRef = useRef<BloodParticle[]>([]);
  const pointsRef = useRef<THREE.Points>(null);
  const completedEffectsRef = useRef<Set<string>>(new Set());

  const maxParticles = isMobile
    ? BLOOD_CONSTANTS.MAX_PARTICLES_MOBILE
    : BLOOD_CONSTANTS.MAX_PARTICLES_DESKTOP;

  const bloodColor = useMemo(() => KOREAN_COLORS.BLOODLOSS_INDICATOR, []);

  React.useEffect(() => {
    if (!enabled) return;

    effects.forEach((effect) => {
      if (!particlesRef.current.has(effect.id)) {
        const particles = generateBloodParticles(effect, maxParticles);
        particlesRef.current.set(effect.id, particles);
      }
    });

    const effectIds = new Set(effects.map((e) => e.id));
    particlesRef.current.forEach((particles, id) => {
      if (!effectIds.has(id)) {
        particles.forEach(releaseBloodParticle);
        particlesRef.current.delete(id);
        completedEffectsRef.current.delete(id);
      }
    });

    // Purge settled pool particles belonging to removed effects too —
    // previously they kept rendering from vectors already released back
    // to the pool (use-after-release corruption).
    poolParticlesRef.current = poolParticlesRef.current.filter((particle) => {
      if (effectIds.has(particle.effectId)) return true;
      releaseBloodParticle(particle);
      return false;
    });
  }, [effects, enabled, maxParticles]);

  React.useEffect(() => {
    const currentParticles = particlesRef.current;
    const currentPoolParticles = poolParticlesRef.current;
    const currentCompletedEffects = completedEffectsRef.current;

    return () => {
      currentParticles.forEach((particles) => {
        particles.forEach(releaseBloodParticle);
      });

      currentPoolParticles.forEach(releaseBloodParticle);

      poolParticlesRef.current = [];

      currentParticles.clear();
      currentCompletedEffects.clear();
    };
  }, []);

  // Buffer sized for ALL concurrent effects (previously a single effect's
  // worth, so a second splatter silently overflowed and was not rendered).
  const bufferParticleCount = getBloodBufferParticleCount(
    maxParticles,
    effects.length,
  );
  const initialPositions = useMemo(() => {
    return new Float32Array(bufferParticleCount * 3);
  }, [bufferParticleCount]);

  useFrame((_, delta) => {
    if (!enabled || !pointsRef.current) return;

    const safeDelta = sanitizeBloodDelta(delta);
    const attr = pointsRef.current.geometry.attributes.position;
    const posArray = attr.array as Float32Array;
    const capacity = posArray.length / 3;

    let writeIndex = 0;
    const writeParticle = (particle: BloodParticle) => {
      if (writeIndex < capacity) {
        posArray[writeIndex * 3] = particle.position.x;
        posArray[writeIndex * 3 + 1] = particle.position.y;
        posArray[writeIndex * 3 + 2] = particle.position.z;
        writeIndex++;
      }
    };

    particlesRef.current.forEach((particles, effectId) => {
      const stillFlying: BloodParticle[] = [];

      for (const particle of particles) {
        const status = stepBloodParticle(
          particle,
          safeDelta,
          poolParticlesRef.current,
        );
        if (status === "flying") {
          stillFlying.push(particle);
          writeParticle(particle);
        }
        // "settled" particles are owned by the pool from here on and are
        // written exactly once by the pool pass below; "expired" ones had
        // their vectors released by the stepper.
      }

      particlesRef.current.set(effectId, stillFlying);

      if (stillFlying.length === 0 && !completedEffectsRef.current.has(effectId)) {
        completedEffectsRef.current.add(effectId);
        onEffectComplete?.(effectId);
      }
    });

    poolParticlesRef.current = poolParticlesRef.current.filter((particle) => {
      const alive = agePoolParticle(particle, safeDelta);
      if (alive) writeParticle(particle);
      return alive;
    });

    // Hide the unwritten tail of the buffer (stale positions from previous
    // frames would otherwise render as a pile of points at the origin).
    pointsRef.current.geometry.setDrawRange(0, writeIndex);
    attr.needsUpdate = true;
  });

  if (!enabled || effects.length === 0) {
    return null;
  }

  return (
    <Points
      ref={pointsRef}
      positions={initialPositions}
      data-testid="blood-particles-3d"
    >
      <PointMaterial
        color={bloodColor}
        size={BLOOD_CONSTANTS.PARTICLE_SIZE}
        sizeAttenuation
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </Points>
  );
};

export default BloodParticles3D;
