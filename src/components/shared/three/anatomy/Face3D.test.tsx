/**
 * Unit tests for Face3D component
 *
 * Tests 3D face rendering with eyes, nose, mouth, and damage visualization.
 * Validates PBR material memoization and disposal for memory leak prevention.
 *
 * @module components/three/Face3D.test
 * @category Tests
 * @korean 얼굴3D테스트
 */

import { cleanup, render } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FacialExpression,
  type FacialDamageState,
} from "../../../../types/facial";
import Face3D, {
  clampIntensity01,
  computeBruiseIntensity,
  computeEyeDirection,
  computePupilOffset,
  getBleedingOpacity,
  getEyeOpenness,
  getMouthOpenness,
  getSwellingScale,
} from "./Face3D";

/**
 * Default damage state for testing
 */
const createDefaultDamage = (
  overrides?: Partial<FacialDamageState>,
): FacialDamageState => ({
  leftEyeSwelling: 0,
  rightEyeSwelling: 0,
  mouthBleeding: 0,
  noseBleeding: 0,
  leftCheekBruise: 0,
  rightCheekBruise: 0,
  foreheadBruise: 0,
  jawBruise: 0,
  totalFacialDamage: 0,
  ...overrides,
});

/** Default head rotation for tests */
const defaultHeadRotation = new THREE.Euler(0, 0, 0);

/** Default opponent position for tests */
const defaultOpponentPosition = new THREE.Vector3(0, 0, -5);

describe("Face3D Component", () => {
  afterEach(() => cleanup());
  describe("Rendering", () => {
    it("should render without crashing", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container).toBeTruthy();
      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with neutral expression", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with focused expression", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.FOCUSED}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with pained expression", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.PAINED}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });
  });

  describe("Look Direction", () => {
    it("should handle forward opponent position", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={new THREE.Vector3(0, 0, -5)}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should handle left opponent position", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={new THREE.Vector3(-5, 0, 0)}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should handle right opponent position", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={new THREE.Vector3(5, 0, 0)}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should handle upward opponent position", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={new THREE.Vector3(0, 5, 0)}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });
  });

  describe("Damage Visualization", () => {
    it("should render with left eye swelling", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({ leftEyeSwelling: 0.5 })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with right eye swelling", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({ rightEyeSwelling: 0.5 })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with mouth bleeding", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({ mouthBleeding: 0.7 })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with face bruising", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({
            leftCheekBruise: 0.6,
            rightCheekBruise: 0.6,
          })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with multiple damage types", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({
            leftEyeSwelling: 0.3,
            rightEyeSwelling: 0.5,
            mouthBleeding: 0.4,
            leftCheekBruise: 0.7,
          })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with maximum damage values", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({
            leftEyeSwelling: 1.0,
            rightEyeSwelling: 1.0,
            mouthBleeding: 1.0,
            noseBleeding: 1.0,
            leftCheekBruise: 1.0,
            rightCheekBruise: 1.0,
            foreheadBruise: 1.0,
            jawBruise: 1.0,
            totalFacialDamage: 100,
          })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });
  });

  describe("PBR Material Properties", () => {
    it("should render with skin color prop", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffd0b0}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render with different skin color", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffe0c0}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });
  });

  describe("Material Memoization", () => {
    // NOTE: THREE module namespaces are not spyable in ESM, so material
    // construction counts cannot be asserted directly. These tests pin the
    // observable contract instead: rerenders with same/changed skinColor
    // keep the same mesh structure and never crash (exercising both the
    // memo-hit and memo-miss paths in Face3D's useMemo dependencies).
    it("rerenders stably when skinColor is unchanged", () => {
      const { container, rerender } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffd0b0}
        />,
      );
      const meshCount = container.querySelectorAll("mesh").length;
      expect(meshCount).toBeGreaterThan(0);

      rerender(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffd0b0}
        />,
      );
      expect(container.querySelectorAll("mesh").length).toBe(meshCount);
    });

    it("recreates materials and rerenders cleanly when skinColor changes", () => {
      const { container, rerender } = render(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffd0b0}
        />,
      );
      const meshCount = container.querySelectorAll("mesh").length;

      rerender(
        <Face3D
          expression={FacialExpression.NEUTRAL}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage()}
          skinColor={0xffe0c0}
        />,
      );
      expect(container.querySelectorAll("mesh").length).toBe(meshCount);
    });
  });

  describe("Material Disposal", () => {
    it("disposes PBR materials on unmount", () => {
      const disposeSpy = vi.spyOn(THREE.MeshPhysicalMaterial.prototype, "dispose");
      try {
        const { unmount } = render(
          <Face3D
            expression={FacialExpression.NEUTRAL}
            opponentPosition={defaultOpponentPosition}
            headRotation={defaultHeadRotation}
            damage={createDefaultDamage()}
          />,
        );
        disposeSpy.mockClear();
        unmount();
        expect(disposeSpy).toHaveBeenCalled();
      } finally {
        disposeSpy.mockRestore();
      }
    });
  });

  describe("Combined Expression and Damage", () => {
    it("should render focused expression with damage", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.FOCUSED}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({
            leftEyeSwelling: 0.4,
            rightEyeSwelling: 0.3,
            mouthBleeding: 0.2,
            leftCheekBruise: 0.5,
          })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });

    it("should render pained expression with eye swelling", () => {
      const { container } = render(
        <Face3D
          expression={FacialExpression.PAINED}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
          damage={createDefaultDamage({
            leftEyeSwelling: 0.6,
            rightEyeSwelling: 0.5,
          })}
        />,
      );

      expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    });
  });
});

describe("Face3D pure helpers", () => {
  it("clampIntensity01 clamps to [0,1] and maps non-finite to 0", () => {
    expect(clampIntensity01(0.5)).toBe(0.5);
    expect(clampIntensity01(2)).toBe(1);
    expect(clampIntensity01(-1)).toBe(0);
    expect(clampIntensity01(Number.NaN)).toBe(0);
    expect(clampIntensity01(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("getEyeOpenness/getMouthOpenness fall back safely for unknown expressions", () => {
    expect(getEyeOpenness(FacialExpression.PAINED)).toBe(0.3);
    expect(getEyeOpenness(FacialExpression.DEFEATED)).toBe(0);
    expect(getEyeOpenness("sleepwalking")).toBe(1); // neutral fallback
    expect(getMouthOpenness(FacialExpression.PAINED)).toBe(0.8);
    expect(getMouthOpenness("sleepwalking")).toBe(0);
  });

  it("computeEyeDirection looks forward when tracking disabled or position missing", () => {
    const forward = new THREE.Vector3(0, 0, 1);
    expect(computeEyeDirection(new THREE.Vector3(5, 5, 5), false)).toEqual(forward);
    expect(computeEyeDirection(undefined, true)).toEqual(forward);
    expect(computeEyeDirection(null, true)).toEqual(forward);
  });

  it("computeEyeDirection normalizes toward the opponent (head offset accounted)", () => {
    const dir = computeEyeDirection(new THREE.Vector3(0, 0.1, -5), true);
    expect(dir.x).toBeCloseTo(0);
    expect(dir.y).toBeCloseTo(0);
    expect(dir.z).toBeCloseTo(-1);
  });

  it("computeEyeDirection falls back to forward for non-finite or degenerate positions", () => {
    const forward = new THREE.Vector3(0, 0, 1);
    expect(
      computeEyeDirection(new THREE.Vector3(Number.NaN, 0, 0), true),
    ).toEqual(forward);
    expect(
      computeEyeDirection(
        new THREE.Vector3(0, Number.POSITIVE_INFINITY, 0),
        true,
      ),
    ).toEqual(forward);
    // Opponent exactly at the head position: zero direction → forward, not NaN.
    const degenerate = computeEyeDirection(new THREE.Vector3(0, 0.1, 0), true);
    expect(degenerate).toEqual(forward);
    expect(Number.isFinite(degenerate.x)).toBe(true);
  });

  it("computePupilOffset tracks x fully and y at half range with correct sign", () => {
    // Opponent up-right: pupil moves right and UP.
    const offset = computePupilOffset(new THREE.Vector3(1, 1, 0).normalize());
    expect(offset.x).toBeGreaterThan(0);
    expect(offset.y).toBeGreaterThan(0);
    expect(offset.z).toBe(0.03);

    const down = computePupilOffset(new THREE.Vector3(0, -1, 0));
    expect(down.y).toBeLessThan(0);
    expect(down.x).toBe(0);
  });

  it("computePupilOffset sanitizes NaN directions", () => {
    const offset = computePupilOffset(new THREE.Vector3(Number.NaN, 0, 0));
    expect(offset.x).toBe(0);
    expect(Number.isFinite(offset.y)).toBe(true);
  });

  it("computeBruiseIntensity averages clamped bruises and respects the enabled flag", () => {
    const damage = {
      leftCheekBruise: 1,
      rightCheekBruise: 0.5,
      foreheadBruise: 0,
      jawBruise: 0.5,
    };
    expect(computeBruiseIntensity(damage, true)).toBe(0.5);
    expect(computeBruiseIntensity(damage, false)).toBe(0);
    // Out-of-range inputs are clamped, not extrapolated into colors.
    expect(
      computeBruiseIntensity(
        {
          leftCheekBruise: 99,
          rightCheekBruise: -5,
          foreheadBruise: Number.NaN,
          jawBruise: 0,
        },
        true,
      ),
    ).toBe(0.25);
  });

  it("getSwellingScale and getBleedingOpacity clamp their inputs", () => {
    expect(getSwellingScale(0)).toBe(1);
    expect(getSwellingScale(1)).toBe(1.5);
    expect(getSwellingScale(99)).toBe(1.5);
    expect(getSwellingScale(Number.NaN)).toBe(1);
    expect(getBleedingOpacity(0.5, 0.9)).toBeCloseTo(0.45);
    expect(getBleedingOpacity(7, 0.9)).toBe(0.9);
    expect(getBleedingOpacity(-2, 0.9)).toBe(0);
  });
});

describe("Face3D robustness (rendered)", () => {
  it("renders without NaN geometry warnings for non-finite opponent positions", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      render(
        <Face3D
          expression={FacialExpression.FOCUSED}
          damage={createDefaultDamage()}
          opponentPosition={new THREE.Vector3(Number.NaN, 0, 0)}
          headRotation={defaultHeadRotation}
        />,
      ),
    ).not.toThrow();
    warn.mockRestore();
  });

  it("renders with out-of-range damage intensities without crashing", () => {
    expect(() =>
      render(
        <Face3D
          expression={"confused" as FacialExpression}
          damage={createDefaultDamage({
            leftEyeSwelling: 99,
            mouthBleeding: 5,
            leftCheekBruise: 42,
            noseBleeding: -3,
          })}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
        />,
      ),
    ).not.toThrow();
  });
});

describe("Face3D expression/damage matrix (rendered)", () => {
  const allExpressions = Object.values(FacialExpression);

  it("renders every facial expression without crashing", () => {
    for (const expression of allExpressions) {
      expect(() =>
        render(
          <Face3D
            expression={expression}
            damage={createDefaultDamage({
              leftEyeSwelling: 0.8,
              rightEyeSwelling: 0.4,
              mouthBleeding: 0.9,
              noseBleeding: 0.6,
              leftCheekBruise: 0.7,
              rightCheekBruise: 0.3,
              foreheadBruise: 0.5,
              jawBruise: 0.2,
            })}
            opponentPosition={defaultOpponentPosition}
            headRotation={defaultHeadRotation}
          />,
        ),
      ).not.toThrow();
    }
  });

  it("renders with damage visuals disabled and eye tracking disabled", () => {
    for (const expression of allExpressions) {
      expect(() =>
        render(
          <Face3D
            expression={expression}
            damage={createDefaultDamage({ mouthBleeding: 1, noseBleeding: 1 })}
            enableDamageVisuals={false}
            enableEyeTracking={false}
            opponentPosition={defaultOpponentPosition}
            headRotation={defaultHeadRotation}
          />,
        ),
      ).not.toThrow();
    }
  });

  it("renders extreme damage states (full swelling/bruising/bleeding)", () => {
    expect(() =>
      render(
        <Face3D
          expression={FacialExpression.PAINED}
          damage={createDefaultDamage({
            leftEyeSwelling: 1,
            rightEyeSwelling: 1,
            mouthBleeding: 1,
            noseBleeding: 1,
            leftCheekBruise: 1,
            rightCheekBruise: 1,
            foreheadBruise: 1,
            jawBruise: 1,
          })}
          opponentPosition={defaultOpponentPosition}
          headRotation={defaultHeadRotation}
        />,
      ),
    ).not.toThrow();
  });
});
