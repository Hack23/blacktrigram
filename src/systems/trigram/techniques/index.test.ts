/**
 * Tests for the techniques barrel composition and lookup helpers.
 *
 * TRIGRAM_TECHNIQUES is the primary technique lookup for CombatSystem
 * and ComboSystem, so the barrel must compose the exact per-stance
 * arrays (identity, not copies) and its helpers must agree with them.
 * Also pins the stance-file helpers (Gam/Gon/Son) that previously had
 * no tests, and the Dark Ops unit partition invariant — every Dark Ops
 * technique belongs to exactly one unit (darkops_eye_gouge was missing
 * from the map entirely).
 */

import { describe, expect, it } from "vitest";
import {
  CombatAttackType,
  PlayerArchetype,
  TrigramStance,
} from "../../../types/common";
import {
  GAM_TECHNIQUES,
  GAN_TECHNIQUES,
  GEON_TECHNIQUES,
  GON_TECHNIQUES,
  JIN_TECHNIQUES,
  LI_TECHNIQUES,
  SON_TECHNIQUES,
  TAE_TECHNIQUES,
  getAllTechniques,
  getDarkOpsArchetypeBonus,
  getDarkOpsTechniqueById,
  getDarkOpsTechniquesByUnit,
  getGamTechniqueById,
  getGamTechniquesByType,
  getGonTechniqueById,
  getGonTechniquesByType,
  getSonTechniqueById,
  getSonTechniquesByType,
  getTechniqueById,
  getTechniqueCountByStance,
  getTechniquesByStance,
  getTotalTechniqueCount,
  TRIGRAM_TECHNIQUES,
  DARK_OPS_TECHNIQUES,
  DARK_OPS_UNITS,
} from "./index";

const EXPECTED_COUNTS: Record<TrigramStance, number> = {
  [TrigramStance.GEON]: 7,
  [TrigramStance.TAE]: 7,
  [TrigramStance.LI]: 6,
  [TrigramStance.JIN]: 6,
  [TrigramStance.SON]: 6,
  [TrigramStance.GAM]: 6,
  [TrigramStance.GAN]: 6,
  [TrigramStance.GON]: 7,
};

describe("TRIGRAM_TECHNIQUES composition", () => {
  it("maps each stance to its exact source array", () => {
    expect(TRIGRAM_TECHNIQUES[TrigramStance.GEON]).toBe(GEON_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.TAE]).toBe(TAE_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.LI]).toBe(LI_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.JIN]).toBe(JIN_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.SON]).toBe(SON_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.GAM]).toBe(GAM_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.GAN]).toBe(GAN_TECHNIQUES);
    expect(TRIGRAM_TECHNIQUES[TrigramStance.GON]).toBe(GON_TECHNIQUES);
  });

  it("keeps every technique in its declared stance", () => {
    for (const stance of Object.values(TrigramStance)) {
      for (const technique of TRIGRAM_TECHNIQUES[stance]) {
        expect(technique.stance).toBe(stance);
      }
    }
  });
});

describe("techniques index helpers", () => {
  it("getTechniquesByStance returns the stance array", () => {
    for (const stance of Object.values(TrigramStance)) {
      expect(getTechniquesByStance(stance)).toBe(TRIGRAM_TECHNIQUES[stance]);
    }
  });

  it("getTechniquesByStance returns [] for an unknown stance", () => {
    expect(
      getTechniquesByStance("invalid" as unknown as TrigramStance),
    ).toEqual([]);
  });

  it("getTechniqueById resolves a technique from every stance", () => {
    for (const stance of Object.values(TrigramStance)) {
      const [first] = TRIGRAM_TECHNIQUES[stance];
      expect(getTechniqueById(first.id)).toBe(first);
    }
  });

  it("getTechniqueById does not search Dark Ops and returns undefined when missing", () => {
    // Dark Ops techniques are stance-less extras; KoreanTechniquesSystem
    // is the lookup that includes them.
    expect(getTechniqueById("darkops_eye_gouge")).toBeUndefined();
    expect(getTechniqueById("no_such_technique")).toBeUndefined();
  });

  it("getAllTechniques flattens all 51 stance techniques with unique IDs", () => {
    const all = getAllTechniques();
    expect(all.length).toBe(51);
    expect(new Set(all.map((t) => t.id)).size).toBe(51);
    expect(all).toEqual(Object.values(TRIGRAM_TECHNIQUES).flat());
  });

  it("counts agree with the composed arrays", () => {
    expect(getTotalTechniqueCount()).toBe(51);
    expect(getTechniqueCountByStance()).toEqual(EXPECTED_COUNTS);
  });
});

describe("stance-file lookup helpers (Gam/Gon/Son)", () => {
  it("Gam helpers resolve by ID and by type", () => {
    const [first] = GAM_TECHNIQUES;
    expect(getGamTechniqueById(first.id)).toBe(first);
    expect(getGamTechniqueById("gam_missing")).toBeUndefined();

    const byType = getGamTechniquesByType(first.type as CombatAttackType);
    expect(byType.length).toBeGreaterThan(0);
    expect(byType.every((t) => t.type === first.type)).toBe(true);
    expect(byType).toEqual(GAM_TECHNIQUES.filter((t) => t.type === first.type));
  });

  it("Gon helpers resolve by ID and by type", () => {
    const [first] = GON_TECHNIQUES;
    expect(getGonTechniqueById(first.id)).toBe(first);
    expect(getGonTechniqueById("gon_missing")).toBeUndefined();

    const byType = getGonTechniquesByType(first.type as CombatAttackType);
    expect(byType.every((t) => t.type === first.type)).toBe(true);
    expect(byType).toEqual(GON_TECHNIQUES.filter((t) => t.type === first.type));
  });

  it("Son helpers resolve by ID and by type", () => {
    const [first] = SON_TECHNIQUES;
    expect(getSonTechniqueById(first.id)).toBe(first);
    expect(getSonTechniqueById("son_missing")).toBeUndefined();

    const byType = getSonTechniquesByType(first.type as CombatAttackType);
    expect(byType.every((t) => t.type === first.type)).toBe(true);
    expect(byType).toEqual(SON_TECHNIQUES.filter((t) => t.type === first.type));
  });

  it("count constants match array lengths", () => {
    const counts = getTechniqueCountByStance();
    expect(counts[TrigramStance.GAM]).toBe(GAM_TECHNIQUES.length);
    expect(counts[TrigramStance.GON]).toBe(GON_TECHNIQUES.length);
    expect(counts[TrigramStance.SON]).toBe(SON_TECHNIQUES.length);
    expect(counts[TrigramStance.GAN]).toBe(GAN_TECHNIQUES.length);
  });
});

describe("Dark Ops helpers", () => {
  it("partitions all 15 Dark Ops techniques across the five units exactly once", () => {
    const unitIds = (
      Object.keys(DARK_OPS_UNITS) as Array<keyof typeof DARK_OPS_UNITS>
    ).flatMap((unit) => getDarkOpsTechniquesByUnit(unit).map((t) => t.id));

    expect(new Set(unitIds).size).toBe(unitIds.length); // no duplicates
    expect([...unitIds].sort()).toEqual(
      DARK_OPS_TECHNIQUES.map((t) => t.id).sort(),
    );
  });

  it("includes the eye gouge in exactly one unit", () => {
    const owners = (
      Object.keys(DARK_OPS_UNITS) as Array<keyof typeof DARK_OPS_UNITS>
    ).filter((unit) =>
      getDarkOpsTechniquesByUnit(unit).some(
        (t) => t.id === "darkops_eye_gouge",
      ),
    );
    expect(owners).toHaveLength(1);
  });

  it("resolves Dark Ops techniques by ID", () => {
    expect(getDarkOpsTechniqueById("darkops_eye_gouge")?.id).toBe(
      "darkops_eye_gouge",
    );
    expect(getDarkOpsTechniqueById("darkops_missing")).toBeUndefined();
  });

  it("applies archetype bonuses with a neutral fallback", () => {
    expect(getDarkOpsArchetypeBonus(PlayerArchetype.AMSALJA)).toBe(1.3);
    expect(getDarkOpsArchetypeBonus(PlayerArchetype.MUSA)).toBe(0.85);
    expect(
      getDarkOpsArchetypeBonus("unknown" as PlayerArchetype),
    ).toBe(1.0);
  });
});
