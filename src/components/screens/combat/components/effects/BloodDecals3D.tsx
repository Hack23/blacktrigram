/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * BloodDecals3D - Persistent blood splatter decals on arena floor
 *
 * Creates blood splatter decals that persist on the floor after blood particles settle.
 * Features:
 * - Multi-lobed splash shapes (irregular organic splatters)
 * - Procedural texture generation with canvas
 * - Pool fade-out over 30 seconds
 * - Max decal count limit with oldest-first removal (LRU)
 *
 * NOTE (integration): combat blood rendering is handled by BloodViscosity3D +
 * BloodParticles3D pipeline slots (see CombatParticleEffects3D); this decal
 * component is kept as public library surface (components barrel / npm
 * `./components` export). Its internally documented `onDecalExpired`
 * callback was never invoked — fixed with a once-per-decal notification.
 *
 * PERFORMANCE NOTE: textures are generated per decal (128×128 canvas).
 * `maxDecals` (default 50) bounds the retained set; expired/removed
 * decals dispose their textures. Generating textures in `useMemo`
 * (previous behavior) leaked them on every re-render.
 *
 * @module components/combat/BloodDecals3D
 * @category Combat Effects
 * @korean 혈액 데칼3D
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../../types/constants";
import { toHexColor } from "../../../../../utils/colorHelpers";

/**
 * Blood decal data structure
 */
export interface BloodDecal {
  /** Unique identifier */
  id: string;
  /** Position on floor [x, z] */
  position: [number, number];
  /** Random rotation for shape variety */
  rotation: number;
  /** Scale factor (0.5 to 2.0) */
  scale: number;
  /** Time decal was created (ms timestamp) */
  createdAt: number;
  /** Age in seconds since creation */
  age: number;
  /** Opacity (1.0 = fresh, 0.0 = faded) */
  opacity: number;
}

/**
 * Props for BloodDecals3D component
 */
export interface BloodDecals3DProps {
  /** Active blood decals to render */
  decals: readonly BloodDecal[];
  /** Whether to enable blood decals (violence settings) */
  enabled?: boolean;
  /** Whether device is mobile (lower texture resolution) */
  isMobile?: boolean;
  /** Maximum number of decals to render (oldest are dropped first) */
  maxDecals?: number;
  /** Callback when a decal expires (fade completes) */
  onDecalExpired?: (decalId: string) => void;
}

/**
 * Performance constants
 */
export const DECAL_CONSTANTS = {
  /** How long decals persist before fully faded (seconds) */
  DECAL_LIFETIME: 30,
  /** Default maximum number of decals */
  MAX_DECALS_DEFAULT: 50,
  /** Texture size for desktop */
  TEXTURE_SIZE: 128,
  /** Texture size for mobile */
  TEXTURE_SIZE_MOBILE: 64,
  /** Fade out duration (last N seconds) */
  FADE_DURATION: 5,
} as const;

/**
 * Resolve the effective decal cap: explicit maxDecals wins (clamped to ≥0;
 * non-finite → default). 0 disables decals entirely.
 */
export const resolveDecalCap = (
  maxDecals: number | undefined,
): number => {
  if (maxDecals === undefined) return DECAL_CONSTANTS.MAX_DECALS_DEFAULT;
  if (!Number.isFinite(maxDecals)) return DECAL_CONSTANTS.MAX_DECALS_DEFAULT;
  return Math.max(0, Math.floor(maxDecals));
};

/**
 * Select the decals to render: the NEWEST `cap` decals, preserving input
 * order. NaN ages sort as oldest (so they are dropped first under pressure).
 */
export const selectVisibleDecals = <T extends { id: string; age: number }>(
  decals: readonly T[],
  cap: number,
): T[] => {
  const safeCap = Number.isFinite(cap) ? Math.max(0, Math.floor(cap)) : 0;
  if (safeCap === 0) return [];
  if (decals.length <= safeCap) return [...decals];

  const indexed = decals.map((decal, index) => ({
    decal,
    index,
    age: Number.isFinite(decal.age) ? decal.age : Number.POSITIVE_INFINITY,
  }));
  // Newest (smallest age) first; NaN ages were mapped to +Infinity above,
  // so they sort last and are dropped first under pressure.
  indexed.sort((a, b) => a.age - b.age || a.index - b.index);
  const keep = new Set(indexed.slice(0, safeCap).map((entry) => entry.index));
  return decals.filter((_, index) => keep.has(index));
};

/** Opacity for a decal of the given age: 1 until the fade window, then linear to 0. */
export const computeDecalOpacity = (ageSeconds: number): number => {
  if (!Number.isFinite(ageSeconds)) return 0;
  if (ageSeconds <= 0) return 1;
  const fadeStart = DECAL_CONSTANTS.DECAL_LIFETIME - DECAL_CONSTANTS.FADE_DURATION;
  if (ageSeconds < fadeStart) return 1;
  if (ageSeconds >= DECAL_CONSTANTS.DECAL_LIFETIME) return 0;
  return 1 - (ageSeconds - fadeStart) / DECAL_CONSTANTS.FADE_DURATION;
};

/** Whether a decal of the given age has fully expired. */
export const isDecalExpired = (ageSeconds: number): boolean =>
  Number.isFinite(ageSeconds) &&
  ageSeconds >= DECAL_CONSTANTS.DECAL_LIFETIME;

/**
 * Sanitize a frame delta for decal ageing: clamped to [0, 1]s so a
 * background-tab hiccup cannot instantly expire every decal.
 */
export const sanitizeDecalDelta = (delta: number): number =>
  Number.isFinite(delta) ? Math.min(1, Math.max(0, delta)) : 0;

/**
 * Generate blood splatter texture procedurally
 *
 * Creates organic blood splatter shape with:
 * - Central blob
 * - Multiple lobes radiating outward
 * - Random droplets
 * - Alpha falloff for natural edges
 */
export const generateBloodTexture = (
  size: number,
  seed: number = Math.random() * 1000
): THREE.CanvasTexture => {
  const safeSize =
    Number.isFinite(size) && size > 0 ? Math.floor(size) : DECAL_CONSTANTS.TEXTURE_SIZE;
  const safeSeed = Number.isFinite(seed) ? seed : 0;

  const canvas = document.createElement("canvas");
  canvas.width = safeSize;
  canvas.height = safeSize;
  const ctx = canvas.getContext("2d");

  // In environments without a 2D context (SSR, odd test setups) return a
  // blank texture instead of throwing on null dereference.
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Pseudo-random generator with seed for variety
  const random = (() => {
    let s = safeSeed;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  })();

  const centerX = safeSize / 2;
  const centerY = safeSize / 2;

  // Clear canvas
  ctx.clearRect(0, 0, safeSize, safeSize);

  // Main blood pool blob - irregular shape. (BLOODLOSS_INDICATOR is a
  // numeric hex; assigning it directly to fillStyle was silently ignored
  // by the canvas, so splatters rendered default black.)
  ctx.fillStyle = toHexColor(KOREAN_COLORS.BLOODLOSS_INDICATOR);

  ctx.beginPath();
  const baseRadius = safeSize * 0.28;
  const points = 12;

  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const radiusVar = 0.7 + random() * 0.6; // 0.7 to 1.3
    const r = baseRadius * radiusVar;
    const x = centerX + Math.cos(angle) * r;
    const y = centerY + Math.sin(angle) * r;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();

  // Secondary lobes
  const lobes = 5 + Math.floor(random() * 3); // 5-7 lobes
  for (let i = 0; i < lobes; i++) {
    const angle = random() * Math.PI * 2;
    const dist = baseRadius * (0.8 + random() * 0.8);
    const lobeX = centerX + Math.cos(angle) * dist;
    const lobeY = centerY + Math.sin(angle) * dist;
    const lobeRadius = baseRadius * (0.25 + random() * 0.3);

    ctx.beginPath();
    ctx.arc(lobeX, lobeY, lobeRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Droplets
  const droplets = 15 + Math.floor(random() * 10); // 15-24 droplets
  for (let i = 0; i < droplets; i++) {
    const angle = random() * Math.PI * 2;
    const dist = baseRadius * (1.2 + random() * 1.5);
    const dropX = centerX + Math.cos(angle) * dist;
    const dropY = centerY + Math.sin(angle) * dist;
    const dropRadius = 1 + random() * 3;

    ctx.beginPath();
    ctx.arc(dropX, dropY, dropRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

/**
 * BloodDecals3D Component
 *
 * Renders blood splatter decals on the arena floor that persist after particle effects.
 * Decals fade out over 30 seconds and are limited to prevent performance issues.
 *
 * @example
 * ```tsx
 * const [decals, setDecals] = useState<BloodDecal[]>([]);
 *
 * // When blood particle settles
 * const addDecal = (x: number, z: number) => {
 *   setDecals(prev => [...prev.slice(-49), {
 *     id: generateId(),
 *     position: [x, z],
 *     rotation: Math.random() * Math.PI * 2,
 *     scale: 0.8 + Math.random() * 0.8,
 *     createdAt: Date.now(),
 *     age: 0,
 *     opacity: 1.0,
 *   }]);
 * };
 *
 * <BloodDecals3D
 *   decals={decals}
 *   enabled={violenceSettings.blood}
 *   isMobile={isMobile}
 *   onDecalExpired={(id) => {
 *     setDecals(prev => prev.filter(d => d.id !== id));
 *   }}
 * />
 * ```
 */
export const BloodDecals3D: React.FC<BloodDecals3DProps> = ({
  decals,
  enabled = true,
  isMobile = false,
  maxDecals,
  onDecalExpired,
}) => {
  const decalCap = resolveDecalCap(maxDecals);
  const textureSize = isMobile
    ? DECAL_CONSTANTS.TEXTURE_SIZE_MOBILE
    : DECAL_CONSTANTS.TEXTURE_SIZE;

  const visibleDecals = useMemo(
    () => (enabled ? selectVisibleDecals(decals, decalCap) : []),
    [decals, enabled, decalCap],
  );

  // Textures are created/disposed imperatively (not in useMemo — React may
  // discard memo values under StrictMode double-rendering, leaking GPU
  // textures, and there was no disposal path at all before).
  const texturesRef = useRef<Map<string, THREE.CanvasTexture>>(new Map());
  const notifiedRef = useRef<Set<string>>(new Set());
  // Seconds accumulated internally per decal since it was first seen.
  // Parents typically never advance `decal.age`, so expiry/opacity must be
  // driven by elapsed frame time here: effectiveAge = propAge + accumulated.
  const accumulatedAgeRef = useRef<Map<string, number>>(new Map());

  const effectiveAge = (decal: BloodDecal): number => {
    const base = Number.isFinite(decal.age) ? decal.age : 0;
    return base + (accumulatedAgeRef.current.get(decal.id) ?? 0);
  };

  // Render reads textures from state (refs may not be read during render);
  // the ref mirrors the same map for effect-side create/dispose work.
  const [textures, setTextures] = useState<Map<string, THREE.CanvasTexture>>(
    () => new Map(),
  );

  useEffect(() => {
    const current = texturesRef.current;
    const wanted = new Set(visibleDecals.map((d) => d.id));
    let changed = false;

    visibleDecals.forEach((decal) => {
      if (!current.has(decal.id)) {
        current.set(decal.id, generateBloodTexture(textureSize, decal.id.length * 7919 + decal.rotation * 1000));
        changed = true;
      }
    });

    current.forEach((texture, id) => {
      if (!wanted.has(id)) {
        texture.dispose();
        current.delete(id);
        changed = true;
      }
    });

    if (changed) {
      setTextures(new Map(current));
    }
    // Forget expiry notifications/accumulated age for decals that are gone
    // (an id reused later must be allowed to notify again).
    notifiedRef.current.forEach((id) => {
      if (!wanted.has(id)) notifiedRef.current.delete(id);
    });
    accumulatedAgeRef.current.forEach((_, id) => {
      if (!wanted.has(id)) accumulatedAgeRef.current.delete(id);
    });
  }, [visibleDecals, textureSize]);

  useEffect(() => {
    const textures = texturesRef.current;
    return () => {
      textures.forEach((texture) => texture.dispose());
      textures.clear();
    };
  }, []);

  useFrame((_, delta) => {
    if (!enabled) return;
    const safeDelta = sanitizeDecalDelta(delta);

    // Advance accumulated ages and notify once when each decal crosses
    // the lifetime.
    visibleDecals.forEach((decal) => {
      const accumulated =
        (accumulatedAgeRef.current.get(decal.id) ?? 0) + safeDelta;
      accumulatedAgeRef.current.set(decal.id, accumulated);
      const nextAge = effectiveAge(decal);
      if (
        isDecalExpired(nextAge) &&
        !notifiedRef.current.has(decal.id)
      ) {
        notifiedRef.current.add(decal.id);
        onDecalExpired?.(decal.id);
      }
    });
  });

  if (!enabled || visibleDecals.length === 0) {
    return null;
  }

  return (
    <>
      {visibleDecals.map((decal) => {
        const texture = textures.get(decal.id);
        // Opacity follows the parent-owned `age` prop; internal frame
        // accumulation (above) additionally guarantees the expiry callback
        // fires even when parents never advance `age` themselves.
        const opacity = computeDecalOpacity(decal.age);
        const modelScale =
          Number.isFinite(decal.scale) && decal.scale > 0 ? decal.scale : 1;
        const rotation = Number.isFinite(decal.rotation) ? decal.rotation : 0;
        const position = Array.isArray(decal.position) ? decal.position : [0, 0];
        const px = Number.isFinite(position[0]) ? position[0] : 0;
        const pz = Number.isFinite(position[1]) ? position[1] : 0;

        return (
          <mesh
            key={decal.id}
            position={[px, 0.01, pz]}
            rotation={[-Math.PI / 2, 0, rotation]}
            scale={[modelScale, modelScale, modelScale]}
          >
            <planeGeometry args={[1, 1]} />
            {texture ? (
              <meshBasicMaterial
                map={texture}
                transparent
                opacity={opacity}
                depthWrite={false}
              />
            ) : (
              <meshBasicMaterial
                color={KOREAN_COLORS.BLOODLOSS_INDICATOR}
                transparent
                opacity={opacity}
                depthWrite={false}
              />
            )}
          </mesh>
        );
      })}
    </>
  );
};

export default BloodDecals3D;
