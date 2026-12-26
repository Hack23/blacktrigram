/**
 * Shared physics configuration for Black Trigram screens.
 *
 * **Korean**: 공유 물리 설정
 *
 * This module provides shared physics configuration utilities to ensure
 * consistent physics behavior, coordinate systems, and camera setup across
 * TrainingScreen3D and CombatScreen3D.
 *
 * ## Synchronization Guarantees
 *
 * All screens using these utilities will have:
 * - Identical camera FOV and positioning for same device types
 * - Consistent arena bounds calculations
 * - Same physics constants (acceleration, stamina regen, etc.)
 * - Unified coordinate system (meter-based)
 * - Matching movement speed and range calculations
 *
 * @module utils/sharedPhysicsConfig
 * @category Physics
 * @korean 공유물리설정
 */


/**
 * Camera configuration for 3D rendering.
 *
 * **Korean**: 카메라 설정
 *
 */
interface CameraConfiguration {
  /** Field of view in degrees */
  readonly fov: number;
  /** Camera position [x, y, z] in meters */
  readonly position: readonly [number, number, number];
  /** Near clipping plane */
  readonly near: number;
  /** Far clipping plane */
  readonly far: number;
}

/**
 * Create camera configuration based on device type.
 *
 * Mobile devices get a tighter FOV and closer camera position
 * for better framing of the smaller arena. Desktop gets a wider
 * FOV and further camera for full arena view.
 *
 * **Korean**: 카메라 설정 생성
 *
 * @param isMobile - Whether the device is mobile
 * @returns Camera configuration for device type
 *
 * @example
 * ```typescript
 * const mobile = createCameraConfig(true);
 * // { fov: 55, position: [0, 6, 10], near: 0.1, far: 1000 }
 *
 * const desktop = createCameraConfig(false);
 * // { fov: 60, position: [0, 8, 12], near: 0.1, far: 1000 }
 * ```
 *
 */
export function createCameraConfig(isMobile: boolean): CameraConfiguration {
  if (isMobile) {
    return {
      fov: 55, // Tighter FOV for smaller mobile arena
      position: [0, 6, 10], // Closer camera
      near: 0.1,
      far: 1000,
    };
  }

  return {
    fov: 60, // Standard FOV for desktop
    position: [0, 8, 12], // Further back for full view
    near: 0.1,
    far: 1000,
  };
}

