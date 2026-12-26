/**
 * Tests for Combat System defensive outcome resolution.
 *
 * Exercises the live path — `resolveAttack` → `resolveBlockOutcome` →
 * `processDefensiveAction` (now private) — asserting on the public
 * `CombatResult.defensiveOutcome` / `isBlocked` surface rather than on the
 * internal helper directly. (This file previously called the public
 * `processDefensiveAction` method, which duplicated the production entry
 * point and is now an internal detail.)
 *
 * @module systems/CombatSystem.defensive.test
 * @category Combat System Tests
 * @korean 전투시스템방어테스트
 */

import {
  CombatAttackType,
  DamageType,
  PlayerArchetype,
} from "@/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CombatSystem from "./CombatSystem";
import { PlayerState } from "./player";
import { KoreanTechnique } from "./vitalpoint/types";
import { createPlayerFromArchetype } from "../utils/playerUtils";

describe("CombatSystem - Defensive Action Processing", () => {
  let combatSystem: CombatSystem;
  let baseAttacker: PlayerState;
  let baseDefender: PlayerState;

  function makeTechnique(attackPower: number): KoreanTechnique {
    return {
      id: "defensive_test_strike",
      name: { korean: "시험타격", english: "Test Strike", romanized: "siheomtagyeok" },
      koreanName: "시험타격",
      englishName: "Test Strike",
      romanized: "siheomtagyeok",
      description: { korean: "방어 판정용 시험 기술", english: "Test technique for defensive resolution" },
      stance: baseAttacker.currentStance,
      type: CombatAttackType.PUNCH,
      damageType: DamageType.BLUNT,
      damage: attackPower,
      reachConfig: { bodyPart: "arm", techniqueType: "punch", baseExtension: 0.95 },
      kiCost: 0,
      staminaCost: 0,
      accuracy: 0.95,
      executionTime: 300,
      recoveryTime: 500,
      critChance: 0,
      critMultiplier: 1.5,
    } as KoreanTechnique;
  }

  function resolve(
    defenderOverrides: Partial<PlayerState>,
    attackPower: number,
  ) {
    const defender: PlayerState = {
      ...baseDefender,
      isBlocking: true,
      isStunned: false,
      ...defenderOverrides,
    };
    return combatSystem.resolveAttack(
      baseAttacker,
      defender,
      makeTechnique(attackPower),
    );
  }

  beforeEach(() => {
    combatSystem = new CombatSystem();
    vi.spyOn(Math, "random").mockReturnValue(0); // always hits

    baseAttacker = {
      ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      position: { x: 0, y: 0 },
    };
    baseDefender = {
      ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
      position: { x: 0.5, y: 0 },
      balance: 80,
      stamina: 80,
      defense: 12,
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Parry Deflection (받아넘기기)", () => {
    it("should parry_deflect when defense power is at least 1.8x attack power", () => {
      const result = resolve({ balance: 90, stamina: 90, defense: 15 }, 10);

      expect(result.hit).toBe(true);
      expect(result.defensiveOutcome).toBe("parry_deflect");
      expect(result.isBlocked).toBe(true);
    });

    it("should parry_deflect with high balance and stamina", () => {
      const result = resolve({ balance: 100, stamina: 100, defense: 12 }, 15);

      expect(result.defensiveOutcome).toBe("parry_deflect");
      expect(result.isBlocked).toBe(true);
    });

    it("should parry_deflect with a very high defense stat", () => {
      const result = resolve({ balance: 80, stamina: 80, defense: 30 }, 15);

      expect(result.defensiveOutcome).toBe("parry_deflect");
    });
  });

  describe("Block Success (막기)", () => {
    it("should block_success when defense power matches attack power", () => {
      const result = resolve({ balance: 60, stamina: 60, defense: 10 }, 22);

      expect(result.defensiveOutcome).toBe("block_success");
      expect(result.isBlocked).toBe(true);
    });

    it("should block_success with adequate balance and stamina", () => {
      const result = resolve({ balance: 50, stamina: 70, defense: 10 }, 22);

      expect(result.defensiveOutcome).toBe("block_success");
      expect(result.isBlocked).toBe(true);
    });
  });

  describe("Guard Break (방어붕괴)", () => {
    it("should guard_break when balance is below 30", () => {
      const result = resolve({ balance: 25, stamina: 80, defense: 12 }, 15);

      expect(result.defensiveOutcome).toBe("guard_break");
      // A broken guard is reported as unblocked: the strike lands clean.
      expect(result.isBlocked).toBe(false);
    });

    it("should guard_break when defense power is below 0.6x attack power", () => {
      const result = resolve({ balance: 40, stamina: 40, defense: 8 }, 30);

      expect(result.defensiveOutcome).toBe("guard_break");
      expect(result.isBlocked).toBe(false);
    });

    it("should guard_break with low stamina", () => {
      const result = resolve({ balance: 50, stamina: 20, defense: 10 }, 25);

      expect(result.defensiveOutcome).toBe("guard_break");
    });

    it("should guard_break at zero balance", () => {
      const result = resolve({ balance: 0, stamina: 100, defense: 15 }, 15);

      expect(result.defensiveOutcome).toBe("guard_break");
    });

    it("should guard_break at zero stamina", () => {
      const result = resolve({ balance: 100, stamina: 0, defense: 15 }, 15);

      expect(result.defensiveOutcome).toBe("guard_break");
    });

    it("should guard_break with very low defense and resources", () => {
      const result = resolve({ balance: 30, stamina: 30, defense: 5 }, 30);

      expect(result.defensiveOutcome).toBe("guard_break");
    });
  });

  describe("Not blocking", () => {
    it("should report a null defensive outcome when the defender is not blocking", () => {
      const defender: PlayerState = {
        ...baseDefender,
        isBlocking: false,
        balance: 100,
        stamina: 100,
        defense: 15,
      };

      const result = combatSystem.resolveAttack(
        baseAttacker,
        defender,
        makeTechnique(10),
      );

      expect(result.hit).toBe(true);
      expect(result.defensiveOutcome).toBeNull();
      expect(result.isBlocked).toBe(false);
    });
  });
});
