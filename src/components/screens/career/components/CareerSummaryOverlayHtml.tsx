/**
 * CareerSummaryOverlayHtml - Career statistics and level progress panel.
 *
 * **Korean**: 경력 요약 패널
 *
 * Displays the persistent career record: level, XP progress, win/loss
 * totals, streaks, rounds, best score, and per-archetype usage.
 *
 * @module components/screens/career/components/CareerSummaryOverlayHtml
 * @category Career UI
 * @korean 경력요약
 */

import React, { useMemo } from "react";
import {
  summarizeProfile,
  type ProgressionProfile,
} from "../../../../systems/progression";
import {
  FONT_FAMILY,
  KOREAN_COLORS,
} from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";

export interface CareerSummaryProps {
  readonly profile: ProgressionProfile;
  readonly isMobile: boolean;
}

const toCssColor = (hex: number): string => hexToRgbaString(hex, 1);

interface StatCellProps {
  readonly korean: string;
  readonly english: string;
  readonly value: string | number;
  readonly color: number;
  readonly fontSize: number;
}

const StatCell: React.FC<StatCellProps> = ({
  korean,
  english,
  value,
  color,
  fontSize,
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "10px 6px",
      background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 0.45),
      borderRadius: "8px",
    }}
  >
    <div
      style={{
        fontSize: fontSize + 8,
        fontWeight: "bold",
        color: toCssColor(color),
        fontFamily: FONT_FAMILY.KOREAN,
      }}
    >
      {value}
    </div>
    <div
      style={{
        fontSize,
        color: toCssColor(KOREAN_COLORS.TEXT_SECONDARY),
        textAlign: "center",
      }}
    >
      {korean} | {english}
    </div>
  </div>
);

/**
 * Career summary panel: level progress and lifetime totals.
 */
export const CareerSummary: React.FC<CareerSummaryProps> = ({
  profile,
  isMobile,
}) => {
  const summary = useMemo(() => summarizeProfile(profile), [profile]);
  const { stats } = profile;

  const fontSize = isMobile ? 11 : 13;
  const titleFontSize = isMobile ? 18 : 22;
  const padding = isMobile ? 12 : 18;

  const winRatePercent = Math.round(summary.winRate * 100);

  return (
    <div
      data-testid="career-summary"
      style={{
        background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.85),
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.7)}`,
        borderRadius: "12px",
        padding,
        fontFamily: FONT_FAMILY.KOREAN,
      }}
    >
      <div
        style={{
          fontSize: titleFontSize,
          fontWeight: "bold",
          color: toCssColor(KOREAN_COLORS.ACCENT_GOLD),
          textAlign: "center",
          marginBottom: padding,
        }}
      >
        경력 | Career
      </div>

      {/* Level and XP progress */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 6,
          fontSize,
          color: toCssColor(KOREAN_COLORS.TEXT_PRIMARY),
        }}
      >
        <span style={{ fontWeight: "bold", fontSize: fontSize + 4 }}>
          레벨 {summary.level} | Level {summary.level}
        </span>
        <span style={{ color: toCssColor(KOREAN_COLORS.TEXT_SECONDARY) }}>
          {summary.isMaxLevel
            ? "최고 레벨 | MAX"
            : `${summary.experienceInLevel} / ${summary.experienceForNextLevel} XP`}
        </span>
      </div>
      <div
        data-testid="career-xp-bar"
        style={{
          width: "100%",
          height: "10px",
          background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 0.6),
          borderRadius: "5px",
          overflow: "hidden",
          marginBottom: padding,
        }}
      >
        <div
          data-testid="career-xp-progress"
          style={{
            width: `${summary.percentToNextLevel}%`,
            height: "100%",
            background: toCssColor(KOREAN_COLORS.ACCENT_GOLD),
            transition: "width 0.4s ease-out",
          }}
        />
      </div>

      {/* Lifetime totals */}
      <div
        data-testid="career-stats-grid"
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",
          gap: 8,
          marginBottom: padding,
        }}
      >
        <StatCell
          korean="경기"
          english="Fights"
          value={stats.totalFights}
          color={KOREAN_COLORS.PRIMARY_CYAN}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="승리"
          english="Wins"
          value={stats.totalWins}
          color={KOREAN_COLORS.POSITIVE_GREEN}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="패배"
          english="Losses"
          value={stats.totalLosses}
          color={KOREAN_COLORS.ACCENT_RED}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="승률"
          english="Win Rate"
          value={`${winRatePercent}%`}
          color={KOREAN_COLORS.ACCENT_GOLD}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="연승"
          english="Win Streak"
          value={stats.currentWinStreak}
          color={KOREAN_COLORS.ACCENT_GOLD}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="최고 연승"
          english="Best Streak"
          value={stats.bestWinStreak}
          color={KOREAN_COLORS.ACCENT_GOLD}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="최고 점수"
          english="Best Score"
          value={stats.bestCombatScore}
          color={KOREAN_COLORS.PRIMARY_CYAN}
          fontSize={fontSize - 1}
        />
        <StatCell
          korean="총 경험치"
          english="Total XP"
          value={stats.totalExperience}
          color={KOREAN_COLORS.SECONDARY_MAGENTA}
          fontSize={fontSize - 1}
        />
      </div>

      {/* Per-archetype records */}
      {summary.archetypeRecords.length > 0 && (
        <div data-testid="career-archetypes">
          <div
            style={{
              fontSize,
              color: toCssColor(KOREAN_COLORS.TEXT_TERTIARY),
              marginBottom: 6,
            }}
          >
            원형별 기록 | Archetype Records
          </div>
          {summary.archetypeRecords.map((record) => (
            <div
              key={record.archetype}
              data-testid={`career-archetype-${record.archetype}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize,
                color: toCssColor(KOREAN_COLORS.TEXT_SECONDARY),
                padding: "6px 0",
                borderBottom: `1px solid ${hexToRgbaString(
                  KOREAN_COLORS.UI_BORDER,
                  0.25,
                )}`,
              }}
            >
              <span style={{ color: toCssColor(KOREAN_COLORS.TEXT_PRIMARY) }}>
                {record.archetype}
              </span>
              <span>
                {record.fights}전 {record.wins}승 {record.losses}패 · 최고{" "}
                {record.bestScore}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
