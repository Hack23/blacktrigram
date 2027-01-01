/**
 * Tests for AccelerationUpdater (useFrame-driven speed reporting).
 *
 * The @react-three/fiber useFrame hook is mocked to capture the frame
 * callback, which the tests then invoke directly with synthetic deltas.
 * performance.now is stubbed so the 100ms reporting throttle is controlled
 * deterministically by advancing a fake clock.
 */

import { render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccelerationUpdater } from "./AccelerationUpdater";
import {
  ACCELERATION_CONSTANTS,
} from "./accelerationUtils";
import {
  BASE_RUN_SPEED_MPS,
  BASE_WALK_SPEED_MPS,
} from "@/types/physicsConstants";

type FrameCallback = (state: unknown, delta: number) => void;

const hoisted = vi.hoisted(() => ({
  frameCallback: undefined as FrameCallback | undefined,
}));

vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: FrameCallback) => {
    hoisted.frameCallback = callback;
  },
}));

function runFrame(delta: number) {
  if (!hoisted.frameCallback) throw new Error("useFrame callback was not registered");
  hoisted.frameCallback({}, delta);
}

function makeRefs() {
  return {
    movementTimeRef: { current: 0 },
    lastDirectionRef: { current: { x: 0, y: 0 } },
  };
}

describe("AccelerationUpdater", () => {
  let now: number;
  let nowSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    hoisted.frameCallback = undefined;
    now = 1000; // comfortably past the initial lastUpdateTimeRef of 0
    nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now);
  });

  afterEach(() => {
    nowSpy.mockRestore();
  });

  it("renders nothing", () => {
    const refs = makeRefs();
    const { container } = render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 1, y: 0 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("reports walk speed and resets timers while not moving", () => {
    const refs = makeRefs();
    refs.movementTimeRef.current = 2.5;
    refs.lastDirectionRef.current = { x: 1, y: 0 };
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving={false}
        velocity={undefined}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
        walkSpeed={2}
        runSpeed={5}
      />
    );
    runFrame(0.016);

    expect(refs.movementTimeRef.current).toBe(0);
    expect(refs.lastDirectionRef.current).toEqual({ x: 0, y: 0 });
    // Last reported speed initializes to walkSpeed, so nothing to report.
    expect(onSpeedUpdate).not.toHaveBeenCalled();
  });

  it("treats zero velocity as not moving even when isMoving is true", () => {
    const refs = makeRefs();
    refs.movementTimeRef.current = 1.2;
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 0, y: 0 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
        walkSpeed={2}
        runSpeed={5}
      />
    );
    runFrame(0.016);

    expect(refs.movementTimeRef.current).toBe(0);
    expect(refs.lastDirectionRef.current).toEqual({ x: 0, y: 0 });
    expect(onSpeedUpdate).not.toHaveBeenCalled();
  });

  it("returns to walk speed after stopping once a faster speed was reported", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();
    const props = {
      movementTimeRef: refs.movementTimeRef,
      lastDirectionRef: refs.lastDirectionRef,
      onSpeedUpdate,
      walkSpeed: 2,
      runSpeed: 5,
    };

    const { rerender } = render(
      <AccelerationUpdater isMoving velocity={{ x: 1, y: 0 }} {...props} />
    );
    runFrame(0.5); // movementTime 0.5 -> speed 3.0 reported
    expect(onSpeedUpdate).toHaveBeenCalledWith(3);

    rerender(<AccelerationUpdater isMoving={false} velocity={undefined} {...props} />);
    runFrame(0.016);

    expect(onSpeedUpdate).toHaveBeenLastCalledWith(2);
    expect(onSpeedUpdate).toHaveBeenCalledTimes(2);
    expect(refs.movementTimeRef.current).toBe(0);
  });

  it("accumulates movement time and accelerates toward run speed", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 1, y: 0 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
        walkSpeed={2}
        runSpeed={5}
      />
    );

    runFrame(0.5);
    expect(refs.movementTimeRef.current).toBeCloseTo(0.5, 10);
    expect(refs.lastDirectionRef.current).toEqual({ x: 1, y: 0 });
    expect(onSpeedUpdate).toHaveBeenCalledWith(3); // 2 + (5-2) * (0.5/1.5)

    now += 150; // past the 100ms throttle
    runFrame(1.0); // total 1.5s -> full run speed
    expect(onSpeedUpdate).toHaveBeenLastCalledWith(5);
  });

  it("throttles reports to at most one per 100ms", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 1, y: 0 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
        walkSpeed={2}
        runSpeed={5}
      />
    );

    runFrame(0.5);
    expect(onSpeedUpdate).toHaveBeenCalledTimes(1);

    now += 50; // still inside the throttle window
    runFrame(0.5);
    expect(onSpeedUpdate).toHaveBeenCalledTimes(1);
    expect(refs.movementTimeRef.current).toBeCloseTo(1.0, 10); // time still accumulates

    now += 60; // 110ms since last report
    runFrame(0.1);
    expect(onSpeedUpdate).toHaveBeenCalledTimes(2);
    expect(onSpeedUpdate).toHaveBeenLastCalledWith(2 + 3 * (1.1 / 1.5));
  });

  it("suppresses reports whose change is below the speed epsilon", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 1, y: 0 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
        walkSpeed={2}
        runSpeed={5}
      />
    );

    runFrame(0.01); // speed 2.02, change 0.02 < 0.05 epsilon
    expect(refs.movementTimeRef.current).toBeCloseTo(0.01, 10);
    expect(onSpeedUpdate).not.toHaveBeenCalled();
  });

  it("resets accumulated time when direction reverses, and reports walk speed", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();
    const props = {
      movementTimeRef: refs.movementTimeRef,
      lastDirectionRef: refs.lastDirectionRef,
      onSpeedUpdate,
      walkSpeed: 2,
      runSpeed: 5,
    };

    const { rerender } = render(
      <AccelerationUpdater isMoving velocity={{ x: 1, y: 0 }} {...props} />
    );
    runFrame(0.75); // speed 3.5 reported
    expect(onSpeedUpdate).toHaveBeenLastCalledWith(3.5);

    rerender(<AccelerationUpdater isMoving velocity={{ x: -1, y: 0 }} {...props} />);
    now += 200;
    runFrame(0.5);

    expect(refs.movementTimeRef.current).toBe(0); // reset, delta not accumulated
    expect(refs.lastDirectionRef.current).toEqual({ x: -1, y: 0 });
    expect(onSpeedUpdate).toHaveBeenLastCalledWith(2);
  });

  it("keeps accumulating across a direction change within 45 degrees", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();
    const props = {
      movementTimeRef: refs.movementTimeRef,
      lastDirectionRef: refs.lastDirectionRef,
      onSpeedUpdate,
      walkSpeed: 2,
      runSpeed: 5,
    };

    const { rerender } = render(
      <AccelerationUpdater isMoving velocity={{ x: 1, y: 0 }} {...props} />
    );
    runFrame(0.3);

    // (2,1) is ~26.6° from (1,0): comfortably inside the 45° consistency cone.
    // (Exactly 45° is avoided: cos computed as 1/√2 lands 1 ulp below
    // Math.cos(Math.PI/4), so the >= check rejects it.)
    rerender(<AccelerationUpdater isMoving velocity={{ x: 2, y: 1 }} {...props} />);
    runFrame(0.3);

    expect(refs.movementTimeRef.current).toBeCloseTo(0.6, 10);
    expect(refs.lastDirectionRef.current).toEqual({ x: 2, y: 1 });
  });

  it("uses the default walk/run speeds when none are provided", () => {
    const refs = makeRefs();
    const onSpeedUpdate = vi.fn();

    render(
      <AccelerationUpdater
        isMoving
        velocity={{ x: 0, y: 1 }}
        movementTimeRef={refs.movementTimeRef}
        lastDirectionRef={refs.lastDirectionRef}
        onSpeedUpdate={onSpeedUpdate}
      />
    );

    expect(ACCELERATION_CONSTANTS.DEFAULT_WALK_SPEED).toBe(BASE_WALK_SPEED_MPS);
    expect(ACCELERATION_CONSTANTS.DEFAULT_RUN_SPEED).toBe(BASE_RUN_SPEED_MPS);

    runFrame(ACCELERATION_CONSTANTS.TIME_TO_RUN);
    expect(onSpeedUpdate).toHaveBeenCalledWith(BASE_RUN_SPEED_MPS);
  });
});
