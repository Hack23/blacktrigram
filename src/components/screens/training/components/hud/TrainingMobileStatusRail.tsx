/**
 * TrainingMobileStatusRail - live vitals + session stats for mobile training.
 *
 * The desktop screen keeps this information in `TrainingLeftHUD` /
 * `TrainingRightHUD`, both of which are hidden on phones. Without this rail the
 * mobile HUD showed no dummy health, hit count, combo, accuracy, session time
 * or distance, which is exactly what a trainee needs while drilling.
 *
 * It renders as one scrollable line so a 260 px-tall landscape viewport keeps
 * its arena instead of giving a second and third row to statistics.
 *
 * @module components/screens/training/components/hud/TrainingMobileStatusRail
 * @category Training HUD
 * @korean 훈련모바일상태바
 */

import React from "react";
import { PlayerArchetype } from "../../../../../types/common";
import { ARCHETYPE_ASSETS } from "../../../../../types/constants";
import type { TrainingMode } from "../../hooks/useTrainingState";
import {
  TRAINING_MODE_LABELS,
  formatSessionDuration,
} from "../../trainingMobileLabels";
import { t } from "../../../../../localization";
import "./trainingMobileHud.css";

export interface TrainingMobileStatusRailProps {
  /** Dummy health remaining (0-100). */
  readonly dummyHealth: number;
  readonly stats: {
    readonly hits: number;
    readonly combo: number;
    readonly accuracy: number;
    readonly bestCombo?: number;
  };
  /** Session length in seconds. */
  readonly sessionDuration: number;
  /** Distance from the trainee to the dummy in metres. */
  readonly distanceToDummy: number;
  /** Reach of the currently selected technique in metres. */
  readonly effectiveReach: number;
  readonly trainingMode: TrainingMode;
  /** Opens the setup sheet on the mode tab. */
  readonly onOpenModeSheet: () => void;
  /** Currently selected training archetype. */
  readonly selectedArchetype: PlayerArchetype;
  /** Opens the setup sheet on the archetype tab. */
  readonly onOpenArchetypeSheet: () => void;
}

/**
 * Single-line vitals + stats rail. The mode chip doubles as the entry point for
 * the training-mode selector, which is otherwise unreachable on mobile.
 */
export const TrainingMobileStatusRail: React.FC<
  TrainingMobileStatusRailProps
> = ({
  dummyHealth,
  stats,
  sessionDuration,
  distanceToDummy,
  effectiveReach,
  trainingMode,
  onOpenModeSheet,
  selectedArchetype,
  onOpenArchetypeSheet,
}) => {
  const clampedDummy = Math.max(0, Math.min(100, dummyHealth));
  const mode = TRAINING_MODE_LABELS[trainingMode];
  const inRange = effectiveReach > 0 && distanceToDummy <= effectiveReach;
  const bestCombo = Math.max(stats.bestCombo ?? 0, stats.combo);

  return (
    <div
      className="trm-status"
      data-testid="training-mobile-status-rail"
      style={{
        flex: "1 1 auto",
        boxSizing: "border-box",
        minWidth: 0,
        pointerEvents: "auto",
      }}
    >
      <div className="trm-vitals">
        <span className="trm-vital-label" aria-hidden="true">
          {t("training.dummy")}
        </span>
        <div
          className="trm-bar"
          role="progressbar"
          aria-label="더미 체력 | Dummy health"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedDummy)}
          title={`더미 체력 | Dummy health ${Math.round(clampedDummy)}%`}
        >
          <div
            className="trm-bar-fill trm-bar-fill--dummy"
            style={{ width: `${clampedDummy}%` }}
          />
        </div>
        <span className="trm-chip-value" style={{ fontSize: 10 }}>
          {Math.round(clampedDummy)}%
        </span>
      </div>

      <div className="trm-chips" data-testid="training-mobile-stat-chips">
        <button
          type="button"
          className="trm-chip trm-chip--cyan trm-focusable"
          onClick={onOpenModeSheet}
          aria-label={`훈련 모드 변경: ${mode.korean} | Change training mode: ${mode.english}`}
          data-testid="training-mobile-mode-chip"
        >
          <span className="trm-chip-label">{t("training.mode")}</span>
          <span className="trm-chip-value">{mode.korean}</span>
        </button>

        <button
          type="button"
          className="trm-chip trm-chip--gold trm-focusable"
          onClick={onOpenArchetypeSheet}
          aria-label={`훈련 원형 변경: ${
            ARCHETYPE_ASSETS[selectedArchetype]?.name_korean ?? selectedArchetype
          } | Change training archetype: ${
            ARCHETYPE_ASSETS[selectedArchetype]?.name_english ?? selectedArchetype
          }`}
          title="원형 | Archetype"
          data-testid="training-mobile-archetype-chip"
        >
          <span className="trm-chip-label">{t("training.archetype")}</span>
          <span className="trm-chip-value">
            {ARCHETYPE_ASSETS[selectedArchetype]?.name_korean ?? selectedArchetype}
          </span>
        </button>

        <span className="trm-chip" title="명중 | Hits">
          <span className="trm-chip-label">{t("training.hits")}</span>
          <span className="trm-chip-value">{stats.hits}</span>
        </span>

        <span
          className={`trm-chip ${bestCombo > 1 ? "trm-chip--gold" : ""}`}
          title="콤보 | Combo"
        >
          <span className="trm-chip-label">{t("training.combo")}</span>
          <span className="trm-chip-value">{bestCombo}</span>
        </span>

        <span className="trm-chip" title="정확도 | Accuracy">
          <span className="trm-chip-label">{t("training.accuracy")}</span>
          <span className="trm-chip-value">{Math.round(stats.accuracy)}%</span>
        </span>

        <span className="trm-chip" title="훈련 시간 | Session time">
          <span className="trm-chip-label">{t("training.sessionTime")}</span>
          <span className="trm-chip-value">
            {formatSessionDuration(sessionDuration)}
          </span>
        </span>

        <span
          className={`trm-chip ${inRange ? "trm-chip--good" : "trm-chip--bad"}`}
          title={t("training.distanceTooltip", {
            distance: distanceToDummy.toFixed(2),
            reach: effectiveReach.toFixed(2),
          })}
          data-testid="training-mobile-distance-chip"
        >
          <span className="trm-chip-label">{t("training.distance")}</span>
          <span className="trm-chip-value">
            {distanceToDummy.toFixed(2)}m / {effectiveReach.toFixed(2)}m
          </span>
        </span>
      </div>
    </div>
  );
};

export default TrainingMobileStatusRail;
