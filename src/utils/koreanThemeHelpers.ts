/**
 * Korean Theme Helper Utilities for HTML Overlays
 *
 * Provides consistent Korean martial arts cyberpunk theming across all HTML overlay components.
 * These utilities ensure color consistency, bilingual text formatting, and responsive spacing.
 *
 * @module utils/koreanThemeHelpers
 * @category UI Utilities
 * @korean 한국테마도우미
 */

import { KOREAN_COLORS, FONT_FAMILY } from "@/types/constants";
import { SPACING, BORDER_RADIUS } from "../types/constants/ui";
import { hexToRgbaString } from "./colorUtils";
import {
  getNeonGlowEffect,
  getNeonTextShadow,
  getLayeredDepthEffect,
  getCyberpunkGradient,
  getSmoothTransition,
  getKoreanFontOptimization,
  getHoverStateStyles,
  getFocusStateStyles,
  getBackdropBlurEffect,
  combineShadowEffects,
  type GlowIntensity,
  type HoverAnimationType,
} from "./visualEffects";

/**
 * Bilingual text format options
 * @korean 이중언어형식
 */
type BilingualFormat = "pipe" | "parentheses" | "bracket" | "slash";

/**
 * Button variant types for Korean theme
 * @korean 버튼변형
 */
type KoreanButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "success"
  | "warning";

/**
 * Responsive spacing size
 * @korean 반응형간격크기
 */
type SpacingSize = "xs" | "sm" | "md" | "lg" | "xl" | "xxl";

/**
 * Enhanced overlay styles configuration
 * @korean 향상된오버레이스타일설정
 */
interface EnhancedOverlayConfig {
  readonly opacity?: number;
  readonly glowIntensity?: GlowIntensity;
  readonly includeGradient?: boolean;
  readonly includeBackdropBlur?: boolean;
  readonly depthLayers?: number;
}

/**
 * Base styles for all Korean-themed overlays
 *
 * Provides consistent dark background with cyan/gold accents
 *
 * @param opacity - Background opacity (0-1), default 0.9
 * @returns React.CSSProperties object with Korean theme
 *
 * @example
 * ```tsx
 * <div style={getKoreanOverlayBaseStyles(0.95)}>
 *   Content
 * </div>
 * ```
 *
 * @korean 한국오버레이기본스타일얻기
 */
function getKoreanOverlayBaseStyles(
  opacity: number = 0.9,
): React.CSSProperties {
  return {
    backgroundColor: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, opacity),
    border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.8)}`,
    borderRadius: `${BORDER_RADIUS.MD}px`,
    fontFamily: FONT_FAMILY.KOREAN,
    color: hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY),
    boxShadow: `0 4px 20px ${hexToRgbaString(KOREAN_COLORS.BLACK_SOLID, 0.5)}`,
  };
}

/**
 * Enhanced Korean overlay styles with visual effects
 *
 * Provides advanced cyberpunk styling with neon glow, depth effects,
 * gradients, and backdrop blur for Korean-themed overlays.
 *
 * @param config - Enhanced overlay configuration
 * @returns React.CSSProperties with advanced visual effects
 *
 * @example
 * ```tsx
 * const styles = getEnhancedKoreanOverlayStyles({
 *   opacity: 0.95,
 *   glowIntensity: 'medium',
 *   includeGradient: true,
 *   includeBackdropBlur: true,
 *   depthLayers: 3,
 * });
 * <div style={styles}>Enhanced Content</div>
 * ```
 *
 * @korean 향상된한국오버레이스타일얻기
 */
export function getEnhancedKoreanOverlayStyles(
  config: EnhancedOverlayConfig = {},
): React.CSSProperties {
  const {
    opacity = 0.9,
    glowIntensity = "medium",
    includeGradient = false,
    includeBackdropBlur = false,
    depthLayers = 2,
  } = config;

  // Base styles
  const baseStyles = getKoreanOverlayBaseStyles(opacity);

  // Neon glow effect
  const neonGlow = getNeonGlowEffect(
    KOREAN_COLORS.PRIMARY_CYAN,
    glowIntensity,
    true,
  );

  // Depth effect
  const depthShadow = getLayeredDepthEffect({
    layers: depthLayers,
    baseOffset: 2,
    baseBlur: 4,
    color: KOREAN_COLORS.BLACK_SOLID,
    opacity: 0.5,
  });

  // Combine shadows
  const boxShadow = combineShadowEffects([neonGlow, depthShadow]);

  // Optional gradient background
  let background = baseStyles.backgroundColor;
  if (includeGradient) {
    const gradient = getCyberpunkGradient(
      KOREAN_COLORS.PRIMARY_CYAN,
      KOREAN_COLORS.UI_BACKGROUND_DARK,
      135,
    );
    background = `${gradient}, ${background}`;
  }

  // Optional backdrop blur
  const backdropStyles = includeBackdropBlur
    ? getBackdropBlurEffect(10, 1.5)
    : {};

  // Combine all styles
  return {
    ...baseStyles,
    ...backdropStyles,
    background,
    boxShadow,
    transition: getSmoothTransition("all", "normal"),
    ...getKoreanFontOptimization(16, "normal"),
  };
}

/**
 * Format bilingual text with Korean and English
 *
 * Supports multiple formatting styles:
 * - pipe: "한글 | English"
 * - parentheses: "한글 (English)"
 * - bracket: "한글 [English]"
 * - slash: "한글 / English"
 *
 * @param korean - Korean text
 * @param english - English text
 * @param format - Format style, default "pipe"
 * @returns Formatted bilingual string
 *
 * @example
 * ```tsx
 * formatBilingualText('공격', 'Attack', 'pipe') // "공격 | Attack"
 * formatBilingualText('방어', 'Defense', 'parentheses') // "방어 (Defense)"
 * ```
 *
 * @korean 이중언어텍스트형식화
 */
export function formatBilingualText(
  korean: string,
  english: string,
  format: BilingualFormat = "pipe",
): string {
  switch (format) {
    case "pipe":
      return `${korean} | ${english}`;
    case "parentheses":
      return `${korean} (${english})`;
    case "bracket":
      return `${korean} [${english}]`;
    case "slash":
      return `${korean} / ${english}`;
    default:
      return `${korean} | ${english}`;
  }
}

/**
 * Get Korean button styles with variant support
 *
 * Returns consistent button styling based on variant:
 * - primary: Cyan border, gold text
 * - secondary: Gold border, white text
 * - danger: Red border, red text
 * - success: Green border, green text
 * - warning: Orange border, orange text
 *
 * @param variant - Button variant type
 * @param isHovered - Whether button is hovered
 * @param isPressed - Whether button is pressed
 * @returns React.CSSProperties for button
 *
 * @example
 * ```tsx
 * <button style={getKoreanButtonStyles('primary', isHovered, isPressed)}>
 *   {formatBilingualText('확인', 'Confirm')}
 * </button>
 * ```
 *
 * @korean 한국버튼스타일얻기
 */
function getKoreanButtonStyles(
  variant: KoreanButtonVariant = "primary",
  isHovered: boolean = false,
  isPressed: boolean = false,
): React.CSSProperties {
  // Variant-specific colors
  const variantColors = {
    primary: {
      border: KOREAN_COLORS.PRIMARY_CYAN,
      text: KOREAN_COLORS.ACCENT_GOLD,
      hoverBg: KOREAN_COLORS.PRIMARY_CYAN,
    },
    secondary: {
      border: KOREAN_COLORS.ACCENT_GOLD,
      text: KOREAN_COLORS.TEXT_PRIMARY,
      hoverBg: KOREAN_COLORS.ACCENT_GOLD,
    },
    danger: {
      border: KOREAN_COLORS.ACCENT_RED,
      text: KOREAN_COLORS.ACCENT_RED,
      hoverBg: KOREAN_COLORS.ACCENT_RED,
    },
    success: {
      border: KOREAN_COLORS.ACCENT_GREEN,
      text: KOREAN_COLORS.ACCENT_GREEN,
      hoverBg: KOREAN_COLORS.ACCENT_GREEN,
    },
    warning: {
      border: KOREAN_COLORS.WARNING_ORANGE,
      text: KOREAN_COLORS.WARNING_ORANGE,
      hoverBg: KOREAN_COLORS.WARNING_ORANGE,
    },
  };

  const colors = variantColors[variant];

  let backgroundColor = hexToRgbaString(
    KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
    0.9,
  );
  let borderColor = hexToRgbaString(colors.border, 0.8);
  const textColor = hexToRgbaString(colors.text);
  let boxShadow = "none";
  let transform = "scale(1)";

  if (isPressed) {
    backgroundColor = hexToRgbaString(colors.hoverBg, 0.2);
    transform = "scale(0.98)";
  } else if (isHovered) {
    backgroundColor = hexToRgbaString(colors.hoverBg, 0.1);
    borderColor = hexToRgbaString(colors.border, 1.0);
    boxShadow = `0 0 10px ${hexToRgbaString(colors.border, 0.5)}`;
  }

  return {
    backgroundColor,
    border: `2px solid ${borderColor}`,
    borderRadius: `${BORDER_RADIUS.SM}px`,
    color: textColor,
    fontFamily: FONT_FAMILY.KOREAN,
    fontWeight: "bold",
    padding: `${SPACING.SM}px ${SPACING.MD}px`,
    cursor: "pointer",
    transition: "all 0.2s ease",
    userSelect: "none",
    WebkitUserSelect: "none",
    boxShadow,
    transform,
    textShadow: `0 2px 4px ${hexToRgbaString(KOREAN_COLORS.BLACK_SOLID, 0.5)}`,
  };
}

/**
 * Enhanced Korean button configuration
 * @korean 향상된한국버튼설정
 */
interface EnhancedButtonConfig {
  readonly variant?: KoreanButtonVariant;
  readonly isHovered?: boolean;
  readonly isPressed?: boolean;
  readonly isFocused?: boolean;
  readonly glowIntensity?: GlowIntensity;
  readonly hoverAnimation?: HoverAnimationType;
}

/**
 * Get enhanced Korean button styles with neon glow
 *
 * Provides advanced button styling with cyberpunk neon effects,
 * smooth transitions, and Korean font optimization.
 *
 * @param config - Enhanced button configuration
 * @returns React.CSSProperties with neon glow effects
 *
 * @example
 * ```tsx
 * const buttonStyle = getKoreanButtonWithGlow({
 *   variant: 'primary',
 *   isHovered: true,
 *   glowIntensity: 'strong',
 *   hoverAnimation: 'combined',
 * });
 * <button style={buttonStyle}>
 *   {formatBilingualText('공격', 'Attack')}
 * </button>
 * ```
 *
 * @korean 네온글로우한국버튼스타일얻기
 */
export function getKoreanButtonWithGlow(
  config: EnhancedButtonConfig = {},
): React.CSSProperties {
  const {
    variant = "primary",
    isHovered = false,
    isPressed = false,
    isFocused = false,
    glowIntensity = "medium",
    hoverAnimation = "combined",
  } = config;

  // Get base button styles
  const baseStyles = getKoreanButtonStyles(variant, false, isPressed);

  // Variant-specific glow colors
  const glowColors = {
    primary: KOREAN_COLORS.PRIMARY_CYAN,
    secondary: KOREAN_COLORS.ACCENT_GOLD,
    danger: KOREAN_COLORS.ACCENT_RED,
    success: KOREAN_COLORS.ACCENT_GREEN,
    warning: KOREAN_COLORS.WARNING_ORANGE,
  };

  const glowColor = glowColors[variant];

  // Hover state with visual effects
  let hoverStyles: React.CSSProperties = {};
  if (isHovered) {
    hoverStyles = getHoverStateStyles(glowColor, hoverAnimation, glowIntensity);
  }

  // Focus state
  let focusStyles: React.CSSProperties = {};
  if (isFocused) {
    focusStyles = getFocusStateStyles(glowColor, true);
  }

  // Extract font size from base styles (getKoreanButtonStyles always returns number | string)
  const baseFontSize =
    typeof baseStyles.fontSize === "number"
      ? baseStyles.fontSize
      : parseInt(String(baseStyles.fontSize), 10) || 14;

  // Neon text glow for button text
  const textGlow = getNeonTextShadow(
    glowColor,
    isHovered ? "medium" : "subtle",
  );

  // Korean font optimization
  const fontOptimization = getKoreanFontOptimization(baseFontSize, "bold");

  return {
    ...baseStyles,
    ...fontOptimization,
    ...hoverStyles,
    ...focusStyles,
    textShadow: textGlow,
    transition: getSmoothTransition("all", "normal"),
  };
}

/**
 * Get button visual effects only (no color/background/border)
 *
 * Extracts only visual effects (boxShadow, transition, transform, textShadow) from
 * getKoreanButtonWithGlow without color-related properties. This is useful for cases
 * where buttons need custom colors (e.g., menu selection states) but want to preserve
 * the visual effects system.
 *
 * This function provides an explicit contract for visual effects extraction, preventing
 * fragile coupling that could occur with destructuring patterns. If getKoreanButtonWithGlow
 * adds new visual effect properties in the future, they should be explicitly added here.
 *
 * **Intentionally Excluded Properties:**
 * - Layout: fontSize, fontFamily, fontWeight, padding, width, height, cursor
 * - Typography: letterSpacing, lineHeight, textRendering, WebkitFontSmoothing, MozOsxFontSmoothing
 * - Colors: color, background, backgroundColor, border, borderColor
 *
 * **Included Visual Effects:**
 * - boxShadow: Neon glow effects
 * - transition: Smooth state changes (0.2s ease)
 * - transform: Hover/press animations (scale)
 * - textShadow: Text glow effects
 *
 * **Note:** If getKoreanButtonWithGlow adds new visual effect properties (e.g., 'filter',
 * 'opacity', 'willChange', 'backdropFilter'), they must be explicitly added to this function's
 * return type and extraction logic to maintain the explicit contract.
 *
 * @param config - Same configuration as getKoreanButtonWithGlow
 * @returns React.CSSProperties with only visual effects (boxShadow, transition, transform, textShadow)
 *
 * @example
 * ```tsx
 * const visualEffects = getButtonVisualEffectsOnly({
 *   variant: 'primary',
 *   glowIntensity: 'strong',
 *   hoverAnimation: 'combined'
 * });
 *
 * <button style={{
 *   ...visualEffects,
 *   color: customColor,        // Apply custom colors
 *   background: customBg,
 *   border: customBorder
 * }}>
 *   Custom Button
 * </button>
 * ```
 *
 * @korean 버튼시각효과만얻기
 */
export function getButtonVisualEffectsOnly(
  config: Parameters<typeof getKoreanButtonWithGlow>[0],
): Pick<
  React.CSSProperties,
  "boxShadow" | "transition" | "transform" | "textShadow"
> {
  const fullStyles = getKoreanButtonWithGlow(config);

  // Explicitly extract only visual effect properties
  // Note: This explicitly excludes layout, typography, and color properties.
  // If new visual effects (filter, opacity, willChange, etc.) are added to
  // getKoreanButtonWithGlow, they must be added here to maintain the contract.
  return {
    boxShadow: fullStyles.boxShadow,
    transition: fullStyles.transition,
    transform: fullStyles.transform,
    textShadow: fullStyles.textShadow,
  };
}

/**
 * Get responsive spacing value
 *
 * Returns SPACING constant value for consistent spacing across components.
 * Optionally scales for mobile devices.
 *
 * **IMPORTANT**: This function accepts lowercase size parameters ('xs', 'sm', 'md', etc.)
 * to provide a more intuitive API, then internally converts to uppercase to match
 * SPACING constant keys ('XS', 'SM', 'MD', etc.). This design choice prioritizes
 * developer experience while maintaining compatibility with the SPACING constants.
 *
 * @param size - Spacing size constant ('xs', 'sm', 'md', 'lg', 'xl', 'xxl')
 * @param isMobile - Whether to apply mobile scaling (87.5% for mobile devices)
 * @returns Spacing value in pixels
 *
 * @example
 * ```tsx
 * const padding = getResponsiveSpacing('md', isMobile); // 16px desktop, 14px mobile
 * <div style={{ padding: `${padding}px` }}>Content</div>
 * ```
 *
 * @korean 반응형간격얻기
 */
export function getResponsiveSpacing(
  size: SpacingSize,
  isMobile: boolean = false,
): number {
  // Convert lowercase API parameter to uppercase SPACING constant key
  // This provides a more ergonomic API while maintaining internal consistency
  const spacingKey = size.toUpperCase() as keyof typeof SPACING;
  const spacingValue = SPACING[spacingKey];
  const mobileScale = 0.875; // 87.5% for mobile

  // Runtime validation: While TypeScript prevents invalid sizes at compile time,
  // this check provides safety for JavaScript consumers and edge cases where
  // type assertions bypass TypeScript checks (e.g., 'as any', dynamic values)
  if (spacingValue === undefined) {
    const fallback = SPACING.MD;
    console.warn(
      `[koreanThemeHelpers:getResponsiveSpacing] Invalid spacing size "${String(
        size,
      )}" provided. Falling back to "MD".`,
    );
    return isMobile ? Math.round(fallback * mobileScale) : fallback;
  }

  return isMobile ? Math.round(spacingValue * mobileScale) : spacingValue;
}

