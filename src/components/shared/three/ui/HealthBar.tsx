/**
 * HealthBar Component - Segmented health display with Korean theming
 * 
 * Displays player health with:
 * - 10 segmented bars
 * - Color transitions: Green (>50%), Yellow (25-50%), Red (<25%)
 * - Pulse animation when health <20%
 * - Korean/English bilingual labels
 * - Numeric value display (e.g., "85/100")
 * - Responsive sizing for mobile/tablet/desktop
 * - Smooth transitions and glow effects
 * 
 * Performance: Uses React.memo with shallow comparison for 60fps optimization.
 * Note: React.memo uses shallow comparison by default, which works correctly
 * for this component since all props are primitives (number, string, boolean).
 * If object or function props are added in the future, consider adding a
 * custom comparison function or using useCallback/useMemo for prop stability.
 */

import React, { useMemo } from "react";
import { KOREAN_COLORS, FONT_FAMILY } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";
import { useHUDScale, scalePx } from "../../ui/HUDScaleContext";
import { t } from "../../../../localization";
import "./HUDAnimations.css";

export interface HealthBarProps {
  /** Current health value */
  readonly current: number;
  /** Maximum health capacity */
  readonly max: number;
  /** Player identifier for test ID */
  readonly playerId: string;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile: boolean;
}

/**
 * Get health bar color based on health percentage
 */
const getHealthColor = (percentage: number): number => {
  if (percentage > 50) return KOREAN_COLORS.HEALTH_FULL; // Green
  if (percentage > 25) return KOREAN_COLORS.HEALTH_MEDIUM; // Yellow
  return KOREAN_COLORS.HEALTH_CRITICAL; // Red
};

/**
 * HealthBar - Segmented health display with Korean theming
 * Performance optimized with React.memo
 */
export const HealthBar: React.FC<HealthBarProps> = React.memo(({
  current,
  max,
  playerId,
  isMobile,
}) => {
  const healthPercent = useMemo(
    () => Math.max(0, Math.min(100, (current / max) * 100)),
    [current, max]
  );

  const segments = 10;
  const filledSegments = Math.ceil((healthPercent / 100) * segments);
  const healthColor = getHealthColor(healthPercent);
  const shouldPulse = healthPercent < 20;

  // Scale all fixed dimensions by the HUD position scale (1.0 on standard
  // desktops, 1.25/1.5 on large/4K screens) so HUDs stay readable at 4K.
  const hudScale = useHUDScale();

  const layout = useMemo(() => ({
    barWidth: scalePx(isMobile ? 180 : 250, hudScale),
    barHeight: scalePx(isMobile ? 16 : 20, hudScale),
    fontSize: scalePx(isMobile ? 11 : 13, hudScale),
    padding: isMobile
      ? `${scalePx(8, hudScale)}px ${scalePx(12, hudScale)}px`
      : `${scalePx(12, hudScale)}px ${scalePx(16, hudScale)}px`,
  }), [isMobile, hudScale]);

  return (
    <div
      data-testid={`health-bar-${playerId}`}
      role="progressbar"
      aria-label={t("combat.health")}
      aria-valuenow={Math.ceil(current)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={
        t("common.valueOutOf", { current: Math.ceil(current), max })
      }
      className="hud-animated"
      style={{
        width: `${layout.barWidth}px`,
        maxWidth: "100%",
        boxSizing: "border-box" as const,
        padding: layout.padding,
        backgroundColor: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 1),
        borderRadius: "8px",
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1)}`,
        boxShadow: `0 0 10px ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.2)}`,
        transition: "box-shadow 0.3s ease-in-out, border-color 0.3s ease-in-out",
      }}
    >
      {/* Label and numeric display */}
      <div
        style={{
          fontSize: `${layout.fontSize}px`,
          color: hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1),
          fontFamily: FONT_FAMILY.KOREAN,
          marginBottom: "4px",
          display: "flex",
          justifyContent: "space-between",
          fontWeight: "bold",
          transition: "color 0.2s ease-in-out",
        }}
      >
        <span>{t("combat.health")}</span>
        <span data-testid={`health-value-${playerId}`}>
          {Math.ceil(current)}/{max}
        </span>
      </div>

      {/* Segmented health bar */}
      <div
        style={{
          display: "flex",
          gap: "3px",
          height: `${layout.barHeight}px`,
          animation: shouldPulse ? "healthPulse 0.8s ease-in-out infinite" : "none",
        }}
      >
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            data-testid={`health-segment-${playerId}-${index}`}
            style={{
              flex: 1,
              backgroundColor:
                index < filledSegments
                  ? hexToRgbaString(healthColor, 1)
                  : hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 1),
              borderRadius: "2px",
              transition: "background-color 0.2s ease-in-out",
              boxShadow:
                index < filledSegments
                  ? `0 0 8px ${hexToRgbaString(healthColor, 0.4)}`
                  : "none",
            }}
          />
        ))}
      </div>
    </div>
  );
});

HealthBar.displayName = "HealthBar";

export default HealthBar;
