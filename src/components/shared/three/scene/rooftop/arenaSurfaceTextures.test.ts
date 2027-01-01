import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ATLAS_TILES,
  createArenaAtlasTextures,
  createStructureDetailTexture,
  getAtlasTileRect,
  type ArenaAtlasTheme,
} from "./arenaSurfaceTextures";
import { getDojangTheme } from "./archetypeDojangThemes";
import { PlayerArchetype } from "../../../../../types/common";

const makeTheme = (archetype: PlayerArchetype): ArenaAtlasTheme => {
  const theme = getDojangTheme(archetype);
  return {
    architecture: theme.architecture,
    primaryColor: theme.signage.primaryColor,
    accentColor: theme.signage.accentColor,
    mottoKorean: theme.signage.mottoKorean,
    secondaryText: theme.signage.signText.secondary,
    tertiaryText: theme.signage.signText.tertiary,
  };
};

interface MockContext {
  fillRect: ReturnType<typeof vi.fn>;
  strokeRect: ReturnType<typeof vi.fn>;
  fillText: ReturnType<typeof vi.fn>;
  [key: string]: unknown;
}

function makeMockContext(): MockContext {
  const gradient = { addColorStop: vi.fn() };
  return {
    shadowBlur: 0,
    shadowColor: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
    globalAlpha: 1,
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    closePath: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    setLineDash: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
  };
}

describe("arena surface textures", () => {
  let originalGetContext: PropertyDescriptor | undefined;

  const mockCanvasContext = (ctx: MockContext | null): void => {
    const realCreateElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      const el = realCreateElement(tag);
      if (tag === "canvas") {
        Object.defineProperty(el, "getContext", {
          configurable: true,
          writable: true,
          value: vi.fn().mockReturnValue(ctx),
        });
      }
      return el;
    }) as typeof document.createElement);
  };

  beforeEach(() => {
    originalGetContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "getContext");
  });

  afterEach(() => {
    if (originalGetContext) {
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", originalGetContext);
    } else {
      delete (HTMLCanvasElement.prototype as unknown as Record<string, unknown>).getContext;
    }
    vi.restoreAllMocks();
  });

  it("maps tiles into the 4x4 atlas with canvas row 0 at v=1", () => {
    expect(getAtlasTileRect(ATLAS_TILES.PANEL)).toEqual({ u0: 0, u1: 0.25, v0: 0.75, v1: 1 });
    expect(getAtlasTileRect(ATLAS_TILES.CONTAINER)).toEqual({ u0: 0.25, u1: 0.5, v0: 0.5, v1: 0.75 });
    expect(getAtlasTileRect(ATLAS_TILES.GLASS_TOWER)).toEqual({ u0: 0.75, u1: 1, v0: 0, v1: 0.25 });
  });

  it.each(Object.values(PlayerArchetype))("paints a diffuse + emissive atlas pair for %s", (archetype) => {
    const ctx = makeMockContext();
    mockCanvasContext(ctx);

    const { diffuse, emissive } = createArenaAtlasTextures(makeTheme(archetype));

    expect(diffuse).toBeInstanceOf(THREE.CanvasTexture);
    expect(emissive).toBeInstanceOf(THREE.CanvasTexture);
    expect(diffuse?.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(emissive?.colorSpace).toBe(THREE.SRGBColorSpace);
    // Hangul mottos/labels are painted in both atlases (screens glow).
    expect(ctx.fillText).toHaveBeenCalled();
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThan(100);
    diffuse?.dispose();
    emissive?.dispose();
  });

  it("returns null maps instead of black textures when canvas is unavailable", () => {
    mockCanvasContext(null);
    const { diffuse, emissive } = createArenaAtlasTextures(makeTheme(PlayerArchetype.HACKER));
    expect(diffuse).toBeNull();
    expect(emissive).toBeNull();
    expect(createStructureDetailTexture()).toBeNull();
  });

  it("builds a repeating neutral detail texture for the matte structures", () => {
    mockCanvasContext(makeMockContext());
    const texture = createStructureDetailTexture();
    expect(texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(texture?.wrapS).toBe(THREE.RepeatWrapping);
    expect(texture?.wrapT).toBe(THREE.RepeatWrapping);
    texture?.dispose();
  });

  it("repaints both atlases once the Korean webfont is ready", async () => {
    const ctx = makeMockContext();
    mockCanvasContext(ctx);
    const theme = makeTheme(PlayerArchetype.HACKER);
    const load = vi.fn().mockResolvedValue([]);
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load },
    });
    try {
      const { diffuse, emissive } = createArenaAtlasTextures(theme);

      // The repaint is scheduled for the exact Korean font + motto glyphs,
      // so Hangul never depends on a fallback/system font.
      expect(load).toHaveBeenCalledTimes(1);
      expect(load.mock.calls[0][0]).toContain("900 48px");
      expect(load.mock.calls[0][1]).toContain(theme.mottoKorean);

      const paintsBefore = ctx.fillText.mock.calls.length;
      // Flush the fonts.load promise chain (repaint callback).
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(ctx.fillText.mock.calls.length).toBeGreaterThan(paintsBefore);
      expect(diffuse).toBeInstanceOf(THREE.CanvasTexture);
      expect(emissive).toBeInstanceOf(THREE.CanvasTexture);
      diffuse?.dispose();
      emissive?.dispose();
    } finally {
      delete (document as unknown as Record<string, unknown>).fonts;
    }
  });

  it("keeps the first paint when the Korean webfont fails to load", async () => {
    const ctx = makeMockContext();
    mockCanvasContext(ctx);
    const load = vi.fn().mockRejectedValue(new Error("font unavailable"));
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load },
    });
    try {
      const { diffuse, emissive } = createArenaAtlasTextures(
        makeTheme(PlayerArchetype.MUSA),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(diffuse).toBeInstanceOf(THREE.CanvasTexture);
      expect(emissive).toBeInstanceOf(THREE.CanvasTexture);
      diffuse?.dispose();
      emissive?.dispose();
    } finally {
      delete (document as unknown as Record<string, unknown>).fonts;
    }
  });
});
