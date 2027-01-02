/**
 * Message accessor
 *
 * `t()` resolves a catalog key from {@link HUD_MESSAGES} and returns the
 * combined `"Korean | English"` display string. Typing is derived from the
 * catalog itself, so a typo'd key is a TypeScript error.
 *
 * @module localization/t
 * @category Localization
 * @korean 메시지열기
 */

import { HUD_MESSAGES } from "./messages";
import { formatBilingualText, interpolate } from "./format";
import type { BilingualFormat, MessageVars } from "./types";

/** Union of every valid message key in the catalog. */
export type MessageKey = keyof typeof HUD_MESSAGES;

/**
 * Resolve a message key to its display string.
 *
 * @param key - Key from {@link HUD_MESSAGES}
 * @param vars - Optional values substituted into `{token}` placeholders
 * @param format - Separator style, defaults to `"pipe"`
 * @returns The formatted bilingual string
 *
 * @example
 * ```ts
 * t("combat.round");                     // "라운드 | Round"
 * t("combat.roundStarting", { round: 3 }); // "라운드 3 시작 중 | Round 3 starting"
 * ```
 */
export function t(
  key: MessageKey,
  vars?: MessageVars,
  format: BilingualFormat = "pipe",
): string {
  const message = HUD_MESSAGES[key];
  const korean = vars ? interpolate(message.korean, vars) : message.korean;
  const english = vars ? interpolate(message.english, vars) : message.english;
  return formatBilingualText(korean, english, format);
}

/**
 * Resolve a message key to its raw {@link BilingualText} pair without
 * formatting. Useful when a component needs to render the two languages on
 * separate lines (e.g. stacked pill labels).
 */
export function getMessage(
  key: MessageKey,
  vars?: MessageVars,
): { readonly korean: string; readonly english: string } {
  const message = HUD_MESSAGES[key];
  return {
    korean: vars ? interpolate(message.korean, vars) : message.korean,
    english: vars ? interpolate(message.english, vars) : message.english,
  };
}
