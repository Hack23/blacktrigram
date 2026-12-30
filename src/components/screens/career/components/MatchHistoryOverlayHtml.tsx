/**
 * MatchHistoryOverlayHtml - Recent match history list.
 *
 * **Korean**: 최근 경기 기록 목록
 *
 * Shows the most recent completed matches (newest first) with outcome,
 * archetypes, score, rating, rounds, duration, and XP earned.
 *
 * @module components/screens/career/components/MatchHistoryOverlayHtml
 * @category Career UI
 * @korean 경기기록
 */

import React from "react";
import type { MatchHistoryEntry } from "../../../../systems/progression";
import {
  ARCHETYPE_ASSETS,
  FONT_FAMILY,
  KOREAN_COLORS,
  PERFORMANCE_RATING_THRESHOLDS,
} from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";

export interface MatchHistoryProps {
  readonly history: readonly MatchHistoryEntry[];
  readonly isMobile: boolean;
}

const toCssColor = (hex: number): string => hexToRgbaString(hex, 1);

function archetypeLabel(archetype: string): string {
  const asset = ARCHETYPE_ASSETS[archetype as keyof typeof ARCHETYPE_ASSETS];
  return asset ? asset.name_english : archetype;
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

function formatDate(timestamp: number): string {
  try {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

/**
 * Match history panel.
 */
export const MatchHistory: React.FC<MatchHistoryProps> = ({
  history,
  isMobile,
}) => {
  const fontSize = isMobile ? 11 : 13;
  const titleFontSize = isMobile ? 18 : 22;
  const padding = isMobile ? 12 : 18;

  return (
    <div
      data-testid="match-history"
      style={{
        background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.85),
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.5)}`,
        borderRadius: "12px",
        padding,
        fontFamily: FONT_FAMILY.KOREAN,
      }}
    >
      <div
        style={{
          fontSize: titleFontSize,
          fontWeight: "bold",
          color: toCssColor(KOREAN_COLORS.PRIMARY_CYAN),
          textAlign: "center",
          marginBottom: padding,
        }}
      >
        최근 경기 | Recent Matches
      </div>

      {history.length === 0 ? (
        <div
          data-testid="match-history-empty"
          style={{
            fontSize,
            color: toCssColor(KOREAN_COLORS.TEXT_TERTIARY),
            textAlign: "center",
            padding: padding * 2,
          }}
        >
          아직 기록이 없습니다 | No matches recorded yet
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {history.map((entry) => {
            const ratingColor =
              PERFORMANCE_RATING_THRESHOLDS[entry.rating]?.color ??
              KOREAN_COLORS.TEXT_SECONDARY;
            const isWin = entry.outcome === "win";
            const outcomeColor = isWin
              ? KOREAN_COLORS.POSITIVE_GREEN
              : KOREAN_COLORS.ACCENT_RED;

            return (
              <div
                key={entry.id}
                data-testid={`history-entry-${entry.id}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 12px",
                  background: hexToRgbaString(
                    KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                    0.45,
                  ),
                  borderLeft: `4px solid ${toCssColor(outcomeColor)}`,
                  borderRadius: "6px",
                  fontSize,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span
                      style={{
                        fontWeight: "bold",
                        color: toCssColor(outcomeColor),
                      }}
                    >
                      {isWin ? "승리 | WIN" : "패배 | LOSS"}
                    </span>
                    <span
                      style={{
                        color: toCssColor(KOREAN_COLORS.TEXT_SECONDARY),
                      }}
                    >
                      {entry.playerRounds} - {entry.opponentRounds}
                    </span>
                    <span
                      style={{
                        color: toCssColor(KOREAN_COLORS.TEXT_TERTIARY),
                      }}
                    >
                      {formatDate(entry.timestamp)}
                    </span>
                  </div>
                  <div
                    style={{
                      color: toCssColor(KOREAN_COLORS.TEXT_TERTIARY),
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {archetypeLabel(entry.playerArchetype)} vs{" "}
                    {archetypeLabel(entry.opponentArchetype)} ·{" "}
                    {formatDuration(entry.durationSeconds)} · +
                    {entry.xpEarned} XP
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontWeight: "bold",
                      color: toCssColor(KOREAN_COLORS.TEXT_PRIMARY),
                    }}
                  >
                    {entry.score}
                  </span>
                  <span
                    data-testid={`history-rating-${entry.id}`}
                    style={{
                      fontWeight: "bold",
                      fontSize: fontSize + 6,
                      color: toCssColor(ratingColor),
                    }}
                  >
                    {entry.rating}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
