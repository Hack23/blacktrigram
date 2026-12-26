/**
 * Integration tests for the unified combat keyboard router.
 *
 * Verifies that a fight has one keydown listener set, that previously
 * conflicting keys dispatch exactly one intent, and that user rebinding via
 * ControlMapper/localStorage is honoured end-to-end.
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_BINDINGS } from "../utils/controlMapping";
import { useCombatInputRouter } from "./useCombatInputRouter";

type UseCombatInputRouterConfig = Parameters<typeof useCombatInputRouter>[0];

const STORAGE_KEY = "blacktrigram_controls";

const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = window,
): void => {
  act(() => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
  });
};

const release = (key: string): void => {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
  });
};

describe("useCombatInputRouter", () => {
  let config: UseCombatInputRouterConfig;

  const setup = (overrides: Partial<UseCombatInputRouterConfig> = {}) =>
    renderHook((props: UseCombatInputRouterConfig) => useCombatInputRouter(props), {
      initialProps: { ...config, ...overrides },
    });

  beforeEach(() => {
    localStorage.clear();
    config = {
      enabled: true,
      currentStance: 0,
      techniqueCount: 10,
      onStanceChange: vi.fn(),
      onTechnique: vi.fn(),
      onAttack: vi.fn(),
      onAction: vi.fn(),
      onPauseToggle: vi.fn(),
      onOverlayToggle: vi.fn(),
      onPerformanceMonitorToggle: vi.fn(),
      onMovementKey: vi.fn(),
      onReleaseMovementKeys: vi.fn(),
      playSFX: vi.fn(),
      dev: true,
    };
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("attaches only one keydown/keyup/blur listener set for the fight", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { unmount } = setup();

    const keydowns = add.mock.calls.filter(
      ([type]) => type === "keydown",
    );
    const keyups = add.mock.calls.filter(([type]) => type === "keyup");
    const blurs = add.mock.calls.filter(([type]) => type === "blur");

    expect(keydowns).toHaveLength(1);
    expect(keyups).toHaveLength(1);
    expect(blurs).toHaveLength(1);

    const remove = vi.spyOn(window, "removeEventListener");
    unmount();
    expect(remove.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(1);
    expect(remove.mock.calls.filter(([type]) => type === "keyup")).toHaveLength(1);
  });

  it("dispatches Space to exactly one selected-technique attack (no double handling)", () => {
    setup();
    press(" ");

    expect(config.onAttack).toHaveBeenCalledTimes(1);
    expect(config.onTechnique).not.toHaveBeenCalled();
    expect(config.onAction).not.toHaveBeenCalled();
    expect(config.playSFX).toHaveBeenCalledWith("attack_light");
  });

  it("falls back to onAction('attack') when no onAttack callback is supplied", () => {
    setup({ onAttack: undefined });
    press(" ");

    expect(config.onAction).toHaveBeenCalledWith("attack");
    expect(config.onTechnique).not.toHaveBeenCalled();
  });

  it("resolves Alt+W with an altered event.key via event.code", () => {
    setup();
    press("∑", { code: "KeyW", altKey: true });

    expect(config.onAction).toHaveBeenCalledTimes(1);
    expect(config.onAction).toHaveBeenCalledWith("footwork_slide_forward");
    expect(config.onMovementKey).not.toHaveBeenCalled();
  });

  it("dispatches F to technique slot 5 only, never a lead-foot switch", () => {
    setup();
    press("f");

    expect(config.onTechnique).toHaveBeenCalledTimes(1);
    expect(config.onTechnique).toHaveBeenCalledWith(5);
    expect(config.onAction).not.toHaveBeenCalledWith("stance_side_switch");
    expect(config.onStanceChange).not.toHaveBeenCalled();
  });

  it("dispatches stance keys once and rejects the currently active stance", () => {
    const { rerender } = setup();
    press("1");
    expect(config.onStanceChange).not.toHaveBeenCalled();
    expect(config.playSFX).toHaveBeenCalledWith("menu_error");

    (config.playSFX as ReturnType<typeof vi.fn>).mockClear();
    press("3");
    expect(config.onStanceChange).toHaveBeenCalledTimes(1);
    expect(config.onStanceChange).toHaveBeenCalledWith(2);
    expect(config.playSFX).not.toHaveBeenCalledWith("stance_change");

    rerender({ ...config, currentStance: 2 });
    press("3");
    expect(config.onStanceChange).toHaveBeenCalledTimes(1);
  });

  it("toggles pause on M and Escape, including while gameplay is disabled", () => {
    const { rerender } = setup({ enabled: false });
    press("m");
    press("Escape");
    expect(config.onPauseToggle).toHaveBeenCalledTimes(2);
    expect(config.playSFX).not.toHaveBeenCalledWith("menu_select");

    rerender({ ...config, enabled: true });
    press("M");
    expect(config.onPauseToggle).toHaveBeenCalledTimes(3);
  });

  it("toggles the vital points overlay exactly once per V press", () => {
    setup();
    press("v");
    expect(config.onOverlayToggle).toHaveBeenCalledTimes(1);
    expect(config.playSFX).toHaveBeenCalledTimes(1);
    expect(config.playSFX).toHaveBeenCalledWith("menu_select");
    expect(config.onAction).not.toHaveBeenCalled();
  });

  it("toggles hints with F1 and F9 performance monitor in dev builds", () => {
    const { result } = setup();
    expect(result.current.showHints).toBe(false);
    press("F1");
    expect(result.current.showHints).toBe(true);
    expect(config.playSFX).toHaveBeenCalledWith("menu_select");

    press("Escape");
    expect(result.current.showHints).toBe(false);
    expect(config.onPauseToggle).not.toHaveBeenCalled();

    press("F9");
    expect(config.onPerformanceMonitorToggle).toHaveBeenCalledTimes(1);
  });

  it("drives movement state on keydown/keyup and releases keys on blur", () => {
    setup();
    press("w");
    expect(config.onMovementKey).toHaveBeenCalledWith("up", true);
    expect(config.onAction).toHaveBeenCalledWith("move_up");

    release("w");
    expect(config.onMovementKey).toHaveBeenCalledWith("up", false);

    press("a");
    act(() => window.dispatchEvent(new Event("blur")));
    expect(config.onReleaseMovementKeys).toHaveBeenCalledTimes(1);
  });

  it("routes grounded recovery inputs without firing a technique", () => {
    setup({
      currentAnimationState: "ground_down",
      currentStance: 0,
    });
    press("r");
    expect(config.onAction).toHaveBeenCalledTimes(1);
    expect(config.onAction).toHaveBeenCalledWith("recovery_roll");
    expect(config.onTechnique).not.toHaveBeenCalled();

    press(" ");
    expect(config.onAction).toHaveBeenCalledWith("recovery_quick");
  });

  it("honours localStorage rebound technique slots", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_BINDINGS,
        techniques: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
        stances: ["z", "x", "c", "p", "o", "n", ",", "."],
      }),
    );

    setup();
    press("q");
    expect(config.onTechnique).not.toHaveBeenCalled();

    press("2");
    expect(config.onTechnique).toHaveBeenCalledTimes(1);
    expect(config.onTechnique).toHaveBeenCalledWith(1);
    expect(config.onStanceChange).not.toHaveBeenCalled();
  });

  it("ignores repeated technique and stance presses while a key is held", () => {
    setup();
    press("q");
    press("q", { repeat: true });
    press("2");
    press("2", { repeat: true });

    expect(config.onTechnique).toHaveBeenCalledTimes(1);
    expect(config.onStanceChange).toHaveBeenCalledTimes(1);
  });

  it("ignores keys typed into text inputs", () => {
    setup();
    const input = document.createElement("input");
    document.body.appendChild(input);
    try {
      press("q", {}, input);
      press("2", {}, input);
      expect(config.onTechnique).not.toHaveBeenCalled();
      expect(config.onStanceChange).not.toHaveBeenCalled();
    } finally {
      input.remove();
    }
  });
});
