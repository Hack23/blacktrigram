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
    // Derive the glow from the *merged* style so a custom outline color or
    // width does not leave a mismatched default-colored 2px shadow behind.
    boxShadow:
      customStyle?.boxShadow ??
      `0 0 0 ${style.outlineWidth}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`,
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
let liveRegionClearTimer: ReturnType<typeof setTimeout> | null = null;

/** How long an announcement stays in the live region before being cleared. */
const LIVE_REGION_CLEAR_DELAY_MS = 3000;

export function announceToScreenReader(
  announcement: ScreenReaderAnnouncement,
): void {
  const { message, politeness = "polite", delay = 0 } = announcement;

  setTimeout(() => {
    if (typeof document === "undefined") return;
    const host = document.body ?? document.documentElement;
    if (!host) return;

    // Create or get existing live region. A region removed from the DOM
    // (e.g. by a framework cleanup) is re-attached instead of writing to a
    // detached node no screen reader will ever announce.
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
    }
    if (!liveRegionInstance.isConnected) {
      host.appendChild(liveRegionInstance);
    }

    // Update politeness level if changed
    if (liveRegionInstance.getAttribute("aria-live") !== politeness) {
      liveRegionInstance.setAttribute("aria-live", politeness);
    }

    // Update message
    liveRegionInstance.textContent = message;

    // Clear the message after a delay — but cancel any pending clear from a
    // previous announcement first. Previously each announcement scheduled
    // its own clear timer, so a rapid follow-up message was erased early
    // by the previous announcement's timer.
    if (liveRegionClearTimer !== null) {
      clearTimeout(liveRegionClearTimer);
    }
    liveRegionClearTimer = setTimeout(() => {
      liveRegionClearTimer = null;
      if (liveRegionInstance) {
        liveRegionInstance.textContent = "";
      }
    }, LIVE_REGION_CLEAR_DELAY_MS);
  }, delay);
}

/* ------------------------------------------------------------------ */
/* WCAG 2.1 colour contrast helpers                                    */
/* ------------------------------------------------------------------ */

/**
 * Relative luminance of an RGB channel value, per the WCAG 2.1 definition.
 * Channels are expected to be in the 0–1 range (0 = black, 1 = white).
 *
 * @param channel - Normalized channel value
 * @returns Relative luminance contribution of that channel
 */
export function channelLuminance(channel: number): number {
  return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/**
 * Convert a hex colour (e.g. `0xffffff`) into an `{ r, g, b }` object with
 * each channel normalised to 0–1.
 *
 * @param hex - Integer hex colour value
 * @returns Normalised RGB components
 */
export function hexToRgbNormalized(hex: number): {
  r: number;
  g: number;
  b: number;
} {
  const clamped = Math.max(0, Math.min(0xffffff, Math.floor(hex)));
  return {
    r: ((clamped >> 16) & 0xff) / 255,
    g: ((clamped >> 8) & 0xff) / 255,
    b: (clamped & 0xff) / 255,
  };
}

/**
 * Compute the WCAG contrast ratio between two colours.
 * The result is a value from 1 (no contrast) to 21 (black vs white).
 *
 * @param hexA - First hex colour (0xRRGGBB)
 * @param hexB - Second hex colour (0xRRGGBB)
 * @returns Contrast ratio rounded to two decimal places
 */
export function contrastRatio(hexA: number, hexB: number): number {
  const a = hexToRgbNormalized(hexA);
  const b = hexToRgbNormalized(hexB);
  const lumaA =
    0.2126 * channelLuminance(a.r) +
    0.7152 * channelLuminance(a.g) +
    0.0722 * channelLuminance(a.b);
  const lumaB =
    0.2126 * channelLuminance(b.r) +
    0.7152 * channelLuminance(b.g) +
    0.0722 * channelLuminance(b.b);
  const lighter = Math.max(lumaA, lumaB);
  const darker = Math.min(lumaA, lumaB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/** WCAG AA minimum contrast for normal text. */
export const WCAG_AA_NORMAL_TEXT = 4.5;
/** WCAG AA minimum contrast for large text (≥18pt or 14pt bold). */
export const WCAG_AA_LARGE_TEXT = 3.0;
/** WCAG AAA minimum contrast for normal text. */
export const WCAG_AAA_NORMAL_TEXT = 7.0;

/**
 * Determine whether a foreground/background pair meets the WCAG AA contrast
 * requirement.
 *
 * @param foreground - Hex foreground colour (0xRRGGBB)
 * @param background - Hex background colour (0xRRGGBB)
 * @param largeText - Treat as large-text threshold (3:1) when true
 * @returns True if the pair meets AA contrast
 */
export function isContrastCompliant(
  foreground: number,
  background: number,
  largeText = false,
): boolean {
  return contrastRatio(foreground, background) >= (largeText ? WCAG_AA_LARGE_TEXT : WCAG_AA_NORMAL_TEXT);
}

/** A named palette pair validated for contrast. */
export interface ContrastPair {
  /** Human-readable name of the pair. */
  name: string;
  foreground: number;
  background: number;
  /** Whether this pair is expected to serve large text only. */
  largeText?: boolean;
}

/**
 * Validate a set of named foreground/background pairs against WCAG AA.
 * Returns a report describing every pair that fails, so CI can assert on it.
 *
 * @param pairs - Contrast pairs to validate
 * @returns Result with the full list and any failing pairs
 */
export function validateContrastPalette(pairs: ContrastPair[]): {
  passed: boolean;
  violations: { name: string; ratio: number; required: number }[];
  total: number;
} {
  const violations: { name: string; ratio: number; required: number }[] = [];
  for (const pair of pairs) {
    const ratio = contrastRatio(pair.foreground, pair.background);
    const required = pair.largeText ? WCAG_AA_LARGE_TEXT : WCAG_AA_NORMAL_TEXT;
    if (ratio < required) {
      violations.push({ name: pair.name, ratio, required });
    }
  }
  return {
    passed: violations.length === 0,
    violations,
    total: pairs.length,
  };
}

