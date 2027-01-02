/**
 * Tests for StanceTransitionEffect.
 *
 * The component is live (Player3DWithTransitions renders it on stance
 * changes in combat/training) but was previously mocked out of every
 * consumer test, leaving the real implementation unexecuted. These tests
 * use the shared R3F harness: drei's Html passes children through so the
 * bilingual overlay is assertable, and the frame math lives in pure
 * helpers (computeTransitionProgress/computeRingScale/computeRingOpacity)
 * because a real R3F mesh ref cannot exist under jsdom's DOM renderer.
 *
 * @module components/shared/three/effects/StanceTransitionEffect.test
 * @category Tests
 * @korean 자세전환효과테스트
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrigramStance } from "../../../../types/common";
import { getStanceColor } from "../../../../utils/stanceHelpers";
import { hexColorToCSS } from "../../../../utils/colorUtils";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";
import {
  StanceTransitionEffect,
  computeRingOpacity,
  computeRingScale,
  computeTransitionProgress,
} from "./StanceTransitionEffect";

// Shared R3F harness (see GrapplingIndicator3D.test.tsx for rationale).
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.fiberMock;
});
vi.mock("@react-three/drei", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.dreiMock;
});

describe("computeTransitionProgress", () => {
  it("interpolates linearly and clamps to [0, 1]", () => {
    expect(computeTransitionProgress(0, 0.5)).toBe(0);
    expect(computeTransitionProgress(0.25, 0.5)).toBe(0.5);
    expect(computeTransitionProgress(0.5, 0.5)).toBe(1);
    expect(computeTransitionProgress(2, 0.5)).toBe(1);
  });

  it("clamps negative elapsed (clock skew) to 0", () => {
    expect(computeTransitionProgress(-0.1, 0.5)).toBe(0);
  });

  it("completes immediately for non-positive or non-finite durations", () => {
    expect(computeTransitionProgress(0, 0)).toBe(1);
    expect(computeTransitionProgress(0.1, -1)).toBe(1);
    expect(computeTransitionProgress(0.1, Number.NaN)).toBe(1);
    expect(computeTransitionProgress(0.1, Number.POSITIVE_INFINITY)).toBe(1);
  });

  it("completes for non-finite elapsed instead of never finishing", () => {
    expect(computeTransitionProgress(Number.NaN, 0.5)).toBe(1);
    expect(computeTransitionProgress(Number.POSITIVE_INFINITY, 0.5)).toBe(1);
  });
});

describe("computeRingScale / computeRingOpacity", () => {
  it("scales from 0.45 to 1.25 with ease-out", () => {
    expect(computeRingScale(0)).toBeCloseTo(0.45, 10);
    expect(computeRingScale(1)).toBeCloseTo(1.25, 10);
    // Ease-out midpoint: 0.45 + 0.8 * (1 - 0.5^2) = 1.05.
    expect(computeRingScale(0.5)).toBeCloseTo(1.05, 10);
  });

  it("fades opacity from 0.85 to 0", () => {
    expect(computeRingOpacity(0)).toBeCloseTo(0.85, 10);
    expect(computeRingOpacity(1)).toBeCloseTo(0, 10);
    expect(computeRingOpacity(0.5)).toBeCloseTo(0.425, 10);
  });

  it("sanitizes out-of-range and non-finite progress", () => {
    expect(computeRingScale(-1)).toBeCloseTo(0.45, 10);
    expect(computeRingScale(2)).toBeCloseTo(1.25, 10);
    expect(computeRingScale(Number.NaN)).toBeCloseTo(1.25, 10);
    expect(computeRingOpacity(Number.NaN)).toBeCloseTo(0, 10);
    expect(computeRingOpacity(-1)).toBeCloseTo(0.85, 10);
  });

  it("keeps scale monotonic and opacity anti-monotonic across the range", () => {
    let previousScale = -Infinity;
    let previousOpacity = Infinity;
    for (let p = 0; p <= 1.0001; p += 0.1) {
      const scale = computeRingScale(p);
      const opacity = computeRingOpacity(p);
      expect(scale).toBeGreaterThanOrEqual(previousScale);
      expect(opacity).toBeLessThanOrEqual(previousOpacity);
      previousScale = scale;
      previousOpacity = opacity;
    }
  });
});

describe("StanceTransitionEffect rendering", () => {
  beforeEach(() => {
    resetFrameCallbacks();
  });

  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
  });

  it("renders the Korean and English names of the target stance", () => {
    render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.TAE}
      />,
    );
    expect(screen.getByText("태")).toBeInTheDocument();
    expect(screen.getByText("Lake")).toBeInTheDocument();
  });

  it("tints the overlay border and name with the target stance color", () => {
    const { container } = render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.LI}
      />,
    );
    const expectedHex = hexColorToCSS(getStanceColor(TrigramStance.LI));
    // jsdom's CSSOM serializes colors as rgb(), so compare in that form.
    const hexValue = Number.parseInt(expectedHex.slice(1), 16);
    const expectedRgb =
      `rgb(${(hexValue >> 16) & 0xff}, ${(hexValue >> 8) & 0xff}, ${hexValue & 0xff})`;
    const overlay = container.querySelector('[data-testid="stance-name-overlay"]');
    expect(overlay).not.toBeNull();
    expect(overlay?.textContent).toContain("리");
    expect((overlay?.firstElementChild as HTMLElement | null)?.style.border)
      .toContain(expectedRgb);
  });

  it("hides the name overlay when showNameOverlay is false", () => {
    render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.TAE}
        showNameOverlay={false}
      />,
    );
    expect(screen.queryByTestId("stance-name-overlay")).toBeNull();
    expect(screen.queryByText("Lake")).toBeNull();
  });

  it("renders with a null fromStance (first stance entry)", () => {
    expect(() =>
      render(
        <StanceTransitionEffect fromStance={null} toStance={TrigramStance.GON} />,
      ),
    ).not.toThrow();
    expect(screen.getByText("곤")).toBeInTheDocument();
    expect(screen.getByText("Earth")).toBeInTheDocument();
  });

  it("reflects the duration prop in the overlay animation", () => {
    const { container } = render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.SON}
        duration={0.9}
      />,
    );
    const overlay = container.querySelector('[data-testid="stance-name-overlay"]');
    const inner = overlay?.firstElementChild as HTMLElement | null;
    expect(inner?.style.animation).toContain("0.9s");
  });

  it("drives the ring to completion and fires onTransitionComplete exactly once", () => {
    const onTransitionComplete = vi.fn();
    const { container } = render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.TAE}
        onTransitionComplete={onTransitionComplete}
        duration={0.1}
      />,
    );
    // Under the DOM test renderer the <mesh> host element stands in for the
    // R3F mesh; stub the material/scale surface the frame callback writes.
    const meshEl = container.querySelector("mesh") as unknown as THREE.Mesh | null;
    expect(meshEl).not.toBeNull();
    if (!meshEl) return;
    const setHex = vi.fn();
    const setScalar = vi.fn();
    meshEl.material = {
      color: { setHex },
      opacity: 1,
    } as unknown as THREE.MeshBasicMaterial;
    Object.defineProperty(meshEl, "scale", {
      value: { setScalar },
      configurable: true,
    });

    // Frames at t=0.06 (start), 0.12 (progress 0.6), 0.18 (progress 1).
    act(() => runFrames(0.06, 3));
    expect(onTransitionComplete).toHaveBeenCalledTimes(1);
    expect(setHex).toHaveBeenCalled();
    expect(setScalar).toHaveBeenCalledWith(
      expect.closeTo(computeRingScale(1), 10),
    );
    // The overlay/ring unmount after completion (visible=false -> null).
    expect(container.querySelector("mesh")).toBeNull();

    // Extra frames must not re-fire the completion callback.
    act(() => runFrames(0.06, 5));
    expect(onTransitionComplete).toHaveBeenCalledTimes(1);
  });

  it("re-renders the new stance names when the target stance changes", () => {
    const { rerender } = render(
      <StanceTransitionEffect
        fromStance={TrigramStance.GEON}
        toStance={TrigramStance.TAE}
      />,
    );
    expect(screen.getByText("Lake")).toBeInTheDocument();

    rerender(
      <StanceTransitionEffect
        fromStance={TrigramStance.TAE}
        toStance={TrigramStance.JIN}
      />,
    );
    expect(screen.getByText("진")).toBeInTheDocument();
    expect(screen.getByText("Thunder")).toBeInTheDocument();
    expect(screen.queryByText("Lake")).toBeNull();
  });
});
