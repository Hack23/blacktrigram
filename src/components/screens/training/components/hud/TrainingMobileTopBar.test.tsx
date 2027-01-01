/**
 * Unit tests for TrainingMobileTopBar.
 *
 * Focus: the toolbar never clips a control on a narrow phone, every action is
 * reachable, and the state readout is announced to assistive technology.
 */

import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import { TrainingMobileTopBar } from "./TrainingMobileTopBar";

afterEach(() => {
  cleanup();
});

const defaultProps = {
  width: 900,
  isTraining: false,
  onStartTraining: vi.fn(),
  onStopTraining: vi.fn(),
  selectedArchetype: PlayerArchetype.MUSA,
  currentStance: TrigramStance.GEON,
  overlayVisible: false,
  onToggleOverlay: vi.fn(),
  onReturnToMenu: vi.fn(),
  onPlaySFX: vi.fn(),
  onOpenSetup: vi.fn(),
  anatomyExpanded: false,
  onToggleAnatomy: vi.fn(),
};

describe("TrainingMobileTopBar", () => {
  describe("training state", () => {
    it("shows the idle state", () => {
      render(<TrainingMobileTopBar {...defaultProps} />);

      const pill = screen.getByTestId("training-mobile-status-pill");
      expect(pill).toHaveAttribute("data-active", "false");
      expect(pill).toHaveTextContent("훈련 대기");
      expect(pill).toHaveTextContent("Standing by");
      expect(pill).toHaveAttribute("role", "status");
      expect(pill).toHaveAttribute("aria-live", "polite");
    });

    it("shows the active state", () => {
      render(<TrainingMobileTopBar {...defaultProps} isTraining />);

      const pill = screen.getByTestId("training-mobile-status-pill");
      expect(pill).toHaveAttribute("data-active", "true");
      expect(pill).toHaveTextContent("훈련 진행중");
      expect(pill).toHaveTextContent("Training active");
    });

    it("starts training from the idle state", () => {
      const onStartTraining = vi.fn();
      const onPlaySFX = vi.fn();
      render(
        <TrainingMobileTopBar
          {...defaultProps}
          onStartTraining={onStartTraining}
          onPlaySFX={onPlaySFX}
        />,
      );

      const button = screen.getByTestId("training-toggle-button");
      expect(button).toHaveAttribute("data-training-state", "inactive");
      expect(button).toHaveAttribute("aria-label", "훈련 시작 | Start training");

      fireEvent.click(button);
      expect(onStartTraining).toHaveBeenCalledTimes(1);
      expect(onPlaySFX).toHaveBeenCalledWith("menu_select");
    });

    it("stops training from the active state", () => {
      const onStopTraining = vi.fn();
      const onPlaySFX = vi.fn();
      render(
        <TrainingMobileTopBar
          {...defaultProps}
          isTraining
          onStopTraining={onStopTraining}
          onPlaySFX={onPlaySFX}
        />,
      );

      const button = screen.getByTestId("training-toggle-button");
      expect(button).toHaveAttribute("data-training-state", "active");
      expect(button).toHaveAttribute("aria-label", "훈련 중지 | Stop training");

      fireEvent.click(button);
      expect(onStopTraining).toHaveBeenCalledTimes(1);
      expect(onPlaySFX).toHaveBeenCalledWith("menu_back");
    });

    it("works without an optional SFX callback", () => {
      const onStartTraining = vi.fn();
      render(
        <TrainingMobileTopBar
          {...defaultProps}
          onStartTraining={onStartTraining}
          onPlaySFX={undefined}
        />,
      );

      fireEvent.click(screen.getByTestId("training-toggle-button"));
      expect(onStartTraining).toHaveBeenCalledTimes(1);
    });
  });

  describe("actions", () => {
    it("toggles anatomy and reports its expanded state", () => {
      const onToggleAnatomy = vi.fn();
      const { rerender } = render(
        <TrainingMobileTopBar
          {...defaultProps}
          onToggleAnatomy={onToggleAnatomy}
        />,
      );

      const button = screen.getByTestId("training-toggle-anatomy");
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveAttribute(
        "aria-label",
        "해부학 레이어 | Anatomy layers",
      );

      fireEvent.click(button);
      expect(onToggleAnatomy).toHaveBeenCalledTimes(1);

      rerender(
        <TrainingMobileTopBar
          {...defaultProps}
          onToggleAnatomy={onToggleAnatomy}
          anatomyExpanded
        />,
      );
      expect(screen.getByTestId("training-toggle-anatomy")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    it("reflects the vital point overlay state", () => {
      const onToggleOverlay = vi.fn();
      const { rerender } = render(
        <TrainingMobileTopBar
          {...defaultProps}
          onToggleOverlay={onToggleOverlay}
        />,
      );

      const button = screen.getByTestId("training-toggle-targets");
      expect(button).toHaveAttribute("aria-pressed", "false");

      fireEvent.click(button);
      expect(onToggleOverlay).toHaveBeenCalledTimes(1);

      rerender(
        <TrainingMobileTopBar
          {...defaultProps}
          onToggleOverlay={onToggleOverlay}
          overlayVisible
        />,
      );
      expect(screen.getByTestId("training-toggle-targets")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("opens the setup sheet and returns to the menu", () => {
      const onOpenSetup = vi.fn();
      const onReturnToMenu = vi.fn();
      render(
        <TrainingMobileTopBar
          {...defaultProps}
          onOpenSetup={onOpenSetup}
          onReturnToMenu={onReturnToMenu}
        />,
      );

      fireEvent.click(screen.getByTestId("training-toggle-setup"));
      expect(onOpenSetup).toHaveBeenCalledTimes(1);

      const menu = screen.getByTestId("return-to-menu-button");
      expect(menu).toHaveAttribute(
        "aria-label",
        "메뉴로 돌아가기 | Return to menu",
      );

      fireEvent.click(menu);
      expect(onReturnToMenu).toHaveBeenCalledTimes(1);
    });
  });

  describe("responsive wording", () => {
    it("shows the dojang badge and Korean captions on a wide viewport", () => {
      render(<TrainingMobileTopBar {...defaultProps} width={900} />);

      expect(screen.getByTestId("arena-location-badge")).toBeInTheDocument();
      expect(screen.getByTestId("training-toggle-anatomy")).toHaveTextContent(
        "해부",
      );
      expect(screen.getByTestId("training-toggle-setup")).toHaveTextContent(
        "설정",
      );
    });

    it("hides the dojang badge and captions on a narrow phone", () => {
      render(<TrainingMobileTopBar {...defaultProps} width={375} />);

      expect(
        screen.queryByTestId("arena-location-badge"),
      ).not.toBeInTheDocument();
      // Captions are dropped, aria-labels keep the buttons accessible.
      expect(screen.getByTestId("training-toggle-anatomy")).not.toHaveTextContent(
        "해부",
      );
      expect(screen.getByTestId("training-toggle-anatomy")).toHaveAttribute(
        "aria-label",
      );
      expect(screen.getByTestId("return-to-menu-button")).not.toHaveTextContent(
        "메뉴",
      );
    });
  });
});
