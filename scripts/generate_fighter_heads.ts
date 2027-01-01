/**
 * Fighter head relief maps — normal + occlusion/roughness/metalness.
 *
 * The five `head_<archetype>.webp` skins are photographic cylindrical bakes:
 * they carry identity and albedo, but no surface response. Rendering them on
 * a MeshStandardMaterial with a constant roughness makes the face read as a
 * flat printed mask (the "plastic face" in the fighter screenshots). This
 * script derives two data maps from each skin, in exactly the same UV space,
 * so pores, brows, lips, scars, hair and the assassin's cloth mask get their
 * own micro-relief and specular response without a new art bake:
 *
 *  - `head_<archetype>_normal.webp`: OpenGL tangent-space normal (green up),
 *    central differences of a lightly denoised luminance height field,
 *    wrapping in x because the skin is a cylinder.
 *  - `head_<archetype>_orm.webp`: red = broad occlusion from the low-frequency
 *    luminance, green = roughness (glossier on the lit forehead/nose, matte on
 *    hair and cloth), blue = metalness (skin and hair are dielectric: 0).
 *
 * Inputs are the committed color skins in `public/`; outputs are written to
 * both the app copy and the gh-pages copy. Re-running is a byte-identical
 * no-op. Deterministic: no randomness, no network, no external assets.
 *
 * Usage:
 *   npx tsx scripts/generate_fighter_heads.ts
 *   npm run gen:heads:relief
 */

import { readFile, writeFile } from "fs/promises";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSET_DIRS = [
  join(ROOT, "public/assets/visual/fighters"),
  join(ROOT, "docs/assets/visual/fighters"),
];

const ARCHETYPES = [
  "musa",
  "amsalja",
  "hacker",
  "jeongbo_yowon",
  "jojik_pokryeokbae",
] as const;

/** Radius of the box blur that separates broad shading from fine detail. */
const BLUR_RADIUS = 2;
/** Luminance → normal gradient in tangent space. */
const NORMAL_STRENGTH = 7;
/** Mean albedo of the skins (0..1), used as the neutral shading point. */
const NEUTRAL_LUMA = 0.45;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
const clampByte = (value: number): number =>
  Math.min(255, Math.max(0, Math.round(value)));

/** Separable box blur with a wrapped x axis (cylindrical skin) and clamped y. */
function boxBlur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
  const horizontal = new Float32Array(source.length);
  const out = new Float32Array(source.length);
  const span = radius * 2 + 1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += source[row + ((x + k + width) % width)];
      horizontal[row + x] = sum / span;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        sum += horizontal[clamp(y + k, 0, height - 1) * width + x];
      }
      out[y * width + x] = sum / span;
    }
  }
  return out;
}

/** Sample a height field with a wrapped x axis and clamped y. */
function at(field: Float32Array, x: number, y: number, width: number, height: number): number {
  return field[clamp(y, 0, height - 1) * width + ((x % width) + width) % width];
}

function buildNormal(heightField: Float32Array, width: number, heightValue: number): Buffer {
  const out = Buffer.alloc(width * heightValue * 3);
  for (let y = 0; y < heightValue; y++) {
    for (let x = 0; x < width; x++) {
      const hx = (at(heightField, x + 1, y, width, heightValue) - at(heightField, x - 1, y, width, heightValue)) / 2;
      const hy = (at(heightField, x, y + 1, width, heightValue) - at(heightField, x, y - 1, width, heightValue)) / 2;
      const nx = -hx * NORMAL_STRENGTH;
      // Green up: image rows run downward, so a rising height toward the next
      // image row tilts the surface toward -v. Matches materials_normal.webp.
      const ny = -hy * NORMAL_STRENGTH;
      const length = Math.hypot(nx, ny, 1);
      const i = (y * width + x) * 3;
      out[i] = clampByte(255 * ((nx / length) * 0.5 + 0.5));
      out[i + 1] = clampByte(255 * ((ny / length) * 0.5 + 0.5));
      out[i + 2] = clampByte(255 * ((1 / length) * 0.5 + 0.5));
    }
  }
  return out;
}

function buildOrm(luma: Float32Array, broad: Float32Array, width: number, height: number): Buffer {
  const out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 3;
      // Occlusion: socket/shadow areas darken ambient, never below 0.78.
      out[i] = clampByte(238 + 30 * (broad[p] - NEUTRAL_LUMA));
      // Roughness: bright, oily skin ~0.5; dark hair and cloth ~0.8; fine
      // luminance detail adds a little tooth to the specular highlight.
      const detail = luma[p] - broad[p];
      out[i + 1] = clampByte(148 - 78 * (broad[p] - NEUTRAL_LUMA) + 26 * Math.abs(detail), 92, 215);
      out[i + 2] = 0;
    }
  }
  return out;
}

async function writeCopies(name: string, data: Buffer, quality: number): Promise<void> {
  const encoded = await sharp(data, { raw: { width: 768, height: 768, channels: 3 } })
    .webp({ quality })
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
      : `✓ ${name}: ${written}/${ASSET_DIRS.length} copies (${encoded.length} bytes)`,
  );
}

for (const archetype of ARCHETYPES) {
  const source = await readFile(join(ASSET_DIRS[0], `head_${archetype}.webp`));
  const { data, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== 3 || info.width !== 768 || info.height !== 768) {
    throw new Error(`head_${archetype}.webp: expected 768x768 RGB, got ${info.width}x${info.height}/${info.channels}`);
  }
  const { width, height } = info;
  const luma = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 3;
    luma[p] = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  }
  // Denoise webp blocking before differentiating; keep broad form for ORM.
  const heightField = boxBlur(luma, width, height, 1);
  const broad = boxBlur(luma, width, height, BLUR_RADIUS * 2);
  await writeCopies(`head_${archetype}_normal.webp`, buildNormal(heightField, width, height), 90);
  await writeCopies(`head_${archetype}_orm.webp`, buildOrm(luma, broad, width, height), 84);
}
