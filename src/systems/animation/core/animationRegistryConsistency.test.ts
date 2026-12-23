/**
 * Animation registry consistency — structural invariants across the merged
 * `ALL_ANIMATIONS` registry, the canonical technique/combat clip sets, and
 * the hit-timing table.
 *
 * These are the contracts the combat and training screens rely on:
 *  - damage is scheduled at `hitWindow.peakTime`, which must equal the
 *    canonical clip's peak keyframe time;
 *  - every timed AnimationType resolves to a clip that is long enough for
 *    its own hit window;
 *  - canonical clips win over same-named legacy catalog entries.
 *
 * @module systems/animation/core/animationRegistryConsistency.test
 * @category Tests
 * @korean 애니메이션레지스트리일관성테스트
 */

import { describe, expect, it } from "vitest";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
} from "../catalogs/StanceAttackAnimations";
import { ATTACK_ANIMATIONS } from "../catalogs/AttackAnimations";
import { ALL_ANIMATIONS } from "./AnimationRegistry";
import { getAnimationHitTiming } from "./AnimationHitTiming";
import { AnimationType } from "../builders/MartialArtsConstants";
import {
  getAnimationTypeForTechnique,
  KOREAN_TECHNIQUE_ANIMATION_MAP,
  TECHNIQUE_TO_ANIMATION_TYPE,
} from "@/data/techniqueMappings";

describe("canonical technique clips", () => {
  it("name their key, expose a peak keyframe at the mapped hit peak, and stay monotonic", () => {
    const problems: string[] = [];
    for (const [id, clip] of CANONICAL_TECHNIQUE_ID_ANIMATIONS) {
      if (clip.name !== id) problems.push(`${id}: clip.name=${clip.name}`);
      if (clip.keyframes.length < 3) {
        problems.push(`${id}: ${clip.keyframes.length} keyframes`);
        continue;
      }
      const mapped = getAnimationTypeForTechnique(id);
      const timing = mapped ? getAnimationHitTiming(mapped) : undefined;
      if (!timing) {
        problems.push(`${id}: no hit timing (mapped=${mapped})`);
      } else if (Math.abs(clip.keyframes[2].time - timing.hitWindow.peakTime) > 0.001) {
        problems.push(
          `${id}: peak kf=${clip.keyframes[2].time} timing=${timing.hitWindow.peakTime}`,
        );
      }
      let prev = -Infinity;
      for (const kf of clip.keyframes) {
        if (kf.time < prev - 1e-9) {
          problems.push(`${id}: non-monotonic keyframes at ${kf.time}`);
          break;
        }
        prev = kf.time;
      }
      const last = clip.keyframes[clip.keyframes.length - 1].time;
      if (Math.abs(last - clip.duration) > 0.01) {
        problems.push(`${id}: duration=${clip.duration} lastKf=${last}`);
      }
      if (ALL_ANIMATIONS.get(id) !== clip) {
        problems.push(`${id}: registry does not hold this clip instance`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("canonical combat clips (AnimationType keys)", () => {
  it("name their key, have a hit timing, and peak at its time", () => {
    // Keys that are also technique IDs intentionally keep two instances: the
    // by-name TECHNIQUE_ID clip that screens play, and the by-type COMBAT clip
    // held by ANIMATION_REGISTRY (AnimationRegistry.test pins their distinctness).
    const techniqueKeys = new Set(CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys());
    const problems: string[] = [];
    for (const [key, clip] of CANONICAL_COMBAT_ANIMATIONS) {
      if (clip.name !== key) problems.push(`${key}: clip.name=${clip.name}`);
      const timing = getAnimationHitTiming(key as AnimationType);
      if (!timing) {
        problems.push(`${key}: no hit timing`);
        continue;
      }
      const peakKf = clip.keyframes[2];
      if (!peakKf) {
        problems.push(`${key}: no peak keyframe`);
      } else if (Math.abs(peakKf.time - timing.hitWindow.peakTime) > 0.001) {
        problems.push(
          `${key}: peak kf=${peakKf.time} timing=${timing.hitWindow.peakTime}`,
        );
      }
      if (!techniqueKeys.has(key) && ALL_ANIMATIONS.get(key) !== clip) {
        problems.push(`${key}: registry does not hold this clip instance`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("timing agreement between enum members and mapped types", () => {
  it("never lets a technique's own enum window contradict the mapped window damage uses", () => {
    // handleAttack schedules damage from getAnimationTypeForTechnique(id)'s
    // peak. When the AnimationType enum also carries a same-named per-technique
    // member, its window must match — otherwise by-type consumers would show a
    // different contact moment than the played clip and the damage event.
    const problems: string[] = [];
    for (const id of [
      ...Object.keys(KOREAN_TECHNIQUE_ANIMATION_MAP),
      ...Object.keys(TECHNIQUE_TO_ANIMATION_TYPE),
    ]) {
      const own = getAnimationHitTiming(id as AnimationType);
      if (!own) continue; // most technique IDs are not enum members
      const mapped = getAnimationTypeForTechnique(id);
      const mappedTiming = mapped ? getAnimationHitTiming(mapped) : undefined;
      if (!mappedTiming) {
        problems.push(`${id}: mapped type ${mapped} has no timing`);
        continue;
      }
      if (own.hitWindow.peakTime !== mappedTiming.hitWindow.peakTime) {
        problems.push(
          `${id}: own peak=${own.hitWindow.peakTime} mapped(${mapped}) peak=${mappedTiming.hitWindow.peakTime}`,
        );
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("hit timing table", () => {
  it("has ordered windows that fit inside their registry clips", () => {
    const problems: string[] = [];
    for (const type of Object.values(AnimationType)) {
      const timing = getAnimationHitTiming(type);
      if (!timing) continue; // locomotion/idle types have no hit window by design
      const { startTime, peakTime, endTime, maxReachMultiplier } = timing.hitWindow;
      if (!(startTime < peakTime && peakTime < endTime)) {
        problems.push(`${type}: unordered window ${startTime}/${peakTime}/${endTime}`);
      }
      if (maxReachMultiplier < 0.4 || maxReachMultiplier > 1.5) {
        problems.push(`${type}: reachMultiplier=${maxReachMultiplier}`);
      }
      const clip = ALL_ANIMATIONS.get(String(type));
      if (!clip) {
        problems.push(`${type}: no clip in registry`);
        continue;
      }
      if (peakTime > clip.duration + 0.001) {
        problems.push(`${type}: peak=${peakTime} past duration=${clip.duration}`);
      }
      if (endTime > clip.duration + 0.05) {
        problems.push(`${type}: end=${endTime} past duration=${clip.duration}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("keeps the AI generic fallbacks (JAB, SPINNING_HOOK) resolvable", () => {
    // useCombatActions falls back to these when a technique has no mapped type.
    for (const fallback of [AnimationType.JAB, AnimationType.SPINNING_HOOK]) {
      expect(getAnimationHitTiming(fallback), String(fallback)).toBeDefined();
      expect(ALL_ANIMATIONS.get(String(fallback)), String(fallback)).toBeDefined();
    }
  });
});

describe("registry precedence over legacy catalogs", () => {
  it("lets canonical clips win for every name shared with ATTACK_ANIMATIONS", () => {
    const canonicalKeys = new Set([
      ...CANONICAL_COMBAT_ANIMATIONS.keys(),
      ...CANONICAL_TECHNIQUE_ID_ANIMATIONS.keys(),
    ]);
    const shadowed = [...ATTACK_ANIMATIONS.keys()].filter((k) =>
      canonicalKeys.has(k),
    );
    // The shared generic names (jab, cross, front_kick, …) must all resolve to
    // the canonical instance so every consumer sees the same clip.
    expect(shadowed.length).toBeGreaterThan(0);
    const divergent = shadowed.filter((k) => {
      const canonical =
        CANONICAL_COMBAT_ANIMATIONS.get(k) ??
        CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(k);
      return ALL_ANIMATIONS.get(k) !== canonical;
    });
    expect(divergent).toEqual([]);
  });
});
