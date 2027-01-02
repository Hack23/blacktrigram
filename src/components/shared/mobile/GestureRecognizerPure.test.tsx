/**
 * Tests for GestureRecognizerPure — renders the real component and drives
 * the underlying `useTouchControls` hook with document-level touch events
 * (touchstart → touchend swipe). Replaces the previous suite, which never
 * rendered the component and only asserted props objects it built itself.
 *
 * @module shared/mobile/GestureRecognizerPure.test
 * @category Testing
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GestureRecognizerPure } from "./GestureRecognizerPure";

function touch(x: number, y: number): Touch {
  return { clientX: x, clientY: y } as Touch;
}

function dispatchSwipe(from: [number, number], to: [number, number]): void {
  fireEvent(
    document,
    new TouchEvent("touchstart", { touches: [touch(...from)] }),
  );
  fireEvent(
    document,
    new TouchEvent("touchend", { changedTouches: [touch(...to)] }),
  );
}

describe("GestureRecognizerPure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("reports a right swipe and shows its feedback indicator", () => {
    const onGesture = vi.fn();
    render(<GestureRecognizerPure onGesture={onGesture} />);

    dispatchSwipe([100, 100], [260, 105]);

    expect(onGesture).toHaveBeenCalledTimes(1);
    expect(onGesture).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "swipe-right",
        startX: 100,
        startY: 100,
        endX: 260,
        endY: 105,
      }),
    );
    expect(screen.getByTestId("gesture-feedback-pure-0")).toBeTruthy();
  });

  it("reports a two-finger tap immediately on touchstart", () => {
    const onGesture = vi.fn();
    render(<GestureRecognizerPure onGesture={onGesture} />);

    fireEvent(
      document,
      new TouchEvent("touchstart", {
        touches: [touch(50, 50), touch(80, 80)],
      }),
    );

    expect(onGesture).toHaveBeenCalledWith(
      expect.objectContaining({ type: "two-finger-tap" }),
    );
  });

  it("does not report gestures while disabled", () => {
    const onGesture = vi.fn();
    render(<GestureRecognizerPure onGesture={onGesture} enabled={false} />);

    dispatchSwipe([100, 100], [260, 100]);
    expect(onGesture).not.toHaveBeenCalled();
  });

  it("honours a custom minimum swipe distance", () => {
    const onGesture = vi.fn();
    render(
      <GestureRecognizerPure onGesture={onGesture} minSwipeDistance={300} />,
    );

    // 160px swipe is below the 300px threshold: a tap, not a swipe.
    dispatchSwipe([100, 100], [260, 100]);
    expect(onGesture).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "swipe-right" }),
    );
  });

  it("shows the instructions panel by default and hides it when opted out", () => {
    const { rerender } = render(<GestureRecognizerPure onGesture={vi.fn()} />);
    expect(screen.getByTestId("gesture-instructions-pure")).toBeTruthy();

    rerender(
      <GestureRecognizerPure onGesture={vi.fn()} showInstructions={false} />,
    );
    expect(screen.queryByTestId("gesture-instructions-pure")).toBeNull();
  });

  it("renders nothing when feedback is disabled but still reports gestures", () => {
    const onGesture = vi.fn();
    render(
      <GestureRecognizerPure onGesture={onGesture} showFeedback={false} />,
    );
    expect(screen.queryByTestId("gesture-recognizer-pure")).toBeNull();

    dispatchSwipe([100, 100], [260, 100]);
    expect(onGesture).toHaveBeenCalledWith(
      expect.objectContaining({ type: "swipe-right" }),
    );
  });

  it("ages feedback on the 100ms interval and expires it after 1s", () => {
    vi.useFakeTimers();
    const onGesture = vi.fn();
    render(<GestureRecognizerPure onGesture={onGesture} />);

    dispatchSwipe([100, 100], [260, 105]);
    expect(screen.getByTestId("gesture-feedback-pure-0")).toBeTruthy();

    // Interval ticks with the entry still alive: age advances in place.
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.getByTestId("gesture-feedback-pure-0")).toBeTruthy();

    // Past the 1000ms lifetime the filter branch drops the entry.
    act(() => { vi.advanceTimersByTime(800); });
    expect(screen.queryByTestId("gesture-feedback-pure-0")).toBeNull();
  });
});
