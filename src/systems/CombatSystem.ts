import * as THREE from "three";
import { getArchetypePhysicalAttributes } from "../data/archetypePhysicalAttributes";
import { BodyRegion, CombatAttackType, CombatState, DamageType, GrappleTarget } from "../types";
import { VitalPointCategory, VitalPointSeverity } from "../types/common";
import {
  BASE_KI_REGEN_RATE,
  BASE_STAMINA_REGEN_RATE,
} from "../types/physicsConstants";
import { calculateDistance3D } from "../utils/math";
import { calculateBodyRadius } from "../utils/skeletonScaling";
import type { DefensiveAnimationType } from "./animation";
import { AnimationType, isWithinHitWindow } from "./animation";
import {
  applyDamageToBodyParts,
  getBodyPartCombatEffects,
  healBodyPartsProportionally,
  inferBodyRegionFromCombatResult,
} from "./bodypart/BodyPartDamageIntegration";
import { playerInjuryManager } from "./bodypart";
import {
  applyBreathingDisruptionFromVitalPoint,
  applyBreathingDisruptionFromTorsoDamage,
  BreathingDisruptionSystem,
  causesBreathingDisruption,
  updateBreathingDisruption,
} from "./breathing";
import BalanceSystem from "./combat/BalanceSystem";
import ConsciousnessSystem from "./combat/ConsciousnessSystem";
import {
  extractVitalPointCategory,
  isHeadTraumaHit,
} from "./combat/painConsciousnessUtils";
import { calculateCounterOpportunity } from "./combat/LimbExposureSystem";
import PainResponseSystem, {
  ShockPainEffect,
} from "./combat/PainResponseSystem";
import { CombatResult, CombatSystemInterface } from "./combat/types";
import {
  CollisionDetection,
  KnockbackPhysics,
  physicalReachCalculator,
  type KnockbackConfig,
} from "./physics";
import { PlayerState } from "./player";
import {
  addEffectsToPlayer,
  getEffectModifiers,
  removeExpiredEffects,
} from "./PlayerEffectManager";
import { TRIGRAM_TECHNIQUES } from "./trigram";
import { TrigramSystem } from "./TrigramSystem";
import { StatusEffect } from "./types";
import { KoreanTechnique, VitalPointHitResult } from "./vitalpoint/types";
import { VitalPointSystem } from "./VitalPointSystem";
import { DamageCalculator } from "./vitalpoint/DamageCalculator";
import { calculateVitalQuality } from "./vitalpoint/VitalTargeting";
import { resolveTechniqueCombatAnimationType } from "../data/techniqueMappings";
import { GrappleSystem } from "./combat/GrappleSystem";
import { PERFECT_STRIKE_QUALITY_THRESHOLD } from "./combat/matchStats";

/**
 * Classify a resolved strike as a **Perfect Strike**.
 *
 * A landed vital point counts as perfect only when its geometric quality
 * reaches {@link PERFECT_STRIKE_QUALITY_THRESHOLD}; a critical hit that did
 * not strike a vital point counts as perfect as well. Everything else is an
 * ordinary hit. This is the single definition shared by combat resolution
 * and the match statistics that grade it.
 */
function isPerfectStrikeResult(
  vitalPointHit: boolean,
  vitalQuality: number | undefined,
  isCritical: boolean,
): boolean {
  if (vitalPointHit) {
    return (vitalQuality ?? 0) >= PERFECT_STRIKE_QUALITY_THRESHOLD;
  }
  return isCritical;
}

/**
 * Enhanced Combat System with Pain Response and Consciousness integration.
 *
 * Integrates realistic pain accumulation and consciousness tracking for
 * progressive combat impairment.
 */
export class CombatSystem implements CombatSystemInterface {
  private vitalPointSystem: VitalPointSystem;
  protected trigramSystem: TrigramSystem;
  private painSystem: PainResponseSystem;
  private consciousnessSystem: ConsciousnessSystem;
  private balanceSystem: BalanceSystem;
  private knockbackPhysics: KnockbackPhysics;
  private collisionDetection: CollisionDetection;
  private grappleSystem: GrappleSystem;

  // Track shock pain effects per player
  private shockPainEffects: Map<string, ShockPainEffect>;
  // Track last head trauma time per player for consciousness recovery
  private lastHeadTraumaTime: Map<string, number>;
  // Unpenalized base stats per player, captured on first derivation.
  // Pain / consciousness / balance penalties are DERIVED from these values
  // on every application; without this, each hit multiplicatively shrank
  // the defender's stats again (floor-compounding toward zero).
  private baseStatsByPlayer: Map<
    string,
    {
      attackPower: number;
      defense: number;
      speed: number;
      technique: number;
    }
  >;
  // Players currently stunned by a pain-overload roll / consciousness loss.
  // Tracked explicitly so recovery can clear exactly those stuns without
  // disturbing externally managed stuns (e.g. knockback timers in the UI).
  private painStunnedPlayers: Set<string>;
  private consciousnessStunnedPlayers: Set<string>;

  // Vital point severity thresholds
  private readonly SEVERITY_MAJOR_THRESHOLD = 30;
  private readonly SEVERITY_MODERATE_THRESHOLD = 20;

  constructor() {
    this.vitalPointSystem = new VitalPointSystem();
    this.trigramSystem = new TrigramSystem();
    this.painSystem = new PainResponseSystem();
    this.consciousnessSystem = new ConsciousnessSystem();
    this.balanceSystem = new BalanceSystem();
    this.knockbackPhysics = new KnockbackPhysics();
    this.collisionDetection = new CollisionDetection();
    this.grappleSystem = new GrappleSystem();
    this.shockPainEffects = new Map();
    this.lastHeadTraumaTime = new Map();
    this.baseStatsByPlayer = new Map();
    this.painStunnedPlayers = new Set();
    this.consciousnessStunnedPlayers = new Set();
  }

  /**
   * Dispose of all combat system resources.
   *
   * **Korean**: 전투 시스템 자원 정리
   *
   * Cleans up Three.js resources (geometries, raycaster) used by the collision
   * detection system to prevent memory leaks. Should be called when the
   * CombatSystem is destroyed or reinitialized.
   *
   * @korean 전투시스템자원정리
   */
  public dispose(): void {
    // Dispose collision detection resources (cached geometries, raycaster)
    this.collisionDetection.dispose();
    // Clear per-player tracking state (shock pain, head-trauma timing,
    // captured base stats, stun ownership) so a long-lived instance does
    // not retain entries for players who have left.
    this.shockPainEffects.clear();
    this.lastHeadTraumaTime.clear();
    this.baseStatsByPlayer.clear();
    this.painStunnedPlayers.clear();
    this.consciousnessStunnedPlayers.clear();
  }

  /**
   * Get the balance system instance for fall checking.
   *
   * @returns BalanceSystem instance
   * @korean 균형시스템가져오기
   */
  public getBalanceSystem(): BalanceSystem {
    return this.balanceSystem;
  }

  /**
   * Get the consciousness system instance for fall checking.
   *
   * @returns ConsciousnessSystem instance
   * @korean 의식시스템가져오기
   */
  public getConsciousnessSystem(): ConsciousnessSystem {
    return this.consciousnessSystem;
  }

  /**
   * Calculate knockback physics for combat hit.
   *
   * **Korean**: 밀침 계산 (Calculate Knockback)
   *
   * Determines knockback displacement, duration, and fall state based on:
   * - Attack damage amount
   * - Defender's balance state
   * - Defender's stance resistance
   * - Attack direction vector
   *
   * @param attacker - Attacking player state
   * @param defender - Defending player state
   * @param damage - Total damage dealt
   * @returns Knockback information or undefined if no knockback
   *
   * @example
   * ```typescript
   * const knockback = this.calculateKnockback(attacker, defender, 80);
   * // Returns: { displacement: {x:2.5,y:0,z:0}, duration:0.8, recoveryWindow:0.7, shouldFall:false }
   * ```
   *
   * @private
   * @korean 밀침계산
   */
  private calculateKnockback(
    attacker: PlayerState,
    defender: PlayerState,
    damage: number,
  ): CombatResult["knockback"] {
    const attackDirection = new THREE.Vector3(
      defender.position.x - attacker.position.x,
      0, // Keep knockback on horizontal plane
      defender.position.y - attacker.position.y,
    );

    // If attacker and defender are at the exact same position, skip knockback to avoid NaN direction
    if (attackDirection.lengthSq() === 0) {
      return undefined;
    }

    attackDirection.normalize();

    const config: KnockbackConfig = {
      force: damage * 10, // Convert damage to force (arbitrary scaling)
      direction: attackDirection,
      duration: 0, // Will be calculated by physics engine
      balanceState: {
        current: defender.balance,
        max: 100, // Assuming max balance is always 100
      },
      currentStance: defender.currentStance,
    };

    const result = this.knockbackPhysics.calculateKnockback(config, damage);

    return {
      displacement: {
        x: result.displacement.x,
        y: result.displacement.y,
        z: result.displacement.z,
      },
      duration: result.duration,
      recoveryWindow: result.recoveryWindow,
      shouldFall: result.shouldFall,
    };
  }

  /** Shared miss result for every early-exit path in resolveAttack. */
  private missResult(
    attacker: PlayerState,
    defender: PlayerState,
    technique: KoreanTechnique,
    timestamp: number,
  ): CombatResult {
    return {
      hit: false,
      damage: 0,
      criticalHit: false,
      vitalPointHit: false,
      effects: [],
      timestamp,
      technique,
      attacker,
      defender,
      success: false,
      isCritical: false,
      isBlocked: false,
    };
  }

  /**
   * Resolve the defender's block outcome for an incoming strike, or null
   * when the defender is not actively blocking (or cannot block).
   *
   * A "guard_break" outcome is reported but treated as unblocked by callers:
   * the guard collapses and the strike lands at full effect.
   */
  private resolveBlockOutcome(
    attacker: PlayerState,
    defender: PlayerState,
    technique: KoreanTechnique,
  ): Exclude<DefensiveAnimationType, "guard_recovery"> | null {
    if (!defender.isBlocking || defender.isStunned) return null;
    return this.processDefensiveAction(
      defender,
      attacker,
      technique.damage || 15,
    );
  }

  private isEffectiveBlock(
    outcome: Exclude<DefensiveAnimationType, "guard_recovery"> | null,
  ): boolean {
    return outcome !== null && outcome !== "guard_break";
  }

  /**
   * Fix: Update resolveAttack to match interface signature and add animation-aware hit detection
   *
   * **Korean**: 공격 해결 (애니메이션 인식)
   *
   * Integrates animation timing and physical reach calculation for reality-based hit detection.
   * Hits only register when:
   * 1. Animation is in hit window (extension phase)
   * 2. Attacker is within effective reach based on limb length and animation
   * 3. Existing accuracy and stance checks pass
   *
   * @param attacker - Attacking player state
   * @param defender - Defending player state
   * @param technique - Technique being executed
   * @param targetedVitalPointId - Optional specific vital point target
   * @param animationContext - Optional animation timing context for reality-based hit detection
   * @returns Combat result with hit/miss and damage information
   */
  resolveAttack(
    attacker: PlayerState,
    defender: PlayerState,
    technique: KoreanTechnique,
    targetedVitalPointId?: string,
    animationContext?: {
      animationType: AnimationType;
      currentTime: number;
    },
  ): CombatResult {
    const timestamp = Date.now();

    if (!this.canExecuteTechnique(attacker, technique)) {
      return this.missResult(attacker, defender, technique, timestamp);
    }

    if (attacker.combatState === CombatState.GRAPPLED) {
      return this.missResult(attacker, defender, technique, timestamp);
    }

    // How comfortably inside max reach the strike lands (1 = point blank).
    // Feeds vital-point quality: a strike that barely clips max reach is a
    // glancing blow even if its height band matches the target point.
    let reachMargin01 = 0.7;

    if (animationContext) {
      const { animationType, currentTime } = animationContext;

      if (!isWithinHitWindow(animationType, currentTime)) {
        return this.missResult(attacker, defender, technique, timestamp);
      }

      const attackerPhysical = getArchetypePhysicalAttributes(
        attacker.archetype,
      );
      const reachResult = physicalReachCalculator.calculateReach(
        attackerPhysical,
        animationType,
        currentTime,
        attacker.currentStance,
        technique.reachConfig, // Pass reachConfig for hybrid reach calculation
        technique.id, // FK profile of the rendered technique clip
      );

      // Physics-first: Position type is 2D in METERS
      // No conversion needed - positions are already in meters
      const centerToCenterDistance = calculateDistance3D(
        [attacker.position.x, attacker.position.y, 0],
        [defender.position.x, defender.position.y, 0],
      );

      // Note: PhysicalReachCalculator already includes attacker body pivot/offset in reach calculation
      // (shoulder offset for punches, hip rotation for kicks), so we only subtract defender radius
      // to avoid double-counting the attacker's body dimension.
      // 타격 거리 계산: 수비자 몸체 반경만 제외 (공격자 몸체 오프셋은 이미 도달 거리에 포함됨)
      const defenderPhysical = getArchetypePhysicalAttributes(
        defender.archetype,
      );
      const defenderBodyRadius = calculateBodyRadius(defenderPhysical);

      // Reach is calculated from attacker center to striking limb surface (includes body pivot),
      // so we measure from attacker center to defender surface (subtracting defender radius only).
      // 유효 거리 = 중심간 거리 - 수비자 몸체 반경
      const distance = Math.max(0, centerToCenterDistance - defenderBodyRadius);

      if (distance > reachResult.effectiveReach) {
        return this.missResult(attacker, defender, technique, timestamp);
      }

      reachMargin01 = Math.min(
        1,
        Math.max(0, (reachResult.effectiveReach - distance) / 0.35),
      );
    }

    // Stance effectiveness modifies DAMAGE (applied in calculateDamage),
    // not hit chance: the roll is against the technique's own accuracy.
    // (Previously accuracy was scaled by up to 1.2×, which could push it
    // past 1.0 and guarantee hits while leaving damage unchanged.)
    const baseAccuracy = technique.accuracy;
    const hitRoll = Math.random();
    const hit = hitRoll <= baseAccuracy;

    if (!hit) {
      return this.missResult(attacker, defender, technique, timestamp);
    }

    // Vital target: explicit caller choice (e.g. training selection) wins;
    // otherwise the technique's declared primary target is attempted.
    const effectiveVitalPointId =
      targetedVitalPointId ?? technique.targetVitalPointIds?.[0];

    // Special handling for grapple techniques
    if (technique.type === CombatAttackType.GRAPPLE) {
      const grappleResult = this.handleGrappleTechnique(
        attacker,
        defender,
        technique,
        timestamp
      );

      // A secured grapple exposes joint/nerve points: attempt the declared
      // vital target (band check skipped for control techniques).
      const grappleVital =
        grappleResult.grappleSuccess && effectiveVitalPointId
          ? this.processVitalPointHit(
              effectiveVitalPointId,
              technique,
              attacker,
              defender,
              reachMargin01,
            )
          : null;

      // Grapples don't deal immediate damage, they establish control
      // Small damage on successful grapple to represent the initial impact
      const grappleDamage = grappleResult.grappleSuccess
        ? technique.damage * 0.3 + (grappleVital?.hit ? grappleVital.damage : 0)
        : 0;

      // Critical flag must agree with criticalHit (previously isCritical
      // reported the vital-point hit instead of the critical roll).
      const grappleCritical =
        grappleResult.grappleSuccess &&
        Math.random() <= (technique.critChance ?? 0.1);
      const grappleVitalHit = grappleVital?.hit ?? false;

      return {
        hit: grappleResult.grappleSuccess,
        damage: grappleDamage,
        criticalHit: grappleCritical,
        vitalPointHit: grappleVitalHit,
        effects: grappleVital?.effects ?? [],
        timestamp,
        technique,
        attacker: grappleResult.updatedAttacker,
        defender: grappleResult.updatedDefender,
        success: grappleResult.grappleSuccess,
        isCritical: grappleCritical,
        isBlocked: false,
        defensiveOutcome: null,
        isPerfectStrike:
          grappleResult.grappleSuccess &&
          isPerfectStrikeResult(
            grappleVitalHit,
            grappleVital?.quality,
            grappleCritical,
          ),
        targetedVitalPointId: effectiveVitalPointId,
      };
    }

    // Blocking: an intact guard absorbs the strike — no vital-point hit,
    // reduced damage (applied in calculateDamage), not critical. A broken
    // guard (guard_break) behaves exactly like an unblocked strike.
    // (Previously isBlocking was never consulted during resolution at all,
    // so defending had no mechanical effect.)
    const blockOutcome = this.resolveBlockOutcome(attacker, defender, technique);
    const effectivelyBlocked = this.isEffectiveBlock(blockOutcome);

    // Process vital point hit if targeted (with archetype parameters)
    let vitalPointResult: VitalPointHitResult | null = null;
    if (effectiveVitalPointId && !effectivelyBlocked) {
      vitalPointResult = this.processVitalPointHit(
        effectiveVitalPointId,
        technique,
        attacker,
        defender,
        reachMargin01,
      );
    }

    const damageResult = this.calculateDamage(
      technique,
      attacker,
      defender,
      vitalPointResult ?? {
        hit: false,
        damage: 0,
        effects: [],
        severity: VitalPointSeverity.MINOR,
      },
    );

    const critRoll = Math.random();
    const rolledCritical = critRoll <= (technique.critChance ?? 0.1);
    const isCritical = rolledCritical && !effectivelyBlocked;

    // Calculate knockback physics (밀침 물리)
    const knockbackInfo = this.calculateKnockback(
      attacker,
      defender,
      damageResult.totalDamage,
    );

    const vitalHitLanded = vitalPointResult?.hit ?? false;
    const isPerfectStrike = isPerfectStrikeResult(
      vitalHitLanded,
      vitalPointResult?.quality,
      isCritical,
    );

    return {
      hit: true,
      damage: damageResult.totalDamage,
      criticalHit: isCritical,
      vitalPointHit: vitalHitLanded,
      effects: damageResult.effectsApplied,
      timestamp,
      technique,
      attacker,
      defender,
      success: true,
      isCritical,
      isPerfectStrike,
      isBlocked: effectivelyBlocked,
      // Report the defender's actual outcome (including guard_break, which
      // isBlocked reports as unblocked) so callers can drive the matching
      // defensive animation; null when the defender was not blocking.
      defensiveOutcome: blockOutcome,
      targetedVitalPointId: effectiveVitalPointId, // Pass through the attempted vital point ID
      knockback: knockbackInfo, // Add knockback information
    };
  }

  /**
   * Handle grapple technique execution.
   *
   * **Korean**: 잡기 기술 처리 (Handle Grapple Technique)
   *
   * Initiates or transitions grapple control based on technique.
   *
   * @param attacker - Player executing grapple
   * @param defender - Target player
   * @param technique - Grapple technique being used
   * @param currentTime - Current game time in milliseconds
   * @returns Updated player states with grapple control
   */
  handleGrappleTechnique(
    attacker: PlayerState,
    defender: PlayerState,
    technique: KoreanTechnique,
    currentTime: number
  ): {
    updatedAttacker: PlayerState;
    updatedDefender: PlayerState;
    grappleSuccess: boolean;
  } {
    // Determine grapple target from technique
    const target = this.getGrappleTargetFromTechnique(technique);

    // Attempt grapple
    const result = this.grappleSystem.attemptGrapple(
      attacker,
      defender,
      target,
      currentTime
    );

    if (result.success && result.grappleControl) {
      // Grapple succeeded - update both players
      return {
        updatedAttacker: {
          ...attacker,
          combatState: CombatState.GRAPPLING,
          grappleControl: result.grappleControl,
          stamina: Math.max(0, attacker.stamina - result.staminaCost),
        },
        updatedDefender: {
          ...defender,
          combatState: CombatState.GRAPPLED,
          grappleControl: result.grappleControl,
        },
        grappleSuccess: true,
      };
    }

    // Grapple failed
    return {
      updatedAttacker: {
        ...attacker,
        stamina: Math.max(0, attacker.stamina - result.staminaCost),
      },
      updatedDefender: defender,
      grappleSuccess: false,
    };
  }

  /**
   * Determine grapple target from technique characteristics.
   *
   * **Korean**: 기술에서 잡기 목표 결정 (Determine Grapple Target from Technique)
   *
   * @private
   */
  private getGrappleTargetFromTechnique(
    technique: KoreanTechnique
  ): GrappleTarget {
    // Check technique name/ID for hints (both English and Korean)
    const techName = (
      technique.name?.english ||
      technique.englishName ||
      ""
    ).toLowerCase();
    const techNameKorean = (
      technique.name?.korean ||
      technique.koreanName ||
      ""
    );
    const techId = technique.id.toLowerCase();

    // Check for wrist/hand - 손목 (sonmok)
    if (
      techName.includes("wrist") ||
      techId.includes("wrist") ||
      techNameKorean.includes("손목")
    ) {
      return GrappleTarget.HAND;
    }

    // Check for both arms - 양팔 (yangpal) BEFORE the single-arm check:
    // "양팔"/"both arms" contain the substring "팔"/"arm", so the generic
    // arm check used to swallow every two-arm technique.
    if (
      techName.includes("both") ||
      techName.includes("double") ||
      techId.includes("both") ||
      techId.includes("double") ||
      techNameKorean.includes("양팔") ||
      techNameKorean.includes("쌍팔") ||
      techNameKorean.includes("쌍")
    ) {
      return GrappleTarget.BOTH_ARMS;
    }

    // Check for arm - 팔 (pal)
    if (
      techName.includes("arm") ||
      techId.includes("arm") ||
      techNameKorean.includes("팔")
    ) {
      return GrappleTarget.ARM;
    }

    // Check for leg - 다리 (dari)
    if (
      techName.includes("leg") ||
      techId.includes("leg") ||
      techNameKorean.includes("다리")
    ) {
      return GrappleTarget.LEG;
    }

    // Check for neck - 목 (mok)
    if (
      techName.includes("neck") ||
      techId.includes("neck") ||
      techNameKorean.includes("목")
    ) {
      return GrappleTarget.NECK;
    }

    // Check for torso/body/hip - 몸통 (momtong), 허리 (heori), 몸 (mom)
    if (
      techName.includes("torso") ||
      techName.includes("body") ||
      techName.includes("hip") ||
      techId.includes("torso") ||
      techNameKorean.includes("몸통") ||
      techNameKorean.includes("허리") ||
      techNameKorean.includes("몸")
    ) {
      return GrappleTarget.TORSO;
    }

    // Default to arm for unspecified grapples
    return GrappleTarget.ARM;
  }

  /**
   * Update grapple state for players over time.
   *
   * **Korean**: 잡기 상태 업데이트 (Update Grapple State)
   *
   * @param controller - Player maintaining control
   * @param target - Player being controlled
   * @param deltaTime - Time elapsed in seconds
   * @param currentTime - Current game time in milliseconds
   * @returns Updated player states
   */
  updateGrappleState(
    controller: PlayerState,
    target: PlayerState,
    deltaTime: number,
    currentTime: number
  ): {
    updatedController: PlayerState;
    updatedTarget: PlayerState;
  } {
    if (!controller.grappleControl) {
      // No active grapple
      return {
        updatedController: controller,
        updatedTarget: target,
      };
    }

    // Validate grapple control consistency
    if (
      controller.grappleControl.controllerId !== controller.id ||
      controller.grappleControl.targetId !== target.id
    ) {
      // Inconsistent state - break grapple
      return {
        updatedController: {
          ...controller,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
        updatedTarget: {
          ...target,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
      };
    }

    // Update grapple control
    const updatedControl = this.grappleSystem.updateGrapple(
      controller.grappleControl,
      controller,
      target,
      deltaTime,
      currentTime
    );

    if (!updatedControl) {
      // Grapple broken - reset both players
      return {
        updatedController: {
          ...controller,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
        updatedTarget: {
          ...target,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
      };
    }

    // Deduct stamina from controller
    const staminaCost = updatedControl.staminaCostPerSecond * deltaTime;

    return {
      updatedController: {
        ...controller,
        grappleControl: updatedControl,
        stamina: Math.max(0, controller.stamina - staminaCost),
      },
      updatedTarget: {
        ...target,
        grappleControl: updatedControl,
      },
    };
  }

  /**
   * Attempt to escape an active grapple (as the grapple target).
   *
   * Delegates the escape roll to GrappleSystem.attemptEscape and applies the
   * outcome to both players: escape cost is deducted from the target either
   * way; success clears grapple control on both players, failure applies the
   * weakened grip. The AI uses this from the screen tick while GRAPPLED
   * (its decision loop is gated off in that state); previously nothing in
   * production ever attempted an escape, so a grapple could only end when
   * grip decayed to the minimum.
   */
  attemptGrappleEscape(
    controller: PlayerState,
    target: PlayerState,
  ): {
    updatedController: PlayerState;
    updatedTarget: PlayerState;
    success: boolean;
  } {
    if (!controller.grappleControl) {
      return { updatedController: controller, updatedTarget: target, success: false };
    }

    const result = this.grappleSystem.attemptEscape(
      controller.grappleControl,
      controller,
      target,
    );

    const targetWithCost = {
      ...target,
      stamina: Math.max(0, target.stamina - result.staminaCost),
    };

    if (result.success) {
      return {
        updatedController: {
          ...controller,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
        updatedTarget: {
          ...targetWithCost,
          combatState: CombatState.IDLE,
          grappleControl: null,
        },
        success: true,
      };
    }

    return {
      updatedController: {
        ...controller,
        grappleControl: result.grappleControl,
      },
      updatedTarget: {
        ...targetWithCost,
        grappleControl: result.grappleControl,
      },
      success: false,
    };
  }

  /**
   * Fix: Make applyCombatResult non-static instance method with effect application
   * Enhanced with Pain Response and Consciousness System integration
   */
  applyCombatResult(
    result: CombatResult,
    attacker: PlayerState,
    defender: PlayerState,
  ): { updatedAttacker: PlayerState; updatedDefender: PlayerState } {
    // Start with base result
    const { updatedAttacker, updatedDefender: initialDefender } =
      CombatSystem.applyBaseCombatResult(result, attacker, defender);
    let updatedDefender = initialDefender;

    if (result.hit && result.damage > 0) {
      // Determine vital point category and severity from hit result
      const category = this.getVitalPointCategory(result);
      const severity = this.getVitalPointSeverity(result);

      // Apply pain from damage
      const { player: defenderWithPain, shockEffect: newShockEffect } =
        this.painSystem.applyPain(
          updatedDefender,
          result.damage,
          severity,
          category,
        );
      updatedDefender = defenderWithPain;

      // Store shock pain effect if triggered
      if (newShockEffect) {
        this.shockPainEffects.set(updatedDefender.id, newShockEffect);
      }

      // Pain-overload stun: recorded here, materialized (and later cleared
      // on pain dissipation) by deriveEffectiveStats.
      if (this.painSystem.shouldTriggerStun(updatedDefender)) {
        this.painStunnedPlayers.add(updatedDefender.id);
      }

      // Apply consciousness damage for head/neurological hits
      if (this.isHeadTrauma(result, category)) {
        updatedDefender = this.consciousnessSystem.applyDamage(
          updatedDefender,
          result.damage,
          category,
        );

        // Track head trauma time for recovery gating
        this.lastHeadTraumaTime.set(updatedDefender.id, Date.now());
      }

      // Apply balance disruption from the hit (before stat derivation so
      // balance penalties reflect the disrupted balance immediately)
      // Determine body region from vital point or use default
      const bodyRegion = this.getBodyRegionFromResult(result);
      updatedDefender = this.balanceSystem.disruptBalance(
        updatedDefender,
        result.damage,
        bodyRegion,
      );

      // Apply breathing disruption for torso strikes
      if (result.vitalPointHit && result.targetedVitalPointId) {
        // Vital point strike to torso
        const vitalPoint = this.vitalPointSystem.getVitalPointById(
          result.targetedVitalPointId,
        );
        if (vitalPoint && causesBreathingDisruption(vitalPoint.id)) {
          updatedDefender = applyBreathingDisruptionFromVitalPoint(
            updatedDefender,
            vitalPoint,
            Date.now(),
          );
        }
      } else if (bodyRegion === BodyRegion.TORSO && result.damage >= 10) {
        // General torso damage (non-vital point hits)
        // Apply breathing disruption if damage is significant enough
        // Note: Solar plexus detection is best-effort; vital point system is primary mechanism
        const techniqueId = (result.technique?.id ?? "").toLowerCase();
        const isSolarPlexusArea = 
          techniqueId.includes("solar") ||
          techniqueId.includes("myeongchi");
        updatedDefender = applyBreathingDisruptionFromTorsoDamage(
          updatedDefender,
          result.damage,
          isSolarPlexusArea,
          Date.now(),
        );
      }

      // Derive effective stats from captured base stats (pain + shock,
      // consciousness, balance) — idempotent across repeated hits.
      updatedDefender = this.deriveEffectiveStats(updatedDefender);
    }

    // Record the attacker's action time. Consumers (AI activity checks,
    // the recovery gate in updatePlayerState) rely on this; it previously
    // stayed at its creation-time 0 forever because nothing stamped it.
    const stampedAttacker: PlayerState = {
      ...updatedAttacker,
      lastActionTime: Date.now(),
    };

    return { updatedAttacker: stampedAttacker, updatedDefender };
  }

  /**
   * Determines if a hit caused head trauma (affects consciousness).
   *
   * @param result - Combat result
   * @param category - Vital point category
   * @returns True if hit should affect consciousness
   */
  private isHeadTrauma(
    result: CombatResult,
    category?: VitalPointCategory,
  ): boolean {
    return isHeadTraumaHit(result, category);
  }

  /**
   * Extracts vital point category from combat result.
   *
   * @param result - Combat result
   * @returns Vital point category if available
   */
  private getVitalPointCategory(
    result: CombatResult,
  ): VitalPointCategory | undefined {
    return extractVitalPointCategory(result);
  }

  /**
   * Extracts vital point severity from combat result.
   *
   * @param result - Combat result
   * @returns Vital point severity if critical hit
   */
  private getVitalPointSeverity(
    result: CombatResult,
  ): VitalPointSeverity | undefined {
    if (result.vitalPointHit) {
      if (result.isCritical) {
        return VitalPointSeverity.CRITICAL;
      }
      if (result.damage > this.SEVERITY_MAJOR_THRESHOLD) {
        return VitalPointSeverity.MAJOR;
      }
      if (result.damage > this.SEVERITY_MODERATE_THRESHOLD) {
        return VitalPointSeverity.MODERATE;
      }
      return VitalPointSeverity.MINOR;
    }
    return undefined;
  }

  /**
   * Determines body region from combat result for balance disruption.
   *
   * Maps vital points to body regions for balance system integration.
   * Uses string matching on vital point IDs as a pragmatic heuristic since
   * VitalPoint interface doesn't currently include a bodyRegion property.
   *
   * Future improvement: Add bodyRegion: BodyRegion to VitalPoint interface
   * for more robust region mapping without string pattern matching.
   *
   * @param result - Combat result
   * @returns Body region that was struck
   * @private
   * @korean 신체부위결정
   */
  private getBodyRegionFromResult(result: CombatResult): BodyRegion {
    return inferBodyRegionFromCombatResult(result);
  }

  /**
   * Capture a player's unpenalized base stats on first derivation.
   *
   * Pain, consciousness, and balance penalties are multiplicative and were
   * previously applied directly onto the live stats on every hit, so a
   * defender's attackPower/defense/etc. compounded toward zero with each
   * blow and never recovered. Deriving from captured base stats makes
   * application idempotent and lets recovery restore full statistics.
   */
  private captureBaseStats(player: PlayerState): {
    attackPower: number;
    defense: number;
    speed: number;
    technique: number;
  } {
    const existing = this.baseStatsByPlayer.get(player.id);
    if (existing) return existing;
    const base = {
      attackPower: player.attackPower,
      defense: player.defense,
      speed: player.speed,
      technique: player.technique,
    };
    this.baseStatsByPlayer.set(player.id, base);
    return base;
  }

  /**
   * Recompute a player's effective stats from captured base stats and the
   * current pain / consciousness / balance values.
   *
   * Also owns pain-overload and consciousness stuns: they are set while
   * their cause persists (pain ≥ 80 with a triggered roll; consciousness
   * < 50) and cleared on recovery, while externally managed stuns
   * (knockback timers owned by the UI layer) pass through untouched.
   *
   * @korean 유효능력치계산
   */
  private deriveEffectiveStats(
    player: PlayerState,
    shockEffect?: ShockPainEffect,
  ): PlayerState {
    const base = this.captureBaseStats(player);
    let derived: PlayerState = {
      ...player,
      attackPower: base.attackPower,
      defense: base.defense,
      speed: base.speed,
      technique: base.technique,
    };

    derived = this.painSystem.applyEffects(derived, shockEffect);
    derived = this.consciousnessSystem.applyEffects(derived);
    derived = this.balanceSystem.applyEffects(derived);

    // Localized body-part damage now feeds capability derivation (it was
    // previously visualization-only): damaged arms/legs/head reduce attack
    // output, speed, and technique precision. The threshold modifiers are
    // 1.0 until the relevant region drops below 50% health, and because
    // derivation always restarts from base stats this stays idempotent.
    const bodyPartEffects = getBodyPartCombatEffects(derived);
    derived = {
      ...derived,
      attackPower: Math.floor(
        derived.attackPower * bodyPartEffects.attackDamageModifier,
      ),
      speed: Math.floor(
        derived.speed * bodyPartEffects.movementSpeedModifier,
      ),
      technique: Math.floor(
        derived.technique * bodyPartEffects.techniqueAccuracyModifier,
      ),
    };

    const wasConsciousnessStun = this.consciousnessStunnedPlayers.has(
      player.id,
    );
    const consciousnessStun = derived.consciousness < 50;
    if (consciousnessStun) {
      this.consciousnessStunnedPlayers.add(player.id);
    } else {
      this.consciousnessStunnedPlayers.delete(player.id);
    }

    const painStunActive =
      this.painStunnedPlayers.has(player.id) && derived.pain >= 80;
    if (derived.pain < 80) {
      this.painStunnedPlayers.delete(player.id);
    }

    return {
      ...derived,
      isStunned:
        painStunActive ||
        consciousnessStun ||
        // Preserve externally managed stuns (e.g. knockback), but clear a
        // consciousness stun once consciousness has recovered.
        (derived.isStunned && !wasConsciousnessStun),
    };
  }

  /**
   * Updates player states for recovery (pain dissipation, consciousness recovery, balance recovery).
   * Call this regularly in game loop.
   *
   * @param player - Player to update
   * @param deltaTime - Time elapsed since last update (ms)
   * @returns Updated player state
   */
  applyRecovery(player: PlayerState, deltaTime: number): PlayerState {
    let updatedPlayer = player;

    // Apply pain recovery
    updatedPlayer = this.painSystem.applyDissipation(updatedPlayer, deltaTime);

    // Apply consciousness recovery (only if enough time since head trauma)
    const lastTrauma = this.lastHeadTraumaTime.get(player.id);
    updatedPlayer = this.consciousnessSystem.applyRecovery(
      updatedPlayer,
      deltaTime,
      lastTrauma,
    );

    // Apply balance recovery
    updatedPlayer = this.balanceSystem.applyRecovery(updatedPlayer, deltaTime);

    // Clean up expired shock pain effects
    let activeShockEffect: ShockPainEffect | undefined;
    const shockEffect = this.shockPainEffects.get(player.id);
    if (shockEffect) {
      const elapsed = Date.now() - shockEffect.startTime;
      if (elapsed >= shockEffect.duration) {
        this.shockPainEffects.delete(player.id);
      } else {
        activeShockEffect = shockEffect;
      }
    }

    // Re-derive effective stats so recovery restores penalized statistics
    // (and clears pain/consciousness stuns) instead of leaving earlier
    // multiplicative penalties permanently applied.
    return this.deriveEffectiveStats(updatedPlayer, activeShockEffect);
  }

  /**
   * Base combat-result application: body-part damage, injury recording, and
   * tracking-stat updates. The public instance applyCombatResult delegates
   * here first, then layers pain/consciousness/balance effects on top.
   * (Previously a public "backwards compatibility" static; it is an internal
   * implementation detail now.)
   */
  private static applyBaseCombatResult(
    result: CombatResult,
    attacker: PlayerState,
    defender: PlayerState,
  ): { updatedAttacker: PlayerState; updatedDefender: PlayerState } {
    let updatedDefender = defender;
    let updatedAttacker = attacker;

    if (result.hit) {
      // Determine struck region centrally: targeted vital point first,
      // otherwise the technique's declared target. (Previously this used a
      // private technique-name table with per-hit random side/torso picks.)
      const bodyRegion = inferBodyRegionFromCombatResult(result);

      // Apply damage to body parts (this also updates aggregate health)
      updatedDefender = applyDamageToBodyParts(
        defender,
        result.damage,
        bodyRegion,
      );

      // Record injury for trauma visualization (외상 시각화)
      // Use per-player injury tracking to prevent mixing injuries between characters
      // Automatically tracks bruising, cuts, and blood effects based on damage type
      // Records injury even without specific technique (defaults to BRUISE)
      if (result.damage > 0) {
        const defenderInjuryIntegration = playerInjuryManager.getIntegrationForPlayer(defender.id);
        defenderInjuryIntegration.recordCombatDamage({
          damage: result.damage,
          bodyRegion,
          damageType: (result.technique?.damageType as DamageType) || undefined,
        });
      }

      // Update tracking stats (applyDamageToBodyParts already sets health)
      updatedDefender = {
        ...updatedDefender,
        totalDamageReceived:
          updatedDefender.totalDamageReceived + result.damage,
        hitsTaken: updatedDefender.hitsTaken + 1,
        // A clean parry deflect (not a plain block) counts as a perfect block.
        perfectBlocks:
          (updatedDefender.perfectBlocks ?? 0) +
          (result.defensiveOutcome === "parry_deflect" ? 1 : 0),
      };

      if (result.effects && result.effects.length > 0) {
        updatedDefender = addEffectsToPlayer(updatedDefender, result.effects);
      }

      if (result.vitalPointHit) {
        updatedAttacker = {
          ...updatedAttacker,
          vitalPointHits: attacker.vitalPointHits + 1,
        };
      }

      // Critical hits and perfect strikes are distinct achievements:
      //  - critical hit: the technique's crit roll landed;
      //  - perfect strike: dead-on vital precision, or an unblocked critical
      //    that did not land on a vital point. (Previously perfectStrikes
      //    simply counted every critical hit.)
      if (result.isCritical) {
        updatedAttacker = {
          ...updatedAttacker,
          criticalHits: (attacker.criticalHits ?? 0) + 1,
        };
      }

      if (result.isPerfectStrike ?? false) {
        updatedAttacker = {
          ...updatedAttacker,
          perfectStrikes: attacker.perfectStrikes + 1,
        };
      }
    }

    // Record technique execution order (repeats preserved) for variety and
    // technique-analysis displays in the end screen and career history.
    const techniqueId =
      result.technique?.id ?? result.technique?.name?.english;
    if (techniqueId) {
      updatedAttacker = {
        ...updatedAttacker,
        techniquesUsed: [...(attacker.techniquesUsed ?? []), techniqueId],
      };
    }

    // Combo tracking lives on PlayerState (previously comboCount was only
    // tracked in transient UI feedback state, so match statistics and
    // adaptive difficulty always read 0). A combo chain of 3+ hits counts
    // as one executed combo; a miss resets the chain.
    const previousCombo = attacker.comboCount ?? 0;
    const comboCount = result.hit ? previousCombo + 1 : 0;
    const combosExecuted =
      (attacker.combosExecuted ?? 0) +
      (result.hit && previousCombo < 3 && comboCount >= 3 ? 1 : 0);

    updatedAttacker = {
      ...updatedAttacker,
      comboCount,
      maxCombo: Math.max(attacker.maxCombo ?? 0, comboCount),
      combosExecuted,
      ki: Math.max(0, attacker.ki - 5),
      stamina: Math.max(0, attacker.stamina - 10),
      totalDamageDealt:
        attacker.totalDamageDealt + (result.hit ? result.damage : 0),
      hitsLanded: attacker.hitsLanded + (result.hit ? 1 : 0),
      // Misses were never tracked, forcing accuracy consumers to misuse
      // hitsTaken as the denominator.
      misses: (attacker.misses ?? 0) + (result.hit ? 0 : 1),
    };

    return { updatedAttacker, updatedDefender };
  }


  /**
   * Fix: Add missing getAvailableTechniques method required by interface
   */
  getAvailableTechniques(player: PlayerState): readonly KoreanTechnique[] {
    const allTechniques = TRIGRAM_TECHNIQUES[player.currentStance] ?? [];

    // Filter techniques based on available resources using canExecuteTechnique
    return allTechniques.filter((technique) =>
      this.canExecuteTechnique(player, technique as KoreanTechnique),
    ) as readonly KoreanTechnique[];
  }

  /**
   * Check if attacker can execute technique
   */
  private canExecuteTechnique(
    player: PlayerState,
    technique: KoreanTechnique,
  ): boolean {
    return (
      player.ki >= technique.kiCost &&
      player.stamina >= technique.staminaCost &&
      player.currentStance === technique.stance &&
      !player.isStunned
    );
  }

  /**
   * Update player state over time with effect management
   */
  updatePlayerState(player: PlayerState, deltaTime: number): PlayerState {
    let updatedPlayer = { ...player };

    updatedPlayer = removeExpiredEffects(updatedPlayer);

    // Retire finished technique execution (set by the screen hooks when an
    // attack starts). The AI reads this to detect limb-exposure counter
    // windows; without expiry it would latch forever.
    if (
      updatedPlayer.currentTechnique &&
      updatedPlayer.currentTechniqueStartedAt
    ) {
      const elapsed =
        Date.now() - updatedPlayer.currentTechniqueStartedAt;
      const totalDuration =
        updatedPlayer.currentTechnique.executionTime +
        updatedPlayer.currentTechnique.recoveryTime;
      if (elapsed > totalDuration) {
        updatedPlayer = {
          ...updatedPlayer,
          currentTechnique: null,
          currentTechniqueStartedAt: 0,
          combatState:
            updatedPlayer.combatState === CombatState.ATTACKING
              ? CombatState.IDLE
              : updatedPlayer.combatState,
        };
      }
    }

    // Retire finished stance transitions (set by BalanceSystem via the
    // screen stance-change handlers). After the 500ms window the defender
    // is no longer mid-transition and stops taking multiplied damage.
    // Mirrors BalanceSystem.updateTransition / transitionDuration.
    if (
      updatedPlayer.transitionState?.isTransitioning &&
      Date.now() - updatedPlayer.transitionState.transitionStartTime >= 500
    ) {
      updatedPlayer = {
        ...updatedPlayer,
        transitionState: {
          ...updatedPlayer.transitionState,
          isTransitioning: false,
          vulnerabilityMultiplier: 1.0,
        },
      };
    }

    const effectModifiers = getEffectModifiers(updatedPlayer);

    const regenRate = deltaTime / 1000;

    // Ki regeneration - affected by effects. Single tuning source:
    // BASE_KI_REGEN_RATE (the combat screen previously duplicated this
    // inline at a different rate).
    if (updatedPlayer.ki < updatedPlayer.maxKi) {
      updatedPlayer.ki = Math.min(
        updatedPlayer.maxKi,
        updatedPlayer.ki + regenRate * BASE_KI_REGEN_RATE * effectModifiers.kiRegen,
      );
    }

    // Stamina regeneration - affected by effects and breathing disruption
    // Uses BASE_STAMINA_REGEN_RATE constant for better gameplay
    // Allows players to move around and attack frequently without running out
    // 체력 재생 속도 - 더 활발한 전투를 위해
    if (updatedPlayer.stamina < updatedPlayer.maxStamina) {
      const baseStaminaRegen =
        regenRate *
        BASE_STAMINA_REGEN_RATE *
        effectModifiers.staminaRegen *
        getBodyPartCombatEffects(updatedPlayer).staminaRegenModifier;
      const modifiedStaminaRegen =
        BreathingDisruptionSystem.calculateStaminaRegen(
          updatedPlayer,
          baseStaminaRegen,
        );
      updatedPlayer.stamina = Math.min(
        updatedPlayer.maxStamina,
        updatedPlayer.stamina + modifiedStaminaRegen,
      );
    }

    // Health regeneration: legacy (aggregate-only) players regenerate the
    // aggregate directly. Body-part-tracked players heal their damaged
    // parts proportionally at the same rate, and the aggregate advances by
    // the same amount so the two scales stay in step. (Previously
    // body-part players never healed at all, making localized damage a
    // permanent one-way ratchet for the rest of the round.)
    if (
      updatedPlayer.bodyPartHealth &&
      updatedPlayer.health < updatedPlayer.maxHealth &&
      updatedPlayer.health > 0
    ) {
      const healAmount = regenRate * 0.5;
      const healed = healBodyPartsProportionally(updatedPlayer, healAmount);
      updatedPlayer = {
        ...healed,
        health: Math.min(
          updatedPlayer.maxHealth,
          updatedPlayer.health + healAmount,
        ),
      };
    } else if (
      !updatedPlayer.bodyPartHealth &&
      updatedPlayer.health < updatedPlayer.maxHealth &&
      updatedPlayer.health > 0
    ) {
      updatedPlayer.health = Math.min(
        updatedPlayer.maxHealth,
        updatedPlayer.health + regenRate * 0.5,
      );
    }

    // Update breathing disruption effects (gradual recovery if torso health > 50%)
    updatedPlayer = updateBreathingDisruption(
      updatedPlayer,
      deltaTime,
      Date.now(),
    );

    const currentTime = Date.now();
    if (
      updatedPlayer.lastActionTime &&
      currentTime - updatedPlayer.lastActionTime > updatedPlayer.recoveryTime
    ) {
      // Stun lifecycle is owned by derived stats (pain/consciousness stuns,
      // recomputed in deriveEffectiveStats) and by screen-owned knockdown
      // timeouts — clearing isStunned here would cut those short. This gate
      // only retires the transient counter window after the player's own
      // recovery window has elapsed since their last action.
      updatedPlayer.isCountering = false;
    }

    return updatedPlayer;
  }

  /**
   * Fix: Integrate processVitalPointHit into the combat system with archetype parameters
   */
  /**
   * Resolve a targeted vital point attempt against real strike geometry.
   *
   * The strike's height is the FK-measured striker height of the technique's
   * canonical clip at its hit peak (see StrikeProfile), scaled to the
   * attacker's build. The target point's height comes from the anatomical
   * body mapping on the defender's build. A vital hit can only land when
   * the strike actually travels through the point's height band — quality
   * falls off with band error, targeting difficulty, and reach margin.
   * (This replaces a previous tautology that tested the point against its
   * own position, guaranteeing a hit.)
   *
   * Grapple/control techniques skip the height band: once control is
   * secured, joint/nerve targets depend on the lock, not strike height.
   */
  private processVitalPointHit(
    vitalPointId: string,
    technique: KoreanTechnique,
    attacker: PlayerState,
    defender: PlayerState,
    reachMargin01: number,
  ): VitalPointHitResult {
    const miss: VitalPointHitResult = {
      hit: false,
      damage: 0,
      effects: [],
      severity: VitalPointSeverity.MINOR,
    };
    const vitalPoint = this.vitalPointSystem.getVitalPointById(vitalPointId);
    if (!vitalPoint) return miss;

    const animationType =
      resolveTechniqueCombatAnimationType(technique) ??
      (technique.animationType as AnimationType | undefined);
    const quality = calculateVitalQuality({
      vitalPoint,
      technique,
      animationType,
      attackerAttributes: getArchetypePhysicalAttributes(attacker.archetype),
      defenderAttributes: getArchetypePhysicalAttributes(defender.archetype),
      reachMargin01,
    });

    if (quality <= 0.02 || Math.random() >= quality) {
      return miss;
    }

    return this.vitalPointSystem.processTargetedHit(
      vitalPointId,
      quality,
      attacker.archetype,
      defender.archetype,
      defender.currentStance,
    );
  }

  /**
   * Process defensive action and determine animation type.
   *
   * Determines the appropriate defensive animation based on:
   * - Defender's balance and stamina (defensive power)
   * - Attacker's technique power
   * - Combat readiness state
   *
   * **Korean**: 방어 행동 처리
   *
   * @param defender - Defending player state
   * @param attacker - Attacking player state (unused but kept for future enhancements)
   * @param attackPower - Power of the incoming attack
   * @returns Defensive animation type to play (parry_deflect, block_success, or guard_break)
   *
   * @example
   * ```typescript
   * const animType = combatSystem.processDefensiveAction(
   *   defender,
   *   attacker,
   *   technique.damage
   * );
   * // Returns: 'parry_deflect', 'block_success', or 'guard_break'
   * ```
   *
   * @korean 방어행동처리
   */
  private processDefensiveAction(
    defender: PlayerState,
    _attacker: PlayerState,
    attackPower: number,
  ): Exclude<DefensiveAnimationType, "guard_recovery"> {
    // Guard Break: Check balance threshold first (highest priority condition)
    if (defender.balance < 30) {
      return "guard_break";
    }

    // Calculate defensive power based on balance and stamina
    // Balance represents physical stability (0-100)
    // Stamina represents energy reserves (0-100)
    const balanceFactor = defender.balance / 100;
    const staminaFactor = defender.stamina / 100;

    // Apply defensive modifiers from effects
    const effectModifiers = getEffectModifiers(defender);
    const defenseMultiplier = effectModifiers.defense;

    // Defense stat provides moderate bonus (normalized to 0.5-1.5 range for typical 5-15 defense)
    const defenseBonus = Math.max(0.5, Math.min(1.5, defender.defense / 10));

    const defensePower =
      balanceFactor * staminaFactor * 100 * defenseMultiplier * defenseBonus;

    // Determine defensive outcome based on power ratio
    // Parry: Strong defense (1.8x attack power or more) - Perfect deflection
    if (defensePower >= attackPower * 1.8) {
      return "parry_deflect";
    }
    // Block Success: Adequate defense (1.0x to 1.8x attack power) - Absorb impact
    else if (defensePower >= attackPower) {
      return "block_success";
    }
    // Guard Break: Defense insufficient against powerful attack (<60% of attack power)
    else if (defensePower < attackPower * 0.6) {
      return "guard_break";
    }
    // Block Success: Marginal defense (60-100% of attack power) - barely hold
    else {
      return "block_success";
    }
  }

  /**
   * Fix: Add missing calculateDamage method required by interface
   */
  calculateDamage(
    technique: KoreanTechnique,
    attacker: PlayerState,
    defender: PlayerState,
    hitResult: VitalPointHitResult,
  ): {
    baseDamage: number;
    modifierDamage: number;
    totalDamage: number;
    effectsApplied: readonly StatusEffect[];
    finalDefenderState?: Partial<PlayerState>;
  } {
    // Blocking is resolved here as well as in resolveAttack (same helper,
    // same inputs → same outcome): an intact guard negates vital-point
    // damage/effects entirely; a broken guard leaves the strike untouched.
    const blockOutcome = this.resolveBlockOutcome(attacker, defender, technique);
    const effectivelyBlocked = this.isEffectiveBlock(blockOutcome);
    const parried = blockOutcome === "parry_deflect";
    const vitalLanded =
      !effectivelyBlocked && hitResult.hit && hitResult.vitalPointHit;

    // A landed vital strike deals point-derived damage (its base damage
    // through distance/meridian/vulnerability falloff) when that exceeds
    // the technique's plain damage — never less than the technique itself.
    const baseDamage = vitalLanded
      ? Math.max(technique.damage || 15, hitResult.damage)
      : technique.damage || 15;

    const attackerBonus = attacker.attackPower * 0.1;

    let vitalPointMultiplier = 1.0;
    if (vitalLanded) {
      const severityMultipliers: Record<VitalPointSeverity, number> = {
        [VitalPointSeverity.MINOR]: 1.1,
        [VitalPointSeverity.MODERATE]: 1.3,
        [VitalPointSeverity.MAJOR]: 1.6,
        [VitalPointSeverity.CRITICAL]: 2.0,
        [VitalPointSeverity.LETHAL]: 3.0,
      };

      vitalPointMultiplier = severityMultipliers[hitResult.severity] ?? 1.0;
    }

    const modifierDamage = attackerBonus * vitalPointMultiplier;

    // Stance effectiveness (상극) scales DAMAGE here — accuracy rolls are
    // stance-independent (see resolveAttack).
    const stanceMultiplier = this.trigramSystem.calculateStanceEffectiveness(
      attacker.currentStance,
      defender.currentStance,
    );

    // Defense + blocking share DamageCalculator's percentage model
    // (previously a flat defense*0.05 subtraction made the defense stat
    // nearly irrelevant, and blocking had no effect at all).
    let totalDamage = DamageCalculator.calculateDamageReduction(
      (baseDamage + modifierDamage) * stanceMultiplier,
      defender.defense,
      effectivelyBlocked,
    );
    if (parried) {
      // Successful parry deflects most of the remaining impact.
      totalDamage *= 0.4;
    }
    // Mid-transition defenders are caught flat-footed: BalanceSystem sets
    // a 1.5x vulnerability multiplier for the 500ms transition window, and
    // rapid stance swapping additionally leaves the defender destabilized.
    // (Previously stance changes bypassed BalanceSystem entirely, so this
    // penalty never applied in live play.)
    if (
      !effectivelyBlocked &&
      defender.transitionState?.isTransitioning
    ) {
      totalDamage *= defender.transitionState.vulnerabilityMultiplier;
    }
    if (
      !effectivelyBlocked &&
      defender.rapidChangePenaltyEnd !== undefined &&
      Date.now() < defender.rapidChangePenaltyEnd
    ) {
      totalDamage *= 1.2;
    }
    // Counter-window vulnerability: a defender caught mid-technique with an
    // exposed limb takes the window's vulnerability multiplier. The window
    // state lives on the defender (currentTechnique tracked by the screen
    // hooks); previously the multiplier only influenced AI decision scoring
    // and never reached damage.
    if (
      !effectivelyBlocked &&
      defender.currentTechnique &&
      defender.currentTechniqueStartedAt
    ) {
      const counterWindow = calculateCounterOpportunity(
        defender.currentTechnique,
        Date.now() - defender.currentTechniqueStartedAt,
      );
      if (counterWindow) {
        totalDamage *= counterWindow.vulnerabilityMultiplier;
      }
    }
    totalDamage = Math.max(1, Math.floor(totalDamage));

    const effectsApplied = effectivelyBlocked ? [] : [...hitResult.effects];

    return {
      baseDamage,
      modifierDamage,
      totalDamage,
      effectsApplied,
      finalDefenderState: {
        health: Math.max(0, defender.health - totalDamage),
      },
    };
  }
}

/**
 * Creates a standardized CombatResult with all required fields
 * Ensures both 'critical' and 'criticalHit' are present for API compatibility
 */
export function createCombatResult(
  partialResult: Partial<CombatResult>,
): CombatResult {
  // Set default values
  const result: CombatResult = {
    success: partialResult.success ?? false,
    damage: partialResult.damage ?? 0,
    isCritical: partialResult.isCritical ?? partialResult.criticalHit ?? false,
    hit: partialResult.hit ?? partialResult.success ?? false,
    isBlocked: partialResult.isBlocked ?? false,
    vitalPointHit: partialResult.vitalPointHit ?? false,
    effects: partialResult.effects ?? [],
    attacker: partialResult.attacker,
    defender: partialResult.defender,
    technique: partialResult.technique,
    // Always set criticalHit to match critical for consistency
    criticalHit: partialResult.isCritical ?? partialResult.criticalHit ?? false,
    // Default a missing perfect-strike flag to the shared definition
    // (non-vital criticals are perfect strikes) so externally-built results
    // grade the same as engine-resolved ones.
    isPerfectStrike:
      partialResult.isPerfectStrike ??
      ((partialResult.isCritical ?? partialResult.criticalHit ?? false) &&
        !(partialResult.vitalPointHit ?? false)),
    timestamp: partialResult.timestamp ?? Date.now(),
    targetedVitalPointId: partialResult.targetedVitalPointId,
    knockback: partialResult.knockback,
    defensiveOutcome: partialResult.defensiveOutcome ?? null,
  };

  return result;
}

export default CombatSystem;
