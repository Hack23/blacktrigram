import { describe, expect, it } from "vitest";
import { PlayerArchetype } from "../../../../../types/common";
import { ARCHETYPE_DOJANG_THEMES, getDojangTheme } from "./archetypeDojangThemes";

describe("archetypeDojangThemes", () => {
  const archetypes = Object.values(PlayerArchetype);

  it("defines a bespoke theme for every PlayerArchetype", () => {
    for (const archetype of archetypes) {
      const theme = getDojangTheme(archetype);
      expect(theme.archetype).toBe(archetype);
      expect(theme.nameKorean.length).toBeGreaterThan(0);
      expect(theme.nameEnglish.length).toBeGreaterThan(0);
      expect(theme.architecture.length).toBeGreaterThan(0);
      expect(theme.fogNear).toBeLessThan(theme.fogFar);
      expect(theme.signage.signText.primary.length).toBeGreaterThan(0);
      expect(theme.signage.signText.secondary.length).toBeGreaterThan(0);
      expect(theme.signage.signText.tertiary.length).toBeGreaterThan(0);
      expect(theme.textures.skyline).toMatch(/^\/assets\/visual\/bg\//);
      expect(theme.textures.floor).toMatch(/^\/assets\/visual\/bg\//);
      expect(theme.textures.wall).toMatch(/^\/assets\/visual\/bg\//);
      expect(theme.signage.mottoKorean.length).toBeGreaterThan(0);
      expect(theme.signage.mottoEnglish.length).toBeGreaterThan(0);
    }
  });

  it("gives every archetype a unique skyline, floor, and wall texture", () => {
    const skylines = new Set(archetypes.map((a) => ARCHETYPE_DOJANG_THEMES[a].textures.skyline));
    const floors = new Set(archetypes.map((a) => ARCHETYPE_DOJANG_THEMES[a].textures.floor));
    const walls = new Set(archetypes.map((a) => ARCHETYPE_DOJANG_THEMES[a].textures.wall));
    expect(skylines.size).toBe(archetypes.length);
    expect(floors.size).toBe(archetypes.length);
    expect(walls.size).toBe(archetypes.length);
  });

  it("gives every archetype a distinct architecture and atmosphere", () => {
    expect(new Set(archetypes.map((a) => ARCHETYPE_DOJANG_THEMES[a].architecture)).size).toBe(archetypes.length);
    expect(new Set(archetypes.map((a) => `${ARCHETYPE_DOJANG_THEMES[a].fogNear}/${ARCHETYPE_DOJANG_THEMES[a].fogFar}`)).size).toBe(archetypes.length);
    expect(getDojangTheme(PlayerArchetype.MUSA).hasRain).toBe(false);
    expect(getDojangTheme(PlayerArchetype.JOJIK_POKRYEOKBAE).fogFar).toBeLessThan(getDojangTheme(PlayerArchetype.MUSA).fogFar);
  });

  it("keeps the hacker penthouse indoors with no rain", () => {
    const hackerTheme = getDojangTheme(PlayerArchetype.HACKER);
    expect(hackerTheme.hasRain).toBe(false);
    expect(hackerTheme.textures.skyline).toContain("hacker");
  });

  it("defaults to AMSALJA rooftop dojang when archetype is omitted", () => {
    expect(getDojangTheme(undefined).archetype).toBe(PlayerArchetype.AMSALJA);
  });
});
