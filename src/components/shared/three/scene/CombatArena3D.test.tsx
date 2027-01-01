/**
 * Renders the real arena scene graph; only the GPU and image loading are faked.
 */

import { createRoot, extend, type ReconcilerRoot } from "@react-three/fiber";
import { act } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRIGRAM_DATA } from "../../../../systems/trigram/types";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { KOREAN_COLORS } from "../../../../types/constants/colors";
import { CombatArena3D, type CombatArena3DProps } from "./CombatArena3D";
import { ARENA_QUALITY } from "./rooftop/arenaQuality";
import { getDojangTheme } from "./rooftop/archetypeDojangThemes";
import { getTrigramBars } from "./rooftop/trigramFloorLayout";

extend(THREE as unknown as Parameters<typeof extend>[0]);

describe("CombatArena3D", () => {
  let root: ReconcilerRoot<HTMLCanvasElement>;
  let scene: THREE.Scene;
  let advance: (time: number) => void;

  const show = (props: CombatArena3DProps = {}): Promise<void> => act(async () => {
    advance = root.render(<CombatArena3D {...props} />).getState().advance;
  });
  const find = <T extends THREE.Object3D>(name: string): T => {
    const object = scene.getObjectByName(name);
    if (!object) throw new Error(`Missing ${name}`);
    return object as T;
  };

  beforeEach(async () => {
    vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation(() => new THREE.Texture());
    scene = new THREE.Scene();
    root = createRoot(document.createElement("canvas"));
    const gl = { render: vi.fn(), setSize: vi.fn(), setPixelRatio: vi.fn() };
    await root.configure({ scene, gl: gl as unknown as THREE.WebGLRenderer, frameloop: "never" });
  });
  afterEach(async () => {
    await act(async () => { root.unmount(); });
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("is complete before any image has loaded", async () => {
    await show({ opponentArchetype: PlayerArchetype.MUSA });
    for (const name of ["seoul-skyline", "rooftop-deck", "trigram-bars", "trigram-energy-ring", "taegeuk", "gate-roof", "stairwell-bulkhead", "neon-sign-dojang", "archetype-prop-textures"]) {
      expect(find<THREE.Mesh>(name).isMesh, name).toBe(true);
    }
  });

  it.each(Object.values(PlayerArchetype))("renders textured props for %s on every tier", async (archetype) => {
    await show({ opponentArchetype: archetype, performanceTier: "low" });
    const props = find<THREE.Mesh>("archetype-prop-textures");
    expect(props.isMesh).toBe(true);
    expect(props.geometry.getAttribute("position").count).toBeGreaterThan(100);
    expect(props.geometry.getAttribute("uv")).toBeDefined();
    // Animated extras and the practical light are high-tier only.
    expect(scene.getObjectByName("prop-leds")).toBeUndefined();
    expect(scene.getObjectByName("archetype-practical-light")).toBeUndefined();

    await show({ opponentArchetype: archetype, performanceTier: "high" });
    expect(scene.getObjectByName("prop-leds")).toBeDefined();
    expect(scene.getObjectByName("archetype-practical-light")).toBeDefined();
  });

  it("adds the hacker holo ring and command radar only on capable tiers", async () => {
    await show({ opponentArchetype: PlayerArchetype.HACKER, performanceTier: "high" });
    expect(scene.getObjectByName("hacker-holo-ring")).toBeDefined();
    expect(scene.getObjectByName("command-radar-scanner")).toBeUndefined();

    await show({ opponentArchetype: PlayerArchetype.JEONGBO_YOWON, performanceTier: "high" });
    expect(scene.getObjectByName("command-radar-scanner")).toBeDefined();
    expect(scene.getObjectByName("hacker-holo-ring")).toBeUndefined();

    await show({ opponentArchetype: PlayerArchetype.HACKER, performanceTier: "low" });
    expect(scene.getObjectByName("hacker-holo-ring")).toBeUndefined();
  });

  it("applies the opponent's location theme to the atmosphere and arena metadata", async () => {
    const opponentArchetype = PlayerArchetype.HACKER;
    const theme = getDojangTheme(opponentArchetype);
    await show({ opponentArchetype });

    expect(scene.fog).toBeInstanceOf(THREE.Fog);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(theme.hazeColor);
    expect((scene.fog as THREE.Fog).near).toBe(theme.fogNear);
    expect((scene.fog as THREE.Fog).far).toBe(theme.fogFar);
    expect(find<THREE.Group>("rooftop-dojang").userData).toMatchObject({
      dojangArchetype: opponentArchetype,
      architecture: theme.architecture,
      location: theme.nameEnglish,
      motto: theme.signage.mottoEnglish,
    });
  });

  it.each([
    { archetype: PlayerArchetype.AMSALJA, architecture: "neon-rooftop", palace: false },
    { archetype: PlayerArchetype.MUSA, architecture: "palace", palace: true },
    { archetype: PlayerArchetype.HACKER, architecture: "penthouse", palace: false },
    { archetype: PlayerArchetype.JEONGBO_YOWON, architecture: "command", palace: false },
    { archetype: PlayerArchetype.JOJIK_POKRYEOKBAE, architecture: "dock", palace: false },
  ])("renders $archetype with its own $architecture silhouette", async ({ archetype, architecture, palace }) => {
    await show({ opponentArchetype: archetype });
    expect(find<THREE.Group>("rooftop-dojang").userData.architecture).toBe(architecture);
    expect(Boolean(scene.getObjectByName("gate-roof"))).toBe(palace);
    expect(Boolean(scene.getObjectByName("cheongsachorong"))).toBe(palace);
    const structures = find<THREE.Mesh<THREE.BufferGeometry>>("rooftop-structures");
    expect(structures.geometry.getAttribute("position").count).toBeGreaterThan(0);
    let drawCalls = 0;
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) drawCalls++;
    });
    expect(drawCalls).toBeLessThanOrEqual(18);
  });

  it("replaces the architecture cleanly when the opponent changes", async () => {
    await show({ opponentArchetype: PlayerArchetype.MUSA });
    expect(scene.getObjectByName("gate-roof")).toBeDefined();
    expect(scene.getObjectByName("cheongsachorong")).toBeDefined();

    await show({ opponentArchetype: PlayerArchetype.HACKER });
    expect(find<THREE.Group>("rooftop-dojang").userData.architecture).toBe("penthouse");
    expect(scene.getObjectByName("gate-roof")).toBeUndefined();
    expect(scene.getObjectByName("cheongsachorong")).toBeUndefined();

    await show({ opponentArchetype: PlayerArchetype.JOJIK_POKRYEOKBAE });
    expect(find<THREE.Group>("rooftop-dojang").userData.architecture).toBe("dock");
    expect(scene.getObjectByName("gate-roof")).toBeUndefined();
  });

  it("stays within a small draw call budget", async () => {
    await show({ performanceTier: "high", opponentArchetype: PlayerArchetype.MUSA });
    let drawCalls = 0;
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) drawCalls++;
    });
    expect(drawCalls).toBeLessThanOrEqual(18);
  });

  it("lights up only the trigram of the current stance and follows a change", async () => {
    const bars = getTrigramBars(1);
    const getLitStances = (): Set<TrigramStance> => {
      const mesh = find<THREE.InstancedMesh>("trigram-bars");
      const color = new THREE.Color();
      return new Set(bars.filter((_, index) => {
        mesh.getColorAt(index, color);
        return color.r > color.b; // gold instead of cyan
      }).map(({ stance }) => stance));
    };
    await show();
    expect(getLitStances()).toEqual(new Set());
    await show({ activeStance: TrigramStance.GEON });
    expect(getLitStances()).toEqual(new Set([TrigramStance.GEON]));
    await show({ activeStance: TrigramStance.GAM });
    expect(getLitStances()).toEqual(new Set([TrigramStance.GAM]));
  });

  it("colors and animates the stance-energy ring", async () => {
    await show({
      activeStance: TrigramStance.GAM,
      opponentArchetype: PlayerArchetype.HACKER,
    });
    const ring = find<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>("trigram-energy-ring");
    expect(ring.material.color.getHex()).toBe(TRIGRAM_DATA[TrigramStance.GAM].theme.primary);
    expect(ring.material.blending).toBe(THREE.AdditiveBlending);

    const initialRotation = ring.rotation.y;
    await act(async () => { advance(0.2); });
    expect(ring.rotation.y).toBeGreaterThan(initialRotation);

    await show({ opponentArchetype: PlayerArchetype.HACKER });
    expect(ring.material.color.getHex()).toBe(getDojangTheme(PlayerArchetype.HACKER).signage.primaryColor);
  });

  it("adds a stance-colored fill light only when the device can afford it", async () => {
    await show({ activeStance: TrigramStance.GAM, performanceTier: "high" });
    const light = find<THREE.PointLight>("stance-fill-light");
    expect(light.color.getHex()).toBe(TRIGRAM_DATA[TrigramStance.GAM].theme.primary);

    await show({ activeStance: TrigramStance.GAM, performanceTier: "low" });
    expect(scene.getObjectByName("stance-fill-light")).toBeUndefined();
  });

  it("scales the visual effects with the device tier", async () => {
    await show({ performanceTier: "low" });
    expect(scene.getObjectByName("rain")).toBeUndefined();
    expect(scene.getObjectByName("sky-traffic")).toBeUndefined();
    const energy = find<THREE.Mesh>("trigram-energy-ring");
    await act(async () => { advance(0.2); });
    expect(energy.rotation.y).toBe(0);
    const sign = find<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>("neon-sign-underground");
    expect(sign.material.color.getHex()).toBe(0xffffff);

    await show({ performanceTier: "high" });
    const rain = find<THREE.LineSegments>("rain");
    expect(rain.geometry.getAttribute("position").count).toBe(ARENA_QUALITY.high.rainDrops * 2);
    rain.geometry.computeBoundingBox();
    expect(rain.geometry.boundingBox?.max.x).toBeGreaterThan(10);
    const traffic = find<THREE.InstancedMesh>("sky-traffic");
    expect(traffic.count).toBe(ARENA_QUALITY.high.trafficLights);
    expect((traffic.material as THREE.MeshBasicMaterial).blending).toBe(THREE.AdditiveBlending);
    const trafficColor = new THREE.Color();
    traffic.getColorAt(0, trafficColor);
    expect(trafficColor.getHex()).toBe(getDojangTheme().signage.primaryColor);
  });

  it("animates rain and air traffic", async () => {
    await show();
    const getTrafficX = (): number => find<THREE.InstancedMesh>("sky-traffic").instanceMatrix.array[12];
    await act(async () => { advance(0.1); });
    const start = getTrafficX();
    await act(async () => { advance(0.6); });
    expect(getTrafficX()).not.toBe(start);
    const rain = find<THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>>("rain");
    expect(rain.material.uniforms.uFall.value).toBeGreaterThan(0);
  });

  it("holds still for players who prefer reduced motion, also after a tier change", async () => {
    vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: true }));
    await show({ performanceTier: "medium" });
    await act(async () => { advance(0.1); });
    await show({ performanceTier: "high" });
    expect(scene.getObjectByName("rain")).toBeUndefined();
    await act(async () => { advance(0.2); });
    const traffic = find<THREE.InstancedMesh>("sky-traffic").instanceMatrix.array;
    const placed = Array.from(traffic);
    const energy = find<THREE.Mesh>("trigram-energy-ring");
    const energyRotation = energy.rotation.y;
    expect(placed[14]).toBeLessThan(-40); // behind the arena, not at the origin
    await act(async () => { advance(2); });
    expect(Array.from(traffic)).toEqual(placed);
    expect(energy.rotation.y).toBe(energyRotation);
  });

  it("restores steady neon when reduced motion is enabled", async () => {
    const query = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => query);
    await show({ performanceTier: "medium" });
    await act(async () => { advance(0.1); });
    const sign = find<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>("neon-sign-underground");
    expect(sign.material.color.getHex()).not.toBe(0xffffff);

    query.matches = true;
    await act(async () => { query.dispatchEvent(new Event("change")); });
    await act(async () => { advance(0.2); });
    expect(sign.material.color.getHex()).toBe(0xffffff);
  });

  it("releases GPU resources when the arena size changes", async () => {
    await show({ worldWidthMeters: 10, worldDepthMeters: 7.5 });
    const structures = find<THREE.Mesh<THREE.BufferGeometry>>("rooftop-structures");
    const deck = find<THREE.Mesh<THREE.BufferGeometry, THREE.Material>>("rooftop-deck");
    const energy = find<THREE.Mesh<THREE.BufferGeometry>>("trigram-energy-ring");
    const disposeGeometry = vi.spyOn(structures.geometry, "dispose");
    const disposeMaterial = vi.spyOn(deck.material, "dispose");
    const disposeEnergy = vi.spyOn(energy.geometry, "dispose");
    await show({ worldWidthMeters: 12, worldDepthMeters: 9 });
    expect(disposeGeometry).toHaveBeenCalled();
    expect(disposeMaterial).toHaveBeenCalled();
    expect(disposeEnergy).toHaveBeenCalled();
  });

  it.each(["cyberpunk", "traditional", "neutral"] as const)("lights the fighters with the %s theme", async (lighting) => {
    await show({ lighting });
    const lights: THREE.Light[] = [];
    scene.traverse((object) => { if (object instanceof THREE.Light) lights.push(object); });
    expect(lights.some((light) => light instanceof THREE.DirectionalLight && light.intensity > 0)).toBe(true);
    // The cyberpunk rig adds a cyan directional rim; the archetype's practical
    // point light (desk glow etc.) is part of the arena on every theme.
    const hasCityRim = lights.some((light) =>
      light instanceof THREE.DirectionalLight && light.color.getHex() === KOREAN_COLORS.PRIMARY_CYAN);
    expect(hasCityRim).toBe(lighting === "cyberpunk");
  });
});
