/**
 * Movement, stances and guards of the trainee, with real Three.js and hooks.
 *
 * @korean 훈련 보법과 자세 통합 테스트
 */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AnimationUpdaterProps } from "../combat/helpers/AnimationUpdater";
import { TACTICAL_MOVEMENT_CASES, pressTacticalChords } from "../../../test/tacticalMovementCases";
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
  readonly attackAnimation?: string;
  readonly isBlocking?: boolean;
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

  it("does not execute a stale selected technique when a different slot key is on cooldown", () => {
    send("keydown", "e"); // execute slot 1 (starts its cooldown)
    expect(trainee().currentAnimation).toBe("attack");
    renderFrames(2);
    fireEvent.click(screen.getByTestId("technique-slot-0").querySelector("[role='button']")!);
    // Slot 1 is still cooling down: pressing E must not fall back to the
    // previously selected slot 0 through a second keyboard listener.
    send("keydown", "e");
    expect(trainee().currentAnimation).not.toBe("attack");
    expect(trainee().attackAnimation).toBeUndefined();
  });

  it("slides on Alt+W even when the browser alters event.key (macOS Option)", () => {
    const [x, , z] = trainee().position;
    send("keydown", "∑", { code: "KeyW", altKey: true });
    expect(trainee().currentAnimation).toBe("footwork_slide_forward");
    renderFrames(0.5);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
    expect(Math.hypot(trainee().position[0] - x, trainee().position[2] - z)).toBeGreaterThan(0.2);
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

  it("executes the selected technique on Space", () => {
    fireEvent.click(screen.getByTestId("technique-slot-1").querySelector("[role='button']")!);
    send("keydown", " ");
    expect(trainee().currentAnimation).toBe("attack");
    expect(trainee().attackAnimation).toBe("geon_heavenly_fist");
    renderFrames(2);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });

  it("uses one window keydown listener and routes system keys through the router", () => {
    const add = vi.spyOn(window, "addEventListener");
    const onReturnToMenu = vi.fn();
    cleanup();
    render(<TrainingScreen3D onPlayerUpdate={vi.fn()} onReturnToMenu={onReturnToMenu} />);
    act(() => void vi.advanceTimersByTime(300));
    renderFrames(0.1);
    const keydowns = add.mock.calls.filter(([type]) => type === "keydown");
    expect(keydowns).toHaveLength(1);
    add.mockRestore();

    send("keydown", "F1");
    // Escape closes the F1 hints first, then returns to the menu.
    send("keydown", "Escape");
    expect(onReturnToMenu).not.toHaveBeenCalled();
    send("keydown", "Escape");
    expect(onReturnToMenu).toHaveBeenCalledTimes(1);
  });

  it("holds block on B and releases it on keyup", () => {
    send("keydown", "b");
    expect(trainee().isBlocking).toBe(true);
    send("keyup", "b");
    expect(trainee().isBlocking).toBe(false);
  });

  it.each(TACTICAL_MOVEMENT_CASES)(
    "plays $label ($korean) via the unified router",
    (testCase) => {
      const before = trainee().position;
      pressTacticalChords(testCase, (init) => send("keydown", "", init));
      expect(trainee().currentAnimation).toBe(testCase.expectedState);
      renderFrames(0.5);
      const after = trainee();
      expect(after.currentAnimation).toMatch(/^stance_/);
      expect(
        Math.hypot(after.position[0] - before[0], after.position[2] - before[2]),
      ).toBeGreaterThan(0.05);
    },
  );
});

describe("TrainingScreen3D custom movement bindings", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.setItem(
      "blacktrigram_controls",
      JSON.stringify({
        stances: ["1", "2", "3", "4", "5", "6", "7", "8"],
        techniques: ["q", "e", "r", "t", "y", "f", "g", "z", "x", "c"],
        attack: " ",
        block: "b",
        movement: { up: "i", down: "k", left: "j", right: "l" },
        vitalPointsOverlay: "v",
        stanceSideSwitch: "h",
        pause: ["escape", "m"],
      }),
    );
    render(<TrainingScreen3D onPlayerUpdate={vi.fn()} onReturnToMenu={vi.fn()} />);
    act(() => void vi.advanceTimersByTime(300));
    renderFrames(0.1);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.useRealTimers();
  });

  it("walks with rebound movement keys and steps with Shift + rebound key", () => {
    send("keydown", "i");
    expect(trainee().currentAnimation).toMatch(/walk|run/);
    expect(trainee().moveDirection).toBeTruthy();
    send("keyup", "i");
    expect(trainee().currentAnimation).toMatch(/^stance_/);

    send("keydown", "l", { shiftKey: true });
    expect(trainee().currentAnimation).toBe("step_right");
    renderFrames(0.5);
    expect(trainee().currentAnimation).toMatch(/^stance_/);
  });
});
