/**
 * Unit tests for BloodParticles3D component
 *
 * Pure physics tests (generation/stepping/pool ageing) plus behavioral
 * component tests driving the captured useFrame callback against a real
 * THREE.Points buffer captured from the mocked drei <Points>.
 * (Previous version only asserted a <canvas> exists.)
 */

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  points: null as unknown as {
    geometry: {
      attributes: { position: { array: Float32Array } };
      setDrawRange: (start: number, count: number) => void;
      drawRange: { start: number; count: number };
    };
  } | null,
}));

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  const React = await import("react");
  const THREE = await import("three");

  const Points = React.forwardRef(
    ({ positions }: { positions: Float32Array }, ref: React.Ref<unknown>) => {
      React.useEffect(() => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(positions), 3),
        );
        const points = new THREE.Points(geometry, new THREE.PointsMaterial());
        mockState.points = points as never;
        if (ref && typeof ref === "object") {
          (ref as { current: unknown }).current = points;
        }
      }, [positions, ref]);
      return React.createElement("group", { "data-testid": "blood-points" });
    },
  );

  return {
    ...harness.dreiMock,
    Points,
    PointMaterial: harness.dreiMock.Line,
  };
});

import { resetFrameCallbacks, runFrames } from "../../../../../test/r3fTestHarness";
import {
  agePoolParticle,
  BLOOD_CONSTANTS,
  BloodParticles3D,
  clampBloodIntensity,
  generateBloodParticles,
  getBloodBufferParticleCount,
  releaseBloodParticle,
  sanitizeBloodDelta,
  stepBloodParticle,
  type BloodParticle,
  type BloodSplatterEffect,
} from "./BloodParticles3D";
import { ThreeObjectPools } from "../../../../../utils/threeObjectPool";

const makeEffect = (
  overrides: Partial<BloodSplatterEffect> = {},
): BloodSplatterEffect => ({
  id: "blood-1",
  position: [0, 1, 0],
  direction: [1, 0, 0],
  intensity: 1,
  startTime: 0,
  ...overrides,
});

const releaseAll = (particles: BloodParticle[]) =>
  particles.forEach(releaseBloodParticle);

describe("BloodParticles3D pure helpers", () => {
  it("clampBloodIntensity clamps to [0,1] and maps non-finite to 0", () => {
    expect(clampBloodIntensity(0.5)).toBe(0.5);
    expect(clampBloodIntensity(2)).toBe(1);
    expect(clampBloodIntensity(-1)).toBe(0);
    expect(clampBloodIntensity(Number.NaN)).toBe(0);
  });

  it("sanitizeBloodDelta clamps into [0, MAX_DELTA]", () => {
    expect(sanitizeBloodDelta(0.016)).toBeCloseTo(0.016);
    expect(sanitizeBloodDelta(5)).toBe(BLOOD_CONSTANTS.MAX_DELTA);
    expect(sanitizeBloodDelta(-1)).toBe(0);
    expect(sanitizeBloodDelta(Number.NaN)).toBe(0);
    expect(sanitizeBloodDelta(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("getBloodBufferParticleCount scales with effect count (min one effect)", () => {
    expect(getBloodBufferParticleCount(300, 1)).toBe(300);
    expect(getBloodBufferParticleCount(300, 3)).toBe(900);
    expect(getBloodBufferParticleCount(100, 0)).toBe(100);
    expect(getBloodBufferParticleCount(Number.NaN, 2)).toBe(0);
  });
});

describe("generateBloodParticles", () => {
  afterEach(() => {
    // Return pooled vectors to the shared pool between tests.
    vi.restoreAllMocks();
  });

  it("generates intensity-scaled counts with speeds in [VELOCITY_MIN, VELOCITY_MAX]", () => {
    const particles = generateBloodParticles(makeEffect({ intensity: 0.5 }), 300);
    expect(particles).toHaveLength(150);
    for (const p of particles) {
      expect(p.position.toArray()).toEqual([0, 1, 0]);
      const speed = p.velocity.length();
      expect(speed).toBeGreaterThanOrEqual(BLOOD_CONSTANTS.VELOCITY_MIN);
      expect(speed).toBeLessThanOrEqual(BLOOD_CONSTANTS.VELOCITY_MAX);
      expect(p.effectId).toBe("blood-1");
      expect(p.isPooled).toBe(true);
    }
    releaseAll(particles);
  });

  it("clamps intensity > 1 so generation never exceeds maxParticles", () => {
    const particles = generateBloodParticles(makeEffect({ intensity: 9 }), 100);
    expect(particles).toHaveLength(100);
    releaseAll(particles);
  });

  it("generates zero particles for zero/negative/NaN intensity or maxParticles", () => {
    expect(generateBloodParticles(makeEffect({ intensity: 0 }), 300)).toEqual([]);
    expect(generateBloodParticles(makeEffect({ intensity: -1 }), 300)).toEqual([]);
    expect(generateBloodParticles(makeEffect({ intensity: Number.NaN }), 300)).toEqual([]);
    expect(generateBloodParticles(makeEffect(), 0)).toEqual([]);
    expect(generateBloodParticles(makeEffect(), Number.NaN)).toEqual([]);
  });

  it("falls back to upward spray for zero/non-finite direction (no NaN velocities)", () => {
    for (const direction of [
      [0, 0, 0],
      [Number.NaN, 0, 0],
      [Number.POSITIVE_INFINITY, 0, 0],
    ] as Array<[number, number, number]>) {
      const particles = generateBloodParticles(
        makeEffect({ direction, intensity: 0.1 }),
        100,
      );
      expect(particles.length).toBeGreaterThan(0);
      for (const p of particles) {
        expect(Number.isFinite(p.velocity.x)).toBe(true);
        expect(Number.isFinite(p.velocity.y)).toBe(true);
        expect(p.velocity.length()).toBeGreaterThan(0);
      }
      releaseAll(particles);
    }
  });

  it("sanitizes non-finite origin coordinates to 0", () => {
    const particles = generateBloodParticles(
      makeEffect({ position: [Number.NaN, 2, 0], intensity: 0.1 }),
      100,
    );
    expect(particles[0].position.x).toBe(0);
    expect(particles[0].position.y).toBe(2);
    releaseAll(particles);
  });
});

describe("stepBloodParticle / agePoolParticle", () => {
  const makeParticle = (): BloodParticle => {
    const particles = generateBloodParticles(
      makeEffect({ intensity: 0.01 }),
      100,
    );
    return particles[0];
  };

  it("applies gravity and integrates position while flying", () => {
    const p = makeParticle();
    p.position.set(0, 5, 0);
    p.velocity.set(0, 0, 0);
    const pool: BloodParticle[] = [];

    expect(stepBloodParticle(p, 0.1, pool)).toBe("flying");
    expect(p.velocity.y).toBeCloseTo(BLOOD_CONSTANTS.GRAVITY * 0.1);
    expect(p.position.y).toBeCloseTo(5 + BLOOD_CONSTANTS.GRAVITY * 0.01);
    expect(p.age).toBeCloseTo(0.1);
    expect(pool).toHaveLength(0);
    releaseBloodParticle(p);
  });

  it("settles on the floor: zeroes velocity, resets age, joins the pool with pool lifetime", () => {
    const p = makeParticle();
    p.position.set(0, 0.05, 0);
    p.velocity.set(1, -1, 0);
    p.age = 1.5;
    const pool: BloodParticle[] = [];

    expect(stepBloodParticle(p, 0.1, pool)).toBe("settled");
    expect(p.position.y).toBe(BLOOD_CONSTANTS.FLOOR_Y);
    expect(p.velocity.toArray()).toEqual([0, 0, 0]);
    expect(p.settled).toBe(true);
    expect(p.lifetime).toBe(BLOOD_CONSTANTS.POOL_FADE_DURATION);
    expect(p.age).toBe(0);
    expect(pool).toEqual([p]);
    releaseBloodParticle(p);
  });

  it("expires airborne particles past their lifetime and releases vectors once", () => {
    const p = makeParticle();
    p.position.set(0, 100, 0);
    p.lifetime = 0.05;
    const releaseSpy = vi.spyOn(ThreeObjectPools.vector3, "release");
    const pool: BloodParticle[] = [];

    expect(stepBloodParticle(p, 0.1, pool)).toBe("expired");
    expect(pool).toHaveLength(0);
    expect(p.isPooled).toBe(false);
    expect(releaseSpy).toHaveBeenCalledTimes(2); // position + velocity

    releaseBloodParticle(p); // idempotent: no second release
    expect(releaseSpy).toHaveBeenCalledTimes(2);
    releaseSpy.mockRestore();
  });

  it("agePoolParticle keeps particles alive until the pool lifetime, then releases", () => {
    const p = makeParticle();
    p.settled = true;
    p.lifetime = BLOOD_CONSTANTS.POOL_FADE_DURATION;
    const releaseSpy = vi.spyOn(ThreeObjectPools.vector3, "release");

    expect(agePoolParticle(p, 5)).toBe(true);
    expect(agePoolParticle(p, 5.5)).toBe(false); // crosses 10s
    expect(p.isPooled).toBe(false);
    expect(releaseSpy).toHaveBeenCalledTimes(2);
    releaseSpy.mockRestore();
  });
});

describe("BloodParticles3D component (harness)", () => {
  beforeEach(() => {
    resetFrameCallbacks();
    mockState.points = null;
  });

  afterEach(() => cleanup());

  const runSim = (seconds: number) => {
    const frames = Math.ceil(seconds / BLOOD_CONSTANTS.MAX_DELTA);
    act(() => {
      for (let i = 0; i < frames; i++) runFrames(BLOOD_CONSTANTS.MAX_DELTA);
    });
  };

  it("renders nothing when disabled or when there are no effects", () => {
    const { container, rerender } = render(
      <BloodParticles3D effects={[makeEffect()]} enabled={false} />,
    );
    expect(container.querySelector("[data-testid='blood-points']")).toBeNull();

    rerender(<BloodParticles3D effects={[]} />);
    expect(container.querySelector("[data-testid='blood-points']")).toBeNull();
  });

  it("writes flying particles into the buffer and completes the effect once", () => {
    const onEffectComplete = vi.fn();
    render(
      <BloodParticles3D
        effects={[makeEffect({ position: [0, 1, 0], intensity: 0.2 })]}
        onEffectComplete={onEffectComplete}
      />,
    );
    expect(mockState.points).not.toBeNull();
    const geometry = mockState.points!.geometry;

    act(() => runFrames(1 / 60));
    expect(onEffectComplete).not.toHaveBeenCalled();
    expect(geometry.drawRange.count).toBeGreaterThan(0);

    runSim(3); // enough for all particles to settle (or expire)
    expect(onEffectComplete).toHaveBeenCalledTimes(1);
    expect(onEffectComplete).toHaveBeenCalledWith("blood-1");
    // Settled pool particles are still drawn during their fade window.
    expect(geometry.drawRange.count).toBeGreaterThan(0);

    act(() => runFrames(1 / 60));
    expect(onEffectComplete).toHaveBeenCalledTimes(1);
  });

  it("fades the pool out after POOL_FADE_DURATION (draw range drops to 0)", () => {
    render(
      <BloodParticles3D
        effects={[makeEffect({ position: [0, 0.1, 0], direction: [0, -1, 0], intensity: 0.1 })]}
      />,
    );
    runSim(1);
    expect(mockState.points!.geometry.drawRange.count).toBeGreaterThan(0);

    runSim(BLOOD_CONSTANTS.POOL_FADE_DURATION + 1);
    expect(mockState.points!.geometry.drawRange.count).toBe(0);
  });

  it("sizes the buffer for multiple concurrent effects", () => {
    render(
      <BloodParticles3D
        effects={[
          makeEffect({ id: "a" }),
          makeEffect({ id: "b" }),
          makeEffect({ id: "c" }),
        ]}
      />,
    );
    const positions = mockState.points!.geometry.attributes.position.array;
    expect(positions.length).toBe(300 * 3 * 3); // desktop 300/effect × 3 effects
  });

  it("releases pooled vectors on unmount", () => {
    const releaseSpy = vi.spyOn(ThreeObjectPools.vector3, "release");
    const { unmount } = render(
      <BloodParticles3D effects={[makeEffect({ intensity: 0.2 })]} />,
    );
    act(() => runFrames(1 / 60));
    releaseSpy.mockClear();
    unmount();
    expect(releaseSpy).toHaveBeenCalled();
    releaseSpy.mockRestore();
  });

  it("does not call onEffectComplete when the callback is omitted", () => {
    render(
      <BloodParticles3D
        effects={[makeEffect({ position: [0, 0.1, 0], direction: [0, -1, 0] })]}
      />,
    );
    expect(() => runSim(2)).not.toThrow();
  });
});
