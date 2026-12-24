/**
 * BreathingIndicator Component - Visual feedback for breathing disruption status
 * 
 * **Korean**: 호흡곤란 표시기
 * 
 * Displays breathing difficulty with:
 * - Color-coded lungs icon (🫁)
 * - Bilingual label (Korean | English)
 * - Time remaining until recovery
 * - Pulsing animation based on severity
 */

import React, { useEffect, useMemo, useState } from "react";
import {
  BreathingDisruptionSystem,
  createBreathingIndicator,
} from "../../../../systems/breathing";
import { PlayerState } from "../../../../systems/player";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";
import { useHUDScale, scalePx } from "../../ui/HUDScaleContext";
import "./BreathingIndicator.css";

export interface BreathingIndicatorProps {
  /** Player state to check for breathing disruption */
  readonly player: PlayerState;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile?: boolean;
}

/**
 * BreathingIndicator - Shows breathing disruption status with Korean-English labels
 */
export const BreathingIndicator: React.FC<BreathingIndicatorProps> = ({
  player,
  isMobile = false,
}) => {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const breathingState = useMemo(() => {
    const level = BreathingDisruptionSystem.getCurrentLevel(player);
    const activeEffect = BreathingDisruptionSystem.getActiveEffect(player);
    const timeRemaining = activeEffect
      ? Math.max(0, activeEffect.endTime - currentTime)
      : 0;
    const isRecovering = BreathingDisruptionSystem.canRecover(player);

    return createBreathingIndicator(level, timeRemaining, isRecovering);
  }, [player, currentTime]);

  // HUD scale from context (1.0 default, 1.25/1.5 on large/4K desktops).
  // Hook must run before any early return.
  const hudScale = useHUDScale();

  if (!breathingState.visible) {
    return null;
  }

  const iconSize = scalePx(isMobile ? 24 : 32, hudScale);
  const fontSize = scalePx(isMobile ? 10 : 12, hudScale);
  const padding = isMobile
    ? `${scalePx(4, hudScale)}px ${scalePx(8, hudScale)}px`
    : `${scalePx(6, hudScale)}px ${scalePx(12, hudScale)}px`;

  const secondsRemaining = Math.ceil(breathingState.timeRemaining / 1000);

  return (
    <div
      data-testid="breathing-indicator"
      style={{
        display: "flex",
        alignItems: "center",
        gap: `${scalePx(isMobile ? 6 : 8, hudScale)}px`,
        padding,
        backgroundColor: hexToRgbaString(KOREAN_COLORS.BLACK, 0.7),
        borderRadius: "8px",
        border: `2px solid ${hexToRgbaString(breathingState.color, breathingState.opacity)}`,
        boxShadow: `0 0 10px ${hexToRgbaString(breathingState.color, 0.5)}`,
        animation: "breathing-pulse 1s ease-in-out infinite",
        pointerEvents: "none",
      }}
    >
        {/* Lungs icon */}
        <div
          data-testid="breathing-icon"
          style={{
            fontSize: `${iconSize}px`,
            lineHeight: 1,
            transform: `scale(${breathingState.scale})`,
            filter: `drop-shadow(0 0 6px ${hexToRgbaString(breathingState.color, 0.6)})`,
          }}
        >
          {breathingState.icon}
        </div>

        {/* Label and time */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
        >
          {/* Bilingual label */}
          <div
            data-testid="breathing-label"
            style={{
              fontSize: `${fontSize}px`,
              fontFamily: FONT_FAMILY.KOREAN,
              fontWeight: "bold",
              color: hexToRgbaString(breathingState.color, 1),
              textShadow: `0 0 4px ${hexToRgbaString(breathingState.color, 0.8)}`,
              whiteSpace: "nowrap",
            }}
          >
            {breathingState.label.korean} | {breathingState.label.english}
          </div>

          {/* Time remaining */}
          <div
            data-testid="breathing-timer"
            style={{
              fontSize: `${scalePx(isMobile ? 8 : 10, hudScale)}px`,
              fontFamily: FONT_FAMILY.KOREAN,
              color: breathingState.isRecovering
                ? hexToRgbaString(KOREAN_COLORS.POSITIVE_GREEN, 0.8)
                : hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, 0.6),
              whiteSpace: "nowrap",
            }}
          >
            {breathingState.isRecovering ? "회복중 | Recovering" : `${secondsRemaining}s`}
          </div>
        </div>
      </div>
  );
};

BreathingIndicator.displayName = "BreathingIndicator";
