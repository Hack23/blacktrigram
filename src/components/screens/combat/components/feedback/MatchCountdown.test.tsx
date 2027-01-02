/**
 * Tests for MatchCountdown component
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatchCountdown } from "./MatchCountdown";

const audioState = vi.hoisted(() => ({
  isAudioReady: true,
  playSFX: vi.fn(),
  fadeIn: vi.fn(() => Promise.resolve()),
  fadeOut: vi.fn(() => Promise.resolve()),
}));

// Mock Audio Provider (stable identity + shared spy assertions)
vi.mock("../../../../../audio/AudioProvider", () => ({
  useAudio: () => audioState,
}));

// Mock hook functions
const mockStartCountdown = vi.fn();
const mockSkipCountdown = vi.fn();

let mockHookState: {
  state: "ready" | "counting" | "fight" | "complete";
  currentNumber: number;
  startCountdown: typeof mockStartCountdown;
  skipCountdown: typeof mockSkipCountdown;
  resetCountdown: ReturnType<typeof vi.fn>;
  isActive: boolean;
} = {
  state: "ready",
  currentNumber: 3,
  startCountdown: mockStartCountdown,
  skipCountdown: mockSkipCountdown,
  resetCountdown: vi.fn(),
  isActive: true,
};

// Helper to get a fresh copy of mock state
const getMockHookState = () => ({ ...mockHookState });

// Mock useMatchCountdown hook
vi.mock("../../../../../hooks/useMatchCountdown", () => ({
  useMatchCountdown: () => getMockHookState(),
}));

beforeEach(() => {
  vi.useFakeTimers();
  audioState.playSFX.mockClear();
  audioState.isAudioReady = true;
  mockStartCountdown.mockClear();
  mockSkipCountdown.mockClear();

  // Reset to default state
  mockHookState = {
    state: "ready",
    currentNumber: 3,
    startCountdown: mockStartCountdown,
    skipCountdown: mockSkipCountdown,
    resetCountdown: vi.fn(),
    isActive: true,
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("MatchCountdown", () => {
  it("should render countdown overlay when active", () => {
    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    const overlay = screen.getByTestId("match-countdown");
    expect(overlay).toBeInTheDocument();
  });

  it("should display bilingual text", () => {
    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    const countdownText = screen.getByTestId("countdown-text");
    expect(countdownText).toBeInTheDocument();
    // Should contain both Korean and English text
    expect(countdownText.textContent).toMatch(/준비\?/);
    expect(countdownText.textContent).toMatch(/Ready\?/);
  });

  it("should start countdown on mount", () => {
    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    expect(mockStartCountdown).toHaveBeenCalledTimes(1);
  });

  it("should adapt for mobile screens", () => {
    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={true} />);

    // Check that mobile-specific styles are applied
    const countdownText = screen.getByTestId("countdown-text");
    expect(countdownText).toHaveStyle({
      fontSize: expect.stringContaining("px"),
    });
  });

  it("should show skip button when enabled and not in fight state", () => {
    const onComplete = vi.fn();
    const onSkip = vi.fn();
    render(
      <MatchCountdown
        onComplete={onComplete}
        isMobile={false}
        showSkip={true}
        onSkip={onSkip}
      />,
    );

    const skipButton = screen.queryByTestId("skip-countdown-button");
    expect(skipButton).toBeInTheDocument();
  });

  it("should not show skip button when disabled", () => {
    const onComplete = vi.fn();
    render(
      <MatchCountdown
        onComplete={onComplete}
        isMobile={false}
        showSkip={false}
      />,
    );

    const skipButton = screen.queryByTestId("skip-countdown-button");
    expect(skipButton).toBeNull();
  });

  it("should not render when countdown is not active", () => {
    // Set mock to inactive state
    mockHookState.isActive = false;

    const onComplete = vi.fn();
    const { container } = render(
      <MatchCountdown onComplete={onComplete} isMobile={false} />,
    );

    // Should not render content when not active (returns null)
    expect(container.firstChild).toBeNull();
  });

  it("should apply Korean cyberpunk styling", () => {
    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    const overlay = screen.getByTestId("match-countdown");

    // Check for cyberpunk background
    expect(overlay).toHaveStyle({
      position: "fixed",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      zIndex: "1000",
    });
  });

  it("should display countdown number", () => {
    mockHookState.state = "counting";
    mockHookState.currentNumber = 3;

    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    const countdownText = screen.getByTestId("countdown-text");
    expect(countdownText.textContent).toMatch(/3/);
  });

  it("should display fight announcement", () => {
    mockHookState.state = "fight";

    const onComplete = vi.fn();
    render(<MatchCountdown onComplete={onComplete} isMobile={false} />);

    const countdownText = screen.getByTestId("countdown-text");
    expect(countdownText.textContent).toMatch(/전투!/);
    expect(countdownText.textContent).toMatch(/Fight!/);
  });

  it("plays attack_light while counting and attack_heavy on fight", () => {
    mockHookState.state = "counting";
    mockHookState.currentNumber = 2;
    const { rerender } = render(<MatchCountdown onComplete={vi.fn()} isMobile={false} />);
    expect(audioState.playSFX).toHaveBeenCalledWith("attack_light");

    mockHookState.state = "fight";
    rerender(<MatchCountdown onComplete={vi.fn()} isMobile={false} />);
    expect(audioState.playSFX).toHaveBeenCalledWith("attack_heavy");
  });

  it("plays no countdown SFX while audio is not ready", () => {
    audioState.isAudioReady = false;
    mockHookState.state = "fight";
    render(<MatchCountdown onComplete={vi.fn()} isMobile={false} />);
    expect(audioState.playSFX).not.toHaveBeenCalled();
  });

  it("renders nothing for the complete state even while active", () => {
    mockHookState.state = "complete";
    mockHookState.isActive = true;
    const { container } = render(<MatchCountdown onComplete={vi.fn()} isMobile={false} />);
    expect(container.firstChild).toBeNull();
  });

  it("skips the countdown via button and invokes onSkip", () => {
    const onSkip = vi.fn();
    mockHookState.state = "counting";
    render(
      <MatchCountdown onComplete={vi.fn()} isMobile={false} showSkip onSkip={onSkip} />,
    );
    fireEvent.click(screen.getByTestId("skip-countdown-button"));
    expect(mockSkipCountdown).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("animates the skip button on hover/focus and resets on leave/blur", () => {
    mockHookState.state = "counting";
    render(
      <MatchCountdown onComplete={vi.fn()} isMobile={false} showSkip />,
    );
    const btn = screen.getByTestId("skip-countdown-button");

    fireEvent.mouseEnter(btn);
    expect(btn.style.transform).toBe("scale(1.05)");
    expect(btn.style.boxShadow).not.toBe("none");

    fireEvent.mouseLeave(btn);
    expect(btn.style.transform).toBe("scale(1)");
    expect(btn.style.boxShadow).toBe("none");

    fireEvent.focus(btn);
    expect(btn.style.transform).toBe("scale(1.05)");
    expect(btn.style.outlineStyle).not.toBe("none");

    fireEvent.blur(btn);
    expect(btn.style.transform).toBe("scale(1)");
    expect(btn.style.boxShadow).toBe("none");
  });

  it("uses larger fight typography on desktop and mobile", () => {
    mockHookState.state = "fight";
    const desktop = render(<MatchCountdown onComplete={vi.fn()} isMobile={false} />);
    expect(screen.getByTestId("countdown-text").style.fontSize).toBe("120px");
    desktop.unmount();

    render(<MatchCountdown onComplete={vi.fn()} isMobile />);
    expect(screen.getByTestId("countdown-text").style.fontSize).toBe("72px");
  });
});
