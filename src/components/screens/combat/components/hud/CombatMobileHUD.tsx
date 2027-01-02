/**
 * Responsive mobile combat HUD.
 *
 * This is the pure-DOM counterpart of the desktop top/side/bottom HUDs. It uses
 * explicit grid regions so the arena, technique cards and touch controls never
 * compete for the same absolute-positioned space.
 *
 * @module components/screens/combat/components/hud/CombatMobileHUD
 * @category Combat HUD
 */

import React, { useMemo } from "react";
import type { PlayerState } from "../../../../../systems";
import type { UseCombatTimerReturn } from "../../../../../hooks/useCombatTimer";
import type { GestureEvent } from "../../../../../hooks/useTouchControls";
import { getCombatMobileLayoutMetrics } from "../../../../../utils/combatMobileLayout";
import { getResponsivePadding } from "../../../../../utils/responsiveLayout";
import { Z_INDEX } from "../../../../../types/LayoutTypes";
import {
  GestureRecognizerPure,
  MobileActionButtons,
  MobileMovementPad,
  StanceWheelPure,
} from "../../../../shared/mobile";
import type { Direction, DPadEventType } from "../../../../shared/mobile/dpadDirection";
import type { ButtonEventType } from "../../../../shared/mobile/usePressControls";
import { TechniqueBar } from "../../../../shared/three/ui/TechniqueBar";
import { ArenaLocationBadge } from "../../../../shared/three/ui/ArenaLocationBadge";
import { CombatTimer } from "../../../../shared/ui/CombatTimer";
import { VolumeControl } from "../../../../shared/ui/VolumeControl";
import { CombatReturnToMenuButton } from "../controls/CombatButtons";
import { CombatPortraitStatusStrip } from "./CombatPortraitStatusStrip";
import type { SelectableTechnique } from "../../../../../hooks/techniqueSelection";
import { t } from "../../../../../localization";

export interface CombatMobileHUDProps {
  readonly width: number;
  readonly height: number;
  readonly positionScale: number;
  readonly player1: PlayerState;
  readonly player2: PlayerState;
  readonly currentRound: number;
  readonly totalRounds: number;
  readonly timerState: UseCombatTimerReturn;
  readonly showTimer: boolean;
  readonly onReturnToMenu: () => void;
  readonly techniques: readonly SelectableTechnique[];
  readonly player: PlayerState;
  readonly selectedIndex: number;
  readonly cooldowns: ReadonlyMap<string, number>;
  readonly onTechniqueSelect: (index: number) => void;
  readonly combatMessages?: readonly string[];
  /** Rounds won so far, shown next to the round counter. */
  readonly score?: { readonly player1: number; readonly player2: number };
  /** Opens the pause menu (the only way to pause on a touch device). */
  readonly onPause: () => void;
  /** Whether the vital-point overlay is showing. */
  readonly overlayVisible: boolean;
  /** Toggles the vital-point overlay (keyboard `V` has no touch equivalent). */
  readonly onToggleOverlay: () => void;
  /** Whether the pause menu is currently open. */
  readonly paused?: boolean;
  /** Existing combat callbacks, grouped to keep the layout component readable. */
  readonly mobile: {
    readonly onMove: (
      direction: Direction | null,
      eventType: DPadEventType,
    ) => void;
    readonly onAttack: () => void;
    readonly onBlock: (eventType: ButtonEventType) => void;
    readonly onSwitchSide: () => void;
    readonly onStanceChange: (index: number) => void;
    readonly onToggleStanceWheel: () => void;
    readonly onGesture: (gesture: GestureEvent) => void;
    readonly currentStance: number;
    readonly stanceWheelExpanded: boolean;
    readonly disabled: boolean;
  };
}

const panelBackground = "rgba(4, 12, 20, 0.88)";
const accentBorder = "1px solid rgba(0, 230, 230, 0.45)";

/** Mobile HUD with orientation-specific, non-overlapping grid regions. */
export const CombatMobileHUD: React.FC<CombatMobileHUDProps> = ({
  width,
  height,
  positionScale,
  player1,
  player2,
  currentRound,
  totalRounds,
  timerState,
  showTimer,
  onReturnToMenu,
  techniques,
  player,
  selectedIndex,
  cooldowns,
  onTechniqueSelect,
  combatMessages = [],
  score,
  onPause,
  overlayVisible,
  onToggleOverlay,
  paused = false,
  mobile,
}) => {
  const layout = useMemo(
    () =>
      getCombatMobileLayoutMetrics(
        width,
        height,
        mobile.stanceWheelExpanded,
      ),
    [height, mobile.stanceWheelExpanded, width],
  );
  const { isPortrait, controls } = layout;
  const padding = getResponsivePadding(width);
  const latestMessage = combatMessages.at(-1);

  const gridTemplateRows = isPortrait
    ? `${layout.topBarHeight}px ${layout.statusHeight}px minmax(0, 1fr) ${layout.techniqueRowHeight}px ${controls.controlsHeight}px`
    : `${layout.topBarHeight}px ${layout.statusHeight}px minmax(0, 1fr) ${layout.bottomBandHeight}px`;
  const gridTemplateColumns = isPortrait
    ? "minmax(0, 1fr)"
    : "auto minmax(0, 1fr) auto";
  const gridTemplateAreas = isPortrait
    ? '"top" "status" "arena" "techniques" "controls"'
    : '"top top top" "status status status" "arena arena arena" "move techniques actions"';

  // Single-purpose clusters: the movement cell mounts only the pad and
  // the action cell only the buttons, so neither side carries (or
  // subscribes to) callbacks it never fires.
  const movementControls = (
    <MobileMovementPad
      embedded
      onMove={mobile.onMove}
      disabled={mobile.disabled}
      viewportWidth={width}
      viewportHeight={height}
    />
  );
  const stanceWheel = (
    <StanceWheelPure
      embedded
      currentStance={mobile.currentStance}
      onStanceChange={mobile.onStanceChange}
      expanded={mobile.stanceWheelExpanded}
      onToggle={mobile.onToggleStanceWheel}
      disabled={mobile.disabled}
      opacity={0.9}
      viewportWidth={width}
      viewportHeight={height}
    />
  );
  const actionControls = (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "flex-end",
        gap: controls.actionGap,
        pointerEvents: "auto",
      }}
      data-testid="combat-mobile-action-cluster"
    >
      {!mobile.stanceWheelExpanded && stanceWheel}
      <MobileActionButtons
        embedded
        onAttack={mobile.onAttack}
        onBlock={mobile.onBlock}
        onSwitchSide={mobile.onSwitchSide}
        disabled={mobile.disabled}
        viewportWidth={width}
        viewportHeight={height}
      />
    </div>
  );

  // The center column gets the width left after the two thumb clusters. The
  // technique bar scrolls rather than shrinking cards below readable sizes.
  const techniqueContainerWidth = isPortrait
    ? Math.max(70, width - padding * 2)
    : Math.max(
        70,
        width -
          controls.dpadSize -
          controls.actionWidth -
          controls.stanceButtonSize -
          controls.actionGap -
          controls.sidePadding * 2 -
          padding * 2,
      );

  return (
    <div
      data-testid="combat-mobile-hud"
      data-orientation={isPortrait ? "portrait" : "landscape"}
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        gridTemplateRows,
        gridTemplateColumns,
        gridTemplateAreas,
        pointerEvents: "none",
        touchAction: "none",
        overflow: "hidden",
        boxSizing: "border-box",
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        zIndex: Z_INDEX.HUD,
        color: "#e6fbff",
        fontFamily: "var(--font-korean), sans-serif",
      }}
    >
      <div
        data-testid="combat-top-hud"
        style={{
          gridArea: "top",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
          alignItems: "center",
          gap: 6,
          padding: `4px ${padding}px`,
          boxSizing: "border-box",
          background: panelBackground,
          borderBottom: accentBorder,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            minWidth: 0,
            lineHeight: 1.15,
            overflow: "hidden",
          }}
        >
          <div style={{ display: width < 380 ? "none" : "block", minWidth: 0 }}>
            <ArenaLocationBadge
              archetype={player2.archetype}
              discipline="combat"
              stance={player1.currentStance}
              compact
            />
          </div>
          <div
            data-testid="combat-mobile-round-line"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              color: "#8cefff",
              fontSize: width < 380 ? 9 : isPortrait ? 10 : 9,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            <span>
              {`${t("combat.round")} ${currentRound}/${totalRounds}`}
            </span>
            {score && (
              <span
                data-testid="combat-mobile-score"
                title={t("combat.roundScore")}
                style={{ color: "#ffd479", fontWeight: "bold" }}
              >
                {score.player1}–{score.player2}
              </span>
            )}
          </div>
        </div>

        <div
          data-testid="combat-top-hud-center-section"
          style={{ display: "flex", justifyContent: "center" }}
        >
          {showTimer && (
            <CombatTimer
              formattedTime={timerState.formattedTime}
              warningLevel={timerState.warningLevel}
              isTimeUp={timerState.isTimeUp}
              isMobile
              style={{
                position: "relative",
                top: "auto",
                left: "auto",
                transform: "none",
                fontSize: isPortrait ? "24px" : "20px",
                minWidth: `${width < 380 ? 72 : isPortrait ? 96 : 84}px`,
                padding: "2px 8px",
                borderWidth: "1px",
              }}
            />
          )}
        </div>

        <div
          data-testid="combat-top-hud-right-section"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 4,
            minWidth: 0,
            pointerEvents: "auto",
          }}
        >
          <button
            type="button"
            onClick={onToggleOverlay}
            aria-label={t("combat.vitalOverlayAria")}
            aria-pressed={overlayVisible}
            title={t("combat.vitalTargets")}
            data-testid="combat-mobile-vital-points-button"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: width < 380 ? 28 : 32,
              height: width < 380 ? 28 : 32,
              padding: 0,
              borderRadius: 8,
              border: accentBorder,
              background: overlayVisible
                ? "rgba(0, 230, 230, 0.35)"
                : "rgba(4, 20, 28, 0.9)",
              color: overlayVisible ? "#04141c" : "#9ff4ff",
              fontSize: width < 380 ? 11 : 13,
              lineHeight: 1,
              cursor: "pointer",
              pointerEvents: "auto",
              touchAction: "manipulation",
            }}
          >
            <span aria-hidden="true">🎯</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t("common.pause")}
            aria-pressed={paused}
            title={t("common.pause")}
            data-testid="combat-mobile-pause-button"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: width < 380 ? 28 : 32,
              height: width < 380 ? 28 : 32,
              padding: 0,
              borderRadius: 8,
              border: accentBorder,
              background: "rgba(4, 20, 28, 0.9)",
              color: "#ffe6a1",
              fontSize: width < 380 ? 12 : 14,
              lineHeight: 1,
              cursor: "pointer",
              pointerEvents: "auto",
              touchAction: "manipulation",
            }}
          >
            <span aria-hidden="true">⏸</span>
          </button>
          <VolumeControl
            position="custom"
            compact
            showSlider={false}
            style={{
              padding: 0,
              background: "transparent",
              border: "none",
              borderRadius: 0,
            }}
          />
          <CombatReturnToMenuButton
            onClick={onReturnToMenu}
            isMobile
            compact
          />
        </div>
      </div>

      <div style={{ gridArea: "status", minWidth: 0 }}>
        <CombatPortraitStatusStrip
          embedded
          orientation={isPortrait ? "portrait" : "landscape"}
          stripHeight={layout.statusHeight}
          width={width}
          height={height}
          player1={player1}
          player2={player2}
          positionScale={positionScale}
          topOffset={layout.topBarHeight}
        />
      </div>

      {/* This empty grid cell is deliberate: it reserves the visible arena and
          leaves touches in the centre available to the canvas/gesture layer. */}
      <div
        data-testid="combat-mobile-arena-clearance"
        aria-hidden="true"
        style={{ gridArea: "arena", pointerEvents: "none", minHeight: 0 }}
      />

      <div
        data-testid="combat-bottom-hud"
        style={{
          gridArea: "techniques",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          gap: 2,
          minWidth: 0,
          minHeight: 0,
          padding: `2px ${padding}px`,
          boxSizing: "border-box",
          background: panelBackground,
          borderTop: accentBorder,
          pointerEvents: "none",
        }}
      >
        {latestMessage && (
          <div
            data-testid="combat-bottom-hud-messages"
            aria-live="polite"
            style={{
              minHeight: 14,
              flexShrink: 0,
              overflow: "hidden",
              color: "#a8efff",
              fontSize: 10,
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            {latestMessage}
          </div>
        )}
        <div
          data-testid="combat-bottom-hud-technique-section"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-end",
            minWidth: 0,
            minHeight: 0,
            flexShrink: 0,
            pointerEvents: "auto",
          }}
        >
          {mobile.stanceWheelExpanded ? (
            stanceWheel
          ) : (
            <TechniqueBar
              techniques={techniques}
              player={player}
              selectedIndex={selectedIndex}
              cooldowns={cooldowns}
              onTechniqueSelect={onTechniqueSelect}
              onTechniqueHover={() => {}}
              isMobile
              screenWidth={width}
              screenHeight={height}
              embedded
              containerWidth={techniqueContainerWidth}
            />
          )}
        </div>
      </div>

      {isPortrait ? (
        <div
          data-testid="combat-mobile-controls"
          style={{
            gridArea: "controls",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: controls.actionGap,
            minWidth: 0,
            padding: `0 ${controls.sidePadding}px`,
            boxSizing: "border-box",
            pointerEvents: "none",
          }}
        >
          {movementControls}
          {actionControls}
        </div>
      ) : (
        <>
          <div
            data-testid="combat-mobile-movement"
            style={{
              gridArea: "move",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "flex-start",
              paddingLeft: controls.sidePadding,
              pointerEvents: "none",
            }}
          >
            {movementControls}
          </div>
          <div
            data-testid="combat-mobile-actions"
            style={{
              gridArea: "actions",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "flex-end",
              paddingRight: controls.sidePadding,
              pointerEvents: "none",
            }}
          >
            {actionControls}
          </div>
        </>
      )}

      <GestureRecognizerPure
        onGesture={mobile.onGesture}
        enabled={!mobile.disabled}
        showFeedback
        showInstructions={false}
        embedded
        minSwipeDistance={50}
      />
    </div>
  );
};

export default CombatMobileHUD;
