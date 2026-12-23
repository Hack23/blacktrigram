/**
 * useCombatAttackMovement Hook - Track Attack Movement for Combat Characters
 *
 * Custom hook for managing attack movement physics during combat animations.
 * Supports two fighters with simultaneous attack movements and arena bounds.
 *
 * @korean 전투공격이동훅 - 전투 공격 이동 추적
 */

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AnimationType } from "@/systems/animation";
import { AttackMovementPhysics } from "@/systems/physics";
import { TrigramStance } from "@/types/common";

/**
 * Calculate attack direction from attacker to defender
 * 공격자에서 방어자로의 공격 방향 계산
 *
 * @param attackerPos - Attacker position
 * @param defenderPos - Defender position
 * @returns Normalized direction vector
 */
function calculateAttackDirection(
  attackerPos: [number, number, number],
  defenderPos: [number, number, number],
): THREE.Vector3 {
  const direction = new THREE.Vector3(
    defenderPos[0] - attackerPos[0],
    0, // Keep movement horizontal
    defenderPos[2] - attackerPos[2],
  );
  return direction.normalize();
}

/**
 * Configuration for combat attack movement
 */
export interface CombatAttackMovementConfig {
  /** Whether player 1 is currently attacking */
  readonly player1Attacking: boolean;
  /** Player 1 animation type */
  readonly player1AnimationType?: AnimationType;
  /** Player 1 current stance */
  readonly player1Stance: TrigramStance;
  /** Player 1 base position */
  readonly player1BasePosition: [number, number, number];
  /** Player 1 animation duration in seconds (default: 0.4) */
  readonly player1AnimationDuration?: number;

  /** Whether player 2 is currently attacking */
  readonly player2Attacking: boolean;
  /** Player 2 animation type */
  readonly player2AnimationType?: AnimationType;
  /** Player 2 current stance */
  readonly player2Stance: TrigramStance;
  /** Player 2 base position */
  readonly player2BasePosition: [number, number, number];
  /** Player 2 animation duration in seconds (default: 0.4) */
  readonly player2AnimationDuration?: number;

  /** Default animation duration in seconds for both players if individual values not specified (default: 0.4) */
  readonly animationDuration?: number;
}

/**
 * Return value from useCombatAttackMovement hook
 */
export interface CombatAttackMovementResult {
  /** Player 1 current position including attack movement */
  readonly player1Position: [number, number, number];
  /** Player 2 current position including attack movement */
  readonly player2Position: [number, number, number];
  /** Whether player 1 is in forward lunge phase */
  readonly player1IsLunging: boolean;
  /** Whether player 2 is in forward lunge phase */
  readonly player2IsLunging: boolean;
}

interface AttackLungeConfig {
  readonly attacking: boolean;
  readonly animationType?: AnimationType;
  readonly stance: TrigramStance;
  readonly base: [number, number, number];
  readonly opponent: [number, number, number];
  readonly duration: number;
}

interface LungeOffset {
  readonly x: number;
  readonly z: number;
  readonly isLunging: boolean;
}

const AT_BASE: LungeOffset = { x: 0, z: 0, isLunging: false };
const ORIGIN = new THREE.Vector3();

/**
 * Lunge of one fighter as an offset from wherever they stand.
 *
 * The offset is planned once when the attack starts, so either fighter moving
 * during the technique neither cancels nor restarts it.
 *
 * @korean 공격돌진
 */
function useAttackLunge(config: AttackLungeConfig): {
  readonly position: [number, number, number];
  readonly isLunging: boolean;
} {
  const { attacking, animationType, base } = config;
  const [offset, setOffset] = useState<LungeOffset>(AT_BASE);
  const latest = useRef(config);
  useEffect(() => {
    latest.current = config;
  });

  useEffect(() => {
    if (!attacking || !animationType) return;
    const { stance, base: from, opponent, duration } = latest.current;
    const physics = new AttackMovementPhysics();
    const lunge = physics.calculateAttackMovement({
      animationType,
      currentStance: stance,
      direction: calculateAttackDirection(from, opponent),
      animationDuration: duration,
    });
    const startedAt = performance.now();
    let frame = 0;
    const advance = (): void => {
      const elapsed = (performance.now() - startedAt) / 1000;
      if (elapsed >= lunge.totalDuration) {
        setOffset(AT_BASE);
        return;
      }
      const { x, z } = physics.applyAttackMovement(
        ORIGIN,
        lunge,
        elapsed,
        elapsed >= lunge.lungeDuration,
      );
      setOffset({ x, z, isLunging: elapsed < lunge.totalDuration / 2 });
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      setOffset(AT_BASE);
    };
  }, [attacking, animationType]);

  const position = useMemo<[number, number, number]>(
    () => [base[0] + offset.x, base[1], base[2] + offset.z],
    [base, offset.x, offset.z],
  );
  return { position, isLunging: offset.isLunging };
}

/**
 * useCombatAttackMovement hook
 *
 * Tracks attack movement physics for both fighters in combat.
 * Automatically handles lunge and recovery phases with smooth easing.
 * Calculates attack direction between fighters dynamically.
 *
 * @param config - Combat attack movement configuration
 * @returns Current positions and movement states for both fighters
 *
 * @example
 * ```typescript
 * const {
 *   player1Position,
 *   player2Position,
 *   player1IsLunging
 * } = useCombatAttackMovement({
 *   player1Attacking: isPlayer1Attacking,
 *   player1AnimationType: AnimationType.ROUNDHOUSE_KICK,
 *   player1Stance: player1.stance,
 *   player1BasePosition: [5, 0, 0],
 *   player2Attacking: false,
 *   player2AnimationType: undefined,
 *   player2Stance: player2.stance,
 *   player2BasePosition: [-5, 0, 0],
 * });
 *
 * <Player3D position={player1Position} />
 * <Player3D position={player2Position} />
 * ```
 *
 * @korean 전투공격이동사용
 */
export function useCombatAttackMovement(
  config: CombatAttackMovementConfig,
): CombatAttackMovementResult {
  const { animationDuration = 0.4 } = config;
  const player1 = useAttackLunge({
    attacking: config.player1Attacking,
    animationType: config.player1AnimationType,
    stance: config.player1Stance,
    base: config.player1BasePosition,
    opponent: config.player2BasePosition,
    duration: config.player1AnimationDuration ?? animationDuration,
  });
  const player2 = useAttackLunge({
    attacking: config.player2Attacking,
    animationType: config.player2AnimationType,
    stance: config.player2Stance,
    base: config.player2BasePosition,
    opponent: config.player1BasePosition,
    duration: config.player2AnimationDuration ?? animationDuration,
  });

  return {
    player1Position: player1.position,
    player2Position: player2.position,
    player1IsLunging: player1.isLunging,
    player2IsLunging: player2.isLunging,
  };
}
