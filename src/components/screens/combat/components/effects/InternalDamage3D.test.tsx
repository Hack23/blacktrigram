/**
 * Tests for InternalDamage3D
 *
 * The simulation core (instance factory + stepper) is tested directly
 * with real THREE objects; the React shell is tested via the shared
 * R3F harness (captured useFrame).
 */

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

import { resetFrameCallbacks, runFrames } from "../../../../../test/r3fTestHarness";
import {
  computeEffectProgress,
  computeFibonacciSphere,
  computeSpherePoint,
  createInternalDamageInstance,
  disposeInternalDamageInstance,
  EFFECT_TOTAL_LIFETIME,
  getDepthIntensity,
  getDepthMaxRadius,
  getParticleCounts,
  InternalDamage3D,
  sanitizePenetrationDepth,
  stepInternalDamageInstance,
  type InternalDamageEffect,
} from "./InternalDamage3D";

const makeEffect = (
  overrides: Partial<InternalDamageEffect> = {},
): InternalDamageEffect => ({
  id: "organ-1",
  position: [1, 2, 3],
  organType: "liver",
  penetrationDepth: "deep",
  startTime: 1_700_000_000_000,
  ...overrides,
});

describe("InternalDamage3D pure helpers", () => {
  it("getParticleCounts halves particles on mobile", () => {
    expect(getParticleCounts(false)).toEqual({ pulseCount: 60, rippleCount: 30 });
    expect(getParticleCounts(true)).toEqual({ pulseCount: 30, rippleCount: 15 });
  });

  it("sanitizePenetrationDepth falls back to shallow for unknown values", () => {
    expect(sanitizePenetrationDepth("deep")).toBe("deep");
    expect(sanitizePenetrationDepth("critical")).toBe("critical");
    expect(sanitizePenetrationDepth("lethal" as never)).toBe("shallow");
    expect(sanitizePenetrationDepth("" as never)).toBe("shallow");
    expect(getDepthMaxRadius("lethal")).toBe(0.7);
    expect(getDepthMaxRadius("critical")).toBe(1.2);
    expect(getDepthIntensity("surface")).toBe(0.5);
    expect(getDepthIntensity("bogus")).toBe(0.8);
  });

  it("computeEffectProgress clamps and sanitizes", () => {
    expect(computeEffectProgress(0, 1.5)).toBe(0);
    expect(computeEffectProgress(0.75, 1.5)).toBe(0.5);
    expect(computeEffectProgress(99, 1.5)).toBe(1);
    expect(computeEffectProgress(-3, 1.5)).toBe(0);
    expect(computeEffectProgress(Number.NaN, 1.5)).toBe(0);
    expect(computeEffectProgress(0.1, 0)).toBe(1);
  });

  it("computeSpherePoint produces points at the given radius", () => {
    const [x, y, z] = computeSpherePoint(Math.PI / 2, 0, 2);
    expect(x).toBeCloseTo(2);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(0);

    const top = computeSpherePoint(0, 1.234, 3);
    expect(top).toEqual([0, 0, 3]);
  });

  it("computeFibonacciSphere covers the sphere with valid angles", () => {
    const { phis, thetas } = computeFibonacciSphere(60);
    expect(phis).toHaveLength(60);
    expect(thetas).toHaveLength(60);
    phis.forEach((phi) => {
      expect(phi).toBeGreaterThanOrEqual(0);
      expect(phi).toBeLessThanOrEqual(Math.PI);
    });
    expect(computeFibonacciSphere(0).phis).toHaveLength(0);
  });
});

describe("createInternalDamageInstance / step / dispose", () => {
  it("creates positioned particle systems with the right counts", () => {
    const instance = createInternalDamageInstance(makeEffect(), false);
    expect(instance.pulseCount).toBe(60);
    expect(instance.rippleCount).toBe(30);
    expect(instance.pulseParticles.position.toArray()).toEqual([1, 2, 3]);
    expect(instance.rippleParticles.position.toArray()).toEqual([1, 2, 3]);
    expect(
      (instance.pulseParticles.geometry.attributes.position.array as Float32Array),
    ).toHaveLength(180);
    disposeInternalDamageInstance(instance);
  });

  it("uses half counts on mobile and sanitizes unknown depth", () => {
    const instance = createInternalDamageInstance(
      makeEffect({ penetrationDepth: "bogus" as never, position: undefined as never }),
      true,
    );
    expect(instance.pulseCount).toBe(30);
    expect(instance.pulseParticles.position.toArray()).toEqual([0, 0, 0]);
    disposeInternalDamageInstance(instance);
  });

  it("step expands the pulse sphere and fades materials, then completes", () => {
    const instance = createInternalDamageInstance(makeEffect(), false);

    expect(stepInternalDamageInstance(instance, 0)).toBe(false);
    const positions = instance.pulseParticles.geometry.attributes.position
      .array as Float32Array;
    // At t=0 everything sits at the origin.
    expect(positions[0]).toBe(0);
    expect(positions[1]).toBe(0);
    expect(positions[2]).toBe(0);

    expect(stepInternalDamageInstance(instance, 0.75)).toBe(false);
    // Half-way: radius = maxRadius(deep)=1.0 × 0.5 = 0.5 for every particle.
    for (let i = 0; i < instance.pulseCount; i++) {
      const len = Math.hypot(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2],
      );
      expect(len).toBeCloseTo(0.5, 5);
    }
    const pulseMat = instance.pulseParticles.material as { opacity: number };
    expect(pulseMat.opacity).toBeCloseTo(0.65); // 1 - 0.5*0.7

    const rippleMat = instance.rippleParticles.material as { opacity: number };
    // Ripple lifetime 0.8s: at 0.75s progress=0.9375 → opacity 0.0625.
    expect(rippleMat.opacity).toBeCloseTo(0.0625);

    expect(stepInternalDamageInstance(instance, EFFECT_TOTAL_LIFETIME)).toBe(true);
    expect(stepInternalDamageInstance(instance, 99)).toBe(true);
    disposeInternalDamageInstance(instance);
  });

  it("step treats negative/NaN elapsed as t=0 (no inverted sphere)", () => {
    const instance = createInternalDamageInstance(makeEffect(), false);
    expect(stepInternalDamageInstance(instance, -5)).toBe(false);
    const positions = instance.pulseParticles.geometry.attributes.position
      .array as Float32Array;
    expect(positions[0]).toBe(0);
    expect(stepInternalDamageInstance(instance, Number.NaN)).toBe(false);
    disposeInternalDamageInstance(instance);
  });

  it("dispose releases geometry and material without throwing (twice-safe at THREE level)", () => {
    const instance = createInternalDamageInstance(makeEffect(), false);
    const pulseGeo = vi.spyOn(instance.pulseParticles.geometry, "dispose");
    const pulseMat = vi.spyOn(
      instance.pulseParticles.material as { dispose: () => void },
      "dispose",
    );
    disposeInternalDamageInstance(instance);
    expect(pulseGeo).toHaveBeenCalled();
    expect(pulseMat).toHaveBeenCalled();
  });
});

describe("InternalDamage3D component (harness)", () => {
  let dateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetFrameCallbacks();
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
  });

  afterEach(() => {
    cleanup();
    dateSpy.mockRestore();
  });

  it("renders nothing when disabled (stale instances are hidden)", () => {
    const { container, rerender } = render(
      <InternalDamage3D effects={[makeEffect()]} enabled />,
    );
    expect(container.querySelectorAll("primitive").length).toBeGreaterThan(0);

    rerender(<InternalDamage3D effects={[makeEffect()]} enabled={false} />);
    expect(container.querySelectorAll("primitive")).toHaveLength(0);
  });

  it("calls onEffectComplete exactly once after the lifetime elapses", () => {
    const onEffectComplete = vi.fn();
    render(
      <InternalDamage3D
        effects={[makeEffect({ startTime: 1_700_000_000_000 })]}
        onEffectComplete={onEffectComplete}
      />,
    );

    act(() => runFrames());
    expect(onEffectComplete).not.toHaveBeenCalled();

    dateSpy.mockReturnValue(1_700_000_000_000 + 1600); // +1.6s > 1.5s pulse
    act(() => runFrames());
    expect(onEffectComplete).toHaveBeenCalledTimes(1);
    expect(onEffectComplete).toHaveBeenCalledWith("organ-1");

    act(() => runFrames());
    act(() => runFrames());
    expect(onEffectComplete).toHaveBeenCalledTimes(1); // no per-frame spam
  });

  it("removes and disposes instances whose effects disappear", () => {
    const { container, rerender } = render(
      <InternalDamage3D effects={[makeEffect()]} />,
    );
    expect(container.querySelectorAll("primitive").length).toBeGreaterThan(0);

    rerender(<InternalDamage3D effects={[]} />);
    expect(container.querySelectorAll("primitive")).toHaveLength(0);
  });

  it("tolerates effects with non-finite startTime (treated as starting now)", () => {
    const onEffectComplete = vi.fn();
    expect(() =>
      render(
        <InternalDamage3D
          effects={[makeEffect({ startTime: Number.NaN })]}
          onEffectComplete={onEffectComplete}
        />,
      ),
    ).not.toThrow();
    act(() => runFrames());
    expect(onEffectComplete).not.toHaveBeenCalled();
  });
});
