/**
 * Tests for muscle activation system
 *
 * Validates Korean martial arts technique-to-muscle mappings,
 * tension interpolation, stamina effects, and performance.
 *
 * @module systems/animation/MuscleActivation.test
 * @category Tests
 * @korean 근육활성화시스템테스트
 */

import { beforeEach, describe, expect, it } from "vitest";
import { TrigramStance } from "@/types/common";
import type { MuscleGroupName } from "@/types/muscle";
import {
  getMuscleActivationForTechnique,
  getMuscleTensionForStance,
  MuscleActivationManager,
} from "./MuscleActivation";

describe("MuscleActivationManager", () => {
  let manager: MuscleActivationManager;

  beforeEach(() => {
    manager = new MuscleActivationManager();
  });

  describe("Initialization", () => {
    it("should initialize all muscles to relaxed state", () => {
      const allActivations = manager.getAllActivations();

      allActivations.forEach((state) => {
        expect(state.tension).toBe(0);
        expect(state.targetTension).toBe(0);
        expect(state.isShaking).toBe(false);
      });
    });

    it("should initialize 20 muscle groups", () => {
      const allActivations = manager.getAllActivations();
      expect(allActivations.size).toBe(20);
    });

    it("should accept custom configuration", () => {
      const customManager = new MuscleActivationManager({
        relaxationDelay: 0.5,
        exhaustionThreshold: 30,
      });

      expect(customManager).toBeDefined();
    });
  });

  describe("Update technique activation", () => {
    it("should update muscle tensions for jab technique", () => {
      manager.update("jab", 100, 0.016); // Full stamina, ~60fps

      // Give it a few frames to interpolate
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      const rightTricepTension = manager.getTension("TRICEP_R");
      expect(rightTricepTension).toBeGreaterThan(0.5); // Should be extending (tricep is primary mover)
    });

    it("should reduce tension when stamina is low", () => {
      // Full stamina
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }
      const fullStaminaTension = manager.getTension("BICEP_R");

      // Reset and update with low stamina
      manager.reset();
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 10, 0.016); // 10% stamina
      }
      const lowStaminaTension = manager.getTension("BICEP_R");

      expect(lowStaminaTension).toBeLessThan(fullStaminaTension);
      expect(lowStaminaTension).toBeGreaterThan(0); // Still some tension
    });

    it("should maintain minimum 30% effectiveness even when exhausted", () => {
      for (let i = 0; i < 20; i++) {
        manager.update("jab", 0, 0.016); // 0% stamina
      }

      const tension = manager.getTension("BICEP_R");
      // Target is 1.0, with 0 stamina factor is 0.3, so target becomes 0.3
      expect(tension).toBeGreaterThan(0);
    });
  });

  describe("Exhaustion shaking", () => {
    it("should enable shaking when stamina < 20% and muscle has sufficient tension", () => {
      // Build up tension with higher stamina first
      for (let i = 0; i < 20; i++) {
        manager.update("jab", 50, 0.016); // Build tension to high level
      }

      // Then reduce stamina to exhaustion level while maintaining technique
      for (let i = 0; i < 20; i++) {
        manager.update("jab", 15, 0.016); // Exhausted state
      }

      const tension = manager.getTension("BICEP_R");
      const isShaking = manager.isShaking("BICEP_R");

      // At exhaustion levels, should shake if tension is maintained above 0.3
      if (tension > 0.3) {
        expect(isShaking).toBe(true);
      } else {
        // If tension dropped below threshold, should not shake
        expect(isShaking).toBe(false);
      }
    });

    it("should not shake when stamina is above threshold", () => {
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 50, 0.016); // 50% stamina (not exhausted)
      }

      const isShaking = manager.isShaking("BICEP_R");
      expect(isShaking).toBe(false);
    });

    it("should not shake relaxed muscles even when exhausted", () => {
      manager.update("jab", 10, 0.016);

      // Check non-activated muscle
      const isShaking = manager.isShaking("QUAD_L");
      expect(isShaking).toBe(false);
    });
  });

  describe("Muscle relaxation", () => {
    it("should gradually relax muscles", () => {
      // Activate muscles
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }
      const initialTension = manager.getTension("BICEP_R");

      // Relax for several frames
      for (let i = 0; i < 20; i++) {
        manager.relaxAllMuscles(0.016);
      }
      const finalTension = manager.getTension("BICEP_R");

      expect(finalTension).toBeLessThan(initialTension);
    });

    it("should relax to zero eventually", () => {
      // Activate
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      // Relax for many frames
      for (let i = 0; i < 100; i++) {
        manager.relaxAllMuscles(0.016);
      }

      const tension = manager.getTension("BICEP_R");
      expect(tension).toBeLessThan(0.01); // Nearly zero
    });

    it("should stop shaking when relaxing", () => {
      // Exhaust and activate
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 10, 0.016);
      }

      // Relax
      manager.relaxAllMuscles(0.016);

      const isShaking = manager.isShaking("BICEP_R");
      expect(isShaking).toBe(false);
    });
  });

  describe("Reset functionality", () => {
    it("should immediately set all muscles to zero", () => {
      // Activate
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      manager.reset();

      const allActivations = manager.getAllActivations();
      allActivations.forEach((state) => {
        expect(state.tension).toBe(0);
        expect(state.targetTension).toBe(0);
        expect(state.isShaking).toBe(false);
      });
    });

    it("should clear scratch map after reset", () => {
      // Activate muscles
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      // Get scratch map before reset
      const scratchMapBefore = manager.getScratchMapForSync();
      expect(scratchMapBefore.size).toBeGreaterThan(0);

      // Reset
      manager.reset();

      // Get scratch map after reset - should be empty after next sync
      const scratchMapAfter = manager.getScratchMapForSync();
      scratchMapAfter.forEach((tension) => {
        expect(tension).toBe(0);
      });
    });
  });

  describe("getScratchMapForSync()", () => {
    it("should return a map with current tension values", () => {
      // Activate muscles
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      const scratchMap = manager.getScratchMapForSync();

      expect(scratchMap).toBeInstanceOf(Map);
      expect(scratchMap.size).toBeGreaterThan(0);

      // Verify some muscles have tension
      const bicepTension = scratchMap.get("BICEP_R");
      expect(bicepTension).toBeDefined();
      expect(bicepTension).toBeGreaterThan(0);
    });

    it("should clear and repopulate on each call", () => {
      // First activation
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      const firstMap = manager.getScratchMapForSync();
      const firstBicepTension = firstMap.get("BICEP_R");

      // Relax muscles
      for (let i = 0; i < 20; i++) {
        manager.relaxAllMuscles(0.016);
      }

      const secondMap = manager.getScratchMapForSync();
      const secondBicepTension = secondMap.get("BICEP_R");

      // Should be same map instance (reused)
      expect(firstMap).toBe(secondMap);

      // But values should be different
      expect(firstBicepTension).toBeDefined();
      expect(secondBicepTension).toBeDefined();
      if (firstBicepTension === undefined || secondBicepTension === undefined)
        return;
      expect(secondBicepTension).toBeLessThan(firstBicepTension);
    });

    it("should be safe to call multiple times", () => {
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      // Call multiple times
      const map1 = manager.getScratchMapForSync();
      const map2 = manager.getScratchMapForSync();
      const map3 = manager.getScratchMapForSync();

      // All should be the same instance
      expect(map1).toBe(map2);
      expect(map2).toBe(map3);

      // All should have the same values
      expect(map1.get("BICEP_R")).toBe(map2.get("BICEP_R"));
      expect(map2.get("BICEP_R")).toBe(map3.get("BICEP_R"));
    });

    it("should have correct tension values after updates", () => {
      // Activate with specific technique
      for (let i = 0; i < 10; i++) {
        manager.update("front_kick", 100, 0.016);
      }

      const scratchMap = manager.getScratchMapForSync();

      // Front kick should activate leg muscles
      const quadTension = scratchMap.get("QUAD_R");
      expect(quadTension).toBeDefined();
      expect(quadTension).toBeGreaterThan(0);

      // Arms should have minimal activation
      const bicepTension = scratchMap.get("BICEP_R");
      expect(bicepTension).toBeDefined();
      if (quadTension === undefined || bicepTension === undefined) return;
      expect(bicepTension).toBeLessThan(quadTension);
    });
  });

  describe("Performance", () => {
    it("should update within 3ms budget for 20 muscles", () => {
      const iterations = 100;
      const startTime = performance.now();

      for (let i = 0; i < iterations; i++) {
        manager.update("jab", 100, 0.016);
      }

      const endTime = performance.now();
      const avgTime = (endTime - startTime) / iterations;

      // Each update should be well under 3ms (we target <0.1ms per update)
      expect(avgTime).toBeLessThan(3);
    });

    it("should handle rapid technique changes efficiently", () => {
      const techniques = ["jab", "cross", "front_kick", "block"];
      const startTime = performance.now();

      for (let i = 0; i < 100; i++) {
        const technique = techniques[i % techniques.length];
        manager.update(technique, 100, 0.016);
      }

      const endTime = performance.now();
      const avgTime = (endTime - startTime) / 100;

      expect(avgTime).toBeLessThan(3);
    });
  });

  describe("Edge cases", () => {
    it("should handle zero delta time", () => {
      manager.update("jab", 100, 0);

      const tension = manager.getTension("BICEP_R");
      expect(tension).toBe(0); // No time passed, no change
    });

    it("should handle negative stamina gracefully", () => {
      manager.update("jab", -10, 0.016);

      // Should clamp to minimum 30% effectiveness
      const tension = manager.getTension("BICEP_R");
      expect(tension).toBeGreaterThanOrEqual(0);
    });

    it("should handle stamina > 100", () => {
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 150, 0.016);
      }

      // Should not exceed 100% effectiveness
      const tension = manager.getTension("BICEP_R");
      expect(tension).toBeLessThanOrEqual(1.0);
    });

    it("should return 0 for non-existent muscle", () => {
      const tension = manager.getTension("INVALID_MUSCLE" as MuscleGroupName);
      expect(tension).toBe(0);
    });
  });

  describe("Multiple techniques in sequence", () => {
    it("should transition smoothly between techniques", () => {
      // Jab (right arm - tricep is primary mover)
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }
      const jabRightArm = manager.getTension("TRICEP_R");

      // Cross (left arm - tricep is primary mover)
      for (let i = 0; i < 10; i++) {
        manager.update("cross", 100, 0.016);
      }
      const crossLeftArm = manager.getTension("TRICEP_L");
      const crossRightArm = manager.getTension("TRICEP_R");

      // Right arm should have relaxed
      expect(crossRightArm).toBeLessThan(jabRightArm);
      // Left arm should be activated
      expect(crossLeftArm).toBeGreaterThan(0.5);
    });

    it("should handle kick after punch", () => {
      // Jab
      for (let i = 0; i < 10; i++) {
        manager.update("jab", 100, 0.016);
      }

      // Front kick
      for (let i = 0; i < 10; i++) {
        manager.update("front_kick", 100, 0.016);
      }

      const armTension = manager.getTension("BICEP_R");
      const legTension = manager.getTension("QUAD_R");

      // Arm should be relaxing
      expect(armTension).toBeLessThan(0.5);
      // Leg should be flexing
      expect(legTension).toBeGreaterThan(0.5);
    });
  });
});

describe("getMuscleTensionForStance", () => {
  // All trigram stances for testing
  const ALL_TRIGRAM_STANCES: TrigramStance[] = [
    TrigramStance.GEON,
    TrigramStance.TAE,
    TrigramStance.LI,
    TrigramStance.JIN,
    TrigramStance.SON,
    TrigramStance.GAM,
    TrigramStance.GAN,
    TrigramStance.GON,
  ];

  describe("Deep stances with high muscle engagement (깊은 자세)", () => {
    it("should show maximum quad tension for Jin (Thunder) stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.JIN);

      // Jin has 90° knee bend in both legs with 50/50 weight
      // Expected: Very high quad tension (>0.65)
      const quadLeft = activations.get("QUAD_L");
      const quadRight = activations.get("QUAD_R");

      expect(quadLeft).toBeGreaterThan(0.65);
      expect(quadRight).toBeGreaterThan(0.65);
      expect(quadLeft).toBeLessThanOrEqual(1.0);
      expect(quadRight).toBeLessThanOrEqual(1.0);
    });

    it("should show high calf tension for Jin stance (deep isometric hold)", () => {
      const activations = getMuscleTensionForStance(TrigramStance.JIN);

      // Deep stance (90° knee) requires calf engagement for balance
      const calfLeft = activations.get("CALF_L");
      const calfRight = activations.get("CALF_R");

      expect(calfLeft).toBeGreaterThan(0.25);
      expect(calfRight).toBeGreaterThan(0.25);
    });

    it("should show very high quad tension for Gon (Earth) stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GON);

      // Gon has 80° knee bend in both legs (deepest stance)
      // Expected: Maximum quad tension (>0.7)
      const quadLeft = activations.get("QUAD_L");
      const quadRight = activations.get("QUAD_R");

      expect(quadLeft).toBeGreaterThan(0.7);
      expect(quadRight).toBeGreaterThan(0.7);
    });

    it("should show high calf tension for Gon stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GON);

      // Very deep stance (80° knee) requires maximum calf support
      const calfLeft = activations.get("CALF_L");
      const calfRight = activations.get("CALF_R");

      expect(calfLeft).toBeGreaterThan(0.3);
      expect(calfRight).toBeGreaterThan(0.3);
    });
  });

  describe("Weight distribution affecting leg tension (체중분배)", () => {
    it("should emphasize front leg for Geon (Heaven) 60/40 stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GEON);

      // Geon: 70° front knee, 160° back knee, 60/40 weight
      const frontQuad = activations.get("QUAD_R");
      const backQuad = activations.get("QUAD_L");

      // Front leg should have higher tension
      expect(frontQuad).toBeDefined();
      expect(backQuad).toBeDefined();
      if (frontQuad === undefined || backQuad === undefined) return;
      expect(frontQuad).toBeGreaterThan(backQuad);
      expect(frontQuad).toBeGreaterThan(0.5); // Significant front leg load
    });

    it("should emphasize back leg for Tae (Lake) 10/90 stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.TAE);

      // Tae: 170° front knee (straight), 120° back knee, 10/90 weight
      const frontQuad = activations.get("QUAD_R");
      const backQuad = activations.get("QUAD_L");

      // Back leg should have much higher tension
      expect(frontQuad).toBeDefined();
      expect(backQuad).toBeDefined();
      if (frontQuad === undefined || backQuad === undefined) return;
      expect(backQuad).toBeGreaterThan(frontQuad);
      expect(backQuad).toBeGreaterThan(0.3); // Significant back leg load
    });

    it("should balance tension for Li (Fire) 50/50 stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.LI);

      // Li: 135° both knees, 50/50 weight
      const frontQuad = activations.get("QUAD_R");
      const backQuad = activations.get("QUAD_L");

      // Should be relatively balanced
      expect(frontQuad).toBeDefined();
      expect(backQuad).toBeDefined();
      if (frontQuad === undefined || backQuad === undefined) return;
      const difference = Math.abs(frontQuad - backQuad);
      expect(difference).toBeLessThan(0.15); // Within 15% of each other
    });

    it("should emphasize back leg for Gam (Water) 30/70 stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GAM);

      // Gam: 150° front knee, 100° back knee, 30/70 weight
      const frontQuad = activations.get("QUAD_R");
      const backQuad = activations.get("QUAD_L");

      // Back leg should have higher tension
      expect(frontQuad).toBeDefined();
      expect(backQuad).toBeDefined();
      if (frontQuad === undefined || backQuad === undefined) return;
      expect(backQuad).toBeGreaterThan(frontQuad);
    });
  });

  describe("Hamstring and glute activation", () => {
    it("should activate hamstrings in deep stances", () => {
      const activations = getMuscleTensionForStance(TrigramStance.JIN);

      const hamstringLeft = activations.get("HAMSTRING_L");
      const hamstringRight = activations.get("HAMSTRING_R");

      // Hamstrings should be activated for stabilization
      expect(hamstringLeft).toBeGreaterThan(0.2);
      expect(hamstringRight).toBeGreaterThan(0.2);
    });

    it("should activate glutes in low hip stances", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GON);

      // Gon has very low hip height (0.72)
      const gluteLeft = activations.get("GLUTE_L");
      const gluteRight = activations.get("GLUTE_R");

      expect(gluteLeft).toBeGreaterThan(0.2);
      expect(gluteRight).toBeGreaterThan(0.2);
    });
  });

  describe("Single-leg crane stance (Son Wind)", () => {
    it("should show tension in both standing and raised legs", () => {
      const activations = getMuscleTensionForStance(TrigramStance.SON);

      // Son: 170° standing leg, 45° raised leg (deeply bent), 100/0 weight
      const standingQuad = activations.get("QUAD_R");
      const raisedQuad = activations.get("QUAD_L");

      // Standing leg carries weight (nearly straight, so lower tension from angle)
      expect(standingQuad).toBeGreaterThan(0.2);

      // Raised leg has high tension from holding knee up (45° = deeply bent)
      // Biomechanically accurate: holding leg up requires significant quad engagement
      expect(raisedQuad).toBeGreaterThan(0.4);

      // Both should be within valid range
      expect(standingQuad).toBeLessThanOrEqual(1.0);
      expect(raisedQuad).toBeLessThanOrEqual(1.0);
    });
  });

  describe("Moderate stances", () => {
    it("should show moderate quad tension for Gan (Mountain) stance", () => {
      const activations = getMuscleTensionForStance(TrigramStance.GAN);

      // Gan: 120° both knees, 40/60 weight
      const quadLeft = activations.get("QUAD_L");
      const quadRight = activations.get("QUAD_R");

      // Moderate tension for defensive stance
      expect(quadLeft).toBeGreaterThan(0.3);
      expect(quadLeft).toBeLessThan(0.8);
      expect(quadRight).toBeGreaterThan(0.3);
      expect(quadRight).toBeLessThan(0.8);
    });
  });

  describe("All leg muscles activated", () => {
    it("should activate all leg muscle groups for every stance", () => {
      ALL_TRIGRAM_STANCES.forEach((stance) => {
        const activations = getMuscleTensionForStance(stance);

        // All leg muscles should have some activation
        expect(activations.has("QUAD_L")).toBe(true);
        expect(activations.has("QUAD_R")).toBe(true);
        expect(activations.has("HAMSTRING_L")).toBe(true);
        expect(activations.has("HAMSTRING_R")).toBe(true);
        expect(activations.has("CALF_L")).toBe(true);
        expect(activations.has("CALF_R")).toBe(true);
        expect(activations.has("GLUTE_L")).toBe(true);
        expect(activations.has("GLUTE_R")).toBe(true);
      });
    });

    it("should keep all values within 0-1 range", () => {
      ALL_TRIGRAM_STANCES.forEach((stance) => {
        const activations = getMuscleTensionForStance(stance);

        activations.forEach((tension) => {
          expect(tension).toBeGreaterThanOrEqual(0);
          expect(tension).toBeLessThanOrEqual(1.0);
        });
      });
    });
  });
});

describe("getMuscleActivationForTechnique", () => {
  // Every documented technique (English + Korean alias) and its primary movers.
  const techniqueCases: Array<{
    technique: string;
    expected: Array<[MuscleGroupName, number]>;
  }> = [
    { technique: "jab", expected: [["SHOULDER_R", 0.8], ["TRICEP_R", 1.0], ["BICEP_R", 0.3], ["CORE", 0.5], ["PECTORALS", 0.5]] },
    { technique: "정권", expected: [["TRICEP_R", 1.0], ["CORE", 0.5]] },
    { technique: "cross", expected: [["SHOULDER_L", 0.9], ["TRICEP_L", 1.0], ["CORE", 0.8], ["OBLIQUES", 0.8]] },
    { technique: "역권", expected: [["TRICEP_L", 1.0], ["PECTORALS", 0.7]] },
    { technique: "hook", expected: [["SHOULDER_R", 1.0], ["FOREARM_R", 0.8], ["OBLIQUES", 0.9]] },
    { technique: "갈고리주먹", expected: [["BICEP_R", 0.8], ["CORE", 0.8]] },
    { technique: "uppercut", expected: [["SHOULDER_R", 0.95], ["ABS", 0.8], ["QUAD_R", 0.7], ["GLUTE_R", 0.6]] },
    { technique: "올려치기", expected: [["BICEP_R", 0.9], ["TRICEP_R", 0.5]] },
    { technique: "front_kick", expected: [["QUAD_R", 1.0], ["GLUTE_R", 0.9], ["CALF_L", 0.5], ["ABS", 0.7]] },
    { technique: "앞차기", expected: [["CALF_R", 0.7], ["QUAD_L", 0.4]] },
    { technique: "roundhouse_kick", expected: [["HAMSTRING_R", 0.8], ["GLUTE_R", 0.95], ["QUAD_L", 0.5]] },
    { technique: "dollyeochagi", expected: [["OBLIQUES", 0.9], ["CORE", 0.8]] },
    { technique: "돌려차기", expected: [["QUAD_R", 1.0]] },
    { technique: "side_kick", expected: [["GLUTE_R", 1.0], ["HAMSTRING_R", 0.85], ["CALF_R", 0.8]] },
    { technique: "옆차기", expected: [["QUAD_R", 1.0], ["OBLIQUES", 0.8]] },
    { technique: "back_kick", expected: [["HAMSTRING_R", 0.95], ["QUAD_R", 0.8], ["ABS", 0.8]] },
    { technique: "뒤차기", expected: [["GLUTE_R", 1.0]] },
    { technique: "axe_kick", expected: [["HAMSTRING_R", 1.0], ["QUAD_R", 0.9], ["GLUTE_R", 0.85]] },
    { technique: "내려차기", expected: [["CORE", 0.8]] },
    { technique: "block", expected: [["SHOULDER_L", 0.9], ["SHOULDER_R", 0.9], ["FOREARM_R", 0.8], ["ABS", 0.7]] },
    { technique: "makgi", expected: [["BICEP_L", 0.7], ["BICEP_R", 0.7], ["CORE", 0.8]] },
    { technique: "막기", expected: [["FOREARM_L", 0.8]] },
    { technique: "parry", expected: [["SHOULDER_R", 0.6], ["FOREARM_R", 0.7], ["CORE", 0.5]] },
    { technique: "흘려막기", expected: [["SHOULDER_R", 0.6]] },
    { technique: "elbow_strike", expected: [["SHOULDER_R", 1.0], ["TRICEP_R", 0.95], ["OBLIQUES", 0.8]] },
    { technique: "팔꿈치치기", expected: [["FOREARM_R", 0.9], ["CORE", 0.85]] },
    { technique: "knee_strike", expected: [["QUAD_R", 1.0], ["HAMSTRING_R", 0.9], ["ABS", 0.85]] },
    { technique: "무릎치기", expected: [["GLUTE_R", 0.85], ["CORE", 0.9]] },
    { technique: "grab", expected: [["FOREARM_L", 0.9], ["FOREARM_R", 0.9], ["BICEP_R", 0.7]] },
    { technique: "잡기", expected: [["BICEP_L", 0.7], ["CORE", 0.6]] },
    { technique: "stance_change", expected: [["CORE", 0.7], ["QUAD_L", 0.5], ["CALF_R", 0.5], ["ABS", 0.6]] },
    { technique: "자세전환", expected: [["QUAD_R", 0.5], ["CALF_L", 0.5]] },
  ];

  it.each(techniqueCases)(
    "maps $technique to its documented muscle tensions",
    ({ technique, expected }) => {
      const activations = getMuscleActivationForTechnique(technique);
      for (const [muscle, tension] of expected) {
        expect(activations.get(muscle), `${technique} ${muscle}`).toBe(tension);
      }
      // All documented tensions stay inside the valid 0-1 range.
      activations.forEach((tension) => {
        expect(tension).toBeGreaterThanOrEqual(0);
        expect(tension).toBeLessThanOrEqual(1);
      });
    },
  );

  it("is case-insensitive for English technique names", () => {
    expect(getMuscleActivationForTechnique("JAB")).toEqual(
      getMuscleActivationForTechnique("jab"),
    );
    expect(getMuscleActivationForTechnique("Front_Kick").get("QUAD_R")).toBe(1.0);
  });

  it("returns only the default CORE activation for unknown techniques", () => {
    const activations = getMuscleActivationForTechnique("spinning_backflip");
    expect(activations.size).toBe(1);
    expect(activations.get("CORE")).toBe(0.3);
  });

  it.each(["", "   "])("treats empty technique %j as the default", (technique) => {
    expect(getMuscleActivationForTechnique(technique).get("CORE")).toBe(0.3);
  });

  it("does not throw for non-string technique input from untyped callers", () => {
    for (const bad of [undefined, null, 42, {}] as unknown[]) {
      expect(() =>
        getMuscleActivationForTechnique(bad as string),
      ).not.toThrow();
      expect(
        getMuscleActivationForTechnique(bad as string).get("CORE"),
      ).toBe(0.3);
    }
  });

  it("returns a fresh map per call (callers may mutate it safely)", () => {
    const first = getMuscleActivationForTechnique("jab");
    first.set("CORE", 999);
    expect(getMuscleActivationForTechnique("jab").get("CORE")).toBe(0.5);
  });
});

describe("MuscleActivationManager numeric robustness", () => {
  let manager: MuscleActivationManager;

  beforeEach(() => {
    manager = new MuscleActivationManager();
  });

  const settle = (technique: string, stamina: number, frames = 60) => {
    for (let i = 0; i < frames; i++) manager.update(technique, stamina, 0.016);
  };

  it("never lets tension exceed 1.0 when stamina is above 100", () => {
    settle("jab", 150, 200);
    expect(manager.getTension("TRICEP_R")).toBeLessThanOrEqual(1.0);
    expect(manager.getTension("TRICEP_R")).toBeCloseTo(1.0, 2);
  });

  it("treats stamina above 100 exactly like 100", () => {
    settle("jab", 150);
    const over = manager.getTension("TRICEP_R");
    manager.reset();
    settle("jab", 100);
    expect(manager.getTension("TRICEP_R")).toBeCloseTo(over, 10);
  });

  it("does not overshoot the target on a very long frame", () => {
    manager.update("jab", 100, 5); // 5s frame: old code lerped by 25x
    expect(manager.getTension("TRICEP_R")).toBeLessThanOrEqual(1.0);
    expect(manager.getTension("TRICEP_R")).toBeGreaterThan(0.99);
  });

  it("never drives tension negative when relaxing over a very long frame", () => {
    settle("jab", 100);
    manager.relaxAllMuscles(5);
    manager.getAllActivations().forEach((state) => {
      expect(state.tension).toBeGreaterThanOrEqual(0);
    });
    expect(manager.getTension("TRICEP_R")).toBe(0);
  });

  it("ignores negative and non-finite deltas instead of poisoning tension with NaN", () => {
    settle("jab", 100, 5);
    const before = manager.getTension("TRICEP_R");
    for (const badDelta of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => manager.update("jab", 100, badDelta)).not.toThrow();
      expect(manager.getTension("TRICEP_R")).toBe(before);
      expect(Number.isFinite(manager.getTension("TRICEP_R"))).toBe(true);
    }
    manager.relaxAllMuscles(Number.NaN);
    expect(Number.isFinite(manager.getTension("TRICEP_R"))).toBe(true);
  });

  it("ignores non-finite stamina instead of poisoning tension with NaN", () => {
    expect(() => manager.update("jab", Number.NaN, 0.016)).not.toThrow();
    // NaN stamina is treated as 0 → minimum 30% effectiveness factor.
    settle("jab", Number.NaN, 60);
    expect(manager.getTension("TRICEP_R")).toBeGreaterThan(0);
    expect(manager.getTension("TRICEP_R")).toBeLessThanOrEqual(0.3);
  });

  it("keeps every tension within [0, 1] through a wild input sequence", () => {
    const techniques = ["jab", "front_kick", "cross", "", "block"];
    const deltas = [0, 0.016, 0.5, 5, -1, Number.NaN];
    const staminas = [0, 50, 100, 150, -20, Number.NaN];
    for (let i = 0; i < 120; i++) {
      manager.update(
        techniques[i % techniques.length],
        staminas[i % staminas.length],
        deltas[i % deltas.length],
      );
      if (i % 7 === 0) manager.relaxAllMuscles(deltas[i % deltas.length]);
      manager.getAllActivations().forEach((state) => {
        expect(state.tension).toBeGreaterThanOrEqual(0);
        expect(state.tension).toBeLessThanOrEqual(1);
        expect(Number.isFinite(state.tension)).toBe(true);
      });
    }
  });

  it("sanitizes invalid constructor config instead of propagating NaN speeds", () => {
    const broken = new MuscleActivationManager({
      activationSpeed: Number.NaN,
      relaxationSpeed: -3,
      exhaustionThreshold: 500,
    });
    for (let i = 0; i < 30; i++) broken.update("jab", 100, 0.016);
    const tension = broken.getTension("TRICEP_R");
    expect(Number.isFinite(tension)).toBe(true);
    expect(tension).toBeGreaterThan(0);
    expect(tension).toBeLessThanOrEqual(1);
  });

  it("reports shaking from the tension reached this frame, and stops at/below the threshold", () => {
    // Snap (huge delta → clamped factor 1) to the exhausted target
    // 1.0 * 0.3 = 0.3: exactly at the shaking threshold, so no shaking.
    // (Approaching 0.3 asymptotically from above would legitimately keep
    // shaking while tension remains > 0.3.)
    settle("jab", 100);
    manager.update("jab", 0, 5);
    expect(manager.getTension("TRICEP_R")).toBeCloseTo(0.3, 10);
    expect(manager.isShaking("TRICEP_R")).toBe(false);

    // With a lower shaking threshold, the same exhausted tension shakes.
    const sensitive = new MuscleActivationManager({
      shakingTensionThreshold: 0.2,
    });
    sensitive.update("jab", 0, 5);
    expect(sensitive.getTension("TRICEP_R")).toBeCloseTo(0.3, 10);
    expect(sensitive.isShaking("TRICEP_R")).toBe(true);
  });
});

describe("MuscleActivationManager.updateTensionsToward", () => {
  let manager: MuscleActivationManager;

  beforeEach(() => {
    manager = new MuscleActivationManager();
  });

  it("moves targeted muscles toward their targets and relaxes the rest to 0", () => {
    for (let i = 0; i < 60; i++) manager.update("front_kick", 100, 0.016);
    expect(manager.getTension("QUAD_R")).toBeGreaterThan(0.9);

    const targets = new Map<MuscleGroupName, number>([["CORE", 0.4]]);
    for (let i = 0; i < 120; i++) manager.updateTensionsToward(targets, 0.016);

    expect(manager.getTension("CORE")).toBeCloseTo(0.4, 3);
    // Previously-frozen non-stance muscles now decay to rest.
    expect(manager.getTension("QUAD_R")).toBeLessThan(0.01);
    expect(manager.getTension("CORE")).toBeGreaterThanOrEqual(0);
  });

  it("clamps out-of-range targets and long frames", () => {
    const targets = new Map<MuscleGroupName, number>([
      ["QUAD_R", 5],
      ["QUAD_L", -2],
    ]);
    manager.updateTensionsToward(targets, 10);
    expect(manager.getTension("QUAD_R")).toBe(1);
    expect(manager.getTension("QUAD_L")).toBe(0);
    expect(manager.getAllActivations().get("QUAD_R")?.targetTension).toBe(1);
  });

  it("clears shaking when applying explicit targets", () => {
    for (let i = 0; i < 60; i++) manager.update("jab", 100, 0.016);
    for (let i = 0; i < 60; i++) manager.update("jab", 10, 0.016);
    manager.updateTensionsToward(new Map(), 0.016);
    manager.getAllActivations().forEach((state) => {
      expect(state.isShaking).toBe(false);
    });
  });
});

describe("MuscleActivationManager.dispose", () => {
  it("is idempotent and makes updates no-ops afterwards", () => {
    const manager = new MuscleActivationManager();
    for (let i = 0; i < 10; i++) manager.update("jab", 100, 0.016);
    expect(manager.getTension("TRICEP_R")).toBeGreaterThan(0);

    manager.dispose();
    expect(() => manager.dispose()).not.toThrow();

    expect(manager.getAllActivations().size).toBe(0);
    expect(manager.getTension("TRICEP_R")).toBe(0);
    expect(manager.isShaking("TRICEP_R")).toBe(false);

    expect(() => manager.update("jab", 100, 0.016)).not.toThrow();
    expect(() => manager.relaxAllMuscles(0.016)).not.toThrow();
    expect(() =>
      manager.updateTensionsToward(new Map([["CORE", 1]]), 0.016),
    ).not.toThrow();
    expect(manager.getTension("CORE")).toBe(0);
    expect(manager.getScratchMapForSync().size).toBe(0);
  });
});

describe("getMuscleTensionForStance robustness", () => {
  it("returns conservative defaults for an unknown stance from untyped callers", () => {
    const activations = getMuscleTensionForStance(
      "not-a-stance" as TrigramStance,
    );
    expect(activations.size).toBe(8);
    expect(activations.get("QUAD_L")).toBe(0.2);
    expect(activations.get("QUAD_R")).toBe(0.2);
    expect(activations.get("CALF_L")).toBe(0.1);
    expect(activations.get("GLUTE_R")).toBe(0.1);
    activations.forEach((tension) => {
      expect(tension).toBeGreaterThanOrEqual(0);
      expect(tension).toBeLessThanOrEqual(1);
    });
  });
});
