/**
 * Unit tests for TrainingDummy3D component
 */

import { Canvas } from "@react-three/fiber";
import { render } from "@testing-library/react";
import { Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import TrainingDummy3D, {
  getVitalPointPosition,
} from "./TrainingDummy3D";
import {
  KOREAN_VITAL_POINTS,
  getVitalPointById,
} from "../../../../systems/vitalpoint/KoreanVitalPoints";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
} from "../../../../data/archetypePhysicalAttributes";
import { PlayerArchetype } from "../../../../types/common";

/** Musa total height in meters (180 cm) */
const MUSA_TOTAL_HEIGHT = 1.8;

// Mock React Three Fiber hooks
vi.mock("@react-three/fiber", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@react-three/fiber")>();
  return {
    ...actual,
    useFrame: vi.fn(),
  };
});

// Helper to render R3F components within Canvas
const renderWithCanvas = (component: React.ReactElement) => {
  return render(
    <Canvas>
      <Suspense fallback={null}>{component}</Suspense>
    </Canvas>,
  );
};

describe("TrainingDummy3D", () => {
  const defaultProps = {
    position: [0, 0, 0] as [number, number, number],
    selectedVitalPoint: null,
    isTraining: false,
  };

  it("should render without crashing", () => {
    const { container } = renderWithCanvas(
      <TrainingDummy3D {...defaultProps} />,
    );
    expect(container).toBeTruthy();
  });

  it("should render with selected vital point", () => {
    const { container } = renderWithCanvas(
      <TrainingDummy3D {...defaultProps} selectedVitalPoint="baihui" />,
    );
    expect(container).toBeTruthy();
  });

  it("should render when training is active", () => {
    const { container } = renderWithCanvas(
      <TrainingDummy3D {...defaultProps} isTraining={true} />,
    );
    expect(container).toBeTruthy();
  });

  it("should render at custom position", () => {
    const { container } = renderWithCanvas(
      <TrainingDummy3D {...defaultProps} position={[5, 0, 3]} />,
    );
    expect(container).toBeTruthy();
  });

  it("should render with an explicit archetype", () => {
    const { container } = renderWithCanvas(
      <TrainingDummy3D
        {...defaultProps}
        archetype={PlayerArchetype.AMSALJA}
      />,
    );
    expect(container).toBeTruthy();
  });
});

describe("getVitalPointPosition", () => {
  it("should place the crown at the fighter's head top", () => {
    const crown = getVitalPointById("head_crown");
    expect(crown).toBeDefined();
    const [, y] = getVitalPointPosition(crown!, PlayerArchetype.MUSA);
    expect(y).toBeCloseTo(MUSA_TOTAL_HEIGHT, 5);
  });

  it("should place the feet at ground level", () => {
    const foot = getVitalPointById("leg_left_foot");
    expect(foot).toBeDefined();
    const [, y] = getVitalPointPosition(foot!, PlayerArchetype.MUSA);
    expect(y).toBeCloseTo(0, 5);
  });

  it("should keep every vital point above ground", () => {
    for (const point of KOREAN_VITAL_POINTS) {
      const [, y] = getVitalPointPosition(point, PlayerArchetype.MUSA);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it("should align with the archetype's physical build (height)", () => {
    const crown = getVitalPointById("head_crown")!;
    const tall = getVitalPointPosition(crown, PlayerArchetype.AMSALJA);
    const short = getVitalPointPosition(crown, PlayerArchetype.HACKER);
    expect(tall[1]).toBeGreaterThan(short[1]);
    expect(tall[1]).toBeCloseTo(AMSALJA_PHYSICAL.totalHeight / 100, 5);
    expect(short[1]).toBeCloseTo(HACKER_PHYSICAL.totalHeight / 100, 5);
  });

  it("should align with the archetype's shoulder width (lateral spread)", () => {
    const hand = getVitalPointById("arm_right_hand")!;
    const wide = getVitalPointPosition(hand, PlayerArchetype.JOJIK_POKRYEOKBAE);
    const narrow = getVitalPointPosition(hand, PlayerArchetype.HACKER);
    expect(wide[0]).toBeGreaterThan(narrow[0]);
  });

  it("should place back points behind the body center", () => {
    const spine = getVitalPointById("torso_spine_mid")!;
    const [x, , z] = getVitalPointPosition(spine, PlayerArchetype.MUSA);
    expect(z).toBeLessThan(0);
    // Anatomical mapping: the spine is a centerline point (x ≈ 0), placed
    // behind the body center (z < 0) by the back-surface depth offset.
    expect(Math.abs(x)).toBeLessThan(0.02);
  });
});
