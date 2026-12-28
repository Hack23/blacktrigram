/**
 * CombatBottomHUD - Bottom bar for combat screen
 *
 * Contains:
 * - Technique Bar (centered)
 * - Volume Control (bottom-right, compact)
 * - Combat Messages (above technique bar)
 *
 * Gaming Layout Best Practice:
 * - Width: 100% of screen
 * - Height: Resolution-based ~10% of screen height (40-120px range)
 *
 * @korean 전투화면 하단 바 - 기술 바, 음량, 전투 메시지
 */

import React from "react";
import { PlayerState } from "../../../../../systems";
import {
  COMBAT_BOTTOM_HUD_HEIGHT_PERCENT,
  HUD_SIDE_CONTROL_RESERVES,
} from "../../../../../types/constants/layout";
import { Z_INDEX } from "../../../../../types/LayoutTypes";
import { SPACING, SPACING_ADJUSTMENTS, BORDER_RADIUS, TYPOGRAPHY, TYPOGRAPHY_NUMERIC, HIERARCHY, BORDERS, GRADIENTS, HUD_STYLE ,
  OPACITY,
  COMBAT_UI_DIMENSIONS,
  COMBAT_UI_DIMENSIONS_NUMERIC,
  TEXT_EFFECTS,
  FONT_SIZE_MULTIPLIERS,
} from "../../../../../types/constants/designSystem";
import {
  BREAKPOINTS,
  getHUDHeight,
  getResponsiveFontSize,
  getResponsivePadding,
  parsePercentageToRatio,
  shouldShowMobileControls,
} from "../../../../../utils/responsiveLayout";
import { TechniqueBar } from "../../../../shared/three/ui/TechniqueBar";
import { VolumeControl } from "../../../../shared/ui/VolumeControl";
import { useHUDScale, scalePx } from "../../../../shared/ui/HUDScaleContext";
import type { SelectableTechnique } from "../../../../../hooks/techniqueSelection";

export interface CombatBottomHUDProps {
  /** Screen width for layout calculations */
  readonly width: number;
  /** Screen height for layout calculations */
  readonly height: number;
  /** Whether mobile controls should be shown (NOT for sizing) */
  readonly isMobile?: boolean;
  /** Position scale multiplier for large displays */
  readonly positionScale: number;
  /** Whether technique bar should be visible */
  readonly visible: boolean;
  /** Available techniques for the technique bar */
  readonly techniques: readonly SelectableTechnique[];
  /** Player state for technique availability checks */
  readonly player: PlayerState;
  /** Currently selected technique index */
  readonly selectedIndex: number;
  /** Active technique cooldowns */
  readonly cooldowns: Map<string, number>;
  /** Handler for technique selection */
  readonly onTechniqueSelect: (index: number) => void;
  /** Combat messages to display */
  readonly combatMessages?: readonly string[];
}

/**
 * CombatBottomHUD Component
 *
 * Compact bottom bar with centered technique bar, volume control,
 * and combat messages. Uses resolution-based sizing for all elements.
 */
export const CombatBottomHUD: React.FC<CombatBottomHUDProps> = ({
  width,
  height,
  isMobile = false,
  positionScale,
  visible,
  techniques,
  player,
  selectedIndex,
  cooldowns,
  onTechniqueSelect,
  combatMessages = [],
}) => {
  const showMobileControls = shouldShowMobileControls(width, isMobile);
  const hudScale = useHUDScale();

  const layout = React.useMemo(() => {
    const hudHeight =
      getHUDHeight(height, COMBAT_BOTTOM_HUD_HEIGHT_PERCENT) * positionScale;

    const padding = getResponsivePadding(width) * positionScale;

    const baseFontSize = getResponsiveFontSize(width);
    const titleFontSize = scalePx(
      Math.max(TYPOGRAPHY_NUMERIC.nano, baseFontSize * FONT_SIZE_MULTIPLIERS.titleSmall),
      hudScale,
    );
    const messageFontSize = scalePx(
      Math.max(TYPOGRAPHY_NUMERIC.caption, baseFontSize * FONT_SIZE_MULTIPLIERS.messageSmall),
      hudScale,
    );

    // Always use the numeric constants so width/height math stays in pixels.
    const minMessageWidth =
      width < BREAKPOINTS.mobile
        ? COMBAT_UI_DIMENSIONS_NUMERIC.combatLogMinMobile
        : COMBAT_UI_DIMENSIONS_NUMERIC.combatLogMinDesktop;
    const maxMessageWidth =
      width < BREAKPOINTS.mobile
        ? width * COMBAT_UI_DIMENSIONS.combatLogMaxWidthPercentMobile
        : COMBAT_UI_DIMENSIONS_NUMERIC.combatLogMaxDesktop;
    const maxTechniqueBarWidth =
      width < BREAKPOINTS.mobile
        ? COMBAT_UI_DIMENSIONS.techniqueBarWidthMobile
        : COMBAT_UI_DIMENSIONS.techniqueBarWidthDesktop;

    const messagePadding =
      width < BREAKPOINTS.mobile
        ? `${SPACING_ADJUSTMENTS.compact} ${SPACING.sm}`
        : `${SPACING.xs} ${SPACING.md}`;

    const usableWidth = width - padding * 2;
    const maxBarWidthPx = usableWidth * parsePercentageToRatio(maxTechniqueBarWidth);
    const volumeReserve = showMobileControls
      ? HUD_SIDE_CONTROL_RESERVES.TECHNIQUE_BAR_MOBILE
      : HUD_SIDE_CONTROL_RESERVES.VOLUME_CONTROL;

    const techniqueBarContainerWidth = Math.max(
      0,
      Math.min(
        maxBarWidthPx,
        usableWidth - volumeReserve,
      ),
    );

    /*
     * Combat log placement: the technique cards are centered inside a section
     * that is shifted left by `volumeReserve`. The log is anchored to the left
     * edge and capped so its right edge can never reach the leftmost possible
     * card position — no more overlapping the technique bar.
     */
    const techniqueSectionLeft =
      padding +
      Math.max(
        0,
        (usableWidth - volumeReserve - techniqueBarContainerWidth) / 2,
      );
    const logGap = scalePx(12, hudScale);
    const safeLogWidth = techniqueSectionLeft - padding - logGap;
    const logMaxWidth = visible
      ? Math.min(maxMessageWidth, Math.max(120, safeLogWidth))
      : maxMessageWidth;

    // Keep the log box inside short bars: fewer messages when height is tight.
    const maxVisibleMessages =
      hudHeight >= scalePx(84, hudScale)
        ? 3
        : hudHeight >= scalePx(64, hudScale)
          ? 2
          : 1;

    return {
      hudHeight,
      padding,
      titleFontSize,
      messageFontSize,
      minMessageWidth,
      logMaxWidth,
      maxTechniqueBarWidth,
      messagePadding,
      volumeReserve,
      techniqueBarContainerWidth,
      maxVisibleMessages,
    };
  }, [width, height, positionScale, showMobileControls, hudScale, visible]);

  const recentMessages = combatMessages.slice(-layout.maxVisibleMessages);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        width: "100%",
        height: `${layout.hudHeight}px`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        pointerEvents: "none",
        padding: `${layout.padding}px`,
        boxSizing: "border-box",
        borderTop: BORDERS.default,
        background: GRADIENTS.verticalReverse(0.9),
        backdropFilter: HUD_STYLE.backdropFilter,
      }}
      data-testid="combat-bottom-hud"
    >
      {/* Combat Log - anchored left, width-capped so it can never overlap
          the centered technique cards */}
      {recentMessages.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: `${layout.padding}px`,
            left: `${layout.padding}px`,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: SPACING_ADJUSTMENTS.micro,
            zIndex: Z_INDEX.HUD,
            padding: layout.messagePadding,
            background: HUD_STYLE.background,
            border: BORDERS.muted,
            borderRadius: BORDER_RADIUS.md,
            boxShadow: HUD_STYLE.shadow,
            minWidth: `${Math.min(layout.minMessageWidth, layout.logMaxWidth)}px`,
            maxWidth: `${layout.logMaxWidth}px`,
          }}
          data-testid="combat-bottom-hud-messages"
        >
          <div
            style={{
              fontSize: `${layout.titleFontSize}px`,
              fontFamily: TYPOGRAPHY.caption.fontFamily,
              color: HIERARCHY.accent70.color,
              textTransform: "uppercase",
              letterSpacing: "1px",
              marginBottom: SPACING_ADJUSTMENTS.tiny,
            }}
          >
            전투 기록 | Combat Log
          </div>
          {recentMessages.map((message, index) => (
            <div
              key={index}
              style={{
                fontSize: `${layout.messageFontSize}px`,
                fontFamily: TYPOGRAPHY.bodySmall.fontFamily,
                color: HIERARCHY.primary.color,
                textShadow: TEXT_EFFECTS.darkShadow,
                opacity: OPACITY.base + index * OPACITY.increment,
                textAlign: "left",
              }}
            >
              {message}
            </div>
          ))}
        </div>
      )}

      {/* Technique Bar - centered, embedded mode for proper containment.
          Reserve space on the right for the absolute Volume Control so cards
          never visually overlap the volume button. */}
      {visible && (
        <div
          style={{
            pointerEvents: "all",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            maxWidth: layout.maxTechniqueBarWidth,
            marginRight: layout.volumeReserve,
          }}
          data-testid="combat-bottom-hud-technique-section"
        >
          <TechniqueBar
            techniques={techniques}
            player={player}
            selectedIndex={selectedIndex}
            cooldowns={cooldowns}
            onTechniqueSelect={onTechniqueSelect}
            onTechniqueHover={(_tech) => {}}
            isMobile={showMobileControls}
            screenWidth={width}
            screenHeight={height}
            embedded={true}
            containerWidth={layout.techniqueBarContainerWidth}
          />
        </div>
      )}

      {/* Volume Control - bottom right corner */}
      <div
        style={{
          position: "absolute",
          right: `${layout.padding * 1.5}px`,
          bottom: `${layout.padding}px`,
          pointerEvents: "all",
        }}
        data-testid="combat-bottom-hud-volume-section"
      >
        <VolumeControl position="custom" compact={true} />
      </div>
    </div>
  );
};

export default CombatBottomHUD;
