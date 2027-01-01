/**
 * Fighter material atlas — `cloth`, `tech` and `leather` weave generator
 *
 * Rewrites three columns of materials_{color,normal,orm}.webp with
 * physically-scaled fabric:
 *
 *  - `tech`: flat tactical fabric — fine plain weave, ripstop grid and
 *    stitched webbing rows (was puffer quilting: padded pillows and bulky
 *    buckles that read as a costume rather than cloth).
 *  - `cloth`: fine twill weave with low-amplitude cloth drape (was a giant
 *    0.9 m chevron wrinkle repeated four times around every limb, which
 *    made the entire roster look like corrugated dolls in the screenshots).
 *  - `leather`: fine pebbled grain with sparse soft creases (was deep
 *    diagonal folds that read as crumpled foil on jackets and gloves).
 *
 * `armor` and `skin` pass through untouched apart from one quality-92
 * re-encode of the whole image. The script always reads from the pristine
 * masters in `scripts/atlas/` and skips files whose bytes already match, so
 * repeated runs never degrade the columns it does not own. Outputs are
 * written to both the source of truth (public/) and the gh-pages copy
 * (docs/), matching the existing asset layout. To revise armor/skin,
 * re-export the masters first, then re-run this script.
 *
 * Scale: the column repeats vertically every FIGHTER_TILE_METERS (0.9 m)
 * over 768 px, i.e. ≈ 853 px/m — so a 3 px weave is a ~3.5 mm thread and
 * the webbing rows land every 0.225 m, like MOLLE webbing on a vest.
 * Every pattern period divides the column size, so the strip tiles
 * seamlessly and survives the shader's horizontal mirror fold.
 *
 * Usage:
 *  npx tsx scripts/generate_fighter_materials.ts
 *  npm run gen:materials:weaves  (alias: gen:materials:tech)
 */

import { readFile, writeFile } from "fs/promises";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/** Pristine inputs: re-encoding them keeps untouched columns drift-free. */
const MASTER_DIR = join(ROOT, "scripts/atlas");
const ASSET_DIRS = [
  join(ROOT, "public/assets/visual/fighters"),
  join(ROOT, "docs/assets/visual/fighters"),
];

const MAPS = ["color", "normal", "orm"] as const;
type MapKind = (typeof MAPS)[number];
/** Keep the three atlases inside the per-image performance budget where possible. */
const QUALITY: Readonly<Record<MapKind, number>> = { color: 92, normal: 88, orm: 92 };

/** Atlas columns: cloth, tech, leather, armor, skin. */
const WEAVE_COUNT = 5;
const CLOTH_COLUMN = 0;
const TECH_COLUMN = 1;
const LEATHER_COLUMN = 2;

// ── Physical layout (px, at ≈ 853 px/m for the 0.9 m vertical repeat) ────────
/** Plain-weave thread pitch. */
const WEAVE_PX = 3;
/** Ripstop reinforcement grid. */
const RIPSTOP_PX = 12;
/** Webbing half-height (~3 cm straps). */
const BAND_HALF_PX = 13;
/** Soft shoulder where the webbing meets the shell. */
const BAND_FEATHER_PX = 3;
/** Stitch line distance from the band centre. */
const STITCH_INSET_PX = 10;
/** Dash/gap length of the stitch line. */
const STITCH_DASH_PX = 4;

// ── Shading knobs ────────────────────────────────────────────────────────────
/** Height → normal-map steepness. */
const NORMAL_STRENGTH = 2.1;
/** Top-light baked into the albedo from the height field. */
const BAKE_STRENGTH = 9;

const clampByte = (value: number): number =>
  Math.min(255, Math.max(0, Math.round(value)));

const smoothstep = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Webbing row centres; four rows keep the strip's period at height / 4. */
function webbingCentres(height: number): number[] {
  return [1, 3, 5, 7].map((k) => (k * height) / 8);
}

/**
 * Plain-weave thread shading in [0, 1]: alternating warp/weft blocks so the
 * surface reads as over-under threads rather than noise.
 */
function weaveThread(x: number, y: number): number {
  const tx = x % WEAVE_PX;
  const ty = y % WEAVE_PX;
  const over =
    (Math.floor(x / WEAVE_PX) + Math.floor(y / WEAVE_PX)) % 2 === 0;
  return over
    ? Math.sin((Math.PI * tx) / WEAVE_PX)
    : Math.sin((Math.PI * ty) / WEAVE_PX);
}

/** Distance from the nearest webbing row centre, or null outside the bands. */
function bandOffset(y: number, centres: readonly number[]): number | null {
  let best: number | null = null;
  for (const centre of centres) {
    const d = Math.abs(y - centre);
    if (d <= BAND_HALF_PX + BAND_FEATHER_PX && (best === null || d < best)) {
      best = d;
    }
  }
  return best;
}

function isStitch(x: number, d: number): boolean {
  return (
    Math.abs(d - STITCH_INSET_PX) < 1 &&
    Math.floor(x / STITCH_DASH_PX) % 2 === 0
  );
}

/**
 * Shared height field: weave + ripstop + mottling, overlaid with the raised
 * webbing plateau, its gentle crown and the stitch dents. Colour, normal and
 * ORM columns all derive from this one field so they stay in agreement.
 */
function techHeight(
  x: number,
  y: number,
  width: number,
  height: number,
  centres: readonly number[],
): number {
  // Wrap for derivative sampling. The shader folds the fabric inside the
  // column margins, so the field itself just has to stay continuous.
  const xs = ((x % width) + width) % width;
  const ys = ((y % height) + height) % height;

  let h = 0.55 * weaveThread(xs, ys);
  const d = bandOffset(ys, centres);
  if (d === null) {
    // Shell only: ripstop grid sits proud of the weave.
    if (xs % RIPSTOP_PX < 1.5) h += 0.45;
    if (ys % RIPSTOP_PX < 1.5) h += 0.45;
    // Broad mottling; periods divide the column so the strip stays seamless.
    h +=
      0.12 *
      Math.sin((2 * Math.PI * xs) / 64) *
      Math.cos((2 * Math.PI * ys) / 96);
  } else {
    // Flat raised strap — a plateau with soft shoulders, not a pillow.
    const rise = smoothstep((BAND_HALF_PX + BAND_FEATHER_PX - d) / BAND_FEATHER_PX);
    h += 1.6 * rise;
    h += 0.3 * rise * Math.cos((Math.PI * d) / (2 * BAND_HALF_PX));
    if (isStitch(xs, d)) h -= 0.9;
  }
  return h;
}

/** Rebuild the whole `tech` column for one map. */
function buildTechColumn(kind: MapKind, width: number, height: number): Buffer {
  const centres = webbingCentres(height);
  const out = Buffer.alloc(width * height * 3);

  const heightAt = (x: number, y: number): number =>
    techHeight(x, y, width, height, centres);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const d = bandOffset(y, centres);
      const stitch = d !== null && isStitch(x, d);

      if (kind === "normal") {
        const hx = (heightAt(x + 1, y) - heightAt(x - 1, y)) / 2;
        const hy = (heightAt(x, y + 1) - heightAt(x, y - 1)) / 2;
        const nx = -hx * NORMAL_STRENGTH;
        const ny = -hy * NORMAL_STRENGTH;
        const len = Math.hypot(nx, ny, 1);
        out[i] = clampByte(255 * (nx / len * 0.5 + 0.5));
        out[i + 1] = clampByte(255 * (ny / len * 0.5 + 0.5));
        out[i + 2] = clampByte(255 * (1 / len * 0.5 + 0.5));
        continue;
      }

      // Top-lit bake: brighter where the field rises toward the light.
      const shade =
        (BAKE_STRENGTH * (heightAt(x, y + 1) - heightAt(x, y - 1))) / 2;
      const thread = weaveThread(x, y);

      if (kind === "color") {
        let value: number;
        if (d === null) {
          value = 196 + 9 * thread;
          if (x % RIPSTOP_PX < 1) value -= 9;
          else if (x % RIPSTOP_PX === 1) value += 5;
          if (y % RIPSTOP_PX < 1) value -= 9;
          else if (y % RIPSTOP_PX === 1) value += 5;
          value +=
            3 *
            Math.sin((2 * Math.PI * x) / 64) *
            Math.cos((2 * Math.PI * y) / 96);
        } else {
          const crown = 0.5 + 0.5 * Math.cos((Math.PI * d) / (2 * BAND_HALF_PX));
          value = 170 + 4 * crown + (thread - 0.5) * 6;
          // Contact shadow where the strap meets the shell.
          if (d > BAND_HALF_PX) {
            value -= 10 * (1 - (d - BAND_HALF_PX) / BAND_FEATHER_PX);
          }
          if (stitch) value -= 16;
        }
        const grey = clampByte(value + shade);
        out[i] = grey;
        out[i + 1] = grey;
        out[i + 2] = grey;
        continue;
      }

      // ORM: occlusion, roughness, metalness.
      let occlusion = 246 - Math.round(5 * (1 - thread));
      let roughness = 198 + Math.round(8 * (1 - thread));
      if (x % RIPSTOP_PX < 1.5 || y % RIPSTOP_PX < 1.5) roughness += 5;
      if (d !== null) {
        occlusion = 250;
        roughness = 212;
        if (Math.abs(d - (BAND_HALF_PX + 1)) < 1.5) occlusion -= 12;
        if (stitch) {
          occlusion -= 16;
          roughness += 14;
        }
      }
      out[i] = clampByte(occlusion);
      out[i + 1] = clampByte(roughness);
      out[i + 2] = 0; // tech fabric is non-metallic
    }
  }
  return out;
}

/** One procedural weave shared by color, normal and ORM columns. */
interface WeaveField {
  /** Height field in arbitrary units; sampled with wrapped coordinates. */
  readonly height: (x: number, y: number, width: number, heightRows: number) => number;
  /** Neutral-gray albedo (0..255) before the top-lit bake. */
  readonly color: (x: number, y: number, h: number) => number;
  /** [occlusion, roughness, metalness] in 0..255. */
  readonly orm: (x: number, y: number, h: number) => readonly [number, number, number];
  readonly normalStrength: number;
  readonly bakeStrength: number;
}

/** Deterministic value noise in [0, 1] — no randomness, tiles at any period. */
function grain(x: number, y: number): number {
  const wave = (a: number, b: number) => Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return wave(x, y) - Math.floor(wave(x, y));
}

/** Wrapped x (the shader mirrors inside a column), clamped y. */
function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/** Cloth: plain weave + twill diagonals + very soft, metre-scale drape. */
const CLOTH_FIELD: WeaveField = {
  normalStrength: 1.6,
  bakeStrength: 7,
  height: (x, y, width, heightRows) => {
    const xs = wrap(x, width);
    const ys = wrap(y, heightRows);
    const twill = Math.sin((2 * Math.PI * (xs + ys)) / 8);
    // Fold amplitude is ~1/20 of the old chevron: visible as cloth, not as
    // a repeated V stamped around every sleeve and trouser leg.
    const drape =
      0.35 * Math.sin((2 * Math.PI * xs) / 48) * Math.sin((2 * Math.PI * ys) / 96) +
      0.18 * Math.sin((2 * Math.PI * ys) / 192 + (2 * Math.PI * xs) / 256);
    return 0.75 * weaveThread(xs, ys) + 0.3 * twill + drape + 0.12 * (grain(xs / 2 | 0, ys / 2 | 0) - 0.5);
  },
  color: (x, y, h) => 198 + 6 * weaveThread(x, y) + 3 * Math.sin((2 * Math.PI * (x + y)) / 8) + 2 * h,
  orm: (_x, _y, h) => [246 - Math.max(0, -6 * h), 202 + Math.max(0, 6 * h), 0],
};

/** Leather: pebbled grain, shallow creases, slightly glossier than cloth. */
const LEATHER_FIELD: WeaveField = {
  normalStrength: 1.9,
  bakeStrength: 8,
  height: (x, y, width, heightRows) => {
    const xs = wrap(x, width);
    const ys = wrap(y, heightRows);
    const cellX = Math.floor(xs / 5);
    const cellY = Math.floor(ys / 5);
    // Rounded pebbles: distance from a jittered cell centre.
    const jitterX = 0.3 + 0.4 * grain(cellX, cellY);
    const jitterY = 0.3 + 0.4 * grain(cellY, cellX);
    const px = (xs % 5) / 5 - jitterX;
    const py = (ys % 5) / 5 - jitterY;
    const pebble = 1 - smoothstep(Math.hypot(px, py) / 0.55);
    const crease = 0.5 * Math.sin((2 * Math.PI * xs) / 96 + Math.sin((2 * Math.PI * ys) / 192)) *
      Math.sin((2 * Math.PI * ys) / 192);
    return 0.9 * pebble + 0.35 * crease + 0.18 * (grain(cellX + 11, cellY + 7) - 0.5);
  },
  color: (x, y, h) => 192 + 5 * h + 3 * (grain(Math.floor(x / 5), Math.floor(y / 5)) - 0.5),
  orm: (_x, _y, h) => [246 - Math.max(0, -7 * h), 178 + Math.max(0, 8 * h), 0],
};

/** Rasterize one weave field into one map's column. */
function buildWeaveColumn(
  kind: MapKind,
  width: number,
  height: number,
  field: WeaveField,
): Buffer {
  const out = Buffer.alloc(width * height * 3);
  const heightAt = (x: number, y: number): number => field.height(x, y, width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const h = heightAt(x, y);
      const i = (y * width + x) * 3;
      if (kind === "normal") {
        const hx = (heightAt(x + 1, y) - heightAt(x - 1, y)) / 2;
        const hy = (heightAt(x, y + 1) - heightAt(x, y - 1)) / 2;
        const nx = -hx * field.normalStrength;
        const ny = -hy * field.normalStrength;
        const len = Math.hypot(nx, ny, 1);
        out[i] = clampByte(255 * ((nx / len) * 0.5 + 0.5));
        out[i + 1] = clampByte(255 * ((ny / len) * 0.5 + 0.5));
        out[i + 2] = clampByte(255 * ((1 / len) * 0.5 + 0.5));
        continue;
      }
      if (kind === "color") {
        const shade = (field.bakeStrength * (heightAt(x, y + 1) - heightAt(x, y - 1))) / 2;
        const grey = clampByte(field.color(x, y, h) + shade);
        out[i] = grey;
        out[i + 1] = grey;
        out[i + 2] = grey;
        continue;
      }
      const [occlusion, roughness, metalness] = field.orm(x, y, h);
      out[i] = clampByte(occlusion);
      out[i + 1] = clampByte(roughness);
      out[i + 2] = clampByte(metalness);
    }
  }
  return out;
}

/** Decode one atlas, replace the owned columns, and write every copy. */
async function patchMap(kind: MapKind): Promise<void> {
  const name = `materials_${kind}.webp`;
  const source = await readFile(join(MASTER_DIR, name));
  const { data, info } = await sharp(source)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(`${name}: expected 3 channels, got ${info.channels}`);
  }
  if (info.width % WEAVE_COUNT !== 0) {
    throw new Error(`${name}: width ${info.width} not divisible by ${WEAVE_COUNT}`);
  }

  const columnWidth = info.width / WEAVE_COUNT;
  const columns: readonly (readonly [index: number, pixels: Buffer])[] = [
    [CLOTH_COLUMN, buildWeaveColumn(kind, columnWidth, info.height, CLOTH_FIELD)],
    [TECH_COLUMN, buildTechColumn(kind, columnWidth, info.height)],
    [LEATHER_COLUMN, buildWeaveColumn(kind, columnWidth, info.height, LEATHER_FIELD)],
  ];

  const patched = Buffer.from(data);
  for (const [index, pixels] of columns) {
    for (let y = 0; y < info.height; y++) {
      pixels.copy(
        patched,
        (y * info.width + index * columnWidth) * 3,
        y * columnWidth * 3,
        (y + 1) * columnWidth * 3,
      );
    }
  }

  // Quality 92 keeps the untouched columns visually identical (worst-case
  // drift of a few 8-bit levels) while the file stays close to the original.
  const encoded = await sharp(patched, {
    raw: { width: info.width, height: info.height, channels: 3 },
  })
    .webp({ quality: QUALITY[kind] })
    .toBuffer();

  let written = 0;
  for (const dir of ASSET_DIRS) {
    const target = join(dir, name);
    const current = await readFile(target).catch(() => Buffer.alloc(0));
    if (current.equals(encoded)) continue;
    await writeFile(target, encoded);
    written++;
  }
  console.log(
    written === 0
      ? `= ${name}: already current`
      : `✓ ${name}: cloth/tech/leather ${columnWidth}×${info.height} → ${written}/${ASSET_DIRS.length} copies (${encoded.length} bytes)`,
  );
}

for (const kind of MAPS) {
  await patchMap(kind);
}
