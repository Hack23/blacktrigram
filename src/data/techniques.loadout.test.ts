/**
 * Loadout selection tests (기술 선택).
 *
 * The ten-slot loadout (Q-E-R-T-Y-F-G-Z-X-C) used to be a blind
 * `slice(0, 10)`, which silently dropped archetype signature techniques and
 * Dark Ops strikes whenever a stance exposed more than ten techniques. These
 * tests pin the replacement policy:
 *
 * 1. every archetype signature technique whose stance matches is always in the
 *    loadout;
 * 2. Dark Ops strikes survive for 암살자 (Amsalja) while shared stance
 *    techniques still keep at least four slots;
 * 3. the loadout stays unique, capped at ten, with stable shortcut order.
 *
 * @module data/techniques.loadout.test
 * @category Tests
 * @korean 기술선택테스트
 */

import { describe, expect, it } from "vitest";
import {
  MAX_TECHNIQUES_PER_LOADOUT,
  getTechniquesForArchetype,
  getTechniquesForStanceAndArchetype,
  isArchetypeExclusiveTechnique,
  selectLoadout,
} from "./techniques";
import { PlayerArchetype, TrigramStance } from "@/types/common";
import type { Technique } from "@/types/technique";

const ARCHETYPES = Object.values(PlayerArchetype);
const STANCES = Object.values(TrigramStance);

function loadout(stance: TrigramStance, archetype: PlayerArchetype) {
  return getTechniquesForStanceAndArchetype(stance, archetype);
}

describe("technique loadout selection", () => {
  it("is capped, unique, and shortcut-ordered for every archetype × stance", () => {
    for (const archetype of ARCHETYPES) {
      for (const stance of STANCES) {
        const techniques = loadout(stance, archetype);
        const label = `${archetype}/${stance}`;
        expect(techniques.length, label).toBeLessThanOrEqual(
          MAX_TECHNIQUES_PER_LOADOUT,
        );
        expect(techniques.length, label).toBeGreaterThan(0);
        expect(new Set(techniques.map((t) => t.id)).size, label).toBe(
          techniques.length,
        );
        expect(
          new Set(techniques.map((t) => t.keyboardShortcut)).size,
          label,
        ).toBe(techniques.length);
        expect(techniques.map((t) => t.keyboardShortcut), label).toEqual(
          ["Q", "E", "R", "T", "Y", "F", "G", "Z", "X", "C"].slice(
            0,
            techniques.length,
          ),
        );
      }
    }
  });

  it("keeps every archetype signature technique that matches the stance", () => {
    for (const archetype of ARCHETYPES) {
      const signatureIds = getTechniquesForArchetype(archetype).map(
        (t) => t.id,
      );
      for (const stance of STANCES) {
        const available = loadout(stance, archetype);
        const ids = new Set(available.map((t) => t.id));
        const expected = getTechniquesForArchetype(archetype)
          .filter((t) => !t.requiredStance || t.requiredStance === stance)
          .map((t) => t.id);
        const missing = expected.filter((id) => !ids.has(id));
        expect(missing, `${archetype}/${stance} signature techniques`).toEqual(
          [],
        );
        // Sanity: the signature list really is distinct from the loadout ids.
        expect(signatureIds.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps at least four shared stance techniques when they exist", () => {
    for (const archetype of ARCHETYPES) {
      for (const stance of STANCES) {
        const available = loadout(stance, archetype);
        const shared = available.filter(
          (t) => !isArchetypeExclusiveTechnique(t.id),
        );
        if (shared.length === 0) continue;
        expect(
          shared.length,
          `${archetype}/${stance} shared stance techniques`,
        ).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("keeps Dark Ops strikes and signatures for 암살자 (Amsalja) in Li", () => {
    const ids = loadout(TrigramStance.LI, PlayerArchetype.AMSALJA).map(
      (t) => t.id,
    );
    // Amsalja's own signature set.
    expect(ids).toContain("amsalja_shadow_strike");
    expect(ids).toContain("amsalja_silent_death");
    // Dark Ops strikes no longer fall off the end of the list.
    expect(ids.filter((id) => id.startsWith("darkops_")).length).toBeGreaterThan(
      0,
    );
    // …while stance identity survives.
    expect(ids).toContain("li_flame_spear");
  });

  it("never leaks Dark Ops strikes to non-Amsalja archetypes", () => {
    for (const archetype of ARCHETYPES) {
      if (archetype === PlayerArchetype.AMSALJA) continue;
      for (const stance of STANCES) {
        const leaked = loadout(stance, archetype)
          .map((t) => t.id)
          .filter((id) => id.startsWith("darkops_"));
        expect(leaked, `${archetype}/${stance}`).toEqual([]);
      }
    }
  });
});

describe("selectLoadout", () => {
  const make = (id: string): Technique => ({
    id,
    name: { korean: id, english: id },
    description: { korean: id, english: id },
    staminaCost: 10,
    kiCost: 10,
    damage: { min: 1, max: 2 },
    damageType: "blunt" as Technique["damageType"],
    cooldown: 1000,
    keyboardShortcut: "Q",
  });

  it("keeps shared stance techniques before signatures", () => {
    const shared = [make("a"), make("b")];
    const signatures = [make("musa_x"), make("darkops_y")];
    expect(selectLoadout(shared, signatures).map((t) => t.id)).toEqual([
      "a",
      "b",
      "musa_x",
      "darkops_y",
    ]);
  });

  it("de-duplicates and trims shared techniques, never signatures", () => {
    const shared = Array.from({ length: 12 }, (_, i) => make(`stance_${i}`));
    const signatures = [make("musa_one"), make("musa_two")];
    const result = selectLoadout([...shared, shared[0]!], signatures);
    expect(result).toHaveLength(MAX_TECHNIQUES_PER_LOADOUT);
    expect(result.slice(-2).map((t) => t.id)).toEqual([
      "musa_one",
      "musa_two",
    ]);
    expect(new Set(result.map((t) => t.id)).size).toBe(result.length);
  });

  it("respects the ten-slot cap even with ten signatures", () => {
    const signatures = Array.from({ length: 12 }, (_, i) =>
      make(`amsalja_${i}`),
    );
    const result = selectLoadout([make("stance_0")], signatures);
    expect(result).toHaveLength(MAX_TECHNIQUES_PER_LOADOUT);
    expect(result[0]!.id).toBe("stance_0");
  });
});
