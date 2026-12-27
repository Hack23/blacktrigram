/**
 * Tests for useFitToHeight and its pure helpers.
 */

import React from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeFitScale,
  measureFitScale,
  useFitToHeight,
} from "./useFitToHeight";

describe("computeFitScale", () => {
  it("returns 1 when content fits within available height", () => {
    expect(computeFitScale(800, 600)).toBe(1);
  });

  it("returns 1 when content exactly fills available height", () => {
    expect(computeFitScale(800, 800)).toBe(1);
  });

  it("returns the ratio when content overflows", () => {
    expect(computeFitScale(500, 1000)).toBe(0.5);
    expect(computeFitScale(600, 900)).toBeCloseTo(0.6667, 4);
  });

  it("returns 1 for invalid measurements (jsdom/SSR)", () => {
    expect(computeFitScale(0, 0)).toBe(1);
    expect(computeFitScale(0, 500)).toBe(1);
    expect(computeFitScale(500, 0)).toBe(1);
    expect(computeFitScale(-10, 500)).toBe(1);
    expect(computeFitScale(NaN, 500)).toBe(1);
    expect(computeFitScale(500, NaN)).toBe(1);
  });

  it("never scales up beyond 1", () => {
    expect(computeFitScale(1000, 500)).toBe(1);
  });

  it("rounds to 4 decimals for stable style strings", () => {
    const scale = computeFitScale(700, 1000);
    expect(String(scale).split(".")[1].length).toBeLessThanOrEqual(4);
  });
});

describe("measureFitScale", () => {
  it("returns 1 for null elements", () => {
    expect(measureFitScale(null)).toBe(1);
  });

  it("uses clientHeight and scrollHeight of the element", () => {
    const el = document.createElement("div");
    Object.defineProperty(el, "clientHeight", { value: 400, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: 800, configurable: true });
    expect(measureFitScale(el)).toBe(0.5);
  });

  it("returns 1 when measurements are zero (jsdom default)", () => {
    const el = document.createElement("div");
    expect(measureFitScale(el)).toBe(1);
  });
});

describe("useFitToHeight", () => {
  const Probe: React.FC<{ deps?: readonly unknown[] }> = ({ deps }) => {
    const { scale, ref } = useFitToHeight(deps ?? []);
    return (
      <div data-testid="probe" ref={ref}>
        scale:{scale}
      </div>
    );
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("returns scale 1 when measurements are unavailable", () => {
    render(<Probe />);
    expect(screen.getByTestId("probe")).toHaveTextContent("scale:1");
  });

  it("re-measures on window resize and shrinks overflowing content", async () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");

    Object.defineProperty(el, "clientHeight", { value: 500, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: 1000, configurable: true });

    await act(async () => {
      window.dispatchEvent(new Event("resize"));
    });

    expect(screen.getByTestId("probe")).toHaveTextContent("scale:0.5");
  });

  it("re-measures when deps change", async () => {
    const { rerender } = render(<Probe deps={["a"]} />);
    const el = screen.getByTestId("probe");

    Object.defineProperty(el, "clientHeight", { value: 300, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: 600, configurable: true });

    await act(async () => {
      rerender(<Probe deps={["b"]} />);
    });

    expect(screen.getByTestId("probe")).toHaveTextContent("scale:0.5");
  });

  it("keeps scale at 1 when content fits after re-measure", async () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");

    Object.defineProperty(el, "clientHeight", { value: 900, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: 450, configurable: true });

    await act(async () => {
      window.dispatchEvent(new Event("resize"));
    });

    expect(screen.getByTestId("probe")).toHaveTextContent("scale:1");
  });

  it("observes every direct section, including later HUD panels", () => {
    const observe = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = observe;
        disconnect = vi.fn();
      },
    );

    const ContentProbe = () => {
      const { ref } = useFitToHeight();
      return (
        <div data-testid="observer-probe" ref={ref}>
          <div>first section</div>
          <div>later guard section</div>
        </div>
      );
    };

    render(<ContentProbe />);
    const element = screen.getByTestId("observer-probe");
    expect(observe).toHaveBeenCalledWith(element);
    expect(observe).toHaveBeenCalledWith(element.children[0]);
    expect(observe).toHaveBeenCalledWith(element.children[1]);
  });
});
