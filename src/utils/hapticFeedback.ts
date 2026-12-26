/**
 * Haptic feedback utilities for mobile touch interactions
 * 
 * Provides vibration feedback for button presses and combat actions
 * with support for different intensity levels on iOS and Android.
 * 
 * This module provides an enhanced haptic feedback API with typed intensity levels
 * and pattern support. For legacy compatibility with basic vibration patterns,
 * see src/utils/haptics.ts
 * 
 * @module utils/hapticFeedback
 * @category Mobile Utilities
 * @korean 햅틱피드백유틸리티
 */

/**
 * Haptic feedback intensity levels
 * 
 * @category Haptic Feedback
 * @korean 햅틱강도
 */
type HapticIntensity = "light" | "medium" | "heavy";

/**
 * Haptic feedback pattern configuration
 * 
 * @category Haptic Feedback
 * @korean 햅틱패턴설정
 */
interface HapticPattern {
  readonly duration: number; // Duration in milliseconds
  readonly pattern?: readonly number[]; // For Android pattern vibration
}

/**
 * Haptic patterns for different intensities
 * 
 * @category Haptic Feedback
 * @korean 햅틱패턴
 */
const HAPTIC_PATTERNS: Record<HapticIntensity, HapticPattern> = {
  light: {
    duration: 10,
    pattern: [10],
  },
  medium: {
    duration: 50,
    pattern: [50],
  },
  heavy: {
    duration: 100,
    pattern: [100],
  },
};

/**
 * Check if haptic feedback is supported
 * 
 * @returns Whether haptic feedback is available
 * 
 * @example
 * ```typescript
 * if (isHapticSupported()) {
 *   triggerHapticFeedback('medium');
 * }
 * ```
 * 
 * @korean 햅틱지원여부
 */
function isHapticSupported(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  
  // Check for modern vibrate API or webkit prefixed version
  const nav = navigator as Navigator & { webkitVibrate?: (pattern: number | number[]) => boolean };
  return "vibrate" in navigator || !!nav.webkitVibrate;
}

/**
 * Trigger haptic feedback with specified intensity
 * 
 * @param intensity - Feedback intensity level
 * @returns Whether feedback was triggered successfully
 * 
 * @example
 * ```typescript
 * // Light feedback for menu navigation
 * triggerHapticFeedback('light');
 * 
 * // Medium feedback for button press
 * triggerHapticFeedback('medium');
 * 
 * // Heavy feedback for critical hit
 * triggerHapticFeedback('heavy');
 * ```
 * 
 * @korean 햅틱피드백트리거
 */
function triggerHapticFeedback(intensity: HapticIntensity): boolean {
  if (!isHapticSupported()) {
    return false;
  }

  const pattern = HAPTIC_PATTERNS[intensity];

  try {
    // Try modern Vibration API
    if ("vibrate" in navigator) {
      return navigator.vibrate(pattern.duration);
    }

    // Try webkit prefixed version for older devices
    const nav = navigator as Navigator & { webkitVibrate?: (pattern: number | number[]) => boolean };
    if (nav.webkitVibrate) {
      return nav.webkitVibrate(pattern.duration);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn("Haptic feedback failed:", error);
    }
  }

  return false;
}

/**
 * Trigger custom haptic pattern
 * Useful for complex feedback sequences
 * 
 * @param pattern - Array of vibration durations and pauses (ms)
 * @returns Whether pattern was triggered successfully
 * 
 * @example
 * ```typescript
 * // Double tap feedback: vibrate 50ms, pause 50ms, vibrate 50ms
 * triggerHapticPattern([50, 50, 50]);
 * ```
 * 
 * @korean 햅틱패턴트리거
 */
function triggerHapticPattern(pattern: readonly number[]): boolean {
  if (!isHapticSupported()) {
    return false;
  }

  try {
    if ("vibrate" in navigator) {
      return navigator.vibrate(pattern as number[]);
    }

    // Try webkit prefixed version for older devices
    const nav = navigator as Navigator & { webkitVibrate?: (pattern: number | number[]) => boolean };
    if (nav.webkitVibrate) {
      return nav.webkitVibrate(pattern as number[]);
    }
  } catch (error) {
    console.warn("Haptic pattern failed:", error);
  }

  return false;
}

/**
 * Haptic feedback for UI interactions
 * Pre-configured patterns for common UI elements
 * 
 * @category Haptic Feedback
 * @korean UI햅틱피드백
 */
export const UIHaptics = {
  /** Button tap feedback @korean 버튼탭피드백 */
  buttonTap: () => triggerHapticFeedback("medium"),
  /** Menu hover/navigation feedback @korean 메뉴호버피드백 */
  menuHover: () => triggerHapticFeedback("light"),
  /** Stance change feedback @korean 자세변경피드백 */
  stanceChange: () => triggerHapticFeedback("light"),
  /** Attack execution feedback @korean 공격실행피드백 */
  attackExecution: () => triggerHapticFeedback("medium"),
  /** Critical hit feedback @korean 치명타피드백 */
  criticalHit: () => triggerHapticPattern([50, 30, 100]),
  /** Vital point strike feedback @korean 급소타격피드백 */
  vitalPointStrike: () => triggerHapticPattern([100, 50, 100, 50, 100]),
  /** Block/defend feedback @korean 방어피드백 */
  blockDefend: () => triggerHapticFeedback("medium"),
  /** Error/invalid action feedback @korean 오류피드백 */
  error: () => triggerHapticPattern([50, 50, 50]),
  /** Success/achievement feedback @korean 성공피드백 */
  success: () => triggerHapticPattern([30, 30, 30, 30, 100]),
} as const;

