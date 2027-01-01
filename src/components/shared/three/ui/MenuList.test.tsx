/**
 * Tests for MenuList component
 *
 * Behavioral rendering tests including the keyboard navigation that the
 * component documents but previously did not implement.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

import {
  getFirstEnabledIndex,
  getNextEnabledIndex,
  MenuList,
  sanitizeMenuWidth,
} from "./MenuList";
import type { MenuItem } from "./MenuList";

const items: MenuItem[] = [
  { id: "combat", korean: "대전", english: "Combat" },
  { id: "training", korean: "훈련", english: "Training", disabled: true },
  { id: "controls", korean: "조작", english: "Controls" },
];

afterEach(() => cleanup());

describe("MenuList navigation helpers (pure)", () => {
  it("steps through enabled items wrapping at both ends", () => {
    expect(getNextEnabledIndex(items, 0, 1)).toBe(2); // skips disabled(1)
    expect(getNextEnabledIndex(items, 2, 1)).toBe(0); // wraps
    expect(getNextEnabledIndex(items, 0, -1)).toBe(2); // wraps backwards
    expect(getNextEnabledIndex(items, 2, -1)).toBe(0);
  });

  it("starts at first/last enabled from an invalid current index", () => {
    expect(getNextEnabledIndex(items, -1, 1)).toBe(0);
    expect(getNextEnabledIndex(items, -1, -1)).toBe(2);
    expect(getNextEnabledIndex(items, 1, 1)).toBe(0); // current is disabled
    expect(getNextEnabledIndex(items, 99, -1)).toBe(2);
  });

  it("returns -1 when nothing is selectable", () => {
    const allDisabled: MenuItem[] = [
      { id: "a", korean: "가", english: "A", disabled: true },
    ];
    expect(getNextEnabledIndex(allDisabled, 0, 1)).toBe(-1);
    expect(getNextEnabledIndex([], 0, 1)).toBe(-1);
    expect(getFirstEnabledIndex(allDisabled)).toBe(-1);
    expect(getFirstEnabledIndex(items)).toBe(0);
    expect(
      getFirstEnabledIndex([
        { id: "a", korean: "가", english: "A", disabled: true },
        { id: "b", korean: "나", english: "B" },
      ]),
    ).toBe(1);
  });

  it("sanitizes menu width", () => {
    expect(sanitizeMenuWidth()).toBe(300);
    expect(sanitizeMenuWidth(0)).toBe(300);
    expect(sanitizeMenuWidth(Number.NaN)).toBe(300);
    expect(sanitizeMenuWidth(240)).toBe(240);
  });
});

describe("MenuList (behavioral)", () => {
  it("renders bilingual items with selected/disabled semantics", () => {
    render(<MenuList items={items} onSelect={vi.fn()} selectedId="combat" />);
    expect(screen.getByTestId("menu-list")).toBeInTheDocument();
    expect(screen.getByTestId("menu-item-combat")).toHaveTextContent("대전");
    expect(screen.getByTestId("menu-item-combat")).toHaveTextContent("Combat");
    expect(screen.getByTestId("menu-item-combat")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("menu-item-controls")).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByTestId("menu-item-training")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByTestId("menu-item-training").style.opacity).toBe("0.4");
  });

  it("selects enabled items on click and ignores disabled ones", () => {
    const onSelect = vi.fn();
    render(<MenuList items={items} onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId("menu-item-controls"));
    expect(onSelect).toHaveBeenCalledWith("controls");

    fireEvent.click(screen.getByTestId("menu-item-training"));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("supports ArrowDown/ArrowUp keyboard navigation skipping disabled items", () => {
    const onSelect = vi.fn();
    render(<MenuList items={items} onSelect={onSelect} selectedId="combat" />);

    const combat = screen.getByTestId("menu-item-combat");
    expect(document.activeElement).toBe(combat); // focused on mount (selected)

    fireEvent.keyDown(combat, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByTestId("menu-item-controls"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(combat); // wrapped

    fireEvent.keyDown(combat, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByTestId("menu-item-controls"));
  });

  it("selects the keyboard-focused item with Enter and Space", () => {
    const onSelect = vi.fn();
    render(<MenuList items={items} onSelect={onSelect} selectedId="combat" />);
    const combat = screen.getByTestId("menu-item-combat");

    fireEvent.keyDown(combat, { key: "ArrowDown" });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith("controls");

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: " " });
    expect(onSelect).toHaveBeenLastCalledWith("controls");
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("roving tabindex: only the focused enabled item is tabbable", () => {
    render(<MenuList items={items} onSelect={vi.fn()} selectedId="controls" />);
    expect(screen.getByTestId("menu-item-controls").tabIndex).toBe(0);
    expect(screen.getByTestId("menu-item-combat").tabIndex).toBe(-1);
    expect(screen.getByTestId("menu-item-training").tabIndex).toBe(-1);
  });

  it("renders an empty listbox for no items without crashing on keys", () => {
    const onSelect = vi.fn();
    render(<MenuList items={[]} onSelect={onSelect} />);
    const list = screen.getByTestId("menu-list");
    expect(list).toBeInTheDocument();
    expect(() => fireEvent.keyDown(list, { key: "ArrowDown" })).not.toThrow();
    expect(() => fireEvent.keyDown(list, { key: "Enter" })).not.toThrow();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("applies custom width/testId", () => {
    render(
      <MenuList items={items} onSelect={vi.fn()} width={420} testId="main-menu" />,
    );
    expect(screen.getByTestId("main-menu").style.width).toBe("420px");
  });

  it("shows hover emphasis transform for enabled hovered items", () => {
    render(<MenuList items={items} onSelect={vi.fn()} />);
    const combat = screen.getByTestId("menu-item-combat");
    fireEvent.mouseEnter(combat);
    expect(combat.style.transform).toBe("translateX(4px)");

    const training = screen.getByTestId("menu-item-training");
    fireEvent.mouseEnter(training);
    expect(training.style.transform).toBe("translateX(0px)"); // disabled: no lift
  });
});
