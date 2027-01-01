/**
 * Three.js Optimization Module
 *
 * Performance optimization utilities for mobile and desktop rendering.
 * Includes LOD system, instanced geometry, and adaptive quality management.
 *
 * @module components/shared/three/optimization
 * @category Performance Optimization
 * @korean 최적화모듈
 */

export {
  AdaptiveQualitySystem,
  useAdaptiveQuality,
  QUALITY_PRESETS,
  type QualityLevel,
  type QualitySettings,
  type AdaptiveQualityThresholds,
} from "./AdaptiveQuality";

