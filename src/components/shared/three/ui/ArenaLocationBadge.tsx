/**
 * Compact, bilingual location and stance readout for the live arena.
 *
 * The 3D dojang supplies the atmosphere; this DOM badge makes its identity
 * readable without putting another Html overlay inside the Canvas.
 *
 * @module components/shared/three/ui
 * @korean 경기장위치배지
 */

import React from "react";
import { TRIGRAM_DATA } from "../../../../systems/trigram/types";
import type { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { toHexColor } from "../../../../utils/colorHelpers";
import { getDojangTheme } from "../scene/rooftop/archetypeDojangThemes";
import type { ArenaDiscipline } from "../scene/rooftop/rooftopLayout";

export interface ArenaLocationBadgeProps {
  /** Opponent or training archetype whose dojang is active. */
  readonly archetype?: PlayerArchetype;
  readonly discipline?: ArenaDiscipline;
  /** Current stance, shown as a gameplay readout as well as on the floor. */
  readonly stance?: TrigramStance;
  /** One-line treatment for narrow mobile HUDs. */
  readonly compact?: boolean;
}

const DISCIPLINES: Readonly<Record<ArenaDiscipline, { korean: string; english: string }>> = {
  combat: { korean: "전투", english: "Combat" },
  training: { korean: "수련", english: "Training" },
};

/**
 * A non-interactive HUD element, so it never steals input from fighters or
 * touch controls. Compact mode keeps the location and stance on one line.
 */
export const ArenaLocationBadge: React.FC<ArenaLocationBadgeProps> = ({
  archetype,
  discipline = "combat",
  stance,
  compact = false,
}) => {
  const theme = getDojangTheme(archetype);
  const stanceData = stance ? TRIGRAM_DATA[stance] : undefined;
  const disciplineData = DISCIPLINES[discipline];
  const accent = toHexColor(theme.signage.primaryColor);
  const location = `${theme.nameKorean} / ${theme.nameEnglish}`;
  const stanceLabel = stanceData
    ? `${stanceData.symbol} ${stanceData.name.korean} / ${stanceData.name.english}`
    : undefined;
  const accessibleLabel = [
    location,
    `${disciplineData.korean} / ${disciplineData.english}`,
    stanceLabel,
    `${theme.signage.mottoKorean} / ${theme.signage.mottoEnglish}`,
  ].filter(Boolean).join(", ");

  return (
    <div
      data-testid="arena-location-badge"
      data-archetype={theme.archetype}
      data-discipline={discipline}
      data-stance={stance}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? 5 : 8,
        minWidth: 0,
        maxWidth: "100%",
        padding: compact ? "3px 6px" : "5px 9px",
        border: `1px solid ${accent}55`,
        borderRadius: 4,
        background: "linear-gradient(135deg, rgba(3, 10, 18, 0.9), rgba(8, 22, 29, 0.68))",
        boxShadow: `0 0 16px ${accent}20`,
        color: "#e8f7f7",
        fontFamily: "var(--font-korean), sans-serif",
        lineHeight: 1.25,
        pointerEvents: "none",
        textAlign: "left",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flex: "0 0 auto",
          width: compact ? 5 : 6,
          height: compact ? 5 : 6,
          borderRadius: "50%",
          background: accent,
          boxShadow: `0 0 9px ${accent}`,
        }}
      />
      <span style={{ minWidth: 0, overflow: "hidden" }}>
        <span
          style={{
            display: "block",
            overflow: "hidden",
            color: compact ? accent : "#f4fbfb",
            fontSize: compact ? 10 : 12,
            fontWeight: 700,
            letterSpacing: compact ? 0.2 : 0.35,
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {theme.nameKorean}
          {!compact && (
            <span style={{ color: accent, fontWeight: 400 }}>
              {" "}· {theme.nameEnglish}
            </span>
          )}
          {compact && stanceData && (
            <span style={{ color: "#b8d5d9", fontWeight: 400 }}>
              {" "}· {stanceData.symbol} {stanceData.name.korean}
            </span>
          )}
        </span>
        {!compact && (
          <span
            style={{
              display: "block",
              overflow: "hidden",
              marginTop: 2,
              color: "#b8d5d9",
              fontSize: 10,
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {disciplineData.korean} / {disciplineData.english}
            {stanceLabel && ` · ${stanceLabel}`}
            {" · "}{theme.signage.mottoKorean} / {theme.signage.mottoEnglish}
          </span>
        )}
      </span>
    </div>
  );
};

export default ArenaLocationBadge;
