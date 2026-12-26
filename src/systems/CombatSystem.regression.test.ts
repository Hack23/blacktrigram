/**
 * Regression tests for systematic combat-resolution defects found by audit:
 *
 * - Blocking (isBlocking) was never consulted during attack resolution.
 * - Stance effectiveness scaled accuracy (up to guaranteed hits) instead
 *   of damage.
 * - `isCritical` reported the vital-point hit while `criticalHit` reported
 *   the critical roll — the two flags disagreed.
 * - Pain/consciousness/balance penalties were multiplied directly into
 *   live stats on every hit, compounding toward zero and never recovering.
 *   Consciousness stun was sticky: once set it could never clear because
 *   recovery was not wired into gameplay.
 * - `lastActionTime` was never stamped after creation, so the recovery
 *   gate in updatePlayerState was dead — and once armed, its blanket
 *   isStunned clear would fight the derived-stun/screen-timeout owners.
 *
 * @module systems/CombatSystem.regression.test
 * @korean 전투시스템회귀테스트
 */

import {
  CombatAttackType,
  DamageType,
  PlayerArchetype,
  TrigramStance,
} from "@/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CombatSystem, { createCombatResult } from "./CombatSystem";
import type { PlayerState } from "./player";
import { createPlayerFromArchetype } from "../utils/playerUtils";
import type { KoreanTechnique } from "./vitalpoint/types";

function makeTechnique(
  overrides: Partial<KoreanTechnique> = {},
): KoreanTechnique {
  return {
    id: "regression_punch",
    name: { korean: "주먹질", english: "Punch", romanized: "jumeokjil" },
    koreanName: "주먹질",
    englishName: "Punch",
    romanized: "jumeokjil",
    description: { korean: "기본 주먹 공격", english: "Basic punch attack" },
    stance: TrigramStance.GEON,
    type: CombatAttackType.PUNCH,
    damageType: DamageType.BLUNT,
    damage: 20,
    reachConfig: {
      bodyPart: "arm",
      techniqueType: "punch",
      baseExtension: 0.95,
    },
    kiCost: 5,
    staminaCost: 10,
    accuracy: 0.85,
    executionTime: 300,
    recoveryTime: 500,
    critChance: 0.1,
    critMultiplier: 1.5,
    ...overrides,
  } as KoreanTechnique;
}

describe("CombatSystem regression fixes", () => {
  let combatSystem: CombatSystem;
  let attacker: PlayerState;
  let defender: PlayerState;

  beforeEach(() => {
    combatSystem = new CombatSystem();
    // Point-blank, stationary, no animation context: resolution is the
    // accuracy roll + damage pipeline only.
    attacker = {
      ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      position: { x: 0, y: 0 },
    };
    defender = {
      ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
      position: { x: 0.5, y: 0 },
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("blocking", () => {
    it("reduces damage and flags isBlocked when the guard holds", () => {
      vi.spyOn(Math, "random").mockReturnValue(0); // always hits (and "crits")
      const technique = makeTechnique();

      const unblocked = combatSystem.resolveAttack(
        attacker,
        { ...defender, isBlocking: false },
        technique,
      );
      const blocked = combatSystem.resolveAttack(
        attacker,
        {
          ...defender,
          isBlocking: true,
          balance: 100,
          stamina: 100,
          isStunned: false,
        },
        technique,
      );

      expect(unblocked.hit).toBe(true);
      expect(unblocked.isBlocked).toBe(false);
      expect(blocked.hit).toBe(true);
      expect(blocked.isBlocked).toBe(true);
      expect(blocked.damage).toBeLessThan(unblocked.damage);
      expect(blocked.damage).toBeGreaterThan(0);
    });

    it("treats a guard break (balance < 30) as fully unblocked", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.5); // hits, no crit
      const technique = makeTechnique();

      const unblocked = combatSystem.resolveAttack(
        attacker,
        { ...defender, isBlocking: false },
        technique,
      );
      const guardBreak = combatSystem.resolveAttack(
        attacker,
        { ...defender, isBlocking: true, balance: 20, isStunned: false },
        technique,
      );

      expect(guardBreak.isBlocked).toBe(false);
      expect(guardBreak.damage).toBe(unblocked.damage);
    });
  });

  describe("critical flag consistency", () => {
    it("keeps isCritical and criticalHit in sync with the crit roll", () => {
      const technique = makeTechnique();

      vi.spyOn(Math, "random")
        .mockReturnValueOnce(0) // hit roll
        .mockReturnValueOnce(0.99); // crit roll: miss
      const noCrit = combatSystem.resolveAttack(attacker, defender, technique);
      expect(noCrit.hit).toBe(true);
      expect(noCrit.criticalHit).toBe(false);
      expect(noCrit.isCritical).toBe(noCrit.criticalHit);

      vi.spyOn(Math, "random")
        .mockReturnValueOnce(0) // hit roll
        .mockReturnValueOnce(0); // crit roll: crit
      const crit = combatSystem.resolveAttack(attacker, defender, technique);
      expect(crit.criticalHit).toBe(true);
      expect(crit.isCritical).toBe(crit.criticalHit);
    });
  });

  describe("stance effectiveness applies to damage", () => {
    it("deals more damage from a countering stance than a neutral one", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.5);

      const neutralAttacker: PlayerState = {
        ...attacker,
        currentStance: TrigramStance.GEON,
      };
      const counterAttacker: PlayerState = {
        ...attacker,
        currentStance: TrigramStance.GAM, // GAM counters GEON
      };
      const target: PlayerState = {
        ...defender,
        currentStance: TrigramStance.GEON,
      };

      const neutral = combatSystem.resolveAttack(
        neutralAttacker,
        target,
        makeTechnique({ stance: TrigramStance.GEON }),
      );
      const countered = combatSystem.resolveAttack(
        counterAttacker,
        target,
        makeTechnique({ stance: TrigramStance.GAM }),
      );

      expect(countered.hit).toBe(true);
      expect(countered.damage).toBeGreaterThan(neutral.damage);
      // 1.2x stance multiplier, modulo integer flooring/defense rounding.
      expect(countered.damage / neutral.damage).toBeGreaterThan(1.1);
      expect(countered.damage / neutral.damage).toBeLessThan(1.3);
    });
  });

  describe("derived stats (pain/consciousness/balance)", () => {
    function smallHit(dmg = 4) {
      return createCombatResult({
        hit: true,
        success: true,
        damage: dmg,
        technique: makeTechnique(),
        attacker,
        defender,
        effects: [],
      });
    }

    it("does not compound stat penalties across repeated hits", () => {
      const painfulDefender: PlayerState = {
        ...defender,
        pain: 30, // MODERATE tier: -10% attackPower
      };
      const baseAttack = painfulDefender.attackPower;

      const first = combatSystem.applyCombatResult(
        smallHit(),
        attacker,
        painfulDefender,
      ).updatedDefender;
      const second = combatSystem.applyCombatResult(
        smallHit(),
        attacker,
        first,
      ).updatedDefender;

      // Same pain tier before/after → identical derived stats, not a
      // second multiplicative application on the already-penalized value.
      expect(first.attackPower).toBe(Math.floor(baseAttack * 0.9));
      expect(second.attackPower).toBe(first.attackPower);
      expect(second.defense).toBe(first.defense);
    });

    it("restores base stats as pain dissipates during recovery", () => {
      const painfulDefender: PlayerState = {
        ...defender,
        pain: 30,
      };
      const baseAttack = painfulDefender.attackPower;

      const hit = combatSystem.applyCombatResult(
        smallHit(),
        attacker,
        painfulDefender,
      ).updatedDefender;
      expect(hit.attackPower).toBeLessThan(baseAttack);

      const recovered = combatSystem.applyRecovery(hit, 10_000);
      expect(recovered.pain).toBeLessThan(20); // back to MINIMAL tier
      expect(recovered.attackPower).toBe(baseAttack);
    });

    it("clears a consciousness stun once consciousness recovers", () => {
      const stunnedDefender: PlayerState = {
        ...defender,
        consciousness: 40, // STUNNED level (<50)
      };

      const hit = combatSystem.applyCombatResult(
        smallHit(),
        attacker,
        stunnedDefender,
      ).updatedDefender;
      expect(hit.isStunned).toBe(true);

      // Recovery is gated on 5s without head trauma; advance the clock.
      let now = Date.now();
      vi.spyOn(Date, "now").mockImplementation(() => now);
      now += 6_000;
      const recovered = combatSystem.applyRecovery(hit, 10_000);

      expect(recovered.consciousness).toBeGreaterThanOrEqual(50);
      expect(recovered.isStunned).toBe(false);
    });
  });

  describe("lastActionTime stamping and recovery gate", () => {
    it("stamps the attacker's lastActionTime when a result is applied", () => {
      const now = 1_700_000_000_000;
      vi.spyOn(Date, "now").mockReturnValue(now);

      const { updatedAttacker } = combatSystem.applyCombatResult(
        createCombatResult({
          hit: true,
          success: true,
          damage: 4,
          technique: makeTechnique(),
          attacker,
          defender,
          effects: [],
        }),
        attacker,
        defender,
      );

      expect(updatedAttacker.lastActionTime).toBe(now);
    });

    it("retires isCountering after the recovery window but never clears isStunned", () => {
      const t0 = 1_700_000_000_000;
      const player: PlayerState = {
        ...defender,
        lastActionTime: t0,
        recoveryTime: 500,
        // Externally owned stun (e.g. screen knockdown timeout) — the
        // CombatSystem gate must not cut it short.
        isStunned: true,
        isCountering: true,
      };
      vi.spyOn(Date, "now").mockReturnValue(t0 + 600);

      const updated = combatSystem.updatePlayerState(player, 16);

      expect(updated.isCountering).toBe(false);
      expect(updated.isStunned).toBe(true);
    });
  });
});
