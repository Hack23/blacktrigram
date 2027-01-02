/**
 * ActionFeedback Component Tests
 * 
 * Tests for the action feedback display components.
 */

import { act, render } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  ActionFeedback,
  TechniqueName,
  computeFeedbackProgress,
  getFeedbackColor,
  getGlowColor,
  getTechniqueAnimationState,
} from "./ActionFeedback";
import type { ActionFeedback as ActionFeedbackData } from "../../../../hooks/useActionFeedback";
import { KOREAN_COLORS } from "../../../../types/constants";
import { hexColorToCSS, hexToRgbaString } from "../../../../utils/colorUtils";

// Capture useFrame callbacks so frame-driven opacity/scale/completion
// logic actually executes (the previous vi.fn() no-op left it all dead).
const frameCallbacks = vi.hoisted(() => [] as Array<() => void>);
vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: () => void) => {
    frameCallbacks.push(callback);
  },
}));

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("three", () => ({
  Group: class MockGroup {},
}));

describe("ActionFeedback", () => {
  const mockArenaBounds = {
    x: 0,
    y: 0,
    width: 1200,
    height: 800,
    scale: 1.0,
    worldWidthMeters: 10,
    worldDepthMeters: 7.5,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    frameCallbacks.length = 0;
  });

  it("should render without crashing with empty feedbacks array", () => {
    const { container } = render(
      <ActionFeedback feedbacks={[]} arenaBounds={mockArenaBounds} />
    );
    expect(container).toBeTruthy();
  });

  it("should render critical feedback", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "critical",
        text: "Critical!",
        textKorean: "치명타!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should render perfect feedback", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "perfect",
        text: "Perfect!",
        textKorean: "완벽!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should render blocked feedback", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "blocked",
        text: "Blocked",
        textKorean: "방어!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should render dodged feedback", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "dodged",
        text: "Dodged",
        textKorean: "회피!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should render technique feedback", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "technique",
        text: "Thunder Strike",
        textKorean: "천둥벽력",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should render multiple feedbacks", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "critical",
        text: "Critical!",
        textKorean: "치명타!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
      {
        id: "fb-2",
        type: "perfect",
        text: "Perfect!",
        textKorean: "완벽!",
        position: { x: 200, y: 300 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept isMobile prop", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "critical",
        text: "Critical!",
        textKorean: "치명타!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} isMobile={true} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept custom animationDuration prop", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "critical",
        text: "Critical!",
        textKorean: "치명타!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback 
        feedbacks={feedbacks} 
        arenaBounds={mockArenaBounds} 
        animationDuration={2000}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render combo_milestone feedback type", () => {
    const feedbacks: ActionFeedbackData[] = [
      {
        id: "fb-1",
        type: "combo_milestone",
        text: "Amazing!",
        textKorean: "놀라운!",
        position: { x: 100, y: 200 },
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <ActionFeedback feedbacks={feedbacks} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });
});

describe("TechniqueName", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    frameCallbacks.length = 0;
  });

  it("should render technique name with Korean and English", () => {
    const { container } = render(
      <TechniqueName korean="천둥벽력" english="Thunder Strike" />
    );

    expect(container).toBeTruthy();
  });

  it("should accept isMobile prop", () => {
    const { container } = render(
      <TechniqueName korean="천둥벽력" english="Thunder Strike" isMobile={true} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept custom duration prop", () => {
    const { container } = render(
      <TechniqueName korean="천둥벽력" english="Thunder Strike" duration={3000} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept onComplete callback", () => {
    const onComplete = vi.fn();

    const { container } = render(
      <TechniqueName 
        korean="천둥벽력" 
        english="Thunder Strike" 
        onComplete={onComplete}
      />
    );

    expect(container).toBeTruthy();
    // onComplete is called after animation duration, not immediately
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("should render different technique names", () => {
    const { container } = render(
      <TechniqueName korean="화염지창" english="Fire Spear" />
    );

    expect(container).toBeTruthy();
  });

  it("should render with default props", () => {
    const { container } = render(
      <TechniqueName korean="기본공격" english="Basic Attack" />
    );

    expect(container).toBeTruthy();
  });
});


describe("feedback progress helpers", () => {
  it("computes clamped progress across the duration", () => {
    expect(computeFeedbackProgress(0, 1200)).toBe(0);
    expect(computeFeedbackProgress(600, 1200)).toBeCloseTo(0.5, 10);
    expect(computeFeedbackProgress(5000, 1200)).toBe(1);
  });

  it("treats non-positive/non-finite durations as complete", () => {
    // Regression: elapsed/negativeDuration stayed negative forever, so
    // opacity exceeded 1 and the feedback never finished.
    expect(computeFeedbackProgress(100, -5)).toBe(1);
    expect(computeFeedbackProgress(100, 0)).toBe(1);
    expect(computeFeedbackProgress(100, NaN)).toBe(1);
    expect(computeFeedbackProgress(NaN, 1200)).toBe(1);
  });

  it("clamps negative elapsed (clock skew) to 0", () => {
    expect(computeFeedbackProgress(-50, 1200)).toBe(0);
  });

  it("maps technique animation phases: fade-in, hold, fade-out", () => {
    expect(getTechniqueAnimationState(0)).toEqual({ opacity: 0, scale: 0.5 });
    expect(getTechniqueAnimationState(0.1)).toEqual({ opacity: 0.5, scale: 0.75 });
    expect(getTechniqueAnimationState(0.5)).toEqual({ opacity: 1, scale: 1 });
    const late = getTechniqueAnimationState(0.9);
    expect(late.opacity).toBeCloseTo(0.5, 10);
    expect(late.scale).toBeCloseTo(1.1, 10);
    expect(getTechniqueAnimationState(1)).toEqual({ opacity: 0, scale: 1.2 });
  });

  it("clamps out-of-range technique progress", () => {
    expect(getTechniqueAnimationState(-1)).toEqual({ opacity: 0, scale: 0.5 });
    expect(getTechniqueAnimationState(NaN)).toEqual({ opacity: 0, scale: 1.2 });
  });

  it("falls back to primary text colors for unknown feedback types", () => {
    const unknown = "mystery" as never;
    expect(getFeedbackColor(unknown)).toBe(hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY));
    expect(getGlowColor(unknown)).toBe(hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, 0.4));
    expect(getFeedbackColor("critical")).not.toBe(getFeedbackColor(unknown));
  });
});

describe("TechniqueName completion lifecycle", () => {
  beforeEach(() => {
    frameCallbacks.length = 0;
  });

  it("fires onComplete exactly once, however many frames run after completion", () => {
    const onComplete = vi.fn();
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    try {
      render(
        <TechniqueName
          korean="천둥벽력"
          english="Thunder Strike"
          duration={2000}
          onComplete={onComplete}
        />,
      );
      const runFrame = () => act(() => frameCallbacks.forEach((cb) => cb()));

      runFrame();
      expect(onComplete).not.toHaveBeenCalled();

      nowSpy.mockReturnValue(1_002_000);
      runFrame();
      runFrame();
      runFrame();
      // Regression: onComplete previously fired on every frame post-completion.
      expect(onComplete).toHaveBeenCalledTimes(1);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("completes immediately for a non-positive duration", () => {
    const onComplete = vi.fn();
    render(
      <TechniqueName korean="기본공격" english="Basic Attack" duration={0} onComplete={onComplete} />,
    );
    act(() => frameCallbacks.forEach((cb) => cb()));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
