import { describe, expect, it } from "vitest";
import {
  MOVEMENT_ANIMATIONS,
  MOVEMENT_DUCK_ANIMATION,
  MOVEMENT_LEAN_BACK_ANIMATION,
  MOVEMENT_PIVOT_LEFT_ANIMATION,
  MOVEMENT_PIVOT_RIGHT_ANIMATION,
} from "./MovementAnimations";

describe("MovementAnimations playback clips", () => {
  it("owns the four clips used by movement states and turn fallbacks", () => {
    expect([...MOVEMENT_ANIMATIONS.keys()]).toEqual([
      "movement_pivot_left",
      "movement_pivot_right",
      "movement_duck",
      "movement_lean_back",
    ]);
    expect(MOVEMENT_ANIMATIONS.get("movement_pivot_left")).toBe(MOVEMENT_PIVOT_LEFT_ANIMATION);
    expect(MOVEMENT_ANIMATIONS.get("movement_pivot_right")).toBe(MOVEMENT_PIVOT_RIGHT_ANIMATION);
    expect(MOVEMENT_ANIMATIONS.get("movement_duck")).toBe(MOVEMENT_DUCK_ANIMATION);
    expect(MOVEMENT_ANIMATIONS.get("movement_lean_back")).toBe(MOVEMENT_LEAN_BACK_ANIMATION);
  });

  it.each([...MOVEMENT_ANIMATIONS.values()])(
    "has chronological, bounded keyframes for $name",
    (clip) => {
      expect(clip.duration).toBeGreaterThan(0);
      expect(clip.keyframes[0].time).toBe(0);
      for (let i = 1; i < clip.keyframes.length; i += 1) {
        expect(clip.keyframes[i].time).toBeGreaterThan(clip.keyframes[i - 1].time);
      }
      expect(clip.keyframes.at(-1)?.time).toBeLessThanOrEqual(clip.duration);
    },
  );
});
