/**
 * Renders the real arena scene graph; only the GPU and image loading are faked.
 */

import { createRoot, extend, type ReconcilerRoot } from "@react-three/fiber";
import { act } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    await show();
    for (const name of ["seoul-skyline", "rooftop-deck", "trigram-bars", "taegeuk", "gate-roof", "stairwell-bulkhead", "neon-sign-dojang"]) {
      expect(find<THREE.Mesh>(name).isMesh, name).toBe(true);
    }
  });

  it("applies the opponent's location theme to the atmosphere and arena metadata", async () => {
    const opponentArchetype = PlayerArchetype.HACKER;
    const theme = getDojangTheme(opponentArchetype);
    await show({ opponentArchetype });

    expect(scene.fog).toBeInstanceOf(THREE.Fog);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(theme.hazeColor);
    expect(find<THREE.Group>("rooftop-dojang").userData).toMatchObject({
      dojangArchetype: opponentArchetype,
      location: theme.nameEnglish,
      motto: theme.signage.mottoEnglish,
    });
  });

  it("stays within a small draw call budget", async () => {
    await show({ performanceTier: "high" });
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

  it("scales the visual effects with the device tier", async () => {
    await show({ performanceTier: "low" });
    expect(scene.getObjectByName("rain")).toBeUndefined();
    expect(scene.getObjectByName("sky-traffic")).toBeUndefined();

    await show({ performanceTier: "high" });
    const rain = find<THREE.LineSegments>("rain");
    expect(rain.geometry.getAttribute("position").count).toBe(ARENA_QUALITY.high.rainDrops * 2);
    expect(find<THREE.InstancedMesh>("sky-traffic").count).toBe(ARENA_QUALITY.high.trafficLights);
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
    expect(placed[14]).toBeLessThan(-40); // behind the arena, not at the origin
    await act(async () => { advance(2); });
    expect(Array.from(traffic)).toEqual(placed);
  });

  it("releases GPU resources when the arena size changes", async () => {
    await show({ worldWidthMeters: 10, worldDepthMeters: 7.5 });
    const structures = find<THREE.Mesh<THREE.BufferGeometry>>("rooftop-structures");
    const deck = find<THREE.Mesh<THREE.BufferGeometry, THREE.Material>>("rooftop-deck");
    const disposeGeometry = vi.spyOn(structures.geometry, "dispose");
    const disposeMaterial = vi.spyOn(deck.material, "dispose");
    await show({ worldWidthMeters: 12, worldDepthMeters: 9 });
    expect(disposeGeometry).toHaveBeenCalled();
    expect(disposeMaterial).toHaveBeenCalled();
  });

  it.each(["cyberpunk", "traditional", "neutral"] as const)("lights the fighters with the %s theme", async (lighting) => {
    await show({ lighting });
    const lights: THREE.Light[] = [];
    scene.traverse((object) => { if (object instanceof THREE.Light) lights.push(object); });
    expect(lights.some((light) => light instanceof THREE.DirectionalLight && light.intensity > 0)).toBe(true);
    const hasCityRim = lights.some(({ color }) => color.getHex() === KOREAN_COLORS.PRIMARY_CYAN);
    expect(hasCityRim).toBe(lighting === "cyberpunk");
  });
});
