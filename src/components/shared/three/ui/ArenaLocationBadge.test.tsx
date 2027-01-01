import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { ArenaLocationBadge } from "./ArenaLocationBadge";

describe("ArenaLocationBadge", () => {
  it("shows the active dojang, discipline and stance bilingually", () => {
    render(
      <ArenaLocationBadge
        archetype={PlayerArchetype.HACKER}
        discipline="training"
        stance={TrigramStance.GEON}
      />,
    );

    const badge = screen.getByTestId("arena-location-badge");
    expect(badge).toHaveAttribute("data-archetype", PlayerArchetype.HACKER);
    expect(badge).toHaveAttribute("data-discipline", "training");
    expect(badge).toHaveAttribute("data-stance", TrigramStance.GEON);
    expect(badge).toHaveTextContent("복층 해커 펜트하우스");
    expect(badge).toHaveTextContent("Cyberpunk Hacker Penthouse");
    expect(badge).toHaveTextContent("수련 / Training");
    expect(badge).toHaveTextContent(" Heaven");
    expect(badge).toHaveTextContent("해킹 / Cyber Breach");
  });

  it("keeps a useful accessible label in compact mode", () => {
    render(
      <ArenaLocationBadge
        archetype={PlayerArchetype.MUSA}
        stance={TrigramStance.GAM}
        compact
      />,
    );

    const badge = screen.getByTestId("arena-location-badge");
    expect(badge).toHaveAttribute(
      "aria-label",
      expect.stringContaining("Moonlit Palace Roof"),
    );
    expect(badge).toHaveAttribute("aria-label", expect.stringContaining("Water"));
    expect(badge).not.toHaveTextContent("Way of Honor");
  });

  it("uses the default rooftop when no archetype is supplied", () => {
    render(<ArenaLocationBadge />);
    expect(screen.getByTestId("arena-location-badge")).toHaveAttribute(
      "data-archetype",
      PlayerArchetype.AMSALJA,
    );
  });
});
