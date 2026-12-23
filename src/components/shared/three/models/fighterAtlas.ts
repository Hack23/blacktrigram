/**
 * Layout of the shared fighter material atlas.
 *
 * Every fighter samples the same three neutral-gray images (color, normal,
 * occlusion/roughness/metalness). Vertex colors tint them, so one small set of
 * textures dresses the whole roster. Each weave is one column that repeats
 * vertically; horizontally the fabric is folded back and forth inside it.
 *
 * @module components/shared/three/models
 */

/** Column order in the `materials_color`, `_normal` and `_orm` images. */
export const FIGHTER_WEAVES = ["cloth", "tech", "leather", "armor", "skin"] as const;
export type FighterWeave = (typeof FIGHTER_WEAVES)[number];

/** Height of one vertical repeat on the body. */
export const FIGHTER_TILE_METERS = 0.9;

/** Keeps filtered lookups from bleeding into the neighboring column. */
const COLUMN_MARGIN = 0.04;

/**
 * Atlas u for a position counted in column widths. The fabric mirrors at each
 * whole number, so an even count ends where it started and needs no seam.
 */
export function fighterAtlasU(weave: FighterWeave, across: number): number {
  const cycle = ((across % 2) + 2) % 2;
  const folded = cycle > 1 ? 2 - cycle : cycle;
  const inside = COLUMN_MARGIN + folded * (1 - 2 * COLUMN_MARGIN);
  return (FIGHTER_WEAVES.indexOf(weave) + inside) / FIGHTER_WEAVES.length;
}
