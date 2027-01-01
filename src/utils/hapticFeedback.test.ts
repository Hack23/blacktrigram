/**
 * Unit tests for the enhanced haptic feedback module (hapticFeedback.ts)
 *
 * Previously this module had no direct tests: its functions were not even
 * exported, leaving ~76% of statements uncovered. Covers the Vibration API,
 * the webkit-prefixed fallback, unsupported environments, throwing browser
 * implementations, and invalid runtime input from untyped callers.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isHapticSupported,
  sanitizeVibrationPattern,
  triggerHapticFeedback,
  triggerHapticPattern,
  UIHaptics,
} from "./hapticFeedback";

type NavWithWebkit = Navigator & {
  webkitVibrate?: (pattern: number | number[]) => boolean;
};

const setVibrate = (value: unknown) =>
  Object.defineProperty(navigator, "vibrate", {
    writable: true,
    configurable: true,
    value,
  });

describe("hapticFeedback", () => {
  let vibrateSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vibrateSpy = vi.fn(() => true);
    setVibrate(vibrateSpy);
    delete (navigator as NavWithWebkit).webkitVibrate;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (navigator as NavWithWebkit).webkitVibrate;
  });

  describe("isHapticSupported", () => {
    it("is true when navigator.vibrate exists", () => {
      expect(isHapticSupported()).toBe(true);
    });

    it("is false when neither vibrate nor webkitVibrate exists", () => {
      // @ts-expect-error Testing missing API surface
      delete navigator.vibrate;
      expect(isHapticSupported()).toBe(false);
    });

    it("is true with only the webkit-prefixed fallback", () => {
      // @ts-expect-error Testing missing API surface
      delete navigator.vibrate;
      (navigator as NavWithWebkit).webkitVibrate = vi.fn(() => true);
      expect(isHapticSupported()).toBe(true);
    });
  });

  describe("triggerHapticFeedback", () => {
    it.each([
      ["light", 10],
      ["medium", 50],
      ["heavy", 100],
    ] as const)("vibrates for %sms on %s intensity", (intensity, duration) => {
      expect(triggerHapticFeedback(intensity)).toBe(true);
      expect(vibrateSpy).toHaveBeenCalledWith(duration);
    });

    it("returns false and does not throw when unsupported", () => {
      // @ts-expect-error Testing missing API surface
      delete navigator.vibrate;
      expect(() => triggerHapticFeedback("medium")).not.toThrow();
      expect(triggerHapticFeedback("medium")).toBe(false);
    });

    it("returns false for an unknown intensity from an untyped caller", () => {
      expect(() =>
        triggerHapticFeedback("extreme" as never),
      ).not.toThrow();
      expect(triggerHapticFeedback("extreme" as never)).toBe(false);
      expect(vibrateSpy).not.toHaveBeenCalled();
    });

    it("falls back to webkitVibrate when vibrate is absent", () => {
      // @ts-expect-error Testing missing API surface
      delete navigator.vibrate;
      const webkitSpy = vi.fn(() => true);
      (navigator as NavWithWebkit).webkitVibrate = webkitSpy;
      expect(triggerHapticFeedback("heavy")).toBe(true);
      expect(webkitSpy).toHaveBeenCalledWith(100);
    });

    it("swallows browser errors and returns false", () => {
      vibrateSpy.mockImplementation(() => {
        throw new TypeError("vibrate not allowed");
      });
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(triggerHapticFeedback("light")).toBe(false);
      expect(warn).toHaveBeenCalledWith(
        "Haptic feedback failed:",
        expect.any(TypeError),
      );
    });

    it("propagates a false return from navigator.vibrate", () => {
      vibrateSpy.mockReturnValue(false);
      expect(triggerHapticFeedback("medium")).toBe(false);
    });
  });

  describe("triggerHapticPattern + sanitizeVibrationPattern", () => {
    it("passes the pattern through to navigator.vibrate", () => {
      expect(triggerHapticPattern([50, 30, 100])).toBe(true);
      expect(vibrateSpy).toHaveBeenCalledWith([50, 30, 100]);
    });

    it("copies the pattern so caller mutation cannot affect the buzz", () => {
      const pattern = [10, 20];
      triggerHapticPattern(pattern);
      const passed = vibrateSpy.mock.calls[0][0] as number[];
      expect(passed).toEqual([10, 20]);
      expect(passed).not.toBe(pattern);
    });

    it("drops invalid entries instead of letting the browser throw", () => {
      expect(triggerHapticPattern([50, -10, Number.NaN, Number.POSITIVE_INFINITY, 25.6])).toBe(true);
      expect(vibrateSpy).toHaveBeenCalledWith([50, 26]);
    });

    it("returns false without calling vibrate for an empty pattern", () => {
      expect(triggerHapticPattern([])).toBe(false);
      expect(triggerHapticPattern([-1, Number.NaN] as number[])).toBe(false);
      expect(vibrateSpy).not.toHaveBeenCalled();
    });

    it("returns false for non-array input from untyped callers", () => {
      expect(triggerHapticPattern(undefined as never)).toBe(false);
      expect(triggerHapticPattern("50" as never)).toBe(false);
      expect(vibrateSpy).not.toHaveBeenCalled();
    });

    it("swallows browser errors and returns false", () => {
      vibrateSpy.mockImplementation(() => {
        throw new Error("denied");
      });
      vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(triggerHapticPattern([10])).toBe(false);
    });

    it("sanitizeVibrationPattern rounds, filters, and handles non-arrays", () => {
      expect(sanitizeVibrationPattern([1.4, 2.5, -3, Number.NaN])).toEqual([1, 3]);
      expect(sanitizeVibrationPattern(undefined as never)).toEqual([]);
      expect(sanitizeVibrationPattern(null as never)).toEqual([]);
    });
  });

  describe("UIHaptics presets", () => {
    it.each([
      ["buttonTap", 50],
      ["menuHover", 10],
      ["stanceChange", 10],
      ["attackExecution", 50],
      ["blockDefend", 50],
    ] as const)("UIHaptics.%s vibrates a single %sms pulse", (key, duration) => {
      expect(UIHaptics[key]()).toBe(true);
      expect(vibrateSpy).toHaveBeenCalledWith(duration);
    });

    it.each([
      ["criticalHit", [50, 30, 100]],
      ["vitalPointStrike", [100, 50, 100, 50, 100]],
      ["error", [50, 50, 50]],
      ["success", [30, 30, 30, 30, 100]],
    ] as const)("UIHaptics.%s plays its pattern", (key, pattern) => {
      expect(UIHaptics[key]()).toBe(true);
      expect(vibrateSpy).toHaveBeenCalledWith(pattern);
    });

    it("all presets degrade gracefully when unsupported", () => {
      // @ts-expect-error Testing missing API surface
      delete navigator.vibrate;
      for (const fn of Object.values(UIHaptics)) {
        expect(() => fn()).not.toThrow();
        expect(fn()).toBe(false);
      }
    });
  });
});
