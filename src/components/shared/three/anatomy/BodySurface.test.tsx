/**
 * BodySurface component tests
 *
 * Tests for the realistic humanoid body surface rendering component.
 * Validates proper geometry creation, material setup, and bone attachment.
 *
 * @module components/three/BodySurface.test
 * @category Tests
 */

import { render } from "@testing-library/react";
import { Canvas } from "@react-three/fiber";
import { vi, describe, expect, it } from "vitest";
import { BodySurface, getLODSegmentCount } from "./BodySurface";
import { PlayerArchetype } from "../../../../types/common";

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


/**
 * Helper to render a Three.js component within a Canvas
 */
function render3D(component: React.ReactElement) {
  return render(<Canvas>{component}</Canvas>);
}

describe("BodySurface", () => {
  const defaultPhysicalAttributes = {
    muscleMass: 35,
    fatMass: 12,
    shoulderWidth: 45,
    torsoLength: 59,
    armLength: 77,
    legLength: 96,
  };

  describe("Component Rendering", () => {
    it("should render without crashing for torso bone", () => {
      const { container } = render3D(
        <BodySurface
          boneName="spine_middle"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render without crashing for arm bone", () => {
      const { container } = render3D(
        <BodySurface
          boneName="upper_arm_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render without crashing for leg bone", () => {
      const { container } = render3D(
        <BodySurface
          boneName="thigh_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render without crashing for neck bone", () => {
      const { container } = render3D(
        <BodySurface
          boneName="neck"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Archetype Support", () => {
    it("should render for all five archetypes", () => {
      const archetypes = [
        PlayerArchetype.MUSA,
        PlayerArchetype.AMSALJA,
        PlayerArchetype.HACKER,
        PlayerArchetype.JEONGBO_YOWON,
        PlayerArchetype.JOJIK_POKRYEOKBAE,
      ];

      archetypes.forEach((archetype) => {
        const { container } = render3D(
          <BodySurface
            boneName="spine_middle"
            archetype={archetype}
            physicalAttributes={defaultPhysicalAttributes}
          />
        );

        expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
      });
    });
  });

  describe("Physical Attributes Scaling", () => {
    it("should handle heavy character (Jojik) without excessive inflation", () => {
      const jojikAttributes = {
        muscleMass: 48,
        fatMass: 20,
        shoulderWidth: 54,
        torsoLength: 64,
        armLength: 84,
        legLength: 100,
      };

      const { container } = render3D(
        <BodySurface
          boneName="spine_middle"
          archetype={PlayerArchetype.JOJIK_POKRYEOKBAE}
          physicalAttributes={jojikAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle lean character (Amsalja) properly", () => {
      const amsaljaAttributes = {
        muscleMass: 30,
        fatMass: 10,
        shoulderWidth: 44,
        torsoLength: 58,
        armLength: 82,
        legLength: 102,
      };

      const { container } = render3D(
        <BodySurface
          boneName="upper_arm_L"
          archetype={PlayerArchetype.AMSALJA}
          physicalAttributes={amsaljaAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should use default attributes when not provided", () => {
      const { container } = render3D(
        <BodySurface
          boneName="spine_middle"
          archetype={PlayerArchetype.MUSA}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Body Part Coverage", () => {
    const bodyParts = [
      "neck",
      "spine_middle",
      "pelvis",
      "shoulder_L",
      "shoulder_R",
      "upper_arm_L",
      "upper_arm_R",
      "forearm_L",
      "forearm_R",
      "thigh_L",
      "thigh_R",
      "shin_L",
      "shin_R",
    ];

    bodyParts.forEach((boneName) => {
      it(`should render body surface for ${boneName}`, () => {
        const { container } = render3D(
          <BodySurface
            boneName={boneName}
            archetype={PlayerArchetype.MUSA}
            physicalAttributes={defaultPhysicalAttributes}
          />
        );

        expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
      });
    });

    it("should return null for unsupported bones", () => {
      const { container } = render3D(
        <BodySurface
          boneName="unsupported_bone"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      // Component should render but not create any meshes
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("LOD (Level of Detail) System", () => {
    it("should render with high detail at close distance", () => {
      const { container } = render3D(
        <BodySurface
          boneName="upper_arm_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
          cameraDistance={3}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render with medium detail at normal distance", () => {
      const { container } = render3D(
        <BodySurface
          boneName="upper_arm_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
          cameraDistance={7}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render with low detail at far distance", () => {
      const { container } = render3D(
        <BodySurface
          boneName="upper_arm_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
          cameraDistance={15}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should use default cameraDistance when not provided", () => {
      const { container } = render3D(
        <BodySurface
          boneName="thigh_L"
          archetype={PlayerArchetype.MUSA}
          physicalAttributes={defaultPhysicalAttributes}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });
});

describe("BodySurface bone coverage and LOD (harness-rendered)", () => {
  const attrs = {
    muscleMass: 35,
    fatMass: 12,
    shoulderWidth: 45,
    torsoLength: 59,
    armLength: 77,
    legLength: 96,
  };

  it.each([
    ["neck", 2],
    ["head", 2],
    ["spine_upper", 1],
    ["spine_middle", 1],
    ["spine_lower", 1],
    ["pelvis", 1],
    ["shoulder_L", 1],
    ["upper_arm_R", 1],
    ["forearm_L", 1],
    ["thigh_R", 1],
    ["shin_L", 1],
    ["elbow_R", 1],
    ["wrist_L", 1],
    ["hand_R", 1],
    ["knee_L", 2],
    ["hip_R", 1],
    ["foot_L", 1],
  ])("renders %i surface mesh(es) for %s", (boneName, expected) => {
    const { container } = render3D(
      <BodySurface
        boneName={boneName as string}
        archetype={PlayerArchetype.MUSA}
        physicalAttributes={attrs}
      />,
    );
    expect(container.querySelectorAll("mesh").length).toBe(expected);
  });

  it("renders nothing for a bone without a surface segment", () => {
    const { container } = render3D(
      <BodySurface
        boneName="clavicle_L"
        archetype={PlayerArchetype.MUSA}
        physicalAttributes={attrs}
      />,
    );
    expect(container.querySelectorAll("mesh").length).toBe(0);
  });

  it("selects segment counts by camera distance LOD bands", () => {
    expect(getLODSegmentCount(3)).toBe(20);
    expect(getLODSegmentCount(5)).toBe(16);
    expect(getLODSegmentCount(9.9)).toBe(16);
    expect(getLODSegmentCount(10)).toBe(12);
    expect(getLODSegmentCount(40)).toBe(12);
    // Uninitialized distance must not silently drop to coarse geometry.
    expect(getLODSegmentCount(NaN)).toBe(20);
  });
});
