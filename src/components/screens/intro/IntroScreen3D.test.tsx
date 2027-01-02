import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React, { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioProvider } from "../../../audio/AudioProvider";
import { PlayerArchetype } from "../../../types/common";
import { IntroScreen3D } from "./IntroScreen3D";

// Cleanup after each test to prevent memory leaks and state pollution
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  audioState.isAudioReady = true;
  audioState.isInitialized = true;
});

const audioState = vi.hoisted(() => ({
  playSFX: vi.fn(),
  playMusic: vi.fn(),
  stopMusic: vi.fn(),
  isAudioReady: true,
  isInitialized: true,
}));

// Mock AudioProvider
vi.mock("../../../audio/AudioProvider", () => ({
  AudioProvider: ({ children }: { children: React.ReactNode }) => children,
  useAudio: () => audioState,
}));

// Mock Three.js Canvas
vi.mock("@react-three/fiber", () => ({
  Canvas: ({
    children,
    onCreated,
  }: {
    children: React.ReactNode;
    onCreated?: (state: { gl: { setClearColor: () => void } }) => void;
  }) => {
    // Simulate Canvas initialization by calling onCreated in useEffect
    // Note: useEffect is imported at module level
    // Empty dependency array ensures onCreated is only called once (matches real Canvas behavior)
    useEffect(() => {
      if (onCreated) {
        onCreated({ gl: { setClearColor: () => {} } });
      }
    }, [onCreated]);
    return <div data-testid="three-canvas">{children}</div>;
  },
  useFrame: vi.fn(),
}));

// Mock @react-three/drei
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="html-overlay">{children}</div>
  ),
}));

describe("IntroScreen3D", () => {
  it("should render without crashing", () => {
    const mockOnMenuSelect = vi.fn();
    const mockOnArchetypeSelect = vi.fn();

    const { container } = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          onArchetypeSelect={mockOnArchetypeSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    expect(container).toBeTruthy();
  });

  it("should render main UI sections", () => {
    const mockOnMenuSelect = vi.fn();
    const mockOnArchetypeSelect = vi.fn();

    const { getByTestId } = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          onArchetypeSelect={mockOnArchetypeSelect}
          selectedArchetype={PlayerArchetype.MUSA}
        />
      </AudioProvider>,
    );

    // Check core screen elements that render outside of Canvas context
    expect(getByTestId("intro-screen")).toBeInTheDocument();
    expect(getByTestId("archetype-background")).toBeInTheDocument();
    expect(getByTestId("volume-control")).toBeInTheDocument();
  });

  it("should render with default archetype", () => {
    const mockOnMenuSelect = vi.fn();

    const { container } = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.MUSA}
        />
      </AudioProvider>,
    );

    expect(container).toBeTruthy();
  });

  it("should handle menu selection callback", () => {
    const mockOnMenuSelect = vi.fn();

    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.HACKER}
        />
      </AudioProvider>,
    );

    // Component should render successfully
    expect(mockOnMenuSelect).not.toHaveBeenCalled();
  });

  it("should work with mobile dimensions", () => {
    const mockOnMenuSelect = vi.fn();

    const { container } = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.AMSALJA}
          width={375}
          height={667}
        />
      </AudioProvider>,
    );

    expect(container).toBeTruthy();
  });

  it("exposes a Career menu item and routes it through onMenuSelect", () => {
    const mockOnMenuSelect = vi.fn();

    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.MUSA}
        />
      </AudioProvider>,
    );

    const careerButton = screen.getByTestId("menu-item-history");
    expect(careerButton).toBeTruthy();

    fireEvent.click(careerButton);

    expect(mockOnMenuSelect).toHaveBeenCalledWith(
      "history",
      PlayerArchetype.MUSA,
    );
  });

  it("cycles archetypes with ArrowRight/ArrowLeft including music and SFX side effects", () => {
    const mockOnArchetypeSelect = vi.fn();
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          onArchetypeSelect={mockOnArchetypeSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
          useEnhancedArchetypeDisplay={false}
        />
      </AudioProvider>,
    );

    // Object.keys order of PLAYER_ARCHETYPES_DATA starts with MUSA.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(mockOnArchetypeSelect).toHaveBeenCalledWith(PlayerArchetype.AMSALJA);
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_hover");
    // The keypress first starts the intro theme, then navigation stops it
    // and swaps to the new archetype's theme.
    expect(audioState.stopMusic).toHaveBeenCalled();
    expect(audioState.playMusic.mock.calls.at(-1)).not.toEqual(["intro_theme"]);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(mockOnArchetypeSelect).toHaveBeenLastCalledWith(PlayerArchetype.MUSA);
  });

  it("wraps ArrowLeft from the first archetype to the last", () => {
    const mockOnArchetypeSelect = vi.fn();
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          onArchetypeSelect={mockOnArchetypeSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
          useEnhancedArchetypeDisplay={false}
        />
      </AudioProvider>,
    );

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(mockOnArchetypeSelect).toHaveBeenCalledWith(
      PlayerArchetype.JOJIK_POKRYEOKBAE,
    );
  });

  it("starts the intro theme on first keypress — and only once", () => {
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.keyDown(window, { key: "x" });
    expect(audioState.playMusic).toHaveBeenCalledWith("intro_theme");
    fireEvent.mouseDown(document);
    fireEvent.keyDown(window, { key: "y" });
    expect(audioState.playMusic.mock.calls.length).toBe(1);
  });

  it("starts the intro theme on mousedown too", () => {
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.mouseDown(window);
    expect(audioState.playMusic).toHaveBeenCalledWith("intro_theme");
  });

  it("does not start music on interaction when audio is not ready", () => {
    audioState.isAudioReady = false;
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.keyDown(window, { key: "x" });
    expect(audioState.playMusic).not.toHaveBeenCalled();
  });

  it("stops music on unmount only when audio is initialized", () => {
    const mounted = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );
    mounted.unmount();
    expect(audioState.stopMusic).toHaveBeenCalledTimes(1);

    vi.clearAllMocks();
    audioState.isInitialized = false;
    const uninitialised = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );
    uninitialised.unmount();
    expect(audioState.stopMusic).not.toHaveBeenCalled();
  });

  it("routes letter shortcuts to menu modes (case-insensitive)", () => {
    const mockOnMenuSelect = vi.fn();
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    const cases: Array<[string, string]> = [
      ["c", "controls"],
      ["P", "philosophy"],
      ["t", "training"],
      ["v", "versus"],
      ["h", "history"],
    ];
    for (const [letter, mode] of cases) {
      vi.clearAllMocks();
      fireEvent.keyDown(window, { key: letter });
      expect(mockOnMenuSelect).toHaveBeenCalledWith(
        mode,
        PlayerArchetype.MUSA,
      );
    }
  });

  it("syncs internal archetype when the selectedArchetype prop changes", () => {
    const mockOnMenuSelect = vi.fn();
    const { rerender } = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );
    rerender(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={mockOnMenuSelect}
          selectedArchetype={PlayerArchetype.HACKER}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.keyDown(window, { key: "v" });
    expect(mockOnMenuSelect).toHaveBeenCalledWith(
      "versus",
      PlayerArchetype.HACKER,
    );
  });

  it("ignores arrow navigation side effects when audio is not ready", () => {
    audioState.isAudioReady = false;
    const mockOnArchetypeSelect = vi.fn();
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          onArchetypeSelect={mockOnArchetypeSelect}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
          useEnhancedArchetypeDisplay={false}
        />
      </AudioProvider>,
    );

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(mockOnArchetypeSelect).toHaveBeenCalledWith(PlayerArchetype.AMSALJA);
    expect(audioState.playSFX).not.toHaveBeenCalled();
  });

  it("renders the difficulty selector only when a handler is provided", () => {
    const withHandler = render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          onDifficultySelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );
    expect(screen.getByTestId("difficulty-selector")).toBeInTheDocument();
    withHandler.unmount();

    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );
    expect(screen.queryByTestId("difficulty-selector")).toBeNull();
  });

  it("hides the logo image on load error", () => {
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    const logo = screen.getByTestId("main-logo");
    fireEvent.error(logo);
    expect(logo).toHaveStyle({ display: "none" });
  });

  it("opens the repository and releases links from the footer", () => {
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.click(screen.getByTestId("footer-link"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://github.com/Hack23/blacktrigram",
      "_blank",
    );

    fireEvent.click(screen.getByTestId("footer-version"));
    expect(openSpy.mock.calls[1][0]).toContain(
      "https://github.com/Hack23/blacktrigram/releases/tag/v",
    );
  });

  it("renders all five main menu modes", () => {
    render(
      <AudioProvider>
        <IntroScreen3D
          onMenuSelect={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
        />
      </AudioProvider>,
    );

    for (const mode of [
      "versus",
      "training",
      "history",
      "controls",
      "philosophy",
    ]) {
      expect(screen.getByTestId(`menu-item-${mode}`)).toBeTruthy();
    }
  });
});
