/**
 * Movement System Module
 *
 * **Korean**: 이동 시스템 (Movement System)
 *
 * Exports for the injury-based movement system including modifiers,
 * integration helpers, and type definitions.
 *
 * @module systems/movement
 * @category Movement System
 * @korean 이동시스템
 */

export {
  injuryMovementModifier,
} from "./InjuryMovementModifier";

// Re-export STANCE_SPEED_MODIFIERS from MovementPhysics for convenience
export { STANCE_SPEED_MODIFIERS } from "../physics/MovementPhysics";
