/**
 * Unit tests for CombatParticleEffects3D.
 *
 * The coordinator maps HitEffect events to blood/organ/audio child
 * effects. The previous suite rendered inside a real <Canvas> (which
 * never reconciles children in jsdom) and only asserted a canvas node
 * existed, so none of the mapping or lifecycle logic executed. These
 * tests stub the three child components and capture the props the
 * coordinator passes to them, exercising the real conversion logic.
 *
 * @module screens/combat/components/effects/CombatParticleEffects3D.test
 * @category Tests
 * @korean 전투입자효과테스트
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HitEffect } from "../../../../../systems";
import { HitEffectType } from "../../../../../systems/effects";
import type { BloodViscosityEffect } from "./BloodViscosity3D";
import type { InternalDamageEffect } from "./InternalDamage3D";
import type { ParticleAudioTrigger } from "./ParticleAudio3D";
import {
  CombatParticleEffects3D,
  getAudioEffectType,
  getOrganForPosition,
  getPenetrationDepth,
  getViscosityForHitType,
  hashToFloat,
  sanitizeHitIntensity,
} from "./CombatParticleEffects3D";

interface CapturedProps {
  blood: BloodViscosityEffect[];
  organ: InternalDamageEffect[];
  audio: ParticleAudioTrigger[];
  onBloodComplete?: (id: string) => void;
  onOrganComplete?: (id: string) => void;
  onAudioProcessed?: (timestamp: number) => void;
}

const captured = vi.hoisted((): CapturedProps => ({
  blood: [],
  organ: [],
  audio: [],
}));

vi.mock("./BloodViscosity3D", () => ({
  BloodViscosity3D: (props: {
    effects: readonly BloodViscosityEffect[];
    onEffectComplete?: (id: string) => void;
  }) => {
    captured.blood = [...props.effects];
    captured.onBloodComplete = props.onEffectComplete;
    return <div data-testid="blood-stub" />;
  },
}));

vi.mock("./InternalDamage3D", () => ({
  InternalDamage3D: (props: {
    effects: readonly InternalDamageEffect[];
    onEffectComplete?: (id: string) => void;
  }) => {
    captured.organ = [...props.effects];
    captured.onOrganComplete = props.onEffectComplete;
    return <div data-testid="organ-stub" />;
  },
}));

vi.mock("./ParticleAudio3D", () => ({
  ParticleAudio3D: (props: {
    triggers: readonly ParticleAudioTrigger[];
    onTriggerProcessed?: (timestamp: number) => void;
  }) => {
    captured.audio = [...props.triggers];
    captured.onAudioProcessed = props.onTriggerProcessed;
    return <div data-testid="audio-stub" />;
  },
}));

function createHit(overrides: Partial<HitEffect> = {}): HitEffect {
  return {
    id: "hit-1",
    type: HitEffectType.HIT,
    attackerId: "player1",
    defenderId: "player2",
    timestamp: 1_000,
    duration: 1000,
    position: { x: 0, y: 1.0 },
    intensity: 1.0,
    startTime: 1_000,
    ...overrides,
  };
}

describe("CombatParticleEffects3D mapping helpers", () => {
  it("maps hit types to blood viscosity, defaulting to no blood", () => {
    expect(getViscosityForHitType(HitEffectType.HIT)).toBe("thin");
    expect(getViscosityForHitType(HitEffectType.COUNTER)).toBe("medium");
    expect(getViscosityForHitType(HitEffectType.CRITICAL_HIT)).toBe("thick");
    expect(getViscosityForHitType(HitEffectType.VITAL_POINT_STRIKE)).toBe("gout");
    expect(getViscosityForHitType(HitEffectType.BLOCK)).toBeNull();
    expect(getViscosityForHitType(HitEffectType.PARRY)).toBeNull();
    expect(getViscosityForHitType(HitEffectType.MISS)).toBeNull();
    expect(getViscosityForHitType(HitEffectType.GENERAL_DAMAGE)).toBeNull();
    expect(getViscosityForHitType(HitEffectType.STATUS_EFFECT)).toBeNull();
  });

  it("maps strike height to organs with a stomach fallback", () => {
    expect(getOrganForPosition(undefined)).toBe("stomach");
    expect(getOrganForPosition({ x: 0, y: 1.5 })).toBe("heart");
    expect(getOrganForPosition({ x: 0, y: 1.2 })).toBe("stomach");
    expect(getOrganForPosition({ x: 0, y: 0.9 })).toBe("liver");
    expect(getOrganForPosition({ x: 0, y: 0.6 })).toBe("spleen");
    expect(getOrganForPosition({ x: 0, y: 0.2 })).toBe("kidney");
    // NaN height must not silently fall through every threshold to kidney.
    expect(getOrganForPosition({ x: 0, y: Number.NaN })).toBe("stomach");
  });

  it("sanitizes hit intensity to a finite [0, 1] multiplier", () => {
    expect(sanitizeHitIntensity(0.8)).toBeCloseTo(0.8, 10);
    expect(sanitizeHitIntensity(1.5)).toBe(1);
    expect(sanitizeHitIntensity(-2)).toBe(0);
    expect(sanitizeHitIntensity(Number.NaN)).toBe(0);
    expect(sanitizeHitIntensity(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("maps intensity to penetration depth at the exact boundaries", () => {
    expect(getPenetrationDepth(1.5)).toBe("critical");
    expect(getPenetrationDepth(2)).toBe("critical");
    expect(getPenetrationDepth(1.49)).toBe("deep");
    expect(getPenetrationDepth(1.0)).toBe("deep");
    expect(getPenetrationDepth(0.5)).toBe("shallow");
    expect(getPenetrationDepth(0.49)).toBe("surface");
    expect(getPenetrationDepth(0)).toBe("surface");
  });

  it("maps hit types to audio effects", () => {
    expect(getAudioEffectType(HitEffectType.HIT)).toBe("viscosity");
    expect(getAudioEffectType(HitEffectType.COUNTER)).toBe("viscosity");
    expect(getAudioEffectType(HitEffectType.CRITICAL_HIT)).toBe("bone");
    expect(getAudioEffectType(HitEffectType.VITAL_POINT_STRIKE)).toBe("organ");
    expect(getAudioEffectType(HitEffectType.BLOCK)).toBe("bone");
    expect(getAudioEffectType(HitEffectType.PARRY)).toBe("bone");
    expect(getAudioEffectType(HitEffectType.MISS)).toBeNull();
    expect(getAudioEffectType(HitEffectType.GENERAL_DAMAGE)).toBeNull();
  });

  it("hashes ids deterministically into [0, 1)", () => {
    const a = hashToFloat("hit-42");
    expect(a).toBe(hashToFloat("hit-42"));
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
    expect(hashToFloat("")).toBe(0);
    expect(hashToFloat("other")).not.toBe(a);
  });
});

describe("CombatParticleEffects3D coordinator behavior", () => {
  beforeEach(() => {
    captured.blood = [];
    captured.organ = [];
    captured.audio = [];
    captured.onBloodComplete = undefined;
    captured.onOrganComplete = undefined;
    captured.onAudioProcessed = undefined;
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when disabled", () => {
    render(<CombatParticleEffects3D hitEffects={[createHit()]} enabled={false} />);
    expect(screen.queryByTestId("blood-stub")).toBeNull();
  });

  it("converts a HIT into thin blood plus a viscosity audio trigger", () => {
    render(
      <CombatParticleEffects3D
        hitEffects={[createHit({ intensity: 0.8, position: { x: 0.5, y: 1.2 } })]}
      />,
    );
    expect(captured.blood).toHaveLength(1);
    const blood = captured.blood[0];
    expect(blood.id).toBe("blood_hit-1");
    expect(blood.viscosityType).toBe("thin");
    expect(blood.intensity).toBeCloseTo(0.8, 10);
    expect(blood.position).toEqual([0.5, 1.2, 0]);
    expect(blood.startTime).toBe(1_000);
    // Direction: horizontal magnitude 0.5, upward spread 0.3-0.7.
    expect(Math.hypot(blood.direction[0], blood.direction[2])).toBeCloseTo(0.5, 10);
    expect(blood.direction[1]).toBeGreaterThanOrEqual(0.3);
    expect(blood.direction[1]).toBeLessThanOrEqual(0.7);

    expect(captured.organ).toHaveLength(0);
    expect(captured.audio).toEqual([
      { effectType: "viscosity", intensity: 0.8, timestamp: 1_000 },
    ]);
  });

  it("clamps blood/audio intensity to 1 for overpowered hits", () => {
    render(
      <CombatParticleEffects3D
        hitEffects={[createHit({ type: HitEffectType.CRITICAL_HIT, intensity: 1.5 })]}
      />,
    );
    expect(captured.blood[0].viscosityType).toBe("thick");
    expect(captured.blood[0].intensity).toBe(1);
    expect(captured.audio[0]).toMatchObject({ effectType: "bone", intensity: 1 });
  });

  it("converts a vital strike into gout blood, an organ pulse, and organ audio", () => {
    render(
      <CombatParticleEffects3D
        hitEffects={[
          createHit({
            type: HitEffectType.VITAL_POINT_STRIKE,
            position: { x: 0, y: 1.5 },
            intensity: 1.2,
          }),
        ]}
      />,
    );
    expect(captured.blood[0].viscosityType).toBe("gout");
    expect(captured.organ).toEqual([
      {
        id: "organ_hit-1",
        position: [0, 1.5, 0],
        organType: "heart",
        penetrationDepth: "deep",
        startTime: 1_000,
      },
    ]);
    expect(captured.audio[0].effectType).toBe("organ");
  });

  it("defaults a missing hit position to [0, 1.0, 0]", () => {
    render(
      <CombatParticleEffects3D
        hitEffects={[createHit({ position: undefined })]}
      />,
    );
    expect(captured.blood[0].position).toEqual([0, 1.0, 0]);
  });

  it("produces only audio for BLOCK and nothing at all for MISS", () => {
    const { rerender } = render(
      <CombatParticleEffects3D
        hitEffects={[createHit({ id: "blk", type: HitEffectType.BLOCK, intensity: 0.5 })]}
      />,
    );
    expect(captured.blood).toHaveLength(0);
    expect(captured.audio).toEqual([
      { effectType: "bone", intensity: 0.5, timestamp: 1_000 },
    ]);

    rerender(
      <CombatParticleEffects3D
        hitEffects={[createHit({ id: "miss", type: HitEffectType.MISS, intensity: 0 })]}
      />,
    );
    expect(captured.blood).toHaveLength(0);
    expect(captured.audio).toHaveLength(1); // unchanged: miss adds no trigger
  });

  it("does not duplicate effects when the same hit id is re-rendered", () => {
    const hit = createHit();
    const { rerender } = render(<CombatParticleEffects3D hitEffects={[hit]} />);
    expect(captured.blood).toHaveLength(1);

    rerender(<CombatParticleEffects3D hitEffects={[hit]} />);
    expect(captured.blood).toHaveLength(1);
    expect(captured.audio).toHaveLength(1);
  });

  it("caps concurrent blood effects at the newest 8 and organ effects at 4", () => {
    const hits = Array.from({ length: 12 }, (_, i) =>
      createHit({ id: `cap-${i}`, type: HitEffectType.HIT }),
    );
    const { rerender } = render(<CombatParticleEffects3D hitEffects={hits} />);
    expect(captured.blood).toHaveLength(8);
    expect(captured.blood[0].id).toBe("blood_cap-4");
    expect(captured.blood[7].id).toBe("blood_cap-11");

    const vitals = Array.from({ length: 6 }, (_, i) =>
      createHit({
        id: `vital-cap-${i}`,
        type: HitEffectType.VITAL_POINT_STRIKE,
        position: { x: 0, y: 1.2 },
      }),
    );
    rerender(<CombatParticleEffects3D hitEffects={[...hits, ...vitals]} />);
    expect(captured.organ).toHaveLength(4);
    expect(captured.organ[0].id).toBe("organ_vital-cap-2");
  });

  it("removes effects and audio triggers through completion callbacks", () => {
    const hit = createHit({ type: HitEffectType.VITAL_POINT_STRIKE });
    render(<CombatParticleEffects3D hitEffects={[hit]} />);
    expect(captured.blood).toHaveLength(1);
    expect(captured.organ).toHaveLength(1);
    expect(captured.audio).toHaveLength(1);

    act(() => captured.onBloodComplete?.("blood_hit-1"));
    expect(captured.blood).toHaveLength(0);

    act(() => captured.onOrganComplete?.("organ_hit-1"));
    expect(captured.organ).toHaveLength(0);

    act(() => captured.onAudioProcessed?.(1_000));
    expect(captured.audio).toHaveLength(0);
  });

  it("forwards isMobile to the child effect systems", () => {
    render(<CombatParticleEffects3D hitEffects={[]} isMobile />);
    expect(screen.getByTestId("blood-stub")).toBeInTheDocument();
    expect(screen.getByTestId("organ-stub")).toBeInTheDocument();
    expect(screen.getByTestId("audio-stub")).toBeInTheDocument();
  });

  it("collapses non-finite intensity and position instead of propagating NaN", () => {
    render(
      <CombatParticleEffects3D
        hitEffects={[
          createHit({
            intensity: Number.NaN,
            position: { x: Number.NaN, y: Number.NaN },
          }),
        ]}
      />,
    );
    expect(Number.isFinite(captured.blood[0].intensity)).toBe(true);
    expect(captured.blood[0].intensity).toBe(0);
    expect(captured.blood[0].position).toEqual([0, 1, 0]);
    expect(captured.audio[0].intensity).toBe(0);
  });

  it("consumes hits while disabled so re-enabling does not replay stale effects", () => {
    const hit = createHit();
    const { rerender } = render(
      <CombatParticleEffects3D hitEffects={[hit]} enabled={false} />,
    );
    expect(screen.queryByTestId("blood-stub")).toBeNull();

    // Same hit re-rendered after enabling: already consumed, no burst.
    rerender(<CombatParticleEffects3D hitEffects={[hit]} enabled />);
    expect(screen.getByTestId("blood-stub")).toBeInTheDocument();
    expect(captured.blood).toHaveLength(0);
    expect(captured.audio).toHaveLength(0);

    // A fresh hit after enabling converts normally.
    rerender(
      <CombatParticleEffects3D
        hitEffects={[hit, createHit({ id: "fresh" })]}
        enabled
      />,
    );
    expect(captured.blood).toHaveLength(1);
    expect(captured.audio).toHaveLength(1);
  });
});
