/**
 * Tests for breathing-disruption feedback configurations.
 *
 * createBreathingIndicator is production-used by BreathingIndicator;
 * the posture/audio tables are the planned animation/audio reactions.
 * These tests pin completeness (every non-NONE level configured),
 * severity monotonicity, and the NONE-level sentinel behavior.
 */

import { describe, expect, it } from "vitest";
import { BreathingDisruptionLevel } from "./BreathingDisruptionSystem";
import {
  BREATHING_AUDIO_EFFECTS,
  BREATHING_INDICATOR_CONFIGS,
  BREATHING_POSTURE_STATES,
  createBreathingIndicator,
  getBreathingAudio,
  getBreathingPosture,
} from "./feedback";

const LEVELS = [
  BreathingDisruptionLevel.WINDED,
  BreathingDisruptionLevel.GASPING,
  BreathingDisruptionLevel.SEVERELY_WINDED,
] as const;

describe("breathing feedback configuration completeness", () => {
  it("configures every non-NONE disruption level in all three tables", () => {
    for (const level of LEVELS) {
      expect(BREATHING_INDICATOR_CONFIGS[level], level).toBeDefined();
      expect(BREATHING_POSTURE_STATES[level], level).toBeDefined();
      expect(BREATHING_AUDIO_EFFECTS[level], level).toBeDefined();
    }
    expect(Object.keys(BREATHING_INDICATOR_CONFIGS).sort()).toEqual(
      [...LEVELS].sort(),
    );
  });

  it("keeps indicator presentation values in valid ranges", () => {
    for (const level of LEVELS) {
      const config = BREATHING_INDICATOR_CONFIGS[level];
      expect(config.level).toBe(level);
      expect(config.icon).not.toBe("");
      expect(config.opacity).toBeGreaterThan(0);
      expect(config.opacity).toBeLessThanOrEqual(1);
      expect(config.scale).toBeGreaterThanOrEqual(1);
      expect(config.label.korean.trim()).not.toBe("");
      expect(config.label.english.trim()).not.toBe("");
    }
  });

  it("escalates posture and audio severity monotonically with the level", () => {
    const [winded, gasping, severe] = LEVELS.map(
      (level) => BREATHING_POSTURE_STATES[level],
    );
    expect(gasping.bendAngle).toBeGreaterThan(winded.bendAngle);
    expect(severe.bendAngle).toBeGreaterThan(gasping.bendAngle);
    expect(gasping.breathingSpeed).toBeGreaterThan(winded.breathingSpeed);
    expect(severe.breathingSpeed).toBeGreaterThan(gasping.breathingSpeed);
    expect(gasping.movementPenalty).toBeLessThan(winded.movementPenalty);
    expect(severe.movementPenalty).toBeLessThan(gasping.movementPenalty);
    expect(severe.isGasping).toBe(true);
    expect(severe.isHoldingTorso).toBe(true);
    expect(winded.isGasping).toBe(false);

    const audio = LEVELS.map((level) => BREATHING_AUDIO_EFFECTS[level]);
    expect(audio[1].volume).toBeGreaterThan(audio[0].volume);
    expect(audio[2].volume).toBeGreaterThan(audio[1].volume);
    expect(audio[2].playbackRate).toBeGreaterThan(audio[1].playbackRate);
    for (const effect of audio) {
      expect(effect.audioId).not.toBe("");
      expect(effect.volume).toBeGreaterThan(0);
      expect(effect.volume).toBeLessThanOrEqual(1);
      expect(effect.fadeIn).toBeGreaterThanOrEqual(0);
      expect(effect.fadeOut).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("createBreathingIndicator", () => {
  it("returns a hidden indicator for NONE regardless of timer inputs", () => {
    const indicator = createBreathingIndicator(
      BreathingDisruptionLevel.NONE,
      5000,
      true,
    );
    expect(indicator.visible).toBe(false);
    expect(indicator.level).toBe(BreathingDisruptionLevel.NONE);
    expect(indicator.timeRemaining).toBe(0);
    expect(indicator.opacity).toBe(0);
  });

  it("layers visibility and timing onto the level's base config", () => {
    const indicator = createBreathingIndicator(
      BreathingDisruptionLevel.GASPING,
      2500,
      true,
    );
    const base = BREATHING_INDICATOR_CONFIGS[BreathingDisruptionLevel.GASPING];

    expect(indicator.visible).toBe(true);
    expect(indicator.timeRemaining).toBe(2500);
    expect(indicator.isRecovering).toBe(true);
    expect(indicator.color).toBe(base.color);
    expect(indicator.label).toBe(base.label);
    expect(indicator.scale).toBe(base.scale);
  });
});

describe("getBreathingPosture / getBreathingAudio", () => {
  it("return null for NONE and the configured state otherwise", () => {
    expect(getBreathingPosture(BreathingDisruptionLevel.NONE)).toBeNull();
    expect(getBreathingAudio(BreathingDisruptionLevel.NONE)).toBeNull();

    for (const level of LEVELS) {
      expect(getBreathingPosture(level)).toBe(BREATHING_POSTURE_STATES[level]);
      expect(getBreathingAudio(level)).toBe(BREATHING_AUDIO_EFFECTS[level]);
    }
  });
});
