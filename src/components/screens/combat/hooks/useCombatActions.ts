/**
 * useCombatActions Hook - Combat Action Handlers
 *
 * Custom hook for managing combat action handlers.
 * Consolidates player attack, defend, technique, and AI action logic.
 *
 * Performance:
 * - Memoized callbacks to prevent recreation
 * - Centralized action logic for better maintainability
 * - Reduces main component complexity
 *
 * @param config Combat action configuration
 * @returns Combat action handlers
 *
 * @example
 * ```typescript
 * const {
 *   handleAttack,
 *   handleDefend,
 *   handleStanceSwitch,
 *   handleAIAttack,
 *   handleAIDefend,
 *   handleAITechnique,
 *   moveAIPlayer
 * } = useCombatActions({
 *   validPlayers,
 *   playerPositions,
 *   combatState,
 *   combatActions,
 *   combatSystem,
 *   onPlayerUpdate,
 *   addCombatMessage,
 *   addHitEffect,
 *   arenaBounds
 * });
 * ```
 */

import { PlayerState } from "@/systems";
import { convertTechniqueToKorean } from "@/data/techniqueCombatAdapter";
import { resolveTechniqueCombatAnimationType } from "@/data/techniqueMappings";
import {
  AnimationType,
  getAnimationHitTiming,
  type AnimationState,
} from "@/systems/animation";
import { movementPenaltySystem } from "@/systems/bodypart";
import { inferBodyRegionFromCombatResult } from "@/systems/bodypart/BodyPartDamageIntegration";
import { clampToArenaBounds, type PhysicsArenaBounds } from "@/types/PhysicsTypes";
import {
  checkForFall,
  computeFallAngles,
  getFallTypeName,
} from "@/systems/combat/FallIntegration";
import type { CombatResult } from "@/systems/combat/types";
import { CombatSystem } from "@/systems/CombatSystem";
import { BalanceSystem } from "@/systems/combat/BalanceSystem";
import { HitEffectType } from "@/systems/effects";
import { KnockbackPhysics } from "@/systems/physics";
import { StanceManager } from "@/systems/trigram";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { getVitalPointById } from "@/systems/vitalpoint/KoreanVitalPoints";
import { KoreanTechnique } from "@/systems/vitalpoint/types";
import { Position, Technique, TrigramStance, BodyRegion, CombatState } from "@/types";
import { Injury, InjuryType } from "@/types/injury";
import { useCallback, useEffect, useRef } from "react";
import { AttackIntensity } from "./useCombatAudio";
import { CombatActions, CombatScreenState } from "./useCombatState";

/**
 * Hit position variation range for randomizing strike heights
 * Produces ±0.2 absolute units (±10% of 2.0 character height)
 */
const HIT_Y_VARIATION_RANGE = 0.4;

/**
 * BalanceSystem is stateless for stance transitions (all state lives on
 * PlayerState), so one shared instance serves the hook's stance switches.
 */
const balanceSystem = new BalanceSystem();

export const SCREEN_SHAKE_FRAME_INTERVAL_MS = 50;
export const SCREEN_SHAKE_FRAME_COUNT = 5;

/**
 * Clears every timeout in a tracked set and empties the set afterwards.
 *
 * @param timeoutIds Timeout identifiers to clear and remove
 */
function clearTimeoutSet(timeoutIds: Set<ReturnType<typeof setTimeout>>): void {
  timeoutIds.forEach((timeoutId) => {
    clearTimeout(timeoutId);
  });
  timeoutIds.clear();
}

/**
 * Calculate randomized hit position based on defender position
 * Adds vertical variation to simulate different strike heights
 *
 * @param defenderPos - Position of the defender being struck
 * @returns Hit position with randomized Y coordinate
 */
function calculateHitPosition(defenderPos: Position): { x: number; y: number } {
  const hitYVariation = (Math.random() - 0.5) * HIT_Y_VARIATION_RANGE; // ±0.2 units
  return {
    x: defenderPos.x,
    y: Math.max(0.3, Math.min(1.8, defenderPos.y + hitYVariation)),
  };
}

/**
 * Determine injury type from combat result and technique damage type
 * 전투 결과와 기술 피해 유형으로 부상 유형 결정
 *
 * @param result - Combat result with damage information
 * @param technique - Technique that was executed
 * @returns InjuryType to create
 */
/**
 * Stat deltas for a thrown strike that missed.
 *
 * Miss paths deduct resources directly instead of routing the result
 * through `CombatSystem.applyCombatResult`, so they must record the
 * attempt themselves: the miss count (accuracy denominator) and the
 * executed technique (technique-analysis / variety). Shared by the human
 * and AI handlers so all three strike paths track identically.
 */
function missAttemptUpdates(
  attacker: PlayerState,
  technique: KoreanTechnique,
): Partial<PlayerState> {
  return {
    misses: (attacker.misses ?? 0) + 1,
    techniquesUsed: [...(attacker.techniquesUsed ?? []), technique.id],
  };
}

function determineInjuryType(
  result: CombatResult,
  technique: KoreanTechnique,
): InjuryType {
  if (technique.damageType === "slashing") {
    return result.damage > 20 ? InjuryType.LACERATION : InjuryType.CUT;
  }

  if (result.damage > 25) {
    return InjuryType.BRUISE;
  }

  if (result.damage > 15) {
    return InjuryType.BRUISE;
  }

  return InjuryType.BRUISE;
}

/**
 * Map body region to 3D position offset on character model
 * 신체 부위를 캐릭터 모델의 3D 위치 오프셋으로 매핑
 *
 * @param region - Body region that was hit
 * @returns Position offset [x, y, z] relative to character center
 */
function getBodyRegionPosition(region: BodyRegion): [number, number, number] {
  switch (region) {
    case BodyRegion.HEAD:
      return [0, 1.6, 0];
    case BodyRegion.NECK:
      return [0, 1.3, 0];
    case BodyRegion.TORSO:
    case BodyRegion.CORE:
      return [0, 0.8, 0];
    case BodyRegion.LEFT_ARM:
      return [-0.4, 1.0, 0];
    case BodyRegion.RIGHT_ARM:
      return [0.4, 1.0, 0];
    case BodyRegion.LEFT_LEG:
      return [-0.2, 0.2, 0];
    case BodyRegion.RIGHT_LEG:
      return [0.2, 0.2, 0];
    default:
      return [0, 0.8, 0]; // Default to torso
  }
}

/**
 * Create injury from combat damage result
 * 전투 피해 결과로부터 부상 생성
 *
 * @param result - Combat result with damage details
 * @param technique - Technique that caused the damage
 * @param defenderHealth - Current defender health after damage (0-100 scale)
 * @param targetPlayerIndex - Index of the player who was hit (0 or 1)
 * @returns Injury object for visualization
 */
function createInjuryFromDamage(
  result: CombatResult,
  technique: KoreanTechnique,
  defenderHealth: number,
  targetPlayerIndex: number,
): Injury {
  // Struck region from the shared inference (targeted vital point →
  // technique target). Previously every injury was pinned to the torso.
  const bodyRegion = inferBodyRegionFromCombatResult({
    targetedVitalPointId: result.targetedVitalPointId,
    technique: result.technique ?? technique,
  });

  let injuryType = determineInjuryType(result, technique);

  const isLowHealth = defenderHealth <= 30; // 30% health threshold
  const isSevereDamage = result.damage >= 25; // Severe damage threshold
  if (isLowHealth && isSevereDamage && injuryType !== InjuryType.FRACTURE) {
    injuryType = InjuryType.FRACTURE;
  }

  const severity = Math.min(1.0, result.damage / 30);

  const basePosition = getBodyRegionPosition(bodyRegion);

  const randomOffset: [number, number, number] = [
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1,
  ];

  const position: [number, number, number] = [
    basePosition[0] + randomOffset[0],
    basePosition[1] + randomOffset[1],
    basePosition[2] + randomOffset[2],
  ];

  return {
    id: `injury_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
    region: bodyRegion,
    type: injuryType,
    position,
    severity,
    hitCount: 1,
    timestamp: Date.now(),
    playerId: targetPlayerIndex === 0 ? "player" : "enemy",
  };
}

/**
 * Apply knockback displacement to defender position
 *
 * **Korean**: 밀침 적용 (Apply Knockback)
 *
 * Updates the defender's position based on knockback physics calculation.
 * The knockback displacement is applied in the direction of the attack vector
 * (attacker → defender), respecting arena boundaries.
 *
 * **Physics-First Architecture**: Both positions and knockback displacement
 * are in meters. Arena bounds are centered at origin (0, 0) with extent
 * ±worldWidthMeters/2 in X and ±worldDepthMeters/2 in Z.
 *
 * @param result - Combat result containing knockback data (in meters)
 * @param defenderPos - Current defender position (in meters)
 * @param arenaBounds - Arena boundary limits with meter dimensions
 * @returns Updated defender position after knockback (in meters)
 *
 * @example
 * ```typescript
 * // 10m × 7.5m arena, player at x=2m knocked back 2.5m to right
 * const newPosition = applyKnockbackDisplacement(
 *   result, // knockback.displacement.x = 2.5m
 *   { x: 2, y: 0 }, // Current position: 2m from center
 *   { worldWidthMeters: 10, worldDepthMeters: 7.5, ... }
 * );
 * // Returns: { x: 4.5, y: 0 } (2m + 2.5m = 4.5m, within ±5m boundary)
 *
 * // Same knockback but would exceed boundary
 * const clampedPosition = applyKnockbackDisplacement(
 *   result, // knockback.displacement.x = 2.5m
 *   { x: 4, y: 0 }, // Current position: 4m from center
 *   { worldWidthMeters: 10, worldDepthMeters: 7.5, ... }
 * );
 * // Returns: { x: 5, y: 0 } (4m + 2.5m = 6.5m, clamped to +5m boundary)
 * ```
 */
function applyKnockbackDisplacement(
  result: CombatResult,
  defenderPos: Position,
  arenaBounds: PhysicsArenaBounds,
): Position {
  if (!result.knockback) {
    return defenderPos;
  }

  const newPos = {
    x: defenderPos.x + result.knockback.displacement.x,
    y: defenderPos.y + result.knockback.displacement.z,
  };

  return clampToArenaBounds(newPos, arenaBounds);
}

export interface UseCombatActionsConfig {
  readonly validPlayers: readonly [PlayerState, PlayerState];
  readonly playerPositions: readonly [Position, Position];
  readonly combatState: CombatScreenState;
  readonly combatActions: CombatActions;
  readonly combatSystem: CombatSystem;
  readonly onPlayerUpdate: (
    playerIndex: number,
    updates: Partial<PlayerState>,
  ) => void;
  readonly onPlayerPositionUpdate?: (
    playerIndex: number,
    position: Position,
  ) => void;
  readonly onLateralityUpdate?: (
    playerIndex: number,
    laterality: "left" | "right",
  ) => void;
  readonly onInjuryCreated?: (
    injury: Injury,
    targetPlayerIndex: number,
  ) => void;
  readonly addCombatMessage: (korean: string, english: string) => void;
  readonly addHitEffect: (
    type: HitEffectType,
    position: Position,
    intensity?: number,
  ) => void;
  readonly arenaBounds: PhysicsArenaBounds;
  readonly combatAudio?: {
    readonly playAttackSound: (intensity?: AttackIntensity) => Promise<void>;
    readonly playHitSound: (damage: number) => Promise<void>;
    readonly playBoneImpactSound: (options: {
      region?: import("../../../../audio/types").AudioBodyRegion;
      intensity?: import("../../../../audio/types").ImpactIntensity;
      damage?: number;
      remainingHealth?: number;
      vitalPoint?: boolean;
      hitPosition?: { x: number; y: number; z?: number };
    }) => Promise<void>;
    readonly playBlockSound: (guardBroken?: boolean) => Promise<void>;
    readonly playDodgeSound: () => Promise<void>;
    readonly playStanceChangeSound: () => Promise<void>;
    readonly playSpecialTechniqueSound: () => Promise<void>;
  };
  readonly playerAnimations?: {
    readonly player1: {
      readonly transitionTo: (state: AnimationState) => boolean;
    };
    readonly player2: {
      readonly transitionTo: (state: AnimationState) => boolean;
    };
  };
}

export interface UseCombatActionsReturn {
  readonly handleAttack: (
    technique?: Technique,
    targetVitalPoint?: string,
    stance?: TrigramStance,
  ) => boolean;
  readonly handleDefend: () => void;
  readonly handleStanceSwitch: (stance: TrigramStance) => void;
  /**
   * Attempt to escape an active grapple as player 1. Returns true when the
   * player was grappled and an escape attempt was processed (success or
   * not); false when not grappled. Wired to the block input while grappled
   * (mashing block struggles against the grip).
   */
  readonly handleGrappleEscape: () => boolean;
  readonly handleStanceSideSwitch: (playerIndex: 0 | 1) => boolean;
  readonly handleAIAttack: (
    technique?: KoreanTechnique,
    targetVitalPoint?: string,
  ) => boolean;
  readonly handleAIDefend: () => boolean;
  readonly handleAITechnique: (
    technique?: KoreanTechnique,
    targetVitalPoint?: string,
  ) => boolean;
  readonly moveAIPlayer: (targetPos: Position) => boolean;
}

/**
 * Custom hook for combat action handlers
 */
export function useCombatActions(
  config: UseCombatActionsConfig,
): UseCombatActionsReturn {
  const {
    validPlayers,
    playerPositions,
    combatState,
    combatActions,
    combatSystem,
    onPlayerUpdate,
    onLateralityUpdate,
    onInjuryCreated,
    addCombatMessage,
    addHitEffect,
    arenaBounds,
    combatAudio,
  } = config;

  const player1KnockbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const player2KnockbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiStrikePendingRef = useRef(false);
  const aiDefendTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenShakeTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(
    new Set(),
  );

  useEffect(() => {
    const screenShakeTimeouts = screenShakeTimeoutsRef.current;
    return () => {
      clearTimeoutSet(screenShakeTimeouts);
      if (player1KnockbackTimeoutRef.current) {
        clearTimeout(player1KnockbackTimeoutRef.current);
      }
      if (player2KnockbackTimeoutRef.current) {
        clearTimeout(player2KnockbackTimeoutRef.current);
      }
      if (aiDefendTimeoutRef.current) clearTimeout(aiDefendTimeoutRef.current);
    };
  }, []);

  // Track pending impact timers so strikes land ONCE at animation peakTime and
  // are cancelled cleanly on unmount. Latest state refs let impact use positions
  // and resources at strike time rather than button-press time.
  const pendingStrikeTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(
    new Set(),
  );
  const latestActionStateRef = useRef({
    validPlayers,
    playerPositions,
    combatState,
  });

  useEffect(() => {
    latestActionStateRef.current = {
      validPlayers,
      playerPositions,
      combatState,
    };
  });

  useEffect(() => {
    const pendingStrikes = pendingStrikeTimeoutsRef.current;
    return () => {
      clearTimeoutSet(pendingStrikes);
    };
  }, []);

  useEffect(() => {
    if (!combatState.roundStarted || combatState.roundEnded) {
      clearTimeoutSet(pendingStrikeTimeoutsRef.current);
      aiStrikePendingRef.current = false;
      if (aiDefendTimeoutRef.current) {
        clearTimeout(aiDefendTimeoutRef.current);
        aiDefendTimeoutRef.current = null;
        onPlayerUpdate(1, { isBlocking: false });
      }
    }
  }, [combatState.roundStarted, combatState.roundEnded, onPlayerUpdate]);

  /**
   * Schedule hit resolution to run once at the animation's peak time.
   * Nothing about damage, injury, knockback, or hit/miss effects runs before this timer.
   */
  const scheduleStrikeAtPeak = useCallback(
    (peakTimeSeconds: number, onPeak: () => void) => {
      const peakDelayMs = Math.max(0, Math.round(peakTimeSeconds * 1000));
      const timeoutId = setTimeout(() => {
        pendingStrikeTimeoutsRef.current.delete(timeoutId);
        const { combatState } = latestActionStateRef.current;
        if (!combatState.roundStarted || combatState.roundEnded) return;
        onPeak();
      }, peakDelayMs);
      pendingStrikeTimeoutsRef.current.add(timeoutId);
    },
    [],
  );

  const handleAttack = useCallback(
    (
      technique?: Technique,
      targetVitalPoint?: string,
      stance?: TrigramStance,
    ): boolean => {
      if (
        combatState.isExecutingTechnique ||
        !combatState.roundStarted ||
        combatState.roundEnded
      )
        return false;

      const player = validPlayers[0];
      // A grappled fighter cannot strike, and a grappling controller cannot
      // throw free strikes while holding the opponent — grapple resolution
      // flows through the grapple system (struggle/escape), not basics.
      if (
        player.combatState === CombatState.GRAPPLED ||
        player.combatState === CombatState.GRAPPLING
      )
        return false;
      const currentStance = stance ?? player.currentStance;
      const archetype = player.archetype;

      let attackTechnique: KoreanTechnique;

      if (technique) {
        attackTechnique = convertTechniqueToKorean(technique, currentStance);
      } else {
        const availableTechniques =
          KoreanTechniquesSystem.getAllAvailableTechniques(
            currentStance,
            archetype,
          );

        if (availableTechniques.length === 0) {
          console.warn(
            `No techniques found for stance: ${currentStance}, archetype: ${archetype}`,
          );
          addCombatMessage("기술 없음", "No techniques available");
          return false;
        }

        attackTechnique = availableTechniques[0];
      }

      const validationPlayer = { ...player, currentStance };
      if (!KoreanTechniquesSystem.canExecuteTechnique(validationPlayer, attackTechnique)) {
        addCombatMessage("기력/체력 부족", "Insufficient Ki/Stamina");
        return false;
      }

      combatActions.setExecutingTechnique(true);

      // Track in-flight technique on PlayerState so the AI can detect
      // limb-exposure counter windows and isOpponentAttacking is true
      // during the animation (CombatSystem tick clears it after recovery).
      onPlayerUpdate(0, {
        ...(stance ? { currentStance: stance } : {}),
        currentTechnique: attackTechnique,
        currentTechniqueStartedAt: Date.now(),
        combatState: CombatState.ATTACKING,
      });

      const damage = attackTechnique.damage ?? 10;
      const intensity: AttackIntensity =
        damage >= 40
          ? "critical"
          : damage >= 25
            ? "heavy"
            : damage >= 10
              ? "medium"
              : "light";
      combatAudio?.playAttackSound(intensity);

      const animationType =
        resolveTechniqueCombatAnimationType(attackTechnique) ?? AnimationType.JAB;
      const hitTiming = getAnimationHitTiming(animationType);
      const peakTime = hitTiming?.hitWindow.peakTime ?? 0.15; // Default to typical punch peak

      // Resolve hit once at animation peakTime, never on button press.
      scheduleStrikeAtPeak(peakTime, () => {
        const latestPlayers = latestActionStateRef.current.validPlayers;
        const latestPositions = latestActionStateRef.current.playerPositions;
        const latestCombatState = latestActionStateRef.current.combatState;
        const animationContext = {
          animationType,
          currentTime: peakTime,
        };

        const result = combatSystem.resolveAttack(
          latestPlayers[0],
          latestPlayers[1],
          attackTechnique,
          targetVitalPoint,
          animationContext,
        );

        const effectType = result.hit
          ? result.isCritical
            ? HitEffectType.CRITICAL_HIT
            : HitEffectType.HIT
          : HitEffectType.MISS;

        addHitEffect(effectType, latestPositions[0], result.hit ? 1 : 0.5);

        if (result.hit) {
          const hitPosition = calculateHitPosition(latestPositions[1]);

          combatAudio?.playBoneImpactSound({
            damage: result.damage,
            remainingHealth: latestPlayers[1].health - result.damage,
            vitalPoint: result.isCritical, // Critical hits are often vital points
            hitPosition,
          });

          const now = Date.now();
          const timeSinceLastHit = now - latestCombatState.lastHitTime;
          const newCombo =
            timeSinceLastHit < 2000 ? latestCombatState.comboCount + 1 : 1;
          combatActions.setComboCount(newCombo);
          combatActions.setLastHitTime(now);

          const { updatedAttacker, updatedDefender } =
            combatSystem.applyCombatResult(
              result,
              latestPlayers[0],
              latestPlayers[1],
            );

          onPlayerUpdate(0, {
            ...updatedAttacker,
            ki: Math.max(0, latestPlayers[0].ki - (attackTechnique.kiCost ?? 0)),
            stamina: Math.max(
              0,
              latestPlayers[0].stamina - (attackTechnique.staminaCost ?? 0),
            ),
          });
          onPlayerUpdate(1, updatedDefender);

          if (onInjuryCreated) {
            const injury = createInjuryFromDamage(
              result,
              attackTechnique,
              updatedDefender.health,
              1, // Player 2 (enemy) was hit
            );
            onInjuryCreated(injury, 1);
          }

          if (result.knockback && config.onPlayerPositionUpdate) {
            const newDefenderPosition = applyKnockbackDisplacement(
              result,
              latestPositions[1],
              config.arenaBounds,
            );
            config.onPlayerPositionUpdate(1, newDefenderPosition);

            const knockbackDistance = Math.sqrt(
              result.knockback.displacement.x ** 2 +
                result.knockback.displacement.z ** 2,
            );
            if (knockbackDistance > 1.5) {
              const knockbackName = KnockbackPhysics.getKnockbackStateName(
                result.knockback.shouldFall,
              );
              addCombatMessage(knockbackName.korean, knockbackName.english);
            }

            if (result.knockback.duration > 0) {
              if (player2KnockbackTimeoutRef.current) {
                clearTimeout(player2KnockbackTimeoutRef.current);
              }

              onPlayerUpdate(1, { isStunned: true });

              player2KnockbackTimeoutRef.current = setTimeout(
                () => {
                  onPlayerUpdate(1, { isStunned: false });
                  player2KnockbackTimeoutRef.current = null;
                },
                (result.knockback.duration + result.knockback.recoveryWindow) *
                  1000,
              );
            }
          }

          if (config.playerAnimations?.player2) {
            // Player 1 (attacker) → player 2 (defender): derive the world
            // source bearing and defender facing from current positions.
            const fallAngles = computeFallAngles(
              latestPositions[1],
              latestPositions[0]
            );
            const fallCheck = checkForFall(
              updatedDefender,
              combatSystem,
              fallAngles.attackAngle,
              fallAngles.attackAngle,
              fallAngles.playerFacing
            );

            if (
              fallCheck.shouldFall &&
              fallCheck.animationState &&
              fallCheck.fallType
            ) {
              config.playerAnimations.player2.transitionTo(
                fallCheck.animationState,
              );
              const fallName = getFallTypeName(fallCheck.fallType);
              addCombatMessage(`${fallName.korean}!`, `${fallName.english}!`);
            }
          }

          const techniqueNameKorean =
            attackTechnique.koreanName ?? attackTechnique.name.korean;
          const techniqueNameEnglish =
            attackTechnique.englishName ?? attackTechnique.name.english;

          if (result.isCritical) {
            addCombatMessage(
              `치명타! ${techniqueNameKorean}`,
              `Critical Hit! ${techniqueNameEnglish}`,
            );
          } else if (newCombo > 2) {
            addCombatMessage(
              `${newCombo} 연속! ${techniqueNameKorean}`,
              `${newCombo} Combo! ${techniqueNameEnglish}`,
            );
          } else {
            addCombatMessage(
              `${techniqueNameKorean} 성공!`,
              `${techniqueNameEnglish} Hit!`,
            );
          }
        } else {
          combatActions.resetCombo();
          onPlayerUpdate(0, missAttemptUpdates(latestPlayers[0], attackTechnique));
          if (
            latestPlayers[0].ki >= (attackTechnique.kiCost ?? 0) &&
            latestPlayers[0].stamina >= (attackTechnique.staminaCost ?? 0)
          ) {
            onPlayerUpdate(0, {
              ki: Math.max(0, latestPlayers[0].ki - (attackTechnique.kiCost ?? 0)),
              stamina: Math.max(
                0,
                latestPlayers[0].stamina - (attackTechnique.staminaCost ?? 0),
              ),
            });
          }
          const techniqueNameKorean =
            attackTechnique.koreanName ?? attackTechnique.name.korean;
          const techniqueNameEnglish =
            attackTechnique.englishName ?? attackTechnique.name.english;
          addCombatMessage(
            `${techniqueNameKorean} 빗나감`,
            `${techniqueNameEnglish} Missed`,
          );
        }
      });

      const resetTimeout = setTimeout(() => {
        pendingStrikeTimeoutsRef.current.delete(resetTimeout);
        combatActions.setExecutingTechnique(false);
      }, Math.max(500, Math.round(peakTime * 1000) + 100));
      pendingStrikeTimeoutsRef.current.add(resetTimeout);

      return true;
    },
    [
      validPlayers,
      combatState.isExecutingTechnique,
      combatState.roundStarted,
      combatState.roundEnded,
      combatActions,
      combatSystem,
      onPlayerUpdate,
      onInjuryCreated,
      addCombatMessage,
      addHitEffect,
      combatAudio,
      config,
      scheduleStrikeAtPeak,
    ],
  );

  const handleDefend = useCallback(() => {
    if (!combatState.roundStarted || combatState.roundEnded) return;

    combatAudio?.playBlockSound(false);

    onPlayerUpdate(0, { isBlocking: true });
    addCombatMessage("방어 자세", "Defensive Stance");
    addHitEffect(HitEffectType.BLOCK, playerPositions[0], 0.8);

    setTimeout(() => {
      onPlayerUpdate(0, { isBlocking: false });
    }, 1000);
  }, [
    combatState.roundStarted,
    combatState.roundEnded,
    onPlayerUpdate,
    addCombatMessage,
    addHitEffect,
    playerPositions,
    combatAudio,
  ]);

  const handleGrappleEscape = useCallback((): boolean => {
    const { validPlayers } = latestActionStateRef.current;
    const target = validPlayers[0];
    if (
      !target ||
      target.combatState !== CombatState.GRAPPLED ||
      !target.grappleControl
    ) {
      return false;
    }

    const controllerIndex = validPlayers.findIndex(
      (p) => p?.id === target.grappleControl?.controllerId,
    );
    if (controllerIndex < 0) return false;
    const controller = validPlayers[controllerIndex];
    if (!controller) return false;

    const result = combatSystem.attemptGrappleEscape(controller, target);
    onPlayerUpdate(0, result.updatedTarget);
    onPlayerUpdate(controllerIndex, result.updatedController);

    if (result.success) {
      addCombatMessage("잡기 탈출!", "Grapple Escape!");
    }
    return true;
  }, [combatSystem, onPlayerUpdate, addCombatMessage]);

  const handleStanceSwitch = useCallback(
    (stance: TrigramStance) => {
      if (!combatState.roundStarted || combatState.roundEnded) return;

      combatAudio?.playStanceChangeSound();

      // Route through BalanceSystem so the change opens the 500ms
      // transition vulnerability window and rapid stance swapping accrues
      // the rapid-change penalty (previously overwritten directly).
      // Switches are intentionally ki/stamina-free (no deduction); see
      // BalanceSystem.startStanceTransition.
      const currentPlayer = latestActionStateRef.current.validPlayers[0];
      if (
        currentPlayer?.combatState === CombatState.GRAPPLED ||
        currentPlayer?.combatState === CombatState.GRAPPLING
      )
        return;
      const transitioned = currentPlayer
        ? balanceSystem.startStanceTransition(currentPlayer, stance, Date.now())
        : null;
      onPlayerUpdate(0, transitioned ?? { currentStance: stance });
      addCombatMessage(`자세 변경: ${stance}`, `Stance Change: ${stance}`);
      addHitEffect(HitEffectType.STATUS_EFFECT, playerPositions[0], 0.6);
    },
    [
      combatState.roundStarted,
      combatState.roundEnded,
      onPlayerUpdate,
      addCombatMessage,
      addHitEffect,
      playerPositions,
      combatAudio,
    ],
  );

  /**
   * Handle stance side switch (left/right)
   * @korean 자세측면전환처리
   */
  const stanceManagerRef = useRef<StanceManager>(new StanceManager());

  const handleStanceSideSwitch = useCallback(
    (playerIndex: 0 | 1): boolean => {
      if (!combatState.roundStarted || combatState.roundEnded) return false;

      const player = validPlayers[playerIndex];
      if (
        player.combatState === CombatState.GRAPPLED ||
        player.combatState === CombatState.GRAPPLING
      )
        return false;
      const currentLaterality = combatState.playerLaterality[playerIndex];

      const result = stanceManagerRef.current.switchStanceSide(
        player,
        currentLaterality,
      );

      if (result.success && result.laterality) {
        onPlayerUpdate(playerIndex, result.updatedPlayer);

        onLateralityUpdate?.(playerIndex, result.laterality);

        combatAudio?.playStanceChangeSound?.();

        const koreanText =
          result.laterality === "left" ? "왼발서기" : "오른발서기";
        const englishText =
          result.laterality === "left" ? "Left Stance" : "Right Stance";
        addCombatMessage(koreanText, englishText);

        addHitEffect(
          HitEffectType.STATUS_EFFECT,
          playerPositions[playerIndex],
          0.5,
        );
        return true;
      } else {
        if (result.message?.includes("stamina")) {
          addCombatMessage("체력 부족", "Insufficient Stamina");
        } else if (result.message?.includes("cooldown")) {
          addCombatMessage("대기 중", "On Cooldown");
        }
        return false;
      }
    },
    [
      combatState.roundStarted,
      combatState.roundEnded,
      combatState.playerLaterality,
      validPlayers,
      onPlayerUpdate,
      onLateralityUpdate,
      combatAudio,
      addCombatMessage,
      addHitEffect,
      playerPositions,
    ],
  );

  /**
   * Helper function to create AI technique objects
   * Reduces code duplication between basic attacks and special techniques
   */
  const createAITechnique = useCallback(
    (type: "basic" | "special", aiPlayer: PlayerState) => {
      if (type === "basic") {
        return {
          id: "ai_basic_attack",
          name: {
            korean: "AI 기본공격",
            english: "AI Basic Attack",
            romanized: "ai_gibon_gonggyeok",
          },
          koreanName: "AI 기본공격",
          englishName: "AI Basic Attack",
          romanized: "ai_gibon_gonggyeok",
          description: { korean: "AI 기본 공격", english: "AI basic attack" },
          stance: aiPlayer.currentStance,
          type: "attack" as const,
          damageType: "physical" as const,
          damage: 15,
          kiCost: 5,
          staminaCost: 8,
          accuracy: 0.8,
          reachConfig: {
            bodyPart: "arm" as const,
            techniqueType: "punch" as const,
            baseExtension: 0.95,
          },
          executionTime: 400,
          recoveryTime: 300,
          critChance: 0.1,
          critMultiplier: 1.5,
          effects: [],
          animationType: AnimationType.JAB, // Default animation for basic attack
        };
      } else {
        return {
          id: "ai_special_technique",
          name: {
            korean: "AI 특수기술",
            english: "AI Special Technique",
            romanized: "ai_teuksu_gisul",
          },
          koreanName: "AI 특수기술",
          englishName: "AI Special Technique",
          romanized: "ai_teuksu_gisul",
          description: {
            korean: "AI 특수 기술",
            english: "AI special technique",
          },
          stance: aiPlayer.currentStance,
          type: "technique" as const,
          damageType: "physical" as const,
          damage: 25,
          kiCost: 10,
          staminaCost: 15,
          accuracy: 0.85,
          reachConfig: {
            bodyPart: "leg" as const,
            techniqueType: "kick" as const,
            baseExtension: 1.1,
          },
          executionTime: 600,
          recoveryTime: 800,
          critChance: 0.15,
          critMultiplier: 1.8,
          effects: [],
          animationType: AnimationType.SPINNING_HOOK, // Default animation for special technique
        };
      }
    },
    [],
  );

  /**
   * Helper function to determine hit effect type based on combat result
   * Reduces duplication between attack and technique handlers
   */
  const getHitEffectType = useCallback(
    (result: { hit: boolean; isCritical?: boolean }): HitEffectType => {
      if (!result.hit) return HitEffectType.MISS;
      return result.isCritical ? HitEffectType.CRITICAL_HIT : HitEffectType.HIT;
    },
    [],
  );

  /**
   * AI attack handler with technique and vital point targeting
   *
   * @param technique - Optional Korean martial arts technique to execute. If not provided, creates a basic attack.
   * @param targetVitalPoint - Optional vital point ID to target for increased damage effectiveness.
   */
  const handleAIAttack = useCallback(
    (technique?: KoreanTechnique, targetVitalPoint?: string): boolean => {
      const aiPlayer = validPlayers[1];
      const attackTechnique = technique ?? createAITechnique("basic", aiPlayer);
      if (!combatState.roundStarted || combatState.roundEnded || aiStrikePendingRef.current ||
          aiPlayer.health <= 0 || aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
          aiPlayer.combatState === CombatState.GRAPPLED ||
          aiPlayer.combatState === CombatState.GRAPPLING ||
          !KoreanTechniquesSystem.canExecuteTechnique(aiPlayer, attackTechnique)) return false;
      aiStrikePendingRef.current = true;

      onPlayerUpdate(1, {
        currentTechnique: attackTechnique,
        currentTechniqueStartedAt: Date.now(),
        combatState: CombatState.ATTACKING,
      });

      const damage = attackTechnique.damage ?? 10;
      const intensity: AttackIntensity =
        damage >= 40
          ? "critical"
          : damage >= 25
            ? "heavy"
            : damage >= 10
              ? "medium"
              : "light";
      combatAudio?.playAttackSound(intensity);

      const animationType =
        resolveTechniqueCombatAnimationType(attackTechnique) ?? AnimationType.JAB;
      const hitTiming = getAnimationHitTiming(animationType);
      const peakTime = hitTiming?.hitWindow.peakTime ?? 0.15;

      // Resolve AI attack once at animation peakTime, never on initiation.
      scheduleStrikeAtPeak(peakTime, () => {
        aiStrikePendingRef.current = false;
        const latestAiPlayer = latestActionStateRef.current.validPlayers[1];
        const latestTargetPlayer = latestActionStateRef.current.validPlayers[0];
        const latestPositions = latestActionStateRef.current.playerPositions;
        const animationContext = {
          animationType,
          currentTime: peakTime,
        };

        const result = combatSystem.resolveAttack(
          latestAiPlayer,
          latestTargetPlayer,
          attackTechnique,
          targetVitalPoint, // Pass vital point ID for targeting
          animationContext, // Pass animation context for distance/reach check
        );

        const effectType = getHitEffectType(result);
        addHitEffect(effectType, latestPositions[1], result.hit ? 1 : 0.5);

        if (result.hit) {
          const hitPosition = calculateHitPosition(latestPositions[0]);

          combatAudio?.playBoneImpactSound({
            damage: result.damage,
            remainingHealth: latestTargetPlayer.health - result.damage,
            vitalPoint: result.isCritical,
            hitPosition,
          });

          const { updatedAttacker, updatedDefender } =
            combatSystem.applyCombatResult(result, latestAiPlayer, latestTargetPlayer);

          onPlayerUpdate(1, {
            ...updatedAttacker,
            ki: Math.max(0, latestAiPlayer.ki - (attackTechnique.kiCost ?? 0)),
            stamina: Math.max(
              0,
              latestAiPlayer.stamina - (attackTechnique.staminaCost ?? 0),
            ),
          });
          onPlayerUpdate(0, updatedDefender);

          if (onInjuryCreated) {
            const injury = createInjuryFromDamage(
              result,
              attackTechnique,
              updatedDefender.health,
              0, // Player 1 (player) was hit by AI
            );
            onInjuryCreated(injury, 0);
          }

          if (result.knockback && config.onPlayerPositionUpdate) {
            const newDefenderPosition = applyKnockbackDisplacement(
              result,
              latestPositions[0],
              config.arenaBounds,
            );
            config.onPlayerPositionUpdate(0, newDefenderPosition);

            const knockbackDistance = Math.sqrt(
              result.knockback.displacement.x ** 2 +
                result.knockback.displacement.z ** 2,
            );
            if (knockbackDistance > 1.5) {
              const knockbackName = KnockbackPhysics.getKnockbackStateName(
                result.knockback.shouldFall,
              );
              addCombatMessage(
                `AI ${knockbackName.korean}`,
                `AI ${knockbackName.english}`,
              );
            }

            if (result.knockback.duration > 0) {
              if (player1KnockbackTimeoutRef.current) {
                clearTimeout(player1KnockbackTimeoutRef.current);
              }

              onPlayerUpdate(0, { isStunned: true });

              player1KnockbackTimeoutRef.current = setTimeout(
                () => {
                  onPlayerUpdate(0, { isStunned: false });
                  player1KnockbackTimeoutRef.current = null;
                },
                (result.knockback.duration + result.knockback.recoveryWindow) *
                  1000,
              );
            }
          }

          if (config.playerAnimations?.player1) {
            // AI (attacker, index 1) → player 1 (defender): derive the world
            // source bearing and defender facing from current positions.
            const fallAngles = computeFallAngles(
              latestPositions[0],
              latestPositions[1]
            );
            const fallCheck = checkForFall(
              updatedDefender,
              combatSystem,
              fallAngles.attackAngle,
              fallAngles.attackAngle,
              fallAngles.playerFacing
            );

            if (
              fallCheck.shouldFall &&
              fallCheck.animationState &&
              fallCheck.fallType
            ) {
              config.playerAnimations.player1.transitionTo(
                fallCheck.animationState,
              );
              const fallName = getFallTypeName(fallCheck.fallType);
              addCombatMessage(`${fallName.korean}!`, `${fallName.english}!`);
            }
          }

          if (result.vitalPointHit && targetVitalPoint) {
            const vitalPoint = getVitalPointById(targetVitalPoint);
            const vpName = vitalPoint
              ? vitalPoint.names.korean
              : targetVitalPoint;
            addCombatMessage(
              `AI 급소 타격! ${vpName}`,
              `AI Vital Point Hit! ${
                vitalPoint?.names.english ?? targetVitalPoint
              }`,
            );
          } else if (result.isCritical) {
            addCombatMessage("AI 치명타!", "AI Critical Hit!");
          } else {
            addCombatMessage("AI 공격 성공!", "AI Attack Hit!");
          }
        } else {
          onPlayerUpdate(1, {
            ...missAttemptUpdates(latestAiPlayer, attackTechnique),
            ki: Math.max(0, latestAiPlayer.ki - attackTechnique.kiCost),
            stamina: Math.max(0, latestAiPlayer.stamina - attackTechnique.staminaCost),
          });
          addCombatMessage("AI 공격 빗나감", "AI Attack Missed");
        }
      });
      return true;
    },
    [
      validPlayers,
      combatState.roundStarted,
      combatState.roundEnded,
      combatSystem,
      onPlayerUpdate,
      onInjuryCreated,
      addCombatMessage,
      addHitEffect,
      combatAudio,
      createAITechnique,
      getHitEffectType,
      config,
      scheduleStrikeAtPeak,
    ],
  );

  const handleAIDefend = useCallback((): boolean => {
    const aiPlayer = validPlayers[1];
    if (!combatState.roundStarted || combatState.roundEnded || aiPlayer.health <= 0 ||
        aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
        aiPlayer.combatState === CombatState.GRAPPLED ||
        aiPlayer.combatState === CombatState.GRAPPLING) return false;
    combatAudio?.playBlockSound(false);

    onPlayerUpdate(1, { isBlocking: true });
    addCombatMessage("AI 방어 자세", "AI Defensive Stance");
    addHitEffect(HitEffectType.BLOCK, playerPositions[1], 0.8);

    if (aiDefendTimeoutRef.current) clearTimeout(aiDefendTimeoutRef.current);
    aiDefendTimeoutRef.current = setTimeout(() => {
      aiDefendTimeoutRef.current = null;
      if (!latestActionStateRef.current.combatState.roundEnded) {
        onPlayerUpdate(1, { isBlocking: false });
      }
    }, 1000);
    return true;
  }, [
    validPlayers,
    combatState.roundStarted,
    combatState.roundEnded,
    onPlayerUpdate,
    addCombatMessage,
    addHitEffect,
    playerPositions,
    combatAudio,
  ]);

  /**
   * AI technique handler with technique and vital point targeting
   *
   * @param technique - Optional special Korean martial arts technique to execute. If not provided, creates a special technique.
   * @param targetVitalPoint - Optional vital point ID to target for increased damage effectiveness.
   */
  const handleAITechnique = useCallback(
    (technique?: KoreanTechnique, targetVitalPoint?: string): boolean => {
      const aiPlayer = validPlayers[1];
      const specialTechnique =
        technique ?? createAITechnique("special", aiPlayer);
      if (!combatState.roundStarted || combatState.roundEnded || aiStrikePendingRef.current ||
          aiPlayer.health <= 0 || aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
          aiPlayer.combatState === CombatState.GRAPPLED ||
          aiPlayer.combatState === CombatState.GRAPPLING ||
          specialTechnique.stance !== aiPlayer.currentStance) return false;

      if (
        aiPlayer.ki < specialTechnique.kiCost ||
        aiPlayer.stamina < specialTechnique.staminaCost
      ) {
        return handleAIAttack(undefined, targetVitalPoint);
      }
      aiStrikePendingRef.current = true;

      onPlayerUpdate(1, {
        currentTechnique: specialTechnique,
        currentTechniqueStartedAt: Date.now(),
        combatState: CombatState.ATTACKING,
      });

      combatAudio?.playSpecialTechniqueSound();

      const animationType =
        resolveTechniqueCombatAnimationType(specialTechnique) ??
        AnimationType.SPINNING_HOOK;
      const hitTiming = getAnimationHitTiming(animationType);
      const peakTime = hitTiming?.hitWindow.peakTime ?? 0.25; // Special techniques often have longer peak times

      // Resolve AI technique once at animation peakTime, never on initiation.
      scheduleStrikeAtPeak(peakTime, () => {
        aiStrikePendingRef.current = false;
        const latestAiPlayer = latestActionStateRef.current.validPlayers[1];
        const latestTargetPlayer = latestActionStateRef.current.validPlayers[0];
        const latestPositions = latestActionStateRef.current.playerPositions;
        const animationContext = {
          animationType,
          currentTime: peakTime,
        };

        const result = combatSystem.resolveAttack(
          latestAiPlayer,
          latestTargetPlayer,
          specialTechnique,
          targetVitalPoint, // Pass vital point ID for targeting
          animationContext, // Pass animation context for distance/reach check
        );

        const effectType = result.hit
          ? HitEffectType.CRITICAL_HIT
          : HitEffectType.MISS;

        addHitEffect(effectType, latestPositions[1], result.hit ? 1.5 : 0.5);

        if (result.hit) {
          const hitPosition = calculateHitPosition(latestPositions[0]);

          combatAudio?.playBoneImpactSound({
            damage: result.damage,
            remainingHealth: latestTargetPlayer.health - result.damage,
            vitalPoint: result.isCritical === true || !!targetVitalPoint, // Special techniques often target vital points
            hitPosition,
          });

          const { updatedAttacker, updatedDefender } =
            combatSystem.applyCombatResult(result, latestAiPlayer, latestTargetPlayer);

          onPlayerUpdate(1, {
            ...updatedAttacker,
            ki: Math.max(0, latestAiPlayer.ki - (specialTechnique.kiCost ?? 0)),
            stamina: Math.max(
              0,
              latestAiPlayer.stamina - (specialTechnique.staminaCost ?? 0),
            ),
          });
          onPlayerUpdate(0, updatedDefender);

          if (onInjuryCreated) {
            const injury = createInjuryFromDamage(
              result,
              specialTechnique,
              updatedDefender.health,
              0, // Player 1 (player) was hit by AI technique
            );
            onInjuryCreated(injury, 0);
          }

          if (result.knockback && config.onPlayerPositionUpdate) {
            const newDefenderPosition = applyKnockbackDisplacement(
              result,
              latestPositions[0],
              config.arenaBounds,
            );
            config.onPlayerPositionUpdate(0, newDefenderPosition);

            const knockbackDistance = Math.sqrt(
              result.knockback.displacement.x ** 2 +
                result.knockback.displacement.z ** 2,
            );
            if (knockbackDistance > 1.5) {
              const knockbackName = KnockbackPhysics.getKnockbackStateName(
                result.knockback.shouldFall,
              );
              addCombatMessage(
                `AI 특수 ${knockbackName.korean}`,
                `AI Special ${knockbackName.english}`,
              );
            }

            if (result.knockback.duration > 0) {
              if (player1KnockbackTimeoutRef.current) {
                clearTimeout(player1KnockbackTimeoutRef.current);
              }

              onPlayerUpdate(0, { isStunned: true });

              player1KnockbackTimeoutRef.current = setTimeout(
                () => {
                  onPlayerUpdate(0, { isStunned: false });
                  player1KnockbackTimeoutRef.current = null;
                },
                (result.knockback.duration + result.knockback.recoveryWindow) *
                  1000,
              );
            }
          }

          if (config.playerAnimations?.player1) {
            // AI special (attacker, index 1) → player 1 (defender): derive
            // the world source bearing and defender facing from positions.
            const fallAngles = computeFallAngles(
              latestPositions[0],
              latestPositions[1]
            );
            const fallCheck = checkForFall(
              updatedDefender,
              combatSystem,
              fallAngles.attackAngle,
              fallAngles.attackAngle,
              fallAngles.playerFacing
            );

            if (
              fallCheck.shouldFall &&
              fallCheck.animationState &&
              fallCheck.fallType
            ) {
              config.playerAnimations.player1.transitionTo(
                fallCheck.animationState,
              );
              const fallName = getFallTypeName(fallCheck.fallType);
              addCombatMessage(`${fallName.korean}!`, `${fallName.english}!`);
            }
          }

          if (result.vitalPointHit && targetVitalPoint) {
            const vitalPoint = getVitalPointById(targetVitalPoint);
            const vpName = vitalPoint
              ? vitalPoint.names.korean
              : targetVitalPoint;
            addCombatMessage(
              `AI 특수 급소 기술! ${vpName}`,
              `AI Special Vital Point Technique! ${
                vitalPoint?.names.english ?? targetVitalPoint
              }`,
            );
          } else {
            addCombatMessage("AI 특수 기술!", "AI Special Technique!");
          }
        } else {
          onPlayerUpdate(1, {
            ...missAttemptUpdates(latestAiPlayer, specialTechnique),
            ki: Math.max(0, latestAiPlayer.ki - specialTechnique.kiCost),
            stamina: Math.max(0, latestAiPlayer.stamina - specialTechnique.staminaCost),
          });
          addCombatMessage("AI 기술 빗나감", "AI Technique Missed");
        }
      });
      return true;
    },
    [
      validPlayers,
      combatState.roundStarted,
      combatState.roundEnded,
      combatAudio,
      handleAIAttack,
      createAITechnique,
      scheduleStrikeAtPeak,
      combatSystem,
      onPlayerUpdate,
      onInjuryCreated,
      addCombatMessage,
      addHitEffect,
      config,
    ],
  );

  const moveAIPlayer = useCallback(
    (targetPos: Position): boolean => {
      const currentPos = playerPositions[1];
      const aiPlayer = validPlayers[1];
      if (!combatState.roundStarted || combatState.roundEnded || aiPlayer.health <= 0 ||
          aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
          aiPlayer.combatState === CombatState.GRAPPLED ||
          aiPlayer.combatState === CombatState.GRAPPLING) return false;

      // AI issues movement actions once per decision tick (~200-300ms), not per frame.
      // Take a deliberate footwork step (~0.35m per call => ~1.4 m/s approach speed).
      const baseSpeed = 0.35; // meters per call

      const dx = targetPos.x - currentPos.x;
      const dy = targetPos.y - currentPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      let finalSpeed = baseSpeed;
      if (aiPlayer.bodyPartHealth && aiPlayer.bodyPartMaxHealth) {
        const movementDirection = {
          x: distance > 0 ? dx / distance : 0,
          y: distance > 0 ? dy / distance : 0,
        };

        finalSpeed = movementPenaltySystem.calculateModifiedSpeed(
          baseSpeed,
          aiPlayer.bodyPartHealth,
          aiPlayer.bodyPartMaxHealth,
          movementDirection,
        );
      }

      const MIN_MOVEMENT_THRESHOLD_METERS = 0.05;

      if (distance > MIN_MOVEMENT_THRESHOLD_METERS) {
        const stepDistance = Math.min(finalSpeed, distance);
        const newPos = {
          x: currentPos.x + (dx / distance) * stepDistance,
          y: currentPos.y + (dy / distance) * stepDistance,
        };

        const halfWidth = arenaBounds.worldWidthMeters / 2;
        const halfDepth = arenaBounds.worldDepthMeters / 2;
        newPos.x = Math.max(-halfWidth, Math.min(halfWidth, newPos.x));
        newPos.y = Math.max(-halfDepth, Math.min(halfDepth, newPos.y));

        // Never walk onto the opponent: keep at least 0.65m center-to-center separation,
        // even when the opponent stands right against an arena wall or corner.
        const opponentPos = playerPositions[0];
        const MIN_OPPONENT_SEPARATION = 0.65;
        const sepDist = Math.hypot(
          newPos.x - opponentPos.x,
          newPos.y - opponentPos.y,
        );
        if (sepDist < MIN_OPPONENT_SEPARATION) {
          let best: { x: number; y: number } | null = null;
          let bestDistSq = Number.POSITIVE_INFINITY;
          for (let i = 0; i < 32; i++) {
            const angle = (i / 32) * Math.PI * 2;
            const candX =
              opponentPos.x + Math.cos(angle) * MIN_OPPONENT_SEPARATION;
            const candY =
              opponentPos.y + Math.sin(angle) * MIN_OPPONENT_SEPARATION;
            if (Math.abs(candX) > halfWidth || Math.abs(candY) > halfDepth) {
              continue;
            }
            const dSq =
              (candX - newPos.x) ** 2 + (candY - newPos.y) ** 2;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              best = { x: candX, y: candY };
            }
          }
          if (best) {
            newPos.x = best.x;
            newPos.y = best.y;
          } else {
            newPos.x = Math.max(-halfWidth, Math.min(halfWidth, newPos.x));
            newPos.y = Math.max(-halfDepth, Math.min(halfDepth, newPos.y));
          }
        }

        onPlayerUpdate(1, { position: newPos });
      }
      return true;
    },
    [playerPositions, validPlayers, arenaBounds, onPlayerUpdate,
      combatState.roundStarted, combatState.roundEnded],
  );

  return {
    handleAttack,
    handleDefend,
    handleStanceSwitch,
    handleGrappleEscape,
    handleStanceSideSwitch,
    handleAIAttack,
    handleAIDefend,
    handleAITechnique,
    moveAIPlayer,
  };
}
