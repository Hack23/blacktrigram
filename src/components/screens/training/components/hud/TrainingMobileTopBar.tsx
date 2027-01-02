/**
 * TrainingMobileTopBar - compact toolbar for the mobile training screen.
 *
 * One row, three slots:
 * - left: live training state (animated dot) and the start/stop action
 * - center: dojang identity (dropped below 620 px so nothing is clipped)
 * - right: anatomy, vital-point, setup and menu actions
 *
 * Replaces the desktop `TrainingTopHUD` on mobile, where the old 40 px bar
 * clipped the "훈련 진행중" badge under the "중지" button and pushed the menu
 * button outside the viewport.
 *
 * @module components/screens/training/components/hud/TrainingMobileTopBar
 * @category Training HUD
 * @korean 훈련모바일상단바
 */

import React from "react";
import type { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import { ArenaLocationBadge } from "../../../../shared/three/ui/ArenaLocationBadge";
import { t } from "../../../../../localization";
import "./trainingMobileHud.css";

export interface TrainingMobileTopBarProps {
  /** Viewport width in CSS pixels (selects compact/full wording). */
  readonly width: number;
  /** Whether a training session is running. */
  readonly isTraining: boolean;
  readonly onStartTraining: () => void;
  readonly onStopTraining: () => void;
  readonly selectedArchetype: PlayerArchetype;
  readonly currentStance?: TrigramStance;
  /** Whether the vital-point overlay is currently drawn on the dummy. */
  readonly overlayVisible: boolean;
  readonly onToggleOverlay: () => void;
  readonly onReturnToMenu: () => void;
  readonly onPlaySFX?: (sound: string) => void;
  /** Opens the training setup sheet (mode / archetype). */
  readonly onOpenSetup: () => void;
  /** Whether the anatomy tab of the setup sheet is open. */
  readonly anatomyExpanded: boolean;
  readonly onToggleAnatomy: () => void;
}

/**
 * Mobile training toolbar. All controls are ≥34 px tall touch targets and the
 * row is sized by `getTrainingMobileLayoutMetrics().topBarHeight`.
 */
export const TrainingMobileTopBar: React.FC<TrainingMobileTopBarProps> = ({
  width,
  isTraining,
  onStartTraining,
  onStopTraining,
  selectedArchetype,
  currentStance,
  overlayVisible,
  onToggleOverlay,
  onReturnToMenu,
  onPlaySFX,
  onOpenSetup,
  anatomyExpanded,
  onToggleAnatomy,
}) => {
  const showLocation = width >= 620;
  // Narrow portrait phones cannot fit four labelled buttons next to the state
  // pill; drop the Korean captions (aria-label + title keep them accessible).
  const showButtonLabels = width >= 480;

  return (
    <div
      className="trm-panel trm-topbar"
      data-testid="training-mobile-top-bar"
      style={{
        gridArea: "top",
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "0 8px",
        boxSizing: "border-box",
        minWidth: 0,
        pointerEvents: "auto",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <div
          className="trm-pill"
          data-active={isTraining}
          data-testid="training-mobile-status-pill"
          role="status"
          aria-live="polite"
          aria-label={`${isTraining ? "훈련 진행중" : "훈련 대기"} | ${
            isTraining ? "Training active" : "Standing by"
          }`}
        >
          <span className="trm-dot" aria-hidden="true" />
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="trm-korean" style={{ fontSize: 11 }}>
              {isTraining ? "훈련 진행중" : "훈련 대기"}
            </span>
            <span className="trm-pill-english">
              {isTraining ? "Training active" : "Standing by"}
            </span>
          </span>
        </div>

        <button
          type="button"
          className={`trm-icon trm-focusable ${
            isTraining ? "trm-icon--danger" : "trm-icon--start"
          }`}
          onClick={() => {
            onPlaySFX?.(isTraining ? "menu_back" : "menu_select");
            if (isTraining) onStopTraining();
            else onStartTraining();
          }}
          data-testid="training-toggle-button"
          data-training-state={isTraining ? "active" : "inactive"}
          aria-label={
            isTraining
              ? "훈련 중지 | Stop training"
              : "훈련 시작 | Start training"
          }
        >
          <span aria-hidden="true">{isTraining ? "⏹" : "▶"}</span>
          <span>{isTraining ? t("training.stop") : t("training.start")}</span>
        </button>
      </div>

      <div
        style={{
          flex: "1 1 auto",
          display: "flex",
          justifyContent: "center",
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        {showLocation && (
          <ArenaLocationBadge
            archetype={selectedArchetype}
            discipline="training"
            stance={currentStance}
            compact
          />
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 5,
          flex: "0 0 auto",
        }}
      >
        <button
          type="button"
          className="trm-icon trm-focusable"
          onClick={onToggleAnatomy}
          aria-expanded={anatomyExpanded}
          aria-label="해부학 레이어 | Anatomy layers"
          title="해부학 | Anatomy"
          data-testid="training-toggle-anatomy"
        >
          <span aria-hidden="true">🦴</span>
          {showButtonLabels && <span>{t("training.anatomy")}</span>}
        </button>

        <button
          type="button"
          className="trm-icon trm-focusable"
          onClick={onToggleOverlay}
          aria-pressed={overlayVisible}
          aria-label="급소 표시 | Toggle vital points"
          title="급소 | Targets"
          data-testid="training-toggle-targets"
        >
          <span aria-hidden="true">◎</span>
          {showButtonLabels && <span>{t("training.vitalPoints")}</span>}
        </button>

        <button
          type="button"
          className="trm-icon trm-focusable"
          onClick={onOpenSetup}
          aria-label="훈련 설정 | Training setup"
          title="훈련 설정 | Training setup"
          data-testid="training-toggle-setup"
        >
          <span aria-hidden="true">⚙</span>
          {showButtonLabels && <span>{t("training.setup")}</span>}
        </button>

        <button
          type="button"
          className="trm-icon trm-icon--danger trm-focusable"
          onClick={onReturnToMenu}
          aria-label="메뉴로 돌아가기 | Return to menu"
          title="메뉴 | Menu"
          data-testid="return-to-menu-button"
        >
          <span aria-hidden="true">⏏</span>
          {showButtonLabels && <span>{t("training.menu")}</span>}
        </button>
      </div>
    </div>
  );
};

export default TrainingMobileTopBar;
