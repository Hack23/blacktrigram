/**
 * Accessibility utility functions for WCAG 2.1 Level AA compliance
 * Provides keyboard navigation, focus management, color contrast checking,
 * and screen reader support utilities
 *
 * @module utils/accessibility
 * @category Accessibility
 * @korean 접근성 유틸리티
 */

import React from "react";
import {
  FocusIndicatorStyle,
  KeyboardActions,
  ScreenReaderAnnouncement,
} from "../types/AccessibilityTypes";
import { KOREAN_COLORS } from "@/types/constants";

/**
 * Handle keyboard navigation events with WCAG compliance
 * Supports Tab, Enter, Space, Escape, Arrow keys, Home, End
 *
 * @param event - Keyboard event
 * @param actions - Actions to perform for different keys
 *
 * @example
 * ```tsx
 * <div onKeyDown={(e) => handleKeyboardNav(e, {
 *   onActivate: () => handleClick(),
 *   onCancel: () => handleClose(),
 *   onNavigate: (dir) => handleMove(dir),
 * })}>
 * ```
 */
export function handleKeyboardNav(
  event: KeyboardEvent,
  actions: KeyboardActions,
): void {
  const { key, shiftKey } = event;

  switch (key) {
    case "Enter":
    case " ":
      // Activate element (button, link, etc.)
      event.preventDefault();
      actions.onActivate?.();
      break;

    case "Escape":
      // Cancel or close action
      event.preventDefault();
      actions.onCancel?.();
      break;

    case "Tab":
      // Tab navigation (forward or backward with Shift)
      actions.onTab?.(shiftKey);
      break;

    case "ArrowUp":
      // Navigate up
      event.preventDefault();
      actions.onNavigate?.("up");
      break;

    case "ArrowDown":
      // Navigate down
      event.preventDefault();
      actions.onNavigate?.("down");
      break;

    case "ArrowLeft":
      // Navigate left
      event.preventDefault();
      actions.onNavigate?.("left");
      break;

    case "ArrowRight":
      // Navigate right
      event.preventDefault();
      actions.onNavigate?.("right");
      break;

    case "Home":
      // Jump to start
      event.preventDefault();
      actions.onJump?.("start");
      break;

    case "End":
      // Jump to end
      event.preventDefault();
      actions.onJump?.("end");
      break;
  }
}

/**
 * Get default focus indicator style (WCAG 2.1 Level AA compliant)
 * Uses 2px solid outline with high contrast cyan color
 * Computed lazily to avoid initialization order dependencies
 */
function getDefaultFocusStyle(): FocusIndicatorStyle {
  const rgb = hexToRgb(KOREAN_COLORS.PRIMARY_CYAN);
  return {
    outlineWidth: 2,
    outlineColor: KOREAN_COLORS.PRIMARY_CYAN,
    outlineOffset: 2,
    outlineStyle: "solid",
    boxShadow: `0 0 0 2px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`,
    transitionDuration: 0.2,
  };
}

/**
 * Get focus indicator CSS style object
 *
 * @param isFocused - Whether element is currently focused
 * @param customStyle - Optional custom focus style overrides
 * @returns CSS style object for focus indicator
 *
 * @example
 * ```tsx
 * const [isFocused, setIsFocused] = useState(false);
 * <button
 *   style={getFocusStyle(isFocused)}
 *   onFocus={() => setIsFocused(true)}
 *   onBlur={() => setIsFocused(false)}
 * >
 * ```
 */
export function getFocusStyle(
  isFocused: boolean,
  customStyle?: Partial<FocusIndicatorStyle>,
): React.CSSProperties {
  const defaultStyle = getDefaultFocusStyle();

  if (!isFocused) {
    return {
      // Preserve browser default focus indicator instead of 'none'
      transition: `all ${defaultStyle.transitionDuration}s ease`,
    };
  }

  const style = { ...defaultStyle, ...customStyle };
  const rgb = hexToRgb(style.outlineColor ?? KOREAN_COLORS.PRIMARY_CYAN);

  return {
    outline: `${style.outlineWidth}px ${style.outlineStyle} rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    outlineOffset: `${style.outlineOffset}px`,
    boxShadow:
      style.boxShadow ?? `0 0 0 2px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`,
    transition: `all ${style.transitionDuration}s ease`,
  };
}

/**
 * Convert hex color to RGB components
 *
 * @param hex - Hex color code (0xRRGGBB)
 * @returns RGB components
 */
function hexToRgb(hex: number): { r: number; g: number; b: number } {
  return {
    r: (hex >> 16) & 255,
    g: (hex >> 8) & 255,
    b: hex & 255,
  };
}


/**
 * Announce message to screen readers
 * Creates a live region announcement with configurable politeness
 *
 * @param announcement - Screen reader announcement configuration
 *
 * @example
 * ```typescript
 * announceToScreenReader({
 *   message: '공격 성공 | Attack successful',
 *   politeness: 'polite',
 *   delay: 100,
 * });
 * ```
 */
let liveRegionInstance: HTMLElement | null = null;

export function announceToScreenReader(
  announcement: ScreenReaderAnnouncement,
): void {
  const { message, politeness = "polite", delay = 0 } = announcement;

  setTimeout(() => {
    // Create or get existing live region
    if (!liveRegionInstance) {
      liveRegionInstance = document.createElement("div");
      liveRegionInstance.id = "sr-live-region";
      liveRegionInstance.setAttribute("aria-live", politeness);
      liveRegionInstance.setAttribute("aria-atomic", "true");
      liveRegionInstance.style.cssText = `
        position: absolute;
        left: -10000px;
        width: 1px;
        height: 1px;
        overflow: hidden;
      `;
      document.body.appendChild(liveRegionInstance);
    }

    // Update politeness level if changed
    if (liveRegionInstance.getAttribute("aria-live") !== politeness) {
      liveRegionInstance.setAttribute("aria-live", politeness);
    }

    // Update message
    liveRegionInstance.textContent = message;

    // Clear message after 3 seconds
    setTimeout(() => {
      if (liveRegionInstance) {
        liveRegionInstance.textContent = "";
      }
    }, 3000);
  }, delay);
}

