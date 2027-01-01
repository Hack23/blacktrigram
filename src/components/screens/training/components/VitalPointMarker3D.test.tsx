/**
 * Tests for VitalPointMarker3D component
 *
 * Behavioral tests using the shared R3F harness (captured useFrame, DOM
 * passthrough for fiber intrinsics) plus the pure severity-palette/radius
 * and pulse/size helper tests. Previous version rendered a real <Canvas>
 * in jsdom and only asserted the container existed.
 */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.fiberMock;
});

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

import {
  resetFrameCallbacks,
  runFrames,
  setElapsedTime,
} from "../../../../test/r3fTestHarness";
import {
  computeMarkerSize,
  computePulseScale,
  resolvePulseConfig,
  VitalPointMarker3D,
} from "./VitalPointMarker3D";
import type { VitalPoint } from "../../../../systems/vitalpoint/types";
import {
  VITAL_POINT_SEVERITY_COLORS,
  getVitalPointMarkerRadius,
  getVitalPointSeverityColor,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { MUSA_PHYSICAL } from "../../../../data/archetypePhysicalAttributes";
import { VitalPointCategory, VitalPointSeverity, TrigramStance } from "../../../../types/common";
import { EffectIntensity } from "../../../../systems/effects";
import { VitalPointEffectType } from "../../../../types/common";

// Mock vital point for testing
const mockVitalPoint: VitalPoint = {
  id: "test-vital-point",
  names: {
    korean: "테스트혈",
    english: "Test Point",
    romanized: "testeuhoel",
  },
  position: { x: 0, y: 0 },
  category: VitalPointCategory.NEUROLOGICAL,
  severity: VitalPointSeverity.MAJOR,
  baseDamage: 25,
  effects: [
    {
      id: "test-effect",
      type: VitalPointEffectType.PAIN,
      intensity: EffectIntensity.MEDIUM,
      duration: 3000,
      description: {
        korean: "통증",
        english: "Pain",
      },
      stackable: false,
    },
  ],
  description: {
    korean: "테스트용 급소",
    english: "Test vital point",
  },
  targetingDifficulty: 0.7,
  effectiveStances: [TrigramStance.GEON, TrigramStance.LI],
};

const renderMarker = (
  overrides: Partial<React.ComponentProps<typeof VitalPointMarker3D>> = {},
) =>
  render(
    <VitalPointMarker3D
      vitalPoint={mockVitalPoint}
      isSelected={false}
      isTraining={true}
      isMobile={false}
      {...overrides}
    />,
  );

const hitMesh = (container: HTMLElement) =>
  container.querySelector('mesh[name="vital-point-marker-test-vital-point"]');

describe("VitalPointMarker3D (behavioral, harness)", () => {
  beforeEach(() => resetFrameCallbacks());
  afterEach(() => cleanup());

  it("renders the hit-target sphere mesh", () => {
    const { container } = renderMarker();
    expect(hitMesh(container)).not.toBeNull();
    expect(container.querySelector("spheregeometry")).not.toBeNull();
  });

  it("renders the gold selection ring only when selected", () => {
    const { container, rerender } = renderMarker();
    expect(container.querySelector("ringgeometry")).toBeNull();

    rerender(
      <VitalPointMarker3D
        vitalPoint={mockVitalPoint}
        isSelected
        isTraining
        isMobile={false}
      />,
    );
    expect(container.querySelector("ringgeometry")).not.toBeNull();
  });

  it("calls onHit with the vital point id on click during training", () => {
    const onHit = vi.fn();
    const { container } = renderMarker({ onHit });
    fireEvent.click(hitMesh(container)!);
    expect(onHit).toHaveBeenCalledTimes(1);
    expect(onHit).toHaveBeenCalledWith("test-vital-point");
  });

  it("does not call onHit on click outside training mode", () => {
    const onHit = vi.fn();
    const { container } = renderMarker({ onHit, isTraining: false });
    fireEvent.click(hitMesh(container)!);
    expect(onHit).not.toHaveBeenCalled();
  });

  it("shows the hover tooltip on pointer over and hides it on pointer out", () => {
    const { container } = renderMarker();
    const mesh = hitMesh(container)!;
    expect(screen.queryByTestId("vital-point-tooltip-test-vital-point")).toBeNull();

    fireEvent.pointerOver(mesh);
    expect(screen.getByTestId("vital-point-tooltip-test-vital-point")).toBeInTheDocument();
    expect(screen.getByText(/Test Point/)).toBeInTheDocument();

    fireEvent.pointerOut(mesh);
    expect(screen.queryByTestId("vital-point-tooltip-test-vital-point")).toBeNull();
  });

  it("drives pulse (selected/hovered) and relax (idle) frames without crashing", () => {
    const { container } = renderMarker({ isSelected: true });
    expect(() => {
      setElapsedTime(1.2);
      act(() => runFrames());
    }).not.toThrow();

    cleanup();
    renderMarker();
    expect(() => act(() => runFrames())).not.toThrow();
    expect(container).toBeTruthy();
  });

  it("renders for every severity, with physical attributes, and mobile/difficulty variants", () => {
    for (const severity of Object.values(VitalPointSeverity)) {
      const vp = { ...mockVitalPoint, severity };
      const { container, unmount } = renderMarker({ vitalPoint: vp });
      expect(hitMesh(container), severity).not.toBeNull();
      unmount();
    }

    const withAttrs = renderMarker({ physicalAttributes: MUSA_PHYSICAL });
    expect(hitMesh(withAttrs.container)).not.toBeNull();
    withAttrs.unmount();

    const mobile = renderMarker({ isMobile: true, sizeMultiplier: 1.5 });
    expect(hitMesh(mobile.container)).not.toBeNull();
  });
});

describe("Unified severity colors", () => {
  it("should use the shared severity color palette", () => {
    // The marker component delegates to the shared mapping so combat
    // and training screens render identical heat colors.
    for (const severity of Object.values(VitalPointSeverity)) {
      expect(getVitalPointSeverityColor(severity)).toBe(
        VITAL_POINT_SEVERITY_COLORS[severity],
      );
    }
  });

  it("should distinguish lethal (red) from minor (green)", () => {
    const lethal = getVitalPointSeverityColor(VitalPointSeverity.LETHAL);
    const minor = getVitalPointSeverityColor(VitalPointSeverity.MINOR);
    expect(lethal).not.toBe(minor);
    // Lethal is red-dominant, minor is green-dominant
    expect((lethal >> 16) & 0xff).toBeGreaterThan((lethal >> 8) & 0xff);
    expect((minor >> 8) & 0xff).toBeGreaterThan((minor >> 16) & 0xff);
  });
});

describe("Anatomically scaled marker radius", () => {
  it("should produce compact markers (under 6cm base radius)", () => {
    for (const severity of Object.values(VitalPointSeverity)) {
      const radius = getVitalPointMarkerRadius(severity, {
        physicalAttributes: MUSA_PHYSICAL,
      });
      expect(radius).toBeLessThan(0.06);
      expect(radius).toBeGreaterThan(0);
    }
  });

  it("should scale markers with the difficulty multiplier", () => {
    const base = getVitalPointMarkerRadius(VitalPointSeverity.MAJOR, {
      physicalAttributes: MUSA_PHYSICAL,
    });
    const hard = computeMarkerSize(base, false, 0.7);
    const easy = computeMarkerSize(base, false, 1.3);
    expect(hard).toBeLessThan(base);
    expect(easy).toBeGreaterThan(base);
  });
});

describe("VitalPointMarker3D pure helpers", () => {
  it("resolvePulseConfig applies mode defaults", () => {
    expect(resolvePulseConfig(false, false)).toEqual({ frequency: 6, amplitude: 0.25 });
    expect(resolvePulseConfig(true, false)).toEqual({ frequency: 4, amplitude: 0.15 });
    expect(resolvePulseConfig(true, true)).toEqual({ frequency: 6, amplitude: 0.25 });
    expect(resolvePulseConfig(false, true)).toEqual({ frequency: 6, amplitude: 0.25 });
  });

  it("resolvePulseConfig honors overrides and sanitizes invalid ones", () => {
    expect(resolvePulseConfig(false, false, 10, 0.5)).toEqual({ frequency: 10, amplitude: 0.5 });
    expect(resolvePulseConfig(false, false, 0, 0.5).frequency).toBe(6);
    expect(resolvePulseConfig(false, false, -2, 0.5).frequency).toBe(6);
    expect(resolvePulseConfig(false, false, Number.NaN, 0.5).frequency).toBe(6);
    expect(resolvePulseConfig(false, false, 6, Number.NaN).amplitude).toBe(0.25);
    expect(resolvePulseConfig(false, false, 6, 7).amplitude).toBe(1);
    expect(resolvePulseConfig(false, false, 6, -1).amplitude).toBe(0);
  });

  it("computePulseScale oscillates around the 1.15 base and is always positive", () => {
    expect(computePulseScale(0, 6, 0.25)).toBeCloseTo(1.15);
    expect(computePulseScale(Math.PI / 12, 6, 0.25)).toBeCloseTo(1.4); // sin(π/2)
    expect(computePulseScale(Number.NaN, 6, 0.25)).toBe(1.15);
    // Extreme amplitudes can never invert the mesh.
    for (let t = 0; t < 10; t += 0.1) {
      const scale = computePulseScale(t, 6, 100);
      expect(scale).toBeGreaterThanOrEqual(0.1);
      expect(scale).toBeLessThanOrEqual(2.5);
    }
  });

  it("computeMarkerSize applies mobile/difficulty scaling with sanitization", () => {
    expect(computeMarkerSize(0.04, false, 1)).toBeCloseTo(0.04);
    expect(computeMarkerSize(0.04, true, 1)).toBeCloseTo(0.06);
    expect(computeMarkerSize(0.04, false, 2)).toBeCloseTo(0.08);
    expect(computeMarkerSize(0.04, false, 0)).toBeCloseTo(0.04); // invalid → ×1
    expect(computeMarkerSize(0.04, false, Number.NaN)).toBeCloseTo(0.04);
    expect(computeMarkerSize(0.04, false, -2)).toBeCloseTo(0.04);
    expect(computeMarkerSize(Number.NaN, false, 1)).toBe(0.02);
    expect(computeMarkerSize(-1, false, 1)).toBe(0.02);
  });
});
