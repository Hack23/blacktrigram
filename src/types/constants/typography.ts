/**
 * Typography constants for Black Trigram Korean martial arts.
 *
 * @module types/constants/typography
 * @category Typography Constants
 * @korean 타이포그래피상수
 */

/**
 * Font family stacks for Korean and Latin text rendering.
 *
 * @constant
 * @category Typography Constants
 * @korean 폰트패밀리
 */
export const FONT_FAMILY = {
  PRIMARY: '"Noto Sans KR", "Malgun Gothic", Arial, sans-serif',
  SECONDARY: '"Nanum Gothic", Arial, sans-serif',
  MONO: '"Nanum Gothic Coding", monospace',
  KOREAN_BATTLE: '"Noto Sans KR", Impact, sans-serif',
  CYBER: '"Orbitron", "Noto Sans KR", monospace',
  SYMBOL: '"Arial Unicode MS", Arial, sans-serif',
  KOREAN: '"Noto Sans KR", "Malgun Gothic", Arial, sans-serif',
} as const;

/**
 * Font size scale in pixels for UI text elements.
 *
 * @constant
 * @category Typography Constants
 * @korean 폰트크기
 */
export const FONT_SIZES = {
  xsmall: 8,
  tiny: 10,
  small: 12,
  medium: 16,
  large: 20,
  xlarge: 24,
  xxlarge: 28,
  huge: 32,
  title: 36,
  subtitle: 28,
} as const;

/**
 * Font weight numeric values for text hierarchy.
 *
 * @constant
 * @category Typography Constants
 * @korean 폰트굵기
 */
export const FONT_WEIGHTS = {
  light: 300,
  normal: 400,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 900,
} as const;

/**
 * Korean text size scale in pixels with appropriate Hangul sizing.
 *
 * @constant
 * @category Typography Constants
 * @korean 한국어텍스트크기
 */
export const KOREAN_TEXT_SIZES: Record<string, number> = {
  tiny: 10,
  small: 12,
  medium: 16,
  large: 20,
  xlarge: 24,
  huge: 32,
  title: 36,
};

/**
 * Korean font sizes optimized for mobile devices
 * Korean characters need ~10-15% larger size than Latin for equal readability
 * 
 * UPDATED: Minimum mobile size increased from 14px to 16px for better readability
 * 
 * Extra-small: <380px width (iPhone SE, old Android, budget phones)
 * Small: 380-450px width (standard mobile phones)
 * Regular: 450+ width (large phones, tablets, desktop)
 * 
 * @category Typography
 * @korean 한글모바일글꼴크기
 */
export const KOREAN_MOBILE_FONT_SIZES = {
  SMALL: {
    extraSmall: 15, // 320-380px width (was 13)
    small: 16,      // 380-450px width (was 14)
    regular: 17,    // 450+ width (was 16)
  },
  MEDIUM: {
    extraSmall: 17, // 320-380px width (was 15)
    small: 18,      // 380-450px width (was 17)
    regular: 20,    // 450+ width (was 19)
  },
  LARGE: {
    extraSmall: 20, // 320-380px width (was 18)
    small: 22,      // 380-450px width (was 20)
    regular: 24,    // 450+ width (was 22)
  },
} as const;

/**
 * Get Korean font size based on screen width
 * Automatically scales Korean text for readability on small screens
 * 
 * @param baseSize - Base font size category ('SMALL', 'MEDIUM', 'LARGE')
 * @param screenWidth - Screen width in pixels
 * @returns Optimized font size in pixels
 * 
 * @example
 * ```typescript
 * getKoreanFontSize('MEDIUM', 375); // 15 (extra-small)
 * getKoreanFontSize('MEDIUM', 410); // 17 (small)
 * getKoreanFontSize('MEDIUM', 768); // 19 (regular)
 * ```
 * 
 * @korean 한글글꼴크기얻기
 */
export function getKoreanFontSize(
  baseSize: keyof typeof KOREAN_MOBILE_FONT_SIZES,
  screenWidth: number
): number {
  const sizeMap = KOREAN_MOBILE_FONT_SIZES[baseSize];
  if (!sizeMap) {
    throw new Error(
      `getKoreanFontSize: unknown size "${String(baseSize)}". ` +
        `Valid sizes: ${Object.keys(KOREAN_MOBILE_FONT_SIZES).join(", ")}`,
    );
  }

  // NaN/negative widths (e.g. an unmeasured layout pass reporting NaN)
  // fall back to the extra-small size instead of silently returning the
  // largest size, which NaN comparisons previously produced. +Infinity
  // is kept: it compares as an unboundedly large viewport (regular size).
  const width =
    Number.isNaN(screenWidth) || screenWidth < 0 ? 0 : screenWidth;

  if (width < 380) {
    return sizeMap.extraSmall;
  } else if (width < 450) {
    return sizeMap.small;
  } else {
    return sizeMap.regular;
  }
}

/**
 * Korean font weights for text emphasis and hierarchy.
 *
 * @constant
 * @category Typography Constants
 * @korean 한국어폰트굵기
 */
export const KOREAN_FONT_WEIGHTS: Record<string, number> = {
  light: 300,
  normal: 400,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 900,
} as const;
