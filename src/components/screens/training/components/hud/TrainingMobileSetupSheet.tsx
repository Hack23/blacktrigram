/**
 * TrainingMobileSetupSheet - the training settings that used to be desktop only.
 *
 * On mobile the desktop `TrainingRightHUD` (mode selector, footwork drills) and
 * the inline archetype row were either hidden or wrapped over the technique
 * cards. This sheet gives them one focused place with three tabs and, while it
 * is open, it also owns audio volume — which previously sat on top of the last
 * technique card.
 *
 * @module components/screens/training/components/hud/TrainingMobileSetupSheet
 * @category Training HUD
 * @korean 훈련모바일설정시트
 */

import React, { useEffect, useRef } from "react";
import { ARCHETYPE_ASSETS } from "../../../../../types/constants";
import { PlayerArchetype } from "../../../../../types/common";
import type {
  FootworkDrill,
  TrainingMode,
} from "../../hooks/useTrainingState";
import AnatomyControlsOverlayHtml from "../AnatomyControlsOverlayHtml";
import FootworkDrillsOverlayHtml from "../FootworkDrillsOverlayHtml";
import TrainingModeSelectorOverlayHtml from "../TrainingModeSelectorOverlayHtml";
import { VolumeControl } from "../../../../shared/ui/VolumeControl";
import { t } from "../../../../../localization";
import type { AnatomyLayer } from "../anatomyLayers";
import "./trainingMobileHud.css";

export type TrainingSetupTab = "mode" | "archetype" | "anatomy";

const TABS: readonly {
  readonly id: TrainingSetupTab;
  readonly korean: string;
  readonly english: string;
}[] = [
  { id: "mode", korean: "훈련 모드", english: "Mode" },
  { id: "archetype", korean: "원형", english: "Archetype" },
  { id: "anatomy", korean: "해부학", english: "Anatomy" },
];

export interface TrainingMobileSetupSheetProps {
  readonly open: boolean;
  readonly tab: TrainingSetupTab;
  readonly onTabChange: (tab: TrainingSetupTab) => void;
  readonly onClose: () => void;
  /** Viewport width, used to size the anatomy panel. */
  readonly width: number;
  readonly trainingMode: TrainingMode;
  readonly onModeChange: (mode: TrainingMode) => void;
  readonly selectedArchetype: PlayerArchetype;
  readonly onArchetypeSelect: (archetype: PlayerArchetype) => void;
  /** Anatomy layer controls. */
  readonly visibleAnatomyLayers: readonly AnatomyLayer[];
  readonly onAnatomyLayerToggle: (layer: AnatomyLayer) => void;
  readonly anatomyOpacity: number;
  readonly onAnatomyOpacityChange: (opacity: number) => void;
  readonly onAnatomyShowAll: () => void;
  readonly onAnatomyHideAll: () => void;
  /** Footwork drill controls (shown when the footwork mode is selected). */
  readonly footworkDrillType: FootworkDrill;
  readonly footworkDrillStep: number;
  readonly footworkDrillActive: boolean;
  readonly onStartFootworkDrill: (drill: FootworkDrill) => void;
  readonly onStopFootworkDrill: () => void;
  readonly onAdvanceFootworkStep: () => void;
}

/**
 * Accessible bottom-layer dialog (role="dialog", Escape to close) holding the
 * training mode, archetype and anatomy panels.
 */
export const TrainingMobileSetupSheet: React.FC<
  TrainingMobileSetupSheetProps
> = ({
  open,
  tab,
  onTabChange,
  onClose,
  width,
  trainingMode,
  onModeChange,
  selectedArchetype,
  onArchetypeSelect,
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
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const anatomyPanelWidth = Math.max(190, Math.min(width * 0.92 - 40, 420));

  return (
    <>
      <div
        className="trm-sheet-backdrop"
        data-testid="training-mobile-setup-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className="trm-panel trm-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t("training.setupTitle")}
        data-testid="training-mobile-setup-sheet"
      >
        <div className="trm-sheet-head">
          <span className="trm-sheet-title">{t("training.setupTitle")}</span>
          <button
            ref={closeRef}
            type="button"
            className="trm-icon trm-icon--danger trm-focusable"
            onClick={onClose}
            aria-label={t("training.setupCloseAria")}
            data-testid="training-mobile-setup-close"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div
          className="trm-sheet-tabs"
          role="tablist"
          aria-label={t("training.setupTabsAria")}
        >
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`trm-tab-${entry.id}`}
              className="trm-tab trm-focusable"
              aria-selected={tab === entry.id}
              aria-controls={`trm-tabpanel-${entry.id}`}
              onClick={() => onTabChange(entry.id)}
              data-testid={`training-mobile-tab-${entry.id}`}
            >
              {entry.korean} · {entry.english}
            </button>
          ))}
        </div>

        <div
          className="trm-sheet-body"
          role="tabpanel"
          id={`trm-tabpanel-${tab}`}
          aria-labelledby={`trm-tab-${tab}`}
        >
          {tab === "mode" && (
            <>
              <TrainingModeSelectorOverlayHtml
                currentMode={trainingMode}
                onModeChange={onModeChange}
                isMobile
              />
              {trainingMode === "footwork" && (
                <div style={{ marginTop: 8 }}>
                  <FootworkDrillsOverlayHtml
                    currentDrill={footworkDrillType}
                    onDrillChange={onStartFootworkDrill}
                    currentStep={footworkDrillStep}
                    onStepComplete={onAdvanceFootworkStep}
                    isActive={footworkDrillActive}
                    onToggleActive={() => {
                      if (footworkDrillActive) onStopFootworkDrill();
                      else onStartFootworkDrill(footworkDrillType);
                    }}
                    isMobile
                  />
                </div>
              )}
            </>
          )}

          {tab === "archetype" && (
            <div
              className="trm-arch-grid"
              data-testid="training-mobile-archetype-grid"
              role="group"
              aria-label={t("training.archetypeSelectAria")}
            >
              {(Object.values(PlayerArchetype) as PlayerArchetype[]).map((archetype) => {
                const asset =
                  ARCHETYPE_ASSETS[
                    archetype as keyof typeof ARCHETYPE_ASSETS
                  ];
                const selected = archetype === selectedArchetype;
                return (
                  <button
                    key={archetype}
                    type="button"
                    className="trm-arch trm-focusable"
                    aria-pressed={selected}
                    onClick={() => onArchetypeSelect(archetype)}
                    data-testid={`training-mobile-archetype-${archetype}`}
                  >
                    <span className="trm-arch-korean">
                      {asset?.name_korean ?? archetype}
                    </span>
                    <span className="trm-arch-english">
                      {selected ? `${t("common.selected")} · ` : ""}
                      {asset?.name_english ?? archetype}
                    </span>
                  </button>
                );
              })}
              <p
                className="trm-sheet-hint"
                style={{ gridColumn: "1 / -1" }}
              >
                {t("training.archetypeHint")}
              </p>
            </div>
          )}

          {tab === "anatomy" && (
            <div data-testid="training-mobile-anatomy-panel">
              <AnatomyControlsOverlayHtml
                visibleLayers={visibleAnatomyLayers}
                onLayerToggle={onAnatomyLayerToggle}
                opacity={anatomyOpacity}
                onOpacityChange={onAnatomyOpacityChange}
                onShowAll={onAnatomyShowAll}
                onHideAll={onAnatomyHideAll}
                isMobile
                width={anatomyPanelWidth}
              />
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginTop: 10,
            paddingTop: 8,
            borderTop: "1px solid rgba(0, 230, 255, 0.22)",
            flex: "0 0 auto",
          }}
        >
          <span className="trm-label">{t("training.audioLabel")}</span>
          <VolumeControl
            position="custom"
            compact
            style={{
              padding: 0,
              background: "transparent",
              border: "none",
              borderRadius: 0,
              gap: 8,
            }}
          />
        </div>
      </div>
    </>
  );
};

export default TrainingMobileSetupSheet;
