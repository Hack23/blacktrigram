import { describe, expect, it } from "vitest";
import type { SkeletalAnimation } from "../../../types/skeletal";
import { ALL_ANIMATIONS } from "../core/AnimationRegistry";
import { ALL_DEFENSIVE_ANIMATIONS } from "./DefensiveAnimations";
import { FOOTWORK_ANIMATIONS } from "./FootworkSkeletalAnimations";
import { PLAYER_PLAYBACK_CLIPS } from "./PlayerPlaybackClips";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "./StanceAttackAnimations";
import { STEP_ANIMATIONS } from "./StepSkeletalAnimations";

const catalogs: Record<string, ReadonlyMap<string, SkeletalAnimation>> = {
  defensive: ALL_DEFENSIVE_ANIMATIONS,
  footwork: FOOTWORK_ANIMATIONS,
  playback: PLAYER_PLAYBACK_CLIPS,
  steps: STEP_ANIMATIONS,
  combat: CANONICAL_COMBAT_ANIMATIONS,
  techniques: CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  registry: ALL_ANIMATIONS,
};

function expectValidClip(clip: SkeletalAnimation): void {
  expect(clip.name).toBeTruthy();
  expect(clip.duration).toBeGreaterThan(0);
  expect(clip.keyframes.length).toBeGreaterThan(0);
  expect(clip.keyframes[0].time).toBe(0);
  for (let i = 1; i < clip.keyframes.length; i += 1) {
    expect(clip.keyframes[i].time).toBeGreaterThanOrEqual(clip.keyframes[i - 1].time);
  }
  expect(clip.keyframes.at(-1)?.time).toBeLessThanOrEqual(clip.duration + 0.001);
}

describe("active animation catalog validation", () => {
  it.each(Object.entries(catalogs))("%s contains valid clips", (_name, catalog) => {
    for (const [key, clip] of catalog) {
      expect(clip, key).toBeDefined();
      expectValidClip(clip);
    }
  });

  it("keeps canonical technique IDs and combat keys in the master registry", () => {
    for (const [key, clip] of CANONICAL_TECHNIQUE_ID_ANIMATIONS) {
      expect(ALL_ANIMATIONS.get(key)).toBe(clip);
    }
    for (const [key, clip] of CANONICAL_COMBAT_ANIMATIONS) {
      expect(ALL_ANIMATIONS.get(key)?.name).toBe(clip.name);
    }
  });

  it("does not contain empty catalogs", () => {
    for (const [name, catalog] of Object.entries(catalogs)) {
      expect(catalog.size, name).toBeGreaterThan(0);
    }
  });
});
