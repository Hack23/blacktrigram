/**
 * Tests for VictoryAnimation3D.
 *
 * Previously rendered inside a real <Canvas>, which never reconciles
 * children in jsdom — assertions passed while the component body never
 * executed. Now rendered through the shared R3F harness so the frame
 * callback actually runs against stubbed R3F object surfaces.
 *
 * @module screens/endscreen/components/VictoryAnimation3D.test
 * @category Tests
 * @korean 승리애니메이션테스트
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
  VictoryAnimation3D,
  createVictoryParticlePositions,
  createVictorySecondaryPositions,
  getVictoryGroupRotationY,
  getVictoryParticleScale,
  getVictoryParticleY,
  getVictoryRingsRotation,
  getVictorySymbolsRotation,
} from "./VictoryAnimation3D";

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

describe("VictoryAnimation3D pure helpers", () => {
  it("creates the primary shell with radius 3-5 around the origin", () => {
    const positions = createVictoryParticlePositions(60);
    expect(positions).toHaveLength(180);
    for (let i = 0; i < 60; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const radius = Math.sqrt(x * x + y * y + z * z);
      expect(radius).toBeGreaterThanOrEqual(3);
      expect(radius).toBeLessThanOrEqual(5);
    }
  });

  it("creates the secondary ring with radius 5-8 and y in [-2, 2]", () => {
    const positions = createVictorySecondaryPositions(60);
    expect(positions).toHaveLength(180);
    for (let i = 0; i < 60; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const planarRadius = Math.sqrt(x * x + z * z);
      expect(planarRadius).toBeGreaterThanOrEqual(5);
      expect(planarRadius).toBeLessThanOrEqual(8);
      expect(y).toBeGreaterThanOrEqual(-2);
      expect(y).toBeLessThanOrEqual(2);
    }
  });

  it("degrades invalid counts to an empty buffer", () => {
    expect(createVictoryParticlePositions(-1)).toHaveLength(0);
    expect(createVictoryParticlePositions(Number.NaN)).toHaveLength(0);
    expect(createVictorySecondaryPositions(0)).toHaveLength(0);
    expect(createVictorySecondaryPositions(Number.POSITIVE_INFINITY)).toHaveLength(0);
  });

  it("computes frame values at known times", () => {
    expect(getVictoryGroupRotationY(10)).toBeCloseTo(3, 10);
    expect(getVictoryParticleScale(0)).toBe(1);
    expect(getVictoryParticleScale(Math.PI / 4)).toBeCloseTo(1.2, 10); // sin(2t)=1
    expect(getVictoryParticleY(0)).toBe(0);
    expect(getVictoryParticleY((Math.PI / 2) / 0.8)).toBeCloseTo(0.5, 10);

    expect(getVictoryRingsRotation(2)).toEqual({ x: 1, z: 0.6 });
    const symbols = getVictorySymbolsRotation(2);
    expect(symbols.y).toBeCloseTo(-0.8, 10);
    expect(symbols.x).toBeCloseTo(Math.sin(1) * 0.1, 10);
  });

  it("falls back to neutral values for non-finite time", () => {
    expect(getVictoryGroupRotationY(Number.NaN)).toBe(0);
    expect(getVictoryParticleScale(Number.POSITIVE_INFINITY)).toBe(1);
    expect(getVictoryParticleY(Number.NaN)).toBe(0);
    expect(getVictoryRingsRotation(Number.NaN)).toEqual({ x: 0, z: 0 });
    expect(getVictorySymbolsRotation(Number.POSITIVE_INFINITY)).toEqual({ y: 0, x: 0 });
  });
});

describe("VictoryAnimation3D rendering and frame driving", () => {
  beforeEach(() => {
    resetFrameCallbacks();
  });

  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
  });

  it("renders both particle layers, rings, eight symbols, glows, and lights", () => {
    const { container } = render3D(<VictoryAnimation3D />);
    expect(container.querySelector('[data-testid="three-canvas"]')).not.toBeNull();
    expect(container.querySelectorAll("points")).toHaveLength(2);
    // Root + rings + symbols groups.
    expect(container.querySelectorAll("group")).toHaveLength(3);
    // 3 rings + 8 trigram symbols + 3 glow spheres.
    expect(container.querySelectorAll("mesh")).toHaveLength(14);
    expect(container.querySelectorAll("pointLight")).toHaveLength(3);
  });

  it("drives group, particle, ring, and symbol transforms from the clock", () => {
    const { container } = render3D(<VictoryAnimation3D />);
    const groups = container.querySelectorAll("group");
    const rootGroup = groups[0] as unknown as THREE.Group;
    const ringsGroup = groups[1] as unknown as THREE.Group;
    const symbolsGroup = groups[2] as unknown as THREE.Group;
    const points = container.querySelector("points") as unknown as THREE.Points;
    if (!rootGroup || !ringsGroup || !symbolsGroup || !points) {
      throw new Error("expected victory groups/points to render");
    }

    const rootRotation = { y: 0, x: 0, z: 0 };
    const ringsRotation = { y: 0, x: 0, z: 0 };
    const symbolsRotation = { y: 0, x: 0, z: 0 };
    Object.defineProperty(rootGroup, "rotation", {
      value: rootRotation,
      configurable: true,
    });
    Object.defineProperty(ringsGroup, "rotation", {
      value: ringsRotation,
      configurable: true,
    });
    Object.defineProperty(symbolsGroup, "rotation", {
      value: symbolsRotation,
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

    act(() => runFrames(2, 1));

    expect(rootRotation.y).toBeCloseTo(getVictoryGroupRotationY(2), 10);
    expect(ringsRotation.x).toBeCloseTo(getVictoryRingsRotation(2).x, 10);
    expect(ringsRotation.z).toBeCloseTo(getVictoryRingsRotation(2).z, 10);
    expect(symbolsRotation.y).toBeCloseTo(getVictorySymbolsRotation(2).y, 10);
    expect(symbolsRotation.x).toBeCloseTo(getVictorySymbolsRotation(2).x, 10);

    const scaleVec = scaleCopy.mock.calls[0][0] as THREE.Vector3;
    expect(scaleVec.x).toBeCloseTo(getVictoryParticleScale(2), 10);
    const posVec = positionCopy.mock.calls[0][0] as THREE.Vector3;
    expect(posVec.y).toBeCloseTo(getVictoryParticleY(2), 10);
  });

  it("cleans up on unmount without throwing", () => {
    const { unmount } = render3D(<VictoryAnimation3D />);
    expect(() => unmount()).not.toThrow();
  });
});
