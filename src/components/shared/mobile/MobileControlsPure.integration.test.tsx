/**
 * Integration test: real MobileControlsOverlay (the pad both screens use)
 * → real `useDPadKeys` consumer → synthetic WASD keyboard events, exactly
 * as CombatScreen3D and TrainingScreen3D wire `handleMobileMove`.
 *
 * Property under test: sliding one thumb across the pad translates into
 * the correct held-key diffs (diagonals hold two keys), returning to the
 * centre deadzone lifts every key, and lifting the thumb afterwards
 * emits nothing further.
 *
 * @module shared/mobile/MobileControlsPure.integration.test
 * @category Testing - Integration
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileControlsOverlay } from "./MobileControlsPure";
import { useDPadKeys } from "../../../hooks/useDPadKeys";

const Harness: React.FC = () => {
  const onMove = useDPadKeys();
  return (
    <MobileControlsOverlay
      onMove={onMove}
      onAttack={() => {}}
      onBlock={() => {}}
    />
  );
};

describe("MobileControlsOverlay + useDPadKeys integration", () => {
  let keydowns: string[];
  let keyups: string[];
  let onKeyDown: (e: KeyboardEvent) => void;
  let onKeyUp: (e: KeyboardEvent) => void;

  beforeEach(() => {
    keydowns = [];
    keyups = [];
    onKeyDown = (e) => keydowns.push(e.key);
    onKeyUp = (e) => keyups.push(e.key);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    Object.defineProperty(navigator, "vibrate", {
      writable: true,
      configurable: true,
      value: vi.fn(() => true),
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const isPad = this.dataset.testid === "mobile-dpad";
        const side = isPad ? 200 : 0;
        return {
          x: 0,
          y: 0,
          left: 0,
          top: 0,
          right: side,
          bottom: side,
          width: side,
          height: side,
          toJSON: () => ({}),
        } as DOMRect;
      },
    );
  });

  afterEach(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    vi.restoreAllMocks();
  });

  it("slides up → right → up-right → release with correct key diffs", () => {
    render(<Harness />);
    const pad = screen.getByTestId("mobile-dpad");

    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 5 });
    expect(keydowns).toEqual(["w"]);
    expect(keyups).toEqual([]);

    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 195, clientY: 100 });
    expect(keyups).toEqual(["w"]);
    expect(keydowns).toEqual(["w", "d"]);

    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 190, clientY: 10 });
    expect(keydowns).toEqual(["w", "d", "w"]);
    expect(keyups).toEqual(["w"]);

    // Centre deadzone: intentional stop without lifting.
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(keyups).toEqual(["w", "w", "d"]);

    fireEvent.pointerUp(pad, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(keydowns).toEqual(["w", "d", "w"]);
    expect(keyups).toEqual(["w", "w", "d"]);
  });

  it("lifts all held keys when the thumb is released mid-diagonal", () => {
    render(<Harness />);
    const pad = screen.getByTestId("mobile-dpad");

    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 190, clientY: 10 });
    expect(keydowns).toEqual(["w", "d"]);

    fireEvent.pointerUp(pad, { pointerId: 1, clientX: 190, clientY: 10 });
    expect([...keyups].sort()).toEqual(["d", "w"]);
  });
});
