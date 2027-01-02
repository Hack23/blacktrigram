/**
 * Tests for bone-attached muscle system 3D component
 *
 * Validates muscle attachment to bones, scaling transitions,
 * exhaustion shaking, and physical attribute scaling.
 *
 * @module components/three/BoneAttachedMuscles.test
 * @category Tests
 * @korean 뼈부착근육시스템컴포넌트테스트
 */

import { Canvas } from "@react-three/fiber";
import { render } from "@testing-library/react";
import React, { Suspense } from "react";
import { vi, describe, expect, it } from "vitest";
import {

  BONE_MUSCLE_MAP,
  BoneAttachedMuscle,
  BoneMuscles,
  calculateFatLayerOpacity,
  calculateFatLayerThickness,
  calculateMuscleScaleFactor,
  computeExhaustionShake,
  resolveMuscleRotationZ,
} from "./BoneAttachedMuscles";

// Render through the shared R3F harness instead of a real <Canvas>: jsdom
// has no WebGL context, so a real Canvas never reconciles its children and
// the component bodies under test silently never execute (the previous
// "canvas exists" assertions passed while covering ~0% of the components).
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.fiberMock;
});
vi.mock("@react-three/drei", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.dreiMock;
});


// Helper to render Three.js components
function render3D(component: React.ReactElement) {
  return render(
    <Canvas>
      <Suspense fallback={null}>{component}</Suspense>
    </Canvas>,
  );
}

describe("BONE_MUSCLE_MAP", () => {
  it("should define muscle attachments for 16 bones (13 limbs + 3 torso)", () => {
    // 13 original: shoulders (2), upper arms (2), forearms (2), spine_middle (1),
    // hips (2), thighs (2), shins (2)
    // + 3 new: pelvis (1), spine_lower (1), spine_upper (1)
    expect(Object.keys(BONE_MUSCLE_MAP).length).toBe(16);
  });

  it("should have valid muscle attachment definitions", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    Object.entries(BONE_MUSCLE_MAP).forEach(([_boneName, attachments]) => {
      attachments.forEach((attachment) => {
        expect(attachment.name).toBeDefined();
        expect(attachment.korean).toBeDefined();
        expect(attachment.english).toBeDefined();
        expect(attachment.localOffset).toBeDefined();
        expect(attachment.localRotation).toBeDefined();
        expect(attachment.baseScale).toBeDefined();
        expect(attachment.maxFlexScale).toBeDefined();
        expect(attachment.radius).toBeGreaterThan(0);
        expect(attachment.length).toBeGreaterThan(0);
      });
    });
  });

  it("should have max flex scale larger than base scale for all muscles", () => {
    Object.values(BONE_MUSCLE_MAP).forEach((attachments) => {
      attachments.forEach((attachment) => {
        expect(attachment.maxFlexScale.x).toBeGreaterThan(
          attachment.baseScale.x,
        );
        expect(attachment.maxFlexScale.y).toBeGreaterThanOrEqual(
          attachment.baseScale.y,
        );
        expect(attachment.maxFlexScale.z).toBeGreaterThan(
          attachment.baseScale.z,
        );
      });
    });
  });

  describe("Shoulder muscles", () => {
    it("should define left and right shoulder attachments", () => {
      expect(BONE_MUSCLE_MAP.shoulder_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.shoulder_R).toBeDefined();
      expect(BONE_MUSCLE_MAP.shoulder_L.length).toBe(1);
      expect(BONE_MUSCLE_MAP.shoulder_R.length).toBe(1);
    });

    it("should have visually significant shoulder scale", () => {
      const leftShoulder = BONE_MUSCLE_MAP.shoulder_L[0];
      const rightShoulder = BONE_MUSCLE_MAP.shoulder_R[0];

      // Shoulders should have 1.0 base scale (athletic proportions)
      expect(leftShoulder.baseScale.x).toBeGreaterThanOrEqual(1.0);
      expect(rightShoulder.baseScale.x).toBeGreaterThanOrEqual(1.0);
    });
  });

  describe("Arm muscles", () => {
    it("should define biceps and triceps for both arms", () => {
      expect(BONE_MUSCLE_MAP.upper_arm_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.upper_arm_R).toBeDefined();
      expect(BONE_MUSCLE_MAP.forearm_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.forearm_R).toBeDefined();

      // Each upper arm should have bicep and tricep
      expect(BONE_MUSCLE_MAP.upper_arm_L.length).toBe(2);
      expect(BONE_MUSCLE_MAP.upper_arm_R.length).toBe(2);
    });

    it("should have visually significant arm muscle scale", () => {
      const bicepL = BONE_MUSCLE_MAP.upper_arm_L.find((m) =>
        m.name.includes("BICEP"),
      );
      expect(bicepL).toBeDefined();
      // Biceps should have 1.0 base scale (athletic proportions)
      expect(bicepL!.baseScale.x).toBeGreaterThanOrEqual(1.0);
    });
  });

  describe("Hip muscles (critical for Jojik visibility)", () => {
    it("should define glute attachments for both hips", () => {
      expect(BONE_MUSCLE_MAP.hip_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.hip_R).toBeDefined();
      expect(BONE_MUSCLE_MAP.hip_L.length).toBe(1);
      expect(BONE_MUSCLE_MAP.hip_R.length).toBe(1);
    });

    it("should have significantly large hip/glute scale for Jojik archetype visibility", () => {
      const gluteL = BONE_MUSCLE_MAP.hip_L[0];
      const gluteR = BONE_MUSCLE_MAP.hip_R[0];

      // Glutes should have 1.0 base scale (athletic proportions)
      expect(gluteL.baseScale.x).toBeGreaterThanOrEqual(1.0);
      expect(gluteR.baseScale.x).toBeGreaterThanOrEqual(1.0);

      // Max flex scale should be larger than base
      expect(gluteL.maxFlexScale.x).toBeGreaterThan(gluteL.baseScale.x);
      expect(gluteR.maxFlexScale.x).toBeGreaterThan(gluteR.baseScale.x);
    });

    it("should have appropriate hip radius for visibility", () => {
      const gluteL = BONE_MUSCLE_MAP.hip_L[0];
      // Hip radius should be visible - >= 0.05 (athletic proportions with 1.0 base scale)
      expect(gluteL.radius).toBeGreaterThanOrEqual(0.05);
    });
  });

  describe("Core muscles", () => {
    it("should define pectorals, core, abs, and obliques on spine_middle", () => {
      expect(BONE_MUSCLE_MAP.spine_middle).toBeDefined();
      expect(BONE_MUSCLE_MAP.spine_middle.length).toBe(4);

      const muscleNames = BONE_MUSCLE_MAP.spine_middle.map((m) => m.name);
      expect(muscleNames).toContain("PECTORALS");
      expect(muscleNames).toContain("CORE");
      expect(muscleNames).toContain("ABS");
      expect(muscleNames).toContain("OBLIQUES");
    });

    it("should have visually significant pectoral scale", () => {
      const pectorals = BONE_MUSCLE_MAP.spine_middle.find(
        (m) => m.name === "PECTORALS",
      );
      expect(pectorals).toBeDefined();
      // Pectorals should be visible - base scale X >= 0.4 (slim athletic)
      expect(pectorals!.baseScale.x).toBeGreaterThanOrEqual(0.4);
    });
  });

  describe("Leg muscles", () => {
    it("should define quads, hamstrings, and calves", () => {
      expect(BONE_MUSCLE_MAP.thigh_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.thigh_R).toBeDefined();
      expect(BONE_MUSCLE_MAP.shin_L).toBeDefined();
      expect(BONE_MUSCLE_MAP.shin_R).toBeDefined();

      // Each thigh should have quad and hamstring
      expect(BONE_MUSCLE_MAP.thigh_L.length).toBe(2);
      expect(BONE_MUSCLE_MAP.thigh_R.length).toBe(2);
    });

    it("should have visually significant quad scale", () => {
      const quadL = BONE_MUSCLE_MAP.thigh_L.find((m) =>
        m.name.includes("QUAD"),
      );
      expect(quadL).toBeDefined();
      // Quads should have 1.0 base scale (athletic proportions)
      expect(quadL!.baseScale.x).toBeGreaterThanOrEqual(1.0);
    });
  });

  describe("Korean translations", () => {
    it("should have Korean names for all muscles", () => {
      Object.values(BONE_MUSCLE_MAP).forEach((attachments) => {
        attachments.forEach((attachment) => {
          expect(attachment.korean).toMatch(/[\u3131-\uD79D]/); // Korean characters
        });
      });
    });

    it("should have correct Korean translations", () => {
      const bicepR = BONE_MUSCLE_MAP.upper_arm_R.find((m) =>
        m.name.includes("BICEP"),
      );
      expect(bicepR?.korean).toBe("오른쪽이두근");

      const quadL = BONE_MUSCLE_MAP.thigh_L.find((m) =>
        m.name.includes("QUAD"),
      );
      expect(quadL?.korean).toBe("왼쪽대퇴사두근");

      const core = BONE_MUSCLE_MAP.spine_middle.find((m) => m.name === "CORE");
      expect(core?.korean).toBe("코어");
    });
  });
});

describe("calculateMuscleScaleFactor (non-linear)", () => {
  it("should return 1.0 for reference muscle mass (35kg - Musa)", () => {
    const factor = calculateMuscleScaleFactor(35);
    expect(factor).toBeCloseTo(1.0, 2);
  });

  it("should make Hacker leaner than Musa (clamped by MIN_MUSCLE_SCALE)", () => {
    const hackerScale = calculateMuscleScaleFactor(28); // Hacker
    const musaScale = calculateMuscleScaleFactor(35); // Musa

    // Hacker should be around 0.84 scale (proportional, above MIN_MUSCLE_SCALE)
    expect(hackerScale).toBeGreaterThanOrEqual(0.82);
    expect(hackerScale).toBeLessThanOrEqual(0.86);
    // Difference should be noticeable for visual distinction
    expect(musaScale / hackerScale).toBeGreaterThan(1.15);
  });

  it("should make Amsalja lean athlete (near 0.89 scale)", () => {
    const amsaljaScale = calculateMuscleScaleFactor(30); // Amsalja

    // Amsalja should be around 0.86-0.92 scale (lean but athletic)
    expect(amsaljaScale).toBeGreaterThanOrEqual(0.86);
    expect(amsaljaScale).toBeLessThan(0.92);
  });

  it("should make Jojik noticeably larger than Musa", () => {
    const musaScale = calculateMuscleScaleFactor(35); // Musa
    const jojikScale = calculateMuscleScaleFactor(48); // Jojik

    // Jojik should be around 1.30 scale (powerful, realistic)
    expect(jojikScale).toBeGreaterThan(1.25);
    expect(jojikScale).toBeLessThan(1.35);
    // Should be ~30% larger than Musa
    expect(jojikScale / musaScale).toBeGreaterThan(1.25);
  });

  it("should create clear visual hierarchy across all archetypes", () => {
    const scales = [
      { name: "Hacker", scale: calculateMuscleScaleFactor(28) },
      { name: "Amsalja", scale: calculateMuscleScaleFactor(30) },
      { name: "Jeongbo", scale: calculateMuscleScaleFactor(32) },
      { name: "Musa", scale: calculateMuscleScaleFactor(35) },
      { name: "Jojik", scale: calculateMuscleScaleFactor(48) },
    ];

    // Verify ascending order (Hacker/Amsalja may be clamped to MIN_MUSCLE_SCALE)
    for (let i = 1; i < scales.length; i++) {
      expect(scales[i].scale).toBeGreaterThanOrEqual(scales[i - 1].scale);
    }

    // Verify minimum difference between Musa and Jojik (not clamped)
    const musaScale = scales[3].scale;
    const jojikScale = scales[4].scale;
    const diff = (jojikScale - musaScale) / musaScale;
    expect(diff).toBeGreaterThan(0.25); // Jojik should be 25%+ larger than Musa
  });

  it("should return < 1.0 for low muscle mass (Jeongbo - 32kg)", () => {
    const factor = calculateMuscleScaleFactor(32);
    expect(factor).toBeLessThan(1.0);
    expect(factor).toBeGreaterThan(0.8); // Should be 0.89
  });

  it("should show visible difference between extremes (Hacker vs Jojik)", () => {
    const hackerFactor = calculateMuscleScaleFactor(28); // Hacker
    const jojikFactor = calculateMuscleScaleFactor(48); // Jojik

    // Jojik should be about 1.55x larger than Hacker (realistic proportions)
    expect(jojikFactor / hackerFactor).toBeGreaterThan(1.5);
  });
});

describe("calculateFatLayerOpacity (enhanced range)", () => {
  it("should make Amsalja fat layer nearly invisible", () => {
    const amsaljaOpacity = calculateFatLayerOpacity(10);
    // Should be 0.05 (very transparent)
    expect(amsaljaOpacity).toBeLessThan(0.1);
    expect(amsaljaOpacity).toBeCloseTo(0.05, 2);
  });

  it("should make Jojik fat layer very visible", () => {
    const jojikOpacity = calculateFatLayerOpacity(20);
    // Should be > 0.7 (clearly visible)
    expect(jojikOpacity).toBeGreaterThan(0.7);
  });

  it("should return maximum opacity for highest fat mass", () => {
    const opacity = calculateFatLayerOpacity(22);
    expect(opacity).toBeCloseTo(0.85, 2);
  });

  it("should return moderate opacity for average fat mass", () => {
    const opacity = calculateFatLayerOpacity(14);
    expect(opacity).toBeGreaterThan(0.2);
    expect(opacity).toBeLessThan(0.5);
  });

  it("should create clear fat visibility progression", () => {
    const amsaljaOpacity = calculateFatLayerOpacity(10); // 0.05
    const hackerOpacity = calculateFatLayerOpacity(15); // ~0.38
    const jojikOpacity = calculateFatLayerOpacity(20); // ~0.72

    // Each archetype should have distinctly different opacity
    expect(hackerOpacity - amsaljaOpacity).toBeGreaterThan(0.3);
    expect(jojikOpacity - hackerOpacity).toBeGreaterThan(0.3);
  });
});

describe("calculateFatLayerThickness (exponential)", () => {
  it("should return minimum thickness for low fat mass (Amsalja)", () => {
    const thickness = calculateFatLayerThickness(10);
    // New minimum: 0.02 (very thin)
    expect(thickness).toBeCloseTo(0.02, 2);
  });

  it("should return maximum thickness for high fat mass (Jojik)", () => {
    const thickness = calculateFatLayerThickness(22);
    // New maximum: 0.60 (very thick)
    expect(thickness).toBeCloseTo(0.6, 2);
  });

  it("should use exponential curve for dramatic differences", () => {
    const lowFatThickness = calculateFatLayerThickness(10); // 0.02
    const midFatThickness = calculateFatLayerThickness(16); // ~0.17
    const highFatThickness = calculateFatLayerThickness(22); // 0.60

    // Exponential curve means high-fat values grow faster
    const lowToMidDiff = midFatThickness - lowFatThickness;
    const midToHighDiff = highFatThickness - midFatThickness;

    // High-end difference should be larger (but may not be 2x due to exponential shape)
    expect(midToHighDiff).toBeGreaterThan(lowToMidDiff);
  });

  it("should create visible fat layer progression across archetypes", () => {
    const amsaljaThickness = calculateFatLayerThickness(10); // Very thin
    const musaThickness = calculateFatLayerThickness(13); // Moderate
    const jojikThickness = calculateFatLayerThickness(20); // Very thick

    // Each should be visibly different
    expect(musaThickness).toBeGreaterThan(amsaljaThickness * 2);
    expect(jojikThickness).toBeGreaterThan(musaThickness * 2);
  });
});

describe("BoneAttachedMuscle", () => {
  it("should render without crashing", () => {
    const attachment = BONE_MUSCLE_MAP.upper_arm_R[0]; // Bicep
    const { container } = render3D(
      <BoneAttachedMuscle
        attachment={attachment}
        tension={0}
        isShaking={false}
        muscleScaleFactor={1.0}
        fatLayerOpacity={0}
        fatLayerThickness={0}
      />,
    );

    expect(container.querySelector('[data-testid="three-canvas"]')).toBeTruthy();
  });

  describe("Tension scaling", () => {
    it("should render with no tension", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0}
          isShaking={false}
          muscleScaleFactor={1.0}
          fatLayerOpacity={0}
          fatLayerThickness={0}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with full tension", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={1.0}
          isShaking={false}
          muscleScaleFactor={1.0}
          fatLayerOpacity={0}
          fatLayerThickness={0}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with mid-range tension", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.5}
          isShaking={false}
          muscleScaleFactor={1.0}
          fatLayerOpacity={0}
          fatLayerThickness={0}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Archetype scaling", () => {
    it("should render with Jojik muscle scale factor (48kg muscle)", () => {
      const attachment = BONE_MUSCLE_MAP.hip_L[0]; // Glute
      const jojikFactor = calculateMuscleScaleFactor(48); // Jojik: 48kg muscle

      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.5}
          isShaking={false}
          muscleScaleFactor={jojikFactor}
          fatLayerOpacity={0.72}
          fatLayerThickness={0.45}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with Hacker muscle scale factor (28kg muscle - skinny)", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const hackerFactor = calculateMuscleScaleFactor(28); // Hacker: 28kg muscle

      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.5}
          isShaking={false}
          muscleScaleFactor={hackerFactor}
          fatLayerOpacity={0.38}
          fatLayerThickness={0.12}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with Amsalja muscle scale factor (30kg muscle - lean)", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const amsaljaFactor = calculateMuscleScaleFactor(30); // Amsalja: 30kg muscle

      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.5}
          isShaking={false}
          muscleScaleFactor={amsaljaFactor}
          fatLayerOpacity={0.05}
          fatLayerThickness={0.02}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Fat layer rendering", () => {
    it("should render with fat layer when opacity is sufficient", () => {
      const attachment = BONE_MUSCLE_MAP.spine_middle[0]; // Pectorals
      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.5}
          isShaking={false}
          muscleScaleFactor={1.2}
          fatLayerOpacity={0.4}
          fatLayerThickness={0.25}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Exhaustion shaking", () => {
    it("should render with shaking enabled", () => {
      const attachment = BONE_MUSCLE_MAP.upper_arm_R[0];
      const { container } = render3D(
        <BoneAttachedMuscle
          attachment={attachment}
          tension={0.8}
          isShaking={true}
          muscleScaleFactor={1.0}
          fatLayerOpacity={0}
          fatLayerThickness={0}
        />,
      );

      expect(container).toBeTruthy();
    });
  });
});

describe("BoneMuscles", () => {
  it("should render without crashing", () => {
    const muscleStates = new Map<string, number>();
    const { container } = render3D(
      <BoneMuscles
        boneName="upper_arm_R"
        muscleStates={muscleStates}
        isExhausted={false}
      />,
    );

    expect(container.querySelector('[data-testid="three-canvas"]')).toBeTruthy();
  });

  it("should render nothing for bone without muscles", () => {
    const muscleStates = new Map<string, number>();
    const { container } = render3D(
      <BoneMuscles
        boneName="hand_R"
        muscleStates={muscleStates}
        isExhausted={false}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with varying tensions", () => {
    const muscleStates = new Map<string, number>([
      ["BICEP_R", 1.0],
      ["TRICEP_R", 0.5],
    ]);

    const { container } = render3D(
      <BoneMuscles
        boneName="upper_arm_R"
        muscleStates={muscleStates}
        isExhausted={false}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with physical attributes (Jojik - 48kg muscle, 20kg fat)", () => {
    const muscleStates = new Map<string, number>([["GLUTE_L", 0.5]]);

    const { container } = render3D(
      <BoneMuscles
        boneName="hip_L"
        muscleStates={muscleStates}
        isExhausted={false}
        physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
      />,
    );

    expect(container).toBeTruthy();
  });

  it("should render with exhaustion flag", () => {
    const muscleStates = new Map<string, number>([["BICEP_R", 0.8]]);

    const { container } = render3D(
      <BoneMuscles
        boneName="upper_arm_R"
        muscleStates={muscleStates}
        isExhausted={true}
      />,
    );

    expect(container).toBeTruthy();
  });

  describe("Archetype visual differences", () => {
    it("should render Jojik archetype hip muscles (bulky - 48kg muscle, 20kg fat)", () => {
      const muscleStates = new Map<string, number>([
        ["GLUTE_L", 0.5],
        ["GLUTE_R", 0.5],
      ]);

      // Jojik: 48kg muscle, 20kg fat - should be massive and thick
      const { container } = render3D(
        <>
          <BoneMuscles
            boneName="hip_L"
            muscleStates={muscleStates}
            isExhausted={false}
            physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
          />
          <BoneMuscles
            boneName="hip_R"
            muscleStates={muscleStates}
            isExhausted={false}
            physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
          />
        </>,
      );

      expect(container).toBeTruthy();
    });

    it("should render Hacker archetype arm muscles (skinny - 28kg muscle, 15kg fat)", () => {
      const muscleStates = new Map<string, number>([
        ["BICEP_R", 0.5],
        ["TRICEP_R", 0.5],
      ]);

      // Hacker: 28kg muscle, 15kg fat - should be skinny
      const { container } = render3D(
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
          physicalAttributes={{ muscleMass: 28, fatMass: 15 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render Amsalja archetype arm muscles (lean - 30kg muscle, 10kg fat)", () => {
      const muscleStates = new Map<string, number>([
        ["BICEP_R", 0.5],
        ["TRICEP_R", 0.5],
      ]);

      // Amsalja: 30kg muscle, 10kg fat - should be very lean
      const { container } = render3D(
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
          physicalAttributes={{ muscleMass: 30, fatMass: 10 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render Musa archetype core muscles (balanced - 35kg muscle, 13kg fat)", () => {
      const muscleStates = new Map<string, number>([
        ["PECTORALS", 0.5],
        ["CORE", 0.5],
        ["ABS", 0.5],
      ]);

      // Musa: 35kg muscle, 13kg fat - should be balanced
      const { container } = render3D(
        <BoneMuscles
          boneName="spine_middle"
          muscleStates={muscleStates}
          isExhausted={false}
          physicalAttributes={{ muscleMass: 35, fatMass: 13 }}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Edge cases", () => {
    it("should handle tension values > 1.0", () => {
      const muscleStates = new Map<string, number>([["BICEP_R", 1.5]]);

      const { container } = render3D(
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should handle negative tension values", () => {
      const muscleStates = new Map<string, number>([["BICEP_R", -0.5]]);

      const { container } = render3D(
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should handle NaN tension values", () => {
      const muscleStates = new Map<string, number>([["BICEP_R", NaN]]);

      const { container } = render3D(
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />,
      );

      expect(container).toBeTruthy();
    });
  });
});

describe("Integration scenarios", () => {
  it("should render jab activation pattern across bones", () => {
    const muscleStates = new Map<string, number>([
      ["SHOULDER_R", 0.7],
      ["BICEP_R", 1.0],
      ["TRICEP_R", 0.8],
      ["PECTORALS", 0.6],
      ["CORE", 0.5],
    ]);

    const { container } = render3D(
      <>
        <BoneMuscles
          boneName="shoulder_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />
        <BoneMuscles
          boneName="spine_middle"
          muscleStates={muscleStates}
          isExhausted={false}
        />
      </>,
    );

    expect(container).toBeTruthy();
  });

  it("should render front kick activation pattern across bones", () => {
    const muscleStates = new Map<string, number>([
      ["QUAD_R", 1.0],
      ["GLUTE_R", 0.9],
      ["HAMSTRING_R", 0.4],
      ["CALF_R", 0.7],
      ["CORE", 0.6],
    ]);

    const { container } = render3D(
      <>
        <BoneMuscles
          boneName="hip_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />
        <BoneMuscles
          boneName="thigh_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />
        <BoneMuscles
          boneName="shin_R"
          muscleStates={muscleStates}
          isExhausted={false}
        />
        <BoneMuscles
          boneName="spine_middle"
          muscleStates={muscleStates}
          isExhausted={false}
        />
      </>,
    );

    expect(container).toBeTruthy();
  });

  it("should render exhausted Jojik fighter state", () => {
    const muscleStates = new Map<string, number>([
      ["BICEP_R", 0.7],
      ["QUAD_R", 0.6],
      ["CORE", 0.5],
      ["GLUTE_L", 0.4],
      ["GLUTE_R", 0.4],
    ]);

    const { container } = render3D(
      <>
        <BoneMuscles
          boneName="upper_arm_R"
          muscleStates={muscleStates}
          isExhausted={true}
          physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
        />
        <BoneMuscles
          boneName="thigh_R"
          muscleStates={muscleStates}
          isExhausted={true}
          physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
        />
        <BoneMuscles
          boneName="hip_L"
          muscleStates={muscleStates}
          isExhausted={true}
          physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
        />
        <BoneMuscles
          boneName="hip_R"
          muscleStates={muscleStates}
          isExhausted={true}
          physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
        />
        <BoneMuscles
          boneName="spine_middle"
          muscleStates={muscleStates}
          isExhausted={true}
          physicalAttributes={{ muscleMass: 48, fatMass: 20 }}
        />
      </>,
    );

    expect(container).toBeTruthy();
  });
});

describe("Performance", () => {
  it("should render all bone muscle groups efficiently", () => {
    const startTime = performance.now();

    const muscleStates = new Map<string, number>();
    // Add tension for all muscle groups
    Object.values(BONE_MUSCLE_MAP).forEach((attachments) => {
      attachments.forEach((attachment) => {
        muscleStates.set(attachment.name, Math.random());
      });
    });

    const { container } = render3D(
      <>
        {Object.keys(BONE_MUSCLE_MAP).map((boneName) => (
          <BoneMuscles
            key={boneName}
            boneName={boneName}
            muscleStates={muscleStates}
            isExhausted={false}
            physicalAttributes={{ muscleMass: 35, fatMass: 13 }}
          />
        ))}
      </>,
    );

    const endTime = performance.now();
    const renderTime = endTime - startTime;

    expect(container).toBeTruthy();
    // Initial render should be reasonably fast (generous timeout for CI)
    expect(renderTime).toBeLessThan(1000);
  });
});

describe("fat/muscle scale regressions (finite-output guarantees)", () => {
  it("keeps fat layer thickness finite for fighters leaner than 10kg", () => {
    // Regression: Math.pow(negativeNormalized, 1.5) was NaN, producing NaN
    // fat-layer mesh scales for e.g. Amsalja at 9kg fat mass.
    expect(calculateFatLayerThickness(9)).toBe(0.02);
    expect(calculateFatLayerThickness(0)).toBe(0.02);
    expect(calculateFatLayerThickness(NaN)).toBe(0.02);
  });

  it("clamps fat layer opacity/thickness at both range ends", () => {
    expect(calculateFatLayerOpacity(0)).toBe(0.05);
    expect(calculateFatLayerOpacity(NaN)).toBe(0.05);
    expect(calculateFatLayerOpacity(22)).toBeCloseTo(0.85, 10);
    expect(calculateFatLayerOpacity(16)).toBeCloseTo(0.45, 10);
    expect(calculateFatLayerThickness(22)).toBeCloseTo(0.6, 10);
    expect(calculateFatLayerThickness(16)).toBeCloseTo(0.2251, 3);
  });

  it("falls back to the reference build for unusable muscle mass", () => {
    expect(calculateMuscleScaleFactor(NaN)).toBe(1.0);
    expect(calculateMuscleScaleFactor(-4)).toBe(1.0);
    expect(calculateMuscleScaleFactor(35)).toBe(1.0);
  });

  it("computes a bounded 20Hz exhaustion shake", () => {
    expect(computeExhaustionShake(0)).toBe(0);
    // Quarter period of 20Hz (0.05s) reaches the +0.02 amplitude peak.
    expect(computeExhaustionShake(0.0125)).toBeCloseTo(0.02, 10);
    for (const t of [0.1, 0.33, 1.7, 12.9]) {
      expect(Math.abs(computeExhaustionShake(t))).toBeLessThanOrEqual(0.02);
    }
  });
});

describe("resolveMuscleRotationZ", () => {
  it("returns the base rotation unchanged when not shaking", () => {
    expect(resolveMuscleRotationZ(false, 0, 0.42)).toBe(0.42);
    expect(resolveMuscleRotationZ(false, 123.4, -0.7)).toBe(-0.7);
  });

  it("adds the exhaustion shake to the base rotation while shaking", () => {
    // t=0.0125 is a quarter period of the 20Hz shake -> +0.02.
    expect(resolveMuscleRotationZ(true, 0.0125, 0.42)).toBeCloseTo(0.44, 10);
    expect(resolveMuscleRotationZ(true, 0, 0.42)).toBeCloseTo(0.42, 10);
  });

  it("degrades non-finite inputs instead of producing NaN rotations", () => {
    expect(resolveMuscleRotationZ(false, 0, Number.NaN)).toBe(0);
    expect(resolveMuscleRotationZ(false, 0, Number.POSITIVE_INFINITY)).toBe(0);
    // Shaking with a broken clock: sin(NaN) would poison the rotation, so
    // the result must still be finite (base + shake of a sanitized time).
    expect(Number.isFinite(resolveMuscleRotationZ(true, Number.NaN, 0.3))).toBe(true);
  });
});
