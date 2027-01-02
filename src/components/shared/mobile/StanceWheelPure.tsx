/**
 * StanceWheelPure Component - Pure DOM version (no Three.js/drei dependency)
 *
 * Circular 8-segment stance selector for mobile touch controls.
 * Renders OUTSIDE the Three.js Canvas (no drei `<Html>`).
 *
 * The embedded (combat HUD) layout is a compact 4×2 grid that replaces the
 * technique bar while expanded; the floating layout is a circular wheel.
 * Both share one `StanceButton` component and one press lifecycle
 * (`usePressControls`): pointer-first with capture, mouse/touch only as
 * fallbacks, so a tap can never toggle/select twice through synthesised
 * compatibility mouse events.
 *
 * WCAG 2.1 Level AA Compliance:
 * - ARIA labels for all 8 stance buttons
 * - Keyboard navigation (Tab, Enter, Arrow keys)
 * - Visible focus indicators (2px cyan border)
 * - aria-expanded state for wheel toggle
 * - role="radiogroup" for stance selection
 * - ≥48px touch targets (44px was the bare minimum, with an 8px glyph)
 *
 * @module components/mobile/StanceWheelPure
 * @category Mobile Controls
 * @korean 자세 휠 (순수 DOM)
 */

import React, { useCallback, useRef, useState } from "react";
import { KOREAN_COLORS } from "@/types/constants";
import { TRIGRAM_DATA, TRIGRAM_STANCES_ORDER } from "../../../systems/trigram/types";
import { TrigramStance } from "../../../types/common";
import { triggerHaptic } from "../../../utils/haptics";
import { getColorRGB } from "../../../utils/colorHelpers";
import {
  handleKeyboardNav,
  getFocusStyle,
  announceToScreenReader,
} from "../../../utils/accessibility";
import { createBilingualLabel } from "../../../types/AccessibilityTypes";
import { Z_INDEX } from "../../../types/LayoutTypes";
import {
  COMPACT_STANCE_BUTTON_SIZE,
  COMPACT_STANCE_GAP,
  getMobileControlMetrics,
} from "../../../utils/mobileControlLayout";
import { usePressControls } from "./usePressControls";

/**
 * Props for StanceWheelPure component
 */
export interface StanceWheelPureProps {
  /** Current stance index (0-7) */
  readonly currentStance: number;
  /** Callback when stance changes */
  readonly onStanceChange: (stanceIndex: number) => void;
  /** Whether wheel is expanded */
  readonly expanded: boolean;
  /** Callback to toggle expansion */
  readonly onToggle: () => void;
  /** Whether wheel is disabled */
  readonly disabled?: boolean;
  /** Position from bottom in pixels (default: 34 when collapsed, 100 when expanded for safe area) */
  readonly bottom?: number;
  /** Opacity of wheel (default: 0.8) */
  readonly opacity?: number;
  /** Render in a relatively positioned HUD control cell. */
  readonly embedded?: boolean;
  /** Viewport dimensions used to compact the wheel in landscape. */
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  /** Align a screen-space wheel to the right instead of the centre. */
  readonly align?: "center" | "right";
  readonly right?: number;
}

/**
 * Trigram symbols for each stance
 */
const TRIGRAM_SYMBOLS = [
  "☰",
  "☱",
  "☲",
  "☳",
  "☴",
  "☵",
  "☶",
  "☷",
] as const;

/**
 * Korean names for each stance
 */
const STANCE_KOREAN_NAMES = [
  "건", // Geon - Heaven
  "태", // Tae - Lake
  "리", // Li - Fire
  "진", // Jin - Thunder
  "손", // Son - Wind
  "감", // Gam - Water
  "간", // Gan - Mountain
  "곤", // Gon - Earth
] as const;

const STANCE_COLORS: Record<TrigramStance, number> = {
  geon: 0xffd700, // Gold - Heaven
  tae: 0x00ffff, // Cyan - Lake
  li: 0xff4444, // Red - Fire
  jin: 0xffaa00, // Orange - Thunder
  son: 0x88ff88, // Light Green - Wind
  gam: 0x0088ff, // Blue - Water
  gan: 0x8844ff, // Purple - Mountain
  gon: 0xaa6644, // Brown - Earth
};

/**
 * Get color for a specific stance
 */
const getStanceColor = (stance: TrigramStance): number =>
  STANCE_COLORS[stance] ?? KOREAN_COLORS.PRIMARY_CYAN;

interface StanceButtonProps {
  readonly index: number;
  readonly isActive: boolean;
  readonly isHovered: boolean;
  readonly focused: boolean;
  readonly disabled: boolean;
  readonly compact: boolean;
  readonly buttonSize: number;
  /** Absolute placement for the circular layout. */
  readonly placement?: React.CSSProperties;
  readonly onSelect: (stanceIndex: number) => void;
  readonly onKeyDown: (stanceIndex: number) => (e: React.KeyboardEvent) => void;
  readonly onHover: (stanceIndex: number | null) => void;
  readonly onFocusStance: (stanceIndex: number | null) => void;
}

/**
 * One stance target, shared by the compact grid and the circular wheel.
 * Owns its press lifecycle via `usePressControls`.
 */
const StanceButton: React.FC<StanceButtonProps> = ({
  index,
  isActive,
  isHovered,
  focused,
  disabled,
  compact,
  buttonSize,
  placement,
  onSelect,
  onKeyDown,
  onHover,
  onFocusStance,
}) => {
  const press = usePressControls({
    disabled,
    onStart: () => onSelect(index),
    onEnd: () => onHover(null),
  });

  const stance = TRIGRAM_STANCES_ORDER[index];
  const stanceColor = getColorRGB(getStanceColor(stance));
  const goldColor = getColorRGB(KOREAN_COLORS.ACCENT_GOLD);
  const primaryColor = getColorRGB(KOREAN_COLORS.PRIMARY_CYAN);

  return (
    <button
      type="button"
      {...press}
      onMouseEnter={() => onHover(index)}
      onMouseLeave={() => onHover(null)}
      onKeyDown={onKeyDown(index)}
      onFocus={() => onFocusStance(index)}
      onBlur={() => onFocusStance(null)}
      style={{
        position: compact ? "relative" : "absolute",
        boxSizing: "border-box",
        width: `${buttonSize}px`,
        height: `${buttonSize}px`,
        minWidth: `${buttonSize}px`,
        minHeight: `${buttonSize}px`,
        padding: 0,
        pointerEvents: "auto",
        borderRadius: compact ? 8 : "50%",
        background: isActive
          ? `rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, 0.95)`
          : `rgba(${stanceColor.r}, ${stanceColor.g}, ${stanceColor.b}, 0.8)`,
        border: `${compact ? 2 : 3}px solid ${isActive ? "#fff" : `rgba(${stanceColor.r}, ${stanceColor.g}, ${stanceColor.b}, 1)`}`,
        color: isActive ? "#000" : "#fff",
        fontWeight: "bold",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        userSelect: "none",
        touchAction: "none",
        transition: "background 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease",
        transform: !compact && (isActive || isHovered) ? "scale(1.15)" : "scale(1)",
        boxShadow: isActive
          ? `0 0 ${compact ? 12 : 25}px rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, 0.9)`
          : isHovered
            ? `0 0 15px rgba(${stanceColor.r}, ${stanceColor.g}, ${stanceColor.b}, 0.8)`
            : compact
              ? "none"
              : "0 4px 10px rgba(0, 0, 0, 0.5)",
        outline: "none",
        WebkitTapHighlightColor: "transparent",
        ...placement,
        ...getFocusStyle(focused, {
          boxShadow: `0 0 0 4px rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.5), 0 0 25px rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, 0.9)`,
          outlineColor: KOREAN_COLORS.PRIMARY_CYAN,
          outlineWidth: compact ? 2 : 3,
        }),
      }}
      aria-label={
        compact && isActive
          ? createBilingualLabel(
              `현재 자세: ${STANCE_KOREAN_NAMES[index]} ${TRIGRAM_SYMBOLS[index]}. 닫기`,
              `Close stance selector. Current stance: ${stance}`,
            ).label
          : createBilingualLabel(
              `${STANCE_KOREAN_NAMES[index]} ${TRIGRAM_SYMBOLS[index]}`,
              `${stance} stance`,
            ).label
      }
      aria-checked={isActive}
      role="radio"
      tabIndex={0}
      disabled={disabled}
      id={`stance-button-pure-${index}`}
      data-testid={`stance-button-pure-${index}`}
      data-touch-control="true"
    >
      <div style={{ fontSize: compact ? 20 : 22, lineHeight: 1 }}>
        {TRIGRAM_SYMBOLS[index]}
      </div>
      <div style={{ fontSize: compact ? 10 : 9, lineHeight: 1, marginTop: 2 }}>
        {compact && isActive ? (
          <span
            data-testid="stance-wheel-pure-close"
            aria-hidden="true"
            style={{ fontSize: 14 }}
          >
            ×
          </span>
        ) : (
          <>
            <span>{STANCE_KOREAN_NAMES[index]}</span>
            <span style={{ fontSize: 7, lineHeight: 1, opacity: 0.85 }}>
              {TRIGRAM_DATA[stance].name.english}
            </span>
          </>
        )}
      </div>
    </button>
  );
};

/**
 * StanceWheelPure Component
 *
 * Pure DOM stance selector with 8 trigram stances.
 * Features:
 * - Expandable/collapsible interface
 * - Visual stance indicator when collapsed
 * - 8 touch-optimized stance buttons when expanded
 * - Korean trigram symbols and names, color-coded by stance element
 * - Haptic feedback and screen-reader announcements on selection
 *
 * @example
 * ```tsx
 * <StanceWheelPure
 *   currentStance={player.stance}
 *   onStanceChange={(index) => handleStanceChange(index)}
 *   expanded={wheelExpanded}
 *   onToggle={() => setWheelExpanded(!wheelExpanded)}
 *   disabled={isPaused}
 * />
 * ```
 *
 * @korean 자세휠순수
 */
export const StanceWheelPure: React.FC<StanceWheelPureProps> = ({
  currentStance,
  onStanceChange,
  expanded,
  onToggle,
  disabled = false,
  bottom,
  opacity = 0.8,
  embedded = false,
  viewportWidth = 390,
  viewportHeight = 844,
  align = "center",
  right = 12,
}) => {
  const [hoveredStance, setHoveredStance] = useState<number | null>(null);
  const [focusedStance, setFocusedStance] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const togglePress = usePressControls({
    disabled,
    onStart: () => {
      onToggle();
      triggerHaptic("light");
      announceToScreenReader({
        message: createBilingualLabel(
          !expanded ? "자세 휠 열림" : "자세 휠 닫힘",
          !expanded ? "Stance wheel opened" : "Stance wheel closed",
        ).label,
        politeness: "polite",
      });
    },
    onEnd: () => {},
  });

  const handleStanceSelect = useCallback(
    (stanceIndex: number): void => {
      if (stanceIndex === currentStance) {
        onToggle();
        triggerHaptic("light");
        return;
      }

      onStanceChange(stanceIndex);
      triggerHaptic("medium");

      announceToScreenReader({
        message: createBilingualLabel(
          `자세 변경: ${STANCE_KOREAN_NAMES[stanceIndex]} ${TRIGRAM_SYMBOLS[stanceIndex]}`,
          `Stance changed to ${TRIGRAM_STANCES_ORDER[stanceIndex]}`,
        ).label,
        politeness: "polite",
      });
    },
    [currentStance, onStanceChange, onToggle],
  );

  /**
   * Handle keyboard navigation for stance buttons. Arrow keys move focus
   * within this wheel instance (scoped via rootRef, not global document).
   */
  const handleStanceKeyDown = useCallback(
    (stanceIndex: number) =>
      (e: React.KeyboardEvent): void => {
        if (disabled) return;
        handleKeyboardNav(e.nativeEvent, {
          onActivate: () => handleStanceSelect(stanceIndex),
          onCancel: () => {
            onToggle();
          },
          onNavigate: (direction) => {
            let newIndex = stanceIndex;
            if (direction === "left" || direction === "up") {
              newIndex = (stanceIndex - 1 + 8) % 8;
            } else if (direction === "right" || direction === "down") {
              newIndex = (stanceIndex + 1) % 8;
            }
            setFocusedStance(newIndex);
            requestAnimationFrame(() => {
              const button = rootRef.current?.querySelector<HTMLElement>(
                `[data-testid="stance-button-pure-${newIndex}"]`,
              );
              button?.focus();
            });
          },
        });
      },
    [disabled, handleStanceSelect, onToggle],
  );

  const dynamicBottom = bottom ?? (expanded ? 100 : 34);
  const controlMetrics = getMobileControlMetrics(
    viewportWidth,
    viewportHeight,
    embedded,
  );
  // Floating wheel sized so 56px targets sit on a 224px circle without
  // overlapping (centre distance ~67px between neighbours).
  const wheelSize = 224;
  const stanceButtonSize = embedded ? COMPACT_STANCE_BUTTON_SIZE : 56;
  const stanceRadius = wheelSize * 0.4;
  const wheelCenter = wheelSize / 2;
  const collapsedSize = controlMetrics.stanceButtonSize;

  const currentStanceColor = getColorRGB(
    getStanceColor(TRIGRAM_STANCES_ORDER[currentStance]),
  );
  const goldColor = getColorRGB(KOREAN_COLORS.ACCENT_GOLD);
  const primaryColor = getColorRGB(KOREAN_COLORS.PRIMARY_CYAN);

  const rootStyle: React.CSSProperties = embedded
    ? {
        position: "relative",
        right: "auto",
        bottom: "auto",
        left: "auto",
        transform: "none",
        width: expanded
          ? controlMetrics.expandedWheelWidth
          : collapsedSize,
        height: expanded
          ? controlMetrics.expandedWheelHeight
          : collapsedSize,
        opacity: disabled ? 0.3 : opacity,
        pointerEvents: disabled ? "none" : "auto",
        transition: "all 0.3s ease",
        zIndex: Z_INDEX.MOBILE_CONTROLS,
      }
    : {
        position: "absolute",
        bottom: `${dynamicBottom}px`,
        left: align === "right" ? "auto" : "50%",
        right: align === "right" ? `${right}px` : undefined,
        transform: align === "right" ? "none" : "translateX(-50%)",
        opacity: disabled ? 0.3 : opacity,
        pointerEvents: disabled ? "none" : "auto",
        transition: "all 0.3s ease",
        zIndex: 1000,
      };

  const radiogroupLabel = createBilingualLabel(
    "팔괘 자세 선택",
    "Eight Trigram Stance Selection",
  ).label;

  if (expanded) {
    return (
      <div
        ref={rootRef}
        style={rootStyle}
        data-testid="stance-wheel-pure-expanded"
        data-touch-control="true"
        role="radiogroup"
        aria-label={radiogroupLabel}
        aria-activedescendant={`stance-button-pure-${currentStance}`}
      >
        {embedded ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(4, ${COMPACT_STANCE_BUTTON_SIZE}px)`,
              gridTemplateRows: `repeat(2, ${COMPACT_STANCE_BUTTON_SIZE}px)`,
              gap: `${COMPACT_STANCE_GAP}px`,
              width: `${controlMetrics.expandedWheelWidth}px`,
              height: `${controlMetrics.expandedWheelHeight}px`,
              pointerEvents: "auto",
              touchAction: "none",
            }}
          >
            {TRIGRAM_STANCES_ORDER.map((stance, index) => (
              <StanceButton
                key={stance}
                index={index}
                isActive={index === currentStance}
                isHovered={index === hoveredStance}
                focused={focusedStance === index}
                disabled={disabled}
                compact
                buttonSize={COMPACT_STANCE_BUTTON_SIZE}
                onSelect={handleStanceSelect}
                onKeyDown={handleStanceKeyDown}
                onHover={setHoveredStance}
                onFocusStance={setFocusedStance}
              />
            ))}
          </div>
        ) : (
          <div
            style={{
              width: `${wheelSize}px`,
              height: `${wheelSize}px`,
              position: "relative",
            }}
          >
            {TRIGRAM_STANCES_ORDER.map((stance, index) => {
              const angle = index * 45;
              const radian = ((angle - 90) * Math.PI) / 180;
              const x = Math.cos(radian) * stanceRadius + wheelCenter;
              const y = Math.sin(radian) * stanceRadius + wheelCenter;
              return (
                <StanceButton
                  key={stance}
                  index={index}
                  isActive={index === currentStance}
                  isHovered={index === hoveredStance}
                  focused={focusedStance === index}
                  disabled={disabled}
                  compact={false}
                  buttonSize={stanceButtonSize}
                  placement={{
                    left: `${x - stanceButtonSize / 2}px`,
                    top: `${y - stanceButtonSize / 2}px`,
                  }}
                  onSelect={handleStanceSelect}
                  onKeyDown={handleStanceKeyDown}
                  onHover={setHoveredStance}
                  onFocusStance={setFocusedStance}
                />
              );
            })}

            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                fontSize: "12px",
                color: `rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.9)`,
                textShadow: "0 1px 3px rgba(0, 0, 0, 0.8)",
                fontWeight: "bold",
                textAlign: "center",
                pointerEvents: "none",
              }}
            >
              자세 선택
              <br />
              <span style={{ fontSize: "10px" }}>Stance</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      data-testid="stance-wheel-pure-collapsed"
      data-touch-control="true"
    >
      <button
        type="button"
        {...togglePress}
        onFocus={() => setFocusedStance(currentStance)}
        onBlur={() => setFocusedStance(null)}
        style={{
          width: `${collapsedSize}px`,
          height: `${collapsedSize}px`,
          pointerEvents: "auto",
          borderRadius: "50%",
          background: `rgba(${currentStanceColor.r}, ${currentStanceColor.g}, ${currentStanceColor.b}, 0.9)`,
          border: `3px solid rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, 0.9)`,
          fontSize: "28px",
          color: "#fff",
          fontWeight: "bold",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          cursor: disabled ? "not-allowed" : "pointer",
          userSelect: "none",
          touchAction: "none",
          transition: "all 0.2s ease",
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          boxShadow: `0 4px 15px rgba(0, 0, 0, 0.6), 0 0 20px rgba(${currentStanceColor.r}, ${currentStanceColor.g}, ${currentStanceColor.b}, 0.6)`,
          ...getFocusStyle(focusedStance === currentStance, {
            boxShadow: `0 0 0 4px rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.5), 0 4px 15px rgba(0, 0, 0, 0.6), 0 0 20px rgba(${currentStanceColor.r}, ${currentStanceColor.g}, ${currentStanceColor.b}, 0.6)`,
            outlineColor: KOREAN_COLORS.PRIMARY_CYAN,
            outlineWidth: 3,
          }),
        }}
        disabled={disabled}
        aria-label={createBilingualLabel(
          `현재 자세: ${STANCE_KOREAN_NAMES[currentStance]} ${TRIGRAM_SYMBOLS[currentStance]}. 자세 휠 열기`,
          `Current stance: ${TRIGRAM_STANCES_ORDER[currentStance]}. Open stance wheel`,
        ).label}
        aria-expanded={expanded}
        aria-haspopup="menu"
        data-testid="stance-wheel-pure-toggle"
        data-touch-control="true"
      >
        <div style={{ fontSize: "26px", lineHeight: 1 }}>
          {TRIGRAM_SYMBOLS[currentStance]}
        </div>
        <div style={{ fontSize: "11px", marginTop: "2px" }}>
          {STANCE_KOREAN_NAMES[currentStance]}
        </div>
      </button>
    </div>
  );
};
