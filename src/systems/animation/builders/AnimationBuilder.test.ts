/**
 * Tests for AnimationBuilder
 *
 * @module systems/animation/__tests__/AnimationBuilder.test
 */

import { describe, it, expect } from "vitest";
import {
  AnimationBuilder,
} from "./AnimationBuilder";
import { BoneName } from "@/types/skeletal";

describe("AnimationBuilder", () => {
  describe("basic animation creation", () => {
    it("should create a simple animation with builder pattern", () => {
      const animation = AnimationBuilder.create("test_punch")
        .withKoreanName("테스트펀치")
        .withDuration(0.5)
        .withType("attack")
        .withLoop(false)
        .build();

      expect(animation.name).toBe("test_punch");
      expect(animation.koreanName).toBe("테스트펀치");
      expect(animation.duration).toBe(0.5);
      expect(animation.type).toBe("attack");
      expect(animation.loop).toBe(false);
      expect(animation.keyframes).toHaveLength(0);
    });

    it("should create animation with keyframes using fluent API", () => {
      const animation = AnimationBuilder.create("punch")
        .withDuration(0.3)
        .withType("attack")
        .keyframe(0.0, "linear")
        .rotate(BoneName.SHOULDER_R, 0, 0, -0.2)
        .rotate(BoneName.ELBOW_R, 0, 0, 1.5)
        .build()
        .keyframe(0.15, "ease-out")
        .rotate(BoneName.SHOULDER_R, 0, 0, 0.5)
        .rotate(BoneName.ELBOW_R, 0, 0, 0)
        .position(BoneName.HAND_R, 0, 0, 0.8)
        .build()
        .build();

      expect(animation.keyframes).toHaveLength(2);
      expect(animation.keyframes[0].time).toBe(0.0);
      expect(animation.keyframes[0].easing).toBe("linear");
      expect(animation.keyframes[0].boneRotations.size).toBe(2);
      expect(animation.keyframes[1].time).toBe(0.15);
      expect(animation.keyframes[1].bonePositions.size).toBe(1);
    });

  });

  describe("default values", () => {
    it("should use sensible defaults", () => {
      const animation = AnimationBuilder.create("idle").build();

      expect(animation.duration).toBe(1.0);
      expect(animation.loop).toBe(false);
      expect(animation.type).toBe("idle");
      expect(animation.koreanName).toBe("idle");
    });
  });

  describe("method chaining", () => {
    it("should support method chaining", () => {
      const builder = AnimationBuilder.create("test");

      const result1 = builder.withDuration(1.0);
      const result2 = result1.withLoop(true);
      const result3 = result2.withType("movement");

      expect(result1).toBe(builder);
      expect(result2).toBe(builder);
      expect(result3).toBe(builder);
    });
  });
});

