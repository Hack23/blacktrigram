import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype } from "@/types/common";
import { createEmptyProfile } from "@/systems/progression/store";
import { CareerScreen3D } from "./CareerScreen3D";

// Mock Three.js Canvas to avoid WebGL issues in test environment
vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="three-canvas">{children}</div>
  ),
  useFrame: vi.fn(),
}));

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="three-html">{children}</div>
  ),
}));

// Mock audio provider
const playSFX = vi.fn();
vi.mock("../../../audio/AudioProvider", () => ({
  useAudio: () => ({
    playSFX,
    playMusic: vi.fn(),
    stopMusic: vi.fn(),
    fadeIn: vi.fn().mockResolvedValue(undefined),
    fadeOut: vi.fn().mockResolvedValue(undefined),
    isInitialized: true,
  }),
}));

const mockProfile = vi.hoisted(() => ({ current: null as unknown }));

vi.mock("../../../hooks/useProgression", () => ({
  useProgression: () => ({
    profile: mockProfile.current,
    summary: undefined,
    recordMatch: vi.fn(),
  }),
}));

import { applyMatchToProfile } from "@/systems/progression/store";

function populatedProfile() {
  let profile = createEmptyProfile();
  profile = applyMatchToProfile(
    profile,
    {
      playerWon: true,
      playerRounds: 2,
      opponentRounds: 0,
      durationSeconds: 75,
      score: 82,
      rating: "A",
      damageDealt: 150,
      damageTaken: 40,
      playerArchetype: PlayerArchetype.MUSA,
      opponentArchetype: PlayerArchetype.AMSALJA,
      difficulty: 2,
    },
    1_000,
  ).profile;
  return applyMatchToProfile(
    profile,
    {
      playerWon: false,
      playerRounds: 1,
      opponentRounds: 2,
      durationSeconds: 140,
      score: 54,
      rating: "C",
      damageDealt: 60,
      damageTaken: 120,
      playerArchetype: PlayerArchetype.HACKER,
      opponentArchetype: PlayerArchetype.MUSA,
      difficulty: 3,
    },
    2_000,
  ).profile;
}

describe("CareerScreen3D", () => {
  beforeEach(() => {
    mockProfile.current = createEmptyProfile();
    playSFX.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the career screen shell", () => {
    render(<CareerScreen3D onReturnToMenu={vi.fn()} />);

    expect(screen.getByTestId("career-screen")).toBeTruthy();
    expect(screen.getByTestId("career-header")).toBeTruthy();
    expect(screen.getByTestId("career-content")).toBeTruthy();
    expect(screen.getByTestId("career-hud-overlay")).toBeTruthy();
    expect(screen.getAllByText("경력 | Career").length).toBeGreaterThan(0);
  });

  it("renders the three.js canvas and overlay", () => {
    render(<CareerScreen3D onReturnToMenu={vi.fn()} />);

    expect(screen.getByTestId("three-canvas")).toBeTruthy();
  });

  it("renders an empty-state career summary and history", () => {
    render(<CareerScreen3D onReturnToMenu={vi.fn()} />);

    expect(screen.getByTestId("career-summary")).toBeTruthy();
    expect(screen.getByTestId("career-xp-bar")).toBeTruthy();
    expect(screen.getByTestId("career-stats-grid")).toBeTruthy();
    expect(screen.getByTestId("match-history")).toBeTruthy();
    expect(screen.getByTestId("match-history-empty")).toBeTruthy();
    expect(screen.queryByTestId("career-archetypes")).toBeNull();
  });

  it("renders a populated career profile (level, stats, history)", () => {
    mockProfile.current = populatedProfile();
    render(<CareerScreen3D onReturnToMenu={vi.fn()} />);

    expect(screen.queryByTestId("match-history-empty")).toBeNull();
    expect(screen.getByTestId("career-archetypes")).toBeTruthy();
    expect(
      screen.getByTestId(`career-archetype-${PlayerArchetype.MUSA}`),
    ).toBeTruthy();
    expect(screen.getByText(/레벨 \d+ \| Level \d+/)).toBeTruthy();
    // Two recorded matches → two history entries, newest first.
    const history = screen.getByTestId("match-history");
    expect(history.textContent).toContain("1 - 2"); // newest (loss)
    expect(history.textContent).toContain("2 - 0"); // older (win)
  });

  it("calls onReturnToMenu when the back button is clicked", () => {
    const onReturnToMenu = vi.fn();
    render(<CareerScreen3D onReturnToMenu={onReturnToMenu} />);

    fireEvent.click(screen.getByTestId("career-back-button"));

    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
    expect(playSFX).toHaveBeenCalledWith("menu_back");
  });

  it("returns to the menu on Escape", () => {
    const onReturnToMenu = vi.fn();
    render(<CareerScreen3D onReturnToMenu={onReturnToMenu} />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
    expect(playSFX).toHaveBeenCalledWith("menu_back");
  });

  it("returns to the menu on the 'm' shortcut", () => {
    const onReturnToMenu = vi.fn();
    render(<CareerScreen3D onReturnToMenu={onReturnToMenu} />);

    fireEvent.keyDown(window, { key: "m" });

    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
  });

  it("ignores unrelated keys", () => {
    const onReturnToMenu = vi.fn();
    render(<CareerScreen3D onReturnToMenu={onReturnToMenu} />);

    fireEvent.keyDown(window, { key: "x" });

    expect(onReturnToMenu).not.toHaveBeenCalled();
  });

  it("stops responding to keyboard shortcuts after unmount", () => {
    const onReturnToMenu = vi.fn();
    const { unmount } = render(
      <CareerScreen3D onReturnToMenu={onReturnToMenu} />,
    );

    unmount();
    fireEvent.keyDown(window, { key: "Escape" });

    expect(onReturnToMenu).not.toHaveBeenCalled();
  });
});
