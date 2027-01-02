/**
 * Tests for MenuSectionOverlayHtml (previously had no test file; the
 * keyboard navigation handler never executed under coverage).
 *
 * @module screens/intro/components/MenuSectionOverlayHtml.test
 * @category Tests
 * @korean 메뉴섹션테스트
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameMode } from "../../../../types/common";
import { MenuSectionOverlayHtml } from "./MenuSectionOverlayHtml";

const MENU_ITEMS = [
  { mode: GameMode.VERSUS, korean: "대결", english: "Versus" },
  { mode: GameMode.TRAINING, korean: "수련", english: "Training" },
  { mode: GameMode.STORY, korean: "이야기", english: "Story" },
];

function renderMenu(
  overrides: Partial<React.ComponentProps<typeof MenuSectionOverlayHtml>> = {},
) {
  const onModeSelect = vi.fn();
  const onSelectedIndexChange = vi.fn();
  const onPlaySFX = vi.fn();
  const utils = render(
    <MenuSectionOverlayHtml
      menuItems={MENU_ITEMS}
      selectedIndex={1}
      onModeSelect={onModeSelect}
      onSelectedIndexChange={onSelectedIndexChange}
      onPlaySFX={onPlaySFX}
      {...overrides}
    />,
  );
  return { ...utils, onModeSelect, onSelectedIndexChange, onPlaySFX };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("MenuSectionOverlayHtml rendering", () => {
  it("renders the bilingual title, navigation hints, and menu buttons", () => {
    renderMenu();
    expect(screen.getByTestId("main-menu-section")).toBeInTheDocument();
    expect(screen.getByTestId("menu-title")).toHaveTextContent("메인 메뉴 | Main Menu");
    expect(screen.getByTestId("menu-navigation-hint-korean")).toHaveTextContent(
      "방향키/마우스로 이동",
    );
    expect(screen.getByTestId("menu-navigation-hint-english")).toHaveTextContent(
      "Arrow keys/mouse to navigate",
    );
    expect(screen.getByTestId(`menu-item-${GameMode.VERSUS}`)).toBeInTheDocument();
    expect(screen.getByTestId(`menu-item-${GameMode.STORY}`)).toBeInTheDocument();
  });

  it("uses desktop padding/title size at width 800 and compact sizing at 375", () => {
    const desktop = renderMenu({ width: 800 });
    expect(screen.getByTestId("main-menu-section").style.padding).toBe("12px");
    expect(screen.getByTestId("menu-title").style.fontSize).toBe("14px");
    desktop.unmount();

    renderMenu({ width: 375 });
    expect(screen.getByTestId("main-menu-section").style.padding).toBe("16px");
    // Mobile title size comes from getMobileKoreanFontSize("SMALL", 375),
    // which is deliberately not the 14px desktop size.
    expect(screen.getByTestId("menu-title").style.fontSize).not.toBe("14px");
    expect(screen.getByTestId("menu-title").style.fontSize).not.toBe("");
  });
});

describe("MenuSectionOverlayHtml keyboard navigation", () => {
  it("moves selection with ArrowDown and plays the hover sound", () => {
    const { onSelectedIndexChange, onPlaySFX } = renderMenu({ selectedIndex: 1 });
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(onSelectedIndexChange).toHaveBeenCalledWith(2);
    expect(onPlaySFX).toHaveBeenCalledWith("menu_hover");
  });

  it("wraps ArrowDown from the last item to the first", () => {
    const { onSelectedIndexChange } = renderMenu({ selectedIndex: 2 });
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(onSelectedIndexChange).toHaveBeenCalledWith(0);
  });

  it("wraps ArrowUp from the first item to the last", () => {
    const { onSelectedIndexChange } = renderMenu({ selectedIndex: 0 });
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(onSelectedIndexChange).toHaveBeenCalledWith(2);
  });

  it("selects the current item on Enter and on Space", () => {
    const { onModeSelect, onPlaySFX } = renderMenu({ selectedIndex: 1 });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onModeSelect).toHaveBeenCalledWith(GameMode.TRAINING);
    expect(onPlaySFX).toHaveBeenCalledWith("menu_select");

    fireEvent.keyDown(window, { key: " " });
    expect(onModeSelect).toHaveBeenCalledTimes(2);
  });

  it("jumps directly to an item with its number key", () => {
    const { onModeSelect, onSelectedIndexChange } = renderMenu({ selectedIndex: 0 });
    fireEvent.keyDown(window, { key: "3" });
    expect(onSelectedIndexChange).toHaveBeenCalledWith(2);
    expect(onModeSelect).toHaveBeenCalledWith(GameMode.STORY);
  });

  it("ignores out-of-range number keys and unrelated keys", () => {
    const { onModeSelect, onSelectedIndexChange } = renderMenu();
    fireEvent.keyDown(window, { key: "9" });
    fireEvent.keyDown(window, { key: "0" });
    fireEvent.keyDown(window, { key: "x" });
    expect(onModeSelect).not.toHaveBeenCalled();
    expect(onSelectedIndexChange).not.toHaveBeenCalled();
  });

  it("still selects with Enter/number keys when onSelectedIndexChange is omitted", () => {
    // Regression: the whole handler used to early-return without the
    // optional index-change callback, killing keyboard selection.
    const onModeSelect = vi.fn();
    renderMenu({ onModeSelect, onSelectedIndexChange: undefined });

    fireEvent.keyDown(window, { key: "Enter" });
    expect(onModeSelect).toHaveBeenCalledWith(GameMode.TRAINING);

    fireEvent.keyDown(window, { key: "1" });
    expect(onModeSelect).toHaveBeenCalledWith(GameMode.VERSUS);

    // Arrows remain inert without an index callback (and must not throw).
    expect(() => fireEvent.keyDown(window, { key: "ArrowDown" })).not.toThrow();
    expect(onModeSelect).toHaveBeenCalledTimes(2);
  });

  it("stops responding after unmount (listener cleanup)", () => {
    const { onModeSelect, onSelectedIndexChange, unmount } = renderMenu();
    unmount();
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(onModeSelect).not.toHaveBeenCalled();
    expect(onSelectedIndexChange).not.toHaveBeenCalled();
  });

  it("tracks window focus/blur without throwing", () => {
    renderMenu();
    expect(() => {
      fireEvent.focusIn(window);
      fireEvent.focusOut(window);
    }).not.toThrow();
  });
});
