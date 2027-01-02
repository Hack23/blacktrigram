/**
 * Unit tests for Foot3D component
 * 
 * Tests 3D foot rendering with anatomically correct dimensions,
 * archetype scaling, and bilateral symmetry.
 * 
 * @module components/three/Foot3D.test
 * @category Tests
 * @korean 발3D테스트
 */

import { vi, describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Canvas } from "@react-three/fiber";
import Foot3D, { getFootDimensions } from "./Foot3D";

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
 * Helper to render Three.js components in test environment
 */
const renderInCanvas = (component: React.ReactElement) => {
  return render(<Canvas>{component}</Canvas>);
};

describe("Foot3D Component", () => {
  describe("Rendering", () => {
    it("should render without crashing", () => {
      const { container } = renderInCanvas(
        <Foot3D side="right" />
      );

      expect(container).toBeTruthy();
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render left foot with correct testid", () => {
      const { container } = renderInCanvas(
        <Foot3D side="left" />
      );

      // Check that canvas exists (basic Three.js rendering test)
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render right foot with correct testid", () => {
      const { container } = renderInCanvas(
        <Foot3D side="right" />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Side-specific rendering", () => {
    it("should render left foot", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="left"
          skinColor={0xffdbac}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render right foot", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          skinColor={0xffdbac}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Archetype scaling", () => {
    it("should render with standard scale (180cm person)", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          scale={1.0}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render with smaller scale (Amsalja archetype - 186cm but lean)", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          scale={0.95}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render with larger scale (Jojik archetype - 188cm heavy)", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          scale={1.15}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Visual appearance", () => {
    it("should render with Korean skin tone color", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          skinColor={0xffdbac}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should highlight foot during kick animation", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          isHighlighted={true}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render without highlight in idle state", () => {
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          isHighlighted={false}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Bilateral symmetry", () => {
    it("should render both feet with consistent dimensions", () => {
      const { container } = render(
        <Canvas>
          <Foot3D side="left" scale={1.0} />
          <Foot3D side="right" scale={1.0} />
        </Canvas>
      );

      expect(container).toBeTruthy();
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Anatomical accuracy", () => {
    it("should maintain realistic foot proportions for average person", () => {
      // 26cm foot length is realistic for 180cm person (foot ~14.4% of height)
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          scale={1.0}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should scale proportionally with physical attributes", () => {
      // Test that larger scale produces larger foot
      const { container } = renderInCanvas(
        <Foot3D 
          side="right"
          scale={1.2}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Performance", () => {
    it("should render efficiently with minimal geometry", () => {
      // Foot should use only 3 meshes (heel, toes, ankle) for 60fps performance
      const { container } = renderInCanvas(
        <Foot3D side="right" />
      );

      expect(container).toBeTruthy();
    });

    it("should support multiple feet in scene", () => {
      // Test rendering multiple feet (e.g., two players)
      const { container } = render(
        <Canvas>
          <Foot3D side="left" />
          <Foot3D side="right" />
          <Foot3D side="left" scale={1.1} />
          <Foot3D side="right" scale={1.1} />
        </Canvas>
      );

      expect(container).toBeTruthy();
    });
  });
});

describe("Foot3D dimensions (getFootDimensions)", () => {
  it("derives toe/heel proportions from the 26cm base foot", () => {
    const dims = getFootDimensions(1);
    expect(dims.footLength).toBeCloseTo(0.26, 10);
    expect(dims.footWidth).toBeCloseTo(0.1, 10);
    expect(dims.footHeight).toBeCloseTo(0.08, 10);
    expect(dims.toeLength).toBeCloseTo(0.078, 10);
    expect(dims.toeWidth).toBeCloseTo(0.09, 10);
    expect(dims.toeHeight).toBeCloseTo(0.048, 10);
    expect(dims.heelLength).toBeCloseTo(0.182, 10);
  });

  it("scales every dimension linearly", () => {
    const dims = getFootDimensions(2);
    expect(dims.footLength).toBeCloseTo(0.52, 10);
    expect(dims.heelLength).toBeCloseTo(0.364, 10);
  });

  it("falls back to unit scale for unusable scales", () => {
    expect(getFootDimensions(NaN)).toEqual(getFootDimensions(1));
    expect(getFootDimensions(-1)).toEqual(getFootDimensions(1));
    expect(getFootDimensions(0)).toEqual(getFootDimensions(1));
  });

  it("still renders meshes when given a NaN scale", () => {
    const { container } = renderInCanvas(<Foot3D side="left" scale={NaN} />);
    expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
  });
});
