/**
 * Korean Vital Points (급소) - Complete 70-Point System
 *
 * This module provides the complete Korean martial arts vital point system
 * with all 70 anatomical targets. This is the primary export used by all
 * combat and training components.
 *
 * **Architecture Note**: This module re-exports VITAL_POINTS_DATA as
 * KOREAN_VITAL_POINTS to maintain backwards compatibility while providing
 * the complete 70-point system. All new code should use VITAL_POINTS_DATA
 * directly from VitalPointsData.ts.
 *
 * @module systems/vitalpoint/KoreanVitalPoints
 * @see {@link ./VitalPointsData.ts} for the complete data source
 */

import {
  VitalPointCategory,
  VitalPointSeverity,
} from "../../types/common";
import { VitalPoint } from "./types";
import { VITAL_POINTS_DATA } from "./VitalPointsData";

/**
 * Complete Korean vital points (급소) system - All 70 anatomical targets
 *
 * **Distribution**:
 * - Head: 12 points (neurological, vascular, skeletal)
 * - Torso: 24 points (organs, ribs, spine, respiratory)
 * - Arms: 17 points (joints, nerves, skeletal)
 * - Legs: 17 points (joints, nerves, mobility)
 *
 * **Severity Levels** (actual counts in VITAL_POINTS_DATA):
 * - LETHAL (4 points): Life-threatening strikes
 * - CRITICAL (14 points): Severe incapacitation
 * - MAJOR (21 points): Significant damage
 * - MODERATE (24 points): Moderate effectiveness
 * - MINOR (7 points): Low damage points
 *
 * @korean 급소시스템
 */
export const KOREAN_VITAL_POINTS: readonly VitalPoint[] = VITAL_POINTS_DATA;

/**
 * Filter vital points by body region ID prefix (head_, torso_, arm_, leg_)
 *
 * @param regionPrefix - Region prefix to filter by (e.g., "head_", "torso_")
 * @returns Array of vital points in that region
 *
 * @korean 부위별급소
 */
export const getVitalPointsByRegion = (regionPrefix: string): VitalPoint[] => {
  return KOREAN_VITAL_POINTS.filter((vp) => vp.id.startsWith(regionPrefix));
};

/**
 * Get a specific vital point by its unique ID
 *
 * @param id - Unique vital point identifier
 * @returns The vital point or undefined if not found
 *
 * @korean 급소검색
 */
export const getVitalPointById = (id: string): VitalPoint | undefined => {
  return KOREAN_VITAL_POINTS.find((vp) => vp.id === id);
};

/**
 * Get vital points statistics for the complete 70-point system
 *
 * @returns Statistics about the vital points system
 *
 * @korean 급소통계
 */
export const getVitalPointsStats = () => {
  const stats = {
    total: KOREAN_VITAL_POINTS.length,
    byRegion: {
      head: KOREAN_VITAL_POINTS.filter((vp) => vp.id.startsWith("head_")).length,
      torso: KOREAN_VITAL_POINTS.filter((vp) => vp.id.startsWith("torso_")).length,
      arms: KOREAN_VITAL_POINTS.filter((vp) => vp.id.startsWith("arm_")).length,
      legs: KOREAN_VITAL_POINTS.filter((vp) => vp.id.startsWith("leg_")).length,
    },
    bySeverity: {
      lethal: KOREAN_VITAL_POINTS.filter((vp) => vp.severity === VitalPointSeverity.LETHAL).length,
      critical: KOREAN_VITAL_POINTS.filter((vp) => vp.severity === VitalPointSeverity.CRITICAL).length,
      major: KOREAN_VITAL_POINTS.filter((vp) => vp.severity === VitalPointSeverity.MAJOR).length,
      moderate: KOREAN_VITAL_POINTS.filter((vp) => vp.severity === VitalPointSeverity.MODERATE).length,
      minor: KOREAN_VITAL_POINTS.filter((vp) => vp.severity === VitalPointSeverity.MINOR).length,
    },
    byCategory: {
      neurological: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.NEUROLOGICAL).length,
      skeletal: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.SKELETAL).length,
      vascular: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.VASCULAR).length,
      organ: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.ORGAN).length,
      joint: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.JOINT).length,
      muscular: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.MUSCULAR).length,
      respiratory: KOREAN_VITAL_POINTS.filter((vp) => vp.category === VitalPointCategory.RESPIRATORY).length,
    },
  };
  
  return stats;
};

export default KOREAN_VITAL_POINTS;
