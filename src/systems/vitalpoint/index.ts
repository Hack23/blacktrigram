/**
 * @module systems/vitalpoint
 * @category Vital Point System
 */

export * from "./DamageCalculator";
export { calculateEnhancedVulnerability, calculateMeridianFlow, generateMeridianEffects } from "./KoreanAnatomy";
export { getVitalPointById, KOREAN_VITAL_POINTS, getVitalPointsStats } from "./KoreanVitalPoints";
export { getVitalPointsForMeridian, getMeridiansForVitalPoint } from "./MeridianVitalPointMapping";
export {
  DEFAULT_BODY_ATTRIBUTES,
  getVitalPointSeverityColor,
  getVitalPointAttachment,
  getVitalPointBodyPosition,
  getVitalPointMarkerRadius,
  getLiveVitalPointPosition,
  VITAL_POINT_ANATOMY,
  resolveVitalPointOffset,
} from "./VitalPointBodyMapping";
export type { VitalPointAttachment, VitalPointAnatomyDefinition } from "./VitalPointBodyMapping";
export * from "./types";

// Re-export types
export type { VitalPointNames } from "./types";
