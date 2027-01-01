/**
 * Deployed asset parity tests.
 *
 * GitHub Pages serves the site from `docs/`, not `public/`. Every generated
 * image (portrait-matched skins, their relief maps and the fabric atlases)
 * therefore needs a byte-identical copy under `docs/assets/` **and** both
 * copies must be committed. A generator that only writes `public/` looks
 * correct in the dev server and silently ships a stale face in production.
 *
 * @module components/shared/three/models/fighterAssetCopies.test
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { FIGHTER_HEAD_RELIEF_TEXTURES, FIGHTER_HEAD_TEXTURES, FIGHTER_MATERIAL_TEXTURES } from "../useFighterAppearance";

const ROOT = process.cwd();
const VISUAL = join("assets", "visual");
const PUBLIC_DIR = join(ROOT, "public", VISUAL);
const DOCS_DIR = join(ROOT, "docs", VISUAL);
const IMAGE = /\.(png|jpe?g|webp)$/i;

/** Every image under a directory, relative to it (POSIX separators). */
function images(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return images(path, base);
    return IMAGE.test(entry.name) ? [relative(base, path).split(sep).join("/")] : [];
  });
}

const hash = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

/** Files git would include in a commit, relative to the repo root. */
function tracked(dir: string): Set<string> {
  const out = execFileSync("git", ["ls-files", "--", dir], { cwd: ROOT, encoding: "utf8" });
  return new Set(out.split("\n").filter(Boolean));
}

describe("deployed visual assets", () => {
  const publicImages = images(PUBLIC_DIR);

  it("finds the generated image assets in the app source", () => {
    expect(publicImages.length).toBeGreaterThanOrEqual(54);
    expect(publicImages).toContain("fighters/head_musa.webp");
    expect(publicImages).toContain("fighters/materials_color.webp");
  });

  it("ships a byte-identical gh-pages copy of every image", () => {
    const docsImages = new Set(images(DOCS_DIR));
    for (const image of publicImages) {
      expect(docsImages.has(image), `missing docs/assets/visual/${image}`).toBe(true);
      if (!docsImages.has(image)) continue;
      const source = join(PUBLIC_DIR, image);
      const copy = join(DOCS_DIR, image);
      expect(statSync(copy).size, `${image} size`).toBe(statSync(source).size);
      expect(hash(copy), `${image} content`).toBe(hash(source));
    }
  });

  it("commits both copies of every generated image", () => {
    const committed = new Set([...tracked("public/assets/visual"), ...tracked("docs/assets/visual")]);
    for (const image of publicImages) {
      expect(committed.has(`public/assets/visual/${image}`), `untracked public/${image}`).toBe(true);
      expect(committed.has(`docs/assets/visual/${image}`), `untracked docs/${image}`).toBe(true);
    }
  });

  it("commits every face skin, relief map and fabric atlas the appearance hook loads", () => {
    const committed = tracked("docs/assets/visual/fighters");
    const paths = [
      ...Object.values(FIGHTER_HEAD_TEXTURES),
      ...Object.values(FIGHTER_HEAD_RELIEF_TEXTURES).flatMap(({ normal, surface }) => [normal, surface]),
      ...Object.values(FIGHTER_MATERIAL_TEXTURES),
    ];
    expect(paths).toHaveLength(5 + 10 + 3);
    for (const path of paths) {
      expect(path.startsWith("/assets/visual/fighters/")).toBe(true);
      expect(readFileSync(join(ROOT, "public", path)).length, `${path} app copy`).toBeGreaterThan(0);
      expect(committed.has(`docs${path}`), `${path} gh-pages copy must be committed`).toBe(true);
    }
  });
});
