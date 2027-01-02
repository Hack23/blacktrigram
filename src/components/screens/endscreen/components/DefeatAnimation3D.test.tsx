/**
 * Tests for DefeatAnimation3D.
 *
 * Previously rendered inside a real <Canvas>, which never reconciles
 * children in jsdom — every assertion passed while the component body
 * never executed. Now rendered through the shared R3F harness so the
 * frame callback actually runs against stubbed R3F object surfaces.
 *
 * @module screens/endscreen/components/DefeatAnimation3D.test
 * @category Tests
 * @korean 패배애니메이션테스트
 */

import { Canvas } from "@react-three/fiber";
import { act, cleanup, render } from "@testing-library/react";
import React, { Suspense } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";
import {
  DefeatAnimation3D,
  createDefeatParticlePositions,
  getDefeatGroupRotationY,
  getDefeatParticleScale,
  getDefeatParticleY,
  getDefeatSpiralRotation,
} from "./DefeatAnimation3D";

// Shared R3F harness (see anatomy tests for rationale).
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.fiberMock;
});
vi.mock("@react-three/drei", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.dreiMock;
});

function render3D(component: React.ReactElement) {
  return render(
    <Canvas>
      <Suspense fallback={null}>{component}</Suspense>
    </Canvas>,
  );
}

describe("DefeatAnimation3D pure helpers", () => {
  it("creates a spherical shell of particles around y=-1 with radius 2-5", () => {
    const positions = createDefeatParticlePositions(50);
    expect(positions).toHaveLength(150);
    for (let i = 0; i < 50; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1] + 1;
      const z = positions[i * 3 + 2];
      const radius = Math.sqrt(x * x + y * y + z * z);
      expect(radius).toBeGreaterThanOrEqual(2);
      expect(radius).toBeLessThanOrEqual(5);
    }
  });

  it("degrades invalid counts to an empty buffer instead of NaN-sized arrays", () => {
    expect(createDefeatParticlePositions(0)).toHaveLength(0);
    expect(createDefeatParticlePositions(-3)).toHaveLength(0);
    expect(createDefeatParticlePositions(Number.NaN)).toHaveLength(0);
    expect(createDefeatParticlePositions(Number.POSITIVE_INFINITY)).toHaveLength(0);
  });

  it("computes frame values at known times", () => {
    expect(getDefeatGroupRotationY(0)).toBe(0);
    expect(getDefeatGroupRotationY(10)).toBeCloseTo(1.5, 10);

    expect(getDefeatParticleScale(0)).toBe(1);
    expect(getDefeatParticleScale(Math.PI / 3)).toBeCloseTo(1.1, 10); // sin(1.5t)=1

    expect(getDefeatParticleY(0)).toBeCloseTo(-0.2, 10);
    expect(getDefeatParticleY(Math.PI)).toBeCloseTo(0.1, 10); // sin(0.5t)=1

    const spiral = getDefeatSpiralRotation(5);
    expect(spiral.y).toBeCloseTo(-1, 10);
    expect(spiral.z).toBeCloseTo(Math.sin(1.5) * 0.2, 10);
  });

  it("falls back to neutral values for non-finite time", () => {
    expect(getDefeatGroupRotationY(Number.NaN)).toBe(0);
    expect(getDefeatParticleScale(Number.POSITIVE_INFINITY)).toBe(1);
    expect(getDefeatParticleY(Number.NaN)).toBe(-0.2);
    expect(getDefeatSpiralRotation(Number.NaN)).toEqual({ y: 0, z: 0 });
  });
});

describe("DefeatAnimation3D rendering and frame driving", () => {
  beforeEach(() => {
    resetFrameCallbacks();
  });

  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
  });

  it("renders the root group, particles, spiral rings, and spheres", () => {
    const { container } = render3D(<DefeatAnimation3D />);
    expect(container.querySelector('[data-testid="three-canvas"]')).not.toBeNull();
    expect(container.querySelector("points")).not.toBeNull();
    // Root group + spiral group.
    expect(container.querySelectorAll("group")).toHaveLength(2);
    // Three spiral torus meshes + central sphere + outer glow sphere.
    expect(container.querySelectorAll("mesh")).toHaveLength(5);
    expect(container.querySelector("pointLight")).not.toBeNull();
  });

  it("drives group, particle, and spiral transforms from the virtual clock", () => {
    const { container } = render3D(<DefeatAnimation3D />);
    const groups = container.querySelectorAll("group");
    const rootGroup = groups[0] as unknown as THREE.Group;
    const spiralGroup = groups[1] as unknown as THREE.Group;
    const points = container.querySelector("points") as unknown as THREE.Points;
    expect(rootGroup).toBeDefined();
    expect(spiralGroup).toBeDefined();
    expect(points).toBeDefined();
    if (!rootGroup || !spiralGroup || !points) return;

    const rootRotation = { y: 0, z: 0 };
    const spiralRotation = { y: 0, z: 0 };
    Object.defineProperty(rootGroup, "rotation", {
      value: rootRotation,
      configurable: true,
    });
    Object.defineProperty(spiralGroup, "rotation", {
      value: spiralRotation,
      configurable: true,
    });
    const scaleCopy = vi.fn();
    const positionCopy = vi.fn();
    Object.defineProperty(points, "scale", {
      value: { copy: scaleCopy },
      configurable: true,
    });
    Object.defineProperty(points, "position", {
      value: { copy: positionCopy },
      configurable: true,
    });

    // One frame at t=2 (harness delta 2 from t=0).
    act(() => runFrames(2, 1));

    expect(rootRotation.y).toBeCloseTo(getDefeatGroupRotationY(2), 10);
    expect(spiralRotation.y).toBeCloseTo(getDefeatSpiralRotation(2).y, 10);
    expect(spiralRotation.z).toBeCloseTo(getDefeatSpiralRotation(2).z, 10);

    expect(scaleCopy).toHaveBeenCalledTimes(1);
    const scaleVec = scaleCopy.mock.calls[0][0] as THREE.Vector3;
    expect(scaleVec.x).toBeCloseTo(getDefeatParticleScale(2), 10);

    expect(positionCopy).toHaveBeenCalledTimes(1);
    const posVec = positionCopy.mock.calls[0][0] as THREE.Vector3;
    expect(posVec.y).toBeCloseTo(getDefeatParticleY(2), 10);
  });

  it("cleans up on unmount without throwing", () => {
    const { unmount } = render3D(<DefeatAnimation3D />);
    expect(() => unmount()).not.toThrow();
  });
});
