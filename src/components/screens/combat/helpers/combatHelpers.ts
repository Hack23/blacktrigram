/**
 * CombatScreen3D Helper Utilities
 *
 * Extracted helper functions and constants from CombatScreen3D
 * for better code organization and maintainability.
 *
 * @module components/combat/helpers/combatHelpers
 * @category Combat Utilities
 * @korean 전투화면도우미
 */

import { PlayerState } from "../../../../systems";
import { CombatState, TrigramStance } from "../../../../types";
import { TRIGRAM_STANCES_ORDER } from "../../../../systems/trigram/types";

/**
 * Map of trigram stances to their array indices for fast lookups
 */
export const STANCE_INDEX_MAP = new Map<TrigramStance, number>();
TRIGRAM_STANCES_ORDER.forEach((stance, index) => {
  STANCE_INDEX_MAP.set(stance, index);
});

/**
 * Round announcement fade-out delay (in milliseconds)
 * Wait for previous announcement to fully fade out before showing next one
 */
export const ANNOUNCEMENT_FADE_OUT_DELAY = 300;

/**
 * Calculate accuracy percentage for a player
 * Uses hits / (hits + misses) when miss tracking is available
 * Falls back to 100% if hits exist but no miss tracking, or 0% if no combat activity
 *
 * @param player - Player state with combat statistics
 * @returns Accuracy percentage (0-100)
 *
 * @example
 * ```typescript
 * const accuracy = calculateAccuracy(playerState);
 * console.log(`Accuracy: ${accuracy}%`);
 * ```
 */
export const calculateAccuracy = (player: PlayerState): number => {
  const hits = player.hitsLanded ?? 0;
  const misses = player.misses ?? 0;
  const totalAttempts = hits + misses;

  if (totalAttempts > 0) {
    return (hits / totalAttempts) * 100;
  }

  return hits > 0 ? 100 : 0;
};

/**
 * Build the state update that rests a fighter for a new round.
 *
 * Uses the fighter's own maximum pools (archetypes differ: e.g. Musa has
 * 120 HP / 110 stamina) rather than fixed 100s, which previously left
 * high-capacity fighters below their own max at every round start.
 * Body-part health is restored by copying the fighter's own maxima so
 * later mutations never alias the template object.
 */
export function createRoundResetUpdates(
  player: PlayerState | undefined,
): Partial<PlayerState> {
  return {
    health: player?.maxHealth ?? 100,
    stamina: player?.maxStamina ?? 100,
    ki: player?.maxKi ?? 100,
    consciousness: 100,
    pain: 0,
    balance: 100,
    combatState: CombatState.IDLE,
    isStunned: false,
    isBlocking: false,
    ...(player?.bodyPartMaxHealth
      ? { bodyPartHealth: { ...player.bodyPartMaxHealth } }
      : {}),
  };
}

/**
 * Zero a fighter's cumulative match statistics for a fresh match.
 */
export function createMatchStatsResetUpdates(): Partial<PlayerState> {
  return {
    totalDamageDealt: 0,
    totalDamageReceived: 0,
    hitsLanded: 0,
    hitsTaken: 0,
    misses: 0,
    criticalHits: 0,
    perfectStrikes: 0,
    vitalPointHits: 0,
    perfectBlocks: 0,
    comboCount: 0,
    maxCombo: 0,
    combosExecuted: 0,
    techniquesUsed: [],
  };
}

/** Round score for a versus match. */
export interface MatchScore {
  readonly player1: number;
  readonly player2: number;
}

/**
 * Return a new score with `winner` credited one round win. Pure: the
 * caller owns publishing it (ref + deferred setState in CombatScreen3D).
 */
export function incrementMatchScore(
  score: MatchScore,
  winner: 0 | 1,
): MatchScore {
  return {
    player1: winner === 0 ? score.player1 + 1 : score.player1,
    player2: winner === 1 ? score.player2 + 1 : score.player2,
  };
}

/**
 * Match winner once either side reaches `winsNeeded` round wins
 * (first to 2 in a best-of-3), or null while the match is undecided.
 * Player 1 takes precedence if both somehow qualify.
 */
export function getMatchWinner(
  score: MatchScore,
  winsNeeded = 2,
): 0 | 1 | null {
  if (score.player1 >= winsNeeded) return 0;
  if (score.player2 >= winsNeeded) return 1;
  return null;
}

/**
 * Round winner when time expires: the fighter with more remaining
 * health wins the round; equal health is a draw (null).
 */
export function resolveTimeUpWinner(
  player1Health: number,
  player2Health: number,
): 0 | 1 | null {
  if (player1Health > player2Health) return 0;
  if (player2Health > player1Health) return 1;
  return null;
}
