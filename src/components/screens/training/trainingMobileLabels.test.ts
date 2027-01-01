/**
 * Unit tests for the shared mobile training labels.
 *
 * The status rail and the setup sheet both read these maps; a missing mode
 * would silently render an empty chip, so completeness is asserted.
 */

import { describe, expect, it } from "vitest";
import type { TrainingMode } from "./components/TrainingModeSelectorOverlayHtml";
import {
  TRAINING_MODE_LABELS,
  formatSessionDuration,
} from "./trainingMobileLabels";

const MODES: readonly TrainingMode[] = [
  "basics",
  "advanced",
  "free",
  "stance_training",
  "vital_point",
  "combo_practice",
  "footwork",
];

describe("TRAINING_MODE_LABELS", () => {
  it("labels every training mode in Korean and English", () => {
    expect(Object.keys(TRAINING_MODE_LABELS).sort()).toEqual([...MODES].sort());

    for (const mode of MODES) {
      const label = TRAINING_MODE_LABELS[mode];
      expect(label.korean.length).toBeGreaterThan(0);
      expect(label.english.length).toBeGreaterThan(0);
      // Chips are narrow: keep the Korean label to at most three syllables.
      expect(label.korean.length).toBeLessThanOrEqual(3);
    }
  });

  it("uses distinct short labels", () => {
    const korean = MODES.map((mode) => TRAINING_MODE_LABELS[mode].korean);
    expect(new Set(korean).size).toBe(korean.length);
  });
});

describe("formatSessionDuration", () => {
  it("pads minutes and seconds", () => {
    expect(formatSessionDuration(0)).toBe("00:00");
    expect(formatSessionDuration(5)).toBe("00:05");
    expect(formatSessionDuration(83)).toBe("01:23");
    expect(formatSessionDuration(3599)).toBe("59:59");
  });

  it("floors fractional seconds", () => {
    expect(formatSessionDuration(83.9)).toBe("01:23");
  });

  it("normalises invalid input", () => {
    expect(formatSessionDuration(-1)).toBe("00:00");
    expect(formatSessionDuration(Number.NaN)).toBe("00:00");
    expect(formatSessionDuration(Number.POSITIVE_INFINITY)).toBe("00:00");
  });
});
