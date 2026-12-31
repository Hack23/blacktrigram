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
      width: "210px",
      height: "102px",
    });
    const buttons = screen.getAllByRole("radio");
    expect(buttons).toHaveLength(8);
    for (const button of buttons) {
      expect(button).toHaveStyle({
        position: "relative",
        width: "48px",
        height: "48px",
        minWidth: "48px",
        minHeight: "48px",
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
      width: "224px",
      height: "224px",
    });
    for (const button of screen.getAllByRole("radio")) {
      expect(button).toHaveStyle({ position: "absolute", width: "56px" });
    }
  });

  it("retains the floating collapsed toggle size for training callers", () => {
    renderStanceWheel({ embedded: false, expanded: false });

    expect(screen.getByTestId("stance-wheel-pure-toggle")).toHaveStyle({
      width: "64px",
      height: "64px",
    });
  });
});

describe("StanceWheelPure floating interactions", () => {
  it("selects a stance on pointer press and keeps the current stance checked", () => {
    const onStanceChange = vi.fn();
    render(
      <StanceWheelPure
        currentStance={2}
        onStanceChange={onStanceChange}
        expanded
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByTestId("stance-button-pure-2")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.pointerDown(screen.getByTestId("stance-button-pure-5"), {
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    });
    expect(onStanceChange).toHaveBeenCalledWith(5);
  });

  it("toggles the collapsed wheel once per press (no synthesised-mouse double fire)", () => {
    const onToggle = vi.fn();
    render(
      <StanceWheelPure
        currentStance={0}
        onStanceChange={vi.fn()}
        expanded={false}
        onToggle={onToggle}
      />,
    );

    const toggle = screen.getByTestId("stance-wheel-pure-toggle");
    fireEvent.pointerDown(toggle, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.mouseDown(toggle, { clientX: 0, clientY: 0 });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("collapses instead of re-selecting when the current stance is pressed", () => {
    const onStanceChange = vi.fn();
    const onToggle = vi.fn();
    render(
      <StanceWheelPure
        currentStance={1}
        onStanceChange={onStanceChange}
        expanded
        onToggle={onToggle}
      />,
    );

    fireEvent.mouseDown(screen.getByTestId("stance-button-pure-1"));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onStanceChange).not.toHaveBeenCalled();
  });
});
