/**
 * Shared primitives for the Korean combat-style taxonomies (기법 유형 공통부).
 *
 * Each discipline (주먹 punches, 발차기 kicks, 꺾기 locks, 던지기 throws, 막기
 * blocks) publishes a style table in `src/data`. They all need the same things:
 * key normalization, a bilingual label, a reverse index of technique IDs, the
 * list of Korean arts the game draws from, and a shared defence carve-out. That
 * logic lives here once instead of being copied into every table.
 *
 * @module data/styleCore
 * @category Combat Data
 * @korean 기법유형공통
 */

/** Korean arts the game's techniques are authored from. */
export const KOREAN_ART_SOURCES = [
  "Taekwondo", // 태권도
  "Taekkyon", // 택견
  "Tang Soo Do", // 당수도
  "Hapkido", // 합기도
  "Ssireum", // 씨름
  "Yudo", // 유도
  "Gongkwon Yusul", // 공권유술
] as const;

/** One of the Korean arts a style can be attributed to. */
export type KoreanArt = (typeof KOREAN_ART_SOURCES)[number];

/** Bilingual mechanical principle of a style. */
export interface StylePrinciple {
  readonly korean: string;
  readonly english: string;
}

/**
 * Normalize a technique ID or animation key for lookup.
 *
 * @korean 기법키정규화
 */
export function normalizeStyleKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/**
 * Bilingual label used by UI tooltips: `"내려차기 · Axe Kick"`.
 *
 * @korean 기법라벨
 */
export function bilingualStyleLabel(korean: string, english: string): string {
  return `${korean} · ${english}`;
}

/**
 * Reverse index: style → technique IDs authored with that style, sorted so the
 * output is stable for UI lists and tests.
 *
 * @korean 기법별기술색인
 */
export function indexTechniqueIdsByStyle<Style extends string>(
  styles: readonly Style[],
  map: Readonly<Record<string, Style>>,
): Readonly<Record<Style, readonly string[]>> {
  const index = Object.fromEntries(
    styles.map((style) => [style, [] as string[]]),
  ) as Record<Style, string[]>;
  for (const [id, style] of Object.entries(map)) {
    index[style].push(id);
  }
  for (const ids of Object.values(index) as string[][]) {
    ids.sort((a, b) => a.localeCompare(b));
  }
  return index;
}

/**
 * Whether a key names a *defence* rather than the technique it borrows words
 * from: `sweep_defense` blocks a sweep, it does not throw one.
 *
 * @korean 방어키판별
 */
export function isDefenseKey(key: string): boolean {
  return /(^|_)(defense|defence)(_|$)/.test(normalizeStyleKey(key));
}

/**
 * Whether a key names a *counter*: counters read as the strike they answer
 * with, not as the technique they defend against.
 *
 * @korean 반격키판별
 */
export function isCounterKey(key: string): boolean {
  return /(^|_)(counter|reversal)(_|$)/.test(normalizeStyleKey(key));
}
