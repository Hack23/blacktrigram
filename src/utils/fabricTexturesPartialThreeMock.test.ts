/**
 * Regression tests for fabric texture generation under a partial `three` mock.
 *
 * Screen-level tests mock the `three` module by hand (see
 * TrainingScreen3D.test.tsx). One earlier hand-written mock omitted the
 * `CanvasTexture`/`DataTexture` exports, and the generators constructed
 * `THREE.CanvasTexture` unguarded — crashing every fighter render under
 * that mock (Vitest throws on *access* to a missing mock export, not just
 * on construction). Generation must instead degrade to fallback textures
 * so clothing still renders.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateFabricTextureSet } from "./fabricTextures";

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  const partial = { ...actual } as Record<string, unknown>;
  // Simulate a hand-written mock that forgot the texture classes.
  delete partial.CanvasTexture;
  delete partial.DataTexture;
  return partial as typeof actual;
});

interface FakeContext {
  fillRect: ReturnType<typeof vi.fn>;
  fillStyle: string;
  [key: string]: unknown;
}

const makeContext = (): FakeContext => ({
  fillStyle: "",
  fillRect: vi.fn(),
});

const installFakeCanvas = (getContextResult: () => FakeContext | null) => {
  const originalCreateElement = document.createElement;
  vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
    if (tag !== "canvas") {
      return originalCreateElement.call(document, tag);
    }
    return {
      width: 0,
      height: 0,
      getContext: () => getContextResult(),
    };
  }) as typeof document.createElement);
};

describe("fabric textures under a partial three mock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to placeholder textures instead of throwing on missing CanvasTexture", () => {
    installFakeCanvas(makeContext);

    const textures = generateFabricTextureSet("#30455e");

    expect(textures.colorMap).toBeDefined();
    expect(textures.normalMap).toBeDefined();
    expect(textures.roughnessMap).toBeDefined();
    for (const map of [
      textures.colorMap,
      textures.normalMap,
      textures.roughnessMap,
    ]) {
      expect(map?.uuid).toBe("mock-fabric-texture");
      expect(map?.needsUpdate).toBe(true);
      expect(typeof map?.dispose).toBe("function");
    }
    // Disposal stays safe (and idempotent) on the fallback path.
    expect(() => {
      textures.dispose();
      textures.dispose();
    }).not.toThrow();
  });

  it("falls back per map when the 2d context vanishes after the support probe", () => {
    // Each generator probes canvas support first (odd calls return a
    // context), then asks for its own painting context (even calls: null).
    let calls = 0;
    const ctx = makeContext();
    installFakeCanvas(() => (++calls % 2 === 1 ? ctx : null));

    const textures = generateFabricTextureSet("#30455e");

    expect(textures.colorMap).toMatchObject({ uuid: "mock-fabric-texture" });
    expect(textures.normalMap).toMatchObject({ uuid: "mock-fabric-texture" });
    expect(textures.roughnessMap).toMatchObject({
      uuid: "mock-fabric-texture",
    });
    expect(() => textures.dispose()).not.toThrow();
  });
});
