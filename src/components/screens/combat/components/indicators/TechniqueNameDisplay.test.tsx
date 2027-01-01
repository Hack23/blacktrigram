/**
 * Tests for TechniqueNameDisplay component
 *
 * Behavioral tests with fake timers (show → fade window → auto-hide),
 * plus unit tests for the duration sanitization helper.
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/drei", async () => {
  const harness = await import("../../../../../test/r3fTestHarness");
  return harness.dreiMock;
});

import {
  computeTechniqueTimers,
  TechniqueNameDisplay,
} from "./TechniqueNameDisplay";

describe("computeTechniqueTimers (pure)", () => {
  it("derives fade (duration-500) and hide delays", () => {
    expect(computeTechniqueTimers(2000)).toEqual({
      safeDuration: 2000,
      fadeDelay: 1500,
      hideDelay: 2000,
    });
  });

  it("clamps fade delay at 0 for short durations", () => {
    expect(computeTechniqueTimers(300).fadeDelay).toBe(0);
    expect(computeTechniqueTimers(300).hideDelay).toBe(300);
    expect(computeTechniqueTimers(500).fadeDelay).toBe(0);
  });

  it("falls back to the 2000ms default for invalid durations", () => {
    for (const bad of [undefined, 0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(computeTechniqueTimers(bad)).toEqual({
        safeDuration: 2000,
        fadeDelay: 1500,
        hideDelay: 2000,
      });
    }
  });
});

describe("TechniqueNameDisplay (behavioral)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  const advance = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  it("shows Korean and English names when visible", () => {
    render(
      <TechniqueNameDisplay
        koreanName="경동맥격"
        englishName="Carotid Strike"
        visible={true}
      />,
    );
    expect(screen.getByTestId("technique-name-korean")).toHaveTextContent("경동맥격");
    expect(screen.getByTestId("technique-name-english")).toHaveTextContent("Carotid Strike");
    expect(screen.queryByTestId("technique-critical-indicator")).not.toBeInTheDocument();
  });

  it("renders nothing when visible=false or both names are missing", () => {
    const { rerender } = render(
      <TechniqueNameDisplay koreanName="경동맥격" visible={false} />,
    );
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();

    rerender(<TechniqueNameDisplay visible={true} />);
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();
  });

  it("shows the critical indicator and larger type for critical hits", () => {
    render(
      <TechniqueNameDisplay
        koreanName="급소타격"
        englishName="Vital Strike"
        isCritical={true}
        visible={true}
      />,
    );
    expect(screen.getByTestId("technique-critical-indicator")).toHaveTextContent(
      "치명타 | CRITICAL",
    );
    expect(screen.getByTestId("technique-name-korean").style.fontSize).toBe("32px");
    expect(screen.getByTestId("technique-name-korean").style.color).toBe(
      "rgb(255, 0, 85)",
    );
  });

  it("auto-hides after the duration (fade window included)", () => {
    render(
      <TechniqueNameDisplay
        koreanName="경동맥격"
        duration={2000}
        visible={true}
      />,
    );
    expect(screen.getByTestId("technique-name-korean")).toBeInTheDocument();

    advance(1499);
    expect(screen.getByTestId("technique-name-korean")).toBeInTheDocument();

    advance(501); // t=2000 → hidden
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();
  });

  it("duration=0 falls back to default 2000ms instead of flashing", () => {
    render(
      <TechniqueNameDisplay koreanName="경동맥격" duration={0} visible={true} />,
    );
    advance(100);
    expect(screen.getByTestId("technique-name-korean")).toBeInTheDocument();
    advance(1900);
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();
  });

  it("short duration (300ms) hides at 300ms without negative-delay weirdness", () => {
    render(
      <TechniqueNameDisplay koreanName="경동맥격" duration={300} visible={true} />,
    );
    advance(299);
    expect(screen.getByTestId("technique-name-korean")).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();
  });

  it("clears timers on unmount (no post-unmount callbacks)", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(
      <TechniqueNameDisplay koreanName="경동맥격" duration={1000} visible={true} />,
    );
    unmount();
    advance(5000);
    expect(
      errorSpy.mock.calls.some((call) =>
        String(call[0]).includes("not wrapped in act"),
      ),
    ).toBe(false);
    errorSpy.mockRestore();
  });

  it("hides immediately when visible flips to false", () => {
    const { rerender } = render(
      <TechniqueNameDisplay koreanName="경동맥격" visible={true} />,
    );
    expect(screen.getByTestId("technique-name-korean")).toBeInTheDocument();
    rerender(<TechniqueNameDisplay koreanName="경동맥격" visible={false} />);
    expect(screen.queryByTestId("technique-name-korean")).not.toBeInTheDocument();
  });
});
