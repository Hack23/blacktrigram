/**
 * Tests for procedural fabric texture generation (fabricTextures.ts)
 *
 * This module previously had no tests at all (24.8% statement coverage —
 * only incidental execution through component tests). Covers the pure
 * helpers (hex parsing, seeded random, config normalization/clamping) and
 * the full texture-set generation with a fake 2D canvas, including the
 * no-canvas fallback path used in headless environments.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FABRIC_PRESETS,
  generateFabricTextureSet,
  hexToRgb,
  normalizeFabricConfig,
  sanitizeFabricColor,
  seededRandom,
} from "./fabricTextures";

describe("hexToRgb", () => {
  it("parses 6-digit hex with and without '#'", () => {
    expect(hexToRgb("#00e6e6")).toEqual({ r: 0, g: 230, b: 230 });
    expect(hexToRgb("FF8800")).toEqual({ r: 255, g: 136, b: 0 });
  });

  it("expands 3-digit shorthand hex", () => {
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("0f8")).toEqual({ r: 0, g: 255, b: 136 });
  });

  it("trims surrounding whitespace and is case-insensitive", () => {
    expect(hexToRgb("  #AABBCC ")).toEqual({ r: 170, g: 187, b: 204 });
  });

  it.each(["", "#12", "#12345", "not-a-color", "#gggggg", "rgb(1,2,3)"])(
    "returns null for invalid color %j",
    (value) => {
      expect(hexToRgb(value)).toBeNull();
    },
  );

  it("returns null for non-string input from untyped callers", () => {
    expect(hexToRgb(undefined as never)).toBeNull();
    expect(hexToRgb(null as never)).toBeNull();
    expect(hexToRgb(123456 as never)).toBeNull();
  });
});

describe("sanitizeFabricColor", () => {
  it("normalizes valid colors to lowercase #rrggbb", () => {
    expect(sanitizeFabricColor("#AABBCC")).toBe("#aabbcc");
    expect(sanitizeFabricColor("#fff")).toBe("#ffffff");
    expect(sanitizeFabricColor("00E6E6")).toBe("#00e6e6");
  });

  it("falls back to mid-grey for invalid colors so fill and threads agree", () => {
    expect(sanitizeFabricColor("banana")).toBe("#808080");
    expect(sanitizeFabricColor("")).toBe("#808080");
    expect(sanitizeFabricColor(undefined as never)).toBe("#808080");
  });
});

describe("seededRandom", () => {
  it("is deterministic and stays in [0, 1)", () => {
    for (const seed of [0, 1, 17, 31, 13 * 31 + 29 * 63, 4095]) {
      const value = seededRandom(seed);
      expect(value).toBe(seededRandom(seed));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(seededRandom(0)).toBe(0);
  });

  it("returns 0 for non-finite seeds instead of NaN", () => {
    expect(seededRandom(Number.NaN)).toBe(0);
    expect(seededRandom(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("stays in range for negative seeds", () => {
    const value = seededRandom(-12345);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
  });
});

describe("normalizeFabricConfig", () => {
  it("applies the dobok defaults when no preset is given", () => {
    const config = normalizeFabricConfig("#112233");
    expect(config).toEqual({
      baseColor: "#112233",
      weaveDensity: 32,
      resolution: 256,
      threadVariation: 0.15,
      generateNormalMap: true,
      generateRoughnessMap: true,
    });
  });

  it("applies named presets and falls back to defaults for unknown names", () => {
    expect(normalizeFabricConfig("#000000", "leather").generateRoughnessMap).toBe(false);
    expect(normalizeFabricConfig("#000000", "silk").weaveDensity).toBe(64);
    const unknown = normalizeFabricConfig("#000000", "chainmail" as never);
    expect(unknown.weaveDensity).toBe(32);
    expect(unknown.generateNormalMap).toBe(true);
  });

  it("merges a custom partial preset over the defaults", () => {
    const config = normalizeFabricConfig("#000000", { resolution: 128, generateNormalMap: false });
    expect(config.resolution).toBe(128);
    expect(config.generateNormalMap).toBe(false);
    expect(config.weaveDensity).toBe(32);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    "clamps degenerate weaveDensity %s into [1, 128]",
    (weaveDensity) => {
      const config = normalizeFabricConfig("#000000", { weaveDensity });
      expect(config.weaveDensity).toBeGreaterThanOrEqual(1);
      expect(config.weaveDensity).toBeLessThanOrEqual(128);
    },
  );

  it("clamps resolution into [16, 1024] and rounds fractional values", () => {
    expect(normalizeFabricConfig("#000", { resolution: 0 }).resolution).toBe(16);
    expect(normalizeFabricConfig("#000", { resolution: 99999 }).resolution).toBe(1024);
    expect(normalizeFabricConfig("#000", { resolution: 100.6 }).resolution).toBe(101);
    expect(normalizeFabricConfig("#000", { resolution: Number.NaN }).resolution).toBe(256);
  });

  it("clamps threadVariation into [0, 1]", () => {
    expect(normalizeFabricConfig("#000", { threadVariation: -1 }).threadVariation).toBe(0);
    expect(normalizeFabricConfig("#000", { threadVariation: 7 }).threadVariation).toBe(1);
    expect(normalizeFabricConfig("#000", { threadVariation: Number.NaN }).threadVariation).toBe(0.15);
  });

  it("sanitizes the base color", () => {
    expect(normalizeFabricConfig("banana").baseColor).toBe("#808080");
    expect(normalizeFabricConfig("#ABC").baseColor).toBe("#aabbcc");
  });

  it("exposes the four documented presets with sane values", () => {
    for (const name of ["dobok", "tactical", "leather", "silk"]) {
      const preset = FABRIC_PRESETS[name];
      expect(preset, name).toBeDefined();
      const config = normalizeFabricConfig("#123456", name);
      expect(config.weaveDensity).toBeGreaterThan(0);
      expect(config.resolution).toBeGreaterThan(0);
      expect(config.threadVariation).toBeGreaterThanOrEqual(0);
      expect(config.threadVariation).toBeLessThanOrEqual(1);
    }
  });
});

describe("generateFabricTextureSet (fake canvas)", () => {
  interface FakeContext {
    fillStyle: string;
    fillRect: ReturnType<typeof vi.fn>;
    fills: string[];
  }

  let contexts: FakeContext[];
  let canvases: Array<{ width: number; height: number }>;
  let originalCreateElement: typeof document.createElement;

  const installFakeCanvas = (getContextResult: () => FakeContext | null) => {
    contexts = [];
    canvases = [];
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag !== "canvas") {
        return originalCreateElement.call(document, tag);
      }
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => {
          const ctx = getContextResult();
          if (ctx) contexts.push(ctx);
          return ctx;
        },
      };
      canvases.push(canvas);
      return canvas;
    }) as typeof document.createElement);
  };

  const makeContext = (): FakeContext => {
    const fills: string[] = [];
    let current = "";
    return {
      fills,
      get fillStyle() {
        return current;
      },
      set fillStyle(value: string) {
        current = value;
        fills.push(value);
      },
      fillRect: vi.fn(),
    } as FakeContext;
  };

  beforeEach(() => {
    originalCreateElement = document.createElement;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("generates color, normal and roughness maps for the default preset, sized to the resolution", () => {
    installFakeCanvas(makeContext);
    const textures = generateFabricTextureSet("#2d2d2d");

    expect(textures.colorMap).toBeDefined();
    expect(textures.normalMap).toBeDefined();
    expect(textures.roughnessMap).toBeDefined();

    // One painted canvas per map at the preset resolution. (The module also
    // probes canvas support with a throwaway canvas per map; those stay at
    // width 0 and receive no paint calls.)
    const painted = canvases
      .map((canvas, i) => ({ canvas, ctx: contexts[i] }))
      .filter(({ canvas }) => canvas.width > 0);
    expect(painted).toHaveLength(3);
    painted.forEach(({ canvas, ctx }) => {
      expect(canvas.width).toBe(256);
      expect(canvas.height).toBe(256);
      expect(ctx.fillRect.mock.calls.length).toBeGreaterThan(10);
    });
  });

  it("honors presets that disable optional maps", () => {
    installFakeCanvas(makeContext);
    const leather = generateFabricTextureSet("#111111", "leather");
    expect(leather.normalMap).toBeDefined();
    expect(leather.roughnessMap).toBeUndefined();
    leather.dispose();

    const bare = generateFabricTextureSet("#111111", {
      generateNormalMap: false,
      generateRoughnessMap: false,
    });
    expect(bare.colorMap).toBeDefined();
    expect(bare.normalMap).toBeUndefined();
    expect(bare.roughnessMap).toBeUndefined();
    bare.dispose();
  });

  it("tiles textures with repeat wrapping", () => {
    installFakeCanvas(makeContext);
    const textures = generateFabricTextureSet("#222222", "tactical");
    // THREE.RepeatWrapping === 1000
    expect(textures.colorMap.wrapS).toBe(1000);
    expect(textures.colorMap.wrapT).toBe(1000);
    expect(textures.colorMap.repeat.x).toBe(4);
    textures.dispose();
  });

  it("paints the normalized color for shorthand and invalid base colors", () => {
    installFakeCanvas(makeContext);
    const bare = { generateNormalMap: false, generateRoughnessMap: false } as const;

    const paintedContexts = () =>
      contexts.filter((ctx) => ctx.fills.length > 0);

    // Shorthand white expands to the full hex instead of falling back to grey.
    generateFabricTextureSet("#fff", bare).dispose();
    expect(paintedContexts()[0].fills[0]).toBe("#ffffff");

    // Invalid colors fill with the same grey used for thread calculations
    // (previously the canvas defaulted to black while threads were grey).
    generateFabricTextureSet("banana", bare).dispose();
    expect(paintedContexts()[1].fills[0]).toBe("#808080");
  });

  it("dispose() disposes every generated texture exactly once", () => {
    installFakeCanvas(makeContext);
    const textures = generateFabricTextureSet("#333333");
    const disposeSpies = [textures.colorMap, textures.normalMap, textures.roughnessMap].map(
      (texture) => vi.spyOn(texture!, "dispose"),
    );

    textures.dispose();
    textures.dispose(); // idempotent — StrictMode double-cleanup safe
    textures.dispose();

    disposeSpies.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
  });

  it("survives degenerate custom config without hanging or throwing", () => {
    installFakeCanvas(makeContext);
    const textures = generateFabricTextureSet("not-a-color", {
      weaveDensity: 0,
      resolution: -100,
      threadVariation: Number.NaN,
    });
    expect(textures.colorMap).toBeDefined();
    // Resolution clamped to the 16px minimum rather than a 0/negative canvas.
    expect(canvases.filter((c) => c.width > 0)[0].width).toBe(16);
    textures.dispose();
  });

  it("falls back to a minimal texture when 2d canvas context is unavailable", () => {
    installFakeCanvas(() => null);
    const textures = generateFabricTextureSet("#2d2d2d");
    expect(textures.colorMap).toBeDefined();
    expect(textures.normalMap).toBeDefined();
    expect(() => textures.dispose()).not.toThrow();
    expect(() => textures.dispose()).not.toThrow();
  });

  it("falls back when document.createElement throws (non-DOM environment)", () => {
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("no DOM");
    });
    const textures = generateFabricTextureSet("#2d2d2d");
    expect(textures.colorMap).toBeDefined();
    expect(() => textures.dispose()).not.toThrow();
  });
});
