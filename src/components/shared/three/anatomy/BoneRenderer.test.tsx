/**
 * Tests for BoneRenderer component with physical attributes
 *
 * Validates bone thickness scaling based on physical attributes
 * and ensures proper integration with skeletal rig rendering.
 *
 * @module components/three/BoneRenderer.test
 * @category Tests
 * @korean 뼈렌더러컴포넌트테스트
 */

import { Canvas } from "@react-three/fiber";
import { act, render } from "@testing-library/react";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";
import React, { Suspense } from "react";
import * as THREE from "three";
import { vi, describe, expect, it } from "vitest";
import { createHumanoidRig } from "../../../../systems/animation";
import { KOREAN_COLORS } from "../../../../types/constants";
import { FacialExpression } from "../../../../types/facial";
import { BoneRenderer, computeBoneCapsuleTransform } from "./BoneRenderer";
import { calculateBoneThickness } from "../../../../constants/bodyRenderingConstants";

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

describe("BoneRenderer", () => {
  const testRig = createHumanoidRig();

  describe("Basic rendering", () => {
    it("should render without crashing", () => {
      const { container } = render3D(<BoneRenderer rig={testRig} />);

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render with custom color", () => {
      const { container } = render3D(
        <BoneRenderer rig={testRig} color={KOREAN_COLORS.PRIMARY_CYAN} />,
      );

      expect(container).toBeTruthy();
    });

    it("should not render when showBones is false", () => {
      const { container } = render3D(
        <BoneRenderer rig={testRig} showBones={false} />,
      );

      // Component should render canvas but not bones
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render in debug mode", () => {
      const { container } = render3D(
        <BoneRenderer rig={testRig} renderMode="debug" />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Bone thickness scaling with physical attributes", () => {
    it("should render without physical attributes (backward compatibility)", () => {
      const { container } = render3D(<BoneRenderer rig={testRig} />);

      expect(container).toBeTruthy();
    });

    it("should render with high muscle mass (Jojik archetype)", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 42, fatMass: 18 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with low muscle mass (Amsalja archetype)", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 32, fatMass: 9 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with average muscle mass (Musa archetype)", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 38, fatMass: 12 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with below average muscle mass (Hacker archetype)", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 34, fatMass: 14 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with fit operative build (Jeongbo archetype)", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 36, fatMass: 11 }}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Bone thickness calculation validation", () => {
    // Expectations are the production calculateBoneThickness values
    // (sqrt contributions, 1.5x amplification, clamped to [0.75, 1.3]).
    // This suite previously re-derived the formula locally without the
    // amplification/clamp, so it passed regardless of production behavior.
    it.each([
      ["Amsalja (32kg muscle, 9kg fat)", 32, 9, 0.894],
      ["Musa (38kg muscle, 12kg fat)", 38, 12, 1.044],
      ["Jeongbo (36kg muscle, 11kg fat)", 36, 11, 0.996],
      ["Hacker (34kg muscle, 14kg fat)", 34, 14, 1.021],
      ["Jojik (42kg muscle, 18kg fat)", 42, 18, 1.201],
      ["reference (35kg muscle, 12kg fat)", 35, 12, 1.0],
    ])("should calculate ~%s thickness", (_label, muscleMass, fatMass, expected) => {
      expect(calculateBoneThickness(muscleMass as number, fatMass as number)).toBeCloseTo(
        expected as number,
        3,
      );
    });

    it("clamps extreme builds and survives unusable input", () => {
      expect(calculateBoneThickness(200, 200)).toBe(1.3);
      expect(calculateBoneThickness(1, 0.5)).toBe(0.75);
      expect(calculateBoneThickness(NaN, -5)).toBeCloseTo(1.0, 10);
    });
  });

  
  describe("Integration with facial features", () => {
    it("should render with facial expressions enabled", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          enableFacialExpressions={true}
          facialExpression={FacialExpression.NEUTRAL}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should render with eye tracking enabled", () => {
      const { container } = render3D(
        <BoneRenderer rig={testRig} enableEyeTracking={true} />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Performance considerations", () => {
    it("should render efficiently with physical attributes", () => {
      const startTime = performance.now();

      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 38, fatMass: 12 }}
        />,
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      expect(container).toBeTruthy();
      // Rendering should be reasonably fast (generous timeout for CI)
      expect(renderTime).toBeLessThan(1000);
    });
  });

  describe("Edge cases", () => {
    it("should handle very low muscle mass", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 25, fatMass: 8 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should handle very high muscle mass", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 50, fatMass: 22 }}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("should handle extreme fat variations", () => {
      const { container } = render3D(
        <BoneRenderer
          rig={testRig}
          physicalAttributes={{ muscleMass: 35, fatMass: 25 }}
        />,
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Bone orientation correctness (computeBoneCapsuleTransform)", () => {
    it("flips the capsule 180 degrees for downward-pointing leg bones", () => {
      const thigh = testRig.bones.get("thigh_L");
      expect(thigh).toBeDefined();
      if (!thigh) return;

      const { rotation, offset } = computeBoneCapsuleTransform(thigh);
      expect(Math.abs(rotation.z)).toBeCloseTo(Math.PI, 2);
      // Offset is -direction * length/2: for a downward child (+Y here,
      // opposite the flipped capsule axis) the mesh sits above the joint.
      expect(offset.y).toBeCloseTo(thigh.length / 2, 5);
      expect(offset.x).toBeCloseTo(0, 5);
    });

    it("rotates ~90 degrees for horizontal arm bones", () => {
      const upperArm = testRig.bones.get("upper_arm_L");
      expect(upperArm).toBeDefined();
      if (!upperArm) return;

      const { rotation, offset } = computeBoneCapsuleTransform(upperArm);
      expect(Math.abs(rotation.z)).toBeCloseTo(Math.PI / 2, 2);
      expect(offset.x).toBeCloseTo(upperArm.length / 2, 5);
    });

    it("keeps the default orientation for upward-pointing spine bones", () => {
      const spine = testRig.bones.get("spine_lower");
      expect(spine).toBeDefined();
      if (!spine) return;

      const { rotation } = computeBoneCapsuleTransform(spine);
      expect(Math.abs(rotation.x)).toBeLessThan(0.01);
      expect(Math.abs(rotation.y)).toBeLessThan(0.01);
      expect(Math.abs(rotation.z)).toBeLessThan(0.01);
    });

    it("uses the default half-length offset for the root bone (no parent)", () => {
      const root = testRig.root;
      const { rotation, offset } = computeBoneCapsuleTransform(root);
      expect(rotation.x).toBe(0);
      expect(rotation.y).toBe(0);
      expect(rotation.z).toBe(0);
      expect(offset.y).toBeCloseTo(-root.length / 2, 5);
    });

    it("falls back to the default offset for a parented bone at the origin", () => {
      const { rotation, offset } = computeBoneCapsuleTransform({
        length: 0.4,
        parent: {},
        position: { x: 0, y: 0, z: 0 },
      });
      expect(rotation.x).toBe(0);
      expect(offset.y).toBeCloseTo(-0.2, 5);
    });
  });
});

describe("BoneRenderer frame sync", () => {
  it("copies each bone's rotation and position onto its group every frame", () => {
    resetFrameCallbacks();
    try {
      const rig = createHumanoidRig();
      const { container } = render3D(<BoneRenderer rig={rig} />);

      // Stub the R3F object surface (rotation/position .set) on every bone
      // group host element, then drive one frame.
      const setRotation = vi.fn();
      const setPosition = vi.fn();
      const groups = container.querySelectorAll("group");
      expect(groups.length).toBeGreaterThan(0);
      groups.forEach((el) => {
        (el as unknown as THREE.Group).rotation = {
          set: setRotation,
        } as unknown as THREE.Euler;
        (el as unknown as THREE.Group).position = {
          set: setPosition,
        } as unknown as THREE.Vector3;
      });

      act(() => runFrames(1 / 60, 1));

      expect(setRotation).toHaveBeenCalled();
      expect(setPosition).toHaveBeenCalled();
      for (const call of setRotation.mock.calls) {
        expect(call.every((v) => Number.isFinite(v))).toBe(true);
      }
      for (const call of setPosition.mock.calls) {
        expect(call.every((v) => Number.isFinite(v))).toBe(true);
      }
    } finally {
      resetFrameCallbacks();
    }
  });
});
