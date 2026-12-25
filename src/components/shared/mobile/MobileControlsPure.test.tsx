/**
 * Tests for MobileControlsOverlay (pure-DOM mobile controls).
 * Covers the lead-foot switch (발바꿈) button wiring used by both screens.
 *
 * @module shared/mobile/MobileControlsPure.test
 * @category Testing
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileControlsOverlay } from "./MobileControlsPure";

const baseProps = {
  onMove: vi.fn(),
  onAttack: vi.fn(),
  onBlock: vi.fn(),
};

describe("MobileControlsOverlay", () => {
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
    expect(screen.getByTestId("mobile-dpad-up").style.width).toBe("44px");
  });

  it("does not scale active grid directions into adjacent targets", () => {
    render(
      <MobileControlsOverlay
        {...baseProps}
        embedded
        variant="movement"
        viewportWidth={667}
        viewportHeight={375}
      />,
    );
    const button = screen.getByTestId("mobile-dpad-up");
    fireEvent.mouseDown(button);
    expect(button).toHaveStyle({ transform: "scale(1)" });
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
    fireEvent.mouseDown(screen.getByTestId("mobile-dpad-up"));
    expect(onMove).toHaveBeenLastCalledWith("up", "start");

    rerender(<MobileControlsOverlay {...baseProps} onMove={onMove} disabled />);

    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });
});
