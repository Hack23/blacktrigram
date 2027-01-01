/**
 * Tests for ArchetypeCard (three/ui) component
 *
 * Behavioral rendering tests (drei Html passthrough). Previous version
 * never rendered the component.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

import { PLAYER_ARCHETYPES_DATA } from "../../../../systems/types";
import { PlayerArchetype } from "../../../../types/common";
import { ArchetypeCard, sanitizeCardWidth } from "./ArchetypeCard";

afterEach(() => cleanup());

describe("sanitizeCardWidth (pure)", () => {
  it("falls back to 320 for invalid widths", () => {
    expect(sanitizeCardWidth()).toBe(320);
    expect(sanitizeCardWidth(0)).toBe(320);
    expect(sanitizeCardWidth(-50)).toBe(320);
    expect(sanitizeCardWidth(Number.NaN)).toBe(320);
    expect(sanitizeCardWidth(280)).toBe(280);
  });
});

describe("ArchetypeCard (behavioral)", () => {
  it("renders name, description and stats for every archetype", () => {
    for (const archetype of Object.values(PlayerArchetype)) {
      const data = PLAYER_ARCHETYPES_DATA[archetype];
      const { unmount } = render(<ArchetypeCard archetype={archetype} />);
      const card = screen.getByTestId(`archetype-card-${archetype}`);
      expect(card).toHaveTextContent(data.name.korean);
      expect(card).toHaveTextContent(data.name.english);
      expect(card).toHaveTextContent(data.description.korean);
      expect(card).toHaveTextContent(String(data.stats.attackPower));
      expect(card).toHaveTextContent(String(data.stats.defense));
      expect(card).toHaveTextContent(String(data.stats.speed));
      expect(card).toHaveTextContent(String(data.baseKi));
      unmount();
    }
  });

  it("calls onSelect with the archetype on click", () => {
    const onSelect = vi.fn();
    render(
      <ArchetypeCard archetype={PlayerArchetype.HACKER} onSelect={onSelect} />,
    );
    fireEvent.click(screen.getByTestId(`archetype-card-${PlayerArchetype.HACKER}`));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(PlayerArchetype.HACKER);
  });

  it("is inert without onSelect (default cursor, click is a no-op)", () => {
    render(<ArchetypeCard archetype={PlayerArchetype.MUSA} />);
    const card = screen.getByTestId(`archetype-card-${PlayerArchetype.MUSA}`);
    expect(card.style.cursor).toBe("default");
    expect(() => fireEvent.click(card)).not.toThrow();
  });

  it("uses pointer cursor and lift transform on hover when selectable", () => {
    render(
      <ArchetypeCard archetype={PlayerArchetype.MUSA} onSelect={vi.fn()} />,
    );
    const card = screen.getByTestId(`archetype-card-${PlayerArchetype.MUSA}`);
    expect(card.style.cursor).toBe("pointer");
    fireEvent.mouseEnter(card);
    expect(card.style.transform).toBe("translateY(-4px)");
    fireEvent.mouseLeave(card);
    expect(card.style.transform).toBe("translateY(0px)");
  });

  it("hides the stats grid when showStats is false", () => {
    render(
      <ArchetypeCard archetype={PlayerArchetype.MUSA} showStats={false} />,
    );
    const card = screen.getByTestId(`archetype-card-${PlayerArchetype.MUSA}`);
    expect(card).not.toHaveTextContent("공격 | Attack");
    expect(card).toHaveTextContent("무사");
  });

  it("applies custom width and testId; invalid width falls back to 320px", () => {
    const { rerender } = render(
      <ArchetypeCard archetype={PlayerArchetype.MUSA} width={480} testId="my-card" />,
    );
    expect(screen.getByTestId("my-card").style.width).toBe("480px");

    rerender(
      <ArchetypeCard archetype={PlayerArchetype.MUSA} width={Number.NaN} testId="my-card" />,
    );
    expect(screen.getByTestId("my-card").style.width).toBe("320px");
  });

  it("renders nothing (with a dev warning) for an unknown archetype", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <ArchetypeCard archetype={"wizard" as PlayerArchetype} />,
    );
    expect(container.querySelector("[data-testid^='archetype-card']")).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("wizard"));
    warn.mockRestore();
  });

  it("distinguishes selected styling from default", () => {
    const { rerender } = render(<ArchetypeCard archetype={PlayerArchetype.MUSA} />);
    const card = screen.getByTestId(`archetype-card-${PlayerArchetype.MUSA}`);
    const defaultBorder = card.style.border;
    rerender(<ArchetypeCard archetype={PlayerArchetype.MUSA} isSelected />);
    expect(card.style.border).not.toBe(defaultBorder);
  });
});
