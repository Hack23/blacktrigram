import { describe, expect, it } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../types/common";
import { KoreanTechniquesSystem } from "../trigram/KoreanTechniques";
import { getTechniqueReach } from "./TechniqueReach";

const base = {
  archetype: PlayerArchetype.MUSA,
  stance: TrigramStance.JIN,
  defenderArchetype: PlayerArchetype.MUSA,
};

function reach(id: string) {
  return KoreanTechniquesSystem.getTechniqueById(id)!;
}

describe("shared technique range contract", () => {
  it("exposes long-range aerial travel without inventing reach for ordinary kicks", () => {
    const front = getTechniqueReach(reach("geon_frontal_kick"), { ...base, stance: TrigramStance.GEON, distance: 0 });
    const flying = getTechniqueReach(reach("jin_flying_sidekick"), { ...base, distance: 0 });
    expect(flying.reach).toBeGreaterThan(front.reach);
    expect(flying.canReach).toBe(true);
    expect(getTechniqueReach(reach("jin_flying_sidekick"), { ...base, distance: flying.reach + 0.001 }).canReach).toBe(false);
  });

  it("keeps short-range knee strikes distinct from long kicks", () => {
    const knee = getTechniqueReach(reach("jin_knee_strike"), { ...base, distance: 0 });
    const front = getTechniqueReach(reach("geon_frontal_kick"), { ...base, stance: TrigramStance.GEON, distance: 0 });
    expect(knee.reach).toBeLessThan(front.reach);
  });

  it("uses the defender radius in every screen's range decision", () => {
    const close = getTechniqueReach(reach("jin_knee_strike"), { ...base, distance: 1 });
    expect(close.reach).toBeGreaterThan(close.limbReach);
  });
});
