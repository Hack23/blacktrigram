/**
 * Scene-graph tests for BackgroundScene3D. These exercise the actual Three.js
 * objects rather than only checking that a canvas was created.
 */

import { createRoot, extend, type ReconcilerRoot } from "@react-three/fiber";
import { act } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackgroundScene3D, type BackgroundScene3DProps } from "./BackgroundScene3D";

extend(THREE as unknown as Parameters<typeof extend>[0]);

describe("BackgroundScene3D", () => {
  let root: ReconcilerRoot<HTMLCanvasElement>;
  let scene: THREE.Scene;
  let advance: (time: number) => void;

  const show = (props: BackgroundScene3DProps = {}): Promise<void> => act(async () => {
    advance = root.render(<BackgroundScene3D {...props} />).getState().advance;
  });
  const find = <T extends THREE.Object3D>(name: string): T => {
    const object = scene.getObjectByName(name);
    if (!object) throw new Error(`Missing ${name}`);
    return object as T;
  };

  beforeEach(async () => {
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

  it.each(["intro", "controls", "philosophy", "default"] as const)(
    "builds the %s scene with lighting, grid and fog",
    async (theme) => {
      await show({ theme });
      expect(find<THREE.GridHelper>("background-grid")).toBeInstanceOf(THREE.GridHelper);
      expect(find<THREE.AmbientLight>("background-ambient-light")).toBeInstanceOf(THREE.AmbientLight);
      expect(find<THREE.DirectionalLight>("background-key-light")).toBeInstanceOf(THREE.DirectionalLight);
      expect(find<THREE.PointLight>("background-point-light")).toBeInstanceOf(THREE.PointLight);
      expect(scene.fog).toBeInstanceOf(THREE.Fog);
    },
  );

  it("honours custom grid, fog and light configuration", async () => {
    await show({
      gridSize: 60,
      gridDivisions: 30,
      gridPositionY: -10,
      fogNear: 3,
      fogFar: 30,
      ambientIntensity: 0.5,
      directionalIntensity: 1.2,
      pointIntensity: 0.6,
    });

    const grid = find<THREE.GridHelper>("background-grid");
    expect(grid.position.y).toBe(-10);
    expect(grid.geometry.getAttribute("position").count).toBe((30 + 1) * 4);
    expect(find<THREE.AmbientLight>("background-ambient-light").intensity).toBe(0.5);
    expect(find<THREE.DirectionalLight>("background-key-light").intensity).toBe(1.2);
    expect(find<THREE.PointLight>("background-point-light").intensity).toBe(0.6);
    expect(scene.fog).toMatchObject({ near: 3, far: 30 });
  });

  it("uses frame delta for rotation instead of assuming 60 fps", async () => {
    await show({ gridRotationSpeed: 0.001 });
    const grid = find<THREE.GridHelper>("background-grid");
    const initial = grid.rotation.y;

    await act(async () => { advance(0.25); });
    const afterFirstFrame = grid.rotation.y;
    expect(afterFirstFrame).toBeGreaterThan(initial);

    // R3F's test advance takes an absolute timestamp; the second frame is
    // another 0.25 seconds later, not a repeated timestamp.
    await act(async () => { advance(0.5); });
    expect(grid.rotation.y - afterFirstFrame).toBeCloseTo(afterFirstFrame - initial, 5);
  });

  it("holds the grid still when reduced motion is requested", async () => {
    vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: true }));
    await show();
    const grid = find<THREE.GridHelper>("background-grid");
    const initial = grid.rotation.y;

    await act(async () => { advance(1); });
    expect(grid.rotation.y).toBe(initial);
  });
});
