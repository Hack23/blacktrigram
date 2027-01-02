import type { PlayerArchetype } from "../types/common";
import { KOREAN_COLORS } from "../types/constants/colors";


/**
 * Convert hex color to RGB components
 */
function hexToRgb(hex: number): { r: number; g: number; b: number } {
  const sanitized = sanitizeColor(hex);
  return {
    r: (sanitized >> 16) & 0xff,
    g: (sanitized >> 8) & 0xff,
    b: sanitized & 0xff,
  };
}


/**
 * Convert hex color to RGBA string for CSS
 * @param hex - Hex color value (e.g., 0x1a1a1a)
 * @param alpha - Alpha value between 0 and 1 (default: 1)
 * @returns RGBA string (e.g., "rgba(26, 26, 26, 0.96)")
 */
export function hexToRgbaString(hex: number, alpha: number = 1): string {
  const { r, g, b } = hexToRgb(hex);
  // Non-finite alpha previously produced invalid CSS ("rgba(..., NaN)");
  // out-of-range alpha is clamped into the CSS-visible [0, 1] band.
  const safeAlpha = Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 1;
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

/**
 * Convert numeric color to hex string for CSS
 * @param color - Numeric color value (e.g., 0x00ffff)
 * @returns Hex color string without # prefix (e.g., "00ffff")
 * @example
 * toHex(0x00ffff) // "00ffff"
 * toHex(KOREAN_COLORS.PRIMARY_CYAN) // "00ffff"
 */
export function toHex(color: number): string {
  return sanitizeColor(color).toString(16).padStart(6, "0");
}

/**
 * Coerce an arbitrary numeric color to a valid 24-bit RGB integer.
 * Negative, non-finite, fractional, or >0xFFFFFF inputs previously produced
 * invalid CSS (e.g. "#-1", "#ff.8", "#1ff0000") via `toString(16)`.
 */
function sanitizeColor(color: number): number {
  if (!Number.isFinite(color) || color < 0) return 0;
  return Math.trunc(color) & 0xffffff;
}

/**
 * Convert numeric color to CSS hex string with # prefix
 * @param color - Numeric color value (e.g., 0x00ffff)
 * @returns CSS hex color string (e.g., "#00ffff")
 * @example
 * hexColorToCSS(0x00ffff) // "#00ffff"
 * hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN) // "#00ffff"
 */
export function hexColorToCSS(color: number): string {
  return `#${toHex(color)}`;
}

/**
 * Skin tone definitions for archetype visual differentiation
 *
 * **Korean**: 원형별 피부색 (Archetype Skin Tones)
 *
 * Each archetype has a unique skin tone that reflects their
 * background and lifestyle:
 * - MUSA: Healthy tan from outdoor training
 * - AMSALJA: Pale from stealth operations in darkness
 * - HACKER: Slightly pale from indoor tech work
 * - JEONGBO_YOWON: Natural healthy tone
 * - JOJIK_POKRYEOKBAE: Weathered from street life
 *
 * @korean 원형피부색
 */
const ARCHETYPE_SKIN_TONES: Record<PlayerArchetype, number> = {
  musa: 0xdbb896, // Healthy tan - outdoor military training
  amsalja: 0xe8d4c4, // Pale complexion - stealth operative
  hacker: 0xf0d8c8, // Light skin - indoor tech work
  jeongbo_yowon: 0xe0c4a8, // Natural healthy tone - government operative
  jojik_pokryeokbae: 0xc8a882, // Weathered tan - street fighter
};

/**
 * Get skin tone color for archetype
 *
 * **Korean**: 원형 피부색 가져오기 (Get Archetype Skin Tone)
 *
 * Returns the skin tone color appropriate for the character's
 * background and lifestyle. Used for body, face, and exposed skin.
 *
 * @param archetype - Player archetype
 * @returns Skin tone color as hex number
 *
 * @example
 * ```typescript
 * const skinColor = getArchetypeSkinTone(PlayerArchetype.MUSA);
 * // Returns: 0xdbb896 (healthy tan)
 * ```
 *
 * @korean 원형피부색가져오기
 */
export function getArchetypeSkinTone(archetype: PlayerArchetype): number {
  return ARCHETYPE_SKIN_TONES[archetype] ?? KOREAN_COLORS.SKIN_TONE;
}


// DO NOT ADD ANY MORE FUNCTIONS BELOW THIS LINE
// All functions are already exported above using individual export statements
