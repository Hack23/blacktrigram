/**
 * Tests for FootPlacementMarkers3D component
 *
 * Behavioral tests using the shared R3F harness (captured useFrame +
 * drei Html passthrough): marker labels/steps are asserted in the DOM.
 * (Previous version only asserted a <canvas> exists.)
 */

import { act, cleanup, render, screen } from "@testing-library/react";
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
  computeMarkerPulse,
  computeRingPulse,
  FootPlacementMarkers3D,
  sanitizeMarkerScale,
} from "./FootPlacementMarkers3D";
import type { FootworkDrillPattern } from "./FootPlacementMarkers3D";

describe("FootPlacementMarkers3D helpers (pure)", () => {
  it("sanitizeMarkerScale falls back to 1 for invalid scales", () => {
    expect(sanitizeMarkerScale()).toBe(1);
    expect(sanitizeMarkerScale(2)).toBe(2);
    expect(sanitizeMarkerScale(0)).toBe(1);
    expect(sanitizeMarkerScale(-3)).toBe(1);
    expect(sanitizeMarkerScale(Number.NaN)).toBe(1);
  });

  it("pulse helpers oscillate around 1 and tolerate non-finite time", () => {
    expect(computeMarkerPulse(0)).toBe(1);
    expect(computeMarkerPulse(Math.PI / 6)).toBeCloseTo(1.1); // sin(π/2)=1
    expect(computeMarkerPulse(Number.NaN)).toBe(1);
    expect(computeRingPulse(0)).toBe(1);
    expect(computeRingPulse(Math.PI / 4)).toBeCloseTo(1.2);
    expect(computeRingPulse(Number.NaN)).toBe(1);
  });
});

describe("FootPlacementMarkers3D (behavioral)", () => {
  beforeEach(() => resetFrameCallbacks());
  afterEach(() => cleanup());

  const renderMarkers = (
    pattern: FootworkDrillPattern,
    currentStep = 0,
    extra: Partial<React.ComponentProps<typeof FootPlacementMarkers3D>> = {},
  ) =>
    render(
      <FootPlacementMarkers3D
        centerPosition={[0, 0, 0]}
        pattern={pattern}
        currentStep={currentStep}
        {...extra}
      />,
    );

  it("renders one numbered label per waypoint of the pattern", () => {
    renderMarkers("circular_left");
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("hides completed steps (only current and future markers remain)", () => {
    renderMarkers("circular_left", 2);
    expect(screen.queryByText("1")).not.toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("renders nothing when the step is past the last marker", () => {
    const { container } = renderMarkers("shuffle_practice", 99);
    expect(screen.queryByText("1")).not.toBeInTheDocument();
    // Outer group may render, but no marker meshes remain.
    expect(container.querySelectorAll("mesh")).toHaveLength(0);
    expect(container.querySelectorAll("cylindergeometry")).toHaveLength(0);
  });

  it("renders nothing for pattern=none or visible=false", () => {
    const none = renderMarkers("none");
    expect(screen.queryByText("1")).not.toBeInTheDocument();
    none.unmount();

    renderMarkers("circular_left", 0, { visible: false });
    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });

  it("shows the vertical beam only on the active marker", () => {
    const { container } = renderMarkers("triangle_step", 1);
    const beams = container.querySelectorAll("cylindergeometry");
    expect(beams).toHaveLength(1);
  });

  it("drives the active marker pulse from frame time without crashing", () => {
    renderMarkers("circular_right", 0);
    expect(() => {
      setElapsedTime(1.5);
      act(() => runFrames());
    }).not.toThrow();
  });

  it("renders each documented pattern", () => {
    const patterns: FootworkDrillPattern[] = [
      "circular_left",
      "circular_right",
      "pivot_combo",
      "triangle_step",
      "slide_drill",
      "shuffle_practice",
    ];
    for (const pattern of patterns) {
      const { unmount } = renderMarkers(pattern);
      expect(screen.getByText("1"), pattern).toBeInTheDocument();
      unmount();
    }
  });

  it("clamps negative currentStep to the first marker instead of none-active", () => {
    const { container } = renderMarkers("circular_left", -3);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(container.querySelectorAll("cylindergeometry")).toHaveLength(1);
  });
});
