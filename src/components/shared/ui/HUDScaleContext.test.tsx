/**
 * Tests for HUDScaleContext, HUDScaleProvider, useHUDScale and scalePx.
 */

import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  HUDScaleProvider,
  useHUDScale,
  scalePx,
  DEFAULT_HUD_SCALE,
} from "./HUDScaleContext";

const ScaleProbe: React.FC = () => {
  const scale = useHUDScale();
  return <div data-testid="scale-value">{scale}</div>;
};

describe("HUDScaleContext", () => {
  it("returns the default scale when no provider is present", () => {
    render(<ScaleProbe />);
    expect(screen.getByTestId("scale-value")).toHaveTextContent(
      String(DEFAULT_HUD_SCALE),
    );
  });

  it("propagates the provided scale to descendant components", () => {
    render(
      <HUDScaleProvider scale={1.5}>
        <ScaleProbe />
      </HUDScaleProvider>,
    );
    expect(screen.getByTestId("scale-value")).toHaveTextContent("1.5");
  });

  it("nested providers override the innermost scale", () => {
    render(
      <HUDScaleProvider scale={1.25}>
        <HUDScaleProvider scale={2}>
          <ScaleProbe />
        </HUDScaleProvider>
      </HUDScaleProvider>,
    );
    expect(screen.getByTestId("scale-value")).toHaveTextContent("2");
  });

  it("falls back to the default scale for invalid scale values", () => {
    render(
      <HUDScaleProvider scale={NaN}>
        <ScaleProbe />
      </HUDScaleProvider>,
    );
    expect(screen.getByTestId("scale-value")).toHaveTextContent(
      String(DEFAULT_HUD_SCALE),
    );
  });

  it("memoizes the context value so it only changes when scale changes", () => {
    const { rerender } = render(
      <HUDScaleProvider scale={1.5}>
        <ScaleProbe />
      </HUDScaleProvider>,
    );
    const first = screen.getByTestId("scale-value").textContent;
    rerender(
      <HUDScaleProvider scale={1.5}>
        <ScaleProbe />
      </HUDScaleProvider>,
    );
    expect(screen.getByTestId("scale-value").textContent).toBe(first);
  });
});

describe("scalePx", () => {
  it("returns the base size untouched at scale 1", () => {
    expect(scalePx(250, 1)).toBe(250);
  });

  it("scales and rounds to whole pixels", () => {
    expect(scalePx(90, 1.5)).toBe(135);
    expect(scalePx(13, 1.25)).toBe(16);
  });

  it("falls back to the base size for invalid scale values", () => {
    expect(scalePx(250, NaN)).toBe(250);
    expect(scalePx(250, 0)).toBe(250);
    expect(scalePx(250, -2)).toBe(250);
  });
});
