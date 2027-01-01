/**
 * Tests for TransitionCalculator.
 *
 * Replaces the previous placeholder test (export exists) with contract
 * coverage of the cost model. The static calculator is the single cost
 * model: generateTransitionRule previously used a divergent flat cost
 * ({ki:10, stamina:15, 500ms}); it now delegates to calculateCost
 * (base ki 15 / stamina 10, adjacency-scaled, animation duration).
 * Expected values follow COMBAT_ARCHITECTURE's documented example:
 * adjacent GEON→TAE = { ki: 11, stamina: 7, timeMilliseconds: 600 }.
 */

import { describe, expect, it } from "vitest";
import { TrigramStance } from "../../types/common";
import type { PlayerState } from "../player";
import { TransitionCalculator } from "./TransitionCalculator";

function playerWith(ki: number, stamina: number): PlayerState {
  return { ki, stamina } as unknown as PlayerState;
}

const richPlayer = playerWith(100, 100);

describe("TransitionCalculator.calculateCost", () => {
  it("is free for a self-transition", () => {
    expect(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.GEON),
    ).toEqual({ ki: 0, stamina: 0, timeMilliseconds: 0 });
  });

  it("matches the documented adjacent cost (GEON→TAE)", () => {
    expect(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.TAE),
    ).toEqual({ ki: 11, stamina: 7, timeMilliseconds: 600 });
  });

  it("applies the smaller near-adjacent discount at distance 2", () => {
    // GEON→LI is two steps around the wheel: 15 * 0.85 ≈ 13, 10 * 0.85 ≈ 9.
    expect(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.LI),
    ).toEqual({ ki: 13, stamina: 9, timeMilliseconds: 600 });
  });

  it("charges the full base cost for opposite stances", () => {
    // GEON→SON is opposite (distance 4) on the wheel.
    expect(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.SON),
    ).toEqual({ ki: 15, stamina: 10, timeMilliseconds: 600 });
  });

  it("is symmetric for reversed transitions", () => {
    expect(
      TransitionCalculator.calculateCost(TrigramStance.TAE, TrigramStance.GEON),
    ).toEqual(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.TAE),
    );
    expect(
      TransitionCalculator.calculateCost(TrigramStance.SON, TrigramStance.GEON),
    ).toEqual(
      TransitionCalculator.calculateCost(TrigramStance.GEON, TrigramStance.SON),
    );
  });

  it("never charges non-positive costs and always uses the animation duration", () => {
    for (const from of Object.values(TrigramStance)) {
      for (const to of Object.values(TrigramStance)) {
        const cost = TransitionCalculator.calculateCost(from, to);
        expect(cost.ki).toBeGreaterThanOrEqual(0);
        expect(cost.stamina).toBeGreaterThanOrEqual(0);
        expect(cost.timeMilliseconds).toBe(from === to ? 0 : 600);
      }
    }
  });
});

describe("TransitionCalculator.generateTransitionRule", () => {
  it("uses the same cost model as calculateCost (regression)", () => {
    const calculator = new TransitionCalculator();
    for (const [from, to] of [
      [TrigramStance.GEON, TrigramStance.TAE],
      [TrigramStance.GEON, TrigramStance.SON],
      [TrigramStance.LI, TrigramStance.LI],
    ] as const) {
      const rule = calculator.generateTransitionRule(from, to);
      expect(rule.cost).toEqual(TransitionCalculator.calculateCost(from, to));
      expect(rule.from).toBe(from);
      expect(rule.to).toBe(to);
      expect(rule.effectiveness).toBe(1.0);
      expect(rule.conditions).toEqual([]);
    }
  });

  it("describes the transition bilingually", () => {
    const rule = new TransitionCalculator().generateTransitionRule(
      TrigramStance.GEON,
      TrigramStance.TAE,
    );
    expect(rule.description.english).toBe("Transition from geon to tae");
    expect(rule.description.korean).toContain("geon");
    expect(rule.description.korean).toContain("tae");
  });
});

describe("TransitionCalculator validity checks", () => {
  it("canTransition requires enough ki AND stamina (inclusive bounds)", () => {
    // Adjacent cost is { ki: 11, stamina: 7 }.
    expect(
      TransitionCalculator.canTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        playerWith(11, 7),
      ),
    ).toBe(true);
    expect(
      TransitionCalculator.canTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        playerWith(10, 100),
      ),
    ).toBe(false);
    expect(
      TransitionCalculator.canTransition(
        TrigramStance.GEON,
        TrigramStance.TAE,
        playerWith(100, 6),
      ),
    ).toBe(false);
  });

  it("isTransitionValid mirrors canTransition, including free self-transitions", () => {
    expect(
      TransitionCalculator.isTransitionValid(
        TrigramStance.GEON,
        TrigramStance.TAE,
        richPlayer,
      ),
    ).toBe(true);
    expect(
      TransitionCalculator.isTransitionValid(
        TrigramStance.GEON,
        TrigramStance.GEON,
        playerWith(0, 0),
      ),
    ).toBe(true);
  });

  it("cost accessors agree with calculateCost regardless of player", () => {
    const poor = playerWith(0, 0);
    expect(
      TransitionCalculator.getKiCost(TrigramStance.GEON, TrigramStance.TAE, poor),
    ).toBe(11);
    expect(
      TransitionCalculator.getStaminaCost(
        TrigramStance.GEON,
        TrigramStance.TAE,
        poor,
      ),
    ).toBe(7);
    expect(
      TransitionCalculator.getTransitionTime(
        TrigramStance.GEON,
        TrigramStance.TAE,
        poor,
      ),
    ).toBe(600);
    expect(
      TransitionCalculator.getKiCost(
        TrigramStance.GEON,
        TrigramStance.SON,
        richPlayer,
      ),
    ).toBe(15);
  });
});

describe("TransitionCalculator paths and distances", () => {
  it("getStanceDistance follows the wheel (0 self, 1 adjacent, 4 opposite)", () => {
    expect(
      TransitionCalculator.getStanceDistance(
        TrigramStance.GEON,
        TrigramStance.GEON,
      ),
    ).toBe(0);
    expect(
      TransitionCalculator.getStanceDistance(
        TrigramStance.GEON,
        TrigramStance.TAE,
      ),
    ).toBe(1);
    expect(
      TransitionCalculator.getStanceDistance(
        TrigramStance.GEON,
        TrigramStance.GON,
      ),
    ).toBe(1); // wraps around the wheel
    expect(
      TransitionCalculator.getStanceDistance(
        TrigramStance.GEON,
        TrigramStance.SON,
      ),
    ).toBe(4);
  });

  it("getTransitionType classifies direct / indirect / self", () => {
    expect(
      TransitionCalculator.getTransitionType(
        TrigramStance.GEON,
        TrigramStance.GEON,
      ),
    ).toBe("self");
    expect(
      TransitionCalculator.getTransitionType(
        TrigramStance.GEON,
        TrigramStance.TAE,
      ),
    ).toBe("direct");
    expect(
      TransitionCalculator.getTransitionType(
        TrigramStance.GEON,
        TrigramStance.SON,
      ),
    ).toBe("indirect");
  });

  it("getTransitionPath returns the direct path (and [from] for self)", () => {
    expect(
      TransitionCalculator.getTransitionPath(
        TrigramStance.GEON,
        TrigramStance.GON,
      ),
    ).toEqual([TrigramStance.GEON, TrigramStance.GON]);
    expect(
      TransitionCalculator.getTransitionPath(
        TrigramStance.LI,
        TrigramStance.LI,
      ),
    ).toEqual([TrigramStance.LI]);
  });

  it("calculatePathCost sums step costs and is zero for trivial paths", () => {
    expect(TransitionCalculator.calculatePathCost([])).toEqual({
      ki: 0,
      stamina: 0,
      timeMilliseconds: 0,
    });
    expect(
      TransitionCalculator.calculatePathCost([TrigramStance.GEON]),
    ).toEqual({ ki: 0, stamina: 0, timeMilliseconds: 0 });

    // GEON→TAE {11,7,600} + TAE→LI {11,7,600}
    expect(
      TransitionCalculator.calculatePathCost([
        TrigramStance.GEON,
        TrigramStance.TAE,
        TrigramStance.LI,
      ]),
    ).toEqual({ ki: 22, stamina: 14, timeMilliseconds: 1200 });
  });
});

describe("TransitionCalculator.getValidTransitions", () => {
  it("returns all 8 targets (including self) for a wealthy player", () => {
    const rules = TransitionCalculator.getValidTransitions(
      TrigramStance.GEON,
      richPlayer,
    );
    expect(rules).toHaveLength(8);
    expect(rules.map((r) => r.to)).toEqual(
      expect.arrayContaining(Object.values(TrigramStance)),
    );
    for (const rule of rules) {
      expect(rule.from).toBe(TrigramStance.GEON);
      expect(rule.cost).toEqual(
        TransitionCalculator.calculateCost(TrigramStance.GEON, rule.to),
      );
    }
  });

  it("returns only the free self-transition for an empty player", () => {
    const rules = TransitionCalculator.getValidTransitions(
      TrigramStance.GEON,
      playerWith(0, 0),
    );
    expect(rules).toHaveLength(1);
    expect(rules[0].to).toBe(TrigramStance.GEON);
    expect(rules[0].cost).toEqual({
      ki: 0,
      stamina: 0,
      timeMilliseconds: 0,
    });
  });

  it("filters by affordability at the boundary", () => {
    // Adjacent {11,7} affordable; opposite {15,10} not.
    const rules = TransitionCalculator.getValidTransitions(
      TrigramStance.GEON,
      playerWith(11, 7),
    );
    const targets = rules.map((r) => r.to);
    expect(targets).toContain(TrigramStance.TAE);
    expect(targets).toContain(TrigramStance.GON); // other adjacent
    expect(targets).not.toContain(TrigramStance.SON); // opposite, too expensive
  });
});
