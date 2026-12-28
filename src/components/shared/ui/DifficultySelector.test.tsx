import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DifficultyTier } from "../../../systems/ai/AdaptiveDifficulty";
import { DifficultySelector } from "./DifficultySelector";
import { DIFFICULTY_OPTIONS } from "./difficultyOptions";

describe("DifficultySelector", () => {
  it("renders all 5 difficulty tiers with radio semantics", () => {
    render(<DifficultySelector value={DifficultyTier.INTERMEDIATE} onChange={vi.fn()} />);
    expect(screen.getByTestId("difficulty-selector")).toBeInTheDocument();
    for (const option of DIFFICULTY_OPTIONS) {
      const btn = screen.getByTestId(`difficulty-tier-${option.tier}`);
      expect(btn).toBeInTheDocument();
      expect(btn).toHaveAttribute(
        "aria-checked",
        option.tier === DifficultyTier.INTERMEDIATE ? "true" : "false",
      );
    }
  });

  it("invokes onChange with the selected DifficultyTier", () => {
    const onChange = vi.fn();
    render(<DifficultySelector value={DifficultyTier.BEGINNER} onChange={onChange} />);
    fireEvent.click(screen.getByTestId(`difficulty-tier-${DifficultyTier.EXPERT}`));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(DifficultyTier.EXPERT);
  });

  it("supports compact mode with Korean labels", () => {
    render(<DifficultySelector value={DifficultyTier.NOVICE} onChange={vi.fn()} compact />);
    expect(screen.getByTestId(`difficulty-tier-${DifficultyTier.NOVICE}`)).toHaveTextContent("입문");
  });
});
