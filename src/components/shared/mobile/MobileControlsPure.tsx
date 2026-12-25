/**
 * Pure-DOM mobile controls for movement, attacks and defence.
 *
 * These controls deliberately live outside the Three.js canvas. The optional
 * `embedded` and `variant` props let the responsive combat HUD place the pad
 * and action buttons in separate grid regions without using drei `<Html>`.
 *
 * @module components/shared/mobile/MobileControlsPure
 * @category Mobile Controls
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KOREAN_COLORS, FONT_FAMILY } from "@/types/constants";
import { Z_INDEX } from "../../../types/LayoutTypes";
import { hexToRgbaString } from "../../../utils/colorUtils";
import { triggerHaptic } from "../../../utils/haptics";
import { getMobileControlMetrics } from "../../../utils/mobileControlLayout";

export type Direction =
  | "up"
  | "up-right"
  | "right"
  | "down-right"
  | "down"
  | "down-left"
  | "left"
  | "up-left";

export type DPadEventType = "start" | "end";
export type ButtonEventType = "start" | "end";
export type MobileControlVariant = "all" | "movement" | "actions";

export interface MobileControlsOverlayProps {
  readonly onMove: (
    direction: Direction | null,
    eventType: DPadEventType,
  ) => void;
  readonly onAttack: () => void;
  readonly onBlock: (eventType: ButtonEventType) => void;
  readonly onSwitchSide?: () => void;
  readonly disabled?: boolean;
  /** Screen-space offset used by the legacy floating layout. */
  readonly bottom?: number;
  readonly opacity?: number;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  /** Render only one side of the control cluster inside a HUD grid cell. */
  readonly variant?: MobileControlVariant;
  /** Use relative flow positioning instead of screen-space absolute positioning. */
  readonly embedded?: boolean;
}

interface DirectionConfig {
  readonly direction: Direction;
  readonly angle: number;
  readonly row: number;
  readonly column: number;
  readonly symbol: string;
}

const DIRECTIONS: readonly DirectionConfig[] = [
  { direction: "up", angle: 0, row: 0, column: 1, symbol: "▲" },
  { direction: "up-right", angle: 45, row: 0, column: 2, symbol: "◥" },
  { direction: "right", angle: 90, row: 1, column: 2, symbol: "▶" },
  { direction: "down-right", angle: 135, row: 2, column: 2, symbol: "◢" },
  { direction: "down", angle: 180, row: 2, column: 1, symbol: "▼" },
  { direction: "down-left", angle: 225, row: 2, column: 0, symbol: "◣" },
  { direction: "left", angle: 270, row: 1, column: 0, symbol: "◀" },
  { direction: "up-left", angle: 315, row: 0, column: 0, symbol: "◤" },
];

type ControlEvent =
  | React.PointerEvent<HTMLElement>
  | React.MouseEvent<HTMLElement>
  | React.TouchEvent<HTMLElement>;

const stopEvent = (event: ControlEvent): void => {
  event.preventDefault();
  event.stopPropagation();
};

/**
 * Floating controls by default, or a relative control cluster for a HUD grid.
 * Pointer events are primary; mouse/touch fallbacks keep the component usable
 * in older browsers and in DOM tests without double-firing on modern devices.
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
      const [activeDirection, setActiveDirection] = useState<Direction | null>(
        null,
      );
      const [attackPressed, setAttackPressed] = useState(false);
      const [blockPressed, setBlockPressed] = useState(false);
      const [switchPressed, setSwitchPressed] = useState(false);
      const activeDirectionRef = useRef<Direction | null>(null);
      const blockPressedRef = useRef(false);
      const pointerInputSeenRef = useRef(false);
      const useNewLayout = embedded || variant !== "all";
      const metrics = useMemo(
        () => getMobileControlMetrics(viewportWidth, viewportHeight, useNewLayout),
        [useNewLayout, viewportHeight, viewportWidth],
      );

      const setDirection = useCallback(
        (direction: Direction | null): void => {
          activeDirectionRef.current = direction;
          setActiveDirection(direction);
        },
        [],
      );

      const handleDPadStart = useCallback(
        (event: ControlEvent, direction: Direction) => {
          if (disabled) return;
          stopEvent(event);
          setDirection(direction);
          triggerHaptic("light");
          onMove(direction, "start");
        },
        [disabled, onMove, setDirection],
      );

      const handleDPadEnd = useCallback(
        (event: ControlEvent) => {
          stopEvent(event);
          // Always release the logical direction, even if the round ended
          // while the finger was held down.
          if (activeDirectionRef.current === null) return;
          setDirection(null);
          onMove(null, "end");
        },
        [onMove, setDirection],
      );

      const handleAttackStart = useCallback(
        (event: ControlEvent) => {
          if (disabled) return;
          stopEvent(event);
          setAttackPressed(true);
          triggerHaptic("medium");
          onAttack();
        },
        [disabled, onAttack],
      );

      const handleAttackEnd = useCallback((event: ControlEvent) => {
        stopEvent(event);
        setAttackPressed(false);
      }, []);

      const handleBlockStart = useCallback(
        (event: ControlEvent) => {
          if (disabled) return;
          stopEvent(event);
          blockPressedRef.current = true;
          setBlockPressed(true);
          triggerHaptic("light");
          onBlock("start");
        },
        [disabled, onBlock],
      );

      const handleBlockEnd = useCallback(
        (event: ControlEvent) => {
          stopEvent(event);
          const wasPressed = blockPressedRef.current;
          blockPressedRef.current = false;
          setBlockPressed(false);
          if (wasPressed) onBlock("end");
        },
        [onBlock],
      );

      const handleSwitchStart = useCallback(
        (event: ControlEvent) => {
          if (disabled) return;
          stopEvent(event);
          setSwitchPressed(true);
          triggerHaptic("light");
          onSwitchSide?.();
        },
        [disabled, onSwitchSide],
      );

      const handleSwitchEnd = useCallback((event: ControlEvent) => {
        stopEvent(event);
        setSwitchPressed(false);
      }, []);

      // A pause/round transition can disable a control before its pointerup
      // event arrives. Release movement and block, and clear pressed visuals
      // rather than leaving a synthetic input held indefinitely.
      useEffect(() => {
        if (!disabled) return;
        if (activeDirectionRef.current !== null) {
          setDirection(null);
          onMove(null, "end");
        }
        if (blockPressedRef.current) {
          blockPressedRef.current = false;
          onBlock("end");
        }
        setAttackPressed(false);
        setBlockPressed(false);
        setSwitchPressed(false);
      }, [disabled, onBlock, onMove, setDirection]);

      /**
       * Pointer capture makes a held direction continue until the finger is
       * released, even when it slides outside the small circular button.
       */
      const pressProps = useCallback(
        (
          onStart: (event: ControlEvent) => void,
          onEnd: (event: ControlEvent) => void,
        ) => ({
          onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
            pointerInputSeenRef.current = true;
            if (typeof event.currentTarget.setPointerCapture === "function") {
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // Pointer capture is an enhancement; the basic press still works.
              }
            }
            onStart(event);
          },
          onPointerUp: onEnd,
          onPointerCancel: onEnd,
          onMouseDown: (event: React.MouseEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onStart(event);
          },
          onMouseUp: (event: React.MouseEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onEnd(event);
          },
          onMouseLeave: (event: React.MouseEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onEnd(event);
          },
          onTouchStart: (event: React.TouchEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onStart(event);
          },
          onTouchEnd: (event: React.TouchEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onEnd(event);
          },
          onTouchCancel: (event: React.TouchEvent<HTMLElement>) => {
            if (!pointerInputSeenRef.current) onEnd(event);
          },
        }),
        [],
      );

      const showMovement = variant === "all" || variant === "movement";
      const showActions = variant === "all" || variant === "actions";
      const cyan = (alpha: number): string =>
        hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, alpha);
      const gold = (alpha: number): string =>
        hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, alpha);
      const dark = (alpha: number): string =>
        hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, alpha);
      const medium = (alpha: number): string =>
        hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, alpha);
      const text = (alpha = 1): string =>
        hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, alpha);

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

      const directionButtonStyle = (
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
        fontSize: "14px",
        color: isActive
          ? hexToRgbaString(KOREAN_COLORS.BLACK_SOLID, 1)
          : text(),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        touchAction: "none",
        transform: isActive && !useNewLayout ? "scale(1.15)" : "scale(1)",
        transition: "transform 0.1s ease, background 0.1s ease",
        boxShadow: isActive ? `0 0 15px ${gold(0.8)}` : "none",
        outline: "none",
        WebkitTapHighlightColor: "transparent",
      });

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
        color: text(),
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
          style={rootStyle}
          data-testid={
            variant === "all"
              ? "mobile-controls-overlay"
              : `mobile-controls-${variant}`
          }
          data-mobile-control="true"
        >
          {showMovement && (
            <div
              style={{
                position: "relative",
                width: `${metrics.dpadSize}px`,
                height: `${metrics.dpadSize}px`,
                flex: `0 0 ${metrics.dpadSize}px`,
                pointerEvents: "auto",
                touchAction: "none",
              }}
              data-testid="mobile-dpad"
              data-mobile-control="true"
            >
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: `${metrics.dpadSize * 0.9}px`,
                  height: `${metrics.dpadSize * 0.9}px`,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${dark(0.8)} 0%, ${dark(0.95)} 100%)`,
                  border: `2px solid ${cyan(0.5)}`,
                  boxShadow: `0 0 20px ${cyan(0.4)}, inset 0 0 10px ${cyan(0.2)}`,
                  pointerEvents: "none",
                }}
              />
              {DIRECTIONS.map((config) => {
                const isActive = activeDirection === config.direction;
                const radian = (config.angle - 90) * (Math.PI / 180);
                const radius = metrics.dpadSize * 0.32;
                const x = Math.cos(radian) * radius;
                const y = Math.sin(radian) * radius;
                return (
                  <button
                    key={config.direction}
                    type="button"
                    {...pressProps(
                      (event) => handleDPadStart(event, config.direction),
                      handleDPadEnd,
                    )}
                    disabled={disabled}
                    style={{
                      ...directionButtonStyle(isActive),
                      left: useNewLayout
                        ? `${config.column * metrics.directionButtonSize}px`
                        : `calc(50% + ${x}px - ${metrics.directionButtonSize / 2}px)`,
                      top: useNewLayout
                        ? `${config.row * metrics.directionButtonSize}px`
                        : `calc(50% + ${y}px - ${metrics.directionButtonSize / 2}px)`,
                    }}
                    aria-label={`이동 ${config.direction} | Move ${config.direction}`}
                    data-testid={`mobile-dpad-${config.direction}`}
                    data-touch-control="true"
                  >
                    {config.symbol}
                  </button>
                );
              })}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: activeDirection ? gold(0.9) : cyan(0.6),
                  border: `2px solid ${text(0.8)}`,
                  pointerEvents: "none",
                }}
              />
            </div>
          )}

          {showActions && (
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
                {...pressProps(handleAttackStart, handleAttackEnd)}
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
                {...pressProps(handleBlockStart, handleBlockEnd)}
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
                  {...pressProps(handleSwitchStart, handleSwitchEnd)}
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
          )}
        </div>
      );
    },
  );

MobileControlsOverlay.displayName = "MobileControlsOverlay";

export default MobileControlsOverlay;
