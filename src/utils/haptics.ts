/**
 * Haptic Feedback Utility
 * 
 * Provides tactile feedback for mobile touch interactions
 * Uses Vibration API for physical response on button presses and combat hits
 * 
 * @module utils/haptics
 * @category Mobile Controls
 * @korean 햅틱 피드백 유틸리티
 */

/**
 * Haptic intensity levels for different interactions
 */
export type HapticIntensity = 'light' | 'medium' | 'heavy';

/**
 * Vibration patterns for different haptic intensities
 * - light: Quick tap (10ms) - UI interactions
 * - medium: Moderate pulse (50ms) - Combat actions
 * - heavy: Strong pulse (100ms) - Critical hits
 * 
 * @korean 햅틱 강도 패턴
 */
const HAPTIC_PATTERNS: Record<HapticIntensity, number[]> = {
  light: [10],
  medium: [50],
  heavy: [100],
} as const;

/**
 * Check if haptic feedback is supported by the device
 * 
 * @returns True if Vibration API is available
 * @korean 햅틱 지원 확인
 * 
 * @example
 * ```typescript
 * if (isHapticSupported()) {
 *   triggerHaptic('medium');
 * }
 * ```
 */
export function isHapticSupported(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

/**
 * Trigger haptic feedback with specified intensity
 * 
 * Provides tactile response for:
 * - Light: Menu selections, button taps
 * - Medium: Attack actions, stance changes
 * - Heavy: Critical hits, successful vital point strikes
 * 
 * Falls back gracefully if Vibration API is not supported
 * 
 * @param intensity - Haptic intensity level
 * @korean 햅틱 피드백 실행
 * 
 * @example
 * ```typescript
 * // Light feedback for UI interaction
 * triggerHaptic('light');
 * 
 * // Medium feedback for combat action
 * triggerHaptic('medium');
 * 
 * // Heavy feedback for critical hit
 * triggerHaptic('heavy');
 * ```
 * 
 */
export function triggerHaptic(intensity: HapticIntensity): void {
  if (!isHapticSupported()) {
    return;
  }

  // Guard against untyped JS callers passing an unknown intensity and pass
  // a copy so the shared pattern array can never be mutated by the callee.
  const pattern: readonly number[] | undefined = HAPTIC_PATTERNS[intensity];
  if (!pattern) {
    return;
  }

  try {
    navigator.vibrate([...pattern]);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Haptic feedback failed:', error);
    }
  }
}

