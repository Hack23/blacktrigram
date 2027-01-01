/**
 * Tests for useMuscleActivation hook
 *
 * Covers the idle/stance branch (non-stance muscles must relax instead of
 * staying frozen), React state sync (a fresh Map per sync so consumers
 * actually re-render), large-frame clamping, and unmount cleanup.
 *
 * @module hooks/useMuscleActivation.test
 * @category Tests
 * @korean 근육활성화훅테스트
 */

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrigramStance } from "../types/common";
import type { PlayerAnimation } from "../types/player-visual";
import { useMuscleActivation } from "./useMuscleActivation";

const settle = (
  update: (delta: number, frameCounter: number) => void,
  delta = 0.016,
  frames = 60,
) => {
  for (let i = 0; i < frames; i++) {
    update(delta, i % 10 === 0 ? 0 : 1);
  }
};

describe("useMuscleActivation", () => {
  it("starts with empty muscle states and exposes an update function", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({ currentAnimation: "idle", stamina: 100 }),
    );
    expect(result.current.muscleStates.size).toBe(0);
    expect(typeof result.current.updateMuscleActivations).toBe("function");
  });

  it("syncs a fresh Map instance on frameCounter 0 so React re-renders", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({
        currentAnimation: "attack",
        attackAnimation: "jab",
        stamina: 100,
      }),
    );

    act(() => result.current.updateMuscleActivations(0.016, 0));
    const firstSync = result.current.muscleStates;
    expect(firstSync.get("TRICEP_R")).toBeGreaterThan(0);

    act(() => result.current.updateMuscleActivations(0.016, 0));
    // Same-reference setState would bail out; the hook must hand consumers
    // a new Map each sync (with the newer values).
    expect(result.current.muscleStates).not.toBe(firstSync);
    expect(result.current.muscleStates.get("TRICEP_R")).toBeGreaterThan(
      firstSync.get("TRICEP_R") ?? 0,
    );
  });

  it("does not sync on non-zero frame counters", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({
        currentAnimation: "attack",
        attackAnimation: "jab",
        stamina: 100,
      }),
    );
    act(() => result.current.updateMuscleActivations(0.016, 3));
    expect(result.current.muscleStates.size).toBe(0);
  });

  it("relaxes non-stance muscles during idle instead of freezing them", () => {
    const options = {
      currentAnimation: "attack" as PlayerAnimation,
      attackAnimation: "front_kick",
      stamina: 100,
      currentStance: TrigramStance.GEON,
    };
    const { result, rerender } = renderHook(
      (props: typeof options) => useMuscleActivation(props),
      { initialProps: options },
    );

    act(() => settle(result.current.updateMuscleActivations));
    act(() => result.current.updateMuscleActivations(0.016, 0));
    const kickedQuad = result.current.muscleStates.get("QUAD_R") ?? 0;
    expect(kickedQuad).toBeGreaterThan(0.5);

    // Switch to idle: only stance leg muscles stay engaged; the kicking
    // muscles must decay toward rest rather than hold their last tension.
    rerender({ ...options, currentAnimation: "idle" as PlayerAnimation });
    act(() => settle(result.current.updateMuscleActivations));
    act(() => result.current.updateMuscleActivations(0.016, 0));

    const idleQuad = result.current.muscleStates.get("QUAD_R") ?? 0;
    expect(idleQuad).toBeLessThan(kickedQuad);
    expect(idleQuad).toBeGreaterThanOrEqual(0);
    expect(idleQuad).toBeLessThanOrEqual(1);
  });

  it("uses the block technique while blocking even without attack animation", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({
        currentAnimation: "idle",
        isBlocking: true,
        stamina: 100,
      }),
    );
    act(() => settle(result.current.updateMuscleActivations));
    act(() => result.current.updateMuscleActivations(0.016, 0));
    expect(result.current.muscleStates.get("SHOULDER_L")).toBeGreaterThan(0.5);
    expect(result.current.muscleStates.get("CORE")).toBeGreaterThan(0.5);
  });

  it("uses stance_change muscles while walking", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({ currentAnimation: "walk", stamina: 100 }),
    );
    act(() => settle(result.current.updateMuscleActivations));
    act(() => result.current.updateMuscleActivations(0.016, 0));
    expect(result.current.muscleStates.get("CORE")).toBeGreaterThan(0.4);
    expect(result.current.muscleStates.get("QUAD_L")).toBeGreaterThan(0.2);
  });

  it("falls back to relaxing when idle without a stance", () => {
    const options = {
      currentAnimation: "attack" as PlayerAnimation,
      attackAnimation: "jab",
      stamina: 100,
      currentStance: undefined as TrigramStance | undefined,
    };
    const { result, rerender } = renderHook(
      (props: typeof options) => useMuscleActivation(props),
      { initialProps: options },
    );
    act(() => settle(result.current.updateMuscleActivations));
    act(() => result.current.updateMuscleActivations(0.016, 0));
    expect(result.current.muscleStates.get("TRICEP_R")).toBeGreaterThan(0.5);

    // Idle with no stance → relaxAllMuscles branch: tension decays to 0.
    rerender({ ...options, currentAnimation: "idle" as PlayerAnimation });
    act(() => settle(result.current.updateMuscleActivations, 0.016, 150));
    act(() => result.current.updateMuscleActivations(0.016, 0));
    expect(result.current.muscleStates.get("TRICEP_R")).toBeLessThan(0.01);
  });

  it("clamps a huge idle delta instead of overshooting stance tension past 1", () => {
    const { result } = renderHook(() =>
      useMuscleActivation({
        currentAnimation: "idle",
        stamina: 100,
        currentStance: TrigramStance.JIN,
      }),
    );
    act(() => result.current.updateMuscleActivations(10, 0));
    result.current.muscleStates.forEach((tension) => {
      expect(tension).toBeLessThanOrEqual(1);
      expect(tension).toBeGreaterThanOrEqual(0);
    });
  });

  it("disposes cleanly on unmount without throwing on later updates", () => {
    const { result, unmount } = renderHook(() =>
      useMuscleActivation({
        currentAnimation: "attack",
        attackAnimation: "jab",
        stamina: 100,
      }),
    );
    act(() => result.current.updateMuscleActivations(0.016, 0));
    expect(() => unmount()).not.toThrow();
    expect(() =>
      act(() => result.current.updateMuscleActivations(0.016, 0)),
    ).not.toThrow();
  });
});
