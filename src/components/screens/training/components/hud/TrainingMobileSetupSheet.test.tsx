/**
 * Unit tests for TrainingMobileSetupSheet.
 *
 * The sheet is the only mobile entry point for the training-mode selector, the
 * archetype picker, the anatomy layers, the footwork drills and audio volume,
 * so the tests cover each tab, the dismiss paths and the focus/Escape contract.
 */

import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype } from "../../../../../types/common";
import { TrainingMobileSetupSheet } from "./TrainingMobileSetupSheet";

vi.mock("../../../../shared/ui/VolumeControl", () => ({
  VolumeControl: () => <div data-testid="volume-control">volume</div>,
}));

vi.mock("../FootworkDrillsOverlayHtml", () => ({
  default: ({
    isActive,
    onToggleActive,
  }: {
    isActive: boolean;
    onToggleActive: () => void;
  }) => (
    <div data-testid="mock-footwork-drills" data-active={isActive}>
      <button type="button" onClick={onToggleActive} data-testid="mock-footwork-toggle">
        toggle drill
      </button>
    </div>
  ),
}));

afterEach(() => {
  cleanup();
});

const defaultProps = {
  open: true,
  tab: "mode" as const,
  onTabChange: vi.fn(),
  onClose: vi.fn(),
  width: 900,
  trainingMode: "basics" as const,
  onModeChange: vi.fn(),
  selectedArchetype: PlayerArchetype.MUSA,
  onArchetypeSelect: vi.fn(),
  visibleAnatomyLayers: [],
  onAnatomyLayerToggle: vi.fn(),
  anatomyOpacity: 0.6,
  onAnatomyOpacityChange: vi.fn(),
  onAnatomyShowAll: vi.fn(),
  onAnatomyHideAll: vi.fn(),
  footworkDrillType: "circular_left" as const,
  footworkDrillStep: 0,
  footworkDrillActive: false,
  onStartFootworkDrill: vi.fn(),
  onStopFootworkDrill: vi.fn(),
  onAdvanceFootworkStep: vi.fn(),
};

describe("TrainingMobileSetupSheet", () => {
  describe("visibility", () => {
    it("renders nothing while closed", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} open={false} />);

      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("training-mobile-setup-backdrop"),
      ).not.toBeInTheDocument();
    });

    it("renders an accessible modal dialog when open", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} />);

      const dialog = screen.getByRole("dialog", {
        name: "훈련 설정 | Training Setup",
      });
      expect(dialog).toHaveAttribute("aria-modal", "true");
      expect(screen.getByTestId("training-mobile-setup-sheet")).toBe(dialog);
      // Focus moves to the close control so keyboard users are never stranded.
      expect(screen.getByTestId("training-mobile-setup-close")).toHaveFocus();
    });
  });

  describe("dismissing", () => {
    it("closes from the close button", () => {
      const onClose = vi.fn();
      render(<TrainingMobileSetupSheet {...defaultProps} onClose={onClose} />);

      fireEvent.click(screen.getByTestId("training-mobile-setup-close"));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("closes from the backdrop", () => {
      const onClose = vi.fn();
      render(<TrainingMobileSetupSheet {...defaultProps} onClose={onClose} />);

      fireEvent.click(screen.getByTestId("training-mobile-setup-backdrop"));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("closes on Escape and unsubscribes afterwards", () => {
      const onClose = vi.fn();
      const { unmount } = render(
        <TrainingMobileSetupSheet {...defaultProps} onClose={onClose} />,
      );

      fireEvent.keyDown(window, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);

      // Other keys are ignored.
      fireEvent.keyDown(window, { key: "Enter" });
      expect(onClose).toHaveBeenCalledTimes(1);

      unmount();
      fireEvent.keyDown(window, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("tabs", () => {
    it("exposes a tablist with the active tab selected", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} tab="archetype" />);

      const tabs = screen.getAllByRole("tab");
      expect(tabs).toHaveLength(3);
      expect(
        screen.getByTestId("training-mobile-tab-archetype"),
      ).toHaveAttribute("aria-selected", "true");
      expect(screen.getByTestId("training-mobile-tab-mode")).toHaveAttribute(
        "aria-selected",
        "false",
      );
      expect(screen.getByTestId("training-mobile-tab-archetype")).toHaveAttribute(
        "aria-controls",
        "trm-tabpanel-archetype",
      );
    });

    it("reports tab changes", () => {
      const onTabChange = vi.fn();
      render(
        <TrainingMobileSetupSheet {...defaultProps} onTabChange={onTabChange} />,
      );

      fireEvent.click(screen.getByTestId("training-mobile-tab-anatomy"));
      expect(onTabChange).toHaveBeenCalledWith("anatomy");
    });
  });

  describe("mode tab", () => {
    it("renders every training mode and reports selection", () => {
      const onModeChange = vi.fn();
      render(
        <TrainingMobileSetupSheet
          {...defaultProps}
          onModeChange={onModeChange}
        />,
      );

      const modes = [
        "basics",
        "advanced",
        "free",
        "stance_training",
        "vital_point",
        "combo_practice",
        "footwork",
      ];

      for (const mode of modes) {
        expect(screen.getByTestId(`mode-${mode}`)).toBeInTheDocument();
      }

      fireEvent.click(screen.getByTestId("mode-vital_point"));
      expect(onModeChange).toHaveBeenCalledWith("vital_point");
    });

    it("shows footwork drill controls only in footwork mode", () => {
      const { rerender } = render(
        <TrainingMobileSetupSheet {...defaultProps} trainingMode="basics" />,
      );

      expect(
        screen.queryByTestId("mock-footwork-drills"),
      ).not.toBeInTheDocument();

      rerender(
        <TrainingMobileSetupSheet {...defaultProps} trainingMode="footwork" />,
      );
      expect(screen.getByTestId("mock-footwork-drills")).toBeInTheDocument();
    });

    it("starts and stops the footwork drill from the toggle", () => {
      const onStartFootworkDrill = vi.fn();
      const onStopFootworkDrill = vi.fn();

      const { rerender } = render(
        <TrainingMobileSetupSheet
          {...defaultProps}
          trainingMode="footwork"
          footworkDrillActive={false}
          onStartFootworkDrill={onStartFootworkDrill}
          onStopFootworkDrill={onStopFootworkDrill}
        />,
      );

      fireEvent.click(screen.getByTestId("mock-footwork-toggle"));
      expect(onStartFootworkDrill).toHaveBeenCalledWith("circular_left");
      expect(onStopFootworkDrill).not.toHaveBeenCalled();

      rerender(
        <TrainingMobileSetupSheet
          {...defaultProps}
          trainingMode="footwork"
          footworkDrillActive
          onStartFootworkDrill={onStartFootworkDrill}
          onStopFootworkDrill={onStopFootworkDrill}
        />,
      );

      fireEvent.click(screen.getByTestId("mock-footwork-toggle"));
      expect(onStopFootworkDrill).toHaveBeenCalledTimes(1);
    });
  });

  describe("archetype tab", () => {
    it("lists every archetype with bilingual names", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} tab="archetype" />);

      const musa = screen.getByTestId(
        `training-mobile-archetype-${PlayerArchetype.MUSA}`,
      );
      expect(musa).toHaveAttribute("aria-pressed", "true");
      expect(musa).toHaveTextContent("무사");
      expect(musa).toHaveTextContent("Traditional Warrior");

      const hacker = screen.getByTestId(
        `training-mobile-archetype-${PlayerArchetype.HACKER}`,
      );
      expect(hacker).toHaveAttribute("aria-pressed", "false");
      expect(hacker).toHaveTextContent("해커");
    });

    it("reports the selected archetype", () => {
      const onArchetypeSelect = vi.fn();
      render(
        <TrainingMobileSetupSheet
          {...defaultProps}
          tab="archetype"
          onArchetypeSelect={onArchetypeSelect}
        />,
      );

      fireEvent.click(
        screen.getByTestId(
          `training-mobile-archetype-${PlayerArchetype.AMSALJA}`,
        ),
      );
      expect(onArchetypeSelect).toHaveBeenCalledWith(PlayerArchetype.AMSALJA);
    });
  });

  describe("anatomy tab", () => {
    it("renders the anatomy layer controls", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} tab="anatomy" />);

      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();
      expect(
        screen.getByLabelText("불투명도 조절 | Anatomy opacity"),
      ).toBeInTheDocument();
    });

    it("clamps the anatomy panel width to the sheet", () => {
      const { rerender } = render(
        <TrainingMobileSetupSheet {...defaultProps} tab="anatomy" width={1400} />,
      );
      expect(screen.getByTestId("anatomy-controls-html")).toHaveStyle({
        width: "420px",
      });

      rerender(
        <TrainingMobileSetupSheet {...defaultProps} tab="anatomy" width={200} />,
      );
      expect(screen.getByTestId("anatomy-controls-html")).toHaveStyle({
        width: "190px",
      });
    });
  });

  describe("audio", () => {
    it("keeps the volume control in the sheet footer", () => {
      render(<TrainingMobileSetupSheet {...defaultProps} />);

      expect(screen.getByTestId("volume-control")).toBeInTheDocument();
      expect(screen.getByText("음량 | Audio")).toBeInTheDocument();
    });

    it("keeps audio available on every tab", () => {
      const { rerender } = render(
        <TrainingMobileSetupSheet {...defaultProps} tab="archetype" />,
      );
      expect(screen.getByTestId("volume-control")).toBeInTheDocument();

      rerender(<TrainingMobileSetupSheet {...defaultProps} tab="anatomy" />);
      expect(screen.getByTestId("volume-control")).toBeInTheDocument();
    });
  });
});
