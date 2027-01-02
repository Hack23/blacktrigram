/**
 * Tests for the shared react-three-fiber test harness.
 *
 * The harness replaces useFrame with manually driven callbacks so the
 * 3D component suites can execute frame logic deterministically. Its own
 * semantics (single registration per instance, latest-callback-wins,
 * clock control) are therefore load-bearing test infrastructure and are
 * verified here directly.
 *
 * @module test/r3fTestHarness.test
 * @category Tests
 * @korean 스리디테스트하네스테스트
 */

import { cleanup, render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MockCanvas,
  MockHtml,
  MockText,
  dreiMock,
  fiberMock,
  mockCanvasGl,
  mockRootState,
  mockUseThree,
  registeredFrameCount,
  resetFrameCallbacks,
  runFrames,
  setElapsedTime,
  useMockFrame,
  type FrameCallback,
} from "./r3fTestHarness";

const Probe: React.FC<{ callback: FrameCallback }> = ({ callback }) => {
  useMockFrame(callback);
  return null;
};

describe("r3fTestHarness frame driving", () => {
  beforeEach(() => {
    resetFrameCallbacks();
  });

  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
  });

  it("registers one callback per mounted probe and unregisters on unmount", () => {
    const callback = vi.fn();
    const { unmount } = render(<Probe callback={callback} />);
    expect(registeredFrameCount()).toBe(1);

    unmount();
    expect(registeredFrameCount()).toBe(0);

    runFrames();
    expect(callback).not.toHaveBeenCalled();
  });

  it("invokes the latest callback after re-render without stacking registrations", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Probe callback={first} />);
    rerender(<Probe callback={second} />);

    expect(registeredFrameCount()).toBe(1);
    runFrames(1 / 60);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("advances the virtual clock by delta per frame", () => {
    const seen: Array<{ elapsed: number; delta: number }> = [];
    render(
      <Probe
        callback={(state, delta) => {
          seen.push({ elapsed: state.clock.elapsedTime, delta });
        }}
      />,
    );

    runFrames(0.1, 3);
    expect(seen.map((s) => s.elapsed)).toEqual([
      expect.closeTo(0.1, 10),
      expect.closeTo(0.2, 10),
      expect.closeTo(0.3, 10),
    ]);
    expect(seen.every((s) => s.delta === 0.1)).toBe(true);
  });

  it("respects setElapsedTime and resetFrameCallbacks rewinds the clock", () => {
    const elapsedValues: number[] = [];
    render(
      <Probe
        callback={(state) => {
          elapsedValues.push(state.clock.elapsedTime);
        }}
      />,
    );

    setElapsedTime(5);
    runFrames(0.5);
    expect(elapsedValues).toEqual([expect.closeTo(5.5, 10)]);

    resetFrameCallbacks();
    expect(registeredFrameCount()).toBe(0);

    // Re-register after reset: the clock restarts from zero.
    render(
      <Probe
        callback={(state) => {
          elapsedValues.push(state.clock.elapsedTime);
        }}
      />,
    );
    runFrames(0.25);
    expect(elapsedValues[1]).toBeCloseTo(0.25, 10);
  });

  it("hands callbacks a complete root-state-shaped argument", () => {
    let receivedState: Parameters<FrameCallback>[0] | undefined;
    render(
      <Probe
        callback={(state) => {
          receivedState = state;
        }}
      />,
    );
    runFrames();
    expect(receivedState?.size).toEqual({ width: 800, height: 600 });
    expect(receivedState?.clock.elapsedTime).toBeCloseTo(1 / 60, 10);
    expect(receivedState?.camera).toBeDefined();
    expect(receivedState?.gl).toBeDefined();
    expect(receivedState?.scene).toBeDefined();
    expect(receivedState?.viewport).toBeDefined();
  });
});

describe("r3fTestHarness mocks", () => {
  afterEach(() => {
    cleanup();
    resetFrameCallbacks();
  });

  it("renders MockCanvas children inside a testid wrapper", () => {
    const { container, getByText } = render(
      <MockCanvas>
        <span>inner</span>
      </MockCanvas>,
    );
    expect(container.querySelector('[data-testid="three-canvas"]')).not.toBeNull();
    expect(getByText("inner")).toBeInTheDocument();
  });

  it("invokes Canvas onCreated once with the stub GL", () => {
    const onCreated = vi.fn();
    render(
      <MockCanvas onCreated={onCreated}>
        <span>inner</span>
      </MockCanvas>,
    );
    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(onCreated).toHaveBeenCalledWith({ gl: mockCanvasGl });
  });

  it("passes Html/Text children through", () => {
    const { getByText } = render(
      <>
        <MockHtml>
          <span>html-child</span>
        </MockHtml>
        <MockText>text-child</MockText>
      </>,
    );
    expect(getByText("html-child")).toBeInTheDocument();
    expect(getByText("text-child")).toBeInTheDocument();
  });

  it("selects from the mock root state via mockUseThree", () => {
    expect(mockUseThree()).toBe(mockRootState);
    expect(mockUseThree((s) => s.size.width)).toBe(800);
    expect(mockRootState.clock.elapsedTime).toBe(0);
  });

  it("exposes fiber/drei mock surfaces used by vi.mock factories", () => {
    expect(fiberMock.Canvas).toBe(MockCanvas);
    expect(fiberMock.useFrame).toBe(useMockFrame);
    expect(fiberMock.useLoader()).toEqual({});
    expect(() => fiberMock.createRoot().render()).not.toThrow();
    expect(dreiMock.Html).toBe(MockHtml);
    expect(dreiMock.Text).toBe(MockText);
    expect(dreiMock.useTexture()).toEqual({});
    expect(dreiMock.useHelper()).toBeUndefined();
  });
});
