/**
 * CombatRightHUD - Right side HUD for combat screen (Player 2 / AI)
 *
 * REUSES existing components:
 * - PlayerHUD: Archetype image, name, health/stamina bars
 * - SpeedIndicatorHUD: Movement speed percentage
 * - BodyPartHealthDisplay: Individual body part health bars
 * - DifficultyIndicator: AI difficulty tier display
 *
 * Gaming Layout Best Practice:
 * - Width: Resolution-based 14-18% of screen
 * - Height: 100% minus top/bottom HUD heights
 * - Leaves remaining center region for arena (width varies by resolution)
 *
 * Now uses shared HUD utilities with resolution-based sizing.
 *
 * @korean 전투화면 오른쪽 HUD - 플레이어 2/AI 상태
 */

import React from "react";
import { useHUDLayout } from "../../../../../hooks/useHUDLayout";
import { PlayerState } from "../../../../../systems";
import type { StanceLaterality } from "../../../../../systems/trigram/types";
import { BaseHUDContainer } from "../../../../shared/ui/BaseHUDContainer";
import { BodyPartHealthDisplay } from "../../../../shared/three/ui/BodyPartHealthDisplay";
import { UNTRACKED_BODY_PART_HEALTH } from "../../../../shared/three/ui/bodyPartHealthLayout";
import { PlayerHUD } from "../../../../shared/three/ui/PlayerHUD";
import { SpeedIndicatorHUD } from "../../../../shared/three/ui/SpeedIndicatorHUD";
import { DifficultyIndicator } from "./DifficultyIndicator";

export interface CombatRightHUDProps {
  /** Screen width for layout calculations */
  readonly width: number;
  /** Screen height for layout calculations */
  readonly height: number;
  /** Whether mobile layout is active */
  readonly isMobile: boolean;
  /** Position scale multiplier for large displays */
  readonly positionScale: number;
  /** Player 2/AI state */
  readonly player: PlayerState;
  /** Player laterality (left/right foot forward) */
  readonly laterality: StanceLaterality;
  /** Current AI difficulty tier (1-5) */
  readonly difficultyTier: number;
  /** Player speed modifiers */
  readonly speedModifiers: {
    finalSpeed: number;
    baseSpeed: number;
  };
}

/**
 * CombatRightHUD Component
 *
 * Right side of the combat screen containing Player 2/AI stats.
 * Occupies approximately 14–18% of screen width based on resolution breakpoints/interpolation,
 * positioned between top and bottom HUDs.
 * REUSES existing PlayerHUD, SpeedIndicatorHUD, BodyPartHealthDisplay, DifficultyIndicator.
 * Uses shared HUD utilities for consistent, resolution-based layout and styling.
 */
export const CombatRightHUD: React.FC<CombatRightHUDProps> = ({
  width,
  height,
  isMobile,
  positionScale,
  player,
  laterality,
  difficultyTier,
  speedModifiers,
}) => {
  const layout = useHUDLayout(
    width,
    height,
    positionScale,
    'right',
    'combat'
  );
  const hasBodyPartHealth = Boolean(player.bodyPartHealth);

  return (
    <BaseHUDContainer
      position="right"
      width={layout.hudWidth}
      height={layout.availableHeight}
      topOffset={layout.topOffset}
      padding={layout.padding}
      gap={layout.gap}
      style={{ overflow: "hidden" }}
      dataTestId="combat-right-hud"
    >
      {/* Player 2/AI Stats - REUSING PlayerHUD component */}
      <div
        style={{
          pointerEvents: "none",
          position: "relative",
          flexShrink: 0,
          width: "100%",
          minWidth: 0,
        }}
        data-testid="combat-right-hud-player-section"
      >
        <PlayerHUD
          player={player}
          position="right"
          isMobile={isMobile}
          laterality={laterality}
        />
      </div>

      {/* Difficulty Tier - REUSING DifficultyIndicator component */}
      <div
        style={{
          pointerEvents: "none",
          position: "relative",
          flexShrink: 0,
          width: "100%",
          minWidth: 0,
        }}
        data-testid="combat-right-hud-difficulty-section"
      >
        <DifficultyIndicator tier={difficultyTier} isMobile={isMobile} />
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
        data-testid="combat-right-hud-speed-section"
      >
        <SpeedIndicatorHUD
          finalSpeed={speedModifiers.finalSpeed}
          baseSpeed={speedModifiers.baseSpeed}
          position="right"
          isMobile={isMobile}
          visible={true}
        />
      </div>

      {/* Body Part Health - reserve a flexible, scrollable slot whether or not
          tracking is available. This avoids conditional mounting, auto-margin
          re-pinning, and whole-HUD rescaling when the snapshot changes. */}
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
        data-testid="combat-right-hud-bodypart-section"
      >
        <BodyPartHealthDisplay
          bodyPartHealth={
            player.bodyPartHealth ?? UNTRACKED_BODY_PART_HEALTH
          }
          playerId={player.id}
          position="right"
          isMobile={isMobile}
        />
      </div>

      {/* Breathing indicator is rendered inside PlayerHUD above */}
    </BaseHUDContainer>
  );
};

export default CombatRightHUD;
