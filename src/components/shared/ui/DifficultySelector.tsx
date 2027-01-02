/**
 * DifficultySelector - Compact bilingual difficulty tier selector (1-5).
 *
 * Used in both IntroScreen3D and CombatScreen3D so players can choose or
 * adjust AI difficulty level live in authentic Black Trigram styling.
 *
 * @module components/shared/ui
 * @korean 난이도선택기
 */

import React from "react";
import { DifficultyTier } from "../../../systems/ai/AdaptiveDifficulty";

import { DIFFICULTY_OPTIONS } from "./difficultyOptions";
import { t } from "../../../localization";

export interface DifficultySelectorProps {
  readonly value: DifficultyTier;
  readonly onChange: (tier: DifficultyTier) => void;
  readonly compact?: boolean;
  readonly className?: string;
}

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  value,
  onChange,
  compact = false,
  className,
}) => {
  return (
    <div
      className={className}
      data-testid="difficulty-selector"
      role="radiogroup"
      aria-label={t("difficulty.selectAria")}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? 4 : 6,
        padding: compact ? "3px 6px" : "6px 10px",
        borderRadius: 6,
        background: "rgba(10, 15, 18, 0.82)",
        border: "1px solid rgba(0, 255, 200, 0.35)",
        backdropFilter: "blur(6px)",
      }}
    >
      <span
        style={{
          fontSize: compact ? 10 : 11,
          fontWeight: 600,
          color: "#00ffc8",
          marginRight: compact ? 2 : 4,
          whiteSpace: "nowrap",
        }}
      >
        {t("difficulty.label")}
      </span>
      {DIFFICULTY_OPTIONS.map((option) => {
        const active = value === option.tier;
        return (
          <button
            key={option.tier}
            type="button"
            role="radio"
            aria-checked={active}
            data-testid={`difficulty-tier-${option.tier}`}
            onClick={() => onChange(option.tier)}
            title={`${option.korean} | ${option.english}`}
            style={{
              padding: compact ? "2px 6px" : "3px 8px",
              borderRadius: 4,
              border: `1px solid ${active ? option.accent : "rgba(255,255,255,0.18)"}`,
              background: active ? `${option.accent}28` : "rgba(255,255,255,0.04)",
              color: active ? option.accent : "#cbd5e1",
              fontSize: compact ? 10 : 11,
              fontWeight: active ? 700 : 500,
              cursor: "pointer",
              transition: "all 150ms ease",
              whiteSpace: "nowrap",
            }}
          >
            {compact ? option.korean : `${option.korean} ${option.english}`}
          </button>
        );
      })}
    </div>
  );
};

export default DifficultySelector;
