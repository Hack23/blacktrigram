/**
 * Tests for colorUtils CSS hex conversions.
 *
 * The numeric-color → CSS-string path is used per-frame by HUD/effect
 * components (GripStrengthMeter, ActionFeedback, BoneClothing textures),
 * so malformed colors must degrade to a valid CSS color rather than
 * emitting strings like "#-1" or "#1.8".
 *
 * @module utils/colorUtils.test
 * @category Tests
 * @korean 색상유틸테스트
 */

import { describe, expect, it } from "vitest";
import { hexColorToCSS, hexToRgbaString, toHex } from "./colorUtils";

describe("toHex / hexColorToCSS", () => {
  it("formats in-range colors as zero-padded 6-digit hex", () => {
    expect(toHex(0x00ffff)).toBe("00ffff");
    expect(hexColorToCSS(0x00ffff)).toBe("#00ffff");
    expect(hexColorToCSS(0xff6600)).toBe("#ff6600");
    expect(toHex(0)).toBe("000000");
  });

  it("truncates fractional colors instead of emitting a decimal point", () => {
    expect(hexColorToCSS(255.9)).toBe("#0000ff");
  });

  it("masks overflow above 24 bits", () => {
    expect(hexColorToCSS(0x1ff0000)).toBe("#ff0000");
  });

  it("falls back to black for negative and non-finite colors", () => {
    expect(hexColorToCSS(-1)).toBe("#000000");
    expect(hexColorToCSS(NaN)).toBe("#000000");
    expect(hexColorToCSS(Infinity)).toBe("#000000");
  });
});

describe("hexToRgbaString", () => {
  it("converts channels and alpha", () => {
    expect(hexToRgbaString(0xff6600, 0.5)).toBe("rgba(255, 102, 0, 0.5)");
    expect(hexToRgbaString(0x000000)).toBe("rgba(0, 0, 0, 1)");
  });

  it("clamps alpha into [0, 1] and defaults non-finite alpha to opaque", () => {
    expect(hexToRgbaString(0xff6600, 2)).toBe("rgba(255, 102, 0, 1)");
    expect(hexToRgbaString(0xff6600, -0.5)).toBe("rgba(255, 102, 0, 0)");
    expect(hexToRgbaString(0xff6600, Number.NaN)).toBe("rgba(255, 102, 0, 1)");
  });

  it("sanitizes the hex input like toHex", () => {
    expect(hexToRgbaString(Number.NaN, 1)).toBe("rgba(0, 0, 0, 1)");
    expect(hexToRgbaString(-1, 1)).toBe("rgba(0, 0, 0, 1)");
    expect(hexToRgbaString(0x1ff6600, 1)).toBe("rgba(255, 102, 0, 1)");
  });
});
