/**
 * Unit tests for BloodDecals3D component
 *
 * Pure-helper tests (cap resolution, visible selection, opacity curve,
 * texture generation) plus behavioral harness tests (once-only expiry
 * notification, rendering, disposal). Previous version only asserted a
 * <canvas> exists and referenced a non-existent `targetMeshRef` prop.
 */

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

import { resetFrameCallbacks, runFrames } from "../../../../../test/r3fTestHarness";
import {
  BloodDecals3D,
  computeDecalOpacity,
  DECAL_CONSTANTS,
  generateBloodTexture,
  isDecalExpired,
  resolveDecalCap,
  sanitizeDecalDelta,
  selectVisibleDecals,
  type BloodDecal,
} from "./BloodDecals3D";

const makeDecal = (overrides: Partial<BloodDecal> = {}): BloodDecal => ({
  id: "decal-1",
  position: [1, 2],
  rotation: 0.5,
  scale: 1.2,
  createdAt: 0,
  age: 0,
  opacity: 1,
  ...overrides,
});

describe("BloodDecals3D pure helpers", () => {
  it("resolveDecalCap defaults, honors explicit caps, and never goes negative", () => {
    expect(resolveDecalCap(undefined)).toBe(50);
    expect(resolveDecalCap(10)).toBe(10);
    expect(resolveDecalCap(0)).toBe(0);
    expect(resolveDecalCap(-5)).toBe(0);
    expect(resolveDecalCap(7.9)).toBe(7);
    expect(resolveDecalCap(Number.NaN)).toBe(50);
    expect(resolveDecalCap(Number.POSITIVE_INFINITY)).toBe(50);
  });

  it("selectVisibleDecals keeps the newest N in input order", () => {
    const decals = [
      makeDecal({ id: "oldest", age: 20 }),
      makeDecal({ id: "mid", age: 10 }),
      makeDecal({ id: "newest", age: 1 }),
    ];
    expect(selectVisibleDecals(decals, 2).map((d) => d.id)).toEqual([
      "mid",
      "newest",
    ]);
    expect(selectVisibleDecals(decals, 3)).toHaveLength(3);
    expect(selectVisibleDecals(decals, 0)).toEqual([]);
    expect(selectVisibleDecals([], 5)).toEqual([]);
  });

  it("selectVisibleDecals drops NaN-age decals first under pressure", () => {
    const decals = [
      makeDecal({ id: "nan", age: Number.NaN }),
      makeDecal({ id: "ok", age: 1 }),
    ];
    expect(selectVisibleDecals(decals, 1).map((d) => d.id)).toEqual(["ok"]);
  });

  it("computeDecalOpacity: full until fade window, linear to 0 at lifetime", () => {
    expect(computeDecalOpacity(0)).toBe(1);
    expect(computeDecalOpacity(10)).toBe(1);
    expect(computeDecalOpacity(DECAL_CONSTANTS.DECAL_LIFETIME - DECAL_CONSTANTS.FADE_DURATION)).toBe(1);
    expect(computeDecalOpacity(27.5)).toBeCloseTo(0.5);
    expect(computeDecalOpacity(DECAL_CONSTANTS.DECAL_LIFETIME)).toBe(0);
    expect(computeDecalOpacity(999)).toBe(0);
    expect(computeDecalOpacity(-3)).toBe(1);
    expect(computeDecalOpacity(Number.NaN)).toBe(0);
  });

  it("isDecalExpired triggers exactly at the lifetime", () => {
    expect(isDecalExpired(29.9)).toBe(false);
    expect(isDecalExpired(30)).toBe(true);
    expect(isDecalExpired(31)).toBe(true);
    expect(isDecalExpired(Number.NaN)).toBe(false);
    expect(isDecalExpired(-1)).toBe(false);
  });

  it("sanitizeDecalDelta clamps to [0, 1]", () => {
    expect(sanitizeDecalDelta(0.016)).toBeCloseTo(0.016);
    expect(sanitizeDecalDelta(9)).toBe(1);
    expect(sanitizeDecalDelta(-1)).toBe(0);
    expect(sanitizeDecalDelta(Number.NaN)).toBe(0);
  });

  it("generateBloodTexture returns a CanvasTexture and tolerates invalid sizes/seeds", () => {
    const tex = generateBloodTexture(128, 42);
    expect(tex.image).toBeDefined();
    expect(tex.image.width).toBe(128);
    tex.dispose();

    const fallback = generateBloodTexture(Number.NaN, Number.NaN);
    expect(fallback.image.width).toBe(DECAL_CONSTANTS.TEXTURE_SIZE);
    fallback.dispose();

    const zero = generateBloodTexture(0);
    expect(zero.image.width).toBe(DECAL_CONSTANTS.TEXTURE_SIZE);
    zero.dispose();
  });
});

describe("BloodDecals3D component (harness)", () => {
  beforeEach(() => resetFrameCallbacks());
  afterEach(() => cleanup());

  it("renders one plane mesh per visible decal", () => {
    const { container } = render(
      <BloodDecals3D
        decals={[makeDecal({ id: "a" }), makeDecal({ id: "b", age: 5 })]}
      />,
    );
    expect(container.querySelectorAll("mesh")).toHaveLength(2);
  });

  it("renders nothing when disabled, empty, or capped to 0", () => {
    const disabled = render(
      <BloodDecals3D decals={[makeDecal()]} enabled={false} />,
    );
    expect(disabled.container.querySelectorAll("mesh")).toHaveLength(0);
    disabled.unmount();

    const capped = render(<BloodDecals3D decals={[makeDecal()]} maxDecals={0} />);
    expect(capped.container.querySelectorAll("mesh")).toHaveLength(0);
    capped.unmount();

    const empty = render(<BloodDecals3D decals={[]} />);
    expect(empty.container.querySelectorAll("mesh")).toHaveLength(0);
  });

  it("enforces maxDecals (newest kept) while rendering", () => {
    const decals = [
      makeDecal({ id: "oldest", age: 20 }),
      makeDecal({ id: "mid", age: 10 }),
      makeDecal({ id: "newest", age: 1 }),
    ];
    const { container } = render(<BloodDecals3D decals={decals} maxDecals={2} />);
    expect(container.querySelectorAll("mesh")).toHaveLength(2);
  });

  it("notifies onDecalExpired exactly once when age crosses the lifetime", () => {
    const onDecalExpired = vi.fn();
    render(
      <BloodDecals3D
        decals={[makeDecal({ id: "fading", age: 29.5 })]}
        onDecalExpired={onDecalExpired}
      />,
    );

    act(() => runFrames(0.4)); // 29.9 — not yet
    expect(onDecalExpired).not.toHaveBeenCalled();

    act(() => runFrames(0.4)); // 30.3 — crossed (component accumulates its own delta)
    act(() => runFrames(0.4));
    act(() => runFrames(0.4));
    expect(onDecalExpired).toHaveBeenCalledTimes(1);
    expect(onDecalExpired).toHaveBeenCalledWith("fading");
  });

  it("fresh decals do not expire after a few frames", () => {
    const onDecalExpired = vi.fn();
    render(
      <BloodDecals3D
        decals={[makeDecal({ id: "fresh", age: 0 })]}
        onDecalExpired={onDecalExpired}
      />,
    );
    act(() => {
      for (let i = 0; i < 10; i++) runFrames(1 / 60);
    });
    expect(onDecalExpired).not.toHaveBeenCalled();
  });

  it("disposes textures on unmount", () => {
    const disposeSpy = vi.spyOn(
      // THREE.Texture.prototype.dispose via a generated instance
      generateBloodTexture(64).constructor.prototype as { dispose: () => void },
      "dispose",
    );
    const { unmount } = render(
      <BloodDecals3D decals={[makeDecal({ id: "x" }), makeDecal({ id: "y" })]} />,
    );
    disposeSpy.mockClear();
    unmount();
    expect(disposeSpy).toHaveBeenCalled();
    disposeSpy.mockRestore();
  });

  it("renders decals with non-finite fields without crashing", () => {
    expect(() =>
      render(
        <BloodDecals3D
          decals={[
            makeDecal({
              id: "bad",
              position: [Number.NaN, Number.POSITIVE_INFINITY],
              rotation: Number.NaN,
              scale: -4,
              age: Number.NaN,
            }),
          ]}
        />,
      ),
    ).not.toThrow();
  });
});


/**
 * jsdom canvas elements don't expose a usable 2D context, so stub
 * document.createElement to hand generateBloodTexture a fake canvas.
 */
const stubFakeCanvas = (ctx: unknown) => {
  const original = document.createElement.bind(document);
  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
  };
  const spy = vi
    .spyOn(document, "createElement")
    .mockImplementation(((tag: string) =>
      tag === "canvas" ? fakeCanvas : original(tag)) as never);
  return { fakeCanvas, restore: () => spy.mockRestore() };
};

describe("generateBloodTexture drawing path (fake 2D context)", () => {
  it("paints blob, lobes, and droplets with the blood color fill", () => {
    const calls: string[] = [];
    let fillStyleValue = "";
    const fakeCtx = {
      clearRect: vi.fn(() => calls.push("clearRect")),
      beginPath: vi.fn(() => calls.push("beginPath")),
      moveTo: vi.fn(() => calls.push("moveTo")),
      lineTo: vi.fn(() => calls.push("lineTo")),
      closePath: vi.fn(() => calls.push("closePath")),
      arc: vi.fn(() => calls.push("arc")),
      fill: vi.fn(() => calls.push("fill")),
      set fillStyle(value: string) {
        fillStyleValue = value;
      },
      get fillStyle() {
        return fillStyleValue;
      },
    };
    const { fakeCanvas, restore } = stubFakeCanvas(fakeCtx);

    try {
      const texture = generateBloodTexture(128, 42);
      expect(fakeCanvas.width).toBe(128);
      expect(texture.image).toBe(fakeCanvas);
      // The numeric blood color must be converted to a CSS hex string;
      // assigning the raw number was silently ignored by real canvases.
      expect(fillStyleValue).toBe("#cc0000");
      expect(calls).toContain("clearRect");
      expect(calls.filter((c) => c === "fill").length).toBeGreaterThan(5);
      expect(calls).toContain("arc");
      texture.dispose();
    } finally {
      restore();
    }
  });

  it("is deterministic for a given seed (same shape calls)", () => {
    const makeFakeCtx = () => {
      const calls: string[] = [];
      return {
        calls,
        ctx: {
          clearRect: () => calls.push("clearRect"),
          beginPath: () => calls.push("beginPath"),
          moveTo: () => calls.push("moveTo"),
          lineTo: () => calls.push("lineTo"),
          closePath: () => calls.push("closePath"),
          arc: () => calls.push("arc"),
          fill: () => calls.push("fill"),
          fillStyle: "",
        },
      };
    };

    const run = (seed: number) => {
      const { calls, ctx } = makeFakeCtx();
      const { restore } = stubFakeCanvas(ctx);
      try {
        generateBloodTexture(64, seed).dispose();
      } finally {
        restore();
      }
      return calls.join(",");
    };

    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });
});
