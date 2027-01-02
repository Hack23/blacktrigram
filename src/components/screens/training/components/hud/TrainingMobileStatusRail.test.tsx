/**
 * Unit tests for TrainingMobileStatusRail.
 *
 * The rail is the only place mobile players can see dummy health, hits, combo,
 * accuracy, session time and distance, so every one of those readouts is
 * asserted here — including the defended edge cases (clamping, rounding and
 * missing optional stats).
 */

import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype } from "../../../../../types/common";
import {
  TRAINING_MODE_LABELS,
  formatSessionDuration,
} from "../../trainingMobileLabels";
import { TrainingMobileStatusRail } from "./TrainingMobileStatusRail";

afterEach(() => {
  cleanup();
});

const defaultProps = {
  dummyHealth: 64,
  stats: { hits: 12, combo: 3, accuracy: 85.6, bestCombo: 5 },
  sessionDuration: 83,
  distanceToDummy: 0.8,
  effectiveReach: 1.1,
  trainingMode: "basics" as const,
  onOpenModeSheet: vi.fn(),
  selectedArchetype: PlayerArchetype.MUSA,
  onOpenArchetypeSheet: vi.fn(),
};

describe("TrainingMobileStatusRail", () => {
  describe("vitals", () => {
    it("renders the dummy health bar with an accessible value", () => {
      render(<TrainingMobileStatusRail {...defaultProps} />);

      const bar = screen.getByRole("progressbar", {
        name: "더미 체력 | Dummy health",
      });
      expect(bar).toHaveAttribute("aria-valuenow", "64");
      expect(bar).toHaveAttribute("aria-valuemin", "0");
      expect(bar).toHaveAttribute("aria-valuemax", "100");
      expect(screen.getByTestId("training-mobile-status-rail")).toHaveTextContent(
        "64%",
      );
    });

    it("clamps health outside 0-100", () => {
      const { rerender } = render(
        <TrainingMobileStatusRail
          {...defaultProps}
          dummyHealth={150}
        />,
      );

      expect(
        screen.getByRole("progressbar", { name: "더미 체력 | Dummy health" }),
      ).toHaveAttribute("aria-valuenow", "100");
      expect(screen.getByTestId("training-mobile-status-rail")).toHaveTextContent(
        "100%",
      );

      rerender(<TrainingMobileStatusRail {...defaultProps} dummyHealth={-20} />);
      expect(
        screen.getByRole("progressbar", { name: "더미 체력 | Dummy health" }),
      ).toHaveAttribute("aria-valuenow", "0");
      expect(screen.getByTestId("training-mobile-status-rail")).toHaveTextContent(
        "0%",
      );
    });
  });

  describe("statistics", () => {
    it("shows hits, combo, rounded accuracy and formatted time", () => {
      render(<TrainingMobileStatusRail {...defaultProps} />);

      const chips = screen.getByTestId("training-mobile-stat-chips");
      expect(chips).toHaveTextContent("명중 | Hits");
      expect(chips).toHaveTextContent("12");
      expect(chips).toHaveTextContent("콤보 | Combo");
      expect(chips).toHaveTextContent("5");
      expect(chips).toHaveTextContent("정확 | Accuracy");
      expect(chips).toHaveTextContent("86%");
      expect(chips).toHaveTextContent("시간 | Time");
      expect(chips).toHaveTextContent("01:23");
    });

    it("uses the live combo when it beats the recorded best", () => {
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          stats={{ hits: 1, combo: 9, accuracy: 50, bestCombo: 5 }}
        />,
      );

      const chips = screen.getByTestId("training-mobile-stat-chips");
      expect(chips).toHaveTextContent("콤보 | Combo");
      expect(chips).toHaveTextContent("9");
    });

    it("falls back to zero when no best combo is tracked", () => {
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          stats={{ hits: 0, combo: 0, accuracy: 0 }}
          sessionDuration={Number.NaN}
        />,
      );

      const chips = screen.getByTestId("training-mobile-stat-chips");
      expect(chips).toHaveTextContent("콤보 | Combo");
      expect(chips).toHaveTextContent("0");
      expect(chips).toHaveTextContent("시간 | Time");
      expect(chips).toHaveTextContent("00:00");
      expect(chips).not.toHaveTextContent("NaN");
    });

    it("marks the distance chip in range and out of range", () => {
      const { rerender } = render(
        <TrainingMobileStatusRail {...defaultProps} />,
      );

      expect(screen.getByTestId("training-mobile-distance-chip")).toHaveClass(
        "trm-chip--good",
      );
      expect(screen.getByTestId("training-mobile-distance-chip")).toHaveTextContent(
        "0.80m / 1.10m",
      );

      rerender(
        <TrainingMobileStatusRail
          {...defaultProps}
          distanceToDummy={2.4}
          effectiveReach={1.1}
        />,
      );
      expect(screen.getByTestId("training-mobile-distance-chip")).toHaveClass(
        "trm-chip--bad",
      );
    });

    it("treats a missing reach as out of range", () => {
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          distanceToDummy={0.2}
          effectiveReach={0}
        />,
      );

      expect(screen.getByTestId("training-mobile-distance-chip")).toHaveClass(
        "trm-chip--bad",
      );
    });
  });

  describe("training mode", () => {
    it("labels the current mode and opens the mode sheet", () => {
      const onOpenModeSheet = vi.fn();
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          trainingMode="footwork"
          onOpenModeSheet={onOpenModeSheet}
        />,
      );

      const chip = screen.getByTestId("training-mobile-mode-chip");
      expect(chip).toHaveTextContent("보법");
      expect(chip).toHaveAttribute(
        "aria-label",
        `훈련 모드 변경: ${TRAINING_MODE_LABELS.footwork.korean} | Change training mode: ${TRAINING_MODE_LABELS.footwork.english}`,
      );

      fireEvent.click(chip);
      expect(onOpenModeSheet).toHaveBeenCalledTimes(1);
    });
  });

  describe("formatSessionDuration", () => {
    it.each([
      [0, "00:00"],
      [9, "00:09"],
      [83, "01:23"],
      [600, "10:00"],
      [3599, "59:59"],
    ])("formats %i seconds as %s", (seconds, expected) => {
      expect(formatSessionDuration(seconds)).toBe(expected);
    });

    it("guards against invalid durations", () => {
      expect(formatSessionDuration(-5)).toBe("00:00");
      expect(formatSessionDuration(Number.NaN)).toBe("00:00");
      expect(formatSessionDuration(Number.POSITIVE_INFINITY)).toBe("00:00");
    });
  });
  describe("archetype chip", () => {
    it("shows the current archetype and opens the archetype sheet", () => {
      const onOpenArchetypeSheet = vi.fn();
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          selectedArchetype={PlayerArchetype.AMSALJA}
          onOpenArchetypeSheet={onOpenArchetypeSheet}
        />,
      );

      const chip = screen.getByTestId("training-mobile-archetype-chip");
      expect(chip).toHaveTextContent("암살자");
      expect(chip).toHaveAttribute(
        "aria-label",
        "훈련 원형 변경: 암살자 | Change training archetype: Shadow Assassin",
      );

      fireEvent.click(chip);
      expect(onOpenArchetypeSheet).toHaveBeenCalledTimes(1);
    });

    it("falls back to the raw id when the asset metadata is missing", () => {
      render(
        <TrainingMobileStatusRail
          {...defaultProps}
          selectedArchetype={"unknown" as PlayerArchetype}
        />,
      );

      expect(
        screen.getByTestId("training-mobile-archetype-chip"),
      ).toHaveTextContent("unknown");
    });
  });
});
