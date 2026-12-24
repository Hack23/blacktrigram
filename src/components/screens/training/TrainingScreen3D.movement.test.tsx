/**
 * Movement, stances and guards of the trainee, with real Three.js and hooks.
 *
 * @korean 훈련 보법과 자세 통합 테스트
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AnimationUpdaterProps } from "../combat/helpers/AnimationUpdater";
import { TrainingScreen3D } from "./TrainingScreen3D";

vi.mock("../../../audio/AudioProvider", () => {
  const audio = {
    isInitialized: true,
    isAudioReady: true,
    playMusic: vi.fn(),
    stopMusic: vi.fn(),
    playSFX: vi.fn(),
    setSFXVolume: vi.fn(),
    setMusicVolume: vi.fn(),
    fadeIn: vi.fn(() => Promise.resolve()),
    fadeOut: vi.fn(() => Promise.resolve()),
  };
  return { useAudio: () => audio };
});
vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useFrame: vi.fn(),
  useThree: () => ({ gl: {}, scene: {}, camera: {} }),
}));
// The arena has its own scene test; here only the props it receives matter.
vi.mock("../../shared/three/scene/CombatArena3D", () => ({
  CombatArena3D: (props: Record<string, unknown>) => (
    <output data-testid="combat-arena">{JSON.stringify(props)}</output>
  ),
}));

vi.mock("@react-three/drei", () => ({
  Html: () => null,
  OrbitControls: () => null,
  Environment: () => null,
  Text: () => null,
  PerspectiveCamera: () => null,
}));
vi.mock("@react-three/postprocessing", () => ({
  EffectComposer: () => null,
  Bloom: () => null,
  SSAO: () => null,
  Vignette: () => null,
  ChromaticAberration: () => null,
  Noise: () => null,
}));
vi.mock("../../../utils/deviceDetection", () => ({
  shouldUseMobileControls: () => false,
}));

const frameDriver = vi.hoisted(() => ({
  update: (() => undefined) as (deltaTime: number) => void,
}));
vi.mock("../combat/helpers/AnimationUpdater", () => ({
  AnimationUpdater: (props: AnimationUpdaterProps) => {
    frameDriver.update = props.player1Animation.update;
    return null;
  },
}));
vi.mock("../../shared/three/models/Player3DWithTransitions", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Player3DWithTransitions: (props: Record<string, unknown>) => (
    <output data-testid="trainee">{JSON.stringify(props)}</output>
  ),
}));

interface Trainee {
  readonly currentAnimation: string;
  readonly stance: string;
  readonly moveDirection?: string;
  readonly laterality: string;
  readonly position: readonly [number, number, number];
}

const trainee = (): Trainee =>
  JSON.parse(screen.getByTestId("trainee").textContent) as Trainee;
const send = (type: "keydown" | "keyup", key: string, init: KeyboardEventInit = {}): void =>
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...init }),
    );
  });
const renderFrames = (seconds: number): void => {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) {
    act(() => frameDriver.update(1 / 60));
  }
};

describe("TrainingScreen3D guard, steps and movement", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<TrainingScreen3D onPlayerUpdate={vi.fn()} onReturnToMenu={vi.fn()} />);
    act(() => void vi.advanceTimersByTime(300));
    renderFrames(0.1);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("changes stance and stays in it, also after a technique", () => {
    send("keydown", "3");
    expect(trainee()).toMatchObject({ stance: "li", currentAnimation: "stance_change" });
    renderFrames(1);
    expect(trainee().currentAnimation).toBe("stance_li");
    send("keydown", "q");
    expect(trainee().currentAnimation).toBe("attack");
    renderFrames(2);
    expect(trainee()).toMatchObject({ stance: "li", currentAnimation: "stance_li" });
  });

  it("steps 30 cm and lands in guard", () => {
    const [x, , z] = trainee().position;
    send("keydown", "a", { shiftKey: true });
    expect(trainee().currentAnimation).toBe("step_left");
    renderFrames(0.5);
    expect(trainee().position[0]).toBeCloseTo(x - 0.3, 5);
    expect(trainee().position[2]).toBeCloseTo(z, 5);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("slides toward the opponent on Alt+A and lands in guard", () => {
    const [x, , z] = trainee().position;
    send("keydown", "a", { altKey: true });
    expect(trainee().currentAnimation).toBe("footwork_slide_left");
    renderFrames(0.5);
    const moved = Math.hypot(trainee().position[0] - x, trainee().position[2] - z);
    expect(moved).toBeGreaterThan(0.2);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("circles around the opponent on Ctrl+D and lands in guard", () => {
    const [x, , z] = trainee().position;
    send("keydown", "d", { ctrlKey: true });
    expect(trainee().currentAnimation).toBe("footwork_circular_right");
    renderFrames(0.5);
    const moved = Math.hypot(trainee().position[0] - x, trainee().position[2] - z);
    expect(moved).toBeGreaterThan(0.2);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("pivots on Shift+Ctrl+A and shuffles on Shift+Ctrl+W", () => {
    send("keydown", "a", { ctrlKey: true, shiftKey: true });
    expect(trainee().currentAnimation).toBe("footwork_pivot_left");
    renderFrames(0.5);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
    send("keydown", "w", { ctrlKey: true, shiftKey: true });
    expect(trainee().currentAnimation).toBe("footwork_shuffle");
    renderFrames(0.5);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("walks without swapping the lead foot", () => {
    const { laterality } = trainee();
    send("keydown", "a");
    expect(trainee().currentAnimation).toMatch(/walk|run/);
    expect(trainee().moveDirection).toBeTruthy();
    act(() => void vi.advanceTimersByTime(600));
    expect(trainee().laterality).toBe(laterality);
    send("keyup", "a");
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("swaps the lead foot on H", () => {
    const { laterality } = trainee();
    send("keydown", "h");
    expect(trainee().currentAnimation).toBe("stance_side_switch");
    expect(trainee().laterality).not.toBe(laterality);
    // Committed: a second press cannot flip the guard mid-hop.
    send("keydown", "h");
    expect(trainee().laterality).not.toBe(laterality);
    renderFrames(1);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });
});
