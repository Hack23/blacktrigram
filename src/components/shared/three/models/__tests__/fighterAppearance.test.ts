import { existsSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { BodyRegion, PlayerArchetype } from "../../../../../types/common";
import { InjuryType, type Injury } from "../../../../../types/injury";
import { FIGHTER_WEAVES, fighterAtlasU } from "../fighterAtlas";
import { createFighterCostume, disposeFighterCostume } from "../fighterCostume";
import { getFighterHead, headAngle, skullSurfacePoint, type FighterCostume } from "../fighterHead";
import { getFighterGeometryTier } from "../fighterMeshGeometry";
import { paintFighterInjuries } from "../fighterInjuries";
import {
  applyFighterTextures,
  FIGHTER_HEAD_RELIEF_TEXTURES,
  FIGHTER_HEAD_TEXTURES,
  FIGHTER_MATERIAL_TEXTURES,
  useFighterAppearance,
} from "../useFighterAppearance";

const roster = Object.values(PlayerArchetype);
const create = (archetype: PlayerArchetype, mobile = false): FighterCostume =>
  createFighterCostume(createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype)), archetype, mobile);

function headOf(costume: FighterCostume): FighterCostume {
  const head = getFighterHead(costume);
  if (!head) throw new Error("Missing fighter head");
  return head;
}

const injury = (overrides: Partial<Injury> = {}): Injury => ({
  id: "i", region: BodyRegion.TORSO, type: InjuryType.BRUISE, position: [0, 0.8, 0],
  severity: 0.8, hitCount: 1, timestamp: 0, ...overrides,
});

const colorsOf = (mesh: FighterCostume): number[] => Array.from(mesh.geometry.getAttribute("color").array);

/** Bind-space centroid of the vertices whose color differs from `before`. */
function paintedCenter(mesh: FighterCostume, before: readonly number[]): THREE.Vector3 {
  const after = colorsOf(mesh);
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < after.length / 3; i++) {
    if (Math.abs(after[i * 3] - before[i * 3]) < 1e-4 && Math.abs(after[i * 3 + 1] - before[i * 3 + 1]) < 1e-4) continue;
    center.add(vertex.fromBufferAttribute(mesh.geometry.getAttribute("position"), i));
    count++;
  }
  expect(count).toBeGreaterThan(0);
  return center.divideScalar(count);
}

describe("fighter atlas", () => {
  it("keeps every weave inside its own column and closes even fold counts", () => {
    FIGHTER_WEAVES.forEach((weave, column) => {
      for (let across = -3; across <= 3; across += 0.1) {
        const u = fighterAtlasU(weave, across) * FIGHTER_WEAVES.length;
        expect(u).toBeGreaterThan(column);
        expect(u).toBeLessThan(column + 1);
      }
      expect(fighterAtlasU(weave, 4)).toBeCloseTo(fighterAtlasU(weave, 0));
    });
  });
});

describe("fighter head", () => {
  it.each(roster)("puts a closed, detailed %s head on the body's skeleton", (archetype) => {
    const costume = create(archetype);
    try {
      const head = headOf(costume);
      expect(head.skeleton).toBe(costume.skeleton);
      const total = costume.geometry.getAttribute("position").count + head.geometry.getAttribute("position").count;
      expect(total).toBeLessThan(getFighterGeometryTier(false).vertexBudget);
      const uv = head.geometry.getAttribute("uv");
      const position = head.geometry.getAttribute("position");
      const seams = new Map<string, number>();
      let nose = -Infinity;
      for (let i = 0; i < uv.count; i++) {
        expect(uv.getX(i)).toBeGreaterThanOrEqual(0);
        expect(uv.getX(i)).toBeLessThanOrEqual(1);
        // The front center of the image must be the front center of the face.
        if (Math.abs(uv.getX(i) - 0.5) < 1e-6) {
          expect(position.getX(i)).toBeCloseTo(0);
          nose = Math.max(nose, position.getZ(i));
        }
        const row = uv.getY(i).toFixed(5);
        if (uv.getX(i) === 0) seams.set(row, position.getZ(i));
        if (uv.getX(i) === 1) expect(position.getZ(i)).toBeCloseTo(seams.get(row) ?? NaN);
      }
      expect(nose).toBeGreaterThan(0.1);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("spends more of the image on the face than on the back", () => {
    expect(headAngle(0.5)).toBe(0);
    expect(headAngle(1)).toBeCloseTo(Math.PI);
    expect(headAngle(0)).toBeCloseTo(-Math.PI);
    expect(headAngle(0.6)).toBeLessThan(0.2 * Math.PI);
    // The baked skins put eyes at u≈0.38/0.62 and ears at u≈0.14/0.86;
    // the sculpt's relief bumps must sit at those same angles.
    expect(Math.abs(headAngle(0.38))).toBeCloseTo(0.42, 1);
    expect(Math.abs(headAngle(0.14))).toBeCloseTo(1.98, 1);
  });

  it("interpolates the sculpted skull profile in the right direction", () => {
    // At the back of the head (π) there is no facial relief, so z directly
    // samples the authored back-depth row. The profile must reach each
    // row's value *at* that row, and must not jump across it.
    const back = (y: number): number => -skullSurfacePoint(y, Math.PI, 1).z;
    expect(back(0.104)).toBeCloseTo(0.062, 3); // crown
    expect(back(0.0285)).toBeCloseTo(0.086, 3); // temple: widest row
    expect(back(-0.103)).toBeCloseTo(0.055, 3); // jaw
    for (const row of [0.104, 0.066, 0.0285, -0.048, -0.103]) {
      expect(back(row + 1e-4), `crease above ${row}`).toBeCloseTo(back(row - 1e-4), 3);
    }
    // A mirrored segment would put the crown's narrow radius at the temple.
    expect(back(0.0285)).toBeGreaterThan(back(0.104) + 0.015);
  });

  it("scales both skull axes so headgear built on it never drifts", () => {
    for (const angle of [0, 0.42, 1.98, Math.PI]) {
      const plain = skullSurfacePoint(-0.01, angle, 1);
      const broad = skullSurfacePoint(-0.01, angle, 1.16);
      expect(broad.x).toBeCloseTo(plain.x * 1.16, 6);
      expect(broad.z).toBeCloseTo(plain.z * 1.16, 6);
      expect(broad.y).toBe(plain.y);
    }
  });
});

describe("fighter head relief assets", () => {
  it.each(roster)("ships a portrait-matched skin and its relief maps for %s", (archetype) => {
    const paths = [
      FIGHTER_HEAD_TEXTURES[archetype],
      FIGHTER_HEAD_RELIEF_TEXTURES[archetype].normal,
      FIGHTER_HEAD_RELIEF_TEXTURES[archetype].surface,
    ];
    for (const path of paths) {
      expect(path.startsWith("/assets/visual/fighters/")).toBe(true);
      // Both the app source and the gh-pages copy must stay in sync.
      expect(existsSync(join(process.cwd(), "public", path)), path).toBe(true);
      expect(existsSync(join(process.cwd(), "docs", path)), path).toBe(true);
    }
  });
});

describe("fighter textures", () => {
  it("falls back to plain colors for maps that never arrive", () => {
    const costume = create(PlayerArchetype.HACKER);
    try {
      const map = new THREE.Texture();
      applyFighterTextures(costume, {
        color: map, normal: null, surface: null, head: null, headNormal: map, headSurface: map,
      });
      expect(costume.material.map).toBe(map);
      expect(costume.material.roughness).toBeLessThan(1);
      const head = headOf(costume);
      expect(head.material.map).toBeNull();
      // Relief must never emboss an unloaded face over the plain fallback.
      expect(head.material.normalMap).toBeNull();
      expect(head.material.roughnessMap).toBeNull();
      applyFighterTextures(costume, {
        color: null, normal: null, surface: null, head: null, headNormal: null, headSurface: null,
      });
      expect(costume.material.color.r).toBe(1);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("reads its own roughness when no surface map arrives", () => {
    const costume = create(PlayerArchetype.AMSALJA);
    try {
      const color = new THREE.Texture();
      applyFighterTextures(costume, {
        color, normal: null, surface: null, head: null, headNormal: null, headSurface: null,
      });
      // A surface map scales the factors; without one they are the whole story,
      // so the cloth must not go fully rough and metallic.
      expect(costume.material.roughness).toBeLessThan(1);
      expect(costume.material.metalness).toBeLessThan(0.5);
      expect(costume.material.normalMap).toBeNull();
      expect(costume.material.aoMap).toBeNull();
      // The atlas is sRGB-authored, so it is gained up to read as-is.
      expect(costume.material.color.r).toBeGreaterThan(1);
      // Re-applying a real surface map switches to scaling mode.
      applyFighterTextures(costume, {
        color, normal: color, surface: color, head: null, headNormal: null, headSurface: null,
      });
      expect(costume.material.roughness).toBe(1);
      expect(costume.material.metalness).toBeCloseTo(0.6, 6);
      expect(costume.material.aoMap).toBe(color);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("paints a costume that carries no sculpted head instead of throwing", () => {
    const costume = create(PlayerArchetype.AMSALJA);
    try {
      // A body-only build (an LOD, or a test double) has no head child. The
      // body still has to take its textures.
      const head = getFighterHead(costume)!;
      expect(head).toBeDefined();
      costume.remove(head);
      try {
        expect(getFighterHead(costume)).toBeUndefined();
        const map = new THREE.Texture();
        expect(() =>
          applyFighterTextures(costume, {
            color: map, normal: map, surface: map, head: map, headNormal: map, headSurface: map,
          }),
        ).not.toThrow();
        expect(costume.material.map).toBe(map);
      } finally {
        costume.add(head);
      }
    } finally {
      disposeFighterCostume(costume);
    }
  });

  describe("streaming", () => {
    afterEach(() => { vi.restoreAllMocks(); });

    const requested = (mobile: boolean) => {
      const load = vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation(() => new THREE.Texture());
      const costume = create(PlayerArchetype.MUSA, mobile);
      const { unmount } = renderHook(() => useFighterAppearance(costume, PlayerArchetype.MUSA, mobile));
      const paths = load.mock.calls.map(([url]) => String(url));
      return { load, costume, paths, close: () => { unmount(); disposeFighterCostume(costume); } };
    };

    it("loads all maps on desktop and skips relief on mobile", () => {
      const has = (paths: string[], path: string) => paths.some((url) => url.endsWith(path));
      const desktop = requested(false);
      const musaRelief = FIGHTER_HEAD_RELIEF_TEXTURES.musa;
      for (const path of [
        ...Object.values(FIGHTER_MATERIAL_TEXTURES),
        FIGHTER_HEAD_TEXTURES.musa,
        musaRelief.normal,
        musaRelief.surface,
      ]) {
        expect(has(desktop.paths, path), path).toBe(true);
      }
      expect(desktop.paths).toHaveLength(6);
      desktop.close();
      vi.restoreAllMocks();
      const mobile = requested(true);
      expect(mobile.paths).toHaveLength(2);
      expect(has(mobile.paths, FIGHTER_MATERIAL_TEXTURES.normal)).toBe(false);
      expect(has(mobile.paths, musaRelief.normal)).toBe(false);
      mobile.close();
    });

    it("shades the photographic face with its own normal and ORM maps", () => {
      const { load, costume, close } = requested(false);
      const face = new THREE.Texture();
      const relief = new THREE.Texture();
      const call = (path: string, texture: THREE.Texture) =>
        load.mock.calls.find(([url]) => String(url).endsWith(path))?.[1]?.(texture as THREE.Texture<HTMLImageElement>);
      act(() => {
        call(FIGHTER_HEAD_TEXTURES.musa, face);
        call(FIGHTER_HEAD_RELIEF_TEXTURES.musa.normal, relief);
        call(FIGHTER_HEAD_RELIEF_TEXTURES.musa.surface, relief);
      });
      const head = headOf(costume).material;
      expect(head.map).toBe(face);
      expect(head.normalMap).toBe(relief);
      expect(head.roughnessMap).toBe(relief);
      expect(head.aoMap).toBe(relief);
      expect(head.roughness).toBe(1);
      expect(head.metalness).toBe(0);
      close();
    });

    it("shows the photographic face untinted once it arrives", () => {
      const { load, costume, close } = requested(true);
      const face = new THREE.Texture();
      const call = load.mock.calls.find(([url]) => String(url).endsWith(FIGHTER_HEAD_TEXTURES.musa));
      act(() => call?.[1]?.(face as THREE.Texture<HTMLImageElement>));
      const head = headOf(costume);
      expect(head.material.map).toBe(face);
      expect(colorsOf(head).every((channel) => channel === 1)).toBe(true);
      close();
    });
  });
});

describe("fighter injuries", () => {
  it("marks the struck region and heals completely", () => {
    const costume = create(PlayerArchetype.MUSA);
    try {
      const body = colorsOf(costume);
      const cases = [
        [BodyRegion.LEFT_LEG, (at: THREE.Vector3) => at.x < 0 && at.y < 1],
        [BodyRegion.RIGHT_ARM, (at: THREE.Vector3) => at.x > 0.25 && at.y > 1.2],
        [BodyRegion.TORSO, (at: THREE.Vector3) => Math.abs(at.x) < 0.1 && at.z > 0 && at.y > 1.2],
      ] as const;
      for (const [region, isExpected] of cases) {
        paintFighterInjuries(costume, [injury({ region })], false);
        expect(isExpected(paintedCenter(costume, body)), region).toBe(true);
      }
      paintFighterInjuries(costume, [], false);
      expect(colorsOf(costume)).toEqual(body);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("covers every region on every fighter", () => {
    for (const archetype of roster) {
      const costume = create(archetype);
      const parts = [costume, headOf(costume)];
      const before = parts.map(colorsOf);
      for (const region of Object.values(BodyRegion)) {
        paintFighterInjuries(costume, [injury({ region })], false);
        const changed = parts.some((part, i) => colorsOf(part).some((value, j) => value !== before[i][j]));
        expect(changed, `${archetype} ${region}`).toBe(true);
      }
      disposeFighterCostume(costume);
    }
  });

  it("darkens with repeated hits but never paints the fighter black", () => {
    const costume = create(PlayerArchetype.JOJIK_POKRYEOKBAE);
    try {
      const head = headOf(costume);
      const darkest = (hitCount: number) => {
        paintFighterInjuries(costume, [injury({ region: BodyRegion.HEAD, severity: 1, hitCount })], true);
        return Math.min(...colorsOf(head).filter((_, i) => i % 3 === 0));
      };
      const once = darkest(1);
      const often = darkest(20);
      expect(often).toBeLessThan(once);
      expect(often).toBeGreaterThan(0.15);
    } finally {
      disposeFighterCostume(costume);
    }
  });
});
