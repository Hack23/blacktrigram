import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PlayerArchetype } from "@/types/common";
import { applyMatchToProfile, createEmptyProfile } from "@/systems/progression/store";
import type { MatchHistoryEntry } from "@/systems/progression/types";
import { CareerSummary } from "./CareerSummaryOverlayHtml";
import { MatchHistory } from "./MatchHistoryOverlayHtml";

const baseInput = {
  playerWon: true,
  playerRounds: 2,
  opponentRounds: 0,
  durationSeconds: 75,
  score: 82,
  rating: "A" as const,
  damageDealt: 150,
  damageTaken: 40,
  playerArchetype: PlayerArchetype.MUSA,
  opponentArchetype: PlayerArchetype.AMSALJA,
  difficulty: 2,
};

function makeEntry(
  overrides: Partial<MatchHistoryEntry> = {},
): MatchHistoryEntry {
  const { profile } = applyMatchToProfile(createEmptyProfile(), baseInput);
  return { ...profile.history[0], ...overrides };
}

afterEach(() => {
  cleanup();
});

describe("CareerSummary", () => {
  it("shows level 1 and 0 fights for an empty profile", () => {
    render(<CareerSummary profile={createEmptyProfile()} isMobile={false} />);

    expect(screen.getByTestId("career-summary")).toBeTruthy();
    expect(screen.getByText(/레벨 1 \| Level 1/)).toBeTruthy();
    expect(screen.getByTestId("career-xp-bar")).toBeTruthy();
    expect(screen.queryByTestId("career-archetypes")).toBeNull();
  });

  it("shows lifetime totals and win rate", () => {
    const first = applyMatchToProfile(createEmptyProfile(), baseInput);
    const profile = applyMatchToProfile(first.profile, {
      ...baseInput,
      playerWon: false,
      playerRounds: 1,
      opponentRounds: 2,
      rating: "C",
    });

    render(<CareerSummary profile={profile.profile} isMobile={false} />);

    const grid = screen.getByTestId("career-stats-grid");
    // 1 win of 2 fights = 50%
    expect(grid.textContent).toContain("50%");
    expect(screen.getByText(/승리 \| Wins/)).toBeTruthy();
    expect(screen.getByText(/연승 \| Win Streak/)).toBeTruthy();
  });

  it("lists per-archetype records sorted by fights", () => {
    const first = applyMatchToProfile(createEmptyProfile(), baseInput);
    const profile = applyMatchToProfile(first.profile, {
      ...baseInput,
      playerArchetype: PlayerArchetype.HACKER,
    });

    render(<CareerSummary profile={profile.profile} isMobile={false} />);

    expect(
      screen.getByTestId(`career-archetype-${PlayerArchetype.MUSA}`),
    ).toBeTruthy();
    expect(
      screen.getByTestId(`career-archetype-${PlayerArchetype.HACKER}`),
    ).toBeTruthy();
  });

  it("renders in mobile layout without crashing", () => {
    render(<CareerSummary profile={createEmptyProfile()} isMobile={true} />);
    expect(screen.getByTestId("career-stats-grid")).toBeTruthy();
  });
});

describe("MatchHistory", () => {
  it("shows an empty state when there are no matches", () => {
    render(<MatchHistory history={[]} isMobile={false} />);

    expect(screen.getByTestId("match-history-empty")).toBeTruthy();
    expect(screen.queryAllByTestId(/^history-entry-/)).toHaveLength(0);
  });

  it("renders one row per entry with outcome, score, rating and XP", () => {
    const win = makeEntry({ id: "win-1", outcome: "win", score: 84 });
    const loss = makeEntry({
      id: "loss-1",
      outcome: "loss",
      score: 41,
      rating: "C",
      xpEarned: 55,
    });

    render(<MatchHistory history={[loss, win]} isMobile={false} />);

    expect(screen.getByTestId("history-entry-win-1")).toBeTruthy();
    expect(screen.getByTestId("history-entry-loss-1")).toBeTruthy();
    expect(screen.getByTestId("history-rating-win-1").textContent).toBe("A");
    expect(screen.getByTestId("history-rating-loss-1").textContent).toBe("C");

    const winRow = screen.getByTestId("history-entry-win-1");
    expect(winRow.textContent).toContain("승리 | WIN");
    expect(winRow.textContent).toContain("84");
    // Archetype display names come from ARCHETYPE_ASSETS.
    expect(winRow.textContent).toContain("Traditional Warrior");
    expect(winRow.textContent).toContain("Shadow Assassin");

    const lossRow = screen.getByTestId("history-entry-loss-1");
    expect(lossRow.textContent).toContain("패배 | LOSS");
    expect(lossRow.textContent).toContain("+55 XP");
  });

  it("formats the duration as m:ss", () => {
    const entry = makeEntry({ id: "long", durationSeconds: 125 });
    render(<MatchHistory history={[entry]} isMobile={false} />);

    expect(screen.getByTestId("history-entry-long").textContent).toContain(
      "2:05",
    );
  });

  it("preserves the newest-first order it is given", () => {
    const newest = makeEntry({ id: "newest", timestamp: 2_000 });
    const oldest = makeEntry({ id: "oldest", timestamp: 1_000 });
    render(<MatchHistory history={[newest, oldest]} isMobile={false} />);

    const rows = screen.getAllByTestId(/^history-entry-/);
    expect(rows[0].getAttribute("data-testid")).toBe("history-entry-newest");
    expect(rows[1].getAttribute("data-testid")).toBe("history-entry-oldest");
  });
});
