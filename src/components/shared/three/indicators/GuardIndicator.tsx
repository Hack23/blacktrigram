/**
 * GuardIndicator - Visual indicator showing current fighting stance guard position
 * Displays Korean traditional stance name, English translation, and guard characteristics
 *
 * @module components/shared/three/indicators/GuardIndicator
 * @category Combat UI
 * @korean 방어자세표시기
 */

import React, { useMemo } from "react";
import { STANCE_GUARD_CONFIGS } from "../../../../systems/animation";
import { TRIGRAM_DATA } from "../../../../systems/trigram/types";
import { TrigramStance } from "../../../../types/common";
import { KOREAN_COLORS } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";
import { useHUDScale, scalePx } from "../../ui/HUDScaleContext";

/**
 * Props for GuardIndicator component
 */
export interface GuardIndicatorProps {
  /** Current trigram stance */
  readonly currentStance: TrigramStance;
  /** Whether player is in guard animation state */
  readonly isInGuard: boolean;
  /** Player position: 'left' for player 1, 'right' for player 2 */
  readonly position: "left" | "right";
  /** Whether to use mobile-optimized sizing */
  readonly isMobile?: boolean;
}

/**
 * Get guard height label based on arm positions
 *
 * Guard heights based on shoulder.x (vertical angle in radians):
 * - High guard (고위): shoulder at chin level (x <= -0.8)
 *   GEON (-1.0), LI (-1.6), GAN (-1.0)
 * - Mid guard (중위): shoulder at chest level (-0.8 < x < -0.4)
 *   TAE (-0.7), JIN (-0.6), SON (-0.8), GAM (-0.8)
 * - Low guard (저위): shoulder low (x >= -0.4)
 *   GON (-0.4)
 */
function getGuardHeight(stance: TrigramStance): {
  korean: string;
  english: string;
} {
  const config = STANCE_GUARD_CONFIGS[stance];
  const shoulderY = config.guardPose.leftArm.shoulder.x; // x is vertical in Euler

  if (shoulderY <= -0.8) {
    return { korean: "고위", english: "High" };
  } else if (shoulderY < -0.4) {
    return { korean: "중위", english: "Mid" };
  } else {
    return { korean: "저위", english: "Low" };
  }
}

/**
 * Get traditional Korean stance name from guard config
 */
function getTraditionalStanceName(stance: TrigramStance): {
  korean: string;
  romanized: string;
} {
  const stanceNames: Record<
    TrigramStance,
    { korean: string; romanized: string }
  > = {
    [TrigramStance.GEON]: { korean: "앞서기", romanized: "Ap Seogi" },
    [TrigramStance.TAE]: { korean: "범서기", romanized: "Beom Seogi" },
    [TrigramStance.LI]: { korean: "겨루기 준비", romanized: "Gyeorugi Junbi" },
    [TrigramStance.JIN]: { korean: "주춤서기", romanized: "Juchum Seogi" },
    [TrigramStance.SON]: { korean: "학다리서기", romanized: "Hakdari Seogi" },
    [TrigramStance.GAM]: { korean: "뒷발서기", romanized: "Dwitbal Seogi" },
    [TrigramStance.GAN]: { korean: "모아서기", romanized: "Moa Seogi" },
    [TrigramStance.GON]: { korean: "중하", romanized: "Joong Ha Seogi" },
  };
  return stanceNames[stance];
}

/**
 * Get weight distribution icon
 */
function getWeightIcon(weight: "forward" | "neutral" | "back"): string {
  switch (weight) {
    case "forward":
      return "▲"; // Forward lean
    case "back":
      return "▼"; // Back lean
    case "neutral":
      return "●"; // Centered
  }
}

/**
 * GuardIndicator Component
 *
 * Displays current guard position information with Korean martial arts terminology.
 * The panel stays mounted in both guard and movement states so embedding it in a
 * side HUD cannot change the height of the surrounding layout. While moving it
 * shows the current stance in a subdued, inactive state instead of disappearing.
 *
 * Features:
 * - Traditional Korean stance name (앞서기, 앞굽이, etc.)
 * - Romanized pronunciation
 * - Guard height indicator (High/Mid/Low)
 * - Weight distribution visualization
 * - Korean cyberpunk styling with glow effects
 * - Responsive mobile layout
 * - Accessible with proper ARIA labels
 *
 * @example
 * ```tsx
 * <GuardIndicator
 *   currentStance={TrigramStance.GEON}
 *   isInGuard={true}
 *   position="left"
 *   isMobile={false}
 * />
 * ```
 *
 * @korean 방어자세표시기
 */
export const GuardIndicator: React.FC<GuardIndicatorProps> = ({
  currentStance,
  isInGuard,
  position: _position, // Currently unused - indicator always positioned bottom-right
  isMobile = false,
}) => {
  const config = useMemo(
    () => STANCE_GUARD_CONFIGS[currentStance],
    [currentStance],
  );

  const trigramData = useMemo(
    () => TRIGRAM_DATA[currentStance],
    [currentStance],
  );

  const stanceName = useMemo(
    () => getTraditionalStanceName(currentStance),
    [currentStance],
  );

  const guardHeight = useMemo(
    () => getGuardHeight(currentStance),
    [currentStance],
  );

  const weightIcon = useMemo(
    () => getWeightIcon(config.guardPose.weight),
    [config.guardPose.weight],
  );

  // HUD scale from context (1.0 default, 1.25/1.5 on large/4K desktops).
  const hudScale = useHUDScale();

  const layout = useMemo(
    () => ({
      fontSize: scalePx(isMobile ? 10 : 12, hudScale),
      titleSize: scalePx(isMobile ? 13 : 16, hudScale),
      iconSize: scalePx(isMobile ? 14 : 18, hudScale),
      padding: isMobile
        ? `${scalePx(6, hudScale)}px ${scalePx(10, hudScale)}px`
        : `${scalePx(8, hudScale)}px ${scalePx(12, hudScale)}px`,
      gap: `${scalePx(isMobile ? 3 : 4, hudScale)}px`,
      // Reserve a consistent footprint even when a font or browser gives the
      // content a slightly different intrinsic height. The rows below also
      // have fixed line boxes, so stance names cannot make this panel jump.
      minHeight: scalePx(isMobile ? 140 : 160, hudScale),
    }),
    [isMobile, hudScale],
  );

  const containerStyle = useMemo(
    () => ({
      position: "relative" as const,
      display: "flex",
      flexDirection: "column" as const,
      gap: layout.gap,
      backgroundColor: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.85),
      border: `1px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.6)}`,
      borderRadius: "6px",
      padding: layout.padding,
      pointerEvents: "none" as const,
      width: "100%",
      minWidth: 0,
      minHeight: `${layout.minHeight}px`,
      flexShrink: 0 as const,
      boxSizing: "border-box" as const,
      boxShadow: `0 0 15px ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.3)}`,
      opacity: isInGuard ? 1 : 0.58,
      transition: "opacity 120ms ease-out",
    }),
    [layout, isInGuard],
  );

  const ariaLabel = isInGuard
    ? `Guard position: ${stanceName.romanized}, ${guardHeight.english} guard, ${config.guardPose.weight} weight`
    : `Stance: ${stanceName.romanized}. Guard is inactive while moving.`;

  return (
    <div
      data-testid="guard-indicator"
      data-in-guard={isInGuard}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      style={containerStyle}
    >
      {/* Title: GUARD with trigram symbol */}
      <div
        style={{
          fontSize: layout.titleSize,
          lineHeight: `${layout.titleSize + 2}px`,
          color: hexToRgbaString(
            isInGuard ? KOREAN_COLORS.ACCENT_GOLD : KOREAN_COLORS.PRIMARY_CYAN,
            1,
          ),
          fontWeight: "bold",
          textAlign: "center",
          whiteSpace: "nowrap",
          textShadow: `0 0 10px ${hexToRgbaString(
            isInGuard ? KOREAN_COLORS.ACCENT_GOLD : KOREAN_COLORS.PRIMARY_CYAN,
            0.6,
          )}`,
          borderBottom: `1px solid ${hexToRgbaString(
            KOREAN_COLORS.PRIMARY_CYAN,
            0.4,
          )}`,
          paddingBottom: layout.gap,
        }}
      >
        {trigramData.symbol} {isInGuard ? "GUARD" : "STANCE"}
      </div>

      {/* Traditional stance name (Korean) */}
      <div
        style={{
          fontSize: layout.fontSize,
          lineHeight: `${layout.fontSize + 2}px`,
          color: hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1),
          textAlign: "center",
          fontWeight: "600",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
        title={stanceName.korean}
      >
        {stanceName.korean}
      </div>

      {/* Romanized name */}
      <div
        style={{
          fontSize: layout.fontSize,
          lineHeight: `${layout.fontSize + 2}px`,
          color: hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.8),
          textAlign: "center",
          fontStyle: "italic",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
        title={stanceName.romanized}
      >
        {stanceName.romanized}
      </div>

      {/* Guard characteristics row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          flexShrink: 0,
          minWidth: 0,
          marginTop: layout.gap,
          paddingTop: layout.gap,
          borderTop: `1px solid ${hexToRgbaString(
            KOREAN_COLORS.PRIMARY_CYAN,
            0.3,
          )}`,
        }}
      >
        {/* Guard height */}
        <div style={{ textAlign: "center", minWidth: 0 }}>
          <div
            style={{
              fontSize: layout.iconSize,
              lineHeight: `${layout.iconSize}px`,
              color: hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1),
            }}
          >
            ⚔️
          </div>
          <div
            style={{
              fontSize: layout.fontSize - 1,
              lineHeight: `${layout.fontSize + 1}px`,
              whiteSpace: "nowrap",
              color: hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.9),
            }}
          >
            {guardHeight.korean}
          </div>
          <div
            style={{
              fontSize: layout.fontSize - 2,
              lineHeight: `${layout.fontSize}px`,
              whiteSpace: "nowrap",
              color: hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.6),
            }}
          >
            {guardHeight.english}
          </div>
        </div>

        {/* Weight distribution */}
        <div style={{ textAlign: "center", minWidth: 0 }}>
          <div
            style={{
              fontSize: layout.iconSize,
              lineHeight: `${layout.iconSize}px`,
              color: hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 1),
            }}
          >
            {weightIcon}
          </div>
          <div
            style={{
              fontSize: layout.fontSize - 1,
              lineHeight: `${layout.fontSize + 1}px`,
              whiteSpace: "nowrap",
              color: hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.9),
            }}
          >
            {config.guardPose.weight === "forward" && "전방"}
            {config.guardPose.weight === "neutral" && "중립"}
            {config.guardPose.weight === "back" && "후방"}
          </div>
          <div
            style={{
              fontSize: layout.fontSize - 2,
              lineHeight: `${layout.fontSize}px`,
              whiteSpace: "nowrap",
              color: hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.6),
              textTransform: "capitalize" as const,
            }}
          >
            {config.guardPose.weight}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Memoized GuardIndicator to prevent unnecessary re-renders
 */
export default React.memo(GuardIndicator);
