/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * Shared react-three-fiber test harness.
 *
 * Existing component tests mock `@react-three/fiber` with `useFrame: vi.fn()`
 * (a no-op), so every frame-driven branch (particle physics, pulsing,
 * fade-outs, FPS sampling) stayed unexecuted — hence ~3-20% coverage on the
 * 3D effect components despite hundreds of smoke-test lines.
 *
 * This harness captures `useFrame` callbacks instead, so tests can drive
 * deterministic frames via `runFrames()`. Usage in a test file:
 *
 * ```ts
 * vi.mock("@react-three/fiber", async () => {
 *   const h = await import("../../../test/r3fTestHarness");
 *   return h.fiberMock;
 * });
 * vi.mock("@react-three/drei", async () => {
 *   const h = await import("../../../test/r3fTestHarness");
 *   return h.dreiMock;
 * });
 * import { runFrames, resetFrameCallbacks } from "../../../test/r3fTestHarness";
 * ```
 *
 * Components under test render into plain DOM (R3F intrinsics such as
 * `<mesh>` become unknown DOM elements; the vitest config already
 * suppresses the resulting React warnings). Assertions therefore target
 * DOM-visible behavior (text, styles, callbacks) plus the pure helpers the
 * components delegate their frame math to.
 */

import React, { useEffect, useRef } from "react";
import { vi } from "vitest";

export type FrameCallback = (
  state: {
    clock: { elapsedTime: number };
    camera: Record<string, unknown>;
    gl: Record<string, unknown>;
    scene: Record<string, unknown>;
    size: { width: number; height: number };
    viewport: Record<string, unknown>;
  },
  delta: number,
) => void;

const frameCallbacks = new Set<FrameCallback>();
let elapsedTime = 0;

/**
 * useFrame replacement: registers the callback for manual driving.
 * Mirrors real fiber semantics — one subscription per component instance,
 * always invoking the latest render's callback (a re-render must not stack
 * up duplicate subscriptions).
 */
export function useMockFrame(callback: FrameCallback): void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    // Update after every render (not during render) so runFrames always
    // invokes the latest callback while registering exactly once.
    callbackRef.current = callback;
    const wrapped: FrameCallback = (state, delta) =>
      callbackRef.current(state, delta);
    frameCallbacks.add(wrapped);
    return () => {
      frameCallbacks.delete(wrapped);
    };
  });
}

/** Run every registered frame callback `times` times, advancing the clock. */
export function runFrames(delta = 1 / 60, times = 1): void {
  for (let i = 0; i < times; i++) {
    elapsedTime += delta;
    const state = {
      clock: { elapsedTime },
      camera: {},
      gl: {},
      scene: {},
      size: { width: 800, height: 600 },
      viewport: {},
    };
    // Snapshot: callbacks may unregister themselves while running.
    [...frameCallbacks].forEach((callback) => callback(state, delta));
  }
}

/** Set the virtual clock (seconds) read by frame callbacks. */
export function setElapsedTime(seconds: number): void {
  elapsedTime = seconds;
}

/** Drop all registered callbacks and rewind the clock. Call in beforeEach. */
export function resetFrameCallbacks(): void {
  frameCallbacks.clear();
  elapsedTime = 0;
  mockCanvasGl.setClearColor.mockClear();
}

export function registeredFrameCount(): number {
  return frameCallbacks.size;
}

/** Stub WebGL renderer handed to Canvas `onCreated` callbacks. */
export const mockCanvasGl = {
  setClearColor: vi.fn(),
};

/** Canvas replacement: a plain div so children render into the DOM. */
export const MockCanvas: React.FC<{
  children?: React.ReactNode;
  onCreated?: (state: { gl: typeof mockCanvasGl }) => void;
}> = ({ children, onCreated }) => {
  const createdRef = useRef(false);
  useEffect(() => {
    // Real Canvas fires onCreated once after mount; several screens set
    // their clear color there, so invoke it (once) with the stub GL.
    if (!createdRef.current) {
      createdRef.current = true;
      onCreated?.({ gl: mockCanvasGl });
    }
  }, [onCreated]);
  return <div data-testid="three-canvas">{children}</div>;
};

/** Minimal root state handed to useThree selectors. */
export const mockRootState = {
  gl: {},
  camera: {},
  scene: {},
  size: { width: 800, height: 600 },
  viewport: {},
  clock: { elapsedTime: 0 },
};

export function mockUseThree<T>(selector?: (state: typeof mockRootState) => T): T {
  return selector ? selector(mockRootState) : (mockRootState as T);
}

/**
 * Module object for `vi.mock("@react-three/fiber", ...)` factories.
 * Extra members can be spread in per test file when a component needs more
 * of the fiber API (e.g. `useLoader`).
 */
export const fiberMock = {
  Canvas: MockCanvas,
  useFrame: useMockFrame,
  useThree: mockUseThree,
  useLoader: () => ({}),
  createRoot: () => ({ render: () => {} }),
};

/**
 * Html passthrough: drei's Html renders children into a DOM overlay.
 * When the caller passes a data-testid (real drei forwards it to the
 * overlay div), carry it on a wrapper div so tests can query the overlay;
 * otherwise render a bare fragment to keep existing structure assertions.
 */
export const MockHtml: React.FC<{
  children?: React.ReactNode;
  "data-testid"?: string;
}> = ({ children, "data-testid": testId }) =>
  testId ? <div data-testid={testId}>{children}</div> : <>{children}</>;

/** Text passthrough (troika Text in real drei). */
export const MockText: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => <span>{children}</span>;

const NullComponent = () => null;

/**
 * Module object for `vi.mock("@react-three/drei", ...)` factories.
 * Visual-only drei components render as nothing / passthrough children so
 * component logic around them still executes.
 */
export const dreiMock = {
  Html: MockHtml,
  Text: MockText,
  Billboard: MockHtml,
  Center: MockHtml,
  Float: MockHtml,
  Line: NullComponent,
  ContactShadows: NullComponent,
  Environment: NullComponent,
  Stars: NullComponent,
  Sparkles: NullComponent,
  Cloud: NullComponent,
  Sky: NullComponent,
  PerspectiveCamera: NullComponent,
  OrbitControls: NullComponent,
  useHelper: () => {},
  useTexture: () => ({}),
};
