/**
 * Tests for shared physics configuration utilities.
 *
 * Validates that physics configuration is consistent across screens
 * and properly adapts to mobile vs desktop devices.
 */

import { describe, it, expect } from "vitest";
import { createCameraConfig } from "../sharedPhysicsConfig";
import {
  BASE_STAMINA_REGEN_RATE,
  BASE_MOVEMENT_ACCELERATION,
  COMBAT_RANGES_METERS,
} from "@/types/physicsConstants";

describe("sharedPhysicsConfig", () => {
  describe("createCameraConfig", () => {
    it("should create mobile camera configuration", () => {
      const config = createCameraConfig(true);

      expect(config).toEqual({
        fov: 55,
        position: [0, 6, 10],
        near: 0.1,
        far: 1000,
      });
    });

    it("should create desktop camera configuration", () => {
      const config = createCameraConfig(false);

      expect(config).toEqual({
        fov: 60,
        position: [0, 8, 12],
        near: 0.1,
        far: 1000,
      });
    });

    it("should have different FOV for mobile vs desktop", () => {
      const mobile = createCameraConfig(true);
      const desktop = createCameraConfig(false);

      expect(mobile.fov).toBeLessThan(desktop.fov);
    });

    it("should have closer camera position for mobile", () => {
      const mobile = createCameraConfig(true);
      const desktop = createCameraConfig(false);

      // Y position (height)
      expect(mobile.position[1]).toBeLessThan(desktop.position[1]);
      // Z position (distance)
      expect(mobile.position[2]).toBeLessThan(desktop.position[2]);
    });
  });

});
