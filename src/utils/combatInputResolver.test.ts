/**
 * Unit tests for the pure combat keyboard intent resolver.
 *
 * Covers conflict precedence, custom bindings, grounded recovery, repeats and
 * system shortcuts without needing React or DOM listeners.
 */

import { describe, expect, it } from "vitest";
import {
  keyFromCode,
  resolveBoundKey,
  resolveCombatInput,
  resolveMovementDirection,
  resolveStepIntent,
  toInputKeyEvent,
  type CombatInputContext,
  type InputKeyEvent,
} from "./combatInputResolver";
import { DEFAULT_BINDINGS, ControlMapper } from "./controlMapping";

const context = (overrides: Partial<CombatInputContext> = {}): CombatInputContext => ({
  enabled: true,
  currentStance: 0,
  pressedKeys: new Set(),
  showHints: false,
  dev: false,
  allowSystemKeys: true,
  ...overrides,
});

const key = (value: string, overrides: Partial<InputKeyEvent> = {}): InputKeyEvent => ({
  key: value,
  ...overrides,
});

describe("resolveCombatInput", () => {
  describe("default bindings are conflict-free", () => {
    it("has no duplicate keys in DEFAULT_BINDINGS", () => {
      expect(new ControlMapper().getConflicts(DEFAULT_BINDINGS)).toEqual([]);
    });

    it.each([
      ["1", "stance", 0],
      ["8", "stance", 7],
      ["q", "technique", 0],
      ["f", "technique", 5],
      ["c", "technique", 9],
    ] as const)("resolves %s to %s %s", (press, type, index) => {
      const intent = resolveCombatInput(key(press), DEFAULT_BINDINGS, context());
      expect(intent).toMatchObject({ type, index });
    });

    it("resolves Space to attack and B to block (never Shift)", () => {
      expect(resolveCombatInput(key(" "), DEFAULT_BINDINGS, context())).toEqual({
        type: "attack",
        key: " ",
      });
      expect(resolveCombatInput(key("b"), DEFAULT_BINDINGS, context())).toEqual({
        type: "block",
        key: "b",
      });
      expect(
        resolveCombatInput(key("Shift"), DEFAULT_BINDINGS, context({
          pressedKeys: new Set(["w"]),
        })),
      ).toBeNull();
    });

    it("resolves H to lead-foot switch and V to overlay", () => {
      expect(resolveCombatInput(key("h"), DEFAULT_BINDINGS, context())).toEqual({
        type: "stance_side_switch",
        key: "h",
      });
      expect(resolveCombatInput(key("V"), DEFAULT_BINDINGS, context())).toEqual({
        type: "vital_points_overlay",
        key: "V",
      });
    });

    it.each([
      ["Escape", "pause"],
      ["m", "pause"],
      ["M", "pause"],
    ] as const)("resolves %s to %s even when gameplay is disabled", (press, type) => {
      expect(
        resolveCombatInput(
          key(press),
          DEFAULT_BINDINGS,
          context({ enabled: false }),
        ),
      ).toEqual({ type });
    });
  });

  describe("single-intent precedence", () => {
    it("reports same-stance presses instead of dispatching a stance change", () => {
      expect(
        resolveCombatInput(key("1"), DEFAULT_BINDINGS, context({ currentStance: 0 })),
      ).toMatchObject({ type: "stance", index: 0, alreadyActive: true });
      expect(
        resolveCombatInput(key("3"), DEFAULT_BINDINGS, context({ currentStance: 0 })),
      ).toMatchObject({ type: "stance", index: 2, alreadyActive: false });
    });

    it("closes hints on Escape before pausing", () => {
      expect(
        resolveCombatInput(key("Escape"), DEFAULT_BINDINGS, context({ showHints: true })),
      ).toEqual({ type: "close_hints" });
    });

    it("toggles hints on F1 and dev performance monitor on F9", () => {
      expect(resolveCombatInput(key("F1"), DEFAULT_BINDINGS, context())).toEqual({
        type: "hints",
      });
      expect(
        resolveCombatInput(key("F9"), DEFAULT_BINDINGS, context({ dev: false })),
      ).toBeNull();
      expect(
        resolveCombatInput(key("F9"), DEFAULT_BINDINGS, context({ dev: true })),
      ).toEqual({ type: "performance_monitor" });
    });

    it("grounded state overrides techniques, attack and steps with recovery", () => {
      const grounded = context({ currentAnimationState: "ground_down" });
      expect(resolveCombatInput(key(" "), DEFAULT_BINDINGS, grounded)).toEqual({
        type: "recovery",
        action: "recovery_quick",
        key: " ",
      });
      expect(resolveCombatInput(key("r"), DEFAULT_BINDINGS, grounded)).toEqual({
        type: "recovery",
        action: "recovery_roll",
        key: "r",
      });
      expect(resolveCombatInput(key("Enter"), DEFAULT_BINDINGS, grounded)).toEqual({
        type: "recovery",
        action: "recovery_roll",
        key: "Enter",
      });
      expect(
        resolveCombatInput(key("w", { shiftKey: true }), DEFAULT_BINDINGS, grounded),
      ).toEqual({
        type: "recovery",
        action: "recovery_defensive",
        key: "w",
      });
      expect(resolveCombatInput(key("q"), DEFAULT_BINDINGS, grounded)).toBeNull();
    });

    it("ignores repeated discrete presses and repeated committed steps", () => {
      expect(
        resolveCombatInput(key("q", { repeat: true }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      expect(
        resolveCombatInput(key(" ", { repeat: true }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      expect(
        resolveCombatInput(
          key("w", { repeat: true, shiftKey: true }),
          DEFAULT_BINDINGS,
          context(),
        ),
      ).toBeNull();
      expect(
        resolveCombatInput(key("m", { repeat: true }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
    });

    it("gates gameplay keys when disabled but still allows system keys", () => {
      const disabled = context({ enabled: false });
      expect(resolveCombatInput(key("q"), DEFAULT_BINDINGS, disabled)).toBeNull();
      expect(resolveCombatInput(key("2"), DEFAULT_BINDINGS, disabled)).toBeNull();
      expect(resolveCombatInput(key("w"), DEFAULT_BINDINGS, disabled)).toBeNull();
      expect(resolveCombatInput(key("v"), DEFAULT_BINDINGS, disabled)).toEqual({
        type: "vital_points_overlay",
        key: "v",
      });
    });

    it("respects defaultPrevented and text-entry targets", () => {
      expect(
        resolveCombatInput(
          key("q", { defaultPrevented: true }),
          DEFAULT_BINDINGS,
          context(),
        ),
      ).toBeNull();
      const input = document.createElement("input");
      expect(
        resolveCombatInput(
          { key: "q", target: input },
          DEFAULT_BINDINGS,
          context(),
        ),
      ).toBeNull();
    });
  });

  describe("movement and footwork", () => {
    it("resolves bound movement and arrow keys identically", () => {
      expect(resolveMovementDirection("w", DEFAULT_BINDINGS)).toBe("up");
      expect(resolveMovementDirection("ArrowUp", DEFAULT_BINDINGS)).toBe("up");
      expect(resolveMovementDirection("ArrowLeft", DEFAULT_BINDINGS)).toBe("left");
      expect(resolveMovementDirection("q", DEFAULT_BINDINGS)).toBeNull();
      expect(
        resolveCombatInput(key("ArrowDown"), DEFAULT_BINDINGS, context()),
      ).toEqual({ type: "movement", direction: "down", key: "ArrowDown" });
    });

    it.each([
      [{ shiftKey: true }, "w", "step_forward"],
      [{ shiftKey: true }, "s", "step_back"],
      [{ altKey: true }, "a", "footwork_slide_left"],
      [{ ctrlKey: true }, "a", "footwork_circular_left"],
      [{ ctrlKey: true, shiftKey: true }, "d", "footwork_pivot_right"],
      [{ ctrlKey: true, shiftKey: true }, "w", "footwork_shuffle"],
    ] as const)("resolves modifiers %o + %s to %s", (modifiers, press, action) => {
      expect(
        resolveCombatInput(key(press, modifiers), DEFAULT_BINDINGS, context()),
      ).toMatchObject({ type: "step", action });
    });

    it("detects diagonal steps from held movement keys", () => {
      const intent = resolveCombatInput(
        key("d", { shiftKey: true }),
        DEFAULT_BINDINGS,
        context({ pressedKeys: new Set(["w"]) }),
      );
      expect(intent).toMatchObject({
        type: "step",
        action: "step_forward_right",
      });
    });

    it("produces a single step intent for resolveStepIntent", () => {
      expect(
        resolveStepIntent(key("w", { shiftKey: true }), "up", new Set(), DEFAULT_BINDINGS),
      ).toEqual({
        type: "step",
        action: "step_forward",
        label: "전진보법 (Forward Step)",
        modifiers: "Shift",
        key: "w",
      });
    });
  });

  describe("custom bindings", () => {
    it("honours rebound technique slots instead of hardcoded QERTYFGZXC", () => {
      const rebound = {
        ...DEFAULT_BINDINGS,
        techniques: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
        stances: ["z", "x", "c", "v", "b", "n", "m", ","],
        block: "k",
        attack: "Enter",
        vitalPointsOverlay: "o",
        pause: ["Escape", "p"],
        stanceSideSwitch: "l",
      };
      expect(new ControlMapper().getConflicts(rebound)).toEqual([]);
      expect(resolveCombatInput(key("q"), rebound, context())).toBeNull();
      expect(resolveCombatInput(key("1"), rebound, context())).toMatchObject({
        type: "technique",
        index: 0,
      });
      expect(resolveCombatInput(key("z"), rebound, context())).toMatchObject({
        type: "stance",
        index: 0,
      });
      expect(resolveCombatInput(key("Enter"), rebound, context())).toEqual({
        type: "attack",
        key: "Enter",
      });
      expect(resolveCombatInput(key("p"), rebound, context())).toEqual({
        type: "pause",
      });
      expect(resolveCombatInput(key("l"), rebound, context())).toEqual({
        type: "stance_side_switch",
        key: "l",
      });
    });

    it("honours rebound movement keys for walking and diagonal steps", () => {
      const custom = {
        ...DEFAULT_BINDINGS,
        movement: { up: "i", down: "k", left: "j", right: "l" },
      };
      expect(resolveMovementDirection("w", custom)).toBeNull();
      expect(resolveCombatInput(key("i"), custom, context())).toEqual({
        type: "movement",
        direction: "up",
        key: "i",
      });
      expect(
        resolveCombatInput(
          key("l", { shiftKey: true }),
          custom,
          context({ pressedKeys: new Set(["i"]) }),
        ),
      ).toMatchObject({ type: "step", action: "step_forward_right" });
    });
  });

  describe("physical key resolution and browser modifiers", () => {
    it("recovers letters and digits from KeyboardEvent.code", () => {
      expect(keyFromCode("KeyW")).toBe("w");
      expect(keyFromCode("Digit8")).toBe("8");
      expect(keyFromCode("Numpad3")).toBe("3");
      expect(keyFromCode("Space")).toBeUndefined();
    });

    it("snapshots DOM KeyboardEvent fields for the resolver", () => {
      const event = new KeyboardEvent("keydown", {
        key: "∑",
        code: "KeyW",
        altKey: true,
        repeat: true,
      });
      expect(toInputKeyEvent(event)).toMatchObject({
        key: "∑",
        code: "KeyW",
        altKey: true,
        repeat: true,
      });
    });

    it.each([
      ["∑", "KeyW", { altKey: true }, "footwork_slide_forward"],
      ["å", "KeyA", { altKey: true }, "footwork_slide_left"],
      ["å", "KeyA", { altKey: true, ctrlKey: true }, "footwork_slide_left"],
      ["∆", "KeyD", { altKey: true, shiftKey: true }, "footwork_slide_l_right"],
    ] as const)(
      "resolves altered key %s (%s) to %s",
      (altered, code, modifiers, action) => {
        expect(resolveBoundKey(key(altered, { code, ...modifiers }))).toBe(
          code.slice(-1).toLowerCase(),
        );
        expect(
          resolveCombatInput(
            key(altered, { code, ...modifiers }),
            DEFAULT_BINDINGS,
            context(),
          ),
        ).toMatchObject({ type: "step", action });
      },
    );

    it("does not fire techniques, stances or attacks on browser/OS shortcuts", () => {
      expect(
        resolveCombatInput(key("q", { ctrlKey: true, code: "KeyQ" }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      expect(
        resolveCombatInput(key("e", { altKey: true, code: "KeyE" }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      expect(
        resolveCombatInput(key("1", { metaKey: true, code: "Digit1" }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      expect(
        resolveCombatInput(key(" ", { ctrlKey: true }), DEFAULT_BINDINGS, context()),
      ).toBeNull();
      // Shift alone is still allowed for technique keys (event.key uppercases).
      expect(
        resolveCombatInput(key("Q", { shiftKey: true }), DEFAULT_BINDINGS, context()),
      ).toMatchObject({ type: "technique", index: 0 });
    });

    it("resolves lowercase arrow keys the same as canonical arrow keys", () => {
      expect(resolveMovementDirection("arrowup", DEFAULT_BINDINGS)).toBe("up");
      expect(resolveBoundKey(key("ArrowUp"))).toBe("arrowup");
    });

    it("resolves Alt+Arrow footwork even when macOS Option rewrites the arrow key", () => {
      expect(keyFromCode("ArrowUp")).toBe("arrowup");
      expect(
        resolveCombatInput(
          key("˛", { code: "ArrowUp", altKey: true }),
          DEFAULT_BINDINGS,
          context(),
        ),
      ).toMatchObject({ type: "step", action: "footwork_slide_forward" });
      expect(
        resolveCombatInput(
          key("ƒ", { code: "ArrowRight", ctrlKey: true }),
          DEFAULT_BINDINGS,
          context(),
        ),
      ).toMatchObject({ type: "step", action: "footwork_circular_right" });
    });
  });
});
