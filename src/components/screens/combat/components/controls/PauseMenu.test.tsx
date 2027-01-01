/**
 * PauseMenu Component Tests
 * Tests for the main pause menu overlay with submenus and confirmations
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AudioProvider } from "../../../../../audio/AudioProvider";
import { PauseMenu } from "./PauseMenu";

// Mock audio provider
const mockAudioManager = {
  isInitialized: true,
  masterVolume: 1,
  sfxVolume: 0.7,
  musicVolume: 0.5,
  muted: false,
  initialize: vi.fn().mockResolvedValue(undefined),
  loadAsset: vi.fn().mockResolvedValue(undefined),
  setVolume: vi.fn(),
  playMusic: vi.fn().mockResolvedValue(undefined),
  playSoundEffect: vi.fn().mockResolvedValue(undefined),
  playSFX: vi.fn().mockResolvedValue(undefined),
  stopMusic: vi.fn(),
  mute: vi.fn(),
  unmute: vi.fn(),
  fadeIn: vi.fn().mockResolvedValue(undefined),
  fadeOut: vi.fn().mockResolvedValue(undefined),
  playKoreanTechniqueSound: vi.fn().mockResolvedValue(undefined),
  playTrigramStanceSound: vi.fn().mockResolvedValue(undefined),
  playVitalPointHitSound: vi.fn().mockResolvedValue(undefined),
  playDojiangAmbience: vi.fn().mockResolvedValue(undefined),
};

const renderWithAudio = (component: React.ReactElement) => {
  return render(
    <AudioProvider manager={mockAudioManager} deferInitialization={false}>
      {component}
    </AudioProvider>
  );
};

describe("PauseMenu", () => {
  const mockOnResume = vi.fn();
  const mockOnRestart = vi.fn();
  const mockOnReturnToMenu = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("should render pause menu with title", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      expect(screen.getByTestId("pause-menu")).toBeInTheDocument();
      expect(screen.getByTestId("pause-title")).toHaveTextContent("일시정지 | Paused");
    });

    it("should render all menu buttons", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      expect(screen.getByTestId("pause-resume-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-restart-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-controls-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-settings-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-menu-button")).toBeInTheDocument();
    });

    it("should render ESC hint", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      expect(screen.getByTestId("pause-hint")).toHaveTextContent("ESC 키를 눌러 계속");
    });

    it("shows touch hints instead of keyboard hints on mobile", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
        />
      );

      const hint = screen.getByTestId("pause-hint");
      expect(hint).toHaveTextContent("Tap Resume to continue");
      expect(hint).not.toHaveTextContent("ESC");
    });

    it("scrolls instead of clipping on short mobile viewports", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
        />
      );

      const menu = screen.getByTestId("pause-menu");
      expect(menu).toHaveStyle({
        justifyContent: "flex-start",
        overflowY: "auto",
      });
    });

    it("offers difficulty selection on mobile", async () => {
      const onDifficultyChange = vi.fn();
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
          difficulty={2}
          onDifficultyChange={onDifficultyChange}
        />
      );

      expect(screen.getByTestId("pause-difficulty")).toBeInTheDocument();
      const selector = screen.getByTestId("difficulty-selector");
      const buttons = selector.querySelectorAll("button");
      expect(buttons.length).toBeGreaterThan(0);

      await user.click(buttons[buttons.length - 1]);
      expect(onDifficultyChange).toHaveBeenCalledTimes(1);
    });

    it("hides difficulty selection on desktop", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
          difficulty={2}
          onDifficultyChange={vi.fn()}
        />
      );

      expect(screen.queryByTestId("pause-difficulty")).toBeNull();
    });

    it("should apply mobile styles when isMobile is true", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
        />
      );

      const title = screen.getByTestId("pause-title");
      expect(title).toHaveStyle({ fontSize: "32px" });
    });
  });

  describe("User Interactions", () => {
    it("should call onResume when Resume button is clicked", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const resumeButton = screen.getByTestId("pause-resume-button");
      await user.click(resumeButton);

      expect(mockOnResume).toHaveBeenCalledTimes(1);
      expect(mockAudioManager.playSFX).toHaveBeenCalledWith("menu_select");
    });

    it("should show restart confirmation when Restart button is clicked", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const restartButton = screen.getByTestId("pause-restart-button");
      await user.click(restartButton);

      await waitFor(() => {
        expect(screen.getByTestId("confirm-dialog")).toBeInTheDocument();
        expect(screen.getByTestId("dialog-title")).toHaveTextContent("경기를 재시작하시겠습니까?");
      });
    });

    it("should show controls guide when Controls button is clicked", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const controlsButton = screen.getByTestId("pause-controls-button");
      await user.click(controlsButton);

      await waitFor(() => {
        expect(screen.getByTestId("controls-guide")).toBeInTheDocument();
      });
    });

    it("should show settings panel when Settings button is clicked", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const settingsButton = screen.getByTestId("pause-settings-button");
      await user.click(settingsButton);

      await waitFor(() => {
        expect(screen.getByTestId("quick-settings")).toBeInTheDocument();
      });
    });

    it("should show return to menu confirmation when Return to Menu is clicked", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const menuButton = screen.getByTestId("pause-menu-button");
      await user.click(menuButton);

      await waitFor(() => {
        expect(screen.getByTestId("confirm-dialog")).toBeInTheDocument();
        expect(screen.getByTestId("dialog-title")).toHaveTextContent("메인 메뉴로 돌아가시겠습니까?");
      });
    });
  });

  describe("Accessibility", () => {
    it("should have proper test IDs for all interactive elements", () => {
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      expect(screen.getByTestId("pause-menu")).toBeInTheDocument();
      expect(screen.getByTestId("pause-title")).toBeInTheDocument();
      expect(screen.getByTestId("pause-resume-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-restart-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-controls-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-settings-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-menu-button")).toBeInTheDocument();
      expect(screen.getByTestId("pause-hint")).toBeInTheDocument();
    });
  });
  describe("Keyboard and confirmations", () => {
    it("moves focus with the arrow keys and resumes with Escape", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      const resume = screen.getByTestId("pause-resume-button");
      expect(resume).toHaveFocus();

      await user.keyboard("{ArrowDown}");
      expect(screen.getByTestId("pause-restart-button")).toHaveFocus();

      await user.keyboard("{ArrowUp}");
      expect(resume).toHaveFocus();

      await user.keyboard("{ArrowUp}");
      expect(screen.getByTestId("pause-menu-button")).toHaveFocus();

      await user.keyboard("{Escape}");
      expect(mockOnResume).toHaveBeenCalled();
    });

    it("restarts only after the confirmation is accepted", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      await user.click(screen.getByTestId("pause-restart-button"));
      expect(screen.getByTestId("confirm-dialog")).toBeInTheDocument();

      await user.click(screen.getByTestId("cancel-button"));
      expect(mockOnRestart).not.toHaveBeenCalled();

      await user.click(screen.getByTestId("pause-restart-button"));
      await user.click(screen.getByTestId("confirm-button"));
      expect(mockOnRestart).toHaveBeenCalledTimes(1);
    });

    it("returns to the menu only after the confirmation is accepted", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={false}
        />
      );

      await user.click(screen.getByTestId("pause-menu-button"));
      expect(screen.getByTestId("confirm-dialog")).toBeInTheDocument();

      await user.click(screen.getByTestId("cancel-button"));
      expect(mockOnReturnToMenu).not.toHaveBeenCalled();

      await user.click(screen.getByTestId("pause-menu-button"));
      await user.click(screen.getByTestId("confirm-button"));
      expect(mockOnReturnToMenu).toHaveBeenCalledTimes(1);
    });

    it("closes the controls guide submenu", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
        />
      );

      await user.click(screen.getByTestId("pause-controls-button"));
      expect(screen.getByTestId("controls-guide")).toBeInTheDocument();

      await user.click(screen.getByTestId("controls-close-button"));
      expect(screen.queryByTestId("controls-guide")).toBeNull();
    });

    it("closes the settings submenu", async () => {
      const user = userEvent.setup();
      renderWithAudio(
        <PauseMenu
          onResume={mockOnResume}
          onRestart={mockOnRestart}
          onReturnToMenu={mockOnReturnToMenu}
          isMobile={true}
        />
      );

      await user.click(screen.getByTestId("pause-settings-button"));
      expect(screen.getByTestId("quick-settings")).toBeInTheDocument();

      await user.click(screen.getByTestId("settings-close-button"));
      expect(screen.queryByTestId("quick-settings")).toBeNull();
    });
  });
});
