import { describe, it, expect } from "vitest";
import {
  HAND_POSES,
  MARTIAL_POSES,
  KOREAN_STANCE_BIOMECHANICS,
  AnimationType,
  calculateStanceWidth,
  type HandPoseType,
} from "./MartialArtsConstants";

describe("MartialArtsConstants", () => {
  describe("HAND_POSES", () => {
    it("should have all standard hand poses", () => {
      expect(HAND_POSES.FIST).toBeDefined();
      expect(HAND_POSES.OPEN_PALM).toBeDefined();
      expect(HAND_POSES.SPEAR_HAND).toBeDefined();
      expect(HAND_POSES.KNIFE_HAND).toBeDefined();
      expect(HAND_POSES.HAMMER_FIST).toBeDefined();
    });

    it("should have complete finger joint definitions for FIST", () => {
      const fist = HAND_POSES.FIST;
      
      // Thumb (3 joints)
      expect(fist.thumb_meta).toHaveLength(3);
      expect(fist.thumb_prox).toHaveLength(3);
      expect(fist.thumb_dist).toHaveLength(3);
      
      // Index finger (4 joints)
      expect(fist.index_meta).toHaveLength(3);
      expect(fist.index_prox).toHaveLength(3);
      expect(fist.index_inter).toHaveLength(3);
      expect(fist.index_dist).toHaveLength(3);
      
      // Middle finger (4 joints)
      expect(fist.middle_meta).toHaveLength(3);
      expect(fist.middle_prox).toHaveLength(3);
      expect(fist.middle_inter).toHaveLength(3);
      expect(fist.middle_dist).toHaveLength(3);
      
      // Ring finger (4 joints)
      expect(fist.ring_meta).toHaveLength(3);
      expect(fist.ring_prox).toHaveLength(3);
      expect(fist.ring_inter).toHaveLength(3);
      expect(fist.ring_dist).toHaveLength(3);
      
      // Pinky finger (4 joints)
      expect(fist.pinky_meta).toHaveLength(3);
      expect(fist.pinky_prox).toHaveLength(3);
      expect(fist.pinky_inter).toHaveLength(3);
      expect(fist.pinky_dist).toHaveLength(3);
    });

    it("should have valid numeric rotation values", () => {
      Object.values(HAND_POSES).forEach((pose) => {
        Object.values(pose).forEach((joint) => {
          expect(Array.isArray(joint)).toBe(true);
          expect(joint).toHaveLength(3);
          joint.forEach((value: number) => {
            expect(typeof value).toBe("number");
            expect(isNaN(value)).toBe(false);
          });
        });
      });
    });

    it("should have FIST pose with curled fingers", () => {
      const fist = HAND_POSES.FIST;
      
      // Fingers should be curled (positive rotation on prox/inter joints)
      expect(fist.index_prox[0]).toBeGreaterThan(1); // ~90° curl
      expect(fist.middle_prox[0]).toBeGreaterThan(1);
      expect(fist.ring_prox[0]).toBeGreaterThan(1);
      expect(fist.pinky_prox[0]).toBeGreaterThan(1);
    });

    it("should have OPEN_PALM pose with extended fingers", () => {
      const palm = HAND_POSES.OPEN_PALM;
      
      // Fingers should be mostly straight (near zero rotation)
      expect(Math.abs(palm.index_prox[0])).toBeLessThan(0.5);
      expect(Math.abs(palm.middle_prox[0])).toBeLessThan(0.5);
      expect(Math.abs(palm.ring_prox[0])).toBeLessThan(0.5);
      expect(Math.abs(palm.pinky_prox[0])).toBeLessThan(0.5);
    });

    it("should have SPEAR_HAND pose with straight fingers", () => {
      const spear = HAND_POSES.SPEAR_HAND;
      
      // All fingers should be straight (zero rotation)
      expect(spear.index_prox[0]).toBe(0);
      expect(spear.middle_prox[0]).toBe(0);
      expect(spear.ring_prox[0]).toBe(0);
      expect(spear.pinky_prox[0]).toBe(0);
    });

    it("should have different poses for different hand formations", () => {
      const fist = HAND_POSES.FIST;
      const palm = HAND_POSES.OPEN_PALM;
      
      // Fist and palm should have different finger positions
      expect(fist.index_prox[0]).not.toBe(palm.index_prox[0]);
    });

    it("should have all poses with same joint structure", () => {
      const poseNames = Object.keys(HAND_POSES);
      const firstPose = HAND_POSES[poseNames[0] as keyof typeof HAND_POSES];
      const jointCount = Object.keys(firstPose).length;
      
      poseNames.forEach((name) => {
        const pose = HAND_POSES[name as keyof typeof HAND_POSES];
        expect(Object.keys(pose)).toHaveLength(jointCount);
      });
    });

    it("should have at least 5 different hand poses", () => {
      const poseCount = Object.keys(HAND_POSES).length;
      expect(poseCount).toBeGreaterThanOrEqual(5);
    });
  });

  describe("MARTIAL_POSES", () => {
    it("should have common martial arts poses", () => {
      expect(MARTIAL_POSES.GUARD).toBeDefined();
      expect(MARTIAL_POSES.HIGH_GUARD).toBeDefined();
    });

    it("should have valid rotation arrays for each pose", () => {
      Object.values(MARTIAL_POSES).forEach((pose) => {
        expect(pose).toBeDefined();
        expect(Array.isArray(pose) || typeof pose === "object").toBe(true);
      });
    });

    it("should have exactly the guard poses", () => {
      const poseCount = Object.keys(MARTIAL_POSES).length;
      expect(poseCount).toBe(2);
    });

    it("should have guard stance definition", () => {
      const guard = MARTIAL_POSES.GUARD;
      expect(guard).toBeDefined();
      expect(guard).toHaveProperty("leftShoulder");
      expect(guard).toHaveProperty("rightShoulder");
    });

    it("should have high guard definition", () => {
      const highGuard = MARTIAL_POSES.HIGH_GUARD;
      expect(highGuard).toBeDefined();
      expect(highGuard).toHaveProperty("leftShoulder");
      expect(highGuard).toHaveProperty("rightShoulder");
    });

    it("should have different poses with different configurations", () => {
      const poses = Object.values(MARTIAL_POSES);
      expect(poses.length).toBeGreaterThan(1);
      
      // Check that poses are distinct objects
      const firstPose = poses[0];
      const secondPose = poses[1];
      expect(firstPose).not.toBe(secondPose);
    });
  });

  describe("KOREAN_STANCE_BIOMECHANICS", () => {
    it("should have common Korean martial arts stances", () => {
      expect(KOREAN_STANCE_BIOMECHANICS.GEON_HEAVEN).toBeDefined(); // Forward stance
      expect(KOREAN_STANCE_BIOMECHANICS.TAE_LAKE).toBeDefined(); // Cat stance
      expect(KOREAN_STANCE_BIOMECHANICS.LI_FIRE).toBeDefined(); // Fighting stance
    });

    it("should have valid biomechanics data for each stance", () => {
      Object.values(KOREAN_STANCE_BIOMECHANICS).forEach((stance) => {
        expect(stance).toBeDefined();
        expect(typeof stance).toBe("object");
      });
    });

    it("should have at least 3 Korean stances", () => {
      const stanceCount = Object.keys(KOREAN_STANCE_BIOMECHANICS).length;
      expect(stanceCount).toBeGreaterThanOrEqual(3);
    });

    it("should have stance objects with required properties", () => {
      Object.values(KOREAN_STANCE_BIOMECHANICS).forEach((stance) => {
        expect(stance).toHaveProperty("stanceWidth");
        expect(stance).toHaveProperty("weightDistribution");
        expect(typeof stance.stanceWidth).toBe("number");
        expect(typeof stance.weightDistribution).toBe("object");
      });
    });
  });

  describe("AnimationType Enum", () => {
    it("should have punch animation types", () => {
      expect(AnimationType.JAB).toBeDefined();
      expect(AnimationType.CROSS).toBeDefined();
      expect(AnimationType.HOOK).toBeDefined();
      expect(AnimationType.UPPERCUT).toBeDefined();
    });

    it("should have kick animation types", () => {
      expect(AnimationType.FRONT_KICK).toBeDefined();
      expect(AnimationType.ROUNDHOUSE_KICK).toBeDefined();
      expect(AnimationType.SIDE_KICK).toBeDefined();
      expect(AnimationType.BACK_KICK).toBeDefined();
    });

    it("should have defensive animation types", () => {
      expect(AnimationType.BLOCK).toBeDefined();
      expect(AnimationType.PARRY).toBeDefined();
    });

    it("should have movement animation types", () => {
      expect(AnimationType.WALK).toBeDefined();
      expect(AnimationType.STEP_FORWARD).toBeDefined();
    });

    it("should have stance animation types", () => {
      expect(AnimationType.IDLE).toBeDefined();
      expect(AnimationType.IDLE_STANCE).toBeDefined();
    });

    it("should have string values for each type", () => {
      Object.values(AnimationType).forEach((type) => {
        expect(typeof type).toBe("string");
        expect(type.length).toBeGreaterThan(0);
      });
    });

    it("should have unique animation type values", () => {
      const types = Object.values(AnimationType);
      const uniqueTypes = new Set(types);
      expect(uniqueTypes.size).toBe(types.length);
    });

    it("should have at least 20 animation types", () => {
      const typeCount = Object.keys(AnimationType).length;
      expect(typeCount).toBeGreaterThanOrEqual(20);
    });
  });

  describe("calculateStanceWidth", () => {
    it("should calculate stance width from multiplier and shoulder width", () => {
      // Act
      const width = calculateStanceWidth(1.5, 0.5);

      // Assert
      expect(width).toBeGreaterThan(0);
      expect(typeof width).toBe("number");
    });

    it("should return proportional width for different multipliers", () => {
      // Arrange
      const shoulderWidth = 0.5;

      // Act
      const narrow = calculateStanceWidth(1.0, shoulderWidth);
      const wide = calculateStanceWidth(2.0, shoulderWidth);

      // Assert - Higher multiplier should give wider stance
      expect(wide).toBeGreaterThan(narrow);
    });

    it("should handle typical multiplier values", () => {
      // Act
      const width = calculateStanceWidth(1.5, 0.5);

      // Assert
      expect(width).toBeGreaterThan(0);
      expect(width).toBeLessThan(5.0); // Reasonable max
    });

    it("should handle small multiplier", () => {
      // Act
      const width = calculateStanceWidth(0.5, 0.5);

      // Assert
      expect(width).toBeGreaterThan(0);
    });

    it("should handle large multiplier", () => {
      // Act
      const width = calculateStanceWidth(3.0, 0.5);

      // Assert
      expect(width).toBeGreaterThan(0);
      expect(isFinite(width)).toBe(true);
    });

    it("should return finite values for valid inputs", () => {
      // Act
      const width = calculateStanceWidth(1.5, 0.5);

      // Assert
      expect(isFinite(width)).toBe(true);
      expect(isNaN(width)).toBe(false);
    });
  });

  describe("Type Exports", () => {
    it("should export HandPoseType", () => {
      // This test verifies the type exists at compile time
      const pose: HandPoseType = HAND_POSES.FIST;
      expect(pose).toBeDefined();
    });

    it("should export MartialPoseName-keyed poses", () => {
      const pose: (typeof MARTIAL_POSES)[keyof typeof MARTIAL_POSES] = MARTIAL_POSES.GUARD;
      expect(pose).toBeDefined();
      expect(pose).toHaveProperty("leftShoulder");
    });

  });

  describe("Edge Cases", () => {

    it("should handle calculateStanceWidth with zero multiplier", () => {
      // Act
      const width = calculateStanceWidth(0, 0.5);

      // Assert - May return 0 or valid number
      expect(width).toBeDefined();
      expect(typeof width).toBe("number");
    });

    it("should handle calculateStanceWidth with negative multiplier", () => {
      // Act
      const width = calculateStanceWidth(-1.5, 0.5);

      // Assert - Should handle gracefully
      expect(width).toBeDefined();
    });
  });
});
