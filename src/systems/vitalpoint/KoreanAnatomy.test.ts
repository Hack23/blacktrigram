import { beforeEach, describe, expect, it } from "vitest";
import {
  ENERGY_MERIDIANS_ARRAY,
  ENERGY_MERIDIANS,
  calculateMeridianFlow,
  generateMeridianEffects,
} from "./KoreanAnatomy";
import { KOREAN_VITAL_POINTS } from "./KoreanVitalPoints";
import { EffectIntensity } from "../effects";

describe("KoreanAnatomy", () => {
  describe("ENERGY_MERIDIANS_ARRAY", () => {
    it("should have defined meridians", () => {
      expect(ENERGY_MERIDIANS_ARRAY).toBeDefined();
      expect(ENERGY_MERIDIANS_ARRAY.length).toBeGreaterThan(0);
    });

    it("should have all required properties for each meridian", () => {
      ENERGY_MERIDIANS_ARRAY.forEach((meridian) => {
        expect(meridian.id).toBeDefined();
        expect(meridian.koreanName).toBeDefined();
        expect(meridian.chineseName).toBeDefined();
        expect(meridian.englishName).toBeDefined();
        expect(meridian.element).toBeDefined();
        expect(meridian.direction).toBeDefined();
        expect(Array.isArray(meridian.points)).toBe(true);
        expect(meridian.kiFlow).toBeGreaterThanOrEqual(0);
        expect(meridian.kiFlow).toBeLessThanOrEqual(100);
        expect(meridian.description).toBeDefined();
        expect(meridian.description.korean).toBeDefined();
        expect(meridian.description.english).toBeDefined();
        expect(Array.isArray(meridian.relatedVitalPoints)).toBe(true);
      });
    });

    it("should have unique IDs", () => {
      const ids = ENERGY_MERIDIANS_ARRAY.map((m) => m.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it("should have valid direction values", () => {
      ENERGY_MERIDIANS_ARRAY.forEach((meridian) => {
        expect(["ascending", "descending", "bilateral"]).toContain(
          meridian.direction
        );
      });
    });

    it("should have valid element values", () => {
      const validElements = ["wood", "fire", "earth", "metal", "water"];
      ENERGY_MERIDIANS_ARRAY.forEach((meridian) => {
        expect(validElements).toContain(meridian.element);
      });
    });

    it("should have lung meridian", () => {
      const lung = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "lung");
      expect(lung).toBeDefined();
      expect(lung?.element).toBe("metal");
    });

    it("should have heart meridian", () => {
      const heart = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "heart");
      expect(heart).toBeDefined();
      expect(heart?.element).toBe("fire");
    });

    it("should have kidney meridian", () => {
      const kidney = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "kidney");
      expect(kidney).toBeDefined();
      expect(kidney?.element).toBe("water");
    });

    it("should have all 12 primary meridians", () => {
      expect(ENERGY_MERIDIANS_ARRAY.length).toBe(12);
      const expectedMeridians = [
        "lung",
        "large_intestine",
        "stomach",
        "spleen",
        "heart",
        "small_intestine",
        "bladder",
        "kidney",
        "pericardium",
        "triple_burner",
        "gallbladder",
        "liver",
      ];
      expectedMeridians.forEach((id) => {
        const meridian = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === id);
        expect(meridian).toBeDefined();
        expect(meridian?.id).toBe(id);
      });
    });

    it("should have pericardium meridian with fire element", () => {
      const pericardium = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "pericardium");
      expect(pericardium).toBeDefined();
      expect(pericardium?.element).toBe("fire");
      expect(pericardium?.koreanName).toBe("수궐음심포경");
      expect(pericardium?.chineseName).toBe("手厥陰心包經");
    });

    it("should have triple_burner meridian with fire element", () => {
      const tripleBurner = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "triple_burner");
      expect(tripleBurner).toBeDefined();
      expect(tripleBurner?.element).toBe("fire");
      expect(tripleBurner?.koreanName).toBe("수소양삼초경");
      expect(tripleBurner?.chineseName).toBe("手少陽三焦經");
    });

    it("should have gallbladder meridian with wood element", () => {
      const gallbladder = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "gallbladder");
      expect(gallbladder).toBeDefined();
      expect(gallbladder?.element).toBe("wood");
      expect(gallbladder?.koreanName).toBe("족소양담경");
      expect(gallbladder?.chineseName).toBe("足少陽膽經");
    });

    it("should have liver meridian with wood element", () => {
      const liver = ENERGY_MERIDIANS_ARRAY.find((m) => m.id === "liver");
      expect(liver).toBeDefined();
      expect(liver?.element).toBe("wood");
      expect(liver?.koreanName).toBe("족궐음간경");
      expect(liver?.chineseName).toBe("足厥陰肝經");
    });
  });

  describe("ENERGY_MERIDIANS record", () => {
    it("should be accessible by ID", () => {
      expect(ENERGY_MERIDIANS["lung"]).toBeDefined();
      expect(ENERGY_MERIDIANS["heart"]).toBeDefined();
      expect(ENERGY_MERIDIANS["kidney"]).toBeDefined();
    });

    it("should contain all meridians from array", () => {
      ENERGY_MERIDIANS_ARRAY.forEach((meridian) => {
        expect(ENERGY_MERIDIANS[meridian.id]).toBeDefined();
        expect(ENERGY_MERIDIANS[meridian.id]).toEqual(meridian);
      });
    });
  });




  describe("calculateMeridianFlow", () => {
    it("should return 1.3 (+30% bonus) at peak hour for lung meridian", () => {
      const flow = calculateMeridianFlow("lung", 4);
      expect(flow).toBe(1.3);
    });

    it("should return 1.3 (+30% bonus) at peak hour for heart meridian", () => {
      const flow = calculateMeridianFlow("heart", 12);
      expect(flow).toBe(1.3);
    });

    it("should return reduced flow away from peak hour", () => {
      const peakFlow = calculateMeridianFlow("lung", 4);
      const offPeakFlow = calculateMeridianFlow("lung", 16);
      
      expect(offPeakFlow).toBeLessThan(peakFlow);
    });

    it("should return value between 0.7 and 1.3", () => {
      for (let hour = 0; hour < 24; hour++) {
        const flow = calculateMeridianFlow("lung", hour);
        expect(flow).toBeGreaterThanOrEqual(0.7);
        expect(flow).toBeLessThanOrEqual(1.3);
      }
    });

    it("should handle non-existent meridian with default peak hour", () => {
      const flow = calculateMeridianFlow("invalid_meridian", 12);
      expect(flow).toBeGreaterThanOrEqual(0.7);
      expect(flow).toBeLessThanOrEqual(1.3);
    });

    it("should be symmetric around peak hour", () => {
      const peakHour = 4; // Lung meridian peak
      const flow1 = calculateMeridianFlow("lung", peakHour - 2);
      const flow2 = calculateMeridianFlow("lung", peakHour + 2);
      
      expect(Math.abs(flow1 - flow2)).toBeLessThan(0.01);
    });

    it("should return 1.3 for pericardium at 8PM (20:00)", () => {
      const flow = calculateMeridianFlow("pericardium", 20);
      expect(flow).toBe(1.3);
    });

    it("should return 1.3 for triple_burner at 10PM (22:00)", () => {
      const flow = calculateMeridianFlow("triple_burner", 22);
      expect(flow).toBe(1.3);
    });

    it("should return 1.3 for gallbladder at midnight (0:00)", () => {
      const flow = calculateMeridianFlow("gallbladder", 0);
      expect(flow).toBe(1.3);
    });

    it("should return 1.3 for liver at 2AM", () => {
      const flow = calculateMeridianFlow("liver", 2);
      expect(flow).toBe(1.3);
    });

    it("should handle midnight wraparound for gallbladder", () => {
      const flow23 = calculateMeridianFlow("gallbladder", 23); // 11PM
      const flow1 = calculateMeridianFlow("gallbladder", 1);   // 1AM
      // Both should be relatively close to peak (midnight)
      expect(flow23).toBeGreaterThan(1.0);
      expect(flow1).toBeGreaterThan(1.0);
      // And they should be symmetric
      expect(Math.abs(flow23 - flow1)).toBeLessThan(0.01);
    });
  });





  describe("generateMeridianEffects", () => {
    it("should generate effects for valid meridian with high disruption", () => {
      const effects = generateMeridianEffects("lung", 0.8);
      
      expect(effects.length).toBeGreaterThan(0);
      expect(effects[0]).toHaveProperty("id");
      expect(effects[0]).toHaveProperty("type");
      expect(effects[0]).toHaveProperty("intensity");
      expect(effects[0]).toHaveProperty("duration");
      expect(effects[0]).toHaveProperty("source");
    });

    it("should return empty array for invalid meridian", () => {
      const effects = generateMeridianEffects("invalid_meridian", 0.8);
      expect(effects).toEqual([]);
    });

    it("should not generate effects for low disruption", () => {
      const effects = generateMeridianEffects("lung", 0.2);
      expect(effects).toEqual([]);
    });

    it("should generate effects at threshold disruption (0.3)", () => {
      const effects = generateMeridianEffects("lung", 0.31);
      expect(effects.length).toBeGreaterThan(0);
    });

    it("should use SEVERE intensity for high disruption", () => {
      const effects = generateMeridianEffects("lung", 0.8);
      
      if (effects.length > 0) {
        expect(effects[0].intensity).toBe(EffectIntensity.SEVERE);
      }
    });

    it("should use MODERATE intensity for medium disruption", () => {
      const effects = generateMeridianEffects("lung", 0.5);
      
      if (effects.length > 0) {
        expect(effects[0].intensity).toBe(EffectIntensity.MODERATE);
      }
    });

    it("should use MINOR intensity for low disruption", () => {
      const effects = generateMeridianEffects("lung", 0.35);
      
      if (effects.length > 0) {
        expect(effects[0].intensity).toBe(EffectIntensity.MINOR);
      }
    });

    it("should scale duration with disruption level", () => {
      const lowEffects = generateMeridianEffects("lung", 0.4);
      const highEffects = generateMeridianEffects("lung", 0.9);
      
      if (lowEffects.length > 0 && highEffects.length > 0) {
        expect(highEffects[0].duration).toBeGreaterThan(lowEffects[0].duration);
      }
    });

    it("should set correct source to meridian ID", () => {
      const effects = generateMeridianEffects("heart", 0.8);
      
      if (effects.length > 0) {
        expect(effects[0].source).toBe("heart");
      }
    });

    it("should cap disruption level at 1.0", () => {
      const effects = generateMeridianEffects("lung", 5.0);
      
      if (effects.length > 0) {
        expect(effects[0].duration).toBeLessThanOrEqual(5000); // Max duration
      }
    });
  });

});
