/**
 * Unit tests for HitEffects3D component
 */

import { act, render } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import HitEffects3D, {
  computeEffectProgress,
  resolveEffectPosition,
  sanitizeEffectIntensity,
} from "./HitEffects3D";
import { HitEffect } from "../../../../systems";
import { HitEffectType } from "../../../../systems/effects";
import * as THREE from "three";

// Capture useFrame callbacks so tests can drive the effect lifecycle
// deterministically (the previous vi.fn() no-op meant expiry logic never ran).
const frameCallbacks = vi.hoisted(() => [] as Array<() => void>);
vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: () => void) => {
    frameCallbacks.push(callback);
  },
}));

vi.mock("three", () => ({
  Group: class MockGroup {},
  Mesh: class MockMesh {},
  MeshBasicMaterial: class MockMeshBasicMaterial {},
  SphereGeometry: class MockSphereGeometry {},
  DoubleSide: 2,
}));

describe("HitEffects3D", () => {
  const createMockEffect = (type: HitEffectType, id = "test-effect"): HitEffect => ({
    id,
    type,
    attackerId: "player1",
    defenderId: "player2",
    timestamp: Date.now(),
    duration: 1000,
    position: { x: 100, y: 100 },
    intensity: 1,
    startTime: Date.now(),
  });

  it("should render without crashing with no effects", () => {
    const { container } = render(<HitEffects3D effects={[]} />);

    expect(container).toBeTruthy();
  });

  it("should render with HIT effect", () => {
    const effect = createMockEffect(HitEffectType.HIT);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with CRITICAL_HIT effect", () => {
    const effect = createMockEffect(HitEffectType.CRITICAL_HIT);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with BLOCK effect", () => {
    const effect = createMockEffect(HitEffectType.BLOCK);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with MISS effect", () => {
    const effect = createMockEffect(HitEffectType.MISS);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with VITAL_POINT_STRIKE effect", () => {
    const effect = createMockEffect(HitEffectType.VITAL_POINT_STRIKE);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with PARRY effect", () => {
    const effect = createMockEffect(HitEffectType.PARRY);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with COUNTER effect", () => {
    const effect = createMockEffect(HitEffectType.COUNTER);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with GENERAL_DAMAGE effect", () => {
    const effect = createMockEffect(HitEffectType.GENERAL_DAMAGE);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with STATUS_EFFECT effect", () => {
    const effect = createMockEffect(HitEffectType.STATUS_EFFECT);
    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });

  it("should render with multiple effects", () => {
    const effects = [
      createMockEffect(HitEffectType.HIT, "effect1"),
      createMockEffect(HitEffectType.CRITICAL_HIT, "effect2"),
      createMockEffect(HitEffectType.BLOCK, "effect3"),
    ];

    const { container } = render(<HitEffects3D effects={effects} />);

    expect(container).toBeTruthy();
  });

  it("should call onEffectComplete when provided", () => {
    const onEffectComplete = vi.fn();
    const effect = createMockEffect(HitEffectType.HIT);

    render(
      <HitEffects3D effects={[effect]} onEffectComplete={onEffectComplete} />
    );

    // Effect completion is async, so we just verify it renders
    expect(onEffectComplete).not.toHaveBeenCalled(); // Will be called after duration
  });

  it("should handle effects with different intensity values", () => {
    const effect1 = { ...createMockEffect(HitEffectType.HIT, "effect1"), intensity: 0.5 };
    const effect2 = { ...createMockEffect(HitEffectType.HIT, "effect2"), intensity: 1.5 };
    const effect3 = { ...createMockEffect(HitEffectType.HIT, "effect3"), intensity: 2.0 };

    const { container } = render(
      <HitEffects3D effects={[effect1, effect2, effect3]} />
    );

    expect(container).toBeTruthy();
  });

  it("should handle effects with different positions", () => {
    const effect1 = {
      ...createMockEffect(HitEffectType.HIT, "effect1"),
      position: { x: 100, y: 100 },
    };
    const effect2 = {
      ...createMockEffect(HitEffectType.HIT, "effect2"),
      position: { x: 500, y: 300 },
    };

    const { container } = render(
      <HitEffects3D effects={[effect1, effect2]} />
    );

    expect(container).toBeTruthy();
  });

  it("should handle effects without position gracefully", () => {
    const effect = {
      ...createMockEffect(HitEffectType.HIT),
      position: undefined as unknown as { x: number; y: number },
    };

    const { container } = render(<HitEffects3D effects={[effect]} />);

    expect(container).toBeTruthy();
  });
});


describe("HitEffects3D pure helpers", () => {
  it("clamps intensity to a finite non-negative multiplier", () => {
    expect(sanitizeEffectIntensity(1.5)).toBe(1.5);
    expect(sanitizeEffectIntensity(0)).toBe(0);
    expect(sanitizeEffectIntensity(-2)).toBe(0);
    expect(sanitizeEffectIntensity(NaN)).toBe(1);
    expect(sanitizeEffectIntensity(Infinity)).toBe(1);
  });

  it("computes progress in [0, 1] across the effect lifetime", () => {
    expect(computeEffectProgress(1000, 1000, 1000)).toBe(0);
    expect(computeEffectProgress(1500, 1000, 1000)).toBeCloseTo(0.5, 10);
    expect(computeEffectProgress(2500, 1000, 1000)).toBe(1);
  });

  it("treats non-positive durations as already complete (never stuck)", () => {
    // Regression: (now-start)/negativeDuration decreased forever, so the
    // effect never expired and onEffectComplete never fired.
    expect(computeEffectProgress(1000, 1000, -5)).toBe(1);
    expect(computeEffectProgress(1000, 1000, 0)).toBe(1);
    expect(computeEffectProgress(1000, 1000, NaN)).toBe(1);
  });

  it("clamps future start times to 0 instead of negative progress", () => {
    expect(computeEffectProgress(1000, 2000, 1000)).toBe(0);
  });

  it("resolves positions clamped to the default arena bounds", () => {
    expect(resolveEffectPosition(undefined)).toEqual([0, 1, 0]);
    expect(resolveEffectPosition({ x: 2, y: -1 })).toEqual([2, 1.5, -1]);
    // Default bounds are 10m x 7.5m, so halves are 5 and 3.75.
    expect(resolveEffectPosition({ x: 999, y: -999 })).toEqual([5, 1.5, -3.75]);
  });

  it("degrades non-finite coordinates per-axis to 0", () => {
    expect(resolveEffectPosition({ x: NaN, y: 1 })).toEqual([0, 1.5, 1]);
    expect(resolveEffectPosition({ x: 1, y: Infinity })).toEqual([1, 1.5, 0]);
  });
});

describe("HitEffects3D lifecycle (driven frame callbacks)", () => {
  beforeEach(() => {
    frameCallbacks.length = 0;
  });

  const runParentFrame = () => {
    // HitEffects3D registers its lifecycle useFrame before its children
    // register their visual useFrame hooks, so index 0 is the parent.
    expect(frameCallbacks.length).toBeGreaterThan(0);
    frameCallbacks[0]();
  };

  it("reports completion exactly once when duration elapses", () => {
    const onEffectComplete = vi.fn();
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_500);
    try {
      render(
        <HitEffects3D
          effects={[{
            id: "fx-1",
            type: HitEffectType.HIT,
            attackerId: "p1",
            defenderId: "p2",
            timestamp: 1_000_000,
            startTime: 1_000_000,
            duration: 1000,
            position: { x: 0, y: 0 },
            intensity: 1,
          }]}
          onEffectComplete={onEffectComplete}
        />,
      );

      runParentFrame();
      expect(onEffectComplete).not.toHaveBeenCalled();

      nowSpy.mockReturnValue(1_001_000);
      runParentFrame();
      expect(onEffectComplete).toHaveBeenCalledTimes(1);
      expect(onEffectComplete).toHaveBeenCalledWith("fx-1");

      // Further frames must not re-report the same effect.
      runParentFrame();
      expect(onEffectComplete).toHaveBeenCalledTimes(1);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("completes immediately for a non-positive duration instead of sticking forever", () => {
    const onEffectComplete = vi.fn();
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    try {
      render(
        <HitEffects3D
          effects={[{
            id: "fx-stuck",
            type: HitEffectType.HIT,
            attackerId: "p1",
            defenderId: "p2",
            timestamp: 1_000_000,
            startTime: 1_000_000,
            duration: -100,
            position: { x: 0, y: 0 },
            intensity: 1,
          }]}
          onEffectComplete={onEffectComplete}
        />,
      );
      runParentFrame();
      expect(onEffectComplete).toHaveBeenCalledWith("fx-stuck");
    } finally {
      nowSpy.mockRestore();
    }
  });
});

describe("HitEffects3D per-effect visual frame (driven callbacks)", () => {
  beforeEach(() => {
    frameCallbacks.length = 0;
  });

  const makeEffect = (type: HitEffectType, id = "fx-vis"): HitEffect => ({
    id,
    type,
    attackerId: "p1",
    defenderId: "p2",
    timestamp: 1_000_000,
    startTime: 1_000_000,
    duration: 1000,
    position: { x: 0, y: 0 },
    intensity: 1,
  });

  // The mocked `three` module provides the Mesh/MeshBasicMaterial classes
  // the production traverse checks use with instanceof.
  const makeFakeMesh = (sparkRadius?: number) => {
    const mesh = new THREE.Mesh() as unknown as {
      material: { opacity: number; userData: { baseOpacity?: number } };
      geometry: { parameters?: { radius?: number } };
      position: { y: number };
    };
    mesh.material = new THREE.MeshBasicMaterial() as unknown as typeof mesh.material;
    mesh.material.opacity = 1;
    mesh.material.userData = { baseOpacity: 0.8 };
    mesh.geometry = new THREE.SphereGeometry() as unknown as typeof mesh.geometry;
    if (sparkRadius !== undefined) {
      mesh.geometry.parameters = { radius: sparkRadius };
    }
    mesh.position = { y: 99 };
    return mesh;
  };

  const stubGroupTraverse = (
    container: HTMLElement,
    objects: unknown[],
    shared: { rotation: { y: number }; scaleSet: ReturnType<typeof vi.fn> },
  ) => {
    container.querySelectorAll("group").forEach((el) => {
      const host = el as unknown as {
        traverse: (cb: (o: unknown) => void) => void;
        rotation: { y: number };
        scale: { set: ReturnType<typeof vi.fn> };
      };
      host.traverse = (cb) => objects.forEach((o) => cb(o));
      host.rotation = shared.rotation;
      host.scale = { set: shared.scaleSet };
    });
  };

  const runChildFrame = () => {
    // Registration order under the mock: parent (index 0), parent again on
    // the snapshot re-render, then the single effect's visual callback.
    // The visual callback is therefore the last one registered.
    expect(frameCallbacks.length).toBeGreaterThan(1);
    act(() => frameCallbacks[frameCallbacks.length - 1]());
  };

  it("fades BLOCK sparks by progress and lifts only the first three spark particles", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_500);
    try {
      const sparks = [0.05, 0.05, 0.05, 0.05].map((r) => makeFakeMesh(r));
      const core = makeFakeMesh(0.5);
      const shared = { rotation: { y: 0 }, scaleSet: vi.fn() };
      const { container } = render(<HitEffects3D effects={[makeEffect(HitEffectType.BLOCK)]} />);
      stubGroupTraverse(container, [...sparks, core], shared);

      act(() => frameCallbacks[0]()); // parent: progress = 0.5
      runChildFrame();

      // alpha = 1 - 0.5 = 0.5; opacity = alpha * baseOpacity (0.8).
      for (const spark of sparks) {
        expect(spark.material.opacity).toBeCloseTo(0.4, 10);
      }
      expect(core.material.opacity).toBeCloseTo(0.4, 10);
      // Spark lift: sin((1 - alpha) * PI) * 0.3 = sin(PI/2) * 0.3 = 0.3,
      // applied to the first three sparks only; the core keeps its y.
      expect(sparks[0].position.y).toBeCloseTo(0.3, 10);
      expect(sparks[2].position.y).toBeCloseTo(0.3, 10);
      expect(sparks[3].position.y).toBe(99);
      expect(core.position.y).toBe(99);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("spins the effect group for COUNTER hits", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_250);
    try {
      const shared = { rotation: { y: 0 }, scaleSet: vi.fn() };
      const { container } = render(<HitEffects3D effects={[makeEffect(HitEffectType.COUNTER)]} />);
      stubGroupTraverse(container, [], shared);

      act(() => frameCallbacks[0]());
      runChildFrame();
      expect(shared.rotation.y).toBeCloseTo(0.1, 10);
      runChildFrame();
      expect(shared.rotation.y).toBeCloseTo(0.2, 10);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("pulses the effect group scale for CRITICAL_HIT at quarter progress", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_125);
    try {
      const shared = { rotation: { y: 0 }, scaleSet: vi.fn() };
      const { container } = render(
        <HitEffects3D effects={[makeEffect(HitEffectType.CRITICAL_HIT)]} />,
      );
      stubGroupTraverse(container, [], shared);

      act(() => frameCallbacks[0]()); // progress = 0.125
      runChildFrame();

      // pulse = 1 + sin(0.125 * PI * 4) * 0.2 = 1 + sin(PI/2) * 0.2 = 1.2.
      expect(shared.scaleSet).toHaveBeenCalledTimes(1);
      const [x, y, z] = shared.scaleSet.mock.calls[0] as number[];
      expect(x).toBeCloseTo(1.2, 10);
      expect(y).toBeCloseTo(1.2, 10);
      expect(z).toBeCloseTo(1.2, 10);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("prunes removed effect refs and restarts a re-added effect id from zero", () => {
    const onEffectComplete = vi.fn();
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_001_000);
    try {
      const effect = makeEffect(HitEffectType.HIT, "fx-recycle");
      const { rerender } = render(
        <HitEffects3D effects={[effect]} onEffectComplete={onEffectComplete} />,
      );
      act(() => frameCallbacks[0]());
      expect(onEffectComplete).toHaveBeenCalledWith("fx-recycle");
      onEffectComplete.mockClear();

      // Removal prunes the ref/completion bookkeeping for the id.
      rerender(<HitEffects3D effects={[]} onEffectComplete={onEffectComplete} />);
      act(() => frameCallbacks[0]());
      expect(onEffectComplete).not.toHaveBeenCalled();

      // Re-adding the same id starts a fresh lifecycle that can complete again.
      rerender(<HitEffects3D effects={[effect]} onEffectComplete={onEffectComplete} />);
      act(() => frameCallbacks[0]());
      expect(onEffectComplete).toHaveBeenCalledTimes(1);
      expect(onEffectComplete).toHaveBeenCalledWith("fx-recycle");
    } finally {
      nowSpy.mockRestore();
    }
  });
});
