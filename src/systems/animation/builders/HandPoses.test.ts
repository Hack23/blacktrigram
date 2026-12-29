/**
 * Unit tests for HandPoses system
 *
 * Tests Korean martial arts hand poses, finger curl/spread interpolation,
 * and hand animation state management.
 *
 * @module systems/animation/HandPoses.test
 * @category Tests
 * @korean 손자세테스트
 */

import { describe, expect, it } from "vitest";
import { HandPoseType } from "@/types/hand-animation";
import {
  createInitialHandAnimationState,
  getTechniqueHandPose,
  updateHandAnimationState,
} from "./HandPoses";

describe("HandPoses System", () => {

  describe("Technique Hand Pose Mappings", () => {
    it("should map jab technique to fist pose", () => {
      const techPose = getTechniqueHandPose("jab");
      expect(techPose.leftHandPose).toBe(HandPoseType.FIST);
      expect(techPose.rightHandPose).toBe(HandPoseType.FIST);
    });

    it("should map knife_hand_strike to knife-hand pose", () => {
      const techPose = getTechniqueHandPose("knife_hand_strike");
      expect(techPose.leftHandPose).toBe(HandPoseType.KNIFE_HAND);
      expect(techPose.rightHandPose).toBe(HandPoseType.OPEN);
    });

    it("should map spear_hand_thrust to spear-hand pose", () => {
      const techPose = getTechniqueHandPose("spear_hand_thrust");
      expect(techPose.leftHandPose).toBe(HandPoseType.SPEAR_HAND);
    });

    it("should map palm_heel_strike to palm-heel pose", () => {
      const techPose = getTechniqueHandPose("palm_heel_strike");
      expect(techPose.leftHandPose).toBe(HandPoseType.PALM_HEEL);
    });

    it("should default to open pose for unknown technique", () => {
      const techPose = getTechniqueHandPose("unknown_technique");
      expect(techPose.leftHandPose).toBe(HandPoseType.OPEN);
      expect(techPose.rightHandPose).toBe(HandPoseType.OPEN);
    });

    // Technique attacks on Combat/Training screens play canonical clips whose
    // peak keyframe authors the execution hand shape — without this, every
    // technique rendered open hands.
    it("should derive fist hands from the canonical clip for punch techniques", () => {
      const techPose = getTechniqueHandPose("geon_heavenly_fist");
      expect(techPose.leftHandPose).toBe(HandPoseType.FIST);
      expect(techPose.rightHandPose).toBe(HandPoseType.FIST);
    });

    it("should derive grappling hands for joint locks and chokes", () => {
      for (const id of ["tae_wrist_lock", "darkops_silent_carotid"]) {
        const techPose = getTechniqueHandPose(id);
        expect(techPose.leftHandPose, id).toBe(HandPoseType.GRAPPLING);
        expect(techPose.rightHandPose, id).toBe(HandPoseType.GRAPPLING);
      }
    });

    it("should derive spear-hand and palm-heel shapes for pressure strikes", () => {
      const spear = getTechniqueHandPose("li_flame_spear");
      expect(spear.leftHandPose).toBe(HandPoseType.FIST); // guard hand stays fisted
      expect(spear.rightHandPose).toBe(HandPoseType.SPEAR_HAND);

      const palm = getTechniqueHandPose("geon_palm_strike");
      expect(palm.rightHandPose).toBe(HandPoseType.PALM_HEEL);
    });

    it("should derive clinch hands for knee strikes and fists for kicks", () => {
      const knee = getTechniqueHandPose("jin_knee_strike");
      expect(knee.leftHandPose).toBe(HandPoseType.GRAPPLING);
      expect(knee.rightHandPose).toBe(HandPoseType.GRAPPLING);

      const kick = getTechniqueHandPose("spinning_hook");
      expect(kick.leftHandPose).toBe(HandPoseType.FIST);
      expect(kick.rightHandPose).toBe(HandPoseType.FIST);
    });

  });

  describe("Hand Animation State", () => {
    it("should create initial state with open pose", () => {
      const state = createInitialHandAnimationState();
      expect(state.currentPose).toBe(HandPoseType.OPEN);
      expect(state.targetPose).toBeNull();
      expect(state.transitionProgress).toBe(1.0);
      expect(state.isHighlighted).toBe(false);
      expect(state.highlightMode).toBeNull();
    });

    it("should create initial state with custom pose", () => {
      const state = createInitialHandAnimationState(HandPoseType.FIST);
      expect(state.currentPose).toBe(HandPoseType.FIST);
      expect(state.currentFingerCurl.thumb).toBe(0.8);
      expect(state.currentFingerCurl.index).toBe(1.0);
    });

    it("should update state with no transition when target is current", () => {
      const state = createInitialHandAnimationState(HandPoseType.OPEN);
      const updated = updateHandAnimationState(state, HandPoseType.OPEN, 0.1);

      expect(updated.currentPose).toBe(HandPoseType.OPEN);
      expect(updated.targetPose).toBeNull();
      expect(updated.transitionProgress).toBe(1.0);
    });

    it("should start transition to new pose", () => {
      const state = createInitialHandAnimationState(HandPoseType.OPEN);
      const updated = updateHandAnimationState(
        state,
        HandPoseType.FIST,
        0.0,
        0.2
      );

      expect(updated.currentPose).toBe(HandPoseType.OPEN);
      expect(updated.targetPose).toBe(HandPoseType.FIST);
      expect(updated.transitionProgress).toBe(0.0);
    });

    it("should progress transition over time", () => {
      const state = createInitialHandAnimationState(HandPoseType.OPEN);
      const state1 = updateHandAnimationState(
        state,
        HandPoseType.FIST,
        0.0,
        0.2
      );
      const state2 = updateHandAnimationState(
        state1,
        HandPoseType.FIST,
        0.1,
        0.2
      );

      expect(state2.transitionProgress).toBeCloseTo(0.5, 1); // 0.1s / 0.2s = 50%
      expect(state2.currentFingerCurl.index).toBeGreaterThan(0.2); // Partway to 1.0
      expect(state2.currentFingerCurl.index).toBeLessThan(1.0);
    });

    it("should complete transition when progress reaches 1.0", () => {
      const state = createInitialHandAnimationState(HandPoseType.OPEN);
      const state1 = updateHandAnimationState(
        state,
        HandPoseType.FIST,
        0.0,
        0.2
      );
      const state2 = updateHandAnimationState(
        state1,
        HandPoseType.FIST,
        0.2,
        0.2
      );

      expect(state2.transitionProgress).toBe(1.0);
      expect(state2.currentPose).toBe(HandPoseType.FIST);
      expect(state2.targetPose).toBeNull();
      expect(state2.currentFingerCurl.thumb).toBe(0.8);
      expect(state2.currentFingerCurl.index).toBe(1.0);
    });
  });

});
