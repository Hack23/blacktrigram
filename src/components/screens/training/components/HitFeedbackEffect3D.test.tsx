/**
 * HitFeedbackEffect3D tests.
 *
 * Previously these rendered inside a real <Canvas>, which never
 * reconciles children in jsdom: the suite asserted a canvas existed
 * while the component body (particles, ring, damage number, timers)
 * never executed. Now rendered through the shared R3F harness with
 * stubbed points/mesh surfaces and a controlled Date.now clock.
 *
 * @module screens/training/components/HitFeedbackEffect3D.test
 * @category Tests
 * @korean 타격피드백효과테스트
 */

import { Canvas } from "@react-three/fiber";
import { act, cleanup, render, screen } from "@testing-library/react";
import React, { Suspense } from "react";
import * as THREE from "three";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";
import { KOREAN_COLORS } from "../../../../types/constants";
import {
  HitFeedbackEffect3D as HitFeedbackEffect,
  computeDamageNumberProgress,
  computeExpandingRingProgress,
  createImpactParticleField,
  getHitFeedbackColor,
  getHitFeedbackParticleCount,
} from "./HitFeedbackEffect3D";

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

describe("HitFeedbackEffect3D pure helpers", () => {
  it("maps hit types to accent colors with a cyan fallback", () => {
    expect(getHitFeedbackColor("perfect")).toBe(KOREAN_COLORS.ACCENT_GOLD);
    expect(getHitFeedbackColor("success")).toBe(KOREAN_COLORS.PRIMARY_CYAN);
    expect(getHitFeedbackColor("miss")).toBe(KOREAN_COLORS.TEXT_SECONDARY);
    expect(getHitFeedbackColor("bogus")).toBe(KOREAN_COLORS.PRIMARY_CYAN);
  });

  it("scales particle counts by hit type and device class", () => {
    expect(getHitFeedbackParticleCount("perfect", false)).toBe(80);
    expect(getHitFeedbackParticleCount("success", false)).toBe(50);
    expect(getHitFeedbackParticleCount("miss", false)).toBe(25);
    expect(getHitFeedbackParticleCount("perfect", true)).toBe(30);
    expect(getHitFeedbackParticleCount("success", true)).toBe(20);
    expect(getHitFeedbackParticleCount("miss", true)).toBe(10);
    expect(getHitFeedbackParticleCount("bogus", false)).toBe(25);
  });

  it("creates a deterministic seeded particle field at the origin", () => {
    const field = createImpactParticleField(20, [1, 2, 3]);
    expect(field.positions).toHaveLength(60);
    expect(field.velocities).toHaveLength(60);
    expect([...field.positions].every((v) => v === 0)).toBe(true);

    const again = createImpactParticleField(20, [1, 2, 3]);
    expect([...again.velocities]).toEqual([...field.velocities]);

    const elsewhere = createImpactParticleField(20, [4, 2, 3]);
    expect([...elsewhere.velocities]).not.toEqual([...field.velocities]);
  });

  it("keeps particle speeds within the authored burst envelope", () => {
    const { velocities } = createImpactParticleField(200, [0, 1, 0]);
    for (let i = 0; i < velocities.length; i += 3) {
      const vx = velocities[i];
      const vy = velocities[i + 1];
      const vz = velocities[i + 2];
      expect(Number.isFinite(vx)).toBe(true);
      expect(Number.isFinite(vy)).toBe(true);
      expect(Number.isFinite(vz)).toBe(true);
      // Horizontal speed is sin(phi)*speed with speed in [0.5, 2].
      expect(Math.hypot(vx, vz)).toBeLessThanOrEqual(2.0001);
      // Vertical adds the +1 upward bias over cos(phi)*speed in [-2, 2].
      expect(vy).toBeGreaterThanOrEqual(-1.0001);
      expect(vy).toBeLessThanOrEqual(3.0001);
    }
  });

  it("degrades invalid counts and NaN seed positions instead of NaN velocities", () => {
    expect(createImpactParticleField(0, [0, 0, 0]).velocities).toHaveLength(0);
    expect(createImpactParticleField(-2, [0, 0, 0]).velocities).toHaveLength(0);
    expect(createImpactParticleField(Number.NaN, [0, 0, 0]).velocities).toHaveLength(0);

    const nanSeed = createImpactParticleField(10, [Number.NaN, 0, 0]);
    expect([...nanSeed.velocities].every((v) => Number.isFinite(v))).toBe(true);
  });

  it("computes ring and damage-number progress with clamping", () => {
    expect(computeExpandingRingProgress(0)).toBe(0);
    expect(computeExpandingRingProgress(0.25)).toBe(0.5);
    expect(computeExpandingRingProgress(0.5)).toBe(1);
    expect(computeExpandingRingProgress(2)).toBe(1);
    expect(computeExpandingRingProgress(-1)).toBe(0);
    expect(computeExpandingRingProgress(Number.NaN)).toBe(1);

    expect(computeDamageNumberProgress(0)).toBe(0);
    expect(computeDamageNumberProgress(0.75)).toBe(0.5);
    expect(computeDamageNumberProgress(1.5)).toBe(1);
    expect(computeDamageNumberProgress(-0.5)).toBe(0);
    expect(computeDamageNumberProgress(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe("HitFeedbackEffect3D driven lifecycle", () => {
  let nowMs = 1_000_000;

  beforeEach(() => {
    resetFrameCallbacks();
    nowMs = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => nowMs);
  });

  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  // Every subcomponent registers its own frame callback; stubbing only one
  // surface lets a sibling callback throw when frames run. Stub all three
  // R3F object surfaces (points geometry, ring scale/material) up front.
  const stubEffectSurfaces = (container: HTMLElement, count: number) => {
    const pointsEl = container.querySelector("points") as unknown as THREE.Points | null;
    expect(pointsEl).not.toBeNull();
    if (!pointsEl) throw new Error("points element missing");
    const array = new Float32Array(count * 3);
    const attr = { array, needsUpdate: false };
    pointsEl.geometry = {
      attributes: { position: attr },
    } as unknown as THREE.BufferGeometry;

    const meshEl = container.querySelector("mesh") as unknown as THREE.Mesh | null;
    expect(meshEl).not.toBeNull();
    if (!meshEl) throw new Error("ring mesh element missing");
    const scaleCopy = vi.fn();
    Object.defineProperty(meshEl, "scale", {
      value: { copy: scaleCopy },
      configurable: true,
    });
    const material = { opacity: 1 };
    meshEl.material = material as unknown as THREE.Material;

    return { attr, scaleCopy, material };
  };

  it("renders particles, ring, and the damage number for a perfect hit", () => {
    render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="perfect"
        damage={120}
        duration={60_000}
      />,
    );
    expect(screen.getByTestId("damage-number")).toHaveTextContent("120");
    expect(screen.getByTestId("damage-number").style.fontSize).toBe("28px");
    // #ffd700 serialized by jsdom CSSOM.
    expect(screen.getByTestId("damage-number").style.color).toBe("rgb(255, 215, 0)");
  });

  it("advances impact particles with gravity and clamps them at the floor", () => {
    const { container } = render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        duration={60_000}
      />,
    );
    // Success on desktop spawns 50 particles.
    const { attr } = stubEffectSurfaces(container, 50);

    act(() => runFrames(0.1, 12));

    expect(attr.needsUpdate).toBe(true);
    expect([...attr.array].some((v) => v !== 0)).toBe(true);
    for (let i = 1; i < attr.array.length; i += 3) {
      expect(attr.array[i]).toBeGreaterThanOrEqual(-2);
    }
  });

  it("expands and fades the ring over 0.5s", () => {
    const { container } = render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        duration={60_000}
      />,
    );
    const { scaleCopy, material } = stubEffectSurfaces(container, 50);

    nowMs += 250; // half of the ring life
    act(() => runFrames(1 / 60, 1));
    expect(material.opacity).toBeCloseTo(0.5, 10);
    const midVec = scaleCopy.mock.calls[0][0] as THREE.Vector3;
    expect(midVec.x).toBeCloseTo(0.5, 10); // progress 0.5 * maxRadius 1.0

    nowMs += 500; // past the ring life
    act(() => runFrames(1 / 60, 1));
    expect(material.opacity).toBeCloseTo(0, 10);
    const endVec = scaleCopy.mock.calls[1][0] as THREE.Vector3;
    expect(endVec.x).toBeCloseTo(1, 10);
  });

  it("completes exactly once via the damage number reaching its lifetime end", () => {
    const onComplete = vi.fn();
    const { container } = render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        damage={40}
        duration={60_000}
        onComplete={onComplete}
      />,
    );
    stubEffectSurfaces(container, 50);
    expect(screen.getByTestId("damage-number")).toBeInTheDocument();

    nowMs += 1600; // past the 1.5s damage-number life
    act(() => runFrames(1 / 60, 1));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("damage-number")).toBeNull();

    // Further frames cannot re-fire completion (subtree unmounted).
    act(() => runFrames(1 / 60, 3));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("completes via the parent timeout when no damage number is shown", () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        onComplete={onComplete}
        duration={1500}
      />,
    );
    expect(screen.queryByTestId("damage-number")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("shows the miss text for miss type even without damage", () => {
    render3D(<HitFeedbackEffect position={[0, 1, 0]} type="miss" duration={60_000} />);
    expect(screen.getByTestId("damage-number")).toHaveTextContent("빗나감 | MISS");
  });

  it("uses the smaller mobile damage font", () => {
    render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="perfect"
        damage={10}
        isMobile
        duration={60_000}
      />,
    );
    expect(screen.getByTestId("damage-number").style.fontSize).toBe("20px");
  });

  it("hides immediately when visible flips false, and still completes once", () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const { container, rerender } = render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        duration={1000}
        onComplete={onComplete}
      />,
    );
    expect(container.querySelector("points")).not.toBeNull();

    rerender(
      <Canvas>
        <Suspense fallback={null}>
          <HitFeedbackEffect
            position={[0, 1, 0]}
            type="success"
            duration={1000}
            visible={false}
            onComplete={onComplete}
          />
        </Suspense>
      </Canvas>,
    );
    expect(container.querySelector("points")).toBeNull();

    // Completion still fires (exactly once) while hidden, so the parent
    // can remove this effect instance instead of leaking it.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("ignores non-finite frame deltas instead of poisoning particle positions", () => {
    const { container } = render3D(
      <HitFeedbackEffect
        position={[0, 1, 0]}
        type="success"
        duration={60_000}
      />,
    );
    const { attr } = stubEffectSurfaces(container, 50);

    act(() => runFrames(Number.NaN, 2));
    act(() => runFrames(-1, 2));
    expect([...attr.array].every((v) => Number.isFinite(v))).toBe(true);
    expect(attr.needsUpdate).toBe(false);
  });

  it("renders nothing when initially invisible", () => {
    const { container } = render3D(
      <HitFeedbackEffect position={[0, 1, 0]} type="success" visible={false} />,
    );
    expect(container.querySelector("points")).toBeNull();
    expect(screen.queryByTestId("damage-number")).toBeNull();
  });
});
