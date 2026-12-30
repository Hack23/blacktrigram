/**
 * ProgressionSummaryOverlayHtml - Career progression feedback on match end.
 *
 * **Korean**: 진행 요약 패널
 *
 * Shows the player the progression impact of the match they just
 * finished: experience gained, current career level, and progress
 * towards the next level (or a level-up callout). Data comes from the
 * persistent career profile.
 *
 * @module components/screens/endscreen/components/ProgressionSummaryOverlayHtml
 * @category End Screen UI
 * @korean 진행요약
 */

import React from "react";
import {
  summarizeProfile,
  type ProgressionProfile,
} from "../../../../systems/progression";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";

const levelUpAnimation = `
@keyframes progressionPulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.85;
    transform: scale(1.05);
  }
}
`;

export interface ProgressionSummaryProps {
  /** Current persistent career profile */
  readonly profile: ProgressionProfile;
  /** Experience awarded by the just-finished match */
  readonly xpEarned: number;
  /** Whether the match levelled the player up */
  readonly leveledUp?: boolean;
  readonly isMobile: boolean;
  readonly isTablet: boolean;
}

const toCssColor = (hex: number): string => hexToRgbaString(hex, 1);

/**
 * Career progression panel for the end screen.
 */
export const ProgressionSummary: React.FC<ProgressionSummaryProps> = ({
  profile,
  xpEarned,
  leveledUp = false,
  isMobile,
}) => {
  const summary = summarizeProfile(profile);
  const fontSize = isMobile ? 11 : 13;
  const labelFontSize = isMobile ? 12 : 14;
  const padding = isMobile ? 10 : 14;

  return (
    <div
      data-testid="progression-summary"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.9),
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.5)}`,
        borderRadius: "12px",
        padding,
        marginBottom: padding,
        minWidth: isMobile ? "260px" : "320px",
        fontFamily: FONT_FAMILY.KOREAN,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          width: "100%",
          alignItems: "baseline",
          marginBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: labelFontSize,
            fontWeight: "bold",
            color: toCssColor(KOREAN_COLORS.ACCENT_GOLD),
          }}
        >
          레벨 {summary.level} | Level {summary.level}
        </span>
        <span
          data-testid="progression-xp-earned"
          style={{
            fontSize,
            fontWeight: "bold",
            color: toCssColor(KOREAN_COLORS.POSITIVE_GREEN),
          }}
        >
          +{xpEarned} XP
        </span>
      </div>

      {leveledUp && (
        <div
          data-testid="progression-level-up"
          style={{
            fontSize,
            fontWeight: "bold",
            color: toCssColor(KOREAN_COLORS.ACCENT_GOLD),
            marginBottom: 6,
            animation: "progressionPulse 1s ease-in-out infinite",
          }}
        >
          레벨 업! | Level Up!
        </div>
      )}

      <div
        style={{
          width: "100%",
          height: "8px",
          background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 0.6),
          borderRadius: "4px",
          overflow: "hidden",
          marginBottom: 4,
        }}
      >
        <div
          data-testid="progression-xp-bar"
          style={{
            width: `${summary.percentToNextLevel}%`,
            height: "100%",
            background: toCssColor(KOREAN_COLORS.ACCENT_GOLD),
          }}
        />
      </div>

      <div
        style={{
          fontSize: fontSize - 1,
          color: toCssColor(KOREAN_COLORS.TEXT_TERTIARY),
        }}
      >
        {summary.isMaxLevel
          ? "최고 레벨 달성 | Maximum level reached"
          : `${summary.experienceInLevel} / ${summary.experienceForNextLevel} XP`}
      </div>

      <style>{levelUpAnimation}</style>
    </div>
  );
};
