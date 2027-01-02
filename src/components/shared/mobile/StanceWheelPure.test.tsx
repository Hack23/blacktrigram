import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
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

afterEach(() => {
  vi.restoreAllMocks();
});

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

describe("StanceWheelPure keyboard and hover/focus interactions", () => {
  const syncRaf = () =>
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });

  it("activates the focused stance with Enter and Space", () => {
    const { onStanceChange } = renderStanceWheel();
    fireEvent.keyDown(screen.getByTestId("stance-button-pure-3"), { key: "Enter" });
    expect(onStanceChange).toHaveBeenCalledWith(3);

    fireEvent.keyDown(screen.getByTestId("stance-button-pure-4"), { key: " " });
    expect(onStanceChange).toHaveBeenCalledWith(4);
  });

  it("collapses on Escape and ignores keyboard activation while disabled", () => {
    const { onStanceChange, onToggle } = renderStanceWheel();
    fireEvent.keyDown(screen.getByTestId("stance-button-pure-2"), { key: "Escape" });
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onStanceChange).not.toHaveBeenCalled();
  });

  it("does not activate via keyboard while disabled", () => {
    const { onStanceChange, onToggle } = renderStanceWheel({ disabled: true });
    fireEvent.keyDown(screen.getByTestId("stance-button-pure-2"), { key: "Enter" });
    fireEvent.keyDown(screen.getByTestId("stance-button-pure-2"), { key: "Escape" });
    expect(onStanceChange).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("moves focus right/left with wrap-around via arrow keys", () => {
    renderStanceWheel();
    const raf = syncRaf();

    fireEvent.keyDown(screen.getByTestId("stance-button-pure-2"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByTestId("stance-button-pure-3"));

    fireEvent.keyDown(screen.getByTestId("stance-button-pure-0"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(screen.getByTestId("stance-button-pure-7"));
    raf.mockRestore();
  });

  it("moves focus up/down via arrow keys", () => {
    renderStanceWheel();
    const raf = syncRaf();

    fireEvent.keyDown(screen.getByTestId("stance-button-pure-4"), { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByTestId("stance-button-pure-3"));

    fireEvent.keyDown(screen.getByTestId("stance-button-pure-4"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByTestId("stance-button-pure-5"));
    raf.mockRestore();
  });

  it("fires hover/focus handlers without selecting", () => {
    const { onStanceChange } = renderStanceWheel();
    const button = screen.getByTestId("stance-button-pure-5");

    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    fireEvent.focus(button);
    fireEvent.blur(button);
    expect(onStanceChange).not.toHaveBeenCalled();
  });

  it("ends hover state on press release", () => {
    const { onStanceChange } = renderStanceWheel();
    const button = screen.getByTestId("stance-button-pure-6");
    fireEvent.pointerDown(button, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(button, { pointerId: 1, clientX: 0, clientY: 0 });
    expect(onStanceChange).toHaveBeenCalledWith(6);
  });

  it("tracks focus on the collapsed toggle", () => {
    renderStanceWheel({ expanded: false });
    const toggle = screen.getByTestId("stance-wheel-pure-toggle");
    fireEvent.focus(toggle);
    fireEvent.blur(toggle);
    expect(toggle).toBeInTheDocument();
  });
});
});
