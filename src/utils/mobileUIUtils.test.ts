/**
 * Tests for mobileUIUtils (getMobileKoreanFontSize)
 *
 * This file previously had no tests (75% coverage from incidental imports).
 * Locks in the responsive breakpoints (380 / 450 / 768) and the Super HD
 * +10% enhancement boost.
 */

import { describe, expect, it } from "vitest";
import { getKoreanFontSize } from "../types/constants/typography";
import { getMobileKoreanFontSize } from "./mobileUIUtils";

describe("getMobileKoreanFontSize", () => {
  it.each(["SMALL", "MEDIUM", "LARGE"] as const)(
    "matches getKoreanFontSize below the Super HD threshold for %s",
    (size) => {
      for (const width of [320, 375, 379, 380, 420, 449, 450, 767]) {
        expect(getMobileKoreanFontSize(size, width)).toBe(
          getKoreanFontSize(size, width),
        );
      }
    },
  );

  it("boosts font size by 10% (rounded up) at exactly 768px and above", () => {
    // MEDIUM regular = 20 → ceil(22) = 22
    expect(getMobileKoreanFontSize("MEDIUM", 768)).toBe(22);
    expect(getMobileKoreanFontSize("MEDIUM", 1920)).toBe(22);
    // SMALL regular = 17 → ceil(18.7) = 19
    expect(getMobileKoreanFontSize("SMALL", 768)).toBe(19);
    // LARGE regular = 24 → ceil(26.4) = 27
    expect(getMobileKoreanFontSize("LARGE", 1024)).toBe(27);
  });

  it("does not boost at 767px", () => {
    expect(getMobileKoreanFontSize("MEDIUM", 767)).toBe(
      getKoreanFontSize("MEDIUM", 767),
    );
  });

  it("falls back to the extra-small size for NaN/negative viewport widths", () => {
    expect(getMobileKoreanFontSize("MEDIUM", Number.NaN)).toBe(17);
    expect(getMobileKoreanFontSize("MEDIUM", -100)).toBe(17);
    expect(getMobileKoreanFontSize("SMALL", Number.NaN)).toBe(15);
  });

  it("throws a descriptive error for an unknown size from untyped callers", () => {
    expect(() =>
      getMobileKoreanFontSize("HUGE" as never, 375),
    ).toThrow(/unknown size "HUGE"/);
  });
});

describe("getKoreanFontSize (underlying responsive scale)", () => {
  it.each([
    ["SMALL", 379, 15],
    ["SMALL", 380, 16],
    ["SMALL", 449, 16],
    ["SMALL", 450, 17],
    ["MEDIUM", 320, 17],
    ["MEDIUM", 400, 18],
    ["MEDIUM", 768, 20],
    ["LARGE", 320, 20],
    ["LARGE", 420, 22],
    ["LARGE", 1920, 24],
  ] as const)("returns %spx for %s at %spx", (size, width, expected) => {
    expect(getKoreanFontSize(size, width)).toBe(expected);
  });

  it("treats Infinity width as the regular size but NaN as extra-small", () => {
    expect(getKoreanFontSize("MEDIUM", Number.POSITIVE_INFINITY)).toBe(20);
    expect(getKoreanFontSize("MEDIUM", Number.NaN)).toBe(17);
  });
});
