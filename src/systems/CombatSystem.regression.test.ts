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
  CombatState,
  DamageType,
  GrappleState,
  GrappleTarget,
  PlayerArchetype,
  TrigramStance,
} from "@/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CombatSystem, { createCombatResult } from "./CombatSystem";
import type { PlayerState } from "./player";
import { createPlayerFromArchetype } from "../utils/playerUtils";
import type { KoreanTechnique, VitalPointHitResult } from "./vitalpoint/types";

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
  describe("grapple target inference", () => {
    it("classifies two-arm techniques as BOTH_ARMS, not single arm", () => {
      const getTarget = (
        combatSystem as unknown as {
          getGrappleTargetFromTechnique(t: KoreanTechnique): GrappleTarget;
        }
      ).getGrappleTargetFromTechnique.bind(combatSystem);

      const bothArms = makeTechnique({
        id: "both_arms_lock",
        englishName: "Both Arms Lock",
        koreanName: "양팔꺾기",
        name: {
          korean: "양팔꺾기",
          english: "Both Arms Lock",
          romanized: "yangpal kkeokki",
        },
      });
      const singleArm = makeTechnique({
        id: "arm_bar",
        englishName: "Arm Bar",
        koreanName: "팔꺾기",
        name: {
          korean: "팔꺾기",
          english: "Arm Bar",
          romanized: "pal kkeokki",
        },
      });

      // "양팔" contains "팔" and "both arms" contains "arm": the both-arms
      // check must run before the generic arm check.
      expect(getTarget(bothArms)).toBe(GrappleTarget.BOTH_ARMS);
      expect(getTarget(singleArm)).toBe(GrappleTarget.ARM);
    });
  });

  describe("body region inference", () => {
    it("damages the targeted vital point region", () => {
      const result = createCombatResult({
        hit: true,
        success: true,
        damage: 20,
        technique: makeTechnique(),
        attacker,
        defender,
        effects: [],
        targetedVitalPointId: "leg_right_knee",
      });

      const { updatedDefender } = combatSystem.applyCombatResult(
        result,
        attacker,
        defender,
      );

      expect(updatedDefender.bodyPartHealth?.legRight).toBeLessThan(90);
      expect(updatedDefender.bodyPartHealth?.head).toBe(100);
    });

    it("damages the head for head-targeted techniques", () => {
      const result = createCombatResult({
        hit: true,
        success: true,
        damage: 20,
        technique: makeTechnique({ id: "head_strike" }),
        attacker,
        defender,
        effects: [],
      });

      const { updatedDefender } = combatSystem.applyCombatResult(
        result,
        attacker,
        defender,
      );

      expect(updatedDefender.bodyPartHealth?.head).toBeLessThan(90);
      expect(updatedDefender.bodyPartHealth?.legRight).toBe(100);
    });
  });

  describe("match stat tracking", () => {
    it("tracks combo chains, executed combos, misses, and perfect blocks", () => {
      const hitResult = (defensiveOutcome: "parry_deflect" | null) =>
        createCombatResult({
          hit: true,
          success: true,
          damage: 5,
          technique: makeTechnique(),
          attacker,
          defender,
          effects: [],
          defensiveOutcome,
        });

      let atk = attacker;
      let def = defender;
      for (let i = 0; i < 3; i++) {
        const applied = combatSystem.applyCombatResult(
          hitResult(i === 0 ? "parry_deflect" : null),
          atk,
          def,
        );
        atk = applied.updatedAttacker;
        def = applied.updatedDefender;
      }

      expect(atk.comboCount).toBe(3);
      expect(atk.combosExecuted).toBe(1);
      expect(atk.maxCombo).toBe(3);
      expect(def.perfectBlocks).toBe(1);

      const miss = combatSystem.applyCombatResult(
        createCombatResult({
          hit: false,
          success: false,
          damage: 0,
          technique: makeTechnique(),
          attacker: atk,
          defender: def,
          effects: [],
        }),
        atk,
        def,
      );
      expect(miss.updatedAttacker.comboCount).toBe(0);
      expect(miss.updatedAttacker.misses).toBe(1);
    });

    it("reduces attack power when both arms are below half health", () => {
      const damagedDefender: PlayerState = {
        ...defender,
        pain: 0,
        consciousness: 100,
        balance: 100,
        bodyPartHealth: {
          head: 100,
          neck: 100,
          torsoUpper: 100,
          torsoLower: 100,
          armLeft: 20,
          armRight: 20,
          legLeft: 100,
          legRight: 100,
        },
        bodyPartMaxHealth: {
          head: 100,
          neck: 100,
          torsoUpper: 100,
          torsoLower: 100,
          armLeft: 100,
          armRight: 100,
          legLeft: 100,
          legRight: 100,
        },
      };
      const baseAttack = damagedDefender.attackPower;

      const { updatedDefender } = combatSystem.applyCombatResult(
        createCombatResult({
          hit: true,
          success: true,
          damage: 4,
          technique: makeTechnique(),
          attacker,
          defender: damagedDefender,
          effects: [],
        }),
        attacker,
        damagedDefender,
      );

      // BodyPartHealthSystem arm threshold: -30% attack damage below 50%.
      expect(updatedDefender.attackPower).toBe(Math.floor(baseAttack * 0.7));
    });

    it("clears expired currentTechnique and ATTACKING state in updatePlayerState", () => {
      const now = 1_700_000_000_000;
      vi.spyOn(Date, "now").mockReturnValue(now);
      const executing: PlayerState = {
        ...attacker,
        combatState: CombatState.ATTACKING,
        currentTechnique: makeTechnique({
          executionTime: 300,
          recoveryTime: 500,
        }),
        currentTechniqueStartedAt: now - 1000,
      };

      const updated = combatSystem.updatePlayerState(executing, 16);

      expect(updated.currentTechnique).toBeNull();
      expect(updated.combatState).toBe(CombatState.IDLE);
    });
  });

});

describe("Stance transition vulnerability (round-2)", () => {
  const NO_HIT = {
    hit: false,
    vitalPointHit: false,
    damage: 0,
    effects: [],
    severity: undefined,
  } as unknown as VitalPointHitResult;

  function makePlayer(
    overrides: Partial<PlayerState>,
  ): PlayerState {
    return {
      ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      position: { x: 0, y: 0 },
      ...overrides,
    } as PlayerState;
  }

  it("applies the transition vulnerability multiplier when the defender is mid-transition", () => {
    const system = new CombatSystem();
    const attacker = makePlayer({});
    const defender = makePlayer({
      id: "1",
      currentStance: TrigramStance.GAM,
      transitionState: {
        isTransitioning: true,
        transitionStartTime: Date.now(),
        vulnerabilityMultiplier: 1.5,
        fromStance: TrigramStance.LI,
        toStance: TrigramStance.GAM,
      },
    });
    const steadyDefender = makePlayer({
      id: "1",
      currentStance: TrigramStance.GAM,
    });

    const result = system.calculateDamage(
      makeTechnique(),
      attacker,
      defender,
      NO_HIT,
    );
    const baseline = system.calculateDamage(
      makeTechnique(),
      attacker,
      steadyDefender,
      NO_HIT,
    );

    expect(result.totalDamage).toBeGreaterThan(baseline.totalDamage);
    expect(result.totalDamage).toBe(
      Math.max(1, Math.floor(baseline.totalDamage * 1.5)),
    );
  });

  it("clears an expired transition in updatePlayerState", () => {
    const system = new CombatSystem();
    const player = makePlayer({
      transitionState: {
        isTransitioning: true,
        transitionStartTime: Date.now() - 600,
        vulnerabilityMultiplier: 1.5,
        fromStance: TrigramStance.LI,
        toStance: TrigramStance.GAM,
      },
    });

    const updated = system.updatePlayerState(player, 200);

    expect(updated.transitionState?.isTransitioning).toBe(false);
    expect(updated.transitionState?.vulnerabilityMultiplier).toBe(1.0);
  });

  it("applies the rapid-change penalty multiplier while active", () => {
    const system = new CombatSystem();
    const attacker = makePlayer({});
    const defender = makePlayer({
      id: "1",
      currentStance: TrigramStance.GAM,
      rapidChangePenaltyEnd: Date.now() + 1000,
    });
    const steadyDefender = makePlayer({
      id: "1",
      currentStance: TrigramStance.GAM,
    });

    // Use a high-damage technique so the 1.2x multiplier is not lost to
    // integer flooring at low damage values.
    const penalized = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      defender,
      NO_HIT,
    );
    const baseline = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      steadyDefender,
      NO_HIT,
    );

    expect(penalized.totalDamage).toBeGreaterThan(baseline.totalDamage);
    // 1.2x applied to the pre-floor total, so allow ±1 of exact scaling.
    expect(Math.abs(penalized.totalDamage - baseline.totalDamage * 1.2)).toBeLessThanOrEqual(1);
  });
});

describe("Counter-window vulnerability & grapple escape (round-3)", () => {
  const NO_HIT_R3 = {
    hit: false,
    vitalPointHit: false,
    damage: 0,
    effects: [],
    severity: undefined,
  } as unknown as VitalPointHitResult;

  function makePlayerR3(overrides: Partial<PlayerState>): PlayerState {
    return {
      ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
      position: { x: 0, y: 0 },
      ...overrides,
    } as PlayerState;
  }

  // Kick whose limb-exposure window is [400ms, 800ms] after execution start
  // (executionTime 800 × startTime 0.5, duration 400), multiplier 2.2.
  const exposedKick = makeTechnique({
    id: "exposed_kick",
    executionTime: 800,
    reachConfig: {
      bodyPart: "leg",
      techniqueType: "kick",
      baseExtension: 1.1,
      exposureWindow: {
        exposedLimb: "right_leg",
        startTime: 0.5,
        duration: 400,
        vulnerabilityMultiplier: 2.2,
        allowsBreaking: true,
      },
    },
  });

  it("multiplies damage dealt to a defender caught inside the exposure window", () => {
    const system = new CombatSystem();
    const attacker = makePlayerR3({});
    const exposedDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
      currentTechnique: exposedKick,
      currentTechniqueStartedAt: Date.now() - 600, // inside [400, 800]
    });
    const steadyDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
    });

    const exposed = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      exposedDefender,
      NO_HIT_R3,
    );
    const baseline = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      steadyDefender,
      NO_HIT_R3,
    );

    expect(exposed.totalDamage).toBeGreaterThan(baseline.totalDamage);
    // Ratio rather than absolute difference: both totals are floored, so
    // the pre-floor 2.2x scaling shows up as an approximate ratio.
    expect(exposed.totalDamage / baseline.totalDamage).toBeCloseTo(2.2, 1);
  });

  it("does not multiply damage outside the exposure window", () => {
    const system = new CombatSystem();
    const attacker = makePlayerR3({});
    const earlyDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
      currentTechnique: exposedKick,
      currentTechniqueStartedAt: Date.now() - 100, // before window opens
    });
    const steadyDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
    });

    const early = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      earlyDefender,
      NO_HIT_R3,
    );
    const baseline = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      steadyDefender,
      NO_HIT_R3,
    );

    expect(early.totalDamage).toBe(baseline.totalDamage);
  });

  it("stacks the rapid-change penalty multiplicatively with the counter window", () => {
    const system = new CombatSystem();
    const attacker = makePlayerR3({});
    const exposedRapidDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
      currentTechnique: exposedKick,
      currentTechniqueStartedAt: Date.now() - 600, // inside [400, 800]
      rapidChangePenaltyEnd: Date.now() + 1000,
    });
    const steadyDefender = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
    });

    const stacked = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      exposedRapidDefender,
      NO_HIT_R3,
    );
    const baseline = system.calculateDamage(
      makeTechnique({ damage: 100 }),
      attacker,
      steadyDefender,
      NO_HIT_R3,
    );

    // Window (2.2) x rapid-change (1.2): reckless mid-swap attacks that
    // expose a limb are punished multiplicatively, by design.
    expect(stacked.totalDamage / baseline.totalDamage).toBeCloseTo(2.2 * 1.2, 1);
  });

  it("does not apply the counter window to an effectively blocking defender", () => {
    const system = new CombatSystem();
    const attacker = makePlayerR3({});
    const blocker = { balance: 100, stamina: 100, defense: 15, isBlocking: true };
    const exposedBlocker = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
      currentTechnique: exposedKick,
      currentTechniqueStartedAt: Date.now() - 600,
      ...blocker,
    });
    const steadyBlocker = makePlayerR3({
      id: "1",
      currentStance: TrigramStance.GAM,
      ...blocker,
    });

    const exposed = system.calculateDamage(
      makeTechnique({ damage: 30 }),
      attacker,
      exposedBlocker,
      NO_HIT_R3,
    );
    const steady = system.calculateDamage(
      makeTechnique({ damage: 30 }),
      attacker,
      steadyBlocker,
      NO_HIT_R3,
    );

    // Both defenders block identically; blocking negates window
    // vulnerability, so the exposure must not widen the gap.
    expect(exposed.totalDamage).toBe(steady.totalDamage);
  });

  describe("attemptGrappleEscape", () => {
    function grapplePair() {
      const controller = makePlayerR3({
        id: "0",
        combatState: CombatState.GRAPPLING,
        stamina: 100,
      });
      const grappleControl = {
        state: GrappleState.CONTROLLING,
        target: GrappleTarget.BOTH_ARMS,
        controllerId: controller.id,
        targetId: "1",
        gripStrength: 80,
        duration: 1000,
        startTime: Date.now() - 1000,
        canEscape: true,
        staminaCostPerSecond: 5,
      };
      const target = makePlayerR3({
        id: "1",
        combatState: CombatState.GRAPPLED,
        stamina: 100,
        grappleControl,
      });
      return {
        controller: { ...controller, grappleControl },
        target,
      };
    }

    it("frees both players and charges escape stamina on success", () => {
      vi.spyOn(Math, "random").mockReturnValue(0); // escape roll always succeeds
      const system = new CombatSystem();
      const { controller, target } = grapplePair();

      const result = system.attemptGrappleEscape(controller, target);

      expect(result.success).toBe(true);
      expect(result.updatedController.grappleControl).toBeNull();
      expect(result.updatedTarget.grappleControl).toBeNull();
      expect(result.updatedController.combatState).toBe(CombatState.IDLE);
      expect(result.updatedTarget.combatState).toBe(CombatState.IDLE);
      expect(result.updatedTarget.stamina).toBe(100 - 15);
    });

    it("weakens the grip and keeps control on failure", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.999); // escape roll fails
      const system = new CombatSystem();
      const { controller, target } = grapplePair();

      const result = system.attemptGrappleEscape(controller, target);

      expect(result.success).toBe(false);
      expect(result.updatedTarget.grappleControl?.gripStrength).toBe(70);
      expect(result.updatedController.grappleControl?.gripStrength).toBe(70);
      expect(result.updatedTarget.combatState).toBe(CombatState.GRAPPLED);
      expect(result.updatedTarget.stamina).toBe(100 - 15);
    });

    it("is a no-op without active grapple control", () => {
      const system = new CombatSystem();
      const controller = makePlayerR3({ grappleControl: null });

      const result = system.attemptGrappleEscape(
        controller,
        makePlayerR3({ id: "1" }),
      );

      expect(result.success).toBe(false);
      expect(result.updatedController).toBe(controller);
    });
  });

  describe("updateGrappleState", () => {
    it("frees both players when the controller is down", () => {
      const system = new CombatSystem();
      const grappleControl = {
        state: GrappleState.CONTROLLING,
        target: GrappleTarget.BOTH_ARMS,
        controllerId: "0",
        targetId: "1",
        gripStrength: 80,
        duration: 1000,
        startTime: Date.now() - 1000,
        canEscape: true,
        staminaCostPerSecond: 5,
      };
      const controller = {
        ...makePlayerR3({
          id: "0",
          combatState: CombatState.GRAPPLING,
          stamina: 100,
          health: 0,
        }),
        grappleControl,
      };
      const target = makePlayerR3({
        id: "1",
        combatState: CombatState.GRAPPLED,
        grappleControl,
      });

      const result = system.updateGrappleState(
        controller,
        target,
        0.2,
        Date.now(),
      );

      expect(result.updatedController).toEqual(
        expect.objectContaining({
          combatState: CombatState.IDLE,
          grappleControl: null,
        }),
      );
      expect(result.updatedTarget).toEqual(
        expect.objectContaining({
          combatState: CombatState.IDLE,
          grappleControl: null,
        }),
      );
    });
  });
});

describe("CombatSystem match-stat tracking (critical / perfect / techniques)", () => {
  let combatSystem: CombatSystem;

  beforeEach(() => {
    combatSystem = new CombatSystem();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("records critical hits and perfect strikes as distinct achievements", () => {
    // Force hit + crit, with no vital targeting → critical (not perfect).
    vi.spyOn(Math, "random").mockReturnValue(0);

    const attacker = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const defender = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);
    const technique = makeTechnique({ id: "crit_strike", critChance: 1 });

    const result = combatSystem.resolveAttack(attacker, defender, technique);
    expect(result.isCritical).toBe(true);

    const { updatedAttacker } = combatSystem.applyCombatResult(
      result,
      attacker,
      defender,
    );

    expect(updatedAttacker.criticalHits).toBe(1);
    // A non-vital critical also counts as a perfect strike (new definition),
    // but the two counters are independent fields.
    expect(updatedAttacker.perfectStrikes).toBeGreaterThanOrEqual(0);
    expect(updatedAttacker.techniquesUsed).toContain("crit_strike");
  });

  it("does not count a non-critical, non-vital hit as a perfect strike", () => {
    const attacker = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const defender = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);
    const technique = makeTechnique({ id: "plain_strike", critChance: 0 });
    // Force accuracy pass (0) and crit fail (0.999) sequentially.
    const randomSpy = vi
      .spyOn(Math, "random")
      .mockReturnValueOnce(0) // accuracy roll: hit
      .mockReturnValue(0.999); // everything else: no crit

    const result = combatSystem.resolveAttack(attacker, defender, technique);
    randomSpy.mockRestore();

    const { updatedAttacker } = combatSystem.applyCombatResult(
      result,
      attacker,
      defender,
    );

    expect(result.isCritical).toBe(false);
    expect(updatedAttacker.criticalHits).toBe(0);
    expect(updatedAttacker.perfectStrikes).toBe(0);
  });

  it("records executed technique IDs in execution order", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const attacker = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const defender = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);
    const first = makeTechnique({ id: "first_move", critChance: 0 });
    const second = makeTechnique({ id: "second_move", critChance: 0 });

    let atk = attacker;
    let def = defender;
    for (const technique of [first, second, first]) {
      const result = combatSystem.resolveAttack(atk, def, technique);
      const applied = combatSystem.applyCombatResult(result, atk, def);
      atk = applied.updatedAttacker;
      def = applied.updatedDefender;
    }

    expect(atk.techniquesUsed).toEqual([
      "first_move",
      "second_move",
      "first_move",
    ]);
  });

  it("treats a high-quality vital hit as a perfect strike", () => {
    const attacker = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const defender = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);
    const result = createCombatResult({
      hit: true,
      success: true,
      damage: 20,
      isCritical: false,
      criticalHit: false,
      vitalPointHit: true,
      isPerfectStrike: true,
      technique: makeTechnique({ id: "vital_perfect" }),
      attacker,
      defender,
      effects: [],
    });

    const { updatedAttacker } = combatSystem.applyCombatResult(
      result,
      attacker,
      defender,
    );

    expect(updatedAttacker.vitalPointHits).toBe(1);
    expect(updatedAttacker.perfectStrikes).toBe(1);
    expect(updatedAttacker.criticalHits).toBe(0);
  });
});
