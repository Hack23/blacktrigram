/**
 * Tests for usePressControls — the shared pointer-first press lifecycle
 * used by every mobile button. Previously only covered indirectly
 * through MobileControlsPure/StanceWheel suites; the mouse/touch
 * fallback arms and disabled-end semantics had no direct tests.
 *
 * @module shared/mobile/usePressControls.test
 * @category Tests
 * @korean 버튼프레스훅테스트
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePressControls } from "./usePressControls";

interface ProbeProps {
  onStart: () => void;
  onEnd: () => void;
  disabled?: boolean;
}

const Probe: React.FC<ProbeProps> = ({ onStart, onEnd, disabled }) => {
  const handlers = usePressControls({ onStart, onEnd, disabled });
  return (
    <button type="button" data-testid="probe" {...handlers}>
      press me
    </button>
  );
};

function renderProbe(overrides: Partial<ProbeProps> = {}) {
  const onStart = overrides.onStart ?? vi.fn();
  const onEnd = overrides.onEnd ?? vi.fn();
  const utils = render(
    <Probe onStart={onStart} onEnd={onEnd} disabled={overrides.disabled} />,
  );
  return { ...utils, onStart, onEnd, button: screen.getByTestId("probe") };
}

afterEach(() => {
  cleanup();
});

describe("usePressControls mouse/touch fallback path", () => {
  it("starts on mouseDown and ends on mouseUp/mouseLeave", () => {
    const { button, onStart, onEnd } = renderProbe();
    fireEvent.mouseDown(button);
    fireEvent.mouseUp(button);
    fireEvent.mouseDown(button);
    fireEvent.mouseLeave(button);
    expect(onStart).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("starts on touchStart and ends on touchEnd/touchCancel", () => {
    const { button, onStart, onEnd } = renderProbe();
    fireEvent.touchStart(button);
    fireEvent.touchEnd(button);
    fireEvent.touchStart(button);
    fireEvent.touchCancel(button);
    expect(onStart).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("prevents the context menu", () => {
    const { button, onStart } = renderProbe();
    const notPrevented = fireEvent.contextMenu(button);
    expect(notPrevented).toBe(false); // fireEvent returns false if prevented
    expect(onStart).not.toHaveBeenCalled();
  });
});

describe("usePressControls pointer path", () => {
  it("suppresses synthesised mouse events after a pointer press", () => {
    const { button, onStart, onEnd } = renderProbe();
    fireEvent.pointerDown(button, { pointerId: 7 });
    fireEvent.mouseDown(button); // synthesised after touch — must be inert
    fireEvent.pointerUp(button, { pointerId: 7 });
    fireEvent.mouseUp(button); // inert too
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("ends on pointerCancel", () => {
    const { button, onStart, onEnd } = renderProbe();
    fireEvent.pointerDown(button, { pointerId: 3 });
    fireEvent.pointerCancel(button, { pointerId: 3 });
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe("usePressControls disabled semantics", () => {
  it("suppresses starts while disabled but still reports ends", () => {
    const { button, onStart, onEnd } = renderProbe({ disabled: true });
    fireEvent.pointerDown(button, { pointerId: 1 });
    fireEvent.pointerUp(button, { pointerId: 1 });
    expect(onStart).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("reports end when disabled flips mid-press (round ends during hold)", () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const { rerender, button } = renderProbe({ onStart, onEnd });
    fireEvent.pointerDown(button, { pointerId: 1 });
    expect(onStart).toHaveBeenCalledTimes(1);

    rerender(<Probe onStart={onStart} onEnd={onEnd} disabled />);
    fireEvent.pointerUp(button, { pointerId: 1 });
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe("usePressControls latest-callback refs", () => {
  it("invokes the newest onStart after re-render, not the stale closure", () => {
    const first = vi.fn();
    const second = vi.fn();
    const onEnd = vi.fn();
    const { rerender, button } = renderProbe({ onStart: first, onEnd });

    rerender(<Probe onStart={second} onEnd={onEnd} />);
    fireEvent.mouseDown(button);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
