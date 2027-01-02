/**
 * Localization type definitions
 *
 * Central type contract for the bilingual (Korean + English) HUD and UI
 * message system. Every user-facing string shown in the Training and Combat
 * HUDs is described by a {@link BilingualText} pair so that both languages are
 * always present, on desktop and on mobile.
 *
 * @module localization/types
 * @category Localization
 * @korean 국문타입
 */

/**
 * Separator used when combining Korean and English into one display string.
 *
 * - `pipe`: `"한글 | English"` (default, used by most HUD labels)
 * - `parentheses`: `"한글 (English)"`
 * - `bracket`: `"한글 [English]"`
 * - `slash`: `"한글 / English"`
 */
export type BilingualFormat = "pipe" | "parentheses" | "bracket" | "slash";

/**
 * A single bilingual message: Hangul source text plus its English translation.
 *
 * Mirrors {@link KoreanText} from `types/common` so game data (stances,
 * techniques, archetypes) and UI messages share one shape.
 */
export interface BilingualText {
  /** Korean text in Hangul */
  readonly korean: string;
  /** English translation */
  readonly english: string;
}

/**
 * A record of message keys to bilingual strings.
 */
export type BilingualMap = Readonly<Record<string, BilingualText>>;

/**
 * Interpolation variables substituted into `{placeholder}` tokens.
 */
export type MessageVars = Readonly<Record<string, string | number>>;
