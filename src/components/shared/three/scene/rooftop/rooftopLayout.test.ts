import { describe, expect, it } from "vitest";
import { PlayerArchetype } from "../../../../../types/common";
import { ARENA_QUALITY } from "./arenaQuality";
import { getDojangTheme } from "./archetypeDojangThemes";
import { createArchetypeArchitecture } from "./dojangArchitecture";
import {
  createCablePoints,
  createPolylineParts,
  createRooftopLayout,
  GATE_EAVE_LIFT,
  getEaveLift,
  type SignSpec,
} from "./rooftopLayout";

/** Every arena size the game uses, see `arenaWorldDimensions`. */
const ARENA_SIZES = [[6, 4.5], [8, 6], [10, 7.5], [12, 9], [14, 10.5]] as const;

const getSign = (signs: readonly SignSpec[], id: SignSpec["id"]): SignSpec => {
  const sign = signs.find((candidate) => candidate.id === id);
  if (!sign) throw new Error(`Missing sign ${id}`);
  return sign;
};

describe.each(ARENA_SIZES)("rooftop layout for a %d x %d m arena", (width, depth) => {
  const layout = createRooftopLayout(width, depth);

  it("draws the boundary exactly on the edge of the fight area", () => {
    const lines = layout.neon.filter(({ position, size }) => position[1] < 0.01 && size[1] < 0.01);
    expect(lines).toHaveLength(4);
    expect(Math.max(...lines.map(({ position }) => position[0]))).toBe(width / 2);
    expect(Math.min(...lines.map(({ position }) => position[0]))).toBe(-width / 2);
    expect(Math.max(...lines.map(({ position }) => position[2]))).toBe(depth / 2);
    expect(Math.min(...lines.map(({ position }) => position[2]))).toBe(-depth / 2);
    // Contact shadows are drawn at 0.012 m.
    for (const { position, size } of lines) expect(position[1] + size[1] / 2).toBeLessThan(0.012);
  });

  it("keeps the fight area free of obstacles", () => {
    for (const { shape, size, position } of layout.solids) {
      const halfX = shape === "box" ? size[0] / 2 : Math.max(size[0], size[2]);
      const halfZ = shape === "box" ? size[2] / 2 : halfX;
      const isInside =
        Math.abs(position[0]) - halfX < width / 2 && Math.abs(position[2]) - halfZ < depth / 2;
      expect(isInside, JSON.stringify(position)).toBe(false);
    }
  });

  it("covers the whole fight area with the deck", () => {
    const { deck } = layout;
    expect(deck.width).toBeGreaterThan(width);
    expect(deck.centerZ - deck.depth / 2).toBeLessThan(-depth / 2);
    expect(deck.centerZ + deck.depth / 2).toBeGreaterThan(depth / 2);
  });

  it.each(["dojang", "vital-strike", "discipline"] as const)("hangs no lantern in front of the %s sign", (id) => {
    const { position, width: signWidth, height } = getSign(layout.signs, id);
    for (const [x, y] of layout.lanterns) {
      const overlapsX = Math.abs(x - position[0]) < signWidth / 2 + 0.1;
      const overlapsY = Math.abs(y - position[1]) < height / 2 + 0.18;
      expect(overlapsX && overlapsY, `lantern at ${x}, ${y}`).toBe(false);
    }
  });

  it("keeps the signs beside the gate apart and clear of its pillar", () => {
    const vital = getSign(layout.signs, "vital-strike");
    const board = getSign(layout.signs, "discipline");
    expect(vital.position[0] - vital.width / 2).toBeGreaterThan(2.4 + 0.17);
    expect(board.position[0] - board.width / 2).toBeGreaterThan(vital.position[0] + vital.width / 2);
  });

  it("fits the trigram ring inside the fight area", () => {
    expect(layout.trigramRadius * 1.21).toBeLessThan(Math.min(width, depth) / 2);
  });
});

describe("rooftop layout", () => {
  it("shows the current discipline on the billboard", () => {
    expect(getSign(createRooftopLayout(10, 7.5, "combat").signs, "discipline").text).toBe("전투");
    expect(getSign(createRooftopLayout(10, 7.5, "training").signs, "discipline").text).toBe("수련");
  });

  it("applies an archetype palette to signs and the surrounding neon", () => {
    const signage = { primaryColor: 0x123456, accentColor: 0x654321 };
    const layout = createRooftopLayout(10, 7.5, "combat", signage);

    expect(getSign(layout.signs, "dojang").color).toBe(signage.primaryColor);
    expect(getSign(layout.signs, "discipline").color).toBe(signage.primaryColor);
    expect(getSign(layout.signs, "underground").color).toBe(signage.accentColor);
    expect(layout.neon.some(({ color }) => color === signage.primaryColor)).toBe(true);
    expect(layout.neon.some(({ color }) => color === signage.accentColor)).toBe(true);
  });

  it("curves the eaves up toward both ends only", () => {
    expect(getEaveLift(0)).toBe(0);
    expect(getEaveLift(-1)).toBeCloseTo(GATE_EAVE_LIFT);
    expect(getEaveLift(0.5)).toBeLessThan(GATE_EAVE_LIFT / 4);
  });

  it("anchors cables at both ends and sags in the middle", () => {
    const points = createCablePoints([0, 3, -1], [4, 3, -1], 0.4, 4);
    expect(points[0]).toEqual([0, 3, -1]);
    expect(points[4]).toEqual([4, 3, -1]);
    expect(points[2][1]).toBeCloseTo(2.6);
  });

  it("aligns each polyline part with its segment", () => {
    const [part, ...rest] = createPolylineParts([[0, 0, 2], [1, 1, 2]], 0.1, 0xff0000);
    expect(rest).toHaveLength(0);
    expect(part.position).toEqual([0.5, 0.5, 2]);
    expect(part.rotation?.[2]).toBeCloseTo(Math.PI / 4);
    expect(part.size[0]).toBeCloseTo(Math.SQRT2 + 0.1);
  });
});

describe("archetype architecture", () => {
  const layouts = Object.values(PlayerArchetype).map((archetype) => {
    const theme = getDojangTheme(archetype);
    return {
      archetype,
      theme,
      layout: createRooftopLayout(10, 7.5, "combat", theme.signage, theme.architecture),
    };
  });

  it("uses a different silhouette, gate treatment, and sign set for every archetype", () => {
    expect(new Set(layouts.map(({ layout }) => layout.architecture)).size).toBe(layouts.length);
    expect(new Set(layouts.map(({ layout }) => JSON.stringify(layout.solids))).size).toBe(layouts.length);
    expect(new Set(layouts.map(({ layout }) => layout.signs.map(({ text }) => text).join("|"))).size).toBe(layouts.length);
    expect(layouts.filter(({ layout }) => layout.gateRoof).map(({ archetype }) => archetype)).toEqual([PlayerArchetype.MUSA]);
    expect(layouts.filter(({ layout }) => layout.lanterns.length > 0).map(({ archetype }) => archetype)).toEqual([PlayerArchetype.MUSA]);
  });

  it("keeps every archetype's signature geometry outside the fight area", () => {
    for (const { archetype, layout } of layouts) {
      for (const { shape, size, position } of layout.solids) {
        const halfX = shape === "box" ? size[0] / 2 : Math.max(size[0], size[2]);
        const halfZ = shape === "box" ? size[2] / 2 : halfX;
        const isInside =
          Math.abs(position[0]) - halfX < 5 && Math.abs(position[2]) - halfZ < 3.75;
        expect(isInside, `${archetype}: ${JSON.stringify(position)}`).toBe(false);
      }
    }
  });

  it("uses each archetype's own sign text", () => {
    for (const { theme, layout } of layouts) {
      expect(getSign(layout.signs, "dojang").text).toBe(theme.signage.signText.primary);
      expect(getSign(layout.signs, "underground").text).toBe(theme.signage.signText.secondary);
      expect(getSign(layout.signs, "vital-strike").text).toBe(theme.signage.signText.tertiary);
    }
  });

  it("backs the side signs in every architecture", () => {
    for (const { archetype, layout } of layouts) {
      for (const id of ["vital-strike", "discipline"] as const) {
        const sign = getSign(layout.signs, id);
        const hasBacking = layout.solids.some((part) =>
          part.shape === "box" &&
          Math.abs(part.position[0] - sign.position[0]) < 0.001 &&
          Math.abs(part.position[1] - sign.position[1]) < 0.001 &&
          Math.abs(part.position[2] - sign.position[2]) <= 0.1 &&
          part.size[0] >= sign.width &&
          part.size[1] >= sign.height,
        );
        expect(hasBacking, `${archetype}: ${id}`).toBe(true);
      }
    }
  });

  it("keeps signature parts clear of the stairwell at every arena size", () => {
    for (const [width, depth] of ARENA_SIZES) {
      for (const archetype of Object.values(PlayerArchetype)) {
        const theme = getDojangTheme(archetype);
        const layout = createRooftopLayout(width, depth, "combat", theme.signage, theme.architecture);
        const backZ = -(depth / 2 + 2.4);
        const signature = createArchetypeArchitecture({
          architecture: theme.architecture,
          halfWidth: width / 2,
          backZ,
          gateZ: backZ + 0.7,
          propsZ: backZ + 1.1,
          palette: theme.signage,
        });
        const [bulkheadX, bulkheadY, bulkheadZ] = layout.bulkhead.position;
        const [bulkheadWidth, bulkheadHeight, bulkheadDepth] = layout.bulkhead.size;
        for (const part of [...signature.solids, ...signature.neon]) {
          const [x, y, z] = part.position;
          const [partWidth, partHeight, partDepth] = part.size;
          const overlaps =
            Math.abs(x - bulkheadX) < (partWidth + bulkheadWidth) / 2 &&
            Math.abs(y - bulkheadY) < (partHeight + bulkheadHeight) / 2 &&
            Math.abs(z - bulkheadZ) < (partDepth + bulkheadDepth) / 2;
          expect(overlaps, `${width}x${depth} ${archetype}: ${JSON.stringify(part.position)}`).toBe(false);
        }
      }
    }
  });
});

describe("corner pylons", () => {
  it("stand tall enough to read at the corners of the fight area", () => {
    const layout = createRooftopLayout(10, 7.5, "combat", getDojangTheme(PlayerArchetype.HACKER).signage,
      getDojangTheme(PlayerArchetype.HACKER).architecture);
    for (const [cx, , cz] of [[-5.3, 0, -4.05], [5.3, 0, -4.05], [-5.3, 0, 4.05], [5.3, 0, 4.05]] as const) {
      const near = layout.solids.filter(({ position }) =>
        Math.abs(position[0] - cx) < 0.01 && Math.abs(position[2] - cz) < 0.01);
      const top = Math.max(...near.map(({ position, size }) => position[1] + size[1] / 2));
      expect(top, `pylon at ${cx},${cz}`).toBeGreaterThan(0.9);
      // The whole pylon still sits outside the fight rectangle.
      expect(Math.abs(cx)).toBeGreaterThan(5);
    }
  });
});

describe("arena quality", () => {
  it("never spends more on a weaker tier", () => {
    const tiers = [ARENA_QUALITY.low, ARENA_QUALITY.medium, ARENA_QUALITY["mobile-high"], ARENA_QUALITY.high];
    for (const [index, tier] of tiers.slice(1).entries()) {
      expect(tier.rainDrops).toBeGreaterThanOrEqual(tiers[index].rainDrops);
      expect(tier.trafficLights).toBeGreaterThanOrEqual(tiers[index].trafficLights);
    }
    for (const [index, tier] of tiers.slice(1).entries()) {
      expect(Number(tier.practicalLights)).toBeGreaterThanOrEqual(Number(tiers[index].practicalLights));
    }
    expect(ARENA_QUALITY.low).toEqual({ rainDrops: 0, trafficLights: 0, wetReflections: false, practicalLights: false });
  });
});
