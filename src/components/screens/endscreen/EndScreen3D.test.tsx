import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  mockCanvasGl,
  resetFrameCallbacks,
  runFrames,
} from "../../../test/r3fTestHarness";
import { AudioProvider } from "../../../audio/AudioProvider";
import { MatchStatistics } from "../../../systems/combat";
import { PlayerArchetype } from "../../../types/common";
import { createPlayerFromArchetype } from "../../../utils/playerUtils";
import { EndScreen3D } from "./EndScreen3D";

beforeEach(() => {
  resetFrameCallbacks();
  vi.clearAllMocks();
  glHandlers.current = null;
});

// Cleanup after each test to prevent memory leaks and state pollution
afterEach(() => {
  cleanup();
  resetFrameCallbacks();
  vi.useRealTimers();
});

const audioState = vi.hoisted(() => ({
  playSFX: vi.fn(),
  playMusic: vi.fn(),
  stopMusic: vi.fn(),
  fadeIn: vi.fn(() => Promise.resolve()),
  fadeOut: vi.fn(() => Promise.resolve()),
  isInitialized: true,
  isAudioReady: true,
}));

// Mock AudioProvider (stable identity so the audio effect deps are sane)
vi.mock("../../../audio/AudioProvider", () => ({
  AudioProvider: ({ children }: { children: React.ReactNode }) => children,
  useAudio: () => audioState,
}));

const glHandlers = vi.hoisted(() => ({
  current: null as { onContextLost?: () => void } | null,
}));

vi.mock("../../../hooks/useWebGLContextLossHandler", () => ({
  useWebGLContextLossHandler: (options: { onContextLost?: () => void }) => {
    glHandlers.current = options;
  },
}));

// Shared R3F harness: captures useFrame callbacks for driven frames and
// invokes Canvas onCreated with a stub GL.
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../test/r3fTestHarness");
  return h.fiberMock;
});

vi.mock("@react-three/drei", async () => {
  const h = await import("../../../test/r3fTestHarness");
  return h.dreiMock;
});

describe("EndScreen3D", () => {
  const mockMatchStats: MatchStatistics = {
    totalDamageDealt: 150,
    totalDamageTaken: 100,
    criticalHits: 3,
    vitalPointHits: 2,
    techniquesUsed: 8,
    perfectStrikes: 1,
    consecutiveWins: 1,
    matchDuration: 120,
    totalMatches: 1,
    maxRounds: 3,
    winner: 0,
    totalRounds: 2,
    currentRound: 2,
    timeRemaining: 0,
    combatEvents: [],
    finalScore: { player1: 2, player2: 0 },
    roundsWon: { player1: 2, player2: 0 },
    player1: {
      wins: 1,
      losses: 0,
      hitsTaken: 5,
      hitsLanded: 8,
      totalDamageDealt: 150,
      totalDamageReceived: 100,
      techniques: ["천둥벽력", "유수연타"],
      perfectStrikes: 1,
      vitalPointHits: 2,
      consecutiveWins: 1,
      matchDuration: 120,
    },
    player2: {
      wins: 0,
      losses: 1,
      hitsTaken: 8,
      hitsLanded: 5,
      totalDamageDealt: 100,
      totalDamageReceived: 150,
      techniques: ["화염지창", "벽력일섬"],
      perfectStrikes: 0,
      vitalPointHits: 1,
      consecutiveWins: 0,
      matchDuration: 120,
    },
  };

  it("should render without crashing", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { container } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    expect(container).toBeTruthy();
  });

  it("should render with victory screen for player 0", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    expect(getByTestId("end-screen-3d")).toBeInTheDocument();
    expect(getByTestId("three-canvas")).toBeInTheDocument();
    expect(getByTestId("end-screen-overlay")).toBeInTheDocument();
  });

  it("should display winner name and archetype", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    const winnerName = getByTestId("winner-name");
    const winnerArchetype = getByTestId("archetype-code");

    expect(winnerName).toBeInTheDocument();
    expect(winnerArchetype).toBeInTheDocument();
    expect(winnerArchetype).toHaveTextContent(
      PlayerArchetype.MUSA.toUpperCase(),
    );
  });

  it("should render action buttons", () => {
    const mockOnReturnToMenu = vi.fn();
    const mockOnRematch = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          onRematch={mockOnRematch}
        />
      </AudioProvider>,
    );

    expect(getByTestId("return-to-menu-button")).toBeInTheDocument();
    expect(getByTestId("rematch-button")).toBeInTheDocument();
  });

  it("should render match statistics toggle button", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    expect(getByTestId("toggle-stats-button")).toBeInTheDocument();
  });

  it("should render with defeat screen for player 1", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    expect(getByTestId("end-screen-3d")).toBeInTheDocument();
  });

  it("should handle responsive layouts", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    // Mobile width
    const { rerender } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          width={400}
          height={800}
        />
      </AudioProvider>,
    );

    expect(
      document.querySelector('[data-testid="end-screen-3d"]'),
    ).toBeInTheDocument();

    // Desktop width
    rerender(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    expect(
      document.querySelector('[data-testid="end-screen-3d"]'),
    ).toBeInTheDocument();
  });

  it("should render optional rematch button when provided", () => {
    const mockOnReturnToMenu = vi.fn();
    const mockOnRematch = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          onRematch={mockOnRematch}
        />
      </AudioProvider>,
    );

    expect(getByTestId("rematch-button")).toBeInTheDocument();
  });

  it("should render optional view replay button when provided", () => {
    const mockOnReturnToMenu = vi.fn();
    const mockOnViewReplay = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
          onViewReplay={mockOnViewReplay}
        />
      </AudioProvider>,
    );

    expect(getByTestId("view-training-button")).toBeInTheDocument();
  });

  it("should render performance breakdown toggle button", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    expect(getByTestId("toggle-breakdown-button")).toBeInTheDocument();
  });

  it("should toggle performance breakdown when button is clicked", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

    const { getByTestId, queryByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    // Initially, breakdown should not be visible
    expect(queryByTestId("performance-breakdown")).not.toBeInTheDocument();

    // Click toggle button
    const toggleButton = getByTestId("toggle-breakdown-button");
    fireEvent.click(toggleButton);

    // Now breakdown should be visible
    expect(getByTestId("performance-breakdown")).toBeInTheDocument();
  });

  it("should display defeat animation for losing player", () => {
    const mockOnReturnToMenu = vi.fn();
    const winner = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

    const { getByTestId } = render(
      <AudioProvider>
        <EndScreen3D
          winner={winner}
          matchStats={mockMatchStats}
          onReturnToMenu={mockOnReturnToMenu}
        />
      </AudioProvider>,
    );

    expect(getByTestId("end-screen-3d")).toBeInTheDocument();
    // DefeatAnimation3D is rendered in the 3D scene when player 0 loses
  });

  it("should render the career progression summary panel", () => {
    const mockWinner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    render(
      <AudioProvider>
        <EndScreen3D
          winner={mockWinner}
          matchStats={mockMatchStats}
          onReturnToMenu={vi.fn()}
        />
      </AudioProvider>,
    );

    expect(screen.getByTestId("progression-summary")).toBeTruthy();
    expect(screen.getByTestId("progression-xp-bar")).toBeTruthy();
  });

  it("should show the XP earned from the explicit progression result", () => {
    const mockWinner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    render(
      <AudioProvider>
        <EndScreen3D
          winner={mockWinner}
          matchStats={mockMatchStats}
          onReturnToMenu={vi.fn()}
          progressionResult={{ xpEarned: 185, leveledUp: true }}
        />
      </AudioProvider>,
    );

    expect(screen.getByTestId("progression-xp-earned").textContent).toBe(
      "+185 XP",
    );
    expect(screen.getByTestId("progression-level-up")).toBeTruthy();
  });

  it("should not announce a level-up when none occurred", () => {
    const mockWinner = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    render(
      <AudioProvider>
        <EndScreen3D
          winner={mockWinner}
          matchStats={mockMatchStats}
          onReturnToMenu={vi.fn()}
          progressionResult={{ xpEarned: 60, leveledUp: false }}
        />
      </AudioProvider>,
    );

    expect(screen.queryByTestId("progression-level-up")).toBeNull();
  });

describe("EndScreen3D audio, toggles, and driven frames", () => {
  const mockMatchStats: MatchStatistics = {
    totalDamageDealt: 150,
    totalDamageTaken: 100,
    criticalHits: 3,
    vitalPointHits: 2,
    techniquesUsed: 8,
    perfectStrikes: 1,
    consecutiveWins: 1,
    matchDuration: 120,
    totalMatches: 1,
    maxRounds: 3,
    winner: 0,
    totalRounds: 2,
    currentRound: 2,
    timeRemaining: 0,
    combatEvents: [],
    finalScore: { player1: 2, player2: 0 },
    roundsWon: { player1: 2, player2: 0 },
    player1: {
      wins: 1, losses: 0, hitsTaken: 5, hitsLanded: 8,
      totalDamageDealt: 150, totalDamageReceived: 100,
      techniques: ["천둥벽력", "유수연타"], perfectStrikes: 1,
      vitalPointHits: 2, consecutiveWins: 1, matchDuration: 120,
    },
    player2: {
      wins: 0, losses: 1, hitsTaken: 8, hitsLanded: 5,
      totalDamageDealt: 100, totalDamageReceived: 150,
      techniques: ["화염지창", "벽력일섬"], perfectStrikes: 0,
      vitalPointHits: 1, consecutiveWins: 0, matchDuration: 120,
    },
  };

  const renderVictory = () =>
    render(
      <AudioProvider>
        <EndScreen3D
          winner={createPlayerFromArchetype(PlayerArchetype.MUSA, 0)}
          matchStats={mockMatchStats}
          onReturnToMenu={vi.fn()}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

  const renderDefeat = () =>
    render(
      <AudioProvider>
        <EndScreen3D
          winner={createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1)}
          matchStats={mockMatchStats}
          onReturnToMenu={vi.fn()}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

  it("plays the victory fanfare immediately and the theme after 1s", () => {
    vi.useFakeTimers();
    renderVictory();
    expect(audioState.playSFX).toHaveBeenCalledWith("victory_fanfare");
    expect(audioState.playMusic).not.toHaveBeenCalled();

    act(() => { vi.advanceTimersByTime(999); });
    expect(audioState.playMusic).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(audioState.playMusic).toHaveBeenCalledWith("victory_theme");
  });

  it("cancels the delayed victory theme and stops music on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = renderVictory();
    unmount();
    expect(audioState.stopMusic).toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(audioState.playMusic).not.toHaveBeenCalledWith("victory_theme");
  });

  it("plays defeat sound and theme immediately and stops music on unmount", () => {
    const { unmount } = renderDefeat();
    expect(audioState.playSFX).toHaveBeenCalledWith("defeat_sound");
    expect(audioState.playMusic).toHaveBeenCalledWith("defeat_theme");
    unmount();
    expect(audioState.stopMusic).toHaveBeenCalled();
  });

  it("sets the clear color from Canvas onCreated", () => {
    renderVictory();
    expect(mockCanvasGl.setClearColor).toHaveBeenCalledWith(
      expect.any(Number),
      1,
    );
  });

  it("logs WebGL context loss through the handler", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderVictory();
    glHandlers.current?.onContextLost?.();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("WebGL context lost in EndScreen"),
    );
  });

  it("toggles match statistics panel and plays menu_hover", () => {
    renderVictory();
    expect(screen.queryByTestId("match-statistics-display")).toBeNull();

    fireEvent.mouseEnter(screen.getByTestId("toggle-stats-button"));
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_hover");
    vi.clearAllMocks();

    fireEvent.click(screen.getByTestId("toggle-stats-button"));
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_hover");
    expect(screen.getByTestId("match-statistics-display")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("toggle-stats-button"));
    expect(screen.queryByTestId("match-statistics-display")).toBeNull();
  });

  it("plays hover/select sounds from the toggle and navigation buttons", () => {
    const onReturnToMenu = vi.fn();
    render(
      <AudioProvider>
        <EndScreen3D
          winner={createPlayerFromArchetype(PlayerArchetype.MUSA, 0)}
          matchStats={mockMatchStats}
          onReturnToMenu={onReturnToMenu}
          onRematch={vi.fn()}
          width={1920}
          height={1080}
        />
      </AudioProvider>,
    );

    fireEvent.mouseEnter(screen.getByTestId("toggle-breakdown-button"));
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_hover");

    vi.clearAllMocks();
    fireEvent.mouseEnter(screen.getByTestId("return-to-menu-button"));
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_hover");

    vi.clearAllMocks();
    fireEvent.click(screen.getByTestId("return-to-menu-button"));
    expect(audioState.playSFX).toHaveBeenCalledWith("menu_select");
    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
  });

  const stubSceneSurfaces = (container: HTMLElement) => {
    container.querySelectorAll("group, gridHelper").forEach((el) => {
      Object.defineProperty(el, "rotation", {
        value: { x: 0, y: 0, z: 0 },
        configurable: true,
      });
    });
    const attrs: Array<{ array: Float32Array; needsUpdate: boolean }> = [];
    container.querySelectorAll("points").forEach((el) => {
      const attr = { array: new Float32Array(600), needsUpdate: false };
      attrs.push(attr);
      Object.defineProperty(el, "geometry", {
        value: { attributes: { position: attr } },
        configurable: true,
      });
      Object.defineProperty(el, "scale", {
        value: { copy: vi.fn() },
        configurable: true,
      });
      Object.defineProperty(el, "position", {
        value: { copy: vi.fn() },
        configurable: true,
      });
    });
    return attrs;
  };

  it("drives background particles, grid rotation, and victory animation frames", () => {
    const { container } = renderVictory();
    const attrs = stubSceneSurfaces(container);
    expect(attrs.length).toBeGreaterThan(0);

    // Preset particle 0 beyond every wrap bound exercised by the frame loop.
    attrs[0].array[0] = 25; // |x| > 20 bounce
    attrs[0].array[1] = 20; // y > 15 reset
    attrs[0].array[2] = -15; // |z| > 10 bounce

    act(() => runFrames(1 / 60, 3));

    // Exact landing spots depend on the (real) harness clock, so assert
    // the wrap outcomes and movement directions rather than values:
    // y reset below the spawn band, x/z bounced to the opposite side.
    expect(attrs[0].array[1]).toBeLessThan(20);
    expect(attrs[0].array[1]).toBeGreaterThanOrEqual(-15.5);
    expect(attrs[0].array[0]).toBeLessThan(-20);
    expect(attrs[0].array[2]).toBeGreaterThan(10);

    const grid = container.querySelector("gridHelper") as unknown as {
      rotation: { y: number };
    };
    expect(grid.rotation.y).toBeCloseTo(0.0015, 10);
    // First points set belongs to BackgroundParticles3D.
    expect(attrs[0].needsUpdate).toBe(true);
  });

  it("drives defeat animation frames without throwing", () => {
    const { container } = renderDefeat();
    stubSceneSurfaces(container);
    expect(() => act(() => runFrames(1 / 60, 3))).not.toThrow();
  });
});
});
