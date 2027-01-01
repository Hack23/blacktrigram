/**
 * Rain-wet dojang floor.
 *
 * Extends MeshStandardMaterial with an analytic reflection: each fragment
 * mirrors its view ray into the skyline image and onto the neon rectangles.
 * That gives view-dependent reflections without rendering the scene twice.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 젖은도장바닥재질
 */

import * as THREE from "three";
import { SKYLINE } from "./rooftopGeometry";
import type { SignSpec } from "./rooftopLayout";

export interface WetFloorOptions {
  /** Neon signs mirrored by the floor */
  readonly signs: readonly SignSpec[];
  readonly worldWidth: number;
  readonly worldDepth: number;
  /** Skip the per-fragment reflections on weak GPUs */
  readonly reflections: boolean;
  /** Archetype tint multiplied over the streamed floor texture. */
  readonly tint?: number;
}

export interface WetFloorMaterial {
  readonly material: THREE.MeshStandardMaterial;
  /** Advance the animated ripple/reflection shader. */
  readonly setTime: (time: number) => void;
  readonly setTextures: (tile: THREE.Texture | null, skyline: THREE.Texture | null) => void;
}

/** Floor color until the tile texture has streamed in. */
const FLOOR_BASE_COLOR = 0x1b2329;

const VERTEX_HEAD = "varying vec3 vFloorWorld;\n";
const VERTEX_WORLD = `#include <begin_vertex>
  vFloorWorld = (modelMatrix * vec4(position, 1.0)).xyz;`;

const FRAGMENT_HEAD = `
varying vec3 vFloorWorld;
uniform vec2 uArena;
#ifdef WET_REFLECTIONS
  uniform sampler2D uSkyline;
  uniform float uSkylineReady;
  uniform float uTime;
  uniform vec4 uSignRect[SIGN_COUNT];
  uniform float uSignZ[SIGN_COUNT];
  uniform vec3 uSignColor[SIGN_COUNT];

  float floorHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float floorNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(floorHash(i), floorHash(i + vec2(1.0, 0.0)), f.x),
      mix(floorHash(i + vec2(0.0, 1.0)), floorHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec3 floorReflection() {
    vec2 p = vFloorWorld.xz;
    float puddle = smoothstep(0.5, 0.72, floorNoise(p * 0.7) * 0.7 + floorNoise(p * 1.9) * 0.3);
    vec2 ripple = vec2(
      floorNoise(p * 11.0 + vec2(uTime * 0.7, 0.0)),
      floorNoise(p * 11.0 + vec2(37.0, -uTime * 0.7))
    ) - 0.5;
    vec3 view = normalize(vFloorWorld - cameraPosition);
    vec3 ray = normalize(vec3(view.x, -view.y, view.z) + vec3(ripple.x, 0.0, ripple.y) * mix(0.09, 0.015, puddle));
    float fresnel = pow(1.0 - ray.y, 3.0);
    float strength = mix(0.16, 0.72, puddle) * mix(0.3, 1.0, fresnel);

    vec2 skyUv = vec2(
      0.5 + atan(ray.x, -ray.z) / SKYLINE_ARC,
      SKYLINE_HORIZON + ray.y / max(length(ray.xz), 0.001) * SKYLINE_SLOPE);
    vec3 light = texture2D(uSkyline, skyUv, 2.0).rgb * uSkylineReady;

    if (ray.z < -0.05) {
      for (int i = 0; i < SIGN_COUNT; i++) {
        float t = (uSignZ[i] - vFloorWorld.z) / ray.z;
        if (t <= 0.0) continue;
        vec2 outside = max(abs(vFloorWorld.xy + ray.xy * t - uSignRect[i].xy) - uSignRect[i].zw, 0.0);
        light += uSignColor[i] * exp(-outside.x * 5.0 - outside.y * 1.3);
      }
    }
    float shimmer = 0.94 + 0.06 * sin(uTime * 1.8 + p.x * 2.0 + p.y * 1.5);
    return light * strength * shimmer;
  }
#endif
`;

const FRAGMENT_COLOR = `#include <color_fragment>
  // The fight area is swept clean; the roof around it falls into shadow.
  vec2 floorEdge = smoothstep(uArena, uArena + 0.12, abs(vFloorWorld.xz));
  diffuseColor.rgb *= mix(1.0, 0.45, max(floorEdge.x, floorEdge.y));`;

const FRAGMENT_LIGHT = `#include <emissivemap_fragment>
  #ifdef WET_REFLECTIONS
    totalEmissiveRadiance += floorReflection();
  #endif`;

export function createWetFloorMaterial({
  signs,
  worldWidth,
  worldDepth,
  reflections,
  tint = 0xffffff,
}: WetFloorOptions): WetFloorMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: FLOOR_BASE_COLOR,
    roughness: 0.62,
    metalness: 0.15,
  });
  const uniforms = {
    uArena: { value: new THREE.Vector2(worldWidth / 2, worldDepth / 2) },
    uSkyline: { value: null as THREE.Texture | null },
    uSkylineReady: { value: 0 },
    uTime: { value: 0 },
    uSignRect: {
      value: signs.map(({ position, width, height }) =>
        new THREE.Vector4(position[0], position[1], width / 2, height / 2)),
    },
    uSignZ: { value: signs.map(({ position }) => position[2]) },
    uSignColor: { value: signs.map(({ color }) => new THREE.Color(color).multiplyScalar(0.75)) },
  };

  material.defines = {
    ...material.defines,
    ...(reflections && signs.length > 0 && {
      WET_REFLECTIONS: "",
      SIGN_COUNT: signs.length,
      SKYLINE_ARC: SKYLINE.arc.toFixed(5),
      SKYLINE_HORIZON: SKYLINE.horizon.toFixed(5),
      SKYLINE_SLOPE: (SKYLINE.radius / SKYLINE.height).toFixed(5),
    }),
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = (VERTEX_HEAD + shader.vertexShader)
      .replace("#include <begin_vertex>", VERTEX_WORLD);
    shader.fragmentShader = (FRAGMENT_HEAD + shader.fragmentShader)
      .replace("#include <color_fragment>", FRAGMENT_COLOR)
      .replace("#include <emissivemap_fragment>", FRAGMENT_LIGHT);
  };
  // Three.js caches programs by this key. Include every define that changes
  // the generated GLSL; otherwise two arenas with different sign counts or
  // reflection quality can incorrectly share a compiled program.
  const programCacheKey = reflections && signs.length > 0
    ? `wet-dojang-floor:reflections:signs-${signs.length}`
    : "wet-dojang-floor:plain";
  material.customProgramCacheKey = () => programCacheKey;

  return {
    material,
    setTime: (time) => {
      uniforms.uTime.value = time;
    },
    setTextures: (tile, skyline) => {
      if (material.map !== tile) {
        material.map = tile;
        material.color.set(tile ? tint : FLOOR_BASE_COLOR);
        material.needsUpdate = true;
      }
      uniforms.uSkyline.value = skyline;
      uniforms.uSkylineReady.value = skyline ? 1 : 0;
    },
  };
}
