import { describe, expect, it } from "vitest";
import { getNeonFlicker } from "./neonSignTexture";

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
