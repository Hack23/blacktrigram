/**
 * Barrel exports for the systems module.
 *
 * Re-exports all types, classes, and utilities from the combat,
 * vital point, effect, layout, and player subsystems.
 *
 * @module systems
 * @category Game Systems
 */

// Base system interface types
export type {
  HitEffect,
  StatusEffect,
} from "./types";

// Export specific system types
export type {
  CombatResult,
} from "./combat";

// NOTE: `VitalPointSystem` is intentionally NOT re-exported here: the name
// is ambiguous (interface in vitalpoint/types vs class in VitalPointSystem.ts)
// and was silently excluded under the previous `export *` barrels.
export type {
  AnatomicalRegion,
  DamageResult,
  KoreanTechnique,
  VitalPoint,
  VitalPointEffect,
  VitalPointHitResult,
} from "./vitalpoint";

export type {
  TrigramTransitionCost,
} from "./trigram";

// Re-export system types

export * from "./ai";
export * from "./bodypart";
export * from "./breathing";
export * from "./combat";
export { getFallTypeName, computeFallAngles, checkForFall } from "./combat/FallIntegration";
export { CombatSystem } from "./CombatSystem";
export * from "./effects";

export * from "./movement";
export * from "./player";
export * from "./progression";
export * from "./trigram";
export { TrigramSystem } from "./TrigramSystem";
export { PLAYER_ARCHETYPES_DATA, COMBAT_CONTROLS } from "./types";
export * from "./vitalpoint";
