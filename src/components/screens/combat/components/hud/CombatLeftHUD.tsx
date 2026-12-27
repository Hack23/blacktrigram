/**
 * CombatLeftHUD - Left side HUD for combat screen (Player 1)
 *
 * REUSES existing components:
 * - PlayerHUD: Archetype image, name, health/stamina bars
 * - SpeedIndicatorHUD: Movement speed percentage
 * - BodyPartHealthDisplay: Individual body part health bars
 * - GuardIndicator: Current stance guard status
 *
 * Gaming Layout Best Practice:
 * - Width: Resolution-based 14-18% of screen
 * - Height: 100% minus top/bottom HUD heights
 * - Leaves approximately 64–72% center for arena depending on resolution (≈72% on desktop)
 *
 * Now uses shared HUD utilities with resolution-based sizing.
 *
 * @korean 전투화면 왼쪽 HUD - 플레이어 1 상태
 */

import React from "react";
import { useHUDLayout } from "../../../../../hooks/useHUDLayout";
import { PlayerState } from "../../../../../systems";
import type { StanceLaterality } from "../../../../../systems/trigram/types";
import { BaseHUDContainer } from "../../../../shared/ui/BaseHUDContainer";
import { GuardIndicator } from "../../../../shared/three/indicators/GuardIndicator";
import { PlayerHUD } from "../../../../shared/three/ui/PlayerHUD";
import { SpeedIndicatorHUD } from "../../../../shared/three/ui/SpeedIndicatorHUD";
import { BodyPartHealthDisplay } from "../../../../shared/three/ui/BodyPartHealthDisplay";
import { UNTRACKED_BODY_PART_HEALTH } from "../../../../shared/three/ui/bodyPartHealthLayout";

export interface CombatLeftHUDProps {
  /** Screen width for layout calculations */
  readonly width: number;
  /** Screen height for layout calculations */
  readonly height: number;
  /** Whether mobile layout is active */
  readonly isMobile: boolean;
  /** Position scale multiplier for large displays */
  readonly positionScale: number;
  /** Player 1 state */
  readonly player: PlayerState;
  /** Player laterality (left/right foot forward) */
  readonly laterality: StanceLaterality;
  /** Whether player is in guard stance */
  readonly isInGuard: boolean;
  /** Player speed modifiers */
  readonly speedModifiers: {
    finalSpeed: number;
    baseSpeed: number;
  };
}

/**
 * CombatLeftHUD Component
 *
 * Left side of the combat screen containing Player 1's stats.
 * Occupies approximately 14–18% of screen width based on resolution breakpoints/interpolation,
 * positioned between the top and bottom HUDs.
 * REUSES existing PlayerHUD, SpeedIndicatorHUD, BodyPartHealthDisplay components.
 * Uses shared HUD utilities for consistent, resolution-based layout and styling.
 */
export const CombatLeftHUD: React.FC<CombatLeftHUDProps> = ({
  width,
  height,
  isMobile,
  positionScale,
  player,
  laterality,
  isInGuard,
  speedModifiers,
}) => {
  const layout = useHUDLayout(
    width,
    height,
    positionScale,
    'left',
    'combat'
  );
  const hasBodyPartHealth = Boolean(player.bodyPartHealth);

  return (
    <BaseHUDContainer
      position="left"
      width={layout.hudWidth}
      height={layout.availableHeight}
      topOffset={layout.topOffset}
      padding={layout.padding}
      gap={layout.gap}
      style={{ overflow: "hidden" }}
      dataTestId="combat-left-hud"
    >
      {/* Player 1 Stats - REUSING PlayerHUD component with embedded positioning */}
      <div
        style={{
          pointerEvents: "none",
          position: "relative",
          flexShrink: 0,
          width: "100%",
          minWidth: 0,
        }}
        data-testid="combat-left-hud-player-section"
      >
        <PlayerHUD
          player={player}
          position="left"
          isMobile={isMobile}
          laterality={laterality}
        />
      </div>

      {/* Speed Indicator - REUSING SpeedIndicatorHUD component */}
      <div
        style={{
          pointerEvents: "none",
          position: "relative",
          flexShrink: 0,
          width: "100%",
          minWidth: 0,
        }}
        data-testid="combat-left-hud-speed-section"
      >
        <SpeedIndicatorHUD
          finalSpeed={speedModifiers.finalSpeed}
          baseSpeed={speedModifiers.baseSpeed}
          position="left"
          isMobile={isMobile}
          visible={true}
        />
      </div>

      {/* Body Part Health - keep a flexible, scrollable slot mounted so tracking
          availability cannot resize the rest of the left HUD. The fallback is
          hidden and aria-hidden until real body-part data is available. */}
      <div
        style={{
          position: "relative",
          flex: "1 1 0",
          minHeight: 0,
          width: "100%",
          minWidth: 0,
          overflowY: "auto",
          overflowX: "hidden",
          pointerEvents: hasBodyPartHealth ? "all" : "none",
          visibility: hasBodyPartHealth ? "visible" : "hidden",
        }}
        aria-hidden={!hasBodyPartHealth}
        data-testid="combat-left-hud-bodypart-section"
      >
        <BodyPartHealthDisplay
          bodyPartHealth={
            player.bodyPartHealth ?? UNTRACKED_BODY_PART_HEALTH
          }
          playerId={player.id}
          position="left"
          isMobile={isMobile}
        />
      </div>

      {/* Breathing indicator is rendered inside PlayerHUD above */}

      {/* Guard Indicator - normal flow keeps its position stable when other
          sections update; an auto margin would re-pin it on every height change. */}
      <div
        style={{
          pointerEvents: "none",
          position: "relative",
          flexShrink: 0,
          width: "100%",
          minWidth: 0,
          minHeight: isMobile ? 140 : 160,
        }}
        data-testid="combat-left-hud-guard-section"
      >
        <GuardIndicator
          currentStance={player.currentStance}
          isInGuard={isInGuard}
          position="left"
          isMobile={isMobile}
        />
      </div>
    </BaseHUDContainer>
  );
};

export default CombatLeftHUD;
