/**
 * Tests for hand shape selection
 *
 * Validates that every animation state resolves to the hand shapes the
 * renderer should hold: technique shapes for attacks, open palms for
 * defense, the authored trigram guard for stances, and relaxed hands
 * everywhere else.
 *
 * @module systems/animation/builders/HandPoseSelection.test
 * @korean 손자세선택테스트
 */

import { describe, expect, it } from "vitest";
import { TrigramStance } from "../../../types/common";
import { HandPoseType } from "../../../types/hand-animation";
import { getGuardHandPoses, selectHandPosePair } from "./HandPoseSelection";

describe("selectHandPosePair", () => {
  describe("Attacks", () => {
    it("uses the technique's authored shape for attacks", () => {
      const jab = selectHandPosePair({ animation: "attack", attackAnimation: "jab" });
      expect(jab.left).toBe(HandPoseType.FIST);
      expect(jab.right).toBe(HandPoseType.FIST);
      expect(jab.transitionSeconds).toBeCloseTo(0.1);
    });

    it("passes asymmetric technique shapes through per hand", () => {
      const knife = selectHandPosePair({
        animation: "attack",
        attackAnimation: "knife_hand_strike",
      });
      expect(knife.left).toBe(HandPoseType.KNIFE_HAND);
      expect(knife.right).toBe(HandPoseType.OPEN);

      const spear = selectHandPosePair({
        animation: "attack",
        attackAnimation: "spear_hand_thrust",
      });
      expect(spear.left).toBe(HandPoseType.SPEAR_HAND);
      expect(spear.right).toBe(HandPoseType.OPEN);
    });

    it("applies the technique shape to technique_execute and counter", () => {
      for (const animation of ["technique_execute", "counter"] as const) {
        const selection = selectHandPosePair({
          animation,
          attackAnimation: "knife_hand_strike",
        });
        expect(selection.left).toBe(HandPoseType.KNIFE_HAND);
        expect(selection.right).toBe(HandPoseType.OPEN);
      }
    });

    it("resolves the animation name itself when no technique is supplied", () => {
      const selection = selectHandPosePair({ animation: "attack" });
      expect(selection.left).toBeDefined();
      expect(selection.right).toBeDefined();
      expect(selection.transitionSeconds).toBeGreaterThan(0);
    });
  });

  describe("Defense", () => {
    it("opens both palms for defend and block states", () => {
      for (const animation of ["defend", "block"] as const) {
        const selection = selectHandPosePair({ animation });
        expect(selection.left).toBe(HandPoseType.OPEN);
        expect(selection.right).toBe(HandPoseType.OPEN);
        expect(selection.transitionSeconds).toBeCloseTo(0.1);
      }
    });

    it("prefers blocking over the stance guard", () => {
      const selection = selectHandPosePair({
        animation: "stance_geon",
        isBlocking: true,
        stance: TrigramStance.GEON,
      });
      expect(selection.left).toBe(HandPoseType.OPEN);
      expect(selection.right).toBe(HandPoseType.OPEN);
    });
  });

  describe("Guard states", () => {
    it("takes the shapes declared by the current trigram guard", () => {
      const geon = selectHandPosePair({
        animation: "stance_geon",
        stance: TrigramStance.GEON,
      });
      expect(geon.left).toBe(HandPoseType.FIST);
      expect(geon.right).toBe(HandPoseType.FIST);
      expect(geon.transitionSeconds).toBeCloseTo(0.15);

      const son = selectHandPosePair({
        animation: "stance_son",
        stance: TrigramStance.SON,
      });
      expect(son.left).toBe(HandPoseType.KNIFE_HAND);
      expect(son.right).toBe(HandPoseType.OPEN);

      const tae = selectHandPosePair({
        animation: "stance_tae",
        stance: TrigramStance.TAE,
      });
      expect(tae.left).toBe(HandPoseType.OPEN);
      expect(tae.right).toBe(HandPoseType.OPEN);
    });

    it("holds the guard through steps and footwork", () => {
      for (const animation of ["step_forward", "footwork_slide_forward"] as const) {
        const selection = selectHandPosePair({
          animation,
          stance: TrigramStance.GEON,
        });
        expect(selection.left).toBe(HandPoseType.FIST);
        expect(selection.right).toBe(HandPoseType.FIST);
        expect(selection.transitionSeconds).toBeCloseTo(0.15);
      }
    });

    it("falls back to fists when a stance is missing", () => {
      const selection = selectHandPosePair({ animation: "stance_son" });
      expect(selection.left).toBe(HandPoseType.FIST);
      expect(selection.right).toBe(HandPoseType.FIST);
    });
  });

  describe("Relaxed states", () => {
    it("relaxes the hands while walking", () => {
      const selection = selectHandPosePair({ animation: "walk" });
      expect(selection.left).toBe(HandPoseType.RELAXED);
      expect(selection.right).toBe(HandPoseType.RELAXED);
      expect(selection.transitionSeconds).toBeCloseTo(0.2);
    });

    it("returns to a relaxed stand for idle states", () => {
      for (const animation of ["idle", "run", "hit"] as const) {
        const selection = selectHandPosePair({ animation });
        expect(selection.left).toBe(HandPoseType.RELAXED);
        expect(selection.right).toBe(HandPoseType.RELAXED);
        expect(selection.transitionSeconds).toBeCloseTo(0.3);
      }
    });
  });
});

describe("getGuardHandPoses", () => {
  it("defaults to fists without a stance", () => {
    expect(getGuardHandPoses()).toEqual({ left: HandPoseType.FIST, right: HandPoseType.FIST });
    expect(getGuardHandPoses(undefined)).toEqual({
      left: HandPoseType.FIST,
      right: HandPoseType.FIST,
    });
  });

  it("returns defined shapes for every trigram stance", () => {
    for (const stance of Object.values(TrigramStance)) {
      const guard = getGuardHandPoses(stance);
      expect(guard.left, stance).toBeDefined();
      expect(guard.right, stance).toBeDefined();
    }
  });

  it("matches the authored asymmetric 손날 guard", () => {
    const guard = getGuardHandPoses(TrigramStance.SON);
    expect(guard.left).toBe(HandPoseType.KNIFE_HAND);
    expect(guard.right).toBe(HandPoseType.OPEN);
  });
});
