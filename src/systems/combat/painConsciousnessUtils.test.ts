/**
 * Unit tests for Pain and Consciousness utilities.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { PlayerArchetype, VitalPointCategory } from "@/types";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import type { PlayerState } from "../player";
import PainResponseSystem, { PainLevel, ShockPainEffect } from "./PainResponseSystem";
import ConsciousnessSystem, { ConsciousnessLevel } from "./ConsciousnessSystem";
import {
  isHeadTraumaHit,
  extractVitalPointCategory,
} from "./painConsciousnessUtils";
import { CombatResult } from "./types";

describe("Pain and Consciousness Utilities", () => {
  let painSystem: PainResponseSystem;
  let consciousnessSystem: ConsciousnessSystem;
  let player: PlayerState;

  beforeEach(() => {
    painSystem = new PainResponseSystem();
    consciousnessSystem = new ConsciousnessSystem();
    player = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
  });


  describe("isHeadTraumaHit", () => {
    it("should detect neurological hits as head trauma", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 15,
        criticalHit: false,
        vitalPointHit: true,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(isHeadTraumaHit(mockResult, VitalPointCategory.NEUROLOGICAL)).toBe(true);
    });

    it("should detect high vascular damage as head trauma", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 20,
        criticalHit: false,
        vitalPointHit: true,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(isHeadTraumaHit(mockResult, VitalPointCategory.VASCULAR)).toBe(true);
    });

    it("should detect high damage as potential head trauma", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 30,
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(isHeadTraumaHit(mockResult)).toBe(true);
    });

    it("should detect critical vital point hits as head trauma", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 15,
        criticalHit: false,
        vitalPointHit: true,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: true,
        isBlocked: false,
      };

      expect(isHeadTraumaHit(mockResult)).toBe(true);
    });

    it("should NOT detect low damage hits as head trauma", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 10,
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(isHeadTraumaHit(mockResult, VitalPointCategory.MUSCULAR)).toBe(false);
    });
  });

  describe("extractVitalPointCategory", () => {
    it("should extract neurological category from effect source", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 20,
        criticalHit: false,
        vitalPointHit: true,
        effects: [
          {
            id: "test",
            type: "weakened",
            intensity: "moderate" as any,
            duration: 2000,
            description: { korean: "신경 타격", english: "Nerve strike" },
            stackable: false,
            source: "neurological_strike",
            startTime: Date.now(),
            endTime: Date.now() + 2000,
          },
        ],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(extractVitalPointCategory(mockResult)).toBe(VitalPointCategory.NEUROLOGICAL);
    });

    it("should extract vascular category from effect source", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 20,
        criticalHit: false,
        vitalPointHit: true,
        effects: [
          {
            id: "test",
            type: "weakened",
            intensity: "moderate" as any,
            duration: 2000,
            description: { korean: "혈관 타격", english: "Vascular strike" },
            stackable: false,
            source: "vascular_blood_flow",
            startTime: Date.now(),
            endTime: Date.now() + 2000,
          },
        ],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(extractVitalPointCategory(mockResult)).toBe(VitalPointCategory.VASCULAR);
    });

    it("should return undefined for non-vital-point hits", () => {
      const mockResult: CombatResult = {
        hit: true,
        damage: 20,
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {} as any,
        attacker: {} as any,
        defender: {} as any,
        success: true,
        isCritical: false,
        isBlocked: false,
      };

      expect(extractVitalPointCategory(mockResult)).toBeUndefined();
    });
  });



});
