/**
 * Tests for the shared movement-pad geometry (`dpadDirection`).
 * Pure functions — this is the maths every pad (pure + legacy) relies on
 * for deadzone, sector and hysteresis behaviour while sliding.
 *
 * @module shared/mobile/dpadDirection.test
 * @category Testing
 */
import { describe, expect, it } from "vitest";
import {
  bearingDeg,
  clampOffsetToRadius,
  directionFromKeys,
  directionFromOffset,
  offsetForDirection,
  DIRECTIONS,
} from "./dpadDirection";

describe("directionFromOffset", () => {
  it("resolves all eight sectors", () => {
    expect(directionFromOffset(0, -10)).toBe("up");
    expect(directionFromOffset(10, -10)).toBe("up-right");
    expect(directionFromOffset(10, 0)).toBe("right");
    expect(directionFromOffset(10, 10)).toBe("down-right");
    expect(directionFromOffset(0, 10)).toBe("down");
    expect(directionFromOffset(-10, 10)).toBe("down-left");
    expect(directionFromOffset(-10, 0)).toBe("left");
    expect(directionFromOffset(-10, -10)).toBe("up-left");
  });

  it("returns null inside the deadzone and for a zero offset", () => {
    expect(directionFromOffset(3, 4, { deadzonePx: 10 })).toBeNull();
    expect(directionFromOffset(0, 0)).toBeNull();
    expect(directionFromOffset(0, 0, { deadzonePx: 0 })).toBeNull();
  });

  it("resolves just outside the deadzone", () => {
    expect(directionFromOffset(11, 0, { deadzonePx: 10 })).toBe("right");
  });

  it("returns null for non-finite offsets instead of a garbage direction", () => {
    expect(directionFromOffset(Number.NaN, 5)).toBeNull();
    expect(directionFromOffset(5, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("keeps the previous sector within the widened hysteresis band", () => {
    // 30° from up: outside the exact 22.5° up sector, inside 22.5° + 10°.
    const at30Deg = {
      x: Math.sin((30 * Math.PI) / 180) * 50,
      y: -Math.cos((30 * Math.PI) / 180) * 50,
    };
    expect(directionFromOffset(at30Deg.x, at30Deg.y)).toBe("up-right");
    expect(
      directionFromOffset(at30Deg.x, at30Deg.y, {
        previous: "up",
        hysteresisDeg: 10,
      }),
    ).toBe("up");
  });

  it("switches sector once past the hysteresis band", () => {
    const at40Deg = {
      x: Math.sin((40 * Math.PI) / 180) * 50,
      y: -Math.cos((40 * Math.PI) / 180) * 50,
    };
    expect(
      directionFromOffset(at40Deg.x, at40Deg.y, {
        previous: "up",
        hysteresisDeg: 10,
      }),
    ).toBe("up-right");
  });

  it("ignores a previous direction inside the deadzone", () => {
    expect(
      directionFromOffset(1, 1, { deadzonePx: 10, previous: "up" }),
    ).toBeNull();
  });
});

describe("bearingDeg", () => {
  it("measures clockwise from up", () => {
    expect(bearingDeg(0, -1)).toBeCloseTo(0);
    expect(bearingDeg(1, 0)).toBeCloseTo(90);
    expect(bearingDeg(0, 1)).toBeCloseTo(180);
    expect(bearingDeg(-1, 0)).toBeCloseTo(270);
    expect(bearingDeg(-1, -1)).toBeCloseTo(315);
  });
});

describe("clampOffsetToRadius", () => {
  it("leaves offsets inside the radius unchanged", () => {
    expect(clampOffsetToRadius(3, 4, 10)).toEqual({ x: 3, y: 4 });
  });

  it("scales offsets down to the radius", () => {
    const clamped = clampOffsetToRadius(30, 40, 25);
    expect(Math.hypot(clamped.x, clamped.y)).toBeCloseTo(25);
    expect(clamped.x).toBeCloseTo(15);
    expect(clamped.y).toBeCloseTo(20);
  });

  it("returns the centre for a non-positive radius or NaN input", () => {
    expect(clampOffsetToRadius(5, 5, 0)).toEqual({ x: 0, y: 0 });
    expect(clampOffsetToRadius(Number.NaN, 5, 10)).toEqual({ x: 0, y: 0 });
  });
});

describe("offsetForDirection", () => {
  it("places up above and right beside the centre", () => {
    expect(offsetForDirection("up", 40)).toEqual({ x: 40 * Math.cos(-Math.PI / 2), y: -40 });
    const right = offsetForDirection("right", 40);
    expect(right.x).toBeCloseTo(40);
    expect(right.y).toBeCloseTo(0);
    const down = offsetForDirection("down", 40);
    expect(down.x).toBeCloseTo(0);
    expect(down.y).toBeCloseTo(40);
  });

  it("covers every direction exactly once, in table order", () => {
    expect(DIRECTIONS.map((c) => c.direction)).toEqual([
      "up",
      "up-right",
      "right",
      "down-right",
      "down",
      "down-left",
      "left",
      "up-left",
    ]);
    expect(DIRECTIONS.map((c) => c.angleDeg)).toEqual([
      0, 45, 90, 135, 180, 225, 270, 315,
    ]);
  });
});

describe("directionFromKeys", () => {
  it("maps single keys and WASD", () => {
    expect(directionFromKeys(["ArrowUp"])).toBe("up");
    expect(directionFromKeys(["s"])).toBe("down");
    expect(directionFromKeys(["a"])).toBe("left");
    expect(directionFromKeys(["D"])).toBe("right");
  });

  it("combines held keys into diagonals", () => {
    expect(directionFromKeys(["w", "d"])).toBe("up-right");
    expect(directionFromKeys(["ArrowDown", "ArrowLeft"])).toBe("down-left");
  });

  it("cancels opposing keys", () => {
    expect(directionFromKeys(["w", "s"])).toBeNull();
    expect(directionFromKeys(["a", "d"])).toBeNull();
    expect(directionFromKeys(["w", "s", "d"])).toBe("right");
  });

  it("ignores unrelated keys and empty input", () => {
    expect(directionFromKeys(["Enter", "x"])).toBeNull();
    expect(directionFromKeys([])).toBeNull();
  });
});
