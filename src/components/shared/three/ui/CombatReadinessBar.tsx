/**
 * CombatReadinessBar Component - 10-bar segmented combat readiness display
 * 
 * Displays comprehensive combat readiness with:
 * - 10 segmented bars representing 10% each
 * - Color transitions: Green (>80%), Yellow (60-79%), Orange (40-59%), Red (20-39%), Dark Red (<20%)
 * - Smooth 0.3s transition animations
 * - Korean/English bilingual labels
 * - Numeric percentage display
 * - Responsive sizing for mobile/tablet/desktop
 * - Real-time calculation from body health, pain, consciousness, and balance
 */

import React, { useMemo } from "react";
import { KOREAN_COLORS, FONT_FAMILY } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";
import { 
  calculateCombatReadiness, 
  getCombatReadinessColor, 
  getCombatReadinessLabel,
  getCombatReadinessBars
} from "../../../../utils/combatReadiness";
import type { PlayerState } from "../../../../systems/player";
import { useHUDScale, scalePx } from "../../ui/HUDScaleContext";
import { t } from "../../../../localization";

export interface CombatReadinessBarProps {
  /** Player state containing all combat factors */
  readonly player: PlayerState;
  /** Player identifier for test ID */
  readonly playerId: string;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile: boolean;
}

/**
 * CombatReadinessBar - 10-bar segmented combat readiness display with Korean theming
 * 
 * Calculates and displays overall combat readiness from multiple factors:
 * - Body part health (40% weight)
 * - Pain level (20% weight)
 * - Consciousness (20% weight)
 * - Balance state (20% weight)
 * 
 * @example
 * ```tsx
 * <CombatReadinessBar 
 *   player={playerState} 
 *   playerId="player-1"
 *   isMobile={false}
 * />
 * ```
 */
export const CombatReadinessBar: React.FC<CombatReadinessBarProps> = ({
  player,
  playerId,
  isMobile,
}) => {
  const readiness = useMemo(
    () => calculateCombatReadiness(player),
    [player]
  );

  const segments = 10;
  const filledSegments = getCombatReadinessBars(readiness, segments);
  const readinessColor = getCombatReadinessColor(readiness);
  const readinessLabel = getCombatReadinessLabel(readiness);
  const shouldPulse = readiness < 20;

  // Scale fixed dimensions with the HUD position scale (1.25/1.5 on
  // large/4K desktops, 1.0 elsewhere) so the bar stays readable at 4K.
  const hudScale = useHUDScale();
  const barWidth = scalePx(isMobile ? 180 : 250, hudScale);
  const barHeight = scalePx(isMobile ? 16 : 20, hudScale);
  const fontSize = scalePx(isMobile ? 11 : 13, hudScale);
  const padding = isMobile
    ? `${scalePx(8, hudScale)}px ${scalePx(12, hudScale)}px`
    : `${scalePx(12, hudScale)}px ${scalePx(16, hudScale)}px`;

  const statusText = `${readiness}% ${readinessLabel.korean}`;

  return (
    <div
      data-testid={`combat-readiness-bar-${playerId}`}
      role="progressbar"
      aria-label={t("combat.combatReadiness")}
      aria-valuenow={readiness}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={
        `${readiness}% ${readinessLabel.korean} | ${readiness}% ${readinessLabel.english}`
      }
      style={{
        width: `${barWidth}px`,
        maxWidth: "100%",
        boxSizing: "border-box" as const,
        padding,
        backgroundColor: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 1),
        borderRadius: "8px",
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1)}`,
        boxShadow: `0 0 10px ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.2)}`,
      }}
    >
      {/* Label and numeric/status display */}
      <div
        style={{
          fontSize: `${fontSize}px`,
          color: hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1),
          fontFamily: FONT_FAMILY.KOREAN,
          marginBottom: "4px",
          display: "flex",
          justifyContent: "space-between",
          fontWeight: "bold",
        }}
      >
        <span>{t("combat.combatReadiness")}</span>
        <span data-testid={`combat-readiness-value-${playerId}`}>
          {statusText}
        </span>
      </div>

      {/* 10-segment combat readiness bar */}
      <div
        style={{
          display: "flex",
          gap: "3px",
          height: `${barHeight}px`,
          animation: shouldPulse ? "healthPulse 0.8s infinite" : "none",
        }}
      >
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            data-testid={`combat-readiness-segment-${playerId}-${index}`}
            style={{
              flex: 1,
              backgroundColor:
                index < filledSegments
                  ? hexToRgbaString(readinessColor, 1)
                  : hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 1),
              borderRadius: "2px",
              transition: "background-color 0.3s ease-in-out",
              boxShadow:
                index < filledSegments
                  ? `0 0 8px ${hexToRgbaString(readinessColor, 0.4)}`
                  : "none",
            }}
          />
        ))}
      </div>

      {/* Breakdown tooltip (hover) - optional enhancement */}
      <div
        data-testid={`combat-readiness-breakdown-${playerId}`}
        style={{
          display: "none", // Hidden by default, can be shown on hover
          fontSize: `${fontSize - 2}px`,
          color: hexToRgbaString(KOREAN_COLORS.TEXT_SECONDARY, 1),
          marginTop: "4px",
          fontFamily: FONT_FAMILY.KOREAN,
        }}
      >
        {/* Detailed breakdown for debugging/advanced players */}
        <div>
          {t("readiness.body")}:{" "}
          {player.bodyPartHealth
            ? t("readiness.tracked")
            : t("readiness.aggregate")}
        </div>
        <div>
          {t("readiness.pain")}: {Math.round(player.pain)}%
        </div>
        <div>
          {t("readiness.consciousness")}: {Math.round(player.consciousness)}%
        </div>
        <div>
          {t("readiness.balance")}: {Math.round(player.balance)}%
        </div>
      </div>
    </div>
  );
};

export default CombatReadinessBar;
