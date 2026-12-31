/**
 * Tests for MobileControlsOverlay (pure-DOM mobile controls).
 *
 * Covers the sliding movement pad (one hit surface: press, drag between
 * directions without lifting, centre deadzone stop, release, keyboard),
 * the action buttons, and the lead-foot switch wiring.
 *
 * jsdom has no layout, so the pad's bounding rect is stubbed to a
 * 200×200 box at the origin; coordinates below are pad-local.
 *
 * @module shared/mobile/MobileControlsPure.test
 * @category Testing
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileControlsOverlay } from "./MobileControlsPure";

const baseProps = {
  onMove: vi.fn(),
  onAttack: vi.fn(),
  onBlock: vi.fn(),
};

function stubPadRect(sizePx: number): void {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      if (this.dataset.testid === "mobile-dpad") {
        return {
          x: 0,
          y: 0,
          left: 0,
          top: 0,
          right: sizePx,
          bottom: sizePx,
          width: sizePx,
          height: sizePx,
          toJSON: () => ({}),
        } as DOMRect;
      }
      return {
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
        toJSON: () => ({}),
      } as DOMRect;
    },
  );
}

describe("MobileControlsOverlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubPadRect(200);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders D-Pad and attack/block buttons", () => {
    render(<MobileControlsOverlay {...baseProps} />);
    expect(screen.getByTestId("mobile-dpad")).toBeTruthy();
    expect(screen.getByTestId("mobile-attack-button")).toBeTruthy();
    expect(screen.getByTestId("mobile-block-button")).toBeTruthy();
  });

  it("omits the switch-side button when no handler is wired", () => {
    render(<MobileControlsOverlay {...baseProps} />);
    expect(screen.queryByTestId("mobile-switch-side-button")).toBeNull();
  });

  it("fires onSwitchSide when the 발바꿈 button is pressed", () => {
    const onSwitchSide = vi.fn();
    render(<MobileControlsOverlay {...baseProps} onSwitchSide={onSwitchSide} />);
    const button = screen.getByTestId("mobile-switch-side-button");
    fireEvent.mouseDown(button);
    expect(onSwitchSide).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-label")).toContain("Switch Lead Foot");
  });

  it("does not fire onSwitchSide while disabled", () => {
    const onSwitchSide = vi.fn();
    render(
      <MobileControlsOverlay {...baseProps} onSwitchSide={onSwitchSide} disabled />,
    );
    fireEvent.mouseDown(screen.getByTestId("mobile-switch-side-button"));
    expect(onSwitchSide).not.toHaveBeenCalled();
  });

  it("keeps the legacy floating column layout for non-embedded callers", () => {
    render(
      <MobileControlsOverlay
        {...baseProps}
        viewportWidth={667}
        viewportHeight={375}
      />,
    );

    expect(screen.getByTestId("mobile-controls-overlay")).toHaveStyle({
      position: "absolute",
    });
    expect(screen.getByTestId("mobile-action-buttons")).toHaveStyle({
      flexDirection: "column",
    });
    expect(screen.getByTestId("mobile-dpad-up").style.left).toContain("calc(50%");
  });

  it("supports embedded movement-only controls without rendering action buttons", () => {
    render(
      <MobileControlsOverlay
        {...baseProps}
        embedded
        variant="movement"
        viewportWidth={667}
        viewportHeight={375}
      />,
    );

    expect(screen.getByTestId("mobile-controls-movement")).toHaveStyle({
      position: "relative",
    });
    expect(screen.queryByTestId("mobile-attack-button")).toBeNull();
    // Sector indicators are visual only (landscape 667×375 → 46px)…
    expect(screen.getByTestId("mobile-dpad-up").style.width).toBe("46px");
    // …and there are no per-direction buttons to tab through or mis-tap.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("slides between directions without lifting the thumb", () => {
    const onMove = vi.fn();
    render(
      <MobileControlsOverlay
        {...baseProps}
        onMove={onMove}
        embedded
        variant="movement"
        viewportWidth={667}
        viewportHeight={375}
      />,
    );
    const pad = screen.getByTestId("mobile-dpad");

    // Touch down at the top of the pad (centre 100,100): straight up.
    fireEvent.pointerDown(pad, { pointerId: 7, clientX: 100, clientY: 5 });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");
    expect(pad.getAttribute("data-active-direction")).toBe("up");

    // Drag to the right edge: direction transitions in one press.
    fireEvent.pointerMove(pad, { pointerId: 7, clientX: 195, clientY: 100 });
    expect(onMove).toHaveBeenLastCalledWith("right", "start");
    expect(onMove).not.toHaveBeenCalledWith(null, "end");

    // Drag back into the centre deadzone: intentional stop, no lift needed.
    fireEvent.pointerMove(pad, { pointerId: 7, clientX: 102, clientY: 102 });
    expect(onMove).toHaveBeenLastCalledWith(null, "end");

    // Releasing after an explicit stop must not emit a second end.
    onMove.mockClear();
    fireEvent.pointerUp(pad, { pointerId: 7, clientX: 102, clientY: 102 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it("ignores a second pointer landing on the pad", () => {
    const onMove = vi.fn();
    render(<MobileControlsOverlay {...baseProps} onMove={onMove} />);
    const pad = screen.getByTestId("mobile-dpad");

    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 5 });
    onMove.mockClear();
    fireEvent.pointerDown(pad, { pointerId: 2, clientX: 5, clientY: 100 });
    fireEvent.pointerMove(pad, { pointerId: 2, clientX: 5, clientY: 100 });
    expect(onMove).not.toHaveBeenCalled();

    // The owning pointer still controls the pad.
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 195, clientY: 100 });
    expect(onMove).toHaveBeenLastCalledWith("right", "start");
  });

  it("supports mouse fallback presses when Pointer Events are absent", () => {
    const onMove = vi.fn();
    render(<MobileControlsOverlay {...baseProps} onMove={onMove} />);
    const pad = screen.getByTestId("mobile-dpad");

    fireEvent.mouseDown(pad, { clientX: 100, clientY: 0 });
    expect(onMove).toHaveBeenCalledWith("up", "start");
    fireEvent.mouseUp(pad, { clientX: 100, clientY: 0 });
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("drives the pad with arrow keys, combining held keys into diagonals", () => {
    const onMove = vi.fn();
    render(<MobileControlsOverlay {...baseProps} onMove={onMove} />);
    const pad = screen.getByTestId("mobile-dpad");

    fireEvent.keyDown(pad, { key: "ArrowUp" });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");
    fireEvent.keyDown(pad, { key: "ArrowRight" });
    expect(onMove).toHaveBeenLastCalledWith("up-right", "start");
    fireEvent.keyUp(pad, { key: "ArrowUp" });
    expect(onMove).toHaveBeenLastCalledWith("right", "start");
    fireEvent.keyUp(pad, { key: "ArrowRight" });
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("highlights the active sector indicator while sliding", () => {
    render(
      <MobileControlsOverlay
        {...baseProps}
        embedded
        variant="movement"
        viewportWidth={667}
        viewportHeight={375}
      />,
    );
    fireEvent.pointerDown(screen.getByTestId("mobile-dpad"), {
      pointerId: 3,
      clientX: 100,
      clientY: 5,
    });
    expect(screen.getByTestId("mobile-dpad-up")).toHaveStyle({
      transform: "scale(1.12)",
    });
    expect(screen.getByTestId("mobile-dpad-right")).toHaveStyle({
      transform: "scale(1)",
    });
  });

  it("releases a held block when controls become disabled", () => {
    const onBlock = vi.fn();
    const { rerender } = render(
      <MobileControlsOverlay {...baseProps} onBlock={onBlock} />,
    );
    fireEvent.mouseDown(screen.getByTestId("mobile-block-button"));
    expect(onBlock).toHaveBeenLastCalledWith("start");

    rerender(
      <MobileControlsOverlay {...baseProps} onBlock={onBlock} disabled />,
    );

    expect(onBlock).toHaveBeenLastCalledWith("end");
    expect(onBlock).toHaveBeenCalledTimes(2);
  });

  it("releases a held direction when controls become disabled", () => {
    const onMove = vi.fn();
    const { rerender } = render(
      <MobileControlsOverlay {...baseProps} onMove={onMove} />,
    );
    fireEvent.pointerDown(screen.getByTestId("mobile-dpad"), {
      pointerId: 9,
      clientX: 100,
      clientY: 5,
    });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");

    rerender(<MobileControlsOverlay {...baseProps} onMove={onMove} disabled />);

    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });
});
