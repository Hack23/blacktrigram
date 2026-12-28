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

export interface DifficultyOption {
  readonly tier: DifficultyTier;
  readonly korean: string;
  readonly english: string;
  readonly accent: string;
}

export const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  { tier: DifficultyTier.BEGINNER, korean: "초보", english: "Beginner", accent: "#4ade80" },
  { tier: DifficultyTier.NOVICE, korean: "입문", english: "Novice", accent: "#22d3ee" },
  { tier: DifficultyTier.INTERMEDIATE, korean: "중급", english: "Inter", accent: "#facc15" },
  { tier: DifficultyTier.ADVANCED, korean: "고급", english: "Adv", accent: "#fb923c" },
  { tier: DifficultyTier.EXPERT, korean: "전문", english: "Expert", accent: "#f87171" },
] as const;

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
      aria-label="난이도 선택 | Select Difficulty"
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
        {compact ? "난이도" : "난이도 | Difficulty"}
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
