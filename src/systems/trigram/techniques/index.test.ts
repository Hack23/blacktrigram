/**
 * Tests for the techniques barrel composition and lookup helpers.
 *
 * TRIGRAM_TECHNIQUES is the primary technique lookup for CombatSystem
 * and ComboSystem, so the barrel must compose the exact per-stance
 * arrays (identity, not copies) and its helpers must agree with them.
 * (Per-stance free-function getters and the Dark Ops unit map were
 * dead code — never called by the game — and have been removed.)
 */

import { describe, expect, it } from "vitest";
import {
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
  getTechniqueById,
  getTechniqueCountByStance,
  getTechniquesByStance,
  getTotalTechniqueCount,
  TRIGRAM_TECHNIQUES,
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
