/**
 * Tests for the body facing system.
 *
 * The pure angle helpers are not exported, so every behavior is pinned
 * through the public API: rotation speed caps, shortest-path wrapping,
 * head-offset clamping/smoothing, facing locks, and the 180° turn state
 * machine (including the turnStartTime === 0 edge case).
 */

import { describe, expect, it } from "vitest";
import type { BodyFacing } from "../core/types";
import {
  getHeadAngleRadians,
  lockFacing,
  unlockFacing,
  updateFacingTowardOpponent,
} from "./BodyFacingSystem";

function facing(overrides: Partial<BodyFacing> = {}): BodyFacing {
  return {
    currentAngle: 0,
    targetAngle: 0,
    rotationSpeed: 45,
    headAngleOffset: 0,
    isLocked: false,
    isTurning: false,
    ...overrides,
  };
}

describe("BodyFacingSystem rotation", () => {
  it("rotates toward the target capped by rotationSpeed * deltaTime", () => {
    const updated = updateFacingTowardOpponent(
      facing({ currentAngle: 10 }),
      { x: 0, y: 0 },
      // target angle: atan2(1, 0) = 90° is a turn trigger; use 80° via vector below
      { x: Math.cos((80 * Math.PI) / 180), y: Math.sin((80 * Math.PI) / 180) },
      1,
      1000,
    );

    expect(updated.currentAngle).toBeCloseTo(55, 6); // 10 + 45°/s * 1s
    expect(updated.targetAngle).toBeCloseTo(80, 6);
    // Head chases the remaining 25° gap, clamped/smoothed at 10% per update.
    expect(updated.headAngleOffset).toBeCloseTo(2.5, 6);
  });

  it("does not overshoot when the target is within one frame of travel", () => {
    const updated = updateFacingTowardOpponent(
      facing({ currentAngle: 80, headAngleOffset: 10 }),
      { x: 0, y: 0 },
      { x: 0, y: 1 }, // 90°
      1,
      1000,
    );

    expect(updated.currentAngle).toBe(90);
    // Remaining gap is zero, so the head offset decays by the smoothing factor.
    expect(updated.headAngleOffset).toBeCloseTo(9, 6);
  });

  it("takes the shortest path clockwise across the 360° wrap", () => {
    const updated = updateFacingTowardOpponent(
      facing({ currentAngle: 350 }),
      { x: 0, y: 0 },
      // 10° — only +20° away clockwise across the wrap (not -340°)
      { x: Math.cos((10 * Math.PI) / 180), y: Math.sin((10 * Math.PI) / 180) },
      1,
      1000,
    );

    expect(updated.currentAngle).toBeCloseTo(10, 6); // 350 + 20 wrapped
    expect(updated.isTurning).toBe(false);
  });

  it("takes the shortest path counter-clockwise across the wrap", () => {
    const updated = updateFacingTowardOpponent(
      facing({ currentAngle: 10 }),
      { x: 0, y: 0 },
      // 350° — only -20° away counter-clockwise across the wrap
      { x: Math.cos((350 * Math.PI) / 180), y: Math.sin((350 * Math.PI) / 180) },
      0.25,
      1000,
    );

    expect(updated.currentAngle).toBeCloseTo(358.75, 6); // 10 - 45°/s * 0.25s, wrapped
    expect(updated.isTurning).toBe(false);
    expect(updated.headAngleOffset).toBeLessThan(0);
  });

  it("clamps the head offset target to ±45°", () => {
    const right = updateFacingTowardOpponent(
      facing({ rotationSpeed: 0 }),
      { x: 0, y: 0 },
      { x: 0, y: 1 }, // 90° away; torso cannot move at speed 0
      1,
      1000,
    );
    expect(right.currentAngle).toBe(0);
    expect(right.headAngleOffset).toBeCloseTo(4.5, 6); // lerp(0, 45, 0.1)

    const left = updateFacingTowardOpponent(
      facing({ rotationSpeed: 0 }),
      { x: 0, y: 0 },
      { x: 0, y: -1 }, // -90°
      1,
      1000,
    );
    expect(left.headAngleOffset).toBeCloseTo(-4.5, 6);
  });

  it("faces the opponent's cardinal directions (Position.y is the Z axis)", () => {
    const cases = [
      { to: { x: 1, y: 0 }, expected: 0 },
      { to: { x: 0, y: 1 }, expected: 45 }, // capped at 45°/s * 1s
      { to: { x: 0, y: -1 }, expected: 315 }, // -45° wraps to 315
    ] as const;

    for (const { to, expected } of cases) {
      const updated = updateFacingTowardOpponent(
        facing(),
        { x: 0, y: 0 },
        to,
        1,
        1000,
      );
      expect(updated.currentAngle).toBe(expected);
    }
  });

  it("keeps the current angle when the opponent is at the same position", () => {
    // atan2(0, 0) === 0, so the target snaps to 0° rather than producing NaN.
    const updated = updateFacingTowardOpponent(
      facing({ currentAngle: 30 }),
      { x: 5, y: 5 },
      { x: 5, y: 5 },
      0.1,
      1000,
    );
    expect(Number.isFinite(updated.currentAngle)).toBe(true);
    expect(updated.currentAngle).toBeCloseTo(25.5, 6);
  });
});

describe("BodyFacingSystem 180° turns", () => {
  it("does not trigger a turn at exactly the 90° threshold", () => {
    const updated = updateFacingTowardOpponent(
      facing(),
      { x: 0, y: 0 },
      { x: 0, y: 1 }, // exactly 90°
      1,
      1000,
    );
    expect(updated.isTurning).toBe(false);
    expect(updated.currentAngle).toBe(45);
  });

  it("triggers a right turn beyond the threshold and holds the angle", () => {
    const updated = updateFacingTowardOpponent(
      facing(),
      { x: 0, y: 0 },
      { x: Math.cos((100 * Math.PI) / 180), y: Math.sin((100 * Math.PI) / 180) },
      1,
      1000,
    );

    expect(updated.isTurning).toBe(true);
    expect(updated.turnDirection).toBe("right");
    expect(updated.turnStartTime).toBe(1000);
    expect(updated.currentAngle).toBe(0); // held while the turn plays
    expect(updated.targetAngle).toBeCloseTo(100, 6);
  });

  it("triggers a left turn for counter-clockwise angles beyond the threshold", () => {
    const updated = updateFacingTowardOpponent(
      facing(),
      { x: 0, y: 0 },
      { x: -1, y: -0.1 }, // ≈186° clockwise == ≈-174° counter-clockwise
      1,
      1000,
    );
    expect(updated.isTurning).toBe(true);
    expect(updated.turnDirection).toBe("left");
  });

  it("keeps holding during the turn but tracks the newest target angle", () => {
    const turning = facing({
      isTurning: true,
      turnDirection: "right",
      turnStartTime: 1000,
      headAngleOffset: 20,
    });
    const updated = updateFacingTowardOpponent(
      turning,
      { x: 0, y: 0 },
      { x: -1, y: 0 }, // 180°
      1,
      1100, // 100ms into the 200ms turn
    );

    expect(updated.isTurning).toBe(true);
    expect(updated.currentAngle).toBe(0);
    expect(updated.targetAngle).toBe(180);
    expect(updated.headAngleOffset).toBe(20); // untouched mid-turn
  });

  it("snaps to the target when the 200ms turn completes", () => {
    const turning = facing({
      isTurning: true,
      turnDirection: "right",
      turnStartTime: 1000,
      headAngleOffset: 20,
    });
    const updated = updateFacingTowardOpponent(
      turning,
      { x: 0, y: 0 },
      { x: 0, y: 1 }, // 90°
      1,
      1200, // exactly 200ms elapsed
    );

    expect(updated.isTurning).toBe(false);
    expect(updated.currentAngle).toBe(90);
    expect(updated.targetAngle).toBe(90);
    expect(updated.headAngleOffset).toBe(0);
    expect(updated.turnDirection).toBeUndefined();
    expect(updated.turnStartTime).toBeUndefined();
  });

  it("completes a turn that started at timestamp 0 (epoch edge case)", () => {
    const turning = facing({
      isTurning: true,
      turnDirection: "left",
      turnStartTime: 0,
    });
    const updated = updateFacingTowardOpponent(
      turning,
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      1,
      200,
    );

    expect(updated.isTurning).toBe(false);
    expect(updated.currentAngle).toBe(0);
  });
});

describe("BodyFacingSystem locking and head angle", () => {
  it("returns the identical state while locked", () => {
    const locked = facing({ isLocked: true, currentAngle: 42 });
    const updated = updateFacingTowardOpponent(
      locked,
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      1,
      1000,
    );
    expect(updated).toBe(locked);
  });

  it("lockFacing/unlockFacing copy the state and preserve other fields", () => {
    const base = facing({ currentAngle: 42, headAngleOffset: 5 });
    const locked = lockFacing(base);
    const unlocked = unlockFacing(locked);

    expect(locked).not.toBe(base);
    expect(locked.isLocked).toBe(true);
    expect(locked.currentAngle).toBe(42);
    expect(base.isLocked).toBe(false); // original untouched

    expect(unlocked).not.toBe(locked);
    expect(unlocked.isLocked).toBe(false);
    expect(unlocked.currentAngle).toBe(42);
  });

  it("getHeadAngleRadians combines torso angle and head offset", () => {
    expect(
      getHeadAngleRadians(facing({ currentAngle: 90, headAngleOffset: 0 })),
    ).toBeCloseTo(Math.PI / 2, 10);
    expect(
      getHeadAngleRadians(facing({ currentAngle: 350, headAngleOffset: 20 })),
    ).toBeCloseTo((370 * Math.PI) / 180, 10);
  });
});
