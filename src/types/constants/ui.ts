/**
 * UI constants for Black Trigram Korean martial arts interface.
 *
 * @module types/constants/ui
 * @category UI Constants
 * @korean UI상수
 */

import { KOREAN_COLORS } from "./colors";

/**
 * Safe area inset defaults for notched devices
 * iOS devices: iPhone X+ have notches and home indicators
 * Android devices: Various implementations
 * 
 * @category UI Constants
 * @korean 안전영역삽입
 */
export const SAFE_AREA_INSETS = {
  TOP: 44, // Status bar and notch area
  BOTTOM: 34, // Home indicator area
  LEFT: 0, // No side notches on most devices
  RIGHT: 0, // No side notches on most devices
} as const;

/**
 * Layout dimension constants for UI components.
 *
 * @constant
 * @category UI Constants
 * @korean UI치수
 */
export const UI_DIMENSIONS = {
  HEADER_HEIGHT: 80,
  FOOTER_HEIGHT: 60,
  SIDEBAR_WIDTH: 250,
  CONTENT_PADDING: 20,

  // Button sizes
  BUTTON_SMALL: { width: 80, height: 32 },
  BUTTON_MEDIUM: { width: 120, height: 40 },
  BUTTON_LARGE: { width: 200, height: 50 },

  // Modal sizes
  MODAL_SMALL: { width: 400, height: 300 },
  MODAL_MEDIUM: { width: 600, height: 450 },
  MODAL_LARGE: { width: 800, height: 600 },

  // Default screen dimensions for fallback calculations
  DEFAULT_SCREEN_WIDTH: 1920,
  DEFAULT_SCREEN_HEIGHT: 1080,

  // Mobile touch target sizes (iOS/Android guidelines: 48px minimum)
  TOUCH_TARGET_MIN: 48,
  TOUCH_TARGET_COMFORTABLE: 56,
  TOUCH_TARGET_SPACING: 8, // Minimum spacing between touch targets
} as const;

/**
 * Z-index layer values for UI stacking context.
 *
 * @constant
 * @category UI Constants
 * @korean Z인덱스레이어
 */
export const Z_INDEX = {
  BACKGROUND: 0,
  GAME_WORLD: 100,
  UI_BACKGROUND: 200,
  UI_ELEMENTS: 300,
  MODALS: 400,
  TOOLTIPS: 500,
  DEBUG_OVERLAY: 1000,
} as const;

/**
 * Spacing values in pixels for consistent layout margins and padding.
 *
 * @constant
 * @category UI Constants
 * @korean UI간격
 */
export const SPACING = {
  XS: 4,
  SM: 8,
  MD: 16,
  LG: 24,
  XL: 32,
  XXL: 48,
  COMPACT: 12, // Mobile compact spacing
} as const;

/**
 * Border radius values in pixels for consistent rounded corners.
 *
 * @constant
 * @category UI Constants
 * @korean 테두리반경
 */
export const BORDER_RADIUS = {
  NONE: 0,
  SM: 4,
  MD: 8,
  LG: 12,
  XL: 16,
  ROUND: 9999,
} as const;

/**
 * Box shadow definitions for depth and elevation effects.
 *
 * @constant
 * @category UI Constants
 * @korean UI그림자

/**
 * Animation curve CSS transition strings for UI.
 *
 * @constant
 * @category UI Constants
 * @korean UI애니메이션타이밍

/**
 * Button state color tokens for normal, hover, pressed, and disabled states.
 *
 * @constant
 * @category UI Constants
 * @korean 버튼상태

/**
 * Health bar color thresholds for player vital display.
 *
 * @constant
 * @category UI Constants
 * @korean 체력바색상
 */
export const HEALTH_COLORS = {
  FULL: KOREAN_COLORS.POSITIVE_GREEN,
  HIGH: KOREAN_COLORS.ACCENT_YELLOW,
  MEDIUM: KOREAN_COLORS.WARNING_ORANGE,
  LOW: KOREAN_COLORS.WARNING_YELLOW,
  CRITICAL: KOREAN_COLORS.NEGATIVE_RED,
  UNCONSCIOUS: KOREAN_COLORS.UI_GRAY,
} as const;

/**
 * Status effect color tokens for positive, negative, and neutral effects.
 *
 * @constant
 * @category UI Constants
 * @korean 상태효과색상

/**
 * Combat feedback color tokens for hit, block, and special strike results.
 *
 * @constant
 * @category UI Constants
 * @korean 전투피드백색상

/**
 * UI Layout and component constants for Korean martial arts game
 */

export const UI_CONSTANTS = {
  // Layout dimensions
  HEADER_HEIGHT: 80,
  FOOTER_HEIGHT: 60,
  SIDEBAR_WIDTH: 240,
  PANEL_WIDTH: 320,

  // Component sizes
  BUTTON_HEIGHT: 48,
  BUTTON_WIDTH: 160,
  INPUT_HEIGHT: 40,
  CARD_MIN_HEIGHT: 120,

  // Spacing
  MARGIN_SMALL: 8,
  MARGIN_MEDIUM: 16,
  MARGIN_LARGE: 24,
  MARGIN_XLARGE: 32,

  // Borders and radii
  BORDER_RADIUS: 8,
  BORDER_WIDTH: 2,

  // Animation durations (ms)
  ANIMATION_FAST: 150,
  ANIMATION_NORMAL: 300,
  ANIMATION_SLOW: 500,

  // Z-index layers
  Z_BACKGROUND: 0,
  Z_CONTENT: 10,
  Z_OVERLAY: 100,
  Z_MODAL: 1000,
  Z_TOOLTIP: 2000,
} as const;
