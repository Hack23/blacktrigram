/**
 * Unit tests for Body Part Health System
 * 
 * **Korean**: 신체부위 체력 시스템 단위 테스트
 * 
 * Tests the body part health tracking, damage distribution, and combat effect
 * calculations to ensure realistic localized damage mechanics.
 * 
 * @module systems/bodypart/__tests__/BodyPartHealthSystem.test
 */

import { BodyRegion, KOREAN_COLORS } from "@/types";
import { describe, expect, it } from "vitest";
import {
  BodyPartHealthSystem,
  bodyPartHealthSystem,
} from "../BodyPartHealthSystem";
import {
  BodyPart,
  BODY_PART_EFFECT_CONSTANTS,
  DEFAULT_BODY_PART_CONFIG,
} from "../types";

describe("BodyPartHealthSystem", () => {
  describe("createDefaultBodyPartHealth", () => {
    it("should create default body part health with all parts at 100 HP", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth();

      expect(health.head).toBe(100);
      expect(health.neck).toBe(100);
      expect(health.torsoUpper).toBe(100);
      expect(health.torsoLower).toBe(100);
      expect(health.armLeft).toBe(100);
      expect(health.armRight).toBe(100);
      expect(health.legLeft).toBe(100);
      expect(health.legRight).toBe(100);
    });

    it("should allow custom max health", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth(150);

      expect(health.head).toBe(150);
      expect(health.armLeft).toBe(150);
    });
  });

  describe("applyDamageToBodyPart", () => {
    it("should reduce health of specific body part", () => {
      const system = new BodyPartHealthSystem();
      const initial = system.createDefaultBodyPartHealth();

      const damaged = system.applyDamageToBodyPart(
        initial,
        BodyPart.HEAD,
        30
      );

      expect(damaged.head).toBe(70);
      expect(damaged.neck).toBe(100); // Other parts unchanged
    });

    it("should not reduce health below 0", () => {
      const system = new BodyPartHealthSystem();
      const initial = system.createDefaultBodyPartHealth();

      const damaged = system.applyDamageToBodyPart(
        initial,
        BodyPart.HEAD,
        150
      );

      expect(damaged.head).toBe(0);
    });
  });

  describe("getDamageDistribution", () => {
    it("should distribute head damage primarily to head", () => {
      const system = new BodyPartHealthSystem();
      const distribution = system.getDamageDistribution(BodyRegion.HEAD);

      expect(distribution.primary.part).toBe(BodyPart.HEAD);
      expect(distribution.primary.percentage).toBeGreaterThan(0.8);
      expect(distribution.secondary.length).toBeGreaterThan(0);
    });

    it("should split torso damage between upper and lower", () => {
      const system = new BodyPartHealthSystem();
      const distribution = system.getDamageDistribution(BodyRegion.TORSO);

      expect(distribution.primary.part).toBe(BodyPart.TORSO_UPPER);
      expect(distribution.secondary.some(s => s.part === BodyPart.TORSO_LOWER)).toBe(true);
    });
  });

  describe("applyDistributedDamage", () => {
    it("should apply damage to primary and secondary body parts", () => {
      const system = new BodyPartHealthSystem();
      const initial = system.createDefaultBodyPartHealth();

      const damaged = system.applyDistributedDamage(
        initial,
        BodyRegion.HEAD,
        50
      );

      // Head should take primary damage (90%)
      expect(damaged.head).toBeLessThan(100);
      expect(damaged.head).toBeGreaterThanOrEqual(50);
      
      // Neck should take secondary damage (10%)
      expect(damaged.neck).toBeLessThan(100);
      expect(damaged.neck).toBeGreaterThan(90);
    });
  });

  describe("calculateBodyPartEffects", () => {
    it("should apply no penalties when all parts are healthy", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth();

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.consciousnessModifier).toBe(1.0);
      expect(effects.staminaRegenModifier).toBe(1.0);
      expect(effects.attackDamageModifier).toBe(1.0);
      expect(effects.movementSpeedModifier).toBe(1.0);
    });

    it("should apply consciousness penalty when head < 50%", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        head: 40, // Below 50% threshold
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.consciousnessModifier).toBeLessThan(1.0);
      expect(effects.consciousnessModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.HEAD.CONSCIOUSNESS_PENALTY_AT_50
      );
    });

    it("should apply stamina regen penalty when torso < 50%", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        torsoUpper: 40,
        torsoLower: 40,
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.staminaRegenModifier).toBeLessThan(1.0);
      expect(effects.staminaRegenModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.TORSO.STAMINA_REGEN_PENALTY_AT_50
      );
    });

    it("should apply attack damage penalty when arms < 50%", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        armLeft: 40,
        armRight: 40,
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.attackDamageModifier).toBeLessThan(1.0);
      expect(effects.attackDamageModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.ARMS.ATTACK_DAMAGE_PENALTY_AT_50
      );
    });

    it("should apply movement speed penalty when legs < 50%", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        legLeft: 40,
        legRight: 40,
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.movementSpeedModifier).toBeLessThan(1.0);
      expect(effects.movementSpeedModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.LEGS.MOVEMENT_SPEED_PENALTY_AT_50
      );
    });
  });

  describe("calculateAggregateHealth", () => {
    it("should return 100 when all parts are at 100", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth();

      const aggregate = system.calculateAggregateHealth(health);

      expect(aggregate).toBe(100);
    });

    it("should return average of all body part health", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        head: 100,
        neck: 100,
        torsoUpper: 100,
        torsoLower: 100,
        armLeft: 100,
        armRight: 100,
        legLeft: 0, // One part completely damaged
        legRight: 100,
      };

      const aggregate = system.calculateAggregateHealth(health);

      // Average should be 700/8 = 87.5
      expect(aggregate).toBeCloseTo(87.5, 1);
    });
  });

  describe("isIncapacitated", () => {
    it("should return false when healthy", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth();

      const incapacitated = system.isIncapacitated(health);

      expect(incapacitated).toBe(false);
    });

    it("should return true when head is at 0 (unconscious)", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        head: 0,
      };

      const incapacitated = system.isIncapacitated(health);

      expect(incapacitated).toBe(true);
    });

    it("should return true when both legs are at 0 (cannot move)", () => {
      const system = new BodyPartHealthSystem();
      const health = {
        ...system.createDefaultBodyPartHealth(),
        legLeft: 0,
        legRight: 0,
      };

      const incapacitated = system.isIncapacitated(health);

      expect(incapacitated).toBe(true);
    });
  });

  describe("createDefaultMaxHealth", () => {
    it("should create max health of 100 for every part by default", () => {
      const system = new BodyPartHealthSystem();
      const max = system.createDefaultMaxHealth();

      expect(Object.values(max)).toHaveLength(8);
      expect(Object.values(max).every((v) => v === 100)).toBe(true);
    });

    it("should allow a custom base max health", () => {
      const system = new BodyPartHealthSystem();
      const max = system.createDefaultMaxHealth(250);

      expect(max.head).toBe(250);
      expect(max.legRight).toBe(250);
    });
  });

  describe("getDamageDistribution (all regions)", () => {
    const system = new BodyPartHealthSystem();
    const cases: Array<{
      region: BodyRegion;
      primary: BodyPart;
      primaryPct: number;
      secondary: Array<[BodyPart, number]>;
    }> = [
      { region: BodyRegion.HEAD, primary: BodyPart.HEAD, primaryPct: 0.9, secondary: [[BodyPart.NECK, 0.1]] },
      { region: BodyRegion.NECK, primary: BodyPart.NECK, primaryPct: 0.8, secondary: [[BodyPart.HEAD, 0.1], [BodyPart.TORSO_UPPER, 0.1]] },
      { region: BodyRegion.TORSO, primary: BodyPart.TORSO_UPPER, primaryPct: 0.6, secondary: [[BodyPart.TORSO_LOWER, 0.4]] },
      { region: BodyRegion.CORE, primary: BodyPart.TORSO_LOWER, primaryPct: 0.7, secondary: [[BodyPart.TORSO_UPPER, 0.3]] },
      { region: BodyRegion.LEFT_ARM, primary: BodyPart.ARM_LEFT, primaryPct: 0.9, secondary: [[BodyPart.TORSO_UPPER, 0.1]] },
      { region: BodyRegion.RIGHT_ARM, primary: BodyPart.ARM_RIGHT, primaryPct: 0.9, secondary: [[BodyPart.TORSO_UPPER, 0.1]] },
      { region: BodyRegion.LEFT_LEG, primary: BodyPart.LEG_LEFT, primaryPct: 0.9, secondary: [[BodyPart.TORSO_LOWER, 0.1]] },
      { region: BodyRegion.RIGHT_LEG, primary: BodyPart.LEG_RIGHT, primaryPct: 0.9, secondary: [[BodyPart.TORSO_LOWER, 0.1]] },
    ];

    it.each(cases)(
      "distributes $region as primary $primary ($primaryPct) plus secondaries",
      ({ region, primary, primaryPct, secondary }) => {
        const distribution = system.getDamageDistribution(region);

        expect(distribution.primary).toEqual({ part: primary, percentage: primaryPct });
        expect(distribution.secondary).toEqual(
          secondary.map(([part, percentage]) => ({ part, percentage }))
        );
        const total =
          distribution.primary.percentage +
          distribution.secondary.reduce((sum, s) => sum + s.percentage, 0);
        expect(total).toBeCloseTo(1.0, 10);
      }
    );

    it("falls back to 100% torso-upper for an unknown region", () => {
      const distribution = system.getDamageDistribution("bogus_region" as BodyRegion);

      expect(distribution.primary).toEqual({ part: BodyPart.TORSO_UPPER, percentage: 1.0 });
      expect(distribution.secondary).toEqual([]);
    });
  });

  describe("applyDamageToBodyPart with maxHealth", () => {
    it("clamps healing-by-negative-damage to the per-part maximum", () => {
      const system = new BodyPartHealthSystem();
      const initial = system.createDefaultBodyPartHealth();
      const maxHealth = system.createDefaultMaxHealth(80);

      const healed = system.applyDamageToBodyPart(initial, BodyPart.HEAD, -50, maxHealth);

      expect(healed.head).toBe(80);
    });

    it("does not mutate the input health object", () => {
      const system = new BodyPartHealthSystem();
      const initial = system.createDefaultBodyPartHealth();

      system.applyDamageToBodyPart(initial, BodyPart.HEAD, 30);

      expect(initial.head).toBe(100);
    });
  });

  describe("applyDistributedDamage (exact splits)", () => {
    const system = new BodyPartHealthSystem();

    it("splits a 100-point neck hit 80/10/10 across neck/head/torsoUpper", () => {
      const damaged = system.applyDistributedDamage(
        system.createDefaultBodyPartHealth(),
        BodyRegion.NECK,
        100
      );

      expect(damaged.neck).toBe(20);
      expect(damaged.head).toBe(90);
      expect(damaged.torsoUpper).toBe(90);
      expect(damaged.torsoLower).toBe(100);
    });

    it("splits a 100-point core hit 70/30 across torsoLower/torsoUpper", () => {
      const damaged = system.applyDistributedDamage(
        system.createDefaultBodyPartHealth(),
        BodyRegion.CORE,
        100
      );

      expect(damaged.torsoLower).toBe(30);
      expect(damaged.torsoUpper).toBe(70);
    });

    it("puts all unknown-region damage on torsoUpper and floors at 0", () => {
      const damaged = system.applyDistributedDamage(
        system.createDefaultBodyPartHealth(),
        "bogus_region" as BodyRegion,
        150
      );

      expect(damaged.torsoUpper).toBe(0);
      expect(damaged.head).toBe(100);
    });

    it("does not mutate the input health object", () => {
      const initial = system.createDefaultBodyPartHealth();
      system.applyDistributedDamage(initial, BodyRegion.HEAD, 50);
      expect(initial).toEqual(system.createDefaultBodyPartHealth());
    });
  });

  describe("calculateBodyPartEffects (edges)", () => {
    const system = new BodyPartHealthSystem();

    it("applies no penalty exactly at the 50% thresholds", () => {
      const health = {
        ...system.createDefaultBodyPartHealth(),
        head: 50,
        torsoUpper: 50,
        torsoLower: 50,
        armLeft: 50,
        armRight: 50,
        legLeft: 50,
        legRight: 50,
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.consciousnessModifier).toBe(1.0);
      expect(effects.staminaRegenModifier).toBe(1.0);
      expect(effects.attackDamageModifier).toBe(1.0);
      expect(effects.movementSpeedModifier).toBe(1.0);
    });

    it("triggers the consciousness penalty from the neck alone (min of head/neck)", () => {
      const health = { ...system.createDefaultBodyPartHealth(), neck: 40 };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.consciousnessModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.HEAD.CONSCIOUSNESS_PENALTY_AT_50
      );
    });

    it("averages the two torso halves, arms, and legs before threshold checks", () => {
      // Torso avg = (0 + 100)/2 = 50 -> no stamina penalty (not < 50%).
      // Arms avg = (0 + 100)/2 = 50 -> no attack penalty.
      // Legs avg = (0 + 100)/2 = 50 -> no movement penalty.
      const health = {
        ...system.createDefaultBodyPartHealth(),
        torsoUpper: 0,
        armLeft: 0,
        legLeft: 0,
      };

      const effects = system.calculateBodyPartEffects(health);

      expect(effects.staminaRegenModifier).toBe(1.0);
      expect(effects.attackDamageModifier).toBe(1.0);
      expect(effects.movementSpeedModifier).toBe(1.0);
    });

    it("derives balance from min(avgTorso, avgLegs) and accuracy from min(head%, avgArms)", () => {
      const health = {
        head: 80,
        neck: 100,
        torsoUpper: 60,
        torsoLower: 40,
        armLeft: 40,
        armRight: 60,
        legLeft: 30,
        legRight: 50,
      };

      const effects = system.calculateBodyPartEffects(health);

      // avgTorso = 0.5, avgLegs = 0.4 -> balance 0.4
      expect(effects.balanceModifier).toBeCloseTo(0.4, 10);
      // head = 0.8, avgArms = 0.5 -> accuracy 0.5
      expect(effects.techniqueAccuracyModifier).toBeCloseTo(0.5, 10);
      // Healthy torso: balance/accuracy stay at their raw ratios (no clamping to 1 needed here)
      const healthy = system.calculateBodyPartEffects(system.createDefaultBodyPartHealth());
      expect(healthy.balanceModifier).toBe(1.0);
      expect(healthy.techniqueAccuracyModifier).toBe(1.0);
    });

    it("scales percentages against a custom maxHealth", () => {
      const maxHealth = system.createDefaultMaxHealth(200);
      const health = {
        ...system.createDefaultBodyPartHealth(200),
        head: 80, // 40% of 200 -> consciousness penalty
      };

      const effects = system.calculateBodyPartEffects(health, maxHealth);

      expect(effects.consciousnessModifier).toBe(
        BODY_PART_EFFECT_CONSTANTS.HEAD.CONSCIOUSNESS_PENALTY_AT_50
      );
    });
  });

  describe("getBodyPartStatus tiers", () => {
    const system = new BodyPartHealthSystem();
    const maxHealth = system.createDefaultMaxHealth();

    const tierCases: Array<{
      hp: number;
      english: string;
      color: number;
      critical: boolean;
      disabled: boolean;
    }> = [
      { hp: 0, english: "Disabled", color: KOREAN_COLORS.NEGATIVE_RED, critical: true, disabled: true },
      { hp: 5, english: "Critical", color: KOREAN_COLORS.NEGATIVE_RED, critical: true, disabled: false },
      { hp: 20, english: "Severe", color: KOREAN_COLORS.WARNING_ORANGE, critical: false, disabled: false },
      { hp: 40, english: "Major", color: KOREAN_COLORS.WARNING_YELLOW, critical: false, disabled: false },
      { hp: 60, english: "Minor", color: KOREAN_COLORS.HEALTH_FULL, critical: false, disabled: false },
      { hp: 100, english: "Normal", color: KOREAN_COLORS.HEALTH_FULL, critical: false, disabled: false },
    ];

    it.each(tierCases)(
      "reports $english at $hp HP",
      ({ hp, english, color, critical, disabled }) => {
        const health = { ...system.createDefaultBodyPartHealth(), head: hp };

        const status = system.getBodyPartStatus(health, maxHealth, BodyPart.HEAD);

        expect(status.part).toBe(BodyPart.HEAD);
        expect(status.health).toBe(hp);
        expect(status.maxHealth).toBe(100);
        expect(status.percentage).toBeCloseTo(hp / 100, 10);
        expect(status.status.english).toBe(english);
        expect(status.status.korean.length).toBeGreaterThan(0);
        expect(status.color).toBe(color);
        expect(status.critical).toBe(critical);
        expect(status.disabled).toBe(disabled);
      }
    );

    it("treats health exactly at a threshold as the healthier tier", () => {
      // criticalThreshold = 0.10, severe = 0.25: 25 HP is Major, not Severe.
      const health = { ...system.createDefaultBodyPartHealth(), head: 25 };

      const status = system.getBodyPartStatus(health, maxHealth, BodyPart.HEAD);

      expect(status.status.english).toBe("Major");
    });

    it("honors custom config thresholds", () => {
      const custom = new BodyPartHealthSystem({
        ...DEFAULT_BODY_PART_CONFIG,
        criticalThreshold: 0.2,
      });
      const health = { ...custom.createDefaultBodyPartHealth(), head: 15 };

      const status = custom.getBodyPartStatus(health, maxHealth, BodyPart.HEAD);

      expect(status.status.english).toBe("Critical");
    });
  });

  describe("getAllBodyPartStatuses", () => {
    it("returns one status per body part, in BodyPart enum order", () => {
      const system = new BodyPartHealthSystem();
      const health = system.createDefaultBodyPartHealth();
      const maxHealth = system.createDefaultMaxHealth();

      const statuses = system.getAllBodyPartStatuses(health, maxHealth);

      expect(statuses.map((s) => s.part)).toEqual(Object.values(BodyPart));
      expect(statuses.every((s) => s.status.english === "Normal")).toBe(true);
    });
  });

  describe("healBodyPart", () => {
    const system = new BodyPartHealthSystem();

    it("restores health to the damaged part only", () => {
      const damaged = { ...system.createDefaultBodyPartHealth(), armLeft: 40 };

      const healed = system.healBodyPart(damaged, BodyPart.ARM_LEFT, 25);

      expect(healed.armLeft).toBe(65);
      expect(healed.armRight).toBe(100);
      expect(damaged.armLeft).toBe(40); // input untouched
    });

    it("clamps to the default maximum (100)", () => {
      const damaged = { ...system.createDefaultBodyPartHealth(), head: 90 };

      expect(system.healBodyPart(damaged, BodyPart.HEAD, 50).head).toBe(100);
    });

    it("clamps to a custom per-part maximum when provided", () => {
      const maxHealth = system.createDefaultMaxHealth(80);
      const damaged = { ...system.createDefaultBodyPartHealth(), head: 70 };

      expect(system.healBodyPart(damaged, BodyPart.HEAD, 50, maxHealth).head).toBe(80);
    });
  });

  describe("isIncapacitated (aggregate rule)", () => {
    const system = new BodyPartHealthSystem();

    it("is incapacitated when aggregate health drops below 10 even with head/legs alive", () => {
      const health = {
        head: 5, neck: 5, torsoUpper: 5, torsoLower: 5,
        armLeft: 5, armRight: 5, legLeft: 5, legRight: 5,
      };

      expect(system.isIncapacitated(health)).toBe(true);
    });

    it("is not incapacitated at exactly 10 aggregate health", () => {
      const health = {
        head: 10, neck: 10, torsoUpper: 10, torsoLower: 10,
        armLeft: 10, armRight: 10, legLeft: 10, legRight: 10,
      };

      expect(system.isIncapacitated(health)).toBe(false);
    });

    it("is not incapacitated with only one leg at 0", () => {
      const health = { ...system.createDefaultBodyPartHealth(), legLeft: 0 };

      expect(system.isIncapacitated(health)).toBe(false);
    });
  });

  describe("Singleton instance", () => {
    it("should provide global bodyPartHealthSystem instance", () => {
      expect(bodyPartHealthSystem).toBeInstanceOf(BodyPartHealthSystem);
    });

    it("should use default config", () => {
      const health = bodyPartHealthSystem.createDefaultBodyPartHealth();
      expect(health.head).toBe(DEFAULT_BODY_PART_CONFIG.defaultMaxHealth);
    });
  });
});
