/**
 * Pure-DOM mobile controls for movement, attacks and defence.
 *
 * These controls deliberately live outside the Three.js canvas. Three
 * composable pieces are exported:
 *
 * - {@link MobileMovementPad} — the sliding movement pad (one hit surface;
 *   direction follows the thumb from the pad centre, centre deadzone stops
 *   without lifting, sector shapes are indicators only).
 * - {@link MobileActionButtons} — attack / block / lead-foot-switch cluster.
 * - {@link MobileControlsOverlay} — the floating all-in-one composition
 *   (training screen) and variant/embedded adapter (HUD grid cells).
 *
 * Combat's `CombatMobileHUD` uses the two clusters directly in separate
 * grid regions; training uses the overlay. Both share the exact same
 * cluster implementations — there is no second pad/actions code path.
 *
 * @module components/shared/mobile/MobileControlsPure
 * @category Mobile Controls
 * @korean 모바일컨트롤순수
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { KOREAN_COLORS, FONT_FAMILY } from "@/types/constants";
import { Z_INDEX } from "../../../types/LayoutTypes";
import { hexToRgbaString } from "../../../utils/colorUtils";
import { triggerHaptic } from "../../../utils/haptics";
import {
  getMobileControlMetrics,
  type MobileControlMetrics,
} from "../../../utils/mobileControlLayout";
import {
  DIRECTIONS,
  getDirectionConfig,
  offsetForDirection,
  type Direction,
  type DPadEventType,
} from "./dpadDirection";
import { usePressControls, type ButtonEventType } from "./usePressControls";
import { useSlidingPad } from "./useSlidingPad";

export type MobileControlVariant = "all" | "movement" | "actions";

const cyan = (alpha: number): string =>
  hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, alpha);
const gold = (alpha: number): string =>
  hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, alpha);
const dark = (alpha: number): string =>
  hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, alpha);
const medium = (alpha: number): string =>
  hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, alpha);
const textColor = (alpha = 1): string =>
  hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, alpha);

/** Geometry inputs shared by the pad, the action cluster and the overlay. */
export interface MobileClusterLayoutProps {
  /** Use embedded-HUD metrics instead of the legacy floating metrics. */
  readonly embedded?: boolean;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
}

function useClusterMetrics({
  embedded = false,
  viewportWidth = 390,
  viewportHeight = 844,
}: MobileClusterLayoutProps): MobileControlMetrics {
  return useMemo(
    () => getMobileControlMetrics(viewportWidth, viewportHeight, embedded),
    [embedded, viewportHeight, viewportWidth],
  );
}

export interface MobileMovementPadProps extends MobileClusterLayoutProps {
  readonly onMove: (
    direction: Direction | null,
    eventType: DPadEventType,
  ) => void;
  readonly disabled?: boolean;
}

/**
 * Sliding movement pad: one hit surface sized `metrics.dpadSize`, with
 * eight visual sector indicators and a thumb nub that follows the finger.
 */
export const MobileMovementPad: React.FC<MobileMovementPadProps> =
  React.memo(
    ({ onMove, disabled = false, ...layoutProps }) => {
      const metrics = useClusterMetrics(layoutProps);
      const { activeDirection, nubRef, padHandlers } = useSlidingPad({
        onMove,
        disabled,
        getPadSizePx: () => metrics.dpadSize,
        deadzonePx: metrics.dpadDeadzonePx,
      });

      const sectorIndicatorStyle = (
        isActive: boolean,
      ): React.CSSProperties => ({
        position: "absolute",
        boxSizing: "border-box",
        width: `${metrics.directionButtonSize}px`,
        height: `${metrics.directionButtonSize}px`,
        borderRadius: "50%",
        background: isActive
          ? `radial-gradient(circle, ${gold(1)} 0%, ${gold(0.7)} 100%)`
          : `radial-gradient(circle, ${medium(0.9)} 0%, ${dark(0.9)} 100%)`,
        border: `2px solid ${isActive ? gold(1) : cyan(0.7)}`,
        fontSize: `${Math.max(14, Math.round(metrics.directionButtonSize * 0.36))}px`,
        lineHeight: 1,
        color: isActive
          ? hexToRgbaString(KOREAN_COLORS.BLACK_SOLID, 1)
          : textColor(),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        // Indicators only: the pad surface owns all pointer input, so a
        // sector can never steal or double-fire a press.
        pointerEvents: "none",
        transform: isActive ? "scale(1.12)" : "scale(1)",
        transition: "transform 0.08s ease, background 0.08s ease",
        boxShadow: isActive ? `0 0 15px ${gold(0.8)}` : "none",
      });

      return (
        <div
          {...padHandlers}
          role="group"
          tabIndex={disabled ? -1 : 0}
          aria-label="이동 패드 | Movement pad. Drag, or use arrow keys or WASD"
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
          data-active-direction={activeDirection ?? "none"}
          style={{
            position: "relative",
            width: `${metrics.dpadSize}px`,
            height: `${metrics.dpadSize}px`,
            flex: `0 0 ${metrics.dpadSize}px`,
            pointerEvents: "auto",
            touchAction: "none",
            userSelect: "none",
            cursor: disabled ? "not-allowed" : "grab",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
          }}
          data-testid="mobile-dpad"
          data-mobile-control="true"
          data-touch-control="true"
        >
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: `${metrics.dpadSize * 0.92}px`,
              height: `${metrics.dpadSize * 0.92}px`,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${dark(0.8)} 0%, ${dark(0.95)} 100%)`,
              border: `2px solid ${cyan(0.5)}`,
              boxShadow: `0 0 20px ${cyan(0.4)}, inset 0 0 10px ${cyan(0.2)}`,
              pointerEvents: "none",
            }}
          />
          {DIRECTIONS.map((config) => {
            const isActive = activeDirection === config.direction;
            const offset = offsetForDirection(
              config.direction,
              metrics.dpadSize * 0.32,
            );
            return (
              <div
                key={config.direction}
                aria-hidden="true"
                style={{
                  ...sectorIndicatorStyle(isActive),
                  left: `calc(50% + ${offset.x}px - ${metrics.directionButtonSize / 2}px)`,
                  top: `calc(50% + ${offset.y}px - ${metrics.directionButtonSize / 2}px)`,
                }}
                data-testid={`mobile-dpad-${config.direction}`}
              >
                {config.symbol}
              </div>
            );
          })}
          {/* Thumb nub: follows the finger while sliding (transform is
              owned by useSlidingPad; React only paints the colours). */}
          <div
            ref={nubRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: `${Math.round(metrics.directionButtonSize * 0.62)}px`,
              height: `${Math.round(metrics.directionButtonSize * 0.62)}px`,
              borderRadius: "50%",
              background: activeDirection ? gold(0.95) : cyan(0.75),
              border: `2px solid ${textColor(0.9)}`,
              boxShadow: activeDirection
                ? `0 0 16px ${gold(0.9)}`
                : `0 0 8px ${cyan(0.5)}`,
              pointerEvents: "none",
            }}
            data-testid="mobile-dpad-nub"
          />
          <span
            aria-live="polite"
            style={{
              position: "absolute",
              width: "1px",
              height: "1px",
              overflow: "hidden",
              clip: "rect(0 0 0 0)",
              whiteSpace: "nowrap",
            }}
          >
            {activeDirection
              ? `${getDirectionConfig(activeDirection).korean} | ${getDirectionConfig(activeDirection).englishLabel}`
              : ""}
          </span>
        </div>
      );
    },
  );

MobileMovementPad.displayName = "MobileMovementPad";

export interface MobileActionButtonsProps extends MobileClusterLayoutProps {
  readonly onAttack: () => void;
  readonly onBlock: (eventType: ButtonEventType) => void;
  readonly onSwitchSide?: () => void;
  readonly disabled?: boolean;
}

/**
 * Attack / block / switch-side cluster. Block is hold-to-defend: its
 * release is reported on pointerup *and* synthesized if the cluster is
 * disabled mid-press (pause/round transition), so it can never stick.
 */
export const MobileActionButtons: React.FC<MobileActionButtonsProps> =
  React.memo(
    ({
      onAttack,
      onBlock,
      onSwitchSide,
      disabled = false,
      ...layoutProps
    }) => {
      const metrics = useClusterMetrics(layoutProps);
      const [attackPressed, setAttackPressed] = useState(false);
      const [blockPressed, setBlockPressed] = useState(false);
      const [switchPressed, setSwitchPressed] = useState(false);
      const blockPressedRef = useRef(false);

      const attackPress = usePressControls({
        disabled,
        onStart: () => {
          setAttackPressed(true);
          triggerHaptic("medium");
          onAttack();
        },
        onEnd: () => setAttackPressed(false),
      });
      const blockPress = usePressControls({
        disabled,
        onStart: () => {
          blockPressedRef.current = true;
          setBlockPressed(true);
          triggerHaptic("light");
          onBlock("start");
        },
        onEnd: () => {
          const wasPressed = blockPressedRef.current;
          blockPressedRef.current = false;
          setBlockPressed(false);
          if (wasPressed) onBlock("end");
        },
      });
      const switchPress = usePressControls({
        disabled,
        onStart: () => {
          setSwitchPressed(true);
          triggerHaptic("light");
          onSwitchSide?.();
        },
        onEnd: () => setSwitchPressed(false),
      });

      // A pause/round transition can disable the cluster before its
      // pointerup event arrives. Release block and clear pressed visuals
      // rather than leaving a synthetic input held indefinitely.
      useEffect(() => {
        if (!disabled) return;
        if (blockPressedRef.current) {
          blockPressedRef.current = false;
          onBlock("end");
        }
        setAttackPressed(false);
        setBlockPressed(false);
        setSwitchPressed(false);
      }, [disabled, onBlock]);

      const actionButtonStyle = (
        size: number,
        color: number,
        pressed: boolean,
      ): React.CSSProperties => ({
        boxSizing: "border-box",
        width: `${size}px`,
        height: `${size}px`,
        flex: `0 0 ${size}px`,
        borderRadius: "50%",
        background: pressed
          ? `radial-gradient(circle, ${hexToRgbaString(color, 1)} 0%, ${hexToRgbaString(color, 0.7)} 100%)`
          : `radial-gradient(circle, ${hexToRgbaString(color, 0.9)} 0%, ${dark(0.9)} 100%)`,
        border: `3px solid ${hexToRgbaString(color, 1)}`,
        fontSize: size >= 60 ? "26px" : "21px",
        color: textColor(),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        touchAction: "none",
        transform: pressed ? "scale(0.92)" : "scale(1)",
        transition: "transform 0.1s ease",
        boxShadow: pressed
          ? `0 0 25px ${hexToRgbaString(color, 0.9)}`
          : `0 0 15px ${hexToRgbaString(color, 0.5)}`,
        outline: "none",
        WebkitTapHighlightColor: "transparent",
        fontWeight: "bold",
        fontFamily: FONT_FAMILY.KOREAN,
      });

      return (
        <div
          style={{
            display: metrics.actionLayout === "grid" ? "grid" : "flex",
            flexDirection:
              metrics.actionLayout === "grid" ? undefined : metrics.actionLayout,
            gridTemplateColumns:
              metrics.actionLayout === "grid"
                ? `repeat(2, ${metrics.actionButtonSize}px)`
                : undefined,
            gridTemplateRows:
              metrics.actionLayout === "grid"
                ? `${metrics.actionButtonSize}px ${Math.max(metrics.blockButtonSize, metrics.switchButtonSize)}px`
                : undefined,
            justifyItems: metrics.actionLayout === "grid" ? "center" : undefined,
            alignItems: metrics.actionLayout === "row" ? "center" : "flex-end",
            gap: `${metrics.actionGap}px`,
            pointerEvents: "auto",
            touchAction: "none",
          }}
          data-testid="mobile-action-buttons"
          data-mobile-control="true"
        >
          <button
            type="button"
            {...attackPress}
            disabled={disabled}
            style={actionButtonStyle(
              metrics.actionButtonSize,
              KOREAN_COLORS.PRIMARY_RED,
              attackPressed,
            )}
            aria-label="공격 | Attack"
            data-testid="mobile-attack-button"
            data-touch-control="true"
          >
            ⚡
          </button>
          <button
            type="button"
            {...blockPress}
            disabled={disabled}
            style={actionButtonStyle(
              metrics.blockButtonSize,
              KOREAN_COLORS.PRIMARY_CYAN,
              blockPressed,
            )}
            aria-label="방어 | Block"
            data-testid="mobile-block-button"
            data-touch-control="true"
          >
            🛡️
          </button>
          {onSwitchSide && (
            <button
              type="button"
              {...switchPress}
              disabled={disabled}
              style={actionButtonStyle(
                metrics.switchButtonSize,
                KOREAN_COLORS.ACCENT_GOLD,
                switchPressed,
              )}
              aria-label="발 바꿈 | Switch Lead Foot"
              data-testid="mobile-switch-side-button"
              data-touch-control="true"
            >
              ⇄
            </button>
          )}
        </div>
      );
    },
  );

MobileActionButtons.displayName = "MobileActionButtons";

export interface MobileControlsOverlayProps {
  readonly onMove: (
    direction: Direction | null,
    eventType: DPadEventType,
  ) => void;
  readonly onAttack: () => void;
  readonly onBlock: (eventType: ButtonEventType) => void;
  readonly onSwitchSide?: () => void;
  readonly disabled?: boolean;
  /** Screen-space offset used by the floating layout. */
  readonly bottom?: number;
  readonly opacity?: number;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  /** Render only one side of the control cluster inside a HUD grid cell. */
  readonly variant?: MobileControlVariant;
  /** Use relative flow positioning instead of screen-space absolute positioning. */
  readonly embedded?: boolean;
}

/**
 * Floating controls by default (training), or a relative control cluster
 * for a HUD grid cell (combat `variant` mode). Composes the movement pad
 * and action cluster above; the clusters own their input state.
 */
export const MobileControlsOverlay: React.FC<MobileControlsOverlayProps> =
  React.memo(
    ({
      onMove,
      onAttack,
      onBlock,
      onSwitchSide,
      disabled = false,
      bottom = 160,
      opacity = 0.85,
      viewportWidth = 390,
      viewportHeight = 844,
      variant = "all",
      embedded = false,
    }) => {
      const useNewLayout = embedded || variant !== "all";
      const metrics = useMemo(
        () => getMobileControlMetrics(viewportWidth, viewportHeight, useNewLayout),
        [useNewLayout, viewportHeight, viewportWidth],
      );
      const clusterLayout: MobileClusterLayoutProps = {
        embedded: useNewLayout,
        viewportWidth,
        viewportHeight,
      };

      const rootStyle: React.CSSProperties = embedded
        ? {
            position: "relative",
            bottom: "auto",
            left: "auto",
            right: "auto",
            width:
              variant === "movement"
                ? metrics.dpadSize
                : variant === "actions"
                  ? metrics.actionWidth
                  : "100%",
            height:
              variant === "movement"
                ? metrics.dpadSize
                : variant === "actions"
                  ? metrics.actionLayout === "row"
                    ? metrics.actionButtonSize
                    : metrics.controlsHeight
                  : metrics.controlsHeight,
            display: "flex",
            justifyContent:
              variant === "movement"
                ? "center"
                : variant === "actions"
                  ? "flex-end"
                  : "space-between",
            alignItems: "flex-end",
            padding: 0,
            pointerEvents: "none",
            zIndex: Z_INDEX.MOBILE_CONTROLS,
            opacity: disabled ? 0.4 : opacity,
          }
        : {
            position: "absolute",
            bottom: `${bottom}px`,
            left: 0,
            right: 0,
            height: `${metrics.controlsHeight}px`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            padding: `0 ${metrics.sidePadding}px`,
            pointerEvents: "none",
            zIndex: useNewLayout ? Z_INDEX.MOBILE_CONTROLS : 1000,
            opacity: disabled ? 0.4 : opacity,
          };

      const showMovement = variant === "all" || variant === "movement";
      const showActions = variant === "all" || variant === "actions";

      return (
        <div
          style={rootStyle}
          data-testid={
            variant === "all"
              ? "mobile-controls-overlay"
              : `mobile-controls-${variant}`
          }
          data-mobile-control="true"
        >
          {showMovement && (
            <MobileMovementPad
              onMove={onMove}
              disabled={disabled}
              {...clusterLayout}
            />
          )}
          {showActions && (
            <MobileActionButtons
              onAttack={onAttack}
              onBlock={onBlock}
              onSwitchSide={onSwitchSide}
              disabled={disabled}
              {...clusterLayout}
            />
          )}
        </div>
      );
    },
  );

MobileControlsOverlay.displayName = "MobileControlsOverlay";

export default MobileControlsOverlay;
