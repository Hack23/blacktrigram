import { describe, it, expect, beforeEach } from "vitest";
import * as THREE from "three";
import {
  getEasingFunction,
  getInterpolatedKeyframe,
  updateAnimation,
  createMotionPredictionState,
  updateMotionPrediction,
  predictFutureKeyframe,
  type EasingName,
} from "./KeyframeInterpolation";
import type { AnimationKeyframe, SkeletalAnimation } from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";

describe("KeyframeInterpolation", () => {

  describe("getEasingFunction", () => {
    it("should return linear by default", () => {
      const easing = getEasingFunction();
      expect(easing(0.5)).toBe(0.5);
    });

    it("should return correct function for each name", () => {
      const easings: EasingName[] = [
        "linear",
        "ease-in",
        "ease-out",
        "ease-in-out",
        "natural-motion",
        "smooth-transition",
        "quick-start",
        "explosive-power",
        "controlled-slow",
      ];

      easings.forEach((name) => {
        const easing = getEasingFunction(name);
        expect(typeof easing).toBe("function");
        expect(easing(0)).toBe(0);
        expect(easing(1)).toBeCloseTo(1, 5);
      });
    });

  });

  describe("getInterpolatedKeyframe", () => {
    let animation: SkeletalAnimation;

    beforeEach(() => {
      const kf1: AnimationKeyframe = {
        time: 0,
        boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(0, 0, 0)]]),
        bonePositions: new Map(),
        easing: "linear",
      };
      const kf2: AnimationKeyframe = {
        time: 1.0,
        boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(2, 0, 0)]]),
        bonePositions: new Map(),
        easing: "linear",
      };

      animation = {
        name: "Test",
        koreanName: "테스트",
        type: "idle",
        duration: 1.0,
        loop: false,
        keyframes: [kf1, kf2],
      };
    });

    it("should interpolate keyframe at midpoint", () => {
      // Act
      const result = getInterpolatedKeyframe(animation, 0.5);

      // Assert
      expect(result.time).toBe(0.5);
      expect(result.boneRotations.has(BoneName.SHOULDER_R)).toBe(true);
      
      const rotation = result.boneRotations.get(BoneName.SHOULDER_R)!;
      expect(rotation.x).toBeCloseTo(1, 1);
    });

    it("should return first keyframe at t=0", () => {
      // Act
      const result = getInterpolatedKeyframe(animation, 0);

      // Assert
      expect(result.time).toBe(0);
      const rotation = result.boneRotations.get(BoneName.SHOULDER_R)!;
      expect(rotation.x).toBeCloseTo(0, 5);
    });

    it("should return last keyframe at t=duration", () => {
      // Act
      const result = getInterpolatedKeyframe(animation, 1.0);

      // Assert
      expect(result.time).toBe(1.0);
      const rotation = result.boneRotations.get(BoneName.SHOULDER_R)!;
      expect(rotation.x).toBeCloseTo(2, 5);
    });
  });

  describe("updateAnimation", () => {
    let animation: SkeletalAnimation;

    beforeEach(() => {
      animation = {
        name: "Test",
        koreanName: "테스트",
        type: "idle",
        duration: 1.0,
        loop: false,
        keyframes: [
          { time: 0, boneRotations: new Map(), bonePositions: new Map(), easing: "linear" },
          { time: 1.0, boneRotations: new Map(), bonePositions: new Map(), easing: "linear" },
        ],
      };
    });

    it("should advance time by deltaTime", () => {
      // Act
      const result = updateAnimation(animation, 0, 0.1);

      // Assert
      expect(result.time).toBeCloseTo(0.1, 10);
    });

    it("should return keyframe at new time", () => {
      // Act
      const result = updateAnimation(animation, 0, 0.5);

      // Assert
      expect(result.keyframe).toBeDefined();
      expect(result.keyframe.time).toBeCloseTo(0.5, 10);
    });

    it("should not mark completed before duration", () => {
      // Act
      const result = updateAnimation(animation, 0, 0.5);

      // Assert
      expect(result.completed).toBe(false);
    });

    it("should mark completed at duration", () => {
      // Act
      const result = updateAnimation(animation, 0, 1.0);

      // Assert
      expect(result.completed).toBe(true);
    });

    it("should respect playback speed", () => {
      // Act
      const normal = updateAnimation(animation, 0, 0.1, 1.0);
      const fast = updateAnimation(animation, 0, 0.1, 2.0);

      // Assert
      expect(fast.time).toBeCloseTo(normal.time * 2, 10);
    });
  });

  describe("Motion Prediction", () => {
    describe("createMotionPredictionState", () => {
      it("should create initial state", () => {
        // Act
        const state = createMotionPredictionState();

        // Assert
        expect(state).toBeDefined();
        expect(state.velocities).toBeInstanceOf(Map);
        expect(state.angularVelocities).toBeInstanceOf(Map);
        expect(state.lastUpdateTime).toBe(0);
      });

      it("should start with empty velocity maps", () => {
        // Act
        const state = createMotionPredictionState();

        // Assert
        expect(state.velocities.size).toBe(0);
        expect(state.angularVelocities.size).toBe(0);
      });
    });

    describe("updateMotionPrediction", () => {
      it("should calculate velocities from keyframe delta", () => {
        // Arrange
        const state = createMotionPredictionState();
        const kf1: AnimationKeyframe = {
          time: 0,
          boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(0, 0, 0)]]),
          bonePositions: new Map([[BoneName.SHOULDER_R, new THREE.Vector3(0, 0, 0)]]),
          easing: "linear",
        };
        const kf2: AnimationKeyframe = {
          time: 0.1,
          boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(1, 0, 0)]]),
          bonePositions: new Map([[BoneName.SHOULDER_R, new THREE.Vector3(1, 0, 0)]]),
          easing: "linear",
        };

        // Act
        const newState = updateMotionPrediction(state, kf1, kf2, 0.1);

        // Assert
        expect(newState.velocities.size).toBeGreaterThan(0);
        expect(newState.angularVelocities.size).toBeGreaterThan(0);
      });

      it("should handle zero deltaTime", () => {
        // Arrange
        const state = createMotionPredictionState();
        const kf1: AnimationKeyframe = {
          time: 0,
          boneRotations: new Map(),
          bonePositions: new Map(),
          easing: "linear",
        };

        // Act
        const result = updateMotionPrediction(state, kf1, kf1, 0);

        // Assert
        expect(result).toBe(state);
      });
    });

    describe("predictFutureKeyframe", () => {
      it("should predict future positions", () => {
        // Arrange
        const currentKf: AnimationKeyframe = {
          time: 0,
          boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(1, 0, 0)]]),
          bonePositions: new Map([[BoneName.SHOULDER_R, new THREE.Vector3(1, 0, 0)]]),
          easing: "linear",
        };
        const state = {
          velocities: new Map([[BoneName.SHOULDER_R, new THREE.Vector3(10, 0, 0)]]),
          angularVelocities: new Map([[BoneName.SHOULDER_R, new THREE.Euler(5, 0, 0)]]),
          lastUpdateTime: 0,
        };

        // Act
        const predicted = predictFutureKeyframe(currentKf, state, 0.01667);

        // Assert
        expect(predicted).toBeDefined();
        expect(predicted.bonePositions.has(BoneName.SHOULDER_R)).toBe(true);
      });

      it("should clamp prediction time to 50ms", () => {
        // Arrange
        const kf: AnimationKeyframe = {
          time: 0,
          boneRotations: new Map(),
          bonePositions: new Map(),
          easing: "linear",
        };
        const state = createMotionPredictionState();

        // Act - Request 100ms prediction
        const result = predictFutureKeyframe(kf, state, 0.1);

        // Assert - Should clamp to 50ms
        expect(result.time).toBeLessThanOrEqual(0.05);
      });
    });
  });

});
