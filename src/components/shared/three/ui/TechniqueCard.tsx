/**
 * TechniqueCard Component
 *
 * **Korean**: 기술 카드 컴포넌트 (Technique Card Component)
 *
 * Individual technique card displaying technique name, stamina cost, keyboard shortcut,
 * and availability state. Shows detailed tooltip on hover/focus with technique description.
 *
 * Uses Html overlay from @react-three/drei for positioning over 3D scene.
 *
 * @module components/shared/three/ui/TechniqueCard
 * @category Shared UI
 * @korean 기술카드
 */

import React, { useCallback, useMemo, useState } from "react";
import type { Technique } from "../../../../types";
import type { PlayerArchetype, TrigramStance } from "../../../../types/common";
import type { SelectableTechnique } from "../../../../hooks/techniqueSelection";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";
import { hexColorToCSS, hexToRgbaString } from "../../../../utils/colorUtils";
import { triggerHaptic } from "../../../../utils/haptics";
import { useHUDScale, scalePx } from "../../ui/HUDScaleContext";
import { getArchetypePhysicalAttributes } from "../../../../data/archetypePhysicalAttributes";
import { physicalReachCalculator } from "../../../../systems/physics";
import { AnimationType } from "../../../../systems/animation";
import { TRIGRAM_DATA } from "../../../../systems/trigram/types";
import { t } from "../../../../localization";
import "./HUDAnimations.css";

/**
 * Props for TechniqueCard component.
 */
export interface TechniqueCardProps {
  /** Technique to display */
  readonly technique: Technique & Partial<Pick<SelectableTechnique, "reach" | "inRange" | "mechanics">>;


  /** Whether technique is currently selected */
  readonly isSelected: boolean;

  /** Whether technique is available (sufficient resources and no cooldown) */
  readonly isAvailable: boolean;

  /** Stamina cost percentage (0-100) */
  readonly staminaCost: number;

  /** Ki cost percentage (0-100) */
  readonly kiCost: number;

  /** Remaining cooldown in milliseconds */
  readonly remainingCooldown?: number;

  /** Keyboard shortcut key */
  readonly keyboardShortcut: string;

  /** Click handler */
  readonly onClick: () => void;

  /** Hover handler */
  readonly onHover: (technique: Technique & Partial<Pick<SelectableTechnique, "reach" | "inRange" | "mechanics">> | null) => void;

  /** Whether rendering for mobile device */
  readonly isMobile: boolean;

  /** Player archetype for reach calculation (optional) */
  readonly playerArchetype?: PlayerArchetype;

  /** Player stance for reach calculation (optional) */
  readonly playerStance?: TrigramStance;
}

/**
 * TechniqueCard Component
 *
 * Displays a single technique card with Korean/English names, resource costs,
 * keyboard shortcut, and availability indicators.
 *
 * @param props - Component props
 * @returns TechniqueCard component
 */
export const TechniqueCard: React.FC<TechniqueCardProps> = ({
  technique,
  isSelected,
  isAvailable,
  staminaCost,
  kiCost,
  remainingCooldown,
  keyboardShortcut,
  onClick,
  onHover,
  isMobile,
  playerArchetype,
  playerStance,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const legacyReach = useMemo(() => {
    if (!playerArchetype || !playerStance || !technique.animation?.type) return null;
    const animationType = AnimationType.JAB; // Legacy card display; canonical reach comes from techniqueSelection.
    const attributes = getArchetypePhysicalAttributes(playerArchetype);
    const reach = physicalReachCalculator.calculateMaxReach(attributes, animationType, playerStance);
    const type = physicalReachCalculator.getTechniqueTypeFromAnimation(animationType);
    return { maxReach: (reach * 100).toFixed(1), bodyPart: type === "kick" || type === "knee" ? "Leg (다리)" : "Arm (팔)" };
  }, [playerArchetype, playerStance, technique.animation]);
  const mechanicsLabel = technique.mechanics
    ? `${technique.mechanics.leg === "front" ? "앞다리" : "뒷다리"} · ${technique.mechanics.delivery}`
    : legacyReach?.bodyPart;
  const rangeText = typeof technique.reach === "number"
    ? `${(technique.reach * 100).toFixed(1)}cm`
    : legacyReach?.maxReach ? `${legacyReach.maxReach}cm` : undefined;


  // HUD scale from context (1.0 default, 1.25/1.5 on large/4K desktops).
  const hudScale = useHUDScale();

  const cardSize = useMemo(
    () => ({
      width: scalePx(isMobile ? 70 : 90, hudScale),
      height: scalePx(isMobile ? 80 : 100, hudScale),
      fontSize: scalePx(isMobile ? 10 : 12, hudScale),
      shortcutSize: scalePx(isMobile ? 16 : 20, hudScale),
    }),
    [isMobile, hudScale]
  );

  const cooldownText = useMemo(() => {
    if (!remainingCooldown || remainingCooldown <= 0) return null;
    const seconds = Math.ceil(remainingCooldown / 1000);
    return `${seconds}s`;
  }, [remainingCooldown]);

  const backgroundColor = useMemo(() => {
    if (!isAvailable) return hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_LIGHT, 0.8);
    if (isSelected) return hexToRgbaString(KOREAN_COLORS.NEON_CYAN, 0.3);
    return hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 0.9);
  }, [isAvailable, isSelected]);

  const borderColor = useMemo(() => {
    if (!isAvailable) return hexColorToCSS(KOREAN_COLORS.UI_DISABLED_TEXT);
    if (isSelected) return hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN);
    return hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD);
  }, [isAvailable, isSelected]);

  const primaryCyanHex = useMemo(
    () => hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN),
    []
  );
  const accentGoldHex = useMemo(
    () => hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD),
    []
  );

  const boxShadow = useMemo(() => {
    if (isSelected && isAvailable) {
      return `0 0 15px ${hexToRgbaString(KOREAN_COLORS.NEON_CYAN, 0.8)}, 0 0 25px ${hexToRgbaString(KOREAN_COLORS.NEON_CYAN, 0.5)}`;
    }
    if (isAvailable) {
      return `0 0 10px ${hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.3)}, 0 2px 8px ${hexToRgbaString(KOREAN_COLORS.BLACK, 0.5)}`;
    }
    return `0 2px 8px ${hexToRgbaString(KOREAN_COLORS.BLACK, 0.5)}`;
  }, [isSelected, isAvailable]);

  const animationClass = useMemo(
    () => (isAvailable ? "hud-animated" : ""),
    [isAvailable]
  );

  const handleTouch = useCallback(
    (e: React.TouchEvent) => {
      if (!isAvailable) return;
      e.preventDefault(); // Prevent ghost click on mobile
      triggerHaptic("light");
      onClick();
    },
    [isAvailable, onClick]
  );

  return (
    <div
      role="button"
      tabIndex={isAvailable ? 0 : -1}
      aria-label={`${technique.name.korean} (${technique.name.english}). ${t("technique.stamina")}: ${staminaCost}, ${t("technique.ki")}: ${kiCost}`}
      aria-disabled={!isAvailable}
      aria-describedby={showTooltip && isAvailable ? `tooltip-${technique.id}` : undefined}
      className={animationClass}
      style={{
        position: "relative",
        width: `${cardSize.width}px`,
        height: `${cardSize.height}px`,
        backgroundColor,
        border: `2px solid ${borderColor}`,
        borderRadius: "8px",
        boxShadow,
        cursor: isAvailable ? "pointer" : "not-allowed",
        transition: "all 0.2s ease-in-out, transform 0.15s ease-out",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px",
        fontFamily: FONT_FAMILY.KOREAN,
        opacity: isAvailable ? 1 : 0.5,
        touchAction: "manipulation", // Disable double-tap zoom
        userSelect: "none", // Prevent text selection on touch
        animation: isSelected && isAvailable ? "techniqueSelected 1.5s ease-in-out infinite" : 
                   isAvailable ? "techniqueGlow 2s ease-in-out infinite" : "none",
      }}
      onClick={isAvailable ? onClick : undefined}
      onTouchEnd={handleTouch}
      onMouseEnter={() => {
        setShowTooltip(true);
        onHover(technique);
      }}
      onMouseLeave={() => {
        setShowTooltip(false);
        onHover(null);
      }}
      onFocus={() => {
        setShowTooltip(true);
        onHover(technique);
      }}
      onBlur={() => {
        setShowTooltip(false);
        onHover(null);
      }}
      data-testid={`technique-card-${technique.id}`}
    >
      {/* Keyboard Shortcut */}
      <div
        style={{
          position: "absolute",
          top: "4px",
          right: "4px",
          width: `${cardSize.shortcutSize}px`,
          height: `${cardSize.shortcutSize}px`,
          backgroundColor: hexToRgbaString(KOREAN_COLORS.BLACK, 0.7),
          border: `1px solid ${hexColorToCSS(KOREAN_COLORS.UI_GRAY)}`,
          borderRadius: "4px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: `${cardSize.fontSize}px`,
          fontWeight: "bold",
          color: isAvailable ? hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY) : hexColorToCSS(KOREAN_COLORS.UI_DISABLED_TEXT),
        }}
      >
        {keyboardShortcut}
      </div>

      {/* Technique Name (Korean) */}
      <div
        style={{
          fontSize: `${cardSize.fontSize}px`,
          fontWeight: "bold",
          color: isAvailable ? accentGoldHex : hexColorToCSS(KOREAN_COLORS.UI_GRAY),
          textAlign: "center",
          marginTop: "20px",
          lineHeight: "1.2",
        }}
      >
        {technique.name.korean}
      </div>

      {/* Technique Name (English) */}
      <div
        style={{
          fontSize: `${cardSize.fontSize - 2}px`,
          color: isAvailable ? hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) : hexColorToCSS(KOREAN_COLORS.UI_DISABLED_TEXT),
          textAlign: "center",
          marginTop: "2px",
          lineHeight: "1.1",
        }}
      >
        {technique.name.english}
      </div>

      {/* Resource Costs */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginTop: "auto",
          fontSize: `${cardSize.fontSize - 2}px`,
        }}
      >
        {/* Stamina Cost */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "2px",
            color: isAvailable ? hexColorToCSS(KOREAN_COLORS.POSITIVE_GREEN) : hexColorToCSS(KOREAN_COLORS.UI_DISABLED_TEXT),
          }}
        >
          <span>⚡</span>
          <span>{staminaCost}</span>
        </div>

        {/* Ki Cost */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "2px",
            color: isAvailable ? hexColorToCSS(KOREAN_COLORS.NEON_CYAN) : hexColorToCSS(KOREAN_COLORS.UI_DISABLED_TEXT),
          }}
        >
          <span>氣</span>
          <span>{kiCost}</span>
        </div>
      </div>

      {/* Cooldown Overlay */}
      {cooldownText && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: hexToRgbaString(KOREAN_COLORS.BLACK, 0.7),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "6px",
            fontSize: `${cardSize.shortcutSize}px`,
            fontWeight: "bold",
            color: hexColorToCSS(KOREAN_COLORS.NEGATIVE_RED),
          }}
        >
          {cooldownText}
        </div>
      )}

      {/* Tooltip */}
      {showTooltip && isAvailable && (
        <div
          id={`tooltip-${technique.id}`}
          role="tooltip"
          style={{
            position: "absolute",
            bottom: `${cardSize.height + 10}px`,
            left: "50%",
            transform: "translateX(-50%)",
            minWidth: "200px",
            maxWidth: "300px",
            padding: "10px",
            backgroundColor: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.95),
            border: `2px solid ${primaryCyanHex}`,
            borderRadius: "8px",
            fontSize: "12px",
            color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
            zIndex: 1000,
            pointerEvents: "none",
            fontFamily: FONT_FAMILY.KOREAN,
          }}
        >
          <div
            style={{
              fontWeight: "bold",
              marginBottom: "6px",
              color: accentGoldHex,
            }}
          >
            {technique.name.korean} | {technique.name.english}
          </div>
          <div
            style={{ fontSize: "11px", lineHeight: "1.4", marginBottom: "8px" }}
          >
            {technique.description.korean}
          </div>
          <div style={{ fontSize: "11px", lineHeight: "1.4", color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
            {technique.description.english}
          </div>
          <div style={{ marginTop: "8px", fontSize: "10px", color: hexColorToCSS(KOREAN_COLORS.TEXT_TERTIARY) }}>
            <div>
              {t("technique.damage")}: {technique.damage.min}-{technique.damage.max}
            </div>
            <div>
              {t("technique.cooldown")}: {technique.cooldown / 1000}s
            </div>
            {technique.requiredStance && (
              <div>
                {t("technique.stance")}:{` `}
                {TRIGRAM_DATA[technique.requiredStance].name.korean} /{" "}
                {TRIGRAM_DATA[technique.requiredStance].name.english}
              </div>
            )}
            {rangeText && (
              <>
                <div style={{ marginTop: "4px", color: primaryCyanHex, fontWeight: "bold" }}>
                  {t("technique.reach")}: {rangeText}
                </div>
                <div style={{ fontSize: "9px", color: hexColorToCSS(KOREAN_COLORS.UI_GRAY) }}>
                  {mechanicsLabel}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TechniqueCard;
