/**
 * Placement of the eight trigrams (팔괘) inlaid in the dojang floor.
 *
 * Pure data: the bars are derived from the Unicode symbol of every stance, so
 * the floor can never disagree with the trigram system.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 바닥팔괘배치
 */

import { TRIGRAM_DATA } from "../../../../../systems/trigram/types";
import { TrigramStance } from "../../../../../types/common";

/** One solid (yang) or half (yin) bar of a trigram. */
export interface TrigramBar {
  readonly stance: TrigramStance;
  readonly x: number;
  readonly z: number;
  /** Rotation around the vertical axis in radians */
  readonly rotationY: number;
  readonly length: number;
}

/**
 * Earlier Heaven (선천팔괘) order, clockwise from the far side of the arena.
 * Opposite trigrams are exact complements, as on the Korean flag.
 */
export const EARLIER_HEAVEN_ORDER: readonly TrigramStance[] = [
  TrigramStance.GEON,
  TrigramStance.SON,
  TrigramStance.GAM,
  TrigramStance.GAN,
  TrigramStance.GON,
  TrigramStance.JIN,
  TrigramStance.LI,
  TrigramStance.TAE,
];

const FIRST_TRIGRAM_CODE_POINT = 0x2630; // ☰
const BAR_LENGTH_RATIO = 0.27;
const LINE_SPACING_RATIO = 0.066;
/** Share of the bar length left open in the middle of a broken line */
const YIN_GAP = 0.2;

/** Thickness of a bar relative to the ring radius. */
export const BAR_THICKNESS_RATIO = 0.036;

/** Lines of a trigram from bottom to top; `true` is yang (solid). */
export function getTrigramLines(
  stance: TrigramStance,
): readonly [boolean, boolean, boolean] {
  const code = TRIGRAM_DATA[stance].symbol.charCodeAt(0) - FIRST_TRIGRAM_CODE_POINT;
  return [(code & 4) === 0, (code & 2) === 0, (code & 1) === 0];
}

/** Bars of all eight trigrams on a ring; the bottom line faces the center. */
export function getTrigramBars(radius: number): readonly TrigramBar[] {
  const length = radius * BAR_LENGTH_RATIO;
  const spacing = radius * LINE_SPACING_RATIO;

  return EARLIER_HEAVEN_ORDER.flatMap((stance, index) => {
    const angle = (index / EARLIER_HEAVEN_ORDER.length) * Math.PI * 2;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const bar = (line: number, along: number, barLength: number): TrigramBar => {
      const distance = radius + (line - 1) * spacing;
      return {
        stance,
        x: sin * distance + cos * along,
        z: -cos * distance + sin * along,
        rotationY: -angle,
        length: barLength,
      };
    };

    return getTrigramLines(stance).flatMap((isYang, line) => {
      if (isYang) return [bar(line, 0, length)];
      const half = (length * (1 - YIN_GAP)) / 2;
      const offset = (length - half) / 2;
      return [bar(line, -offset, half), bar(line, offset, half)];
    });
  });
}
