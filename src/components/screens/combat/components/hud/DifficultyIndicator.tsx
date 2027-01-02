/**
 * DifficultyIndicator Component - AI Difficulty Tier Display
 *
 * Shows the current AI difficulty tier with Korean-English bilingual text
 * and color-coded visual feedback based on tier level.
 *
 * **Korean Philosophy (난이도 표시)**:
 * Provides transparent feedback to player about AI challenge level,
 * helping them understand their skill progression.
 */

import React, { useMemo } from "react";
import { DifficultyTier } from "../../../../../systems/ai";
import {
  hexColorToCSS,
  hexToRgbaString,
} from "../../../../../utils/colorUtils";
import { useKoreanTheme } from "../../../../shared/base/useKoreanTheme";
import { useHUDScale, scalePx } from "../../../../shared/ui/HUDScaleContext";
import { DIFFICULTY_OPTIONS } from "../../../../shared/ui/difficultyOptions";
import { t } from "../../../../../localization";

export interface DifficultyIndicatorProps {
  /** Current difficulty tier (1-5) */
  readonly tier: DifficultyTier;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile: boolean;
}

/**
 * Tier display names keyed by tier, sourced from the shared
 * {@link DIFFICULTY_OPTIONS} table so the indicator and the selector always
 * show identical bilingual labels.
 */
const TIER_NAMES: Readonly<Record<DifficultyTier, { korean: string; english: string }>> =
  DIFFICULTY_OPTIONS.reduce(
    (acc, option) => ({
      ...acc,
      [option.tier]: { korean: option.korean, english: option.english },
    }),
    {} as Record<DifficultyTier, { korean: string; english: string }>,
  );

/**
 * Get tier display name with Korean and English
 */
function getTierName(tier: DifficultyTier): {
  korean: string;
  english: string;
} {
  return TIER_NAMES[tier] ?? { korean: "중급", english: "Intermediate" };
}

/**
 * Get numeric color for difficulty tier using theme colors
 * Maps tiers to existing color scheme for consistency
 */
function getTierColorValue(
  tier: DifficultyTier,
  theme: ReturnType<typeof useKoreanTheme>,
): number {
  switch (tier) {
    case DifficultyTier.BEGINNER:
      return theme.colors.POSITIVE_GREEN; // Green - Easy
    case DifficultyTier.NOVICE:
      return theme.colors.ACCENT_GREEN; // Light Green
    case DifficultyTier.INTERMEDIATE:
      return theme.colors.ACCENT_GOLD; // Gold - Medium
    case DifficultyTier.ADVANCED:
      return theme.colors.SECONDARY_ORANGE; // Orange
    case DifficultyTier.EXPERT:
      return theme.colors.NEGATIVE_RED; // Red - Hard
    default:
      return theme.colors.ACCENT_GOLD; // Default to medium
  }
}

/**
 * DifficultyIndicator - Visual feedback for current AI difficulty tier
 *
 * Uses relative positioning for embedding in container HUDs
 */
export const DifficultyIndicator: React.FC<DifficultyIndicatorProps> = ({
  tier,
  isMobile,
}) => {
  const theme = useKoreanTheme({ variant: "primary", size: "small", isMobile });
  const tierName = getTierName(tier);
  const tierColorValue = getTierColorValue(tier, theme);

  const tierColor = useMemo(
    () => hexColorToCSS(tierColorValue),
    [tierColorValue],
  );
  const tierBackground = useMemo(
    () => hexToRgbaString(tierColorValue, 0.13),
    [tierColorValue],
  );
  const tierBoxShadow = useMemo(
    () => hexToRgbaString(tierColorValue, 0.27),
    [tierColorValue],
  );

  // HUD scale from context (1.0 default, 1.25/1.5 on large/4K desktops).
  const hudScale = useHUDScale();
  const fontSize = scalePx(isMobile ? 11 : 13, hudScale);
  const padding = isMobile
    ? `${scalePx(6, hudScale)}px ${scalePx(10, hudScale)}px`
    : `${scalePx(8, hudScale)}px ${scalePx(12, hudScale)}px`;

  return (
    <div
      data-testid="difficulty-indicator"
      style={{
        position: "relative",
        padding,
        background: tierBackground, // 13% opacity background
        border: `2px solid ${tierColor}`,
        borderRadius: "4px",
        fontFamily: theme.fontFamily.KOREAN,
        fontSize: `${fontSize}px`,
        color: tierColor,
        textShadow: "0 0 4px rgba(0,0,0,0.8)",
        pointerEvents: "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "2px",
        transition: "all 0.3s ease-in-out", // Smooth color/border transitions
        boxShadow: `0 0 8px ${tierBoxShadow}`, // Subtle glow effect (27% opacity)
        width: "100%",
        boxSizing: "border-box" as const,
      }}
    >
      <div
        data-testid="difficulty-label"
        style={{
          fontSize: `${scalePx(isMobile ? 9 : 10, hudScale)}px`,
          opacity: 0.8,
          letterSpacing: "0.5px",
        }}
      >
        {t("difficulty.aiLabel")}
      </div>
      <div
        data-testid="difficulty-tier"
        style={{
          fontWeight: "bold",
          whiteSpace: "nowrap",
          letterSpacing: "0.5px",
        }}
      >
        {tierName.korean} | {tierName.english}
      </div>
    </div>
  );
};
