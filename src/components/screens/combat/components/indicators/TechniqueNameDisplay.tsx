/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * Technique Name Display Component
 * 
 * Shows Korean technique name during attack execution with animated overlay.
 * Implements the technique-to-animation link by displaying technique names
 * when attacks are performed.
 * 
 * Refactored to use useKoreanTheme for consistent theming.
 * 
 * @module components/combat/components/TechniqueNameDisplay
 * @category Combat UI
 * @korean 기술이름표시
 *
 * NOTE (integration): the combat screen shows technique names via the
 * shared `TechniqueName` component (ActionFeedback.tsx); this component is
 * retained as public library surface (components barrel) and is tested.
 */

import React, { useEffect, useState, useMemo } from "react";
import { Html } from "@react-three/drei";
import { useKoreanTheme } from "../../../../shared/base/useKoreanTheme";
import { hexColorToCSS } from "../../../../../utils/colorUtils";

/**
 * Props for TechniqueNameDisplay component
 * 
 * @korean 기술이름표시속성
 */
export interface TechniqueNameDisplayProps {
  /**
   * Korean technique name to display
   * @korean 한글기술이름
   */
  readonly koreanName?: string;

  /**
   * English technique name (optional)
   * @korean 영어기술이름
   */
  readonly englishName?: string;

  /**
   * Duration to display in milliseconds
   * @korean 표시지속시간
   */
  readonly duration?: number;

  /**
   * Position in 3D space (relative to attacker)
   * @korean 3D공간위치
   */
  readonly position?: [number, number, number];

  /**
   * Whether technique is critical hit
   * @korean 치명타여부
   */
  readonly isCritical?: boolean;

  /**
   * Whether to show the technique name
   * @korean 표시여부
   */
  readonly visible?: boolean;
}

/** Default on-screen duration (ms) used for invalid duration props. */
export const DEFAULT_TECHNIQUE_DURATION_MS = 2000;
/** How long before the end the fade-out starts (ms). */
export const TECHNIQUE_FADE_LEAD_MS = 500;

/**
 * Sanitize the display duration and derive the fade/hide timer delays.
 * Non-finite or non-positive durations fall back to the default; the fade
 * delay is clamped to >= 0 (previously a duration under 500ms produced a
 * negative setTimeout delay and a duration <= 0 flashed the name).
 */
export const computeTechniqueTimers = (
  duration?: number,
): { safeDuration: number; fadeDelay: number; hideDelay: number } => {
  const safeDuration =
    duration !== undefined && Number.isFinite(duration) && duration > 0
      ? duration
      : DEFAULT_TECHNIQUE_DURATION_MS;
  return {
    safeDuration,
    fadeDelay: Math.max(0, safeDuration - TECHNIQUE_FADE_LEAD_MS),
    hideDelay: safeDuration,
  };
};

/**
 * Technique Name Display Component
 * 
 * Displays Korean and English technique names during attack execution.
 * Uses Html overlay from @react-three/drei for 3D positioning.
 * Uses useKoreanTheme for consistent color scheme.
 * 
 * Features:
 * - Bilingual Korean-English display
 * - Animated fade-in/fade-out
 * - Critical hit styling with red glow
 * - Auto-hide after duration
 * 
 * @example
 * ```tsx
 * <TechniqueNameDisplay
 *   koreanName="경동맥격"
 *   englishName="Carotid Strike"
 *   duration={2000}
 *   position={[0, 2, 0]}
 *   isCritical={true}
 *   visible={true}
 * />
 * ```
 * 
 * @korean 기술이름표시컴포넌트
 */
export const TechniqueNameDisplay: React.FC<TechniqueNameDisplayProps> = ({
  koreanName,
  englishName,
  duration = 2000,
  position = [0, 2, 0],
  isCritical = false,
  visible = true,
}) => {
  const theme = useKoreanTheme({ variant: "primary", size: "xlarge", isMobile: false });
  const [opacity, setOpacity] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!visible || (!koreanName && !englishName)) {
      setIsVisible(false);
      setOpacity(0);
      return;
    }

    setIsVisible(true);
    setOpacity(1);

    const { fadeDelay, hideDelay } = computeTechniqueTimers(duration);
    const fadeOutTimer = setTimeout(() => {
      setOpacity(0);
    }, fadeDelay); // Start fading 500ms before end

    const hideTimer = setTimeout(() => {
      setIsVisible(false);
    }, hideDelay);

    return () => {
      clearTimeout(fadeOutTimer);
      clearTimeout(hideTimer);
    };
  }, [visible, koreanName, englishName, duration]);

  const { textColor, glowColor } = useMemo(() => {
    if (isCritical) {
      return {
        textColor: "#FF0055",
        glowColor: "#FF0055",
      };
    }
    return {
      textColor: hexColorToCSS(theme.colors.ACCENT_GOLD),
      glowColor: hexColorToCSS(theme.colors.PRIMARY_CYAN),
    };
  }, [isCritical, theme.colors.ACCENT_GOLD, theme.colors.PRIMARY_CYAN]);

  if (!isVisible || (!koreanName && !englishName)) {
    return null;
  }

  return (
    <Html
      position={position}
      center
      distanceFactor={10}
      occlude={false}
      style={{
        transition: "opacity 0.5s ease-in-out",
        opacity,
        pointerEvents: "none",
        userSelect: "none",
      }}
      data-testid="technique-name-display"
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "4px",
          fontFamily: theme.fontFamily.KOREAN,
          textShadow: `0 0 10px ${glowColor}, 0 0 20px ${glowColor}`,
        }}
      >
        {/* Korean name (primary) */}
        {koreanName && (
          <div
            style={{
              fontSize: isCritical ? "32px" : "28px",
              fontWeight: "bold",
              color: textColor,
              letterSpacing: "2px",
            }}
            data-testid="technique-name-korean"
          >
            {koreanName}
          </div>
        )}

        {/* English name (secondary) */}
        {englishName && (
          <div
            style={{
              fontSize: isCritical ? "18px" : "16px",
              fontWeight: "normal",
              color: hexColorToCSS(theme.colors.PRIMARY_CYAN),
              opacity: 0.8,
              letterSpacing: "1px",
            }}
            data-testid="technique-name-english"
          >
            {englishName}
          </div>
        )}

        {/* Critical hit indicator */}
        {isCritical && (
          <div
            style={{
              fontSize: "14px",
              fontWeight: "bold",
              color: "#FF0055",
              marginTop: "4px",
              textTransform: "uppercase",
              letterSpacing: "2px",
            }}
            data-testid="technique-critical-indicator"
          >
            치명타 | CRITICAL
          </div>
        )}
      </div>
    </Html>
  );
};

export default TechniqueNameDisplay;
