import { describe, expect, it } from "vitest";
import {
  BACKWARD_RETREAT_ANIMATION,
  FORWARD_DASH_ANIMATION,
  IDLE_STANCE_ANIMATION,
  SIDE_STEP_ANIMATION,
} from "./AttackAnimations";

const clips = [
  IDLE_STANCE_ANIMATION,
  FORWARD_DASH_ANIMATION,
  BACKWARD_RETREAT_ANIMATION,
  SIDE_STEP_ANIMATION,
];

describe("AttackAnimations playback clips", () => {
  it.each(clips)("has valid metadata for $name", (clip) => {
    expect(clip.name).toBeTruthy();
    expect(clip.koreanName).toBeTruthy();
    expect(clip.duration).toBeGreaterThan(0);
    expect(clip.keyframes.length).toBeGreaterThan(1);
  });

  it("keeps the idle stance looping and the transitions non-looping", () => {
    expect(IDLE_STANCE_ANIMATION.loop).toBe(true);
    for (const clip of clips.slice(1)) expect(clip.loop).toBe(false);
  });

  it("keeps every keyframe chronological and within the clip duration", () => {
    for (const clip of clips) {
      expect(clip.keyframes[0].time).toBe(0);
      for (let i = 1; i < clip.keyframes.length; i += 1) {
        expect(clip.keyframes[i].time).toBeGreaterThan(clip.keyframes[i - 1].time);
      }
      expect(clip.keyframes.at(-1)?.time).toBeLessThanOrEqual(clip.duration);
    }
  });
});
