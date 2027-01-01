/**
 * Unit tests for CombatScreen3D component
 * Tests the Three.js-based combat screen with 3D characters and effects
 */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerState } from "../../../systems";
import { PlayerArchetype, TrigramStance } from "../../../types/common";
import { createPlayerFromArchetype } from "../../../utils/playerUtils";
import { CombatState, GrappleState, GrappleTarget } from "../../../types";
import { CombatScreen3D } from "./CombatScreen3D";
import type { AnimationUpdaterProps } from "./helpers/AnimationUpdater";
import type { KoreanTechnique } from "../../../systems/vitalpoint/types";
import { getTechniquesForStanceAndArchetype } from "../../../data/techniques";
import { KoreanTechniquesSystem } from "../../../systems/trigram/KoreanTechniques";
import { getAnimationTypeForTechnique } from "../../../data/techniqueMappings";
import {
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "../../../systems/animation/catalogs/StanceAttackAnimations";
import { getAnimation } from "../../../systems/animation/core/AnimationRegistry";
import { getAnimationHitTiming } from "../../../systems/animation/core/AnimationHitTiming";
import { TACTICAL_MOVEMENT_CASES, pressTacticalChords } from "../../../test/tacticalMovementCases";
import { AnimationType as AnimationTypeEnum } from "../../../systems/animation/builders/MartialArtsConstants";

// Cleanup after each test to prevent memory leaks and state pollution
afterEach(() => {
  cleanup();
});

// Mock AudioProvider
vi.mock("../../../audio/AudioProvider", () => ({
  useAudio: () => ({
    isInitialized: true,
    isAudioReady: true,
    playMusic: vi.fn(),
    stopMusic: vi.fn(),
    playSFX: vi.fn(),
    setSFXVolume: vi.fn(),
    setMusicVolume: vi.fn(),
    fadeIn: vi.fn(() => Promise.resolve()),
    fadeOut: vi.fn(() => Promise.resolve()),
  }),
}));

// Mock Three.js Canvas and related components
vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="three-canvas">{children}</div>
  ),
  useFrame: vi.fn(),
  useThree: () => ({
    gl: {},
    scene: {},
    camera: {},
  }),
}));

// The arena has its own scene test; here only the props it receives matter.
vi.mock("../../shared/three/scene/CombatArena3D", () => ({
  CombatArena3D: (props: Record<string, unknown>) => (
    <output data-testid="combat-arena">{JSON.stringify(props)}</output>
  ),
}));

// Mock @react-three/drei
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="html-overlay">{children}</div>
  ),
  OrbitControls: () => null,
  Environment: () => null,
  Text: ({ children }: { children: React.ReactNode }) => (
    <mesh>{children}</mesh>
  ),
}));

// Mock @react-three/postprocessing
vi.mock("@react-three/postprocessing", () => ({
  EffectComposer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="effect-composer">{children}</div>
  ),
  Bloom: () => null,
  SSAO: () => null,
  Vignette: () => null,
  ChromaticAberration: () => null,
  Noise: () => null,
}));

// Mock device detection for deterministic desktop/high-tier assertions
vi.mock("../../../utils/deviceDetection", () => ({
  shouldUseMobileControls: () => false,
}));

// Mock ThreeObjectPools to return mock Color and Vector3 objects
vi.mock("../../../utils/threeObjectPool", () => {
  const MockColor = class {
    constructor(public color?: number | string) {}
    set(value: number | string) {
      this.color = value;
      return this;
    }
    clone() {
      return new MockColor(this.color);
    }
  };

  const MockVector3 = class {
    constructor(
      public x = 0,
      public y = 0,
      public z = 0,
    ) {}
    set(x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    normalize() {
      const length = Math.hypot(this.x, this.y, this.z) || 1;
      this.x /= length;
      this.y /= length;
      this.z /= length;
      return this;
    }
    copy(other: { x: number; y: number; z: number }) {
      this.x = other.x;
      this.y = other.y;
      this.z = other.z;
      return this;
    }
    add(other: { x: number; y: number; z: number }) {
      this.x += other.x;
      this.y += other.y;
      this.z += other.z;
      return this;
    }
    multiplyScalar(scale: number) {
      this.x *= scale;
      this.y *= scale;
      this.z *= scale;
      return this;
    }
    clone() {
      return new MockVector3(this.x, this.y, this.z);
    }
  };

  return {
    ThreeObjectPools: {
      color: {
        acquire: () => new MockColor(),
        release: vi.fn(),
      },
      vector3: {
        acquire: () => new MockVector3(),
        release: vi.fn(),
      },
    },
  };
});

const gameplaySpies = vi.hoisted(() => {
  const wrappedTransitions = new WeakMap<
    (durationSeconds: number) => boolean,
    (durationSeconds: number) => boolean
  >();
  return {
    moveArgs: [] as Array<Record<string, unknown>>,
    aiConfigs: [] as Array<Record<string, unknown>>,
    transitionCalls: [] as Array<{ playerIndex: number; duration: number }>,
    wrapTransition: (
      playerIndex: number,
      orig: (durationSeconds: number) => boolean,
      record: (e: { playerIndex: number; duration: number }) => void,
    ): ((durationSeconds: number) => boolean) => {
      let w = wrappedTransitions.get(orig);
      if (!w) {
        w = (durationSeconds: number) => {
          record({ playerIndex, duration: durationSeconds });
          return orig(durationSeconds);
        };
        wrappedTransitions.set(orig, w);
      }
      return w;
    },
  };
});

const frameDriver = vi.hoisted(() => ({
  update: (() => undefined) as (deltaTime: number) => void,
}));

// The canvas is mocked, so tests advance the fighters themselves.
vi.mock("./helpers/AnimationUpdater", () => ({
  AnimationUpdater: (props: AnimationUpdaterProps) => {
    frameDriver.update = (deltaTime) => {
      props.player1Animation.update(deltaTime);
      props.player2Animation?.update(deltaTime);
      props.onFrame?.(deltaTime);
    };
    return null;
  },
}));

const renderFrames = (seconds: number): void => {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) {
    act(() => frameDriver.update(1 / 60));
  }
};

const touch = vi.hoisted(() => ({
  swipe: (() => undefined) as (type: string) => void,
  chooseStance: (() => undefined) as (index: number) => void,
}));
vi.mock("../../shared/mobile/GestureRecognizerPure", () => ({
  GestureRecognizerPure: (props: { onGesture: (gesture: { type: string }) => void }) => {
    touch.swipe = (type) => props.onGesture({ type });
    return null;
  },
}));
vi.mock("../../shared/mobile/StanceWheelPure", () => ({
  StanceWheelPure: (props: { onStanceChange: (index: number) => void }) => {
    touch.chooseStance = props.onStanceChange;
    return null;
  },
}));

vi.mock("./hooks/useAICombat", () => ({
  useAICombat: (cfg: Record<string, unknown>) => {
    gameplaySpies.aiConfigs.push(cfg);
    return { updateDifficultyTarget: vi.fn() };
  },
}));

vi.mock("./hooks/useCombatAttackMovement", () => ({
  useCombatAttackMovement: (args: Record<string, unknown>) => {
    gameplaySpies.moveArgs.push(args);
    return {
      player1Position: args.player1BasePosition,
      player2Position: args.player2BasePosition,
    };
  },
}));

vi.mock("../../../hooks/usePlayerAnimation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../hooks/usePlayerAnimation")>();
  return {
    usePlayerAnimation: (opts: { events?: Record<string, unknown> }) => {
      const r = actual.usePlayerAnimation(opts as never);
      const playerIndex = opts.events && "onFrame" in opts.events ? 1 : 0;
      const wrapped = gameplaySpies.wrapTransition(
        playerIndex,
        r.transitionToAttack,
        (e) => gameplaySpies.transitionCalls.push(e),
      );
      return { ...r, transitionToAttack: wrapped };
    },
  };
});

vi.mock("../../shared/three/models/Player3DWithTransitions", () => ({
  Player3DWithTransitions: (props: Record<string, unknown>) => (
    <div
      data-testid="canonical-player-3d"
      data-player-id={String(props.playerId ?? "")}
      data-attack-animation={String(props.attackAnimation ?? "")}
      data-playback-key={String(props.playbackKey ?? "")}
      data-current-animation={String(props.currentAnimation ?? "")}
      data-stance={String(props.stance ?? "")}
      data-move-direction={String(props.moveDirection ?? "")}
      data-laterality={String(props.laterality ?? "")}
      data-x={String((props.position as number[] | undefined)?.[0])}
      data-z={String((props.position as number[] | undefined)?.[2])}
      data-rotation={String(props.rotation)}
    />
  ),
}));

describe("CombatScreen3D", () => {
  let mockPlayers: PlayerState[];
  let mockOnPlayerUpdate: (
    playerIndex: number,
    updates: Partial<PlayerState>,
  ) => void;
  let mockOnReturnToMenu: () => void;
  let mockOnGameEnd: (payload: {
    winner: number;
    matchStats: import("./CombatScreen3D").MatchEndPayload["matchStats"];
    difficulty: number;
  }) => void;

  beforeEach(() => {
    // Create two test players
    mockPlayers = [
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
    ];

    // Create mock callbacks with proper types
    mockOnPlayerUpdate =
      vi.fn<(playerIndex: number, updates: Partial<PlayerState>) => void>();
    mockOnReturnToMenu = vi.fn<() => void>();
    mockOnGameEnd = vi.fn<typeof mockOnGameEnd>();
  });

  it("should render without crashing", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={375}
        height={667}
      />,
    );

    expect(container).toBeTruthy();
    expect(screen.queryByTestId("effect-composer")).not.toBeInTheDocument();
  });

  it("shows the arena in its physical size with the player's stance", () => {
    render(
      <CombatScreen3D
        players={[{ ...mockPlayers[0], currentStance: TrigramStance.GAM }, mockPlayers[1]]}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={1300}
        height={800}
      />,
    );

    expect(JSON.parse(screen.getByTestId("combat-arena").textContent ?? "")).toEqual({
      worldWidthMeters: 10,
      worldDepthMeters: 7.5,
      performanceTier: "high",
      activeStance: TrigramStance.GAM,
      opponentArchetype: PlayerArchetype.AMSALJA,
    });
  });

  it("should render Three.js canvas", () => {
    render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
  });

  it("should render with custom dimensions", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={1920}
        height={1080}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with default dimensions", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render in paused state", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={true}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render in unpaused state", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with different round numbers", () => {
    const rounds = [1, 2, 3];

    rounds.forEach((round) => {
      const { unmount } = render(
        <CombatScreen3D
          players={mockPlayers}
          onPlayerUpdate={mockOnPlayerUpdate}
          currentRound={round}
          timeRemaining={120}
          isPaused={false}
          onReturnToMenu={mockOnReturnToMenu}
          onGameEnd={mockOnGameEnd}
        />,
      );

      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
      unmount();
    });
  });

  it("should render with different time remaining values", () => {
    const times = [120, 60, 30, 10];

    times.forEach((time) => {
      const { unmount } = render(
        <CombatScreen3D
          players={mockPlayers}
          onPlayerUpdate={mockOnPlayerUpdate}
          currentRound={1}
          timeRemaining={time}
          isPaused={false}
          onReturnToMenu={mockOnReturnToMenu}
          onGameEnd={mockOnGameEnd}
        />,
      );

      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
      unmount();
    });
  });

  it("should render with two players of different archetypes and show correct labels", () => {
    const players = [
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      createPlayerFromArchetype(PlayerArchetype.HACKER, 1),
    ];

    const { unmount } = render(
      <CombatScreen3D
        players={players}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
    // Check for Korean-English archetype labels for both players
    expect(screen.getAllByText(/무사|Musa/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/해커|Hacker/i).length).toBeGreaterThan(0);
    unmount();
  });

  it("should render with two players of the same archetype and show correct label", () => {
    const players = [
      createPlayerFromArchetype(PlayerArchetype.AMSALJA, 0),
      createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
    ];

    const { unmount } = render(
      <CombatScreen3D
        players={players}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
    // Check for Korean-English archetype label for both players
    expect(
      screen.getAllByText(/암살자|Amsalja/i).length,
    ).toBeGreaterThanOrEqual(2);
    unmount();
  });

  it("should render with players having different stances", () => {
    const stances = [
      TrigramStance.GEON,
      TrigramStance.TAE,
      TrigramStance.LI,
      TrigramStance.JIN,
      TrigramStance.SON,
      TrigramStance.GAM,
      TrigramStance.GAN,
      TrigramStance.GON,
    ];

    stances.forEach((stance) => {
      const players = [
        { ...mockPlayers[0], currentStance: stance },
        { ...mockPlayers[1], currentStance: stance },
      ];

      const { unmount } = render(
        <CombatScreen3D
          players={players}
          onPlayerUpdate={mockOnPlayerUpdate}
          currentRound={1}
          timeRemaining={120}
          isPaused={false}
          onReturnToMenu={mockOnReturnToMenu}
          onGameEnd={mockOnGameEnd}
        />,
      );

      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
      unmount();
    });
  });

  it("should render with players at low health", () => {
    const lowHealthPlayers = mockPlayers.map((player) => ({
      ...player,
      health: 10,
      maxHealth: 100,
    }));

    const { container } = render(
      <CombatScreen3D
        players={lowHealthPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with mobile dimensions", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={375}
        height={667}
      />,
    );

    expect(container).toBeTruthy();
    expect(screen.queryByTestId("effect-composer")).not.toBeInTheDocument();
  });

  it("should render with tablet dimensions", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={768}
        height={1024}
      />,
    );

    expect(container).toBeTruthy();
    expect(screen.queryByTestId("effect-composer")).not.toBeInTheDocument();
  });

  it("should render with desktop dimensions", () => {
    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
        width={1920}
        height={1080}
      />,
    );

    expect(container).toBeTruthy();
    expect(screen.getByTestId("effect-composer")).toBeInTheDocument();
  });

  it("should handle exactly 2 players", () => {
    expect(mockPlayers).toHaveLength(2);

    const { container } = render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render return-to-menu button", () => {
    render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );
    expect(screen.getByTestId("return-to-menu-button")).toBeInTheDocument();
  });

  it("should call onReturnToMenu when button clicked", () => {
    const mockCallback = vi.fn();
    render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockCallback}
        onGameEnd={mockOnGameEnd}
      />,
    );
    const button = screen.getByTestId("return-to-menu-button");
    button.click();
    expect(mockCallback).toHaveBeenCalledTimes(1);
  });

  it("renders the HUD overlay without duplicate standalone breathing indicators", () => {
    render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={mockOnPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={mockOnReturnToMenu}
        onGameEnd={mockOnGameEnd}
      />,
    );

    expect(screen.getByTestId("combat-top-hud")).toBeInTheDocument();

    // The breathing indicator is rendered once inside each side HUD's
    // PlayerHUD. The old standalone overlay containers (which duplicated it)
    // must stay removed.
    expect(
      screen.queryByTestId("player1-breathing-indicator-container"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("player2-breathing-indicator-container"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("combat-left-hud-breathing-section"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("combat-right-hud-breathing-section"),
    ).not.toBeInTheDocument();
  });
});

describe("CombatScreen3D canonical technique playback", () => {
  let mockPlayers: PlayerState[];
  let onPlayerUpdate: (i: number, u: Partial<PlayerState>) => void;
  let onReturnToMenu: () => void;
  let onGameEnd: (payload: import("./CombatScreen3D").MatchEndPayload) => void;

  const mountScreen = () =>
    render(
      <CombatScreen3D
        players={mockPlayers}
        onPlayerUpdate={onPlayerUpdate}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={onReturnToMenu}
        onGameEnd={onGameEnd}
      />,
    );

  const fighterEl = (playerId: string): HTMLElement => {
    const nodes = screen.getAllByTestId("canonical-player-3d");
    const match = nodes.find((n) => n.getAttribute("data-player-id") === playerId);
    expect(match, `Player3D for ${playerId}`).toBeDefined();
    return match!;
  };

  const pressKey = (key: string) => {
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    });
  };

  const advance = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  beforeEach(() => {
    gameplaySpies.moveArgs.length = 0;
    gameplaySpies.aiConfigs.length = 0;
    gameplaySpies.transitionCalls.length = 0;
    mockPlayers = [
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
    ];
    onPlayerUpdate = vi.fn();
    onReturnToMenu = vi.fn();
    onGameEnd = vi.fn();
  });

  it("plays canonical technique clips for P1 Q/E hotkeys and Spacebar attack with clip duration and playbackKey restarts", () => {
    vi.useFakeTimers();
    const { unmount } = mountScreen();
    const p1 = mockPlayers[0];
    const stance = p1.currentStance;
    const arch = p1.archetype;
    const avail = getTechniquesForStanceAndArchetype(stance, arch);
    const tech0 = avail[0];
    const tech1 = avail[1];
    expect(tech0).toBeDefined();
    expect(tech1).toBeDefined();

    try {
      advance(50);

      // Q executes avail[0] and uses its canonical clip id/name + duration.
      pressKey("q");
      const clip0 = getAnimation(tech0.id)!;
      expect(CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(tech0.id)).toBe(true);
      expect(clip0.name).toBe(tech0.id);
      const elAfterQ = fighterEl(p1.id);
      expect(elAfterQ.getAttribute("data-attack-animation")).toBe(tech0.id);
      expect(elAfterQ.getAttribute("data-current-animation")).toBe("attack");
      const pkAfterQ = Number(elAfterQ.getAttribute("data-playback-key"));

      const lastMoveQ = gameplaySpies.moveArgs.at(-1)!;
      expect(lastMoveQ.player1AnimationDuration).toBe(clip0.duration);
      expect(lastMoveQ.player1AnimationType).toBe(getAnimationTypeForTechnique(tech0.id));
      const tQ = gameplaySpies.transitionCalls.filter((c) => c.playerIndex === 0).at(-1)!;
      expect(tQ.duration).toBe(clip0.duration);

      // Wait past handler isExecutingTechnique window (max(500ms, peak+100ms)), then repeat Q:
      // same clip restarts via incremented playbackKey.
      advance(3_000);
      renderFrames(2);
      pressKey("q");
      const elRepeatQ = fighterEl(p1.id);
      expect(elRepeatQ.getAttribute("data-attack-animation")).toBe(tech0.id);
      expect(Number(elRepeatQ.getAttribute("data-playback-key"))).toBeGreaterThan(pkAfterQ);
      const pkAfterRepeatQ = Number(elRepeatQ.getAttribute("data-playback-key"));

      // E executes a different technique clip.
      advance(3_000);
      renderFrames(2);
      pressKey("e");
      const clip1 = getAnimation(tech1.id)!;
      expect(tech1.id).not.toBe(tech0.id);
      const elAfterE = fighterEl(p1.id);
      expect(elAfterE.getAttribute("data-attack-animation")).toBe(tech1.id);
      expect(Number(elAfterE.getAttribute("data-playback-key"))).toBeGreaterThan(pkAfterRepeatQ);
      expect(gameplaySpies.moveArgs.at(-1)!.player1AnimationDuration).toBe(clip1.duration);
      expect(
        gameplaySpies.transitionCalls.filter((c) => c.playerIndex === 0).at(-1)!.duration,
      ).toBe(clip1.duration);

      // Spacebar executes the currently selected technique (tech1 from E),
      // not always the first loadout slot.
      advance(3_000);
      renderFrames(2);
      pressKey(" ");
      const elAfterSpace = fighterEl(p1.id);
      expect(elAfterSpace.getAttribute("data-attack-animation")).toBe(tech1.id);
      expect(gameplaySpies.moveArgs.at(-1)!.player1AnimationDuration).toBe(clip1.duration);
    } finally {
      unmount();
      vi.useRealTimers();
    }
  }, 20_000);

  it("plays canonical technique clips for AI attack, counter, technique, and combo actions", () => {
    vi.useFakeTimers();
    const { unmount } = mountScreen();
    const p2 = mockPlayers[1];

    try {
      advance(50);
      expect(gameplaySpies.aiConfigs.length).toBeGreaterThan(0);

      const allCanonical = KoreanTechniquesSystem.getAllTechniques().filter((k) =>
        CANONICAL_TECHNIQUE_ID_ANIMATIONS.has(k.id),
      );
      expect(allCanonical.length).toBe(66);
      const ktPool = allCanonical.filter((k) => k.stance === p2.currentStance);
      expect(ktPool.length).toBeGreaterThanOrEqual(4);

      const aiCall = (action: string, tech: KoreanTechnique) => {
        const latestCfg = gameplaySpies.aiConfigs.at(-1)!;
        const onExec = latestCfg.onExecuteAction as (
          a: string,
          pos?: unknown,
          t?: KoreanTechnique,
        ) => boolean;
        act(() => {
          expect(onExec(action, undefined, tech)).toBe(true);
        });
      };

      const prevKeyOf = () =>
        Number(fighterEl(p2.id).getAttribute("data-playback-key"));

      let lastPk = prevKeyOf();
      for (const [action, idx] of [
        ["attack", 0],
        ["counter", 1],
        ["technique", 2],
        ["combo", 3],
      ] as const) {
        const tech = ktPool[idx];
        const clip = getAnimation(tech.id)!;
        const handlerAt = tech.animationType ?? AnimationTypeEnum.JAB;
        const handlerPk = getAnimationHitTiming(handlerAt)!.hitWindow.peakTime;
        expect(clip.name).toBe(tech.id);
        expect(CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(tech.id)).toBe(clip);

        advance(1_000);
        renderFrames(2);
        aiCall(action, tech);

        const el = fighterEl(p2.id);
        const curPk = Number(el.getAttribute("data-playback-key"));
        expect(el.getAttribute("data-attack-animation")).toBe(tech.id);
        expect(curPk).toBeGreaterThan(lastPk);
        lastPk = curPk;

        // Duration fed into transitionToAttack and movement duration state.
        const lastMove = gameplaySpies.moveArgs.at(-1)!;
        expect(lastMove.player2AnimationDuration).toBe(clip.duration);
        expect(lastMove.player2AnimationType).toBe(getAnimationTypeForTechnique(tech.id));
        const tCall = gameplaySpies.transitionCalls
          .filter((c) => c.playerIndex === 1)
          .at(-1);
        expect(tCall).toBeDefined();
        expect(tCall!.duration).toBe(clip.duration);
        expect(clip.duration).toBe(clip.keyframes.at(-1)!.time);

        // Canonical tech clip hits at the exact peak time handleAIAttack uses.
        expect(clip.keyframes.some((kf) => kf.time === handlerPk)).toBe(true);
      }

      // Fallback AI attack without a technique falls back to canonical JAB clip.
      advance(1_000);
      renderFrames(2);
      const latestCfg = gameplaySpies.aiConfigs.at(-1)!;
      act(() => {
        expect((latestCfg.onExecuteAction as (a: string) => boolean)("attack")).toBe(true);
      });
      expect(fighterEl(p2.id).getAttribute("data-attack-animation")).toBe("jab");
      expect(gameplaySpies.moveArgs.at(-1)!.player2AnimationDuration).toBe(
        getAnimation("jab")!.duration,
      );
    } finally {
      unmount();
      vi.useRealTimers();
    }
  }, 20_000);

  const grapplePair = (controllerIndex: 0 | 1): PlayerState[] => {
    const controllerBase = createPlayerFromArchetype(
      controllerIndex === 1 ? PlayerArchetype.AMSALJA : PlayerArchetype.MUSA,
      controllerIndex,
    );
    const grappleControl = {
      state: GrappleState.CONTROLLING,
      target: GrappleTarget.BOTH_ARMS,
      controllerId: controllerBase.id,
      targetId: controllerIndex === 1 ? "player_1" : "player_2",
      gripStrength: 80,
      duration: 60000,
      startTime: Date.now() - 1000,
      canEscape: true,
      staminaCostPerSecond: 5,
    };
    const controller = {
      ...controllerBase,
      combatState: CombatState.GRAPPLING,
      grappleControl,
    };
    const target = {
      ...createPlayerFromArchetype(
        controllerIndex === 1 ? PlayerArchetype.MUSA : PlayerArchetype.AMSALJA,
        1 - controllerIndex,
      ),
      combatState: CombatState.GRAPPLED,
      grappleControl,
    };
    return controllerIndex === 1
      ? [target, controller]
      : [controller, target];
  };

  const updatesFor = (index: number): Partial<PlayerState>[] =>
    (
      onPlayerUpdate as unknown as {
        mock: { calls: [number, Partial<PlayerState>][] };
      }
    ).mock.calls
      .filter(([i]) => i === index)
      .map(([, u]) => u);

  it("ticks grapple grip decay while the hold is maintained", () => {
    vi.useFakeTimers();
    mockPlayers = grapplePair(1);
    const { unmount } = mountScreen();
    try {
      advance(1_000);

      const targetUpdates = updatesFor(0);
      const grips = targetUpdates
        .map((u) => u.grappleControl?.gripStrength)
        .filter((g): g is number => typeof g === "number");
      expect(grips.length).toBeGreaterThan(0);
      // Grip decays 2/s under the tick; the hold itself persists.
      expect(Math.min(...grips)).toBeLessThan(80);
      expect(targetUpdates.at(-1)?.combatState).toBe(CombatState.GRAPPLED);
    } finally {
      unmount();
      vi.useRealTimers();
    }
  });

  it("frees the AI grappled target through the tick struggle attempt", () => {
    vi.useFakeTimers();
    // Gate roll (<0.35) and escape roll both pass at 0.05.
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0.05);
    mockPlayers = grapplePair(0);
    const { unmount } = mountScreen();
    try {
      advance(200);

      expect(onPlayerUpdate).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          combatState: CombatState.IDLE,
          grappleControl: null,
        }),
      );
    } finally {
      unmount();
      randomSpy.mockRestore();
      vi.useRealTimers();
    }
  });
});

describe("CombatScreen3D guard, steps and movement", () => {
  const SPAWN_KEYS = { bubbles: true, cancelable: true } as const;

  let updatePlayer: (index: number, updates: Partial<PlayerState>) => void;

  /** Screen whose player state lives in React, as in the game. */
  const Arena = ({ width }: { readonly width?: number }): React.JSX.Element => {
    const [players, setPlayers] = React.useState(() => [
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      {
        ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
        position: { x: 1, y: 0 },
      },
    ]);
    const update = React.useCallback(
      (index: number, updates: Partial<PlayerState>) =>
        setPlayers((all) =>
          all.map((player, i) => (i === index ? { ...player, ...updates } : player)),
        ),
      [],
    );
    updatePlayer = update;
    return (
      <>
        <output data-testid="stamina">{players[0].stamina}</output>
        <CombatScreen3D
          players={players}
          onPlayerUpdate={update}
          currentRound={1}
          timeRemaining={120}
          isPaused={false}
          onReturnToMenu={() => undefined}
          onGameEnd={() => undefined}
          width={width}
        />
      </>
    );
  };

  const fighter = (index: 0 | 1) => {
    const { dataset } = screen.getAllByTestId("canonical-player-3d")[index];
    return {
      animation: dataset.currentAnimation,
      stance: dataset.stance,
      direction: dataset.moveDirection,
      laterality: dataset.laterality,
      x: Number(dataset.x),
      z: Number(dataset.z),
      rotation: Number(dataset.rotation),
    };
  };
  const press = (key: string, modifiers: KeyboardEventInit = {}): void => {
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key, ...modifiers, ...SPAWN_KEYS }));
    });
  };
  const release = (key: string): void => {
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key, ...SPAWN_KEYS }));
    });
  };
  let showOnPhone = (): void => undefined;
  const askAI = (action: string, target?: { x: number; y: number }): void => {
    const execute = gameplaySpies.aiConfigs.at(-1)!.onExecuteAction as (
      name: string,
      position?: { x: number; y: number },
    ) => void;
    act(() => execute(action, target));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    gameplaySpies.aiConfigs.length = 0;
    const { rerender } = render(<Arena />);
    showOnPhone = () => rerender(<Arena width={375} />);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    renderFrames(0.1);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("stays in the new stance after a stance change", () => {
    press("2");
    expect(fighter(0)).toMatchObject({ stance: "tae", animation: "stance_change" });
    renderFrames(1);
    expect(fighter(0)).toMatchObject({ stance: "tae", animation: "stance_tae" });
  });

  it("follows the latest stance key while a stance change is still playing", () => {
    press("2");
    press("3");
    expect(fighter(0)).toMatchObject({ stance: "li", animation: "stance_change" });
    renderFrames(0.3);
    press("4");
    renderFrames(1);
    expect(fighter(0)).toMatchObject({ stance: "jin", animation: "stance_jin" });
  });

  it("takes a new stance during a block and lands in its guard", () => {
    press("b");
    renderFrames(0.05);
    press("2");
    expect(fighter(0)).toMatchObject({ stance: "tae" });
    expect(fighter(0).animation).not.toBe("stance_change");
    renderFrames(2);
    expect(fighter(0)).toMatchObject({ stance: "tae", animation: "stance_tae" });
  });

  it("returns to the current guard after a technique and after a block", () => {
    press("4");
    renderFrames(1);
    press("q");
    expect(fighter(0).animation).toBe("attack");
    renderFrames(2);
    expect(fighter(0).animation).toBe("stance_jin");
    press("b");
    expect(fighter(0).animation).toBe("defend");
    renderFrames(1);
    expect(fighter(0).animation).toBe("stance_jin");
  });

  it.each([
    ["w", { shiftKey: true }, "step_forward", 0, -0.3, 5],
    ["d", { shiftKey: true }, "step_right", 0.3, 0, 5],
    ["w", { ctrlKey: true }, "footwork_slide_forward", 0.3, 0, 4],
    ["s", { ctrlKey: true }, "footwork_slide_back", -0.3, 0, 4],
    ["a", { ctrlKey: true }, "footwork_circular_left", 0, -0.45, 5],
    ["d", { altKey: true }, "footwork_slide_right", 0, 0.3, 4],
    ["d", { ctrlKey: true, shiftKey: true }, "footwork_pivot_right", 0, 0.4, 6],
    ["s", { ctrlKey: true, shiftKey: true }, "footwork_shuffle", -0.15, 0, 2],
  ] as const)(
    "carries the body with %s and %o",
    (key, modifiers, animation, dx, dz, cost) => {
      const before = fighter(0);
      const stamina = Number(screen.getByTestId("stamina").textContent);
      press(key, modifiers);
      expect(fighter(0).animation).toBe(animation);
      renderFrames(0.5);
      const after = fighter(0);
      expect(after.x - before.x).toBeCloseTo(dx, 5);
      expect(after.z - before.z).toBeCloseTo(dz, 5);
      expect(after.animation).toBe("stance_geon");
      expect(Number(screen.getByTestId("stamina").textContent)).toBe(stamina - cost);
    },
  );

  it("turns two keys pressed in quick succession into one diagonal step", () => {
    const before = fighter(0);
    press("w", { shiftKey: true });
    renderFrames(0.03);
    press("d", { shiftKey: true });
    expect(fighter(0).animation).toBe("step_forward_right");
    renderFrames(0.5);
    const after = fighter(0);
    expect(after.x - before.x).toBeCloseTo(0.212, 2);
    expect(after.z).toBeLessThan(before.z - 0.2);
  });

  it.each(TACTICAL_MOVEMENT_CASES)(
    "plays $label ($korean) with the same modifier mapping as training",
    (testCase) => {
      const before = fighter(0);
      pressTacticalChords(testCase, (init) => {
        act(() => {
          window.dispatchEvent(new KeyboardEvent("keydown", { ...SPAWN_KEYS, ...init }));
        });
      });
      expect(fighter(0).animation).toBe(testCase.expectedState);
      renderFrames(0.5);
      const after = fighter(0);
      expect(after.animation).toBe("stance_geon");
      expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(0.05);
    },
  );

  it("ignores key repeat while a step key is held", () => {
    const before = fighter(0);
    press("w", { shiftKey: true });
    renderFrames(0.5);
    press("w", { shiftKey: true, repeat: true });
    renderFrames(0.5);
    expect(fighter(0).z - before.z).toBeCloseTo(-0.3, 5);
  });

  it("walks facing the opponent and resumes walking after an action", () => {
    press("a");
    expect(fighter(0)).toMatchObject({ animation: "walk", direction: "back" });
    expect(fighter(0).rotation).toBeCloseTo(Math.PI / 2);
    press("b");
    expect(fighter(0).animation).toBe("defend");
    renderFrames(1);
    expect(fighter(0).animation).toMatch(/walk|run/);
    release("a");
    expect(fighter(0).animation).toBe("stance_geon");
  });

  it("swaps the lead foot on H and lands in the guard", () => {
    const before = fighter(0).laterality;
    press("h");
    expect(fighter(0).animation).toBe("stance_side_switch");
    expect(fighter(0).laterality).not.toBe(before);
    renderFrames(1);
    expect(fighter(0).animation).toBe("stance_geon");
  });

  it("walks the AI to its new position and back into guard", () => {
    const start = fighter(1).x;
    askAI("retreat", { x: start + 2, y: 0 });
    renderFrames(0.1);
    expect(fighter(1)).toMatchObject({ animation: "walk", direction: "back" });
    expect(fighter(1).x).toBeGreaterThan(start);
    expect(fighter(1).x).toBeLessThan(start + 0.3);
    renderFrames(0.5);
    expect(fighter(1).x).toBeCloseTo(start + 0.35, 2);
    expect(fighter(1).animation).toMatch(/^stance_/);
  });

  it("returns the AI to its guard after an attack", () => {
    askAI("attack");
    expect(fighter(1).animation).toBe("attack");
    renderFrames(2);
    expect(fighter(1).animation).toMatch(/^stance_/);
  });

  it("steps on a swipe and ignores choosing the current stance again", () => {
    showOnPhone();
    renderFrames(0.1);
    act(() => touch.swipe("swipe-left"));
    expect(fighter(0).animation).toBe("step_left");
    renderFrames(0.5);
    act(() => touch.swipe("swipe-right"));
    expect(fighter(0).animation).toBe("step_right");
    renderFrames(0.5);
    act(() => touch.chooseStance(0));
    expect(fighter(0).animation).toBe("stance_geon");
    act(() => touch.chooseStance(7));
    renderFrames(1);
    expect(fighter(0)).toMatchObject({ stance: "gon", animation: "stance_gon" });
  });

  it("refuses a step without stamina and says so", () => {
    act(() => updatePlayer(0, { stamina: 4 }));
    const before = fighter(0);
    press("w", { shiftKey: true });
    renderFrames(0.4);
    expect(fighter(0)).toEqual(before);
    expect(screen.getByTestId("stamina").textContent).toBe("4");
    expect(screen.getAllByText(/Not enough stamina!/).length).toBeGreaterThan(0);
  });
});

describe("CombatScreen3D unified control routing", () => {
  const press = (key: string): void => {
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  };

  const mount = () => {
    const players = [
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
    ];
    const update = vi.fn();
    render(
      <CombatScreen3D
        players={players}
        onPlayerUpdate={update}
        currentRound={1}
        timeRemaining={120}
        isPaused={false}
        onReturnToMenu={vi.fn()}
        onGameEnd={vi.fn()}
      />,
    );
    return { players, update };
  };

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("pauses on M and resumes on M or Escape via the unified router", () => {
    mount();
    expect(screen.queryByTestId("pause-menu")).toBeNull();

    press("m");
    expect(screen.getByTestId("pause-menu")).toBeTruthy();

    press("m");
    expect(screen.queryByTestId("pause-menu")).toBeNull();

    press("Escape");
    expect(screen.getByTestId("pause-menu")).toBeTruthy();

    press("Escape");
    expect(screen.queryByTestId("pause-menu")).toBeNull();
  });

  describe("mobile HUD", () => {
    const mountMobile = () => {
      const players = [
        createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
        createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
      ];
      render(
        <CombatScreen3D
          players={players}
          onPlayerUpdate={vi.fn()}
          currentRound={1}
          timeRemaining={120}
          isPaused={false}
          onReturnToMenu={vi.fn()}
          onGameEnd={vi.fn()}
          width={375}
          height={667}
        />,
      );
      return players;
    };

    it("pauses from the mobile pause button and shows touch hints", () => {
      mountMobile();

      const pause = screen.getByTestId("combat-mobile-pause-button");
      fireEvent.click(pause);

      expect(screen.getByTestId("pause-menu")).toBeTruthy();
      expect(screen.getByTestId("pause-hint")).toHaveTextContent(
        "Tap Resume to continue",
      );
      expect(screen.getByTestId("pause-hint")).not.toHaveTextContent("ESC");
      expect(screen.getByTestId("pause-difficulty")).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("pause-resume-button"));
      expect(screen.queryByTestId("pause-menu")).toBeNull();
    });

    it("toggles the vital point overlay from the top bar", () => {
      mountMobile();

      expect(screen.queryByTestId("vital-point-overlay-controls")).toBeNull();

      fireEvent.click(screen.getByTestId("combat-mobile-vital-points-button"));

      const panel = screen.getByTestId("vital-point-overlay-controls");
      expect(panel).toBeInTheDocument();
      // The panel is bounded between the status strip and the technique row.
      expect(panel.style.top).toMatch(/px$/);
      expect(panel.style.bottom).toMatch(/px$/);

      fireEvent.click(screen.getByTestId("combat-mobile-vital-points-button"));
      expect(screen.queryByTestId("vital-point-overlay-controls")).toBeNull();
    });

    it("shows the round score in the top bar", () => {
      mountMobile();

      expect(screen.getByTestId("combat-mobile-score")).toHaveTextContent("0–0");
    });
  });

  it("toggles vital points overlay with V exactly once per press", () => {
    mount();
    expect(screen.queryByTestId("vital-point-overlay-controls")).toBeNull();

    press("v");
    expect(screen.getAllByTestId("vital-point-overlay-controls")).toHaveLength(1);

    press("v");
    expect(screen.queryByTestId("vital-point-overlay-controls")).toBeNull();
  });

  it("executes technique slot 6 on F without flipping the lead foot", () => {
    vi.useFakeTimers();
    const { players } = mount();
    try {
      const avail = getTechniquesForStanceAndArchetype(
        players[0].currentStance,
        players[0].archetype,
      );
      const expected = avail[5];
      expect(expected).toBeDefined();
      act(() => {
        vi.advanceTimersByTime(50);
      });
      const beforeLaterality = screen.getAllByTestId("canonical-player-3d")[0]
        .getAttribute("data-laterality");
      press("f");
      const p1 = screen.getAllByTestId("canonical-player-3d")[0];
      expect(p1.getAttribute("data-attack-animation")).toBe(expected.id);
      expect(p1.getAttribute("data-laterality")).toBe(beforeLaterality);
    } finally {
      vi.useRealTimers();
    }
  });

  it("honours custom technique bindings persisted in localStorage", () => {
    vi.useFakeTimers();
    try {
      const players = [
        createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
        createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
      ];
      const avail = getTechniquesForStanceAndArchetype(
        players[0].currentStance,
        players[0].archetype,
      );
      localStorage.setItem(
        "blacktrigram_controls",
        JSON.stringify({
          stances: ["1", "2", "3", "4", "5", "6", "7", "8"],
          techniques: ["u", "i", "o", "p", "j", "k", "l", ";", "'", "["],
          attack: " ",
          block: "b",
          movement: { up: "w", down: "s", left: "a", right: "d" },
          vitalPointsOverlay: "v",
          stanceSideSwitch: "h",
          pause: ["escape", "m"],
        }),
      );
      mount();
      act(() => {
        vi.advanceTimersByTime(50);
      });
      press("q");
      expect(
        screen.getAllByTestId("canonical-player-3d")[0].getAttribute("data-current-animation"),
      ).toBe("stance_geon");

      press("i");
      expect(
        screen.getAllByTestId("canonical-player-3d")[0].getAttribute("data-attack-animation"),
      ).toBe(avail[1].id);
    } finally {
      vi.useRealTimers();
    }
  });

  it("slides on Alt+W even when the browser alters event.key (macOS Option)", async () => {
    mount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    const p1 = () => screen.getAllByTestId("canonical-player-3d")[0];
    const before = { x: Number(p1().getAttribute("data-x")), z: Number(p1().getAttribute("data-z")) };
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "∑",
          code: "KeyW",
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    expect(p1().getAttribute("data-current-animation")).toBe("footwork_slide_forward");
    renderFrames(0.5);
    expect(p1().getAttribute("data-current-animation")).toBe("stance_geon");
    expect(Math.hypot(Number(p1().getAttribute("data-x")) - before.x, Number(p1().getAttribute("data-z")) - before.z)).toBeGreaterThan(0.2);
  });

  it("ignores Ctrl+Q browser shortcuts instead of firing a technique", async () => {
    mount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    const p1 = () => screen.getAllByTestId("canonical-player-3d")[0];
    expect(p1().getAttribute("data-current-animation")).toBe("stance_geon");
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "q",
          code: "KeyQ",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    expect(p1().getAttribute("data-current-animation")).toBe("stance_geon");
    expect(p1().getAttribute("data-attack-animation")).toBe("");
  });

  it("Space executes the selected technique, not always slot 0", async () => {
    const { players } = mount();
    const avail = getTechniquesForStanceAndArchetype(
      players[0].currentStance,
      players[0].archetype,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    const p1 = () => screen.getAllByTestId("canonical-player-3d")[0];
    press("z"); // selects and executes slot 7 (shortest cooldown)
    expect(p1().getAttribute("data-attack-animation")).toBe(avail[7].id);

    renderFrames(2); // settle animation back into guard
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1600)); // clear cooldown and attack lock
    });
    const playbackKeyBefore = p1().getAttribute("data-playback-key");
    press(" ");
    expect(p1().getAttribute("data-playback-key")).not.toBe(playbackKeyBefore);
    expect(p1().getAttribute("data-attack-animation")).toBe(avail[7].id);
  });
});
