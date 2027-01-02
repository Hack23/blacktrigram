/**
 * Localization module
 *
 * Centralized bilingual (Korean Hangul + English) messaging for all HUDs and
 * UI content in the Training and Combat screens, desktop and mobile.
 *
 * - {@link HUD_MESSAGES} — the message catalog (single source of truth)
 * - {@link t} — resolve a key to a `"Korean | English"` display string
 * - {@link formatBilingualText} / {@link bilingual} — formatting helpers
 * - {@link formatBilingual} — format game-data bilingual pairs
 * - {@link SEVERITY_LABELS} — vital-point severity labels
 *
 * @module localization
 * @category Localization
 * @korean 로컬라이제이션
 */

export {
  formatBilingualText,
  formatBilingual,
  bilingual,
  interpolate,
} from "./format";
export { HUD_MESSAGES, SEVERITY_LABELS } from "./messages";
export { t, getMessage, type MessageKey } from "./t";
export type {
  BilingualFormat,
  BilingualText,
  BilingualMap,
  MessageVars,
} from "./types";
