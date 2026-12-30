import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MatchStatisticsDisplay } from "./MatchStatisticsDisplayOverlayHtml";
import { MatchStatistics } from "../../../../systems/combat";
import { PlayerMatchStats } from "../../../../systems/player";

// Mock match stats for testing
const mockPlayerStats: PlayerMatchStats = {
  wins: 1,
  losses: 0,
  totalDamageDealt: 150,
  totalDamageReceived: 50,
  hitsLanded: 25,
  hitsTaken: 10,
  perfectStrikes: 5,
  vitalPointHits: 3,
  consecutiveWins: 1,
  matchDuration: 90000,
  techniques: ["천둥벽력", "화염지창", "수류반격"],
};

const mockMatchStats: MatchStatistics = {
  matchDuration: 90,
  currentRound: 1,
  maxRounds: 3,
  winner: 0,
  player1: mockPlayerStats,
  player2: {
    wins: 0,
    losses: 1,
    totalDamageDealt: 50,
    totalDamageReceived: 150,
    hitsLanded: 10,
    hitsTaken: 25,
    perfectStrikes: 1,
    vitalPointHits: 0,
    consecutiveWins: 0,
    matchDuration: 90000,
    techniques: ["벽력일섬"],
  },
  finalScore: {
    player1: 100,
    player2: 50,
  },
  criticalHits: 8,
  vitalPointHits: 3,
  totalDamageDealt: 150,
  totalDamageTaken: 100,
  techniquesUsed: 8,
  perfectStrikes: 1,
  consecutiveWins: 1,
  totalMatches: 1,
  totalRounds: 2,
  timeRemaining: 0,
  combatEvents: [],
  roundsWon: { player1: 2, player2: 0 },
};

describe("MatchStatisticsDisplay", () => {
  it("should render without crashing", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    expect(screen.getByTestId("match-statistics-display")).toBeInTheDocument();
  });

  it("should display title in Korean and English", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const display = screen.getByTestId("match-statistics-display");
    expect(display).toHaveTextContent("경기 통계");
    expect(display).toHaveTextContent("Match Statistics");
  });

  it("should display overall match stats", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    expect(screen.getByTestId("overall-stats")).toBeInTheDocument();
  });

  it("should display rounds information", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const overallStats = screen.getByTestId("overall-stats");
    expect(overallStats).toHaveTextContent("1 / 3"); // currentRound / maxRounds
  });

  it("should display match duration", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const overallStats = screen.getByTestId("overall-stats");
    expect(overallStats).toHaveTextContent("1:30"); // 90 seconds = 1:30
  });

  it("should display critical hits count", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const overallStats = screen.getByTestId("overall-stats");
    expect(overallStats).toHaveTextContent("8"); // criticalHits
  });

  it("should display vital point hits", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const overallStats = screen.getByTestId("overall-stats");
    expect(overallStats).toHaveTextContent("3"); // vitalPointHits
  });

  it("should display player 1 stats", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    expect(screen.getByTestId("player1-stats")).toBeInTheDocument();
  });

  it("should display player 2 stats", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    expect(screen.getByTestId("player2-stats")).toBeInTheDocument();
  });

  it("should show winner trophy for player 1", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const player1Stats = screen.getByTestId("player1-stats");
    expect(player1Stats).toHaveTextContent("🏆");
  });

  it("should not show trophy for losing player", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const player2Stats = screen.getByTestId("player2-stats");
    expect(player2Stats).not.toHaveTextContent("🏆");
  });

  it("should display final score", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    expect(screen.getByTestId("final-score")).toBeInTheDocument();
    expect(screen.getByTestId("final-score")).toHaveTextContent("100 - 50");
  });

  it("should adapt layout for mobile", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={true}
        isTablet={false}
      />
    );
    const display = screen.getByTestId("match-statistics-display");
    expect(display).toHaveStyle({ width: "95%" });
  });

  it("should adapt layout for tablet", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={true}
      />
    );
    const display = screen.getByTestId("match-statistics-display");
    expect(display).toHaveStyle({ width: "80%" });
  });

  it("should display techniques for player 1", () => {
    render(
      <MatchStatisticsDisplay
        matchStats={mockMatchStats}
        isMobile={false}
        isTablet={false}
      />
    );
    const player1Stats = screen.getByTestId("player1-stats");
    expect(player1Stats).toHaveTextContent("천둥벽력");
    expect(player1Stats).toHaveTextContent("화염지창");
  });

  it("should show winner as player 2 when winner is 1", () => {
    const statsWithPlayer2Winner: MatchStatistics = {
      ...mockMatchStats,
      winner: 1,
    };
    render(
      <MatchStatisticsDisplay
        matchStats={statsWithPlayer2Winner}
        isMobile={false}
        isTablet={false}
      />
    );
    const player2Stats = screen.getByTestId("player2-stats");
    expect(player2Stats).toHaveTextContent("🏆");
  });

  it("should handle empty techniques array", () => {
    const statsWithNoTechniques: MatchStatistics = {
      ...mockMatchStats,
      player1: {
        ...mockPlayerStats,
        techniques: [],
      },
    };
    render(
      <MatchStatisticsDisplay
        matchStats={statsWithNoTechniques}
        isMobile={false}
        isTablet={false}
      />
    );
    const player1Stats = screen.getByTestId("player1-stats");
    expect(player1Stats).not.toHaveTextContent("사용한 기술");
  });

  it("should truncate long technique lists", () => {
    const statsWithManyTechniques: MatchStatistics = {
      ...mockMatchStats,
      player1: {
        ...mockPlayerStats,
        techniques: ["기술1", "기술2", "기술3", "기술4", "기술5", "기술6"],
      },
    };
    render(
      <MatchStatisticsDisplay
        matchStats={statsWithManyTechniques}
        isMobile={false}
        isTablet={false}
      />
    );
    const player1Stats = screen.getByTestId("player1-stats");
    expect(player1Stats).toHaveTextContent("...");
  });

  it("should display rounds won, misses, critical hits, perfect blocks and max combo", () => {
    const detailed: MatchStatistics = {
      ...mockMatchStats,
      player1: {
        ...mockPlayerStats,
        roundsWon: 2,
        misses: 7,
        criticalHits: 4,
        perfectBlocks: 3,
        maxCombo: 5,
      },
      player2: {
        ...mockMatchStats.player2,
        roundsWon: 0,
        misses: 9,
        criticalHits: 1,
        perfectBlocks: 0,
        maxCombo: 2,
      },
    };
    render(
      <MatchStatisticsDisplay
        matchStats={detailed}
        isMobile={false}
        isTablet={false}
      />
    );
    const p1 = screen.getByTestId("player1-stats");
    const p2 = screen.getByTestId("player2-stats");

    // New rows are labelled in Korean and English.
    expect(p1).toHaveTextContent("라운드 승리");
    expect(p1).toHaveTextContent("빗나감");
    expect(p1).toHaveTextContent("치명타");
    expect(p1).toHaveTextContent("완벽 방어");
    expect(p1).toHaveTextContent("최고 연타");

    // Real values (no hardcoded placeholders).
    expect(p1).toHaveTextContent("7");
    expect(p1).toHaveTextContent("5");
    expect(p2).toHaveTextContent("9");
    expect(p2).toHaveTextContent("2");
  });

  it("should default optional per-player counters to zero", () => {
    const sparse: MatchStatistics = {
      ...mockMatchStats,
      player1: {
        ...mockPlayerStats,
        misses: undefined,
        criticalHits: undefined,
        perfectBlocks: undefined,
        maxCombo: undefined,
        roundsWon: undefined,
      },
    };
    render(
      <MatchStatisticsDisplay
        matchStats={sparse}
        isMobile={false}
        isTablet={false}
      />
    );
    const p1 = screen.getByTestId("player1-stats");
    expect(p1).toHaveTextContent("빗나감");
  });

  it("should resolve raw technique IDs to display names", () => {
    const withTechniqueIds: MatchStatistics = {
      ...mockMatchStats,
      player1: {
        ...mockPlayerStats,
        techniques: ["천둥벽력"],
      },
    };
    render(
      <MatchStatisticsDisplay
        matchStats={withTechniqueIds}
        isMobile={false}
        isTablet={false}
      />
    );
    // Should never fall back to an unformatted/undefined label.
    expect(screen.getByTestId("player1-stats")).not.toHaveTextContent("undefined");
  });
});
