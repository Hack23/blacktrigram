/**
 * Unit tests for TrainingMobileHUD.
 *
 * Covers the layout contract that the mobile screenshot exposed: every HUD
 * region renders in its own grid cell, the stats rail carries the readouts the
 * desktop side panels used to own, and every mobile-only control is reachable.
 */

import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import type { PlayerState } from "../../../../../systems";
import { TrainingMobileHUD } from "./TrainingMobileHUD";

vi.mock("../../../../shared/three/ui/TechniqueBar", () => ({
  TechniqueBar: ({ containerWidth }: { containerWidth?: number }) => (
    <div data-testid="mock-technique-bar" data-width={containerWidth}>
      Technique Bar
    </div>
  ),
}));

vi.mock("../../../../shared/mobile", () => ({
  MobileMovementPad: () => <div data-testid="mock-movement-pad">pad</div>,
  MobileActionButtons: () => <div data-testid="mock-action-buttons">actions</div>,
  StanceWheelPure: ({
    expanded,
    onToggle,
    onStanceChange,
  }: {
    expanded: boolean;
    onToggle: () => void;
    onStanceChange: (index: number) => void;
  }) => (
    <div>
      <button
        type="button"
        data-testid={
          expanded ? "mock-stance-wheel-expanded" : "mock-stance-wheel"
        }
        onClick={onToggle}
      >
        stance
      </button>
      <button
        type="button"
        data-testid={
          expanded ? "mock-stance-select-expanded" : "mock-stance-select"
        }
        onClick={() => onStanceChange(3)}
      >
        select stance
      </button>
    </div>
  ),
  GestureRecognizerPure: () => <div data-testid="mock-gesture-recognizer" />,
}));

vi.mock("../../../../shared/ui/VolumeControl", () => ({
  VolumeControl: () => <div data-testid="volume-control">volume</div>,
}));

afterEach(() => {
  cleanup();
});

const createPlayer = (): PlayerState =>
  ({
    id: "training-player",
    name: { korean: "훈련생", english: "Trainee" },
    archetype: PlayerArchetype.MUSA,
    health: 100,
    maxHealth: 100,
    ki: 100,
    maxKi: 100,
    stamina: 100,
    maxStamina: 100,
    energy: 100,
    maxEnergy: 100,
    currentStance: TrigramStance.GEON,
    isBlocking: false,
  }) as unknown as PlayerState;

const defaultProps = {
  width: 840,
  height: 260,
  isTraining: true,
  onStartTraining: vi.fn(),
  onStopTraining: vi.fn(),
  selectedArchetype: PlayerArchetype.MUSA,
  onArchetypeSelect: vi.fn(),
  currentStance: TrigramStance.GEON,
  currentStanceIndex: 0,
  trainingMode: "basics" as const,
  onModeChange: vi.fn(),
  onReturnToMenu: vi.fn(),
  onPlaySFX: vi.fn(),
  dummyHealth: 64,
  stats: { hits: 12, combo: 3, accuracy: 86, bestCombo: 5 },
  sessionDuration: 83,
  distanceToDummy: 0.8,
  effectiveReach: 1.1,
  overlayVisible: false,
  onToggleOverlay: vi.fn(),
  techniques: [],
  player: createPlayer(),
  selectedIndex: 0,
  cooldowns: new Map<string, number>(),
  onTechniqueSelect: vi.fn(),
  stanceWheelExpanded: false,
  onToggleStanceWheel: vi.fn(),
  onStanceChange: vi.fn(),
  onMove: vi.fn(),
  onAttack: vi.fn(),
  onBlock: vi.fn(),
  onSwitchSide: vi.fn(),
  onGesture: vi.fn(),
  showFeedback: false,
  feedbackMessage: "",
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

describe("TrainingMobileHUD", () => {
  describe("layout regions", () => {
    it("renders the toolbar, stats rail and bottom band", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      expect(screen.getByTestId("training-mobile-top-bar")).toBeInTheDocument();
      expect(
        screen.getByTestId("training-mobile-status-rail"),
      ).toBeInTheDocument();
      expect(screen.getByTestId("training-mobile-bottom-band")).toBeInTheDocument();
      expect(
        screen.getByTestId("training-mobile-arena-clearance"),
      ).toBeInTheDocument();
    });

    it("keeps movement, techniques and actions in one landscape band", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      const band = screen.getByTestId("training-mobile-bottom-band");
      expect(band).toContainElement(screen.getByTestId("mock-movement-pad"));
      expect(band).toContainElement(screen.getByTestId("mock-technique-bar"));
      expect(band).toContainElement(screen.getByTestId("mock-action-buttons"));
      expect(
        screen.queryByTestId("training-mobile-controls"),
      ).not.toBeInTheDocument();
    });

    it("floats the thumb clusters above a full-width technique band", () => {
      render(<TrainingMobileHUD {...defaultProps} width={1460} height={452} />);

      const band = screen.getByTestId("training-mobile-bottom-band");
      expect(band).toContainElement(screen.getByTestId("mock-technique-bar"));
      expect(band).not.toContainElement(
        screen.getByTestId("mock-movement-pad"),
      );

      const floating = screen.getByTestId("training-mobile-floating-controls");
      expect(floating).toContainElement(screen.getByTestId("mock-movement-pad"));
      expect(floating).toContainElement(screen.getByTestId("mock-action-buttons"));
    });

    it("stacks a separate control row in portrait", () => {
      render(<TrainingMobileHUD {...defaultProps} width={375} height={667} />);

      expect(screen.getByTestId("training-mobile-technique-band")).toBeInTheDocument();
      const controls = screen.getByTestId("training-mobile-controls");
      expect(controls).toContainElement(screen.getByTestId("mock-movement-pad"));
      expect(controls).toContainElement(screen.getByTestId("mock-action-buttons"));
    });

    it("gives the technique bar the space left between the thumb clusters", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      const width = Number(
        screen.getByTestId("mock-technique-bar").getAttribute("data-width"),
      );
      expect(width).toBeGreaterThan(0);
      expect(width).toBeLessThan(defaultProps.width);
    });
  });

  describe("live readouts", () => {
    it("shows dummy health, hits, combo, accuracy, time and distance", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      const rail = screen.getByTestId("training-mobile-status-rail");
      expect(rail).toHaveTextContent("64%");
      expect(rail).toHaveTextContent("명중");
      expect(rail).toHaveTextContent("12");
      expect(rail).toHaveTextContent("콤보");
      expect(rail).toHaveTextContent("5");
      expect(rail).toHaveTextContent("정확");
      expect(rail).toHaveTextContent("86%");
      expect(rail).toHaveTextContent("01:23");
      expect(screen.getByTestId("training-mobile-distance-chip")).toHaveTextContent(
        "0.80m / 1.10m",
      );
    });

    it("surfaces the current training mode", () => {
      render(
        <TrainingMobileHUD {...defaultProps} trainingMode="vital_point" />,
      );

      expect(screen.getByTestId("training-mobile-mode-chip")).toHaveTextContent(
        "급소",
      );
    });
  });

  describe("session controls", () => {
    it("calls stop while training is active", () => {
      const onStopTraining = vi.fn();
      render(
        <TrainingMobileHUD {...defaultProps} onStopTraining={onStopTraining} />,
      );

      fireEvent.click(screen.getByTestId("training-toggle-button"));
      expect(onStopTraining).toHaveBeenCalledTimes(1);
    });

    it("calls start while training is idle", () => {
      const onStartTraining = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          isTraining={false}
          onStartTraining={onStartTraining}
        />,
      );

      fireEvent.click(screen.getByTestId("training-toggle-button"));
      expect(onStartTraining).toHaveBeenCalledTimes(1);
    });

    it("exposes the vital-point toggle state", () => {
      const { rerender } = render(<TrainingMobileHUD {...defaultProps} />);
      const button = screen.getByTestId("training-toggle-targets");
      expect(button).toHaveAttribute("aria-pressed", "false");

      rerender(<TrainingMobileHUD {...defaultProps} overlayVisible />);
      expect(screen.getByTestId("training-toggle-targets")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("keeps the return-to-menu button available", () => {
      const onReturnToMenu = vi.fn();
      render(
        <TrainingMobileHUD {...defaultProps} onReturnToMenu={onReturnToMenu} />,
      );

      fireEvent.click(screen.getByTestId("return-to-menu-button"));
      expect(onReturnToMenu).toHaveBeenCalledTimes(1);
    });
  });

  describe("setup sheet", () => {
    it("opens on the mode tab from the mode chip", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("training-mobile-mode-chip"));

      expect(screen.getByTestId("training-mobile-setup-sheet")).toBeInTheDocument();
      expect(screen.getByTestId("training-mobile-tab-mode")).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getByTestId("mode-basics")).toBeInTheDocument();
    });

    it("opens the archetype tab from the archetype chip", () => {
      render(
        <TrainingMobileHUD
          {...defaultProps}
          selectedArchetype={PlayerArchetype.HACKER}
        />,
      );

      expect(
        screen.getByTestId("training-mobile-archetype-chip"),
      ).toHaveTextContent("해커");

      fireEvent.click(screen.getByTestId("training-mobile-archetype-chip"));

      expect(screen.getByTestId("training-mobile-setup-sheet")).toBeInTheDocument();
      expect(
        screen.getByTestId("training-mobile-tab-archetype"),
      ).toHaveAttribute("aria-selected", "true");
      expect(
        screen.getByTestId("training-mobile-archetype-grid"),
      ).toBeInTheDocument();
    });

    it("opens the anatomy panel from the anatomy button and closes again", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      const toggle = screen.getByTestId("training-toggle-anatomy");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByTestId("anatomy-controls-html"),
      ).not.toBeInTheDocument();

      fireEvent.click(toggle);
      expect(screen.getByTestId("training-toggle-anatomy")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("training-mobile-setup-close"));
      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
    });

    it("lists every archetype with the selected one pressed", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      fireEvent.click(screen.getByTestId("training-toggle-setup"));
      fireEvent.click(screen.getByTestId("training-mobile-tab-archetype"));

      expect(
        screen.getByTestId(`training-mobile-archetype-${PlayerArchetype.MUSA}`),
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByTestId(`training-mobile-archetype-${PlayerArchetype.HACKER}`),
      ).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("sheet interactions", () => {
    it("closes the anatomy panel when the anatomy button is pressed again", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      const toggle = screen.getByTestId("training-toggle-anatomy");
      fireEvent.click(toggle);
      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("training-toggle-anatomy"));
      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("anatomy-controls-html"),
      ).not.toBeInTheDocument();
    });

    it("applies a mode change and closes the sheet", () => {
      const onModeChange = vi.fn();
      render(
        <TrainingMobileHUD {...defaultProps} onModeChange={onModeChange} />,
      );

      fireEvent.click(screen.getByTestId("training-mobile-mode-chip"));
      fireEvent.click(screen.getByTestId("mode-combo_practice"));

      expect(onModeChange).toHaveBeenCalledWith("combo_practice");
      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
    });

    it("applies an archetype change with a selection sound", () => {
      const onArchetypeSelect = vi.fn();
      const onPlaySFX = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          onArchetypeSelect={onArchetypeSelect}
          onPlaySFX={onPlaySFX}
        />,
      );

      fireEvent.click(screen.getByTestId("training-toggle-setup"));
      fireEvent.click(screen.getByTestId("training-mobile-tab-archetype"));
      fireEvent.click(
        screen.getByTestId(`training-mobile-archetype-${PlayerArchetype.HACKER}`),
      );

      expect(onArchetypeSelect).toHaveBeenCalledWith(PlayerArchetype.HACKER);
      expect(onPlaySFX).toHaveBeenCalledWith("menu_select");
      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
    });

    it("closes the sheet from the backdrop", () => {
      render(<TrainingMobileHUD {...defaultProps} />);

      fireEvent.click(screen.getByTestId("training-mobile-mode-chip"));
      fireEvent.click(screen.getByTestId("training-mobile-setup-backdrop"));
      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
    });
  });

  describe("stance and feedback", () => {
    it("replaces the technique bar with the compact stance grid", () => {
      render(<TrainingMobileHUD {...defaultProps} stanceWheelExpanded />);

      expect(
        screen.getByTestId("training-mobile-stance-panel"),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("mock-technique-bar"),
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId("mock-stance-wheel-expanded"),
      ).toBeInTheDocument();
    });

    it("changes stance and collapses the expanded grid", () => {
      const onStanceChange = vi.fn();
      const onToggleStanceWheel = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          stanceWheelExpanded
          onStanceChange={onStanceChange}
          onToggleStanceWheel={onToggleStanceWheel}
        />,
      );

      fireEvent.click(screen.getByTestId("mock-stance-select-expanded"));
      expect(onStanceChange).toHaveBeenCalledWith(3);
      expect(onToggleStanceWheel).toHaveBeenCalledTimes(1);
    });

    it("keeps the grid open when a stance is picked while collapsed", () => {
      const onStanceChange = vi.fn();
      const onToggleStanceWheel = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          onStanceChange={onStanceChange}
          onToggleStanceWheel={onToggleStanceWheel}
        />,
      );

      fireEvent.click(screen.getByTestId("mock-stance-select"));
      expect(onStanceChange).toHaveBeenCalledWith(3);
      expect(onToggleStanceWheel).not.toHaveBeenCalled();
    });

    it("toggles the grid from the collapsed stance control", () => {
      const onToggleStanceWheel = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          onToggleStanceWheel={onToggleStanceWheel}
        />,
      );

      fireEvent.click(screen.getByTestId("mock-stance-wheel"));
      expect(onToggleStanceWheel).toHaveBeenCalledTimes(1);
    });

    it("offers an explicit close control for the expanded grid", () => {
      const onToggleStanceWheel = vi.fn();
      render(
        <TrainingMobileHUD
          {...defaultProps}
          stanceWheelExpanded
          onToggleStanceWheel={onToggleStanceWheel}
        />,
      );

      fireEvent.click(
        screen.getByRole("button", { name: "자세 휠 닫기 | Close stance wheel" }),
      );
      expect(onToggleStanceWheel).toHaveBeenCalledTimes(1);
    });

    it("hides the feedback toast while the session is idle", () => {
      render(
        <TrainingMobileHUD
          {...defaultProps}
          isTraining={false}
          showFeedback
          feedbackMessage="대기 | Idle"
        />,
      );

      expect(
        screen.queryByTestId("training-mobile-feedback"),
      ).not.toBeInTheDocument();
    });

    it("shows the training feedback toast above the band", () => {
      render(
        <TrainingMobileHUD
          {...defaultProps}
          showFeedback
          feedbackMessage="완벽한 타격 | Perfect strike"
        />,
      );

      expect(screen.getByTestId("training-mobile-feedback")).toHaveTextContent(
        "완벽한 타격 | Perfect strike",
      );
    });
  });
});
