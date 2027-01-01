/**
 * Procedural fabric texture generation for realistic clothing
 *
 * **Korean**: 절차적 직물 텍스처 (Procedural Fabric Textures)
 *
 * Generates canvas-based textures for realistic dobok (도복) martial arts
 * uniform rendering without external image assets. Uses Three.js CanvasTexture
 * for efficient GPU-based texture mapping.
 *
 * **Features**:
 * - Procedural weave patterns for fabric realism
 * - Normal maps for surface detail and depth
 * - Roughness maps for material variation
 * - Memory-safe with proper cleanup
 *
 * @module utils/fabricTextures
 * @category Visual Effects
 * @korean 직물텍스처유틸
 */

import * as THREE from "three";

/**
 * Fabric texture configuration
 */
export interface FabricTextureConfig {
  /** Base color for the fabric */
  readonly baseColor: string;
  /** Weave pattern density (higher = finer weave) */
  readonly weaveDensity: number;
  /** Texture resolution (power of 2 recommended) */
  readonly resolution: number;
  /** Thread variation intensity (0-1) */
  readonly threadVariation: number;
  /** Whether to generate normal map */
  readonly generateNormalMap: boolean;
  /** Whether to generate roughness map */
  readonly generateRoughnessMap: boolean;
}

/**
 * Generated fabric texture set
 */
export interface FabricTextureSet {
  /** Color/diffuse map */
  readonly colorMap: THREE.CanvasTexture;
  /** Normal map for surface detail (optional) */
  readonly normalMap?: THREE.CanvasTexture;
  /** Roughness map for material variation (optional) */
  readonly roughnessMap?: THREE.CanvasTexture;
  /** Cleanup function to dispose all textures */
  readonly dispose: () => void;
}

/**
 * Default fabric texture configurations for different materials
 */
export const FABRIC_PRESETS: Record<string, Partial<FabricTextureConfig>> = {
  /** Traditional cotton dobok (도복) */
  dobok: {
    weaveDensity: 32,
    threadVariation: 0.15,
    resolution: 256,
    generateNormalMap: true,
    generateRoughnessMap: true,
  },
  /** Tactical synthetic fabric */
  tactical: {
    weaveDensity: 48,
    threadVariation: 0.08,
    resolution: 256,
    generateNormalMap: true,
    generateRoughnessMap: true,
  },
  /** Leather material */
  leather: {
    weaveDensity: 16,
    threadVariation: 0.25,
    resolution: 256,
    generateNormalMap: true,
    generateRoughnessMap: false,
  },
  /** Silk/satin material */
  silk: {
    weaveDensity: 64,
    threadVariation: 0.05,
    resolution: 256,
    generateNormalMap: true,
    generateRoughnessMap: true,
  },
};

/** Grey used when a fabric base color cannot be parsed as hex. */
const FALLBACK_RGB = { r: 128, g: 128, b: 128 } as const;

/**
 * Convert a hex color (#rgb, #rrggbb, with or without '#') to RGB components.
 * Returns null for anything that is not a valid hex color so callers can
 * fall back consistently instead of mixing a grey thread color with the
 * original (invalid) CSS color as the canvas fill.
 */
export const hexToRgb = (
  hex: string,
): { r: number; g: number; b: number } | null => {
  if (typeof hex !== "string") return null;
  const trimmed = hex.trim();

  const short = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(trimmed);
  if (short) {
    return {
      r: parseInt(short[1] + short[1], 16),
      g: parseInt(short[2] + short[2], 16),
      b: parseInt(short[3] + short[3], 16),
    };
  }

  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(trimmed);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
};

/**
 * Normalize any base color input to a lowercase `#rrggbb` string, falling
 * back to mid-grey for unparseable input. Using the normalized value for
 * both the canvas fill and the thread calculations keeps them consistent
 * (previously an invalid color filled with the browser-default black while
 * threads were drawn in grey).
 */
export const sanitizeFabricColor = (baseColor: string): string => {
  const rgb = hexToRgb(baseColor) ?? FALLBACK_RGB;
  const component = (value: number): string =>
    value.toString(16).padStart(2, "0");
  return `#${component(rgb.r)}${component(rgb.g)}${component(rgb.b)}`;
};

/**
 * Simple seeded random for reproducible textures, always in [0, 1).
 * Non-finite seeds return 0 rather than poisoning downstream color math.
 */
export const seededRandom = (seed: number): number => {
  if (!Number.isFinite(seed)) return 0;
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

/** Round + clamp an integer-ish config value, falling back when non-finite. */
const clampInt = (
  value: number,
  min: number,
  max: number,
  fallback: number,
): number => {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
};

/**
 * Merge a preset/custom partial config with safe defaults and clamp every
 * numeric field to its sane range. Guards against degenerate canvases
 * (0/negative resolution or weave density → infinite thread width and
 * runaway loops) and absurd allocations (e.g. resolution 99999) from
 * untyped callers or saved content.
 */
export const normalizeFabricConfig = (
  baseColor: string,
  preset?: Partial<FabricTextureConfig> | string,
): FabricTextureConfig => {
  const presetConfig =
    typeof preset === "string" ? FABRIC_PRESETS[preset] : preset;

  const threadVariation = presetConfig?.threadVariation ?? 0.15;
  return {
    baseColor: sanitizeFabricColor(baseColor),
    weaveDensity: clampInt(presetConfig?.weaveDensity ?? 32, 1, 128, 32),
    resolution: clampInt(presetConfig?.resolution ?? 256, 16, 1024, 256),
    threadVariation: Number.isFinite(threadVariation)
      ? Math.min(1, Math.max(0, threadVariation))
      : 0.15,
    generateNormalMap: presetConfig?.generateNormalMap ?? true,
    generateRoughnessMap: presetConfig?.generateRoughnessMap ?? true,
  };
};

/**
 * Check if we're in a browser environment with canvas support
 */
const canCreateCanvas = (): boolean => {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return canvas.getContext("2d") !== null;
  } catch {
    return false;
  }
};

/**
 * Create a fallback texture for test environments
 * Uses a minimal texture that works in all environments
 */
const createFallbackTexture = (): THREE.CanvasTexture => {
  // In test environments, THREE mocks may not have all features
  // Create a minimal mock that satisfies the interface. Accessing a missing
  // export on a vi.mock("three") module throws (Vitest), so probe the
  // constructors explicitly instead of relying on try/catch alone.
  try {
    // Access itself can throw on partial mocks (Vitest throws for missing
    // exports), so the probe lives inside the try.
    const DataTextureCtor = (
      THREE as { DataTexture?: typeof THREE.DataTexture }
    ).DataTexture;
    if (typeof DataTextureCtor === "function") {
      const data = new Uint8Array([128, 128, 128, 255]);
      const format =
        (THREE.RGBAFormat as THREE.PixelFormat | undefined) ??
        (1028 as THREE.PixelFormat);
      const dataTexture = new DataTextureCtor(data, 1, 1, format);
      dataTexture.needsUpdate = true;
      return dataTexture as unknown as THREE.CanvasTexture;
    }
  } catch {
    // fall through to the ultimate fallback below
  }
  // Ultimate fallback - create a minimal mock texture object
  // Use numeric constants instead of THREE constants for test compatibility
  const mockTexture = {
    dispose: () => {},
    needsUpdate: true,
    wrapS: 1000, // THREE.RepeatWrapping value
    wrapT: 1000,
    repeat: { set: () => {} },
    uuid: "mock-fabric-texture",
    isTexture: true,
  };
  return mockTexture as unknown as THREE.CanvasTexture;
};

/**
 * Wrap a painted canvas in a `THREE.CanvasTexture`.
 *
 * DOM canvas support (`canCreateCanvas`) does not guarantee the THREE
 * constructor exists: partial `three` mocks used by screen tests omit
 * `CanvasTexture`, and constructing it threw, crashing every fighter
 * render under those mocks. Probe the constructor and degrade to the
 * fallback texture so clothing still renders (untextured) instead of
 * taking down the whole screen.
 */
const toCanvasTexture = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
  try {
    // Access itself can throw on partial mocks (Vitest throws for missing
    // exports), so the probe lives inside the try.
    const CanvasTextureCtor = (
      THREE as { CanvasTexture?: typeof THREE.CanvasTexture }
    ).CanvasTexture;
    if (typeof CanvasTextureCtor === "function") {
      const texture = new CanvasTextureCtor(canvas);
      const repeatWrapping =
        (THREE.RepeatWrapping as THREE.Wrapping | undefined) ??
        (1000 as THREE.Wrapping);
      texture.wrapS = repeatWrapping;
      texture.wrapT = repeatWrapping;
      texture.repeat?.set(4, 4); // Tile the texture
      texture.needsUpdate = true;
      return texture;
    }
  } catch {
    // fall through to the fallback below
  }
  return createFallbackTexture();
};

/**
 * Generate a procedural fabric weave color map
 *
 * Creates a canvas-based texture with realistic thread patterns
 * simulating woven fabric like cotton dobok material.
 *
 * @param config - Fabric texture configuration
 * @returns CanvasTexture with weave pattern
 *
 * @korean 직물색상맵생성
 */
const generateFabricColorMap = (
  config: FabricTextureConfig,
): THREE.CanvasTexture => {
  // Return fallback for test environments without canvas support
  if (!canCreateCanvas()) {
    return createFallbackTexture();
  }

  const { baseColor, weaveDensity, resolution, threadVariation } = config;

  const canvas = document.createElement("canvas");
  canvas.width = resolution;
  canvas.height = resolution;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return createFallbackTexture();
  }

  const rgb = hexToRgb(baseColor) ?? FALLBACK_RGB;

  // Fill base color (normalized so invalid input falls back to the same
  // grey used for the thread calculations instead of canvas-default black)
  ctx.fillStyle = sanitizeFabricColor(baseColor);
  ctx.fillRect(0, 0, resolution, resolution);

  // Create weave pattern
  const threadWidth = resolution / weaveDensity;

  // Horizontal threads (weft)
  for (let y = 0; y < weaveDensity; y++) {
    const yPos = y * threadWidth;
    const variation = (seededRandom(y * 17) - 0.5) * threadVariation * 255;

    const r = Math.max(0, Math.min(255, rgb.r + variation));
    const g = Math.max(0, Math.min(255, rgb.g + variation));
    const b = Math.max(0, Math.min(255, rgb.b + variation));

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;

    // Draw thread with slight offset pattern
    for (let x = 0; x < weaveDensity; x++) {
      const xPos = x * threadWidth;
      // Alternating over/under pattern
      if ((x + y) % 2 === 0) {
        ctx.fillRect(xPos, yPos, threadWidth * 0.95, threadWidth * 0.45);
      }
    }
  }

  // Vertical threads (warp)
  for (let x = 0; x < weaveDensity; x++) {
    const xPos = x * threadWidth;
    const variation = (seededRandom(x * 31) - 0.5) * threadVariation * 255;

    const r = Math.max(0, Math.min(255, rgb.r + variation * 0.8));
    const g = Math.max(0, Math.min(255, rgb.g + variation * 0.8));
    const b = Math.max(0, Math.min(255, rgb.b + variation * 0.8));

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;

    for (let y = 0; y < weaveDensity; y++) {
      const yPos = y * threadWidth;
      // Opposite pattern for weave effect
      if ((x + y) % 2 === 1) {
        ctx.fillRect(xPos, yPos, threadWidth * 0.45, threadWidth * 0.95);
      }
    }
  }

  return toCanvasTexture(canvas);
};

/**
 * Generate a normal map for fabric surface detail
 *
 * Creates subtle bumps and ridges that simulate thread
 * texture on the fabric surface for enhanced realism.
 *
 * @param config - Fabric texture configuration
 * @returns CanvasTexture normal map
 *
 * @korean 법선맵생성
 */
const generateFabricNormalMap = (
  config: FabricTextureConfig,
): THREE.CanvasTexture => {
  // Return fallback for test environments without canvas support
  if (!canCreateCanvas()) {
    return createFallbackTexture();
  }

  const { weaveDensity, resolution } = config;

  const canvas = document.createElement("canvas");
  canvas.width = resolution;
  canvas.height = resolution;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return createFallbackTexture();
  }

  // Neutral normal (pointing straight out)
  ctx.fillStyle = "rgb(128, 128, 255)";
  ctx.fillRect(0, 0, resolution, resolution);

  const threadWidth = resolution / weaveDensity;

  // Create normal variations for weave pattern
  for (let y = 0; y < weaveDensity; y++) {
    for (let x = 0; x < weaveDensity; x++) {
      const xPos = x * threadWidth;
      const yPos = y * threadWidth;

      // Create subtle normal variation based on weave position
      if ((x + y) % 2 === 0) {
        // Horizontal thread - slight upward normal
        ctx.fillStyle = "rgb(128, 140, 255)";
        ctx.fillRect(xPos, yPos, threadWidth * 0.9, threadWidth * 0.4);
      } else {
        // Vertical thread - slight rightward normal
        ctx.fillStyle = "rgb(140, 128, 255)";
        ctx.fillRect(xPos, yPos, threadWidth * 0.4, threadWidth * 0.9);
      }

      // Thread edge highlights
      const edgeIntensity = 20;
      ctx.fillStyle = `rgb(${128 + edgeIntensity}, ${128 + edgeIntensity}, 255)`;
      ctx.fillRect(xPos, yPos, threadWidth * 0.1, threadWidth);
      ctx.fillRect(xPos, yPos, threadWidth, threadWidth * 0.1);
    }
  }

  return toCanvasTexture(canvas);
};

/**
 * Generate a roughness map for fabric material variation
 *
 * Creates subtle roughness variations that simulate the
 * different reflective properties of woven threads.
 *
 * @param config - Fabric texture configuration
 * @returns CanvasTexture roughness map
 *
 * @korean 거칠기맵생성
 */
const generateFabricRoughnessMap = (
  config: FabricTextureConfig,
): THREE.CanvasTexture => {
  // Return fallback for test environments without canvas support
  if (!canCreateCanvas()) {
    return createFallbackTexture();
  }

  const { weaveDensity, resolution, threadVariation } = config;

  const canvas = document.createElement("canvas");
  canvas.width = resolution;
  canvas.height = resolution;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return createFallbackTexture();
  }

  // Base roughness (white = rough, black = smooth)
  ctx.fillStyle = "rgb(180, 180, 180)";
  ctx.fillRect(0, 0, resolution, resolution);

  const threadWidth = resolution / weaveDensity;

  // Create roughness variation for weave pattern
  for (let y = 0; y < weaveDensity; y++) {
    for (let x = 0; x < weaveDensity; x++) {
      const xPos = x * threadWidth;
      const yPos = y * threadWidth;

      // Random roughness variation per thread
      const variation = seededRandom(x * 13 + y * 29) * threadVariation * 50;
      const roughness = Math.max(128, Math.min(230, 180 + variation));

      ctx.fillStyle = `rgb(${roughness}, ${roughness}, ${roughness})`;
      ctx.fillRect(xPos, yPos, threadWidth * 0.9, threadWidth * 0.9);

      // Thread gaps are slightly smoother
      ctx.fillStyle = "rgb(160, 160, 160)";
      ctx.fillRect(
        xPos + threadWidth * 0.9,
        yPos,
        threadWidth * 0.1,
        threadWidth,
      );
      ctx.fillRect(
        xPos,
        yPos + threadWidth * 0.9,
        threadWidth,
        threadWidth * 0.1,
      );
    }
  }

  return toCanvasTexture(canvas);
};

/**
 * Generate complete fabric texture set with all maps
 *
 * Creates a set of textures (color, normal, roughness) for
 * realistic fabric rendering with proper memory management.
 *
 * @param baseColor - Base color for the fabric (hex string)
 * @param preset - Preset name or custom config
 * @returns FabricTextureSet with all generated textures
 *
 * @example
 * ```typescript
 * const textures = generateFabricTextureSet("#2d2d2d", "dobok");
 *
 * const material = new THREE.MeshPhysicalMaterial({
 *   map: textures.colorMap,
 *   normalMap: textures.normalMap,
 *   roughnessMap: textures.roughnessMap,
 * });
 *
 * // Cleanup when done
 * textures.dispose();
 * ```
 *
 * @korean 완전직물텍스처세트생성
 */
export const generateFabricTextureSet = (
  baseColor: string,
  preset: keyof typeof FABRIC_PRESETS | Partial<FabricTextureConfig> = "dobok",
): FabricTextureSet => {
  // Merge preset with defaults and clamp everything to sane ranges
  // (unknown preset names and degenerate numbers included).
  const config = normalizeFabricConfig(baseColor, preset);

  // Generate textures
  const colorMap = generateFabricColorMap(config);
  const normalMap = config.generateNormalMap
    ? generateFabricNormalMap(config)
    : undefined;
  const roughnessMap = config.generateRoughnessMap
    ? generateFabricRoughnessMap(config)
    : undefined;

  // Cleanup function (idempotent: repeated unmount/dispose calls in React
  // StrictMode double-invoke effects, and disposing twice is pointless).
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    colorMap.dispose();
    normalMap?.dispose();
    roughnessMap?.dispose();
  };

  return {
    colorMap,
    normalMap,
    roughnessMap,
    dispose,
  };
};

export default generateFabricTextureSet;
