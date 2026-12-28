import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { createNeonSignTexture, getNeonFlicker } from "./neonSignTexture";

describe("neon flicker", () => {
  const samples = Array.from({ length: 12_000 }, (_, index) => getNeonFlicker(index / 1000));

  it("only dims slightly", () => {
    expect(Math.min(...samples)).toBeGreaterThan(0.7);
    expect(Math.max(...samples)).toBe(1);
  });

  it("stays below three flashes per second (WCAG 2.3.1)", () => {
    const dips = samples.flatMap((value, index) =>
      index > 0 && value < 0.9 && samples[index - 1] >= 0.9 ? [index / 1000] : []);
    expect(dips.length).toBeGreaterThan(0);
    for (const start of dips) {
      expect(dips.filter((time) => time >= start && time < start + 1).length).toBeLessThanOrEqual(3);
    }
  });
});

describe("createNeonSignTexture", () => {
  let originalGetContext: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalGetContext = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      "getContext",
    );
  });

  afterEach(() => {
    if (originalGetContext) {
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", originalGetContext);
    } else {
      delete (HTMLCanvasElement.prototype as unknown as Record<string, unknown>).getContext;
    }
    vi.restoreAllMocks();
  });

  const mockCanvasContext = (ctx: CanvasRenderingContext2D | null): void => {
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

  it("draws horizontal neon Hangul glyphs onto a canvas texture", () => {
    const fillRect = vi.fn();
    const strokeRect = vi.fn();
    const fillText = vi.fn();
    const mockContext = {
      shadowBlur: 0,
      shadowColor: "",
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      font: "",
      textAlign: "",
      textBaseline: "",
      fillRect,
      strokeRect,
      fillText,
    } as unknown as CanvasRenderingContext2D;

    mockCanvasContext(mockContext);

    const texture = createNeonSignTexture({
      id: "dojang",
      text: "흑괘",
      color: 0xffd166,
      position: [0, 3, -5],
      width: 2,
      height: 0.8,
    });

    expect(texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(fillRect).toHaveBeenCalledTimes(2);
    expect(strokeRect).toHaveBeenCalledTimes(1);
    // Two passes per glyph: neon glow + white-hot gas core
    expect(fillText).toHaveBeenCalledTimes(4);
    expect(fillText).toHaveBeenCalledWith("흑", expect.any(Number), expect.any(Number));
    expect(fillText).toHaveBeenCalledWith("괘", expect.any(Number), expect.any(Number));
    texture.dispose();
  });

  it("draws vertical neon Hangul glyphs stacked along Y", () => {
    const fillText = vi.fn();
    const mockContext = {
      shadowBlur: 0,
      shadowColor: "",
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      font: "",
      textAlign: "",
      textBaseline: "",
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText,
    } as unknown as CanvasRenderingContext2D;

    mockCanvasContext(mockContext);

    const texture = createNeonSignTexture({
      id: "vital-strike",
      text: "소격",
      color: 0xff0044,
      position: [2, 2, -5],
      width: 0.7,
      height: 2,
      vertical: true,
    });

    expect(fillText).toHaveBeenCalledTimes(4);
    const firstCall = fillText.mock.calls[0];
    const secondCall = fillText.mock.calls[2];
    expect(firstCall[1]).toBe(secondCall[1]);
    expect(firstCall[2]).toBeLessThan(secondCall[2]);
    texture.dispose();
  });

  it("returns a texture gracefully when 2D canvas context is unavailable", () => {
    mockCanvasContext(null);
    const texture = createNeonSignTexture({
      id: "discipline",
      text: "수련",
      color: 0x00ffc8,
      position: [0, 2, -5],
      width: 1.5,
      height: 0.8,
    });
    expect(texture).toBeInstanceOf(THREE.CanvasTexture);
    texture.dispose();
  });
});
