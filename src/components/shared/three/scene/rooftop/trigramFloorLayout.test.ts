import { describe, expect, it } from "vitest";
import { TrigramStance } from "../../../../../types/common";
import { EARLIER_HEAVEN_ORDER, getTrigramBars, getTrigramLines } from "./trigramFloorLayout";

describe("trigram floor", () => {
  it("contains every stance once", () => {
    expect([...EARLIER_HEAVEN_ORDER].sort()).toEqual(Object.values(TrigramStance).sort());
  });

  // Bottom line first; 1 is a solid (yang) line.
  it.each([
    [TrigramStance.GEON, "111"],
    [TrigramStance.TAE, "110"],
    [TrigramStance.LI, "101"],
    [TrigramStance.JIN, "100"],
    [TrigramStance.SON, "011"],
    [TrigramStance.GAM, "010"],
    [TrigramStance.GAN, "001"],
    [TrigramStance.GON, "000"],
  ])("reads the lines of %s as %s", (stance, lines) => {
    expect(getTrigramLines(stance).map(Number).join("")).toBe(lines);
  });

  it("places complementary trigrams opposite each other", () => {
    for (let index = 0; index < 4; index++) {
      const opposite = getTrigramLines(EARLIER_HEAVEN_ORDER[index + 4]);
      expect(getTrigramLines(EARLIER_HEAVEN_ORDER[index])).toEqual(opposite.map((line) => !line));
    }
  });

  it("draws one bar per solid line and two per broken line", () => {
    const bars = getTrigramBars(3);
    expect(bars).toHaveLength(36);
    expect(bars.filter(({ stance }) => stance === TrigramStance.GEON)).toHaveLength(3);
    expect(bars.filter(({ stance }) => stance === TrigramStance.GON)).toHaveLength(6);
  });

  it("puts heaven at the far side with its bottom line nearest to the center", () => {
    const heaven = getTrigramBars(3).filter(({ stance }) => stance === TrigramStance.GEON);
    expect(heaven.map(({ x }) => Math.abs(x))).toEqual([0, 0, 0]);
    expect(heaven[1].z).toBeCloseTo(-3);
    expect(heaven[0].z).toBeGreaterThan(heaven[2].z);
  });

  it("orders the trigrams clockwise as seen from above", () => {
    const bars = getTrigramBars(3).filter(({ stance }) => stance === TrigramStance.GAM);
    expect(bars.every(({ x }) => x > 2)).toBe(true);
  });
});
