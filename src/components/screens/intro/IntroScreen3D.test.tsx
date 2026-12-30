import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React, { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioProvider } from "../../../audio/AudioProvider";
import { PlayerArchetype } from "../../../types/common";
import { IntroScreen3D } from "./IntroScreen3D";

// Cleanup after each test to prevent memory leaks and state pollution
afterEach(() => {
  cleanup();
});

// Mock AudioProvider
vi.mock("../../../audio/AudioProvider", () => ({
  AudioProvider: ({ children }: { children: React.ReactNode }) => children,
  useAudio: () => ({
    isInitialized: true,
    isAudioReady: true,
    playMusic: vi.fn(),
    stopMusic: vi.fn(),
    playSFX: vi.fn(),
    fadeIn: vi.fn(() => Promise.resolve()),
    fadeOut: vi.fn(() => Promise.resolve()),
  }),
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
