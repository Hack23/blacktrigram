/**
 * Direct tests for useSlidingPad. The hook was previously covered only
 * indirectly through MobileControlsPure suites (~71%), leaving the
 * second-pointer ownership, mouse/touch fallback arms, keyboard
 * takeover, and disable-mid-drag release unexecuted.
 *
 * @module shared/mobile/useSlidingPad.test
 * @category Tests
 * @korean 슬라이딩패드훅테스트
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSlidingPad } from "./useSlidingPad";
import type { Direction, DPadEventType } from "./dpadDirection";

type OnMove = (direction: Direction | null, eventType: DPadEventType) => void;

interface ProbeProps {
  onMove: OnMove;
  disabled?: boolean;
  haptics?: boolean;
}

const Probe: React.FC<ProbeProps> = ({ onMove, disabled, haptics = false }) => {
  const { activeDirection, nubRef, padHandlers } = useSlidingPad({
    onMove,
    disabled,
    getPadSizePx: () => 200,
    haptics,
  });
  return (
    <div>
      <div data-testid="pad" tabIndex={0} {...padHandlers} />
      <div data-testid="nub" ref={nubRef} />
      <div data-testid="dir">{activeDirection ?? "none"}</div>
    </div>
  );
};

/** 200×200 pad centred at (100, 100) for predictable offsets. */
function stubRect(el: HTMLElement): void {
  el.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 200,
      height: 200,
      right: 200,
      bottom: 200,
      toJSON: () => ({}),
    }) as DOMRect;
}

function renderPad(overrides: Partial<ProbeProps> = {}) {
  const onMove = (overrides.onMove ?? vi.fn()) as OnMove;
  const utils = render(
    <Probe onMove={onMove} disabled={overrides.disabled} haptics={overrides.haptics} />,
  );
  const pad = screen.getByTestId("pad");
  stubRect(pad);
  return { ...utils, onMove, pad };
}

const pointer = (id: number, x: number, y: number) => ({
  pointerId: id,
  clientX: x,
  clientY: y,
});

afterEach(() => {
  cleanup();
});

describe("useSlidingPad pointer drag", () => {
  it("steers right → up-right → deadzone with edge-triggered emissions", () => {
    const { pad, onMove } = renderPad();

    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenCalledWith("right", "start");
    expect(screen.getByTestId("dir")).toHaveTextContent("right");
    expect(screen.getByTestId("nub").style.transform).toContain("translate(80px)");

    fireEvent.pointerMove(pad, pointer(1, 160, 40));
    expect(onMove).toHaveBeenLastCalledWith("up-right", "start");

    // Into the deadzone: single end, nub drifts damped toward centre.
    fireEvent.pointerMove(pad, pointer(1, 108, 100));
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
    expect(screen.getByTestId("dir")).toHaveTextContent("none");

    // Release after neutral emits nothing further.
    const calls = vi.mocked(onMove).mock.calls.length;
    fireEvent.pointerUp(pad, pointer(1, 108, 100));
    expect(vi.mocked(onMove).mock.calls.length).toBe(calls);
  });

  it("ends on pointerUp from an active direction and resets the nub", () => {
    const { pad, onMove } = renderPad();
    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    fireEvent.pointerUp(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
    expect(screen.getByTestId("nub").style.transform).toContain("translate(0px)");
  });

  it("ends on pointerCancel", () => {
    const { pad, onMove } = renderPad();
    fireEvent.pointerDown(pad, pointer(1, 100, 20));
    expect(onMove).toHaveBeenCalledWith("up", "start");
    fireEvent.pointerCancel(pad, pointer(1, 100, 20));
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("ignores a second pointer while the first owns the pad", () => {
    const { pad, onMove } = renderPad();
    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    fireEvent.pointerDown(pad, pointer(2, 100, 20));
    fireEvent.pointerMove(pad, pointer(2, 100, 20));
    expect(screen.getByTestId("dir")).toHaveTextContent("right");

    // Releasing the ignored pointer must not end the first thumb's drag.
    fireEvent.pointerUp(pad, pointer(2, 100, 20));
    expect(screen.getByTestId("dir")).toHaveTextContent("right");

    fireEvent.pointerUp(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("does not start while disabled, and releases when disabled mid-drag", () => {
    const disabledPad = renderPad({ disabled: true });
    fireEvent.pointerDown(disabledPad.pad, pointer(1, 180, 100));
    expect(disabledPad.onMove).not.toHaveBeenCalled();
    disabledPad.unmount();

    const onMove = vi.fn() as unknown as OnMove;
    const { pad, rerender } = renderPad({ onMove });
    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenCalledWith("right", "start");

    rerender(<Probe onMove={onMove} disabled />);
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
    expect(screen.getByTestId("dir")).toHaveTextContent("none");
  });

  it("suppresses synthesised mouse events once pointer input was seen", () => {
    const { pad, onMove } = renderPad();
    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    fireEvent.mouseDown(pad, { clientX: 100, clientY: 20 });
    expect(screen.getByTestId("dir")).toHaveTextContent("right");
    fireEvent.pointerUp(pad, pointer(1, 180, 100));

    // Pointer-seen is sticky for the mount: mouse fallback stays inert.
    vi.mocked(onMove).mockClear();
    fireEvent.mouseDown(pad, { clientX: 180, clientY: 100 });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("useSlidingPad mouse/touch fallbacks", () => {
  it("drags with mouse events and ends on mouseLeave", () => {
    const { pad, onMove } = renderPad();
    fireEvent.mouseDown(pad, { clientX: 180, clientY: 100 });
    expect(onMove).toHaveBeenCalledWith("right", "start");
    fireEvent.mouseMove(pad, { clientX: 100, clientY: 20 });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");
    fireEvent.mouseLeave(pad);
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("ends a mouse drag on mouseUp", () => {
    const { pad, onMove } = renderPad();
    fireEvent.mouseDown(pad, { clientX: 180, clientY: 100 });
    fireEvent.mouseUp(pad, { clientX: 180, clientY: 100 });
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("drags with touch events and ends on touchEnd/touchCancel", () => {
    const { pad, onMove } = renderPad();
    fireEvent.touchStart(pad, { touches: [{ clientX: 180, clientY: 100 }] });
    expect(onMove).toHaveBeenCalledWith("right", "start");
    fireEvent.touchMove(pad, { touches: [{ clientX: 100, clientY: 20 }] });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");
    fireEvent.touchEnd(pad);
    expect(onMove).toHaveBeenLastCalledWith(null, "end");

    fireEvent.touchStart(pad, { touches: [{ clientX: 20, clientY: 100 }] });
    expect(onMove).toHaveBeenLastCalledWith("left", "start");
    fireEvent.touchCancel(pad);
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("ignores empty touch lists", () => {
    const { pad, onMove } = renderPad();
    fireEvent.touchStart(pad, { touches: [] });
    fireEvent.touchMove(pad, { touches: [] });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("useSlidingPad keyboard", () => {
  it("combines held arrow keys into diagonals and releases on keyup", () => {
    const { pad, onMove } = renderPad();

    fireEvent.keyDown(pad, { key: "ArrowRight" });
    expect(onMove).toHaveBeenCalledWith("right", "start");
    expect(screen.getByTestId("nub").style.transform).toContain("translate(64px)");

    fireEvent.keyDown(pad, { key: "ArrowUp" });
    expect(onMove).toHaveBeenLastCalledWith("up-right", "start");

    fireEvent.keyUp(pad, { key: "ArrowRight" });
    expect(onMove).toHaveBeenLastCalledWith("up", "start");

    fireEvent.keyUp(pad, { key: "ArrowUp" });
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
    expect(screen.getByTestId("nub").style.transform).toContain("translate(0px)");
  });

  it("supports WASD and ignores non-pad keys and repeats", () => {
    const { pad, onMove } = renderPad();
    fireEvent.keyDown(pad, { key: "x" });
    expect(onMove).not.toHaveBeenCalled();

    fireEvent.keyDown(pad, { key: "d" });
    expect(onMove).toHaveBeenCalledWith("right", "start");
    vi.mocked(onMove).mockClear();

    fireEvent.keyDown(pad, { key: "d", repeat: true });
    expect(onMove).not.toHaveBeenCalled();

    fireEvent.keyUp(pad, { key: "d" });
    expect(onMove).toHaveBeenCalledWith(null, "end");
  });

  it("releases on blur and does not start while disabled", () => {
    const { pad, onMove } = renderPad();
    fireEvent.keyDown(pad, { key: "ArrowRight" });
    fireEvent.blur(pad);
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });

  it("ignores pad keys while disabled", () => {
    const { pad, onMove } = renderPad({ disabled: true });
    fireEvent.keyDown(pad, { key: "ArrowRight" });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("useSlidingPad misc", () => {
  it("prevents the context menu", () => {
    const { pad } = renderPad();
    expect(fireEvent.contextMenu(pad)).toBe(false);
  });

  it("still emits starts when haptics are enabled (default path)", () => {
    const { pad, onMove } = renderPad({ haptics: true });
    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenCalledWith("right", "start");
  });

  it("exposed release() ends the active direction", () => {
    const onMove = vi.fn() as unknown as OnMove;
    const captured: { fn: (() => void) | null } = { fn: null };
    const Capture: React.FC = () => {
      const { padHandlers, release } = useSlidingPad({
        onMove,
        getPadSizePx: () => 200,
        haptics: false,
      });
      captured.fn = release;
      return <div data-testid="pad2" {...padHandlers} />;
    };
    render(<Capture />);
    const pad = screen.getByTestId("pad2");
    stubRect(pad);

    fireEvent.pointerDown(pad, pointer(1, 180, 100));
    expect(onMove).toHaveBeenCalledWith("right", "start");

    captured.fn?.();
    expect(onMove).toHaveBeenLastCalledWith(null, "end");
  });
});
