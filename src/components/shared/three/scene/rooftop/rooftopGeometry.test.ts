import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { createRainGeometry, createRainMaterial, disposeRainResources, RAIN_HEIGHT } from "./rain";
import {
  createGiwaRoofGeometry,
  createLanternGeometry,
  createRingsGeometry,
  createSegmentedRingGeometry,
  createSkylineGeometry,
  createStructureGeometry,
  createTaegeukGeometry,
  SKYLINE,
} from "./rooftopGeometry";
import { createRooftopLayout } from "./rooftopLayout";
import { createWetFloorMaterial } from "./wetFloorMaterial";

const getBounds = (geometry: THREE.BufferGeometry): THREE.Box3 => {
  geometry.computeBoundingBox();
  if (!geometry.boundingBox) throw new Error("Missing bounds");
  return geometry.boundingBox;
};
const hasFiniteValues = (geometry: THREE.BufferGeometry): boolean =>
  Object.values(geometry.attributes).every(({ array }) => Array.from(array).every(Number.isFinite));

describe("rooftop geometry", () => {
  it("bakes position, rotation and color of every part into one mesh", () => {
    const geometry = createStructureGeometry([
      { shape: "box", size: [2, 1, 1], position: [5, 0, 0], rotation: [0, 0, Math.PI / 2], color: 0xff0000 },
      { shape: "cylinder", size: [0.5, 2, 0.5], position: [-5, 1, 0], color: 0x0000ff },
    ]);
    const bounds = getBounds(geometry);
    expect(bounds.max.x).toBeCloseTo(5.5);
    expect(bounds.min.x).toBeCloseTo(-5.5, 1);
    expect(bounds.max.y).toBeCloseTo(2);
    const color = geometry.getAttribute("color");
    expect([color.getX(0), color.getY(0), color.getZ(0)]).toEqual([1, 0, 0]);
    expect(color.getZ(color.count - 1)).toBe(1);
  });

  it("bakes world-planar UVs so the detail texture keeps a real-world scale", () => {
    const geometry = createStructureGeometry([
      { shape: "box", size: [2, 1, 1], position: [5, 0.5, 0], color: 0xff0000 },
      { shape: "cylinder", size: [0.2, 1, 0.2], position: [-5, 0.5, 0], color: 0x0000ff },
    ]);
    const uv = geometry.getAttribute("uv");
    expect(uv).toBeDefined();
    expect(hasFiniteValues(geometry)).toBe(true);
    // A box-face UV spans exactly its world size times the planar scale,
    // so some coordinates leave the 0-1 range and wrap the detail texture.
    let maxUV = 0;
    for (let i = 0; i < uv.count; i++) maxUV = Math.max(maxUV, uv.getX(i), uv.getY(i));
    expect(maxUV).toBeGreaterThan(1.5);
  });

  it.each([
    ["roof", () => createGiwaRoofGeometry(6.5, 1.5)],
    ["taegeuk", () => createTaegeukGeometry(1, 0xff0000, 0x0000ff)],
    ["rings", () => createRingsGeometry([1, 2], 0.05)],
    ["energy ring", () => createSegmentedRingGeometry(2, 0.08)],
    ["lantern", createLanternGeometry],
    ["skyline", createSkylineGeometry],
    ["rain", () => createRainGeometry(50, 26)],
  ])("creates a valid %s", (_, create) => {
    const geometry = create();
    expect(geometry.getAttribute("position").count).toBeGreaterThan(0);
    expect(hasFiniteValues(geometry)).toBe(true);
  });

  it("lays floor inlays flat, facing up", () => {
    for (const geometry of [
      createTaegeukGeometry(1, 0xff0000, 0x0000ff),
      createRingsGeometry([1], 0.05),
      createSegmentedRingGeometry(1, 0.05),
    ]) {
      const { min, max } = getBounds(geometry);
      expect(max.y - min.y).toBeCloseTo(0);
      expect(max.x).toBeGreaterThan(0.95);
      expect(geometry.getAttribute("normal").getY(0)).toBeCloseTo(1);
    }
  });

  it("maps the image horizon to eye height", () => {
    const geometry = createSkylineGeometry();
    const [position, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
    const horizon = Array.from({ length: uv.count }, (_, index) => index)
      .filter((index) => Math.abs(uv.getY(index) - SKYLINE.horizon) < 1e-6);
    expect(horizon.length).toBeGreaterThan(0);
    for (const index of horizon) expect(position.getY(index)).toBeCloseTo(SKYLINE.eyeHeight);
  });

  it("spreads the rain over the whole volume", () => {
    const { min, max } = getBounds(createRainGeometry(300, 20));
    expect(min.x).toBeLessThan(-9);
    expect(max.x).toBeGreaterThan(9);
    expect(min.y).toBeGreaterThanOrEqual(0);
    expect(max.y).toBeLessThanOrEqual(RAIN_HEIGHT);
    const material = createRainMaterial();
    expect(material.depthWrite).toBe(false);
    material.dispose();
  });

  it("releases rain geometry and material together", () => {
    const geometry = createRainGeometry(10, 20);
    const material = createRainMaterial();
    const disposeGeometry = vi.spyOn(geometry, "dispose");
    const disposeMaterial = vi.spyOn(material, "dispose");

    disposeRainResources(geometry, material);
    expect(disposeGeometry).toHaveBeenCalledTimes(1);
    expect(disposeMaterial).toHaveBeenCalledTimes(1);
  });
});

describe("wet floor", () => {
  const { signs } = createRooftopLayout(10, 7.5);
  const compile = (material: THREE.MeshStandardMaterial) => {
    const shader = {
      uniforms: {} as Record<string, THREE.IUniform>,
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    material.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    return shader;
  };

  // Fails if a three.js update renames the shader chunks the floor hooks into.
  it("injects its code into the standard shader", () => {
    const { material } = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: true });
    const shader = compile(material);
    expect(shader.vertexShader).toContain("vFloorWorld = ");
    expect(shader.fragmentShader).toContain("floorEdge");
    expect(shader.fragmentShader).toContain("totalEmissiveRadiance += floorReflection()");
    expect(shader.fragmentShader).toContain("uniform float uTime");
    expect(material.defines?.SIGN_COUNT).toBe(signs.length);
    expect(shader.uniforms.uArena.value.toArray()).toEqual([5, 3.75]);
  });

  it("advances ripple time through a uniform without recompiling", () => {
    const floor = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: true });
    const { uniforms } = compile(floor.material);
    const cacheKey = floor.material.customProgramCacheKey();

    floor.setTime(2.5);
    expect(uniforms.uTime.value).toBe(2.5);
    expect(floor.material.customProgramCacheKey()).toBe(cacheKey);
  });

  it("skips reflections on weak GPUs", () => {
    const { material } = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: false });
    expect(material.defines).not.toHaveProperty("WET_REFLECTIONS");
  });

  it("separates shader programs when reflection defines change", () => {
    const reflective = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: true });
    const plain = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: false });
    const fewerSigns = createWetFloorMaterial({ signs: signs.slice(0, 2), worldWidth: 10, worldDepth: 7.5, reflections: true });

    expect(reflective.material.customProgramCacheKey()).not.toBe(plain.material.customProgramCacheKey());
    expect(reflective.material.customProgramCacheKey()).not.toBe(fewerSigns.material.customProgramCacheKey());
  });

  it("swaps the fallback color for the textures when they arrive", () => {
    const { material, setTextures } = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: true });
    const { uniforms } = compile(material);
    const [tile, skyline] = [new THREE.Texture(), new THREE.Texture()];
    expect(uniforms.uSkylineReady.value).toBe(0);
    setTextures(tile, skyline);
    expect(material.map).toBe(tile);
    expect(material.color.getHex()).toBe(0xffffff);
    expect(uniforms.uSkyline.value).toBe(skyline);
    expect(uniforms.uSkylineReady.value).toBe(1);
  });

  it("applies an archetype tint without changing the default floor", () => {
    const tinted = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: false, tint: 0x123456 });
    const plain = createWetFloorMaterial({ signs, worldWidth: 10, worldDepth: 7.5, reflections: false });
    tinted.setTextures(new THREE.Texture(), null);
    plain.setTextures(new THREE.Texture(), null);
    expect(tinted.material.color.getHex()).toBe(0x123456);
    expect(plain.material.color.getHex()).toBe(0xffffff);
  });
});
