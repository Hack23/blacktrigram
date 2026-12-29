/**
 * Facial expression system for realistic combat emotion
 * 
 * Manages facial expression state based on combat conditions:
 * - Health, stamina, pain, consciousness levels
 * - Recent combat events (hits taken/landed)
 * - Dynamic expression transitions
 * 
 * @module systems/animation/FacialExpressions
 * @category Animation System
 * @korean 얼굴표정시스템
 */

import {
  FacialExpression,
  type FacialDamageState,
  DEFAULT_FACIAL_DAMAGE,
} from "@/types/facial";

/**
 * Get facial expression based on current combat state
 * 
 * Evaluates fighter's physical and mental state to determine appropriate
 * facial expression. Priority order:
 * 1. Defeated (unconscious)
 * 2. Pained (just hit)
 * 3. Exhausted (low stamina)
 * 4. Victorious (just landed hit)
 * 5. Focused (high resources)
 * 6. Neutral (default)
 * 
 * @param health - Current health (0-100)
 * @param maxHealth - Maximum health
 * @param stamina - Current stamina (0-100)
 * @param pain - Pain level (0-100)
 * @param consciousness - Consciousness level (0-100)
 * @param justHit - Whether fighter was just hit
 * @param justLanded - Whether fighter just landed a hit
 * @returns Appropriate facial expression for combat state
 * 
 * @example
 * ```typescript
 * const expression = getExpressionFromCombatState(
 *   85,  // health
 *   100, // maxHealth
 *   60,  // stamina
 *   20,  // pain
 *   100, // consciousness
 *   false, // justHit
 *   true   // justLanded
 * );
 * // Returns: FacialExpression.VICTORIOUS
 * ```
 * 
 * @korean 전투상태로부터표정가져오기
 */
export const getExpressionFromCombatState = (
  health: number,
  maxHealth: number,
  stamina: number,
  _pain: number, // Reserved for future intensity calculation
  consciousness: number,
  justHit: boolean,
  justLanded: boolean
): FacialExpression => {
  // Knocked out
  if (consciousness < 20) {
    return FacialExpression.DEFEATED;
  }

  // Just got hit (always show immediate reaction; pain level can control intensity)
  if (justHit) {
    return FacialExpression.PAINED;
  }

  // Low stamina (exhausted)
  if (stamina < 30) {
    return FacialExpression.EXHAUSTED;
  }

  // Just landed a hit (brief satisfaction)
  if (justLanded) {
    return FacialExpression.VICTORIOUS;
  }

  // High focus (ready to fight)
  const healthPercentage = (health / maxHealth) * 100;
  if (stamina > 70 && healthPercentage > 60) {
    return FacialExpression.FOCUSED;
  }

  // Default calm state
  return FacialExpression.NEUTRAL;
};

/**
 * Create default facial damage state
 * 
 * @returns Default facial damage state with no damage
 * 
 * @korean 기본얼굴손상생성
 */
export const createDefaultFacialDamage = (): FacialDamageState => {
  return { ...DEFAULT_FACIAL_DAMAGE };
};
