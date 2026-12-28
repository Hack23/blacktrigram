import { describe, expect, it } from "vitest";
import { createMockPlayerState } from "../test/test-utils";
import { PlayerArchetype, TrigramStance } from "../types/common";
import { createSelectableTechniques, validateTechniqueRules } from "./techniqueSelection";

const range = { distance: 0, defenderArchetype: PlayerArchetype.MUSA };
const player = createMockPlayerState({ archetype: PlayerArchetype.MUSA, currentStance: TrigramStance.JIN });

describe("range-aware technique selection", () => {
  it("does not discard authored techniques before range filtering", () => {
    const techniques = createSelectableTechniques(TrigramStance.JIN, PlayerArchetype.MUSA, range);
    expect(techniques.map(t => t.id)).toContain("jin_jumping_front_kick");
    expect(techniques.map(t => t.id)).toContain("jin_knee_strike");
    expect(techniques.length).toBeGreaterThan(0);
  });

  it("marks unreachable techniques without changing their identity", () => {
    const techniques = createSelectableTechniques(TrigramStance.JIN, PlayerArchetype.MUSA, { ...range, distance: 99 });
    expect(techniques.length).toBeGreaterThan(0);
    expect(techniques.every(t => !t.inRange)).toBe(true);
  });

  it("keeps the physical reach marker available to screens", () => {
    const techniques = createSelectableTechniques(TrigramStance.JIN, PlayerArchetype.MUSA, { ...range, distance: 99 });
    expect(techniques[0]!.inRange).toBe(false);
    expect(techniques[0]!.reach).toBeGreaterThan(0);
  });
});
