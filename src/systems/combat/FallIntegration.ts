/**
 * Fall Integration Utilities
 *
 * Helper functions to check for fall conditions and determine fall animations
 * based on balance and consciousness systems.
 *
 * @module systems/combat/FallIntegration
 * @category Combat System
 * @korean 낙법통합
 */

import type { AnimationState, FallType } from "../animation/core/types";
import { FALL_TYPE_TO_ANIMATION } from "../animation/core/types";
import type { CombatSystem } from "../CombatSystem";
import type { PlayerState } from "../player";
import type { Position } from "../../types/common";

/**
 * Result of fall check with animation state
 * @korean 낙법확인결과
 */
export interface FallCheckResult {
  /** Whether a fall should be triggered */
  readonly shouldFall: boolean;
  /** Fall type if falling */
  readonly fallType?: FallType;
  /** Animation state to transition to */
  readonly animationState?: AnimationState;
  /** Reason for fall */
  readonly reason?: "balance" | "consciousness";
}

/**
 * World angles describing a landed hit, for {@link checkForFall}.
 *
 * Angles use the same yaw convention as `getFacing` in
 * `hooks/useFighterFootwork` (`atan2(dx, dy)`, 0 = +Y), so they can be
 * compared against fighter rotations directly.
 *
 * @korean 낙법각도
 */
export interface FallAngles {
  /** World bearing from defender to attacker; undefined when positions coincide. */
  readonly attackAngle?: number;
  /** Defender's world facing yaw. */
  readonly playerFacing: number;
}

/**
 * Derives fall angles from attacker/defender positions.
 *
 * Fighters face their opponent (the combat screen derives each fighter's
 * rotation as `getFacing(defender, attacker)`), so the defender's facing
 * equals the defender→attacker bearing and the relative attack angle is
 * ~0 (frontal). Consequence: a normal landed hit resolves through the
 * frontal quadrants — balance loss knocks the defender backward and
 * consciousness loss collapses backward. Forward/side falls require
 * off-axis impacts (e.g. a defender struck while turned away, where the
 * caller supplies a facing different from the source bearing) or the
 * stance-based fallback used when the positions coincide and no angle
 * can be derived.
 *
 * @param defenderPosition - Defender position at impact
 * @param attackerPosition - Attacker position at impact
 * @returns Source bearing (when derivable) and defender facing yaw
 *
 * @korean 낙법각도계산
 */
export function computeFallAngles(
  defenderPosition: Position,
  attackerPosition: Position
): FallAngles {
  const dx = attackerPosition.x - defenderPosition.x;
  const dy = attackerPosition.y - defenderPosition.y;
  if (dx === 0 && dy === 0) {
    return { attackAngle: undefined, playerFacing: 0 };
  }
  const bearing = Math.atan2(dx, dy);
  return { attackAngle: bearing, playerFacing: bearing };
}

/**
 * Checks if player should fall and determines fall animation.
 *
 * Integrates BalanceSystem and ConsciousnessSystem to check fall conditions.
 * Returns animation state to transition to if fall is triggered.
 *
 * Korean terminology:
 * - 균형상실 (Gyunhyeong Sangsil): Balance loss
 * - 의식상실 (Uisik Sangsil): Consciousness loss
 *
 * @param player - Player state to check
 * @param combatSystem - Combat system with balance and consciousness systems
 * @param lastImpactAngle - Optional world bearing of the impact source
 *   (defender→attacker, `getFacing` yaw convention), for consciousness falls
 * @param attackAngle - Optional world bearing of the attack source
 *   (defender→attacker), for balance falls
 * @param playerFacing - Defender's world facing yaw in the same convention.
 *   Angles are interpreted relative to this facing; the default of 0
 *   preserves the legacy relative-angle interpretation for callers that
 *   already supply facing-relative angles.
 * @returns Fall check result with animation state
 *
 * @example
 * ```typescript
 * const fallCheck = checkForFall(player, combatSystem, undefined, attackAngle);
 * if (fallCheck.shouldFall && fallCheck.animationState) {
 *   animationMachine.transitionTo(fallCheck.animationState);
 *   console.log(`Player falling: ${fallCheck.reason}`);
 * }
 * ```
 *
 * @korean 낙법확인
 */
export function checkForFall(
  player: PlayerState,
  combatSystem: CombatSystem,
  lastImpactAngle?: number,
  attackAngle?: number,
  playerFacing: number = 0
): FallCheckResult {
  const balanceSystem = combatSystem.getBalanceSystem();
  const consciousnessSystem = combatSystem.getConsciousnessSystem();

  // Check consciousness first (higher priority - complete loss of control)
  if (consciousnessSystem.shouldTriggerFall(player)) {
    const fallType = consciousnessSystem.determineFallType(
      player,
      lastImpactAngle,
      playerFacing
    );
    return {
      shouldFall: true,
      fallType,
      animationState: FALL_TYPE_TO_ANIMATION[fallType],
      reason: "consciousness",
    };
  }

  // Check balance (lower priority - still some control)
  if (balanceSystem.shouldTriggerFall(player)) {
    // Use attack angle if available, otherwise use stance-based fall
    const fallType =
      attackAngle !== undefined
        ? balanceSystem.determineFallType(player, attackAngle, "mid", playerFacing)
        : balanceSystem.determineFallTypeFromStance(player.currentStance);

    return {
      shouldFall: true,
      fallType,
      animationState: FALL_TYPE_TO_ANIMATION[fallType],
      reason: "balance",
    };
  }

  // No fall condition met
  return {
    shouldFall: false,
  };
}


/**
 * Gets Korean description for fall type.
 *
 * @param fallType - Type of fall
 * @returns Korean and English names
 *
 * @korean 낙법이름
 */
export function getFallTypeName(fallType: FallType): {
  korean: string;
  english: string;
} {
  const names: Record<FallType, { korean: string; english: string }> = {
    forward: { korean: "전방낙법", english: "Forward Fall" },
    backward: { korean: "후방낙법", english: "Backward Fall" },
    side_left: { korean: "좌측낙법", english: "Left Side Fall" },
    side_right: { korean: "우측낙법", english: "Right Side Fall" },
  };

  return names[fallType];
}
