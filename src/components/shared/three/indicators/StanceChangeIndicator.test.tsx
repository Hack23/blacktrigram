/**
 * Unit tests for StanceChangeIndicator component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { StanceChangeIndicator } from "./StanceChangeIndicator";
import React from "react";

// Mock Html from @react-three/drei
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("StanceChangeIndicator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should not render when stance has not changed", () => {
    render(
      <StanceChangeIndicator currentStance={0} previousStance={0} />
    );

    expect(screen.queryByTestId("stance-change-indicator")).not.toBeInTheDocument();
  });

  it("should render when stance changes", () => {
    const { rerender } = render(
      <StanceChangeIndicator currentStance={0} previousStance={0} />
    );

    // Change stance
    rerender(
      <StanceChangeIndicator currentStance={1} previousStance={0} />
    );

    expect(screen.getByTestId("stance-change-indicator")).toBeInTheDocument();
  });

  it("should display Korean and English stance names", () => {
    render(
      <StanceChangeIndicator currentStance={1} previousStance={0} />
    );

    const indicator = screen.getByTestId("stance-change-indicator");
    expect(indicator).toBeInTheDocument();

    // Check for Korean text (태 - Tae/Lake)
    expect(indicator.textContent).toContain("태");
    expect(indicator.textContent).toContain("Lake");
  });

  it("should hide after duration expires", () => {
    // Synchronous fake-timer advancement wrapped in act(): the previous
    // version used waitFor polling, which deadlocks under fake timers.
    // showProgress is disabled to isolate the hide timer from the rAF loop.
    const duration = 1000;
    render(
      <StanceChangeIndicator
        currentStance={1}
        previousStance={0}
        duration={duration}
        showProgress={false}
      />
    );

    expect(screen.getByTestId("stance-change-indicator")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(duration + 100);
    });

    expect(
      screen.queryByTestId("stance-change-indicator"),
    ).not.toBeInTheDocument();
  });

  it("should adapt to mobile layout", () => {
    render(
      <StanceChangeIndicator
        currentStance={1}
        previousStance={0}
        isMobile={true}
      />
    );

    const indicator = screen.getByTestId("stance-change-indicator");
    expect(indicator).toBeInTheDocument();

    // Check that mobile styles are applied (fontSize should be smaller)
    const textElement = indicator.querySelector("div");
    expect(textElement).toHaveStyle({ fontSize: "24px" });
  });

  it("should show all 8 trigram stances correctly", () => {
    const stanceNames = [
      "건", // Heaven
      "태", // Lake
      "리", // Fire
      "진", // Thunder
      "손", // Wind
      "감", // Water
      "간", // Mountain
      "곤", // Earth
    ];

    stanceNames.forEach((koreanName, index) => {
      const { unmount } = render(
        <StanceChangeIndicator currentStance={index} previousStance={-1} />
      );

      const indicator = screen.getByTestId("stance-change-indicator");
      expect(indicator.textContent).toContain(koreanName);

      unmount();
    });
  });

  it("should include trigram symbol", () => {
    render(
      <StanceChangeIndicator currentStance={0} previousStance={-1} />
    );

    const indicator = screen.getByTestId("stance-change-indicator");
    // Heaven trigram symbol ☰
    expect(indicator.textContent).toContain("☰");
  });

  it("should reset timer on rapid stance changes", () => {
    const duration = 1000;
    const { rerender } = render(
      <StanceChangeIndicator
        currentStance={1}
        previousStance={0}
        duration={duration}
        showProgress={false}
      />
    );

    expect(screen.getByTestId("stance-change-indicator")).toBeInTheDocument();

    // Advance time partially
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Change stance again (should reset timer)
    rerender(
      <StanceChangeIndicator
        currentStance={2}
        previousStance={1}
        duration={duration}
        showProgress={false}
      />
    );

    // Advance past the original deadline from the first change: the
    // indicator must still be visible because the timer restarted.
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByTestId("stance-change-indicator")).toBeInTheDocument();

    // Now advance past the full duration from the second change.
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(
      screen.queryByTestId("stance-change-indicator"),
    ).not.toBeInTheDocument();
  });
});
