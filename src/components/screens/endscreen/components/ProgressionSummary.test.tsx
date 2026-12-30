import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PlayerArchetype } from "@/types/common";
import { applyMatchToProfile, createEmptyProfile } from "@/systems/progression/store";
import type { ProgressionProfile } from "@/systems/progression/types";
import { ProgressionSummary } from "./ProgressionSummaryOverlayHtml";

function profileWithFights(count: number): ProgressionProfile {
  let profile = createEmptyProfile();
  for (let i = 0; i < count; i++) {
    profile = applyMatchToProfile(
      profile,
      {
        playerWon: true,
        playerRounds: 2,
        opponentRounds: 0,
        durationSeconds: 70,
        score: 85,
        rating: "A",
        damageDealt: 160,
        damageTaken: 35,
        playerArchetype: PlayerArchetype.MUSA,
        opponentArchetype: PlayerArchetype.AMSALJA,
        difficulty: 3,
      },
      1_000 + i,
    ).profile;
  }
  return profile;
}

afterEach(() => {
  cleanup();
});

describe("ProgressionSummary", () => {
  it("renders the current level and XP earned", () => {
    render(
      <ProgressionSummary
        profile={createEmptyProfile()}
        xpEarned={120}
        isMobile={false}
        isTablet={false}
      />,
    );

    expect(screen.getByTestId("progression-summary")).toBeTruthy();
    expect(screen.getByText(/레벨 1 \| Level 1/)).toBeTruthy();
    expect(screen.getByTestId("progression-xp-earned").textContent).toBe(
      "+120 XP",
    );
  });

  it("hides the level-up callout when the player did not level", () => {
    render(
      <ProgressionSummary
        profile={createEmptyProfile()}
        xpEarned={40}
        leveledUp={false}
        isMobile={false}
        isTablet={false}
      />,
    );

    expect(screen.queryByTestId("progression-level-up")).toBeNull();
  });

  it("shows the level-up callout when the player levelled", () => {
    render(
      <ProgressionSummary
        profile={profileWithFights(4)}
        xpEarned={220}
        leveledUp={true}
        isMobile={false}
        isTablet={false}
      />,
    );

    expect(screen.getByTestId("progression-level-up").textContent).toContain(
      "레벨 업! | Level Up!",
    );
  });

  it("reflects the profile level and XP bar width", () => {
    const profile = profileWithFights(5);
    render(
      <ProgressionSummary
        profile={profile}
        xpEarned={100}
        isMobile={false}
        isTablet={false}
      />,
    );

    const bar = screen.getByTestId("progression-xp-bar");
    expect(bar.style.width).toMatch(/^\d+(\.\d+)?%$/);
  });

  it("renders a mobile variant", () => {
    render(
      <ProgressionSummary
        profile={createEmptyProfile()}
        xpEarned={0}
        isMobile={true}
        isTablet={false}
      />,
    );

    expect(screen.getByTestId("progression-xp-earned").textContent).toBe(
      "+0 XP",
    );
  });
});
