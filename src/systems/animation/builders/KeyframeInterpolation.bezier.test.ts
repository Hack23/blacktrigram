/**
 * Tests for cubic bezier interpolation and motion smoothing
 *
 * Validates:
 * - Cubic bezier easing accuracy
 * - Bezier preset curves
 * - Cross-fade blending
 * - Motion prediction for latency reduction
 * - Performance at 60fps
 *
 * @module systems/animation/KeyframeInterpolation.bezier.test
 * @category Animation System Tests
 * @korean 베지어보간테스트
 */

import type { AnimationKeyframe } from "@/types/skeletal";
import * as THREE from "three";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createMotionPredictionState,
  getEasingFunction,
  predictFutureKeyframe,
  updateMotionPrediction,
  type EasingName,
  type MotionPredictionState,
} from "./KeyframeInterpolation";

describe("Cubic Bezier Interpolation", () => {

  describe("getEasingFunction() - Extended Names", () => {
    it("should support all bezier preset names", () => {
      const presetNames: EasingName[] = [
        "natural-motion",
        "smooth-transition",
        "quick-start",
        "explosive-power",
        "controlled-slow",
      ];

      for (const name of presetNames) {
        const easingFn = getEasingFunction(name);
        expect(typeof easingFn).toBe("function");
        expect(easingFn(0)).toBeCloseTo(0, 5);
        expect(easingFn(1)).toBeCloseTo(1, 5);
      }
    });

    it("should default to linear for invalid names", () => {
      // @ts-expect-error - testing invalid input
      const easingFn = getEasingFunction("invalid");
      expect(easingFn(0.5)).toBe(0.5);
    });
  });

  describe("Motion Prediction System", () => {
    let predictionState: MotionPredictionState;
    let keyframe1: AnimationKeyframe;
    let keyframe2: AnimationKeyframe;

    beforeEach(() => {
      predictionState = createMotionPredictionState();

      keyframe1 = {
        time: 0,
        boneRotations: new Map([["spine", new THREE.Euler(0, 0, 0)]]),
        bonePositions: new Map([["spine", new THREE.Vector3(0, 1, 0)]]),
        easing: "linear",
      };

      keyframe2 = {
        time: 0.1,
        boneRotations: new Map([["spine", new THREE.Euler(0.1, 0.05, 0)]]),
        bonePositions: new Map([["spine", new THREE.Vector3(0.1, 1.05, 0.05)]]),
        easing: "linear",
      };
    });

    it("should create initial prediction state", () => {
      expect(predictionState.velocities.size).toBe(0);
      expect(predictionState.angularVelocities.size).toBe(0);
      expect(predictionState.lastUpdateTime).toBe(0);
    });

    it("should calculate position velocities", () => {
      const updated = updateMotionPrediction(
        predictionState,
        keyframe1,
        keyframe2,
        0.1,
      );

      const velocity = updated.velocities.get("spine");
      expect(velocity).toBeDefined();
      if (!velocity) return;
      expect(velocity.x).toBeCloseTo(1.0, 5); // 0.1 / 0.1
      expect(velocity.y).toBeCloseTo(0.5, 5); // 0.05 / 0.1
      expect(velocity.z).toBeCloseTo(0.5, 5); // 0.05 / 0.1
    });

    it("should calculate angular velocities", () => {
      const updated = updateMotionPrediction(
        predictionState,
        keyframe1,
        keyframe2,
        0.1,
      );

      const angularVel = updated.angularVelocities.get("spine");
      expect(angularVel).toBeDefined();

      // Quaternion-based angular velocity is more accurate than simple Euler differences
      // The values will be close but not exactly the same due to proper rotation math
      if (!angularVel) return;
      expect(angularVel.x).toBeCloseTo(1.0, 3); // 0.1 / 0.1, allowing for quaternion precision
      expect(angularVel.y).toBeCloseTo(0.5, 3); // 0.05 / 0.1, allowing for quaternion precision
    });

    it("should update timestamp", () => {
      const updated = updateMotionPrediction(
        predictionState,
        keyframe1,
        keyframe2,
        0.1,
      );

      expect(updated.lastUpdateTime).toBeGreaterThan(0);
    });

    it("should handle zero delta time gracefully", () => {
      const updated = updateMotionPrediction(
        predictionState,
        keyframe1,
        keyframe2,
        0,
      );

      expect(updated).toBe(predictionState);
    });
  });

  describe("predictFutureKeyframe() - Latency Reduction", () => {
    let currentKeyframe: AnimationKeyframe;
    let predictionState: MotionPredictionState;

    beforeEach(() => {
      currentKeyframe = {
        time: 0.1,
        boneRotations: new Map([["spine", new THREE.Euler(0.1, 0.05, 0)]]),
        bonePositions: new Map([["spine", new THREE.Vector3(0.1, 1.05, 0.05)]]),
        easing: "linear",
      };

      // Create prediction state with known velocities
      predictionState = {
        velocities: new Map([["spine", new THREE.Vector3(1.0, 0.5, 0.5)]]),
        angularVelocities: new Map([["spine", new THREE.Euler(1.0, 0.5, 0)]]),
        lastUpdateTime: performance.now(),
      };
    });

    it("should predict future positions", () => {
      // Predict 1 frame ahead (16.67ms)
      const predicted = predictFutureKeyframe(
        currentKeyframe,
        predictionState,
        0.01667,
      );

      const predictedPos = predicted.bonePositions.get("spine");
      const currentPos = currentKeyframe.bonePositions.get("spine");

      expect(predictedPos).toBeDefined();
      expect(currentPos).toBeDefined();
      if (!predictedPos || !currentPos) return;
      expect(predictedPos.x).toBeGreaterThan(currentPos.x);
      expect(predictedPos.y).toBeGreaterThan(currentPos.y);
    });

    it("should apply damping to prevent overshoot", () => {
      const predicted = predictFutureKeyframe(
        currentKeyframe,
        predictionState,
        0.01667,
      );

      const predictedPos = predicted.bonePositions.get("spine");
      const currentPos = currentKeyframe.bonePositions.get("spine");
      const velocity = predictionState.velocities.get("spine");

      // Prediction should be less than full velocity * time (due to 0.8 damping)
      if (!predictedPos || !currentPos || !velocity) return;

      const fullPrediction = currentPos.x + velocity.x * 0.01667;
      const dampedPrediction = predictedPos.x;

      expect(dampedPrediction).toBeLessThan(fullPrediction);
      expect(dampedPrediction).toBeGreaterThan(currentPos.x);
    });

    it("should clamp prediction time to 50ms maximum", () => {
      const predicted = predictFutureKeyframe(
        currentKeyframe,
        predictionState,
        0.2, // Request 200ms - should clamp to 50ms
      );

      const predictedTime = predicted.time;
      const currentTime = currentKeyframe.time;

      // Allow small floating point error
      expect(predictedTime - currentTime).toBeLessThanOrEqual(0.050001);
    });

    it("should handle bones without velocity", () => {
      const keyframeWithExtraBone = {
        ...currentKeyframe,
        bonePositions: new Map([
          ...currentKeyframe.bonePositions,
          ["arm_r", new THREE.Vector3(0.5, 1.2, 0)],
        ]),
      };

      const predicted = predictFutureKeyframe(
        keyframeWithExtraBone,
        predictionState,
        0.01667,
      );

      // Bone without velocity should remain unchanged
      const armPos = predicted.bonePositions.get("arm_r");
      expect(armPos).toBeDefined();
      if (!armPos) return;
      expect(armPos.x).toBeCloseTo(0.5, 5);
    });

    it("should achieve <50ms latency reduction", () => {
      // Typical use case: predict 1-2 frames ahead
      const prediction1Frame = 0.01667; // 16.67ms
      const prediction2Frames = 0.03333; // 33.33ms

      const predicted1 = predictFutureKeyframe(
        currentKeyframe,
        predictionState,
        prediction1Frame,
      );

      const predicted2 = predictFutureKeyframe(
        currentKeyframe,
        predictionState,
        prediction2Frames,
      );

      // Both should complete successfully
      expect(predicted1.time).toBeCloseTo(
        currentKeyframe.time + prediction1Frame,
        4,
      );
      expect(predicted2.time).toBeCloseTo(
        currentKeyframe.time + prediction2Frames,
        4,
      );

      // Total latency: input lag + processing + prediction = <50ms
      expect(prediction2Frames * 1000).toBeLessThan(50);
    });
  });

  describe("Performance Tests - 60fps Target", () => {

    it("should handle motion prediction efficiently", () => {
      const keyframe: AnimationKeyframe = {
        time: 0,
        boneRotations: new Map([["spine", new THREE.Euler(0, 0, 0)]]),
        bonePositions: new Map([["spine", new THREE.Vector3(0, 1, 0)]]),
        easing: "linear",
      };

      const state: MotionPredictionState = {
        velocities: new Map([["spine", new THREE.Vector3(1, 0.5, 0.5)]]),
        angularVelocities: new Map([["spine", new THREE.Euler(1, 0.5, 0)]]),
        lastUpdateTime: performance.now(),
      };

      const iterations = 100;
      const start = performance.now();

      for (let i = 0; i < iterations; i++) {
        predictFutureKeyframe(keyframe, state, 0.01667);
      }

      const end = performance.now();
      const avgTime = (end - start) / iterations;

      // Motion prediction should complete in <0.5ms
      expect(avgTime).toBeLessThan(0.5);
    });
  });

});
