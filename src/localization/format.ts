/**
 * Bilingual formatting utilities
 *
 * Canonical implementation of the `korean | english` display format used by
 * every HUD in the game. `src/utils/koreanThemeHelpers.ts` re-exports
 * {@link formatBilingualText} from here so the formatter has a single source
 * of truth.
 *
 * @module localization/format
 * @category Localization
 * @korean 이중언어형식화
 */

import type { BilingualFormat, BilingualText } from "./types";

/**
 * Combine Korean and English text into a single display string.
 *
 * @param korean - Korean text in Hangul
 * @param english - English translation
 * @param format - Separator style, defaults to `"pipe"`
 * @returns The formatted bilingual string
 *
 * @example
 * ```ts
 * formatBilingualText("공격", "Attack");          // "공격 | Attack"
 * formatBilingualText("방어", "Defense", "slash"); // "방어 / Defense"
 * ```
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
 * Shorthand for {@link formatBilingualText}.
 *
 * @example
 * ```tsx
 * <span>{bilingual("체력", "Health")}</span>
 * ```
 */
export const bilingual = formatBilingualText;

/**
 * Format a {@link BilingualText} pair (or any object with `korean`/`english`
 * fields) into a display string. Game data such as technique names and stance
 * labels already carry this shape, so this keeps HUD rendering uniform.
 *
 * @param text - Bilingual pair from game data
 * @param format - Separator style, defaults to `"pipe"`
 * @returns The formatted bilingual string
 */
export function formatBilingual(
  text: BilingualText,
  format: BilingualFormat = "pipe",
): string {
  return formatBilingualText(text.korean, text.english, format);
}

/**
 * Substitute `{token}` placeholders in a template string with values from
 * {@link MessageVars}. Used by the message catalog for strings that contain
 * dynamic values such as round numbers or player indices.
 *
 * @param template - String containing `{token}` placeholders
 * @param vars - Variable values keyed by token name
 * @returns The template with placeholders replaced
 *
 * @example
 * ```ts
 * interpolate("라운드 {round} 시작", { round: 3 }); // "라운드 3 시작"
 * ```
 */
export function interpolate(
  template: string,
  vars: Readonly<Record<string, string | number>> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const value = vars[token];
    return value === undefined ? match : String(value);
  });
}
