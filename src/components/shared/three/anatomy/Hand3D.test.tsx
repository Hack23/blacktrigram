/**
 * Unit tests for Hand3D component
 * 
 * Tests 3D hand rendering with finger geometry, LOD system,
 * and vital point highlighting.
 * 
 * @module components/three/Hand3D.test
 * @category Tests
 * @korean 손3D테스트
 */

import { vi, describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import Hand3D, { getHandLODConfig, sanitizeFingerCurl, sanitizeHandScale } from "./Hand3D";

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

describe("Hand3D Component", () => {
  describe("Rendering", () => {
    it("should render without crashing", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render left hand with correct testid", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="left"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      // Check that canvas exists (basic Three.js rendering test)
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render right hand", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Hand Poses", () => {
    it("should render fist pose", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.8, index: 1.0, middle: 1.0, ring: 1.0, pinky: 1.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render knife-hand pose", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.5, index: 0.0, middle: 0.0, ring: 0.0, pinky: 0.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, -Math.PI / 2)}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render spear-hand pose", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.0, index: 0.0, middle: 0.0, ring: 0.0, pinky: 0.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render palm-heel pose", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.3, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(-0.3, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render grappling pose", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.6, index: 0.6, middle: 0.6, ring: 0.6, pinky: 0.6 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("LOD System", () => {
    it("should render high detail at close distance (<5 units)", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={3}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      // At close distance, fingers should be rendered
      expect(container).toBeTruthy();
    });

    it("should render medium detail at mid distance (5-15 units)", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render low detail at far distance (>15 units)", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={20}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      // At far distance, should render simplified geometry
      expect(container).toBeTruthy();
    });
  });

  describe("Highlighting", () => {
    it("should render with knuckles highlight", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.8, index: 1.0, middle: 1.0, ring: 1.0, pinky: 1.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, 0)}
          isHighlighted={true}
          highlightMode="knuckles"
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render with palm highlight", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.3, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(-0.3, 0, 0)}
          isHighlighted={true}
          highlightMode="palm"
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render with knife edge highlight", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.5, index: 0.0, middle: 0.0, ring: 0.0, pinky: 0.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, -Math.PI / 2)}
          isHighlighted={true}
          highlightMode="knife_edge"
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render with fingertips highlight", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.0, index: 0.0, middle: 0.0, ring: 0.0, pinky: 0.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0, 0, 0)}
          isHighlighted={true}
          highlightMode="fingertips"
        />
      );

      expect(container).toBeTruthy();
    });

    it("should render without highlighting by default", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  describe("Custom Properties", () => {
    it("should accept custom skin color", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
          skinColor={0xff6b6b}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should accept custom scale", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 }}
          distanceFromCamera={10}
          wristRotation={new THREE.Euler(0, 0, 0)}
          scale={1.5}
        />
      );

      expect(container).toBeTruthy();
    });

    it("should apply wrist rotation", () => {
      const { container } = renderInCanvas(
        <Hand3D
          side="right"
          fingerCurl={{ thumb: 0.5, index: 0.0, middle: 0.0, ring: 0.0, pinky: 0.0 }}
          distanceFromCamera={5}
          wristRotation={new THREE.Euler(0.5, 0.3, -Math.PI / 2)}
        />
      );

      expect(container).toBeTruthy();
    });
  });
});

describe("Hand3D LOD and input sanitization", () => {
  const baseProps = {
    side: "right" as const,
    fingerCurl: { thumb: 0.2, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.2 },
    wristRotation: new THREE.Euler(0, 0, 0),
  };

  it("selects LOD bands at the documented distance thresholds", () => {
    expect(getHandLODConfig(4.9)).toMatchObject({ detailLevel: "high", fingerSegments: 4, renderFingers: true });
    expect(getHandLODConfig(5)).toMatchObject({ detailLevel: "medium", fingerSegments: 3, renderFingers: true });
    expect(getHandLODConfig(14.9)).toMatchObject({ detailLevel: "medium" });
    expect(getHandLODConfig(15)).toMatchObject({ detailLevel: "low", fingerSegments: 0, renderFingers: false });
    // Uninitialized distance degrades to the coarse LOD, not close-up fingers.
    expect(getHandLODConfig(NaN)).toMatchObject({ detailLevel: "low", renderFingers: false });
  });

  it("clamps finger curl to [0, 1] and rejects non-finite values", () => {
    expect(sanitizeFingerCurl(undefined)).toBe(0);
    expect(sanitizeFingerCurl(NaN)).toBe(0);
    expect(sanitizeFingerCurl(-0.5)).toBe(0);
    expect(sanitizeFingerCurl(1.7)).toBe(1);
    expect(sanitizeFingerCurl(0.4)).toBe(0.4);
  });

  it("falls back to unit scale for unusable scale multipliers", () => {
    expect(sanitizeHandScale(1)).toBe(1);
    expect(sanitizeHandScale(1.5)).toBe(1.5);
    expect(sanitizeHandScale(0)).toBe(1);
    expect(sanitizeHandScale(-2)).toBe(1);
    expect(sanitizeHandScale(NaN)).toBe(1);
  });

  it("renders more finger geometry at high LOD than at low LOD", () => {
    const high = renderInCanvas(<Hand3D {...baseProps} distanceFromCamera={3} />);
    const highMeshes = high.container.querySelectorAll("mesh").length;
    high.unmount();
    const low = renderInCanvas(<Hand3D {...baseProps} distanceFromCamera={30} />);
    const lowMeshes = low.container.querySelectorAll("mesh").length;
    expect(highMeshes).toBeGreaterThan(lowMeshes);
    expect(low.container.querySelectorAll('[name="hand-simple-right"]').length).toBeGreaterThan(0);
  });

  it("renders every highlight mode and survives NaN scale/curl", () => {
    for (const highlightMode of ["knuckles", "palm", "knife_edge", "fingertips"] as const) {
      const { container, unmount } = renderInCanvas(
        <Hand3D
          {...baseProps}
          distanceFromCamera={3}
          isHighlighted
          highlightMode={highlightMode}
          scale={NaN}
          fingerCurl={{ thumb: NaN, index: 2, middle: -1, ring: 0.5, pinky: 0.5 }}
        />,
      );
      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
      unmount();
    }
  });
});
