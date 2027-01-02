/**
 * StaminaBar Component - Segmented stamina display with Korean theming
 * 
 * Displays player stamina with:
 * - 5 segmented bars
 * - Consistent cyan/blue theming
 * - Pulse animation when stamina <20%
 * - Korean/English bilingual labels
 * - Numeric value display (e.g., "45/50")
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

export interface StaminaBarProps {
  /** Current stamina value */
  readonly current: number;
  /** Maximum stamina capacity */
  readonly max: number;
  /** Player identifier for test ID */
  readonly playerId: string;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile: boolean;
}

/**
 * StaminaBar - Segmented stamina display with Korean theming
 * Performance optimized with React.memo
 */
export const StaminaBar: React.FC<StaminaBarProps> = React.memo(({
  current,
  max,
  playerId,
  isMobile,
}) => {
  const staminaPercent = useMemo(
    () => Math.max(0, Math.min(100, (current / max) * 100)),
    [current, max]
  );

  const segments = 5;
  const filledSegments = Math.ceil((staminaPercent / 100) * segments);
  const shouldPulse = staminaPercent < 20;

  // Scale all fixed dimensions by the HUD position scale so bars stay
  // readable on large/4K desktop screens (scale is 1.0 elsewhere).
  const hudScale = useHUDScale();

  const layout = useMemo(() => ({
    barWidth: scalePx(isMobile ? 180 : 250, hudScale),
    barHeight: scalePx(isMobile ? 10 : 12, hudScale),
    fontSize: scalePx(isMobile ? 10 : 11, hudScale),
    padding: isMobile
      ? `${scalePx(6, hudScale)}px ${scalePx(8, hudScale)}px`
      : `${scalePx(8, hudScale)}px ${scalePx(12, hudScale)}px`,
  }), [isMobile, hudScale]);

  return (
    <div
      data-testid={`stamina-bar-${playerId}`}
      role="progressbar"
      aria-label={t("combat.stamina")}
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
        border: `2px solid ${hexToRgbaString(KOREAN_COLORS.ACCENT_BLUE, 1)}`,
        boxShadow: `0 0 8px ${hexToRgbaString(KOREAN_COLORS.ACCENT_BLUE, 0.2)}`,
        transition: "box-shadow 0.3s ease-in-out, border-color 0.3s ease-in-out",
      }}
    >
      {/* Label and numeric display */}
      <div
        style={{
          fontSize: `${layout.fontSize}px`,
          color: hexToRgbaString(KOREAN_COLORS.ACCENT_BLUE, 1),
          fontFamily: FONT_FAMILY.KOREAN,
          marginBottom: "3px",
          display: "flex",
          justifyContent: "space-between",
          fontWeight: "bold",
          transition: "color 0.2s ease-in-out",
        }}
      >
        <span>{t("combat.stamina")}</span>
        <span data-testid={`stamina-value-${playerId}`}>
          {Math.ceil(current)}/{max}
        </span>
      </div>

      {/* Segmented stamina bar */}
      <div
        style={{
          display: "flex",
          gap: "4px",
          height: `${layout.barHeight}px`,
          animation: shouldPulse ? "staminaPulse 0.8s ease-in-out infinite" : "none",
        }}
      >
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            data-testid={`stamina-segment-${playerId}-${index}`}
            style={{
              flex: 1,
              backgroundColor:
                index < filledSegments
                  ? hexToRgbaString(KOREAN_COLORS.ACCENT_BLUE, 1)
                  : hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 1),
              borderRadius: "2px",
              transition: "background-color 0.2s ease-in-out",
              boxShadow:
                index < filledSegments
                  ? `0 0 6px ${hexToRgbaString(KOREAN_COLORS.ACCENT_BLUE, 0.4)}`
                  : "none",
            }}
          />
        ))}
      </div>
    </div>
  );
});

StaminaBar.displayName = "StaminaBar";

export default StaminaBar;
