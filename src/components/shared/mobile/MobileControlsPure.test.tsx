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
});
