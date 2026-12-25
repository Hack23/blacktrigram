import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StanceWheelPure } from "./StanceWheelPure";

function renderStanceWheel({
  embedded = true,
  expanded = true,
  disabled = false,
}: {
  embedded?: boolean;
  expanded?: boolean;
  disabled?: boolean;
} = {}) {
  const onStanceChange = vi.fn();
  const onToggle = vi.fn();
  render(
    <StanceWheelPure
      currentStance={0}
      onStanceChange={onStanceChange}
      expanded={expanded}
      onToggle={onToggle}
      disabled={disabled}
      embedded={embedded}
      viewportWidth={667}
      viewportHeight={375}
    />,
  );
  return { onStanceChange, onToggle };
}

describe("StanceWheelPure responsive layouts", () => {
  it("uses a compact non-overlapping grid for the embedded selector", () => {
    renderStanceWheel();

    const root = screen.getByTestId("stance-wheel-pure-expanded");
    expect(root).toHaveStyle({
      position: "relative",
      width: "188px",
      height: "92px",
    });
    const buttons = screen.getAllByRole("radio");
    expect(buttons).toHaveLength(8);
    for (const button of buttons) {
      expect(button).toHaveStyle({
        position: "relative",
        width: "44px",
        height: "44px",
        minWidth: "44px",
        minHeight: "44px",
      });
      expect(button).toHaveAttribute("data-touch-control", "true");
    }
    expect(screen.getByTestId("stance-wheel-pure-close")).toBeInTheDocument();
  });

  it("keeps stance selection and the current-stance close affordance", () => {
    const { onStanceChange, onToggle } = renderStanceWheel();

    fireEvent.mouseDown(screen.getByTestId("stance-button-pure-1"));
    expect(onStanceChange).toHaveBeenCalledWith(1);
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByTestId("stance-wheel-pure-close"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("does not activate embedded stance controls while disabled", () => {
    const { onStanceChange, onToggle } = renderStanceWheel({ disabled: true });

    fireEvent.mouseDown(screen.getByTestId("stance-button-pure-1"));
    expect(onStanceChange).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("retains the circular floating layout for non-embedded callers", () => {
    renderStanceWheel({ embedded: false });

    const root = screen.getByTestId("stance-wheel-pure-expanded");
    expect(root).toHaveStyle({ position: "absolute" });
    expect(root.firstElementChild).toHaveStyle({
      width: "200px",
      height: "200px",
    });
    for (const button of screen.getAllByRole("radio")) {
      expect(button).toHaveStyle({ position: "absolute", width: "50px" });
    }
  });

  it("retains the floating collapsed toggle size for training callers", () => {
    renderStanceWheel({ embedded: false, expanded: false });

    expect(screen.getByTestId("stance-wheel-pure-toggle")).toHaveStyle({
      width: "60px",
      height: "60px",
    });
  });
});
