import { useFrame } from "@react-three/fiber";
import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../data/archetypePhysicalAttributes";
import { useSkeletalAnimation } from "../../../hooks/useSkeletalAnimation";
import { CombatSystem } from "../../../systems/CombatSystem";
import { createScaledHumanoidRig } from "../../../systems/animation";
import type { PlayerState } from "../../../systems/player";
import { PlayerArchetype } from "../../../types/common";
import type { Player3DUnifiedProps } from "../../../types/player-visual";
import { createPlayerFromArchetype } from "../../../utils/playerUtils";
import { CombatScreen3D } from "./CombatScreen3D";

const frameState = vi.hoisted(() => ({
  callbacks: new Set<(state: never, delta: number) => void>(),
  playback: new Map<string, { clip?: string; time: number }>(),
}));

vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useFrame: (callback: (state: never, delta: number) => void) => {
    React.useEffect(() => {
      frameState.callbacks.add(callback);
      return () => { frameState.callbacks.delete(callback); };
    }, [callback]);
  },
  useThree: (selector?: (state: unknown) => unknown) => {
    const state = {
      size: { width: 1200, height: 800 },
      camera: { position: { set: vi.fn() }, lookAt: vi.fn() },
      gl: {}, scene: {},
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  OrbitControls: () => null,
  Environment: () => null,
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock("@react-three/postprocessing", () => ({
  EffectComposer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Bloom: () => null, SSAO: () => null, Vignette: () => null,
  ChromaticAberration: () => null, Noise: () => null,
}));

vi.mock("../../../audio/AudioProvider", () => {
  const audio = {
    isInitialized: true, isAudioReady: true, playMusic: vi.fn(), stopMusic: vi.fn(),
    playSFX: vi.fn(), setSFXVolume: vi.fn(), setMusicVolume: vi.fn(),
    fadeIn: () => Promise.resolve(), fadeOut: () => Promise.resolve(),
  };
  return { useAudio: () => audio };
});

vi.mock("../../../utils/deviceDetection", () => ({ shouldUseMobileControls: () => false }));
vi.mock("../../shared/three/scene/CombatArena3D", () => ({ CombatArena3D: () => null }));
vi.mock("../../shared/three/effects/StanceTransitionEffect", () => ({ default: () => null }));
vi.mock("../../shared/three/effects/HitEffects3D", () => ({ default: () => null }));

// Keep the real transition wrapper and skeletal playback hook; replace only Three geometry
// with observable DOM and a real rig so playback can be driven by the same frame clock.
vi.mock("../../shared/three/models/SkeletalPlayer3D", () => ({
  SkeletalPlayer3D: (props: Player3DUnifiedProps & { attackAnimation?: string }) => {
    const rig = React.useMemo(
      () => createScaledHumanoidRig(getArchetypePhysicalAttributes(props.archetype)),
      [props.archetype],
    );
    const playback = useSkeletalAnimation({
      currentAnimation: props.currentAnimation,
      attackAnimation: props.attackAnimation,
      stance: props.stance,
      isBlocking: props.isBlocking,
      laterality: props.laterality,
      moveDirection: props.moveDirection,
      playbackKey: props.playbackKey,
    });
    useFrame((_state, delta) => {
      playback.updateRigAnimation(rig, delta);
      frameState.playback.set(props.playerId, {
        clip: playback.animState.currentAnimation?.name,
        time: playback.animTimeRef.current,
      });
    });
    return <div data-testid="fighter" data-player={props.playerId}
      data-animation={props.currentAnimation} data-attack={props.attackAnimation ?? ""}
      data-clip={playback.animState.currentAnimation?.name ?? ""}
      data-key={String(props.playbackKey)} data-x={String(props.position[0])}
      data-z={String(props.position[2])} data-direction={props.moveDirection ?? ""} />;
  },
}));

function fighter(index: 0 | 1): HTMLElement {
  const id = `player_${index + 1}`;
  return screen.getAllByTestId("fighter").find((el) => el.dataset.player === id)!;
}

function advance(ms: number): void {
  for (let elapsed = 0; elapsed < ms; elapsed += 50) {
    act(() => { vi.advanceTimersByTime(50); });
    act(() => {
      const state = { camera: { position: { set: vi.fn() }, lookAt: vi.fn() } } as never;
      for (let frame = 0; frame < 3; frame++) {
        for (const callback of [...frameState.callbacks]) callback(state, 1 / 60);
      }
    });
  }
}

function mountArena(archetype: PlayerArchetype) {
  const updates = vi.fn<(index: number, changes: Partial<PlayerState>) => void>();
  function Arena(): React.JSX.Element {
    const [players, setPlayers] = React.useState<PlayerState[]>(() => [
      { ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0, { x: -1, y: 0 }),
        health: 1000, maxHealth: 1000 },
      { ...createPlayerFromArchetype(archetype, 1, { x: 2.5, y: 0 }),
        ki: 100, maxKi: 100, stamina: 100, maxStamina: 100 },
    ]);
    const update = React.useCallback((index: number, changes: Partial<PlayerState>) => {
      updates(index, changes);
      setPlayers((prev) => prev.map((p, i) => i === index ? { ...p, ...changes } : p));
    }, []);
    return <CombatScreen3D players={players} onPlayerUpdate={update} currentRound={1}
      timeRemaining={120} isPaused={false} enableAdaptiveQuality={false}
      showPerformanceOverlay={false} onReturnToMenu={() => undefined} onGameEnd={() => undefined} />;
  }
  const mounted = render(<Arena />);
  advance(50);
  return { ...mounted, updates };
}

function waitForAttack(ms = 5_000): boolean {
  for (let elapsed = 0; elapsed < ms; elapsed += 50) {
    advance(50);
    if (fighter(1).dataset.animation === "attack") return true;
  }
  return false;
}

describe("CombatScreen3D real AI integration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.25);
    frameState.callbacks.clear();
    frameState.playback.clear();
  });

  afterEach(() => {
    cleanup();
    frameState.callbacks.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("moves the real Amsalja toward the human, plays a canonical skeletal clip, and resolves real combat at its peak", () => {
    const resolve = vi.spyOn(CombatSystem.prototype, "resolveAttack");
    const { updates } = mountArena(PlayerArchetype.AMSALJA);
    const startX = Number(fighter(1).dataset.x);
    const humanX = Number(fighter(0).dataset.x);
    const firstKey = Number(fighter(1).dataset.key);
    expect(startX).toBeGreaterThan(humanX + 2);

    let walked = false;
    for (let elapsed = 0; elapsed < 1_000; elapsed += 50) {
      advance(50);
      if (fighter(1).dataset.direction) walked = true;
    }
    expect(walked).toBe(true);
    expect(Number(fighter(1).dataset.x)).toBeLessThan(startX - 0.3);
    expect(updates.mock.calls.some(([i, update]) => i === 1 && update.position && update.position.x < startX)).toBe(true);

    expect(waitForAttack()).toBe(true);
    const firstAttackKey = Number(fighter(1).dataset.key);
    const clip = fighter(1).dataset.attack!;
    expect(clip).not.toBe("");
    expect(fighter(1).dataset.clip).toBe(clip);
    expect(Number(fighter(1).dataset.key)).toBeGreaterThan(firstKey);
    advance(100);
    expect(frameState.playback.get("player_2")?.time).toBeGreaterThan(0);
    expect(frameState.playback.get("player_2")?.clip).toBe(clip);

    advance(500);
    expect(resolve).toHaveBeenCalled();
    const call = resolve.mock.calls[0];
    expect(call[0].archetype).toBe(PlayerArchetype.AMSALJA);
    expect(call[2].stance).toBe(call[0].currentStance);
    expect(call[4]?.currentTime).toBeGreaterThan(0);
    expect(resolve.mock.results[0].value.hit).toBe(true);
    expect(updates.mock.calls.some(([i, update]) => i === 0 && (update.health ?? 1000) < 1000)).toBe(true);
    expect(updates.mock.calls.some(([i, update]) => i === 1 && (update.stamina ?? 100) < 100)).toBe(true);

    let replayed = false;
    for (let elapsed = 0; elapsed < 5_000; elapsed += 50) {
      advance(50);
      if (Number(fighter(1).dataset.key) > firstAttackKey) {
        replayed = true;
        break;
      }
    }
    expect(replayed).toBe(true);
    advance(500);
    expect(resolve.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it.each([PlayerArchetype.MUSA, PlayerArchetype.JEONGBO_YOWON, PlayerArchetype.JOJIK_POKRYEOKBAE])(
    "runs the real %s decision, movement and attack pipeline", (archetype) => {
      const resolve = vi.spyOn(CombatSystem.prototype, "resolveAttack");
      mountArena(archetype);
      expect(waitForAttack(6_000)).toBe(true);
      expect(fighter(1).dataset.attack).not.toBe("");
      expect(Number(fighter(1).dataset.key)).toBeGreaterThan(0);
      advance(600);
      expect(resolve).toHaveBeenCalled();
      expect(resolve.mock.calls[0][0].archetype).toBe(archetype);
      expect(resolve.mock.calls[0][2].stance).toBe(resolve.mock.calls[0][0].currentStance);
    },
  );

  it("lets Hacker observe and circle before its real attack pipeline activates", () => {
    const resolve = vi.spyOn(CombatSystem.prototype, "resolveAttack");
    mountArena(PlayerArchetype.HACKER);
    const startX = Number(fighter(1).dataset.x);
    advance(3_000);
    expect(Number(fighter(1).dataset.x)).toBeLessThan(startX);
    expect(resolve).not.toHaveBeenCalled();
    expect(fighter(1).dataset.animation).not.toBe("attack");
    advance(7_500);
    expect(waitForAttack(4_000)).toBe(true);
    advance(600);
    expect(resolve).toHaveBeenCalled();
    expect(resolve.mock.calls[0][0].archetype).toBe(PlayerArchetype.HACKER);
  });
});
