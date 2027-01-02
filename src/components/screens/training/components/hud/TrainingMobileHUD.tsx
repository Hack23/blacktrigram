/**
 * TrainingMobileHUD - single mobile layout for the training screen.
 *
 * Before this component the mobile screen reused the desktop HUDs, hid the two
 * side panels (`TrainingLeftHUD`, `TrainingRightHUD`) and painted the archetype
 * row, the volume slider and the floating stance wheel on top of the technique
 * cards. On a short landscape phone that meant:
 *
 * - no dummy health, hits, combo, accuracy, session time or distance readout,
 * - technique cards clipped by the 40 px bottom band,
 * - the "훈련 진행중" badge truncated under the "중지" button,
 * - the archetype row covering the technique cards,
 * - a giant stance wheel floating over the arena,
 * - and no way to reach the training-mode selector at all.
 *
 * This component replaces all of it with one explicit grid:
 *
 * ```
 * landscape:  top bar / stats rail / arena / band(pad · techniques · actions)
 * portrait:   top bar / stats rail / arena / techniques / controls
 * ```
 *
 * Every row height comes from `getTrainingMobileLayoutMetrics()`, and the parent
 * screen insets the 3D canvas to exactly the `arena` row, so HUD chrome can
 * never cover the fighters or the dummy.
 *
 * @module components/screens/training/components/hud/TrainingMobileHUD
 * @category Training HUD
 * @korean 훈련모바일HUD
 */

import React, { useCallback, useMemo, useState } from "react";
import type { PlayerState } from "../../../../../systems";
import type {
  PlayerArchetype,
  TrigramStance,
} from "../../../../../types/common";
import { Z_INDEX } from "../../../../../types/LayoutTypes";
import { getTrainingMobileLayoutMetrics } from "../../../../../utils/trainingMobileLayout";
import type { SelectableTechnique } from "../../../../../hooks/techniqueSelection";
import type { GestureEvent } from "../../../../../hooks/useTouchControls";
import { t } from "../../../../../localization";
import { TechniqueBar } from "../../../../shared/three/ui/TechniqueBar";
import {
  GestureRecognizerPure,
  MobileActionButtons,
  MobileMovementPad,
  StanceWheelPure,
} from "../../../../shared/mobile";
import type { Direction, DPadEventType } from "../../../../shared/mobile/dpadDirection";
import type { ButtonEventType } from "../../../../shared/mobile/usePressControls";
import type { AnatomyLayer } from "../anatomyLayers";
import type {
  FootworkDrill,
  TrainingMode,
} from "../../hooks/useTrainingState";
import TrainingMobileTopBar from "./TrainingMobileTopBar";
import TrainingMobileStatusRail from "./TrainingMobileStatusRail";
import TrainingMobileSetupSheet, {
  type TrainingSetupTab,
} from "./TrainingMobileSetupSheet";
import "./trainingMobileHud.css";

export interface TrainingMobileHUDStats {
  readonly hits: number;
  readonly combo: number;
  readonly accuracy: number;
  readonly bestCombo?: number;
}

export interface TrainingMobileHUDProps {
  readonly width: number;
  readonly height: number;

  /* Session */
  readonly isTraining: boolean;
  readonly onStartTraining: () => void;
  readonly onStopTraining: () => void;
  readonly selectedArchetype: PlayerArchetype;
  readonly onArchetypeSelect: (archetype: PlayerArchetype) => void;
  readonly currentStance?: TrigramStance;
  /** Current trigram stance index (0-7) for the stance wheel. */
  readonly currentStanceIndex: number;
  readonly trainingMode: TrainingMode;
  readonly onModeChange: (mode: TrainingMode) => void;
  readonly onReturnToMenu: () => void;
  readonly onPlaySFX?: (sound: string) => void;

  /* Live readouts */
  readonly dummyHealth: number;
  readonly stats: TrainingMobileHUDStats;
  readonly sessionDuration: number;
  readonly distanceToDummy: number;
  readonly effectiveReach: number;

  /* Vital points */
  readonly overlayVisible: boolean;
  readonly onToggleOverlay: () => void;

  /* Technique bar */
  readonly techniques: readonly SelectableTechnique[];
  readonly player: PlayerState;
  readonly selectedIndex: number;
  readonly cooldowns: ReadonlyMap<string, number>;
  readonly onTechniqueSelect: (index: number) => void;

  /* Stance */
  readonly stanceWheelExpanded: boolean;
  readonly onToggleStanceWheel: () => void;
  readonly onStanceChange: (index: number) => void;

  /* Touch controls */
  readonly onMove: (direction: Direction | null, eventType: DPadEventType) => void;
  readonly onAttack: () => void;
  readonly onBlock: (eventType: ButtonEventType) => void;
  readonly onSwitchSide: () => void;
  readonly onGesture: (gesture: GestureEvent) => void;

  /* Feedback */
  readonly showFeedback: boolean;
  readonly feedbackMessage: string;

  /* Anatomy */
  readonly visibleAnatomyLayers: readonly AnatomyLayer[];
  readonly onAnatomyLayerToggle: (layer: AnatomyLayer) => void;
  readonly anatomyOpacity: number;
  readonly onAnatomyOpacityChange: (opacity: number) => void;
  readonly onAnatomyShowAll: () => void;
  readonly onAnatomyHideAll: () => void;

  /* Footwork */
  readonly footworkDrillType: FootworkDrill;
  readonly footworkDrillStep: number;
  readonly footworkDrillActive: boolean;
  readonly onStartFootworkDrill: (drill: FootworkDrill) => void;
  readonly onStopFootworkDrill: () => void;
  readonly onAdvanceFootworkStep: () => void;
}

/**
 * Mobile training HUD. Renders only the arena-clearance cell — the 3D canvas is
 * provided by the screen above it.
 */
export const TrainingMobileHUD: React.FC<TrainingMobileHUDProps> = ({
  width,
  height,
  isTraining,
  onStartTraining,
  onStopTraining,
  selectedArchetype,
  onArchetypeSelect,
  currentStance,
  currentStanceIndex,
  trainingMode,
  onModeChange,
  onReturnToMenu,
  onPlaySFX,
  dummyHealth,
  stats,
  sessionDuration,
  distanceToDummy,
  effectiveReach,
  overlayVisible,
  onToggleOverlay,
  techniques,
  player,
  selectedIndex,
  cooldowns,
  onTechniqueSelect,
  stanceWheelExpanded,
  onToggleStanceWheel,
  onStanceChange,
  onMove,
  onAttack,
  onBlock,
  onSwitchSide,
  onGesture,
  showFeedback,
  feedbackMessage,
  visibleAnatomyLayers,
  onAnatomyLayerToggle,
  anatomyOpacity,
  onAnatomyOpacityChange,
  onAnatomyShowAll,
  onAnatomyHideAll,
  footworkDrillType,
  footworkDrillStep,
  footworkDrillActive,
  onStartFootworkDrill,
  onStopFootworkDrill,
  onAdvanceFootworkStep,
}) => {
  const layout = useMemo(
    () => getTrainingMobileLayoutMetrics(width, height, stanceWheelExpanded),
    [height, stanceWheelExpanded, width],
  );
  const { isPortrait, controls, sidePadding } = layout;
  /** Landscape with room to spare floats the thumb clusters above the band. */
  const floatingControls = !isPortrait && !layout.controlsInBand;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<TrainingSetupTab>("mode");

  const openSheet = useCallback((tab: TrainingSetupTab) => {
    setSheetTab(tab);
    setSheetOpen(true);
  }, []);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const toggleAnatomy = useCallback(() => {
    if (sheetOpen && sheetTab === "anatomy") {
      setSheetOpen(false);
      return;
    }
    setSheetTab("anatomy");
    setSheetOpen(true);
  }, [sheetOpen, sheetTab]);

  const handleStanceSelect = useCallback(
    (index: number) => {
      onStanceChange(index);
      if (stanceWheelExpanded) onToggleStanceWheel();
    },
    [onStanceChange, onToggleStanceWheel, stanceWheelExpanded],
  );

  const gridTemplateRows = isPortrait
    ? `${layout.topBarHeight}px ${layout.statusHeight}px minmax(0, 1fr) ${layout.techniqueRowHeight}px ${layout.controlsRowHeight}px`
    : `${layout.topBarHeight}px ${layout.statusHeight}px minmax(0, 1fr) ${layout.bandHeight}px`;
  const gridTemplateAreas = isPortrait
    ? '"top" "status" "arena" "band" "controls"'
    : '"top" "status" "arena" "band"';

  const movementPad = (
    <MobileMovementPad
      embedded
      onMove={onMove}
      disabled={false}
      viewportWidth={width}
      viewportHeight={height}
    />
  );

  const stanceWheel = (
    <StanceWheelPure
      embedded
      currentStance={currentStanceIndex}
      onStanceChange={handleStanceSelect}
      expanded={stanceWheelExpanded}
      onToggle={onToggleStanceWheel}
      disabled={false}
      opacity={0.92}
      viewportWidth={width}
      viewportHeight={height}
    />
  );

  const actions = (
    <>
      {/* Always rendered: when the compact stance grid is expanded this button
          doubles as its collapse control. */}
      <StanceWheelPure
        embedded
        currentStance={currentStanceIndex}
        onStanceChange={handleStanceSelect}
        expanded={false}
        onToggle={onToggleStanceWheel}
        disabled={false}
        opacity={0.92}
        viewportWidth={width}
        viewportHeight={height}
      />
      <MobileActionButtons
        embedded
        onAttack={onAttack}
        onBlock={onBlock}
        onSwitchSide={onSwitchSide}
        disabled={false}
        viewportWidth={width}
        viewportHeight={height}
      />
    </>
  );

  // The technique bar gets exactly the width its band cell has left: the full
  // row in portrait, the space between the thumb clusters in landscape.
  const techniqueContainerWidth = Math.max(
    70,
    isPortrait || floatingControls
      ? width - sidePadding * 2 - 4
      : width -
          sidePadding * 4 -
          controls.dpadSize -
          (controls.stanceButtonSize + controls.actionGap + controls.actionWidth),
  );

  const bandCell = stanceWheelExpanded ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        pointerEvents: "auto",
      }}
      data-testid="training-mobile-stance-panel"
    >
      {stanceWheel}
      <button
        type="button"
        className="trm-icon trm-focusable"
        onClick={onToggleStanceWheel}
        aria-label="자세 휠 닫기 | Close stance wheel"
      >
        <span aria-hidden="true">✕</span>
        <span>{t("common.close")}</span>
      </button>
    </div>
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
  );

  return (
    <div
      className="trm-hud"
      data-testid="training-mobile-hud"
      data-orientation={isPortrait ? "portrait" : "landscape"}
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        gridTemplateRows,
        gridTemplateColumns: "minmax(0, 1fr)",
        gridTemplateAreas,
        boxSizing: "border-box",
        // Horizontal safe-area insets only: vertical insets are already part of
        // the measured rows, and adding them here would push the band off-screen.
        paddingRight: "env(safe-area-inset-right, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: Z_INDEX.HUD,
      }}
    >
      <TrainingMobileTopBar
        width={width}
        isTraining={isTraining}
        onStartTraining={onStartTraining}
        onStopTraining={onStopTraining}
        selectedArchetype={selectedArchetype}
        currentStance={currentStance}
        overlayVisible={overlayVisible}
        onToggleOverlay={onToggleOverlay}
        onReturnToMenu={onReturnToMenu}
        onPlaySFX={onPlaySFX}
        onOpenSetup={() => openSheet("mode")}
        anatomyExpanded={sheetOpen && sheetTab === "anatomy"}
        onToggleAnatomy={toggleAnatomy}
      />

      <div
        style={{
          gridArea: "status",
          padding: `0 ${sidePadding}px`,
          minWidth: 0,
          display: "flex",
          minHeight: 0,
        }}
      >
        <TrainingMobileStatusRail
          dummyHealth={dummyHealth}
          stats={stats}
          sessionDuration={sessionDuration}
          distanceToDummy={distanceToDummy}
          effectiveReach={effectiveReach}
          trainingMode={trainingMode}
          onOpenModeSheet={() => openSheet("mode")}
          selectedArchetype={selectedArchetype}
          onOpenArchetypeSheet={() => openSheet("archetype")}
        />
      </div>

      {/* Arena clearance: kept empty so touches reach the canvas/gesture layer.
          Only the transient feedback toast lives here. */}
      <div
        data-testid="training-mobile-arena-clearance"
        aria-hidden="true"
        style={{ gridArea: "arena", position: "relative", minHeight: 0 }}
      >
        {isTraining && showFeedback && feedbackMessage.length > 0 && (
          <div
            className="trm-toast"
            role="status"
            aria-live="polite"
            data-testid="training-mobile-feedback"
            style={{ bottom: 8 }}
          >
            {feedbackMessage}
          </div>
        )}
      </div>

      {isPortrait ? (
        <>
          <div
            className="trm-panel trm-band"
            data-testid="training-mobile-technique-band"
            style={{
              gridArea: "band",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 0,
              minHeight: 0,
              padding: `0 ${sidePadding}px`,
              boxSizing: "border-box",
              pointerEvents: "none",
            }}
          >
            <div className="trm-band-center">{bandCell}</div>
          </div>

          <div
            data-testid="training-mobile-controls"
            style={{
              gridArea: "controls",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: controls.actionGap,
              minWidth: 0,
              minHeight: 0,
              padding: `0 ${sidePadding}px`,
              boxSizing: "border-box",
              pointerEvents: "none",
            }}
          >
            <div style={{ pointerEvents: "auto" }}>{movementPad}</div>
            <div className="trm-band-actions">{actions}</div>
          </div>
        </>
      ) : (
        <>
          <div
            className="trm-panel trm-band"
            data-testid="training-mobile-bottom-band"
            style={{
              gridArea: "band",
              minWidth: 0,
              minHeight: 0,
              pointerEvents: "none",
            }}
          >
            <div
              className="trm-band-row"
              style={
                {
                  // CSS custom property drives the horizontal padding.
                  "--trm-band-padding": `${sidePadding}px`,
                  justifyContent: floatingControls ? "center" : "space-between",
                } as React.CSSProperties
              }
            >
              {!floatingControls && (
                <div style={{ pointerEvents: "auto", flex: "0 0 auto" }}>
                  {movementPad}
                </div>
              )}
              <div className="trm-band-center">{bandCell}</div>
              {!floatingControls && (
                <div className="trm-band-actions">{actions}</div>
              )}
            </div>
          </div>

          {/* Thumb clusters floating just above the band: familiar phone
              ergonomics, and the technique cards keep the full band width. */}
          {floatingControls && (
            <div
              data-testid="training-mobile-floating-controls"
              style={{
                position: "absolute",
                left: layout.sidePadding,
                right: layout.sidePadding,
                bottom: layout.floatingControlsBottom,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: controls.actionGap,
                pointerEvents: "none",
                zIndex: Z_INDEX.MOBILE_CONTROLS,
              }}
            >
              <div style={{ pointerEvents: "auto" }}>{movementPad}</div>
              <div className="trm-band-actions">{actions}</div>
            </div>
          )}
        </>
      )}

      <TrainingMobileSetupSheet
        open={sheetOpen}
        tab={sheetTab}
        onTabChange={setSheetTab}
        onClose={closeSheet}
        width={width}
        trainingMode={trainingMode}
        onModeChange={(mode) => {
          onModeChange(mode);
          // Close so the dojang is immediately visible with the new drill.
          setSheetOpen(false);
        }}
        selectedArchetype={selectedArchetype}
        onArchetypeSelect={(archetype) => {
          onArchetypeSelect(archetype);
          onPlaySFX?.("menu_select");
          setSheetOpen(false);
        }}
        visibleAnatomyLayers={visibleAnatomyLayers}
        onAnatomyLayerToggle={onAnatomyLayerToggle}
        anatomyOpacity={anatomyOpacity}
        onAnatomyOpacityChange={onAnatomyOpacityChange}
        onAnatomyShowAll={onAnatomyShowAll}
        onAnatomyHideAll={onAnatomyHideAll}
        footworkDrillType={footworkDrillType}
        footworkDrillStep={footworkDrillStep}
        footworkDrillActive={footworkDrillActive}
        onStartFootworkDrill={onStartFootworkDrill}
        onStopFootworkDrill={onStopFootworkDrill}
        onAdvanceFootworkStep={onAdvanceFootworkStep}
      />

      <GestureRecognizerPure
        onGesture={onGesture}
        enabled
        showFeedback
        showInstructions={false}
        embedded
        minSwipeDistance={50}
      />
    </div>
  );
};

export default TrainingMobileHUD;
