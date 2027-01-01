import { describe, expect, it } from "vitest";
import { PlayerArchetype } from "../../../../../types/common";
import { ARCHETYPE_DOJANG_THEMES } from "./archetypeDojangThemes";
import { createArchetypePropsBuild, type ArchetypePropsOptions } from "./archetypePropsGeometry";
import { getCornerPylonPositions } from "./rooftopLayout";

const WIDTH = 10;
const DEPTH = 7.5;
/** Back walkway margin behind the fight area (rooftopLayout BACK_MARGIN). */
const BACK = 2.4;

const optionsFor = (archetype: PlayerArchetype): ArchetypePropsOptions => {
  const theme = ARCHETYPE_DOJANG_THEMES[archetype];
  return {
    architecture: theme.architecture,
    worldWidth: WIDTH,
    worldDepth: DEPTH,
    primaryColor: theme.signage.primaryColor,
    accentColor: theme.signage.accentColor,
  };
};

const isInsideFightArea = (x: number, z: number): boolean =>
  Math.abs(x) < WIDTH / 2 - 0.01 && Math.abs(z) < DEPTH / 2 - 0.01;

describe("archetype props geometry", () => {
  it.each(Object.values(PlayerArchetype))("builds finished, textured props outside the fight area for %s", (archetype) => {
    const build = createArchetypePropsBuild(optionsFor(archetype));
    const { geometry } = build;
    const position = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");

    expect(position.count).toBeGreaterThan(100);
    expect(uv).toBeDefined();
    for (let i = 0; i < position.count; i++) {
      expect(Number.isFinite(position.getX(i))).toBe(true);
      expect(Number.isFinite(position.getY(i))).toBe(true);
      expect(Number.isFinite(position.getZ(i))).toBe(true);
      // No prop vertex may intrude into the physical fight rectangle.
      expect(isInsideFightArea(position.getX(i), position.getZ(i)),
        `vertex ${i} at ${position.getX(i).toFixed(2)},${position.getZ(i).toFixed(2)}`).toBe(false);
      // Atlas UVs stay inside the shared texture.
      expect(uv.getX(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getX(i)).toBeLessThanOrEqual(1);
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getY(i)).toBeLessThanOrEqual(1);
    }
    for (const led of build.leds) {
      expect(isInsideFightArea(led.position[0], led.position[2])).toBe(false);
    }
    geometry.dispose();
  });

  it("wraps every corner pylon in a textured hazard band", () => {
    const build = createArchetypePropsBuild(optionsFor(PlayerArchetype.HACKER));
    const position = build.geometry.getAttribute("position");
    for (const [cx, , cz] of getCornerPylonPositions(WIDTH, DEPTH)) {
      let found = false;
      for (let i = 0; i < position.count && !found; i++) {
        found =
          Math.abs(position.getX(i) - cx) < 0.18 &&
          Math.abs(position.getZ(i) - cz) < 0.18 &&
          Math.abs(position.getY(i) - 0.42) < 0.12;
      }
      expect(found, `pylon band at ${cx},${cz}`).toBe(true);
    }
    build.geometry.dispose();
  });

  it("gives the hacker dojang a workstation: screens, holo ring and practical light", () => {
    const theme = ARCHETYPE_DOJANG_THEMES[PlayerArchetype.HACKER];
    const build = createArchetypePropsBuild(optionsFor(PlayerArchetype.HACKER));
    build.geometry.computeBoundingBox();
    // Desk reaches well past the right edge of the fight area...
    expect(build.geometry.boundingBox?.max.x).toBeGreaterThan(WIDTH / 2 + 2);
    // ...and server faces sit behind the parapet at the back.
    expect(build.geometry.boundingBox?.min.z).toBeLessThan(-(DEPTH / 2 + BACK));
    expect(build.holoRing?.color).toBe(theme.signage.primaryColor);
    expect(build.practicalLight?.color).toBe(theme.signage.primaryColor);
    expect(build.leds.length).toBeGreaterThan(10);
    build.geometry.dispose();
  });

  it("gives the command deck a radar scanner and the dock a warm work light", () => {
    const command = createArchetypePropsBuild(optionsFor(PlayerArchetype.JEONGBO_YOWON));
    expect(command.radarScanner).toBeDefined();
    expect(command.practicalLight).toBeDefined();
    command.geometry.dispose();

    const dock = createArchetypePropsBuild(optionsFor(PlayerArchetype.JOJIK_POKRYEOKBAE));
    expect(dock.practicalLight?.color).toBe(0xffb45e);
    expect(dock.leds.some(({ color }) => color === 0xffc46b)).toBe(true);
    dock.geometry.dispose();
  });

  it("stays clear of the fight area at the smallest arena size too", () => {
    for (const archetype of Object.values(PlayerArchetype)) {
      const build = createArchetypePropsBuild({ ...optionsFor(archetype), worldWidth: 6, worldDepth: 4.5 });
      const position = build.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) {
        const inside = Math.abs(position.getX(i)) < 3 - 0.01 && Math.abs(position.getZ(i)) < 2.25 - 0.01;
        expect(inside, `${archetype} vertex ${i}`).toBe(false);
      }
      build.geometry.dispose();
    }
  });
});
