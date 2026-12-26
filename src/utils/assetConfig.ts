/**
 * Asset path resolution for Black Trigram.
 *
 * All asset URLs are root-relative (e.g. /assets/audio/*) and normalized
 * to start with a leading slash.
 *
 * @module utils
 * @category Utilities
 */

/**
 * Normalize an asset path to root-relative form.
 *
 * @param path - Asset path, e.g. /assets/audio/music/intro_theme.mp3 or assets/audio/music/intro_theme.mp3
 * @returns The path with a guaranteed leading slash
 */
export function resolveAssetPath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}
