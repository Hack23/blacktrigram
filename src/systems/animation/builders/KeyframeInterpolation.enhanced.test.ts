import { describe, it, expect, beforeEach } from "vitest";
import * as THREE from "three";
import {
  applyKeyframeToRig,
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
import { createHumanoidRig } from "./SkeletonRig";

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

describe("KeyframeInterpolation position tracks and rig application", () => {
  const positionAnimation = (
    kf1Positions: Map<string, THREE.Vector3>,
    kf2Positions: Map<string, THREE.Vector3>,
  ): SkeletalAnimation => ({
    name: "PositionTest",
    koreanName: "위치테스트",
    type: "idle",
    duration: 1.0,
    loop: false,
    keyframes: [
      { time: 0, boneRotations: new Map(), bonePositions: kf1Positions, easing: "linear" },
      { time: 1.0, boneRotations: new Map(), bonePositions: kf2Positions, easing: "linear" },
    ],
  });

  it("interpolates bone positions linearly between keyframes", () => {
    const animation = positionAnimation(
      new Map([[BoneName.SHOULDER_R, new THREE.Vector3(0, 0, 0)]]),
      new Map([[BoneName.SHOULDER_R, new THREE.Vector3(2, 4, 6)]]),
    );
    const result = getInterpolatedKeyframe(animation, 0.5);
    expect(result.bonePositions.get(BoneName.SHOULDER_R)?.toArray()).toEqual([1, 2, 3]);
  });

  it("treats a missing position track endpoint as the origin", () => {
    const animation = positionAnimation(
      new Map(),
      new Map([[BoneName.SHOULDER_R, new THREE.Vector3(2, 4, 6)]]),
    );
    const result = getInterpolatedKeyframe(animation, 0.5);
    expect(result.bonePositions.get(BoneName.SHOULDER_R)?.toArray()).toEqual([1, 2, 3]);
  });

  it("applies rotations and rest-pose-relative position offsets to the rig", () => {
    const rig = createHumanoidRig();
    const pelvis = rig.bones.get("pelvis");
    const shoulder = rig.bones.get(BoneName.SHOULDER_R);
    expect(pelvis).toBeDefined();
    expect(shoulder).toBeDefined();
    if (!pelvis || !shoulder) return;

    const rest = pelvis.restPosition.clone();
    const keyframe: AnimationKeyframe = {
      time: 0.5,
      boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(1, 2, 3)]]),
      bonePositions: new Map([["pelvis", new THREE.Vector3(0.1, -0.05, 0.02)]]),
      easing: "linear",
    };

    applyKeyframeToRig(rig, keyframe);

    expect(shoulder.rotation.toArray()).toEqual([1, 2, 3, "XYZ"]);
    expect(pelvis.position.x).toBeCloseTo(rest.x + 0.1, 10);
    expect(pelvis.position.y).toBeCloseTo(rest.y - 0.05, 10);
    expect(pelvis.position.z).toBeCloseTo(rest.z + 0.02, 10);
  });

  it("ignores keyframe bones that are not in the rig instead of throwing", () => {
    const rig = createHumanoidRig();
    const keyframe: AnimationKeyframe = {
      time: 0,
      boneRotations: new Map([["not_a_bone", new THREE.Euler(1, 1, 1)]]),
      bonePositions: new Map([["also_not_a_bone", new THREE.Vector3(9, 9, 9)]]),
      easing: "linear",
    };
    expect(() => applyKeyframeToRig(rig, keyframe)).not.toThrow();
  });
});

describe("KeyframeInterpolation loop wrap and prediction fallbacks", () => {
  it("wraps time modulo duration for looping animations instead of completing", () => {
    const animation: SkeletalAnimation = {
      name: "LoopTest",
      koreanName: "루프테스트",
      type: "idle",
      duration: 1.0,
      loop: true,
      keyframes: [
        { time: 0, boneRotations: new Map(), bonePositions: new Map(), easing: "linear" },
        { time: 1.0, boneRotations: new Map(), bonePositions: new Map(), easing: "linear" },
      ],
    };
    const result = updateAnimation(animation, 0.9, 0.25);
    // 0.9 + 0.25 = 1.15 -> wraps to 0.15, and a looping clip never completes.
    expect(result.completed).toBe(false);
    expect(result.keyframe.time).toBeCloseTo(0.15, 10);
  });

  it("takes the shortest rotation path when the raw angle exceeds PI", () => {
    const state = createMotionPredictionState();
    const previous: AnimationKeyframe = {
      time: 0,
      boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(0, 0, 0)]]),
      bonePositions: new Map(),
      easing: "linear",
    };
    // 3.6 rad about X: the quaternion angle is 3.6 (> PI), so the shortest
    // path is 3.6 - 2*PI (negative) about +X.
    const current: AnimationKeyframe = {
      time: 0.1,
      boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(3.6, 0, 0)]]),
      bonePositions: new Map(),
      easing: "linear",
    };
    const updated = updateMotionPrediction(state, previous, current, 0.1);
    const angularVel = updated.angularVelocities.get(BoneName.SHOULDER_R);
    expect(angularVel).toBeDefined();
    expect(angularVel?.x).toBeCloseTo((3.6 - 2 * Math.PI) / 0.1, 5);
  });

  it("clones the current rotation when no angular velocity was tracked for a bone", () => {
    const state = createMotionPredictionState();
    const current: AnimationKeyframe = {
      time: 0.5,
      boneRotations: new Map([[BoneName.SHOULDER_R, new THREE.Euler(1, 2, 3)]]),
      bonePositions: new Map([[BoneName.SHOULDER_R, new THREE.Vector3(1, 1, 1)]]),
      easing: "linear",
    };
    const predicted = predictFutureKeyframe(current, state, 0.016);
    const rotation = predicted.boneRotations.get(BoneName.SHOULDER_R);
    expect(rotation?.toArray()).toEqual([1, 2, 3, "XYZ"]);
    // Clone, not alias: mutating the prediction must not touch the source.
    rotation?.set(9, 9, 9);
    expect(current.boneRotations.get(BoneName.SHOULDER_R)?.x).toBe(1);
    expect(predicted.bonePositions.get(BoneName.SHOULDER_R)?.toArray()).toEqual([1, 1, 1]);
  });
});
