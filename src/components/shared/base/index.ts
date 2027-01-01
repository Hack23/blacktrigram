/**
 * Base Korean-themed UI components
 *
 * Provides centralized Korean cyberpunk theming components
 * to eliminate code duplication across the application.
 *
 * Enhanced with WCAG 2.1 AA accessibility features and Korean typography optimization
 *
 * @module components/base
 */

export { BaseButtonOverlayHtml } from "./BaseButtonOverlayHtml";
export type { BaseButtonOverlayHtmlProps } from "./BaseButtonOverlayHtml";

export { useKoreanTheme } from "./useKoreanTheme";
export type {
  UseKoreanThemeConfig,
  ButtonVariantConfig,
  PanelVariantConfig,
  SizeDimensions,
  TextSizeConfig,
  KoreanTypographyConfig,
  AccessibilityConfig,
} from "./useKoreanTheme";

