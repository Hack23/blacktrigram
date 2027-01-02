/**
 * Tests for ArchetypeDisplayOverlayHtml (previously had no test file; it
 * was only exercised indirectly through EnhancedArchetypeDisplay's
 * compact view, leaving navigation/image-error handlers uncovered).
 *
 * @module screens/intro/components/ArchetypeDisplayOverlayHtml.test
 * @category Tests
 * @korean 아르케타입표시테스트
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FALLBACK_ARCHETYPE_IMAGE,
  KOREAN_COLORS,
} from "../../../../types/constants";
import {
  ArchetypeDisplayOverlayHtml,
  type ArchetypeDataShape,
} from "./ArchetypeDisplayOverlayHtml";

const ARCHETYPES: ArchetypeDataShape[] = [
  {
    id: "musa",
    korean: "무사",
    english: "Warrior",
    description: "Path of the traditional warrior",
    color: KOREAN_COLORS.TRIGRAM_GEON_PRIMARY,
    textureKey: "musa",
    stats: { attackPower: 85, defense: 90, speed: 70, technique: 80 },
    philosophy: { korean: "명예와 정의의 길", english: "The way of honor and justice" },
  },
  {
    id: "amsalja",
    korean: "암살자",
    english: "Assassin",
    description: "Efficiency from the shadows",
    color: KOREAN_COLORS.TRIGRAM_SON_PRIMARY,
    textureKey: "amsalja",
    stats: { attackPower: 95, defense: 60, speed: 95, technique: 90 },
    philosophy: { korean: "침묵과 정확성의 도", english: "The way of silence and precision" },
  },
];

function renderDisplay(
  overrides: Partial<React.ComponentProps<typeof ArchetypeDisplayOverlayHtml>> = {},
) {
  const onArchetypeChange = vi.fn();
  const onPlaySFX = vi.fn();
  const utils = render(
    <ArchetypeDisplayOverlayHtml
      archetypes={ARCHETYPES}
      selectedIndex={0}
      onArchetypeChange={onArchetypeChange}
      onPlaySFX={onPlaySFX}
      width={800}
      height={300}
      {...overrides}
    />,
  );
  return { ...utils, onArchetypeChange, onPlaySFX };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ArchetypeDisplayOverlayHtml rendering", () => {
  it("renders the selected archetype's title, counter, philosophy, image, and stats", () => {
    renderDisplay();
    expect(screen.getByTestId("archetype-display-container")).toBeInTheDocument();
    expect(screen.getByTestId("archetype-title")).toHaveTextContent("무사 | Warrior");
    expect(screen.getByTestId("archetype-counter")).toHaveTextContent("1 / 2");
    expect(screen.getByTestId("archetype-philosophy")).toHaveTextContent(
      "명예와 정의의 길 | The way of honor and justice",
    );

    const image = screen.getByTestId("archetype-image") as HTMLImageElement;
    expect(image.src).toContain("/assets/visual/archetypes/musa.png");
    expect(image.alt).toBe("무사 - Warrior");

    expect(screen.getByTestId("combat-stats")).toHaveTextContent("전투 능력치 | Combat Stats");
    expect(screen.getByTestId("stat-bar-공격")).toBeInTheDocument();
    expect(screen.getByTestId("stat-bar-방어")).toBeInTheDocument();
    expect(screen.getAllByTestId("stat-value")).toHaveLength(4);
    expect(screen.getAllByTestId("stat-value")[0]).toHaveTextContent("85");
  });

  it("updates title, counter, and image when the selection changes", () => {
    const { rerender, onArchetypeChange, onPlaySFX } = renderDisplay();
    rerender(
      <ArchetypeDisplayOverlayHtml
        archetypes={ARCHETYPES}
        selectedIndex={1}
        onArchetypeChange={onArchetypeChange}
        onPlaySFX={onPlaySFX}
        width={800}
        height={300}
      />,
    );
    expect(screen.getByTestId("archetype-title")).toHaveTextContent("암살자 | Assassin");
    expect(screen.getByTestId("archetype-counter")).toHaveTextContent("2 / 2");
    const image = screen.getByTestId("archetype-image") as HTMLImageElement;
    expect(image.src).toContain("/assets/visual/archetypes/amsalja.png");
  });

  it("sizes the portrait across small, medium, and large containers", () => {
    const medium = renderDisplay({ width: 800 });
    expect((screen.getByTestId("archetype-image") as HTMLElement).style.width).toBe("180px");
    expect(screen.getByTestId("archetype-title").style.fontSize).toBe("18px");
    medium.unmount();

    const small = renderDisplay({ width: 375 });
    expect((screen.getByTestId("archetype-image") as HTMLElement).style.width).toBe("140px");
    small.unmount();

    renderDisplay({ width: 1200 });
    expect((screen.getByTestId("archetype-image") as HTMLElement).style.width).toBe("120px");
    expect(screen.getByTestId("archetype-title").style.fontSize).toBe("14px");
  });
});

describe("ArchetypeDisplayOverlayHtml navigation and image interactions", () => {
  it("cycles forward from the image click and the next button, wrapping at the end", () => {
    const { onArchetypeChange, onPlaySFX } = renderDisplay({ selectedIndex: 1 });
    fireEvent.click(screen.getByTestId("archetype-image"));
    expect(onArchetypeChange).toHaveBeenCalledWith(0);
    expect(onPlaySFX).toHaveBeenCalledWith("menu_hover");

    fireEvent.click(screen.getByTestId("next-archetype-button"));
    expect(onArchetypeChange).toHaveBeenCalledTimes(2);
    expect(onArchetypeChange).toHaveBeenLastCalledWith(0);
  });

  it("cycles backward with the previous button, wrapping from the first archetype", () => {
    const { onArchetypeChange, onPlaySFX } = renderDisplay({ selectedIndex: 0 });
    fireEvent.click(screen.getByTestId("prev-archetype-button"));
    expect(onArchetypeChange).toHaveBeenCalledWith(1);
    expect(onPlaySFX).toHaveBeenCalledWith("menu_hover");
  });

  it("advances on Enter/Space keydown on the image but ignores other keys", () => {
    const { onArchetypeChange } = renderDisplay({ selectedIndex: 0 });
    const image = screen.getByTestId("archetype-image");
    fireEvent.keyDown(image, { key: "a" });
    expect(onArchetypeChange).not.toHaveBeenCalled();

    fireEvent.keyDown(image, { key: "Enter" });
    expect(onArchetypeChange).toHaveBeenCalledWith(1);

    fireEvent.keyDown(image, { key: " " });
    expect(onArchetypeChange).toHaveBeenCalledTimes(2);
  });

  it("falls back to the logo image on load error and does not loop", () => {
    renderDisplay();
    const image = screen.getByTestId("archetype-image") as HTMLImageElement;
    fireEvent.error(image);
    expect(image.src).toContain(FALLBACK_ARCHETYPE_IMAGE);
    expect(image.alt).toBe("무사 (image unavailable)");

    // A second error (fallback also missing) must not reassign or loop.
    expect(() => fireEvent.error(image)).not.toThrow();
    expect(image.src).toContain(FALLBACK_ARCHETYPE_IMAGE);
  });

  it("highlights navigation buttons on focus and clears on blur", () => {
    renderDisplay();
    const prev = screen.getByTestId("prev-archetype-button");
    fireEvent.focus(prev);
    expect(prev.style.outline).toContain("3px solid");
    fireEvent.blur(prev);
    // jsdom serializes the cleared shorthand oddly; outlineStyle is stable.
    expect(prev.style.outlineStyle).toBe("none");

    const next = screen.getByTestId("next-archetype-button");
    fireEvent.focus(next);
    expect(next.style.outline).toContain("3px solid");
    fireEvent.blur(next);
    expect(next.style.outlineStyle).toBe("none");
  });
});
