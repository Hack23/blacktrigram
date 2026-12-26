/**
 * useAICombat Hook - AI Combat System Integration
 *
 * Custom hook for AI combat behavior with strategic decision-making.
 *
 * Manages AI opponent behavior including:
 * - Strategic decision-making via DecisionTree
 * - Combo attack sequences
 * - Adaptive difficulty based on player skill
 * - Performance monitoring (<10ms target for decisions)
 *
 * Side effects:
 * - Manages internal state for AI actions and aggression
 * - Sets up intervals/timers for AI action scheduling
 * - Updates state in response to combat events and round status
 *
 * @param config Configuration object for AI combat behavior.
 * @param config.player The AI-controlled player state.
 * @param config.opponent The opponent player state.
 * @param config.personality The AI's personality archetype.
 * @param config.adaptiveDifficulty Adaptive difficulty system instance.
 * @param config.arenaBounds Arena boundaries for movement validation.
 * @param config.roundStarted Whether the combat round has started.
 * @param config.roundEnded Whether the combat round has ended.
 * @param config.isPaused Whether the game is paused.
 * @param config.onExecuteAction Callback to execute AI actions.
 * @param config.onStanceChange Callback to handle stance changes.
 *
 * @returns AI combat state and control functions
 *
 * @example
 * ```typescript
 * const { aiState } = useAICombat({
 *   player: aiPlayer,
 *   opponent: humanPlayer,
 *   personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
 *   adaptiveDifficulty,
 *   arenaBounds,
 *   roundStarted,
 *   roundEnded,
 *   isPaused,
 *   onExecuteAction: handleAction,
 *   onStanceChange: handleStanceChange,
 * });
 * ```
 */

import { getArchetypePhysicalAttributes } from "@/data/archetypePhysicalAttributes";
import { getTechniquesForArchetype } from "@/data/techniques";
import { convertTechniqueToKorean } from "@/data/techniqueCombatAdapter";
import {
  AdaptiveDifficulty,
  AIActionType,
  AIComboSystem,
  AIDecisionTree,
  AIPersonality,
  CombatContext,
  DifficultyParameters,
  getArchetypeBehavior,
  getNextComboTechnique,
  getSignatureMove,
  interpolateDifficultyParameters,
  shouldExecuteSignatureMove,
} from "@/systems/ai";
import { AnimationType } from "@/systems/animation";
import { physicalReachCalculator } from "@/systems/physics";
import { calculateCounterOpportunity } from "@/systems/combat/LimbExposureSystem";
import { PlayerState } from "@/systems/player";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { KOREAN_VITAL_POINTS } from "@/systems/vitalpoint/KoreanVitalPoints";
import { KoreanTechnique } from "@/systems/vitalpoint/types";
import {
  CombatAttackType,
  CombatState,
  DamageType,
  PlayerArchetype,
  Position,
  TrigramStance,
} from "@/types";
import { STANCE_REACH_MODIFIERS } from "@/types/physics";
import { getBalanceState } from "@/utils/player3DHelpers";
import { calculateBodyRadius } from "@/utils/skeletonScaling";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const AI_DECISION_THRESHOLD_MS = 10; // Threshold for slow decision warnings
const WARNING_THROTTLE_MS = 5000; // Throttle performance warnings to every 5 seconds
const AI_RETRY_DELAY_MS = 100; // A busy animation must not consume a selected strike
const AI_STRIKE_ACTIONS = new Set(["attack", "counter", "technique", "combo"]);
/**
 * Preferred center-to-center distance from opponent when closing to strike (meters).
 * Verified against CombatSystem.resolveAttack at animation peak: at 1.0m center-to-center
 * all 8 trigram stances have 5-7 of their 6-7 techniques landing cleanly once defender
 * body radius (~0.22-0.27m) is subtracted.
 */
const AI_STRIKE_DISTANCE_METERS = 1.0;
/** Radius of the ring Hacker circles on while observing the opponent (never clinch range). */
const OBSERVATION_RING_METERS = 1.3;
const HACKER_OBSERVATION_DURATION_MS = 10000;
const BASIC_JAB_KI_COST = 5;
const BASIC_JAB_STAMINA_COST = 8;
const DEFAULT_DEFENDER_BODY_RADIUS_METERS = 0.23;

/**
 * Technique range system (physics-first: meters)
 * All distances and ranges are in meters - no pixel conversions for game logic
 *
 * Each technique has a reachConfig with baseExtension multiplier
 * Applied to archetype's limb length: reach = (limbLength/100) × baseExtension × stanceModifier
 *
 * @korean 기술 범위 시스템 (물리 우선: 미터)
 */

/**
 * Get viable techniques based on distance, stance, and stamina
 *
 * Filters techniques that:
 * - Match current stance
 * - Are within effective range of opponent
 * - Have sufficient stamina to execute
 * - Applies selection bias against recently used techniques (avoid >70% repetition)
 *
 * @korean 거리, 자세, 체력에 따른 실행 가능한 기술 선택
 *
 * @param distance - Distance to opponent in meters (physics-first)
 * @param stance - Current trigram stance
 * @param stamina - Available stamina
 * @param archetype - Player archetype for specialized techniques
 * @param recentTechniques - Array of recently used technique IDs (for variation)
 * @returns Array of viable techniques sorted by effectiveness with variation bias
 */
/**
 * Compute physical reach (in meters, measured from attacker center to striking limb)
 * using the exact same calculator and reachConfig as CombatSystem.resolveAttack.
 */
function getTechniqueMaxEffectiveReach(
  physicalAttributes: ReturnType<typeof getArchetypePhysicalAttributes>,
  tech: KoreanTechnique,
  stance: TrigramStance,
): number {
  if (tech.animationType) {
    return physicalReachCalculator.calculateMaxReach(
      physicalAttributes,
      tech.animationType,
      stance,
      tech.reachConfig,
    );
  }

  const limbLength =
    tech.reachConfig?.bodyPart === "leg"
      ? physicalAttributes.legLength
      : physicalAttributes.armLength;
  const bodyPivot =
    tech.reachConfig?.bodyPart === "leg"
      ? 0.25
      : physicalAttributes.shoulderWidth / 2 / 100 + 0.1;
  const baseExtension = tech.reachConfig?.baseExtension ?? 1;

  return (
    (limbLength / 100 + bodyPivot) *
    baseExtension *
    STANCE_REACH_MODIFIERS[stance]
  );
}

/**
 * Check whether a technique can actually land at the given center-to-center distance
 * from the given stance with sufficient ki/stamina. Mirrors CombatSystem.resolveAttack:
 * Math.max(0, centerDistance - defenderBodyRadius) <= effectiveReach.
 */
function isTechniqueLandableAtDistance(
  tech: KoreanTechnique,
  physicalAttributes: ReturnType<typeof getArchetypePhysicalAttributes>,
  stance: TrigramStance,
  distance: number,
  stamina: number,
  ki: number,
  defenderBodyRadius: number,
): boolean {
  if (tech.stance !== stance) return false;
  if (ki < (tech.kiCost ?? 0) || stamina < (tech.staminaCost ?? 0)) return false;
  const maxReach = getTechniqueMaxEffectiveReach(
    physicalAttributes,
    tech,
    stance,
  );
  const strikingDistance = Math.max(0, distance - defenderBodyRadius);
  return strikingDistance <= maxReach;
}

/**
 * Compute an approach target on the player's side of the opponent at a center-to-center
 * strike distance (~1.05m) so AI closes into landable range instead of wandering or idling.
 */
function computeStrikeApproachTarget(
  playerPosition: Position,
  opponentPosition: Position,
  arenaBounds: CombatContext["arenaBounds"],
  targetDistance: number = AI_STRIKE_DISTANCE_METERS,
): Position {
  const dx = playerPosition.x - opponentPosition.x;
  const dy = playerPosition.y - opponentPosition.y;
  const len = Math.hypot(dx, dy);
  const ux = len > 1e-4 ? dx / len : 1;
  const uy = len > 1e-4 ? dy / len : 0;
  // Small lateral angle variation keeps approach direct and inside strike range.
  const angle = (Math.random() - 0.5) * 0.45;
  const dirX = ux * Math.cos(angle) - uy * Math.sin(angle);
  const dirY = ux * Math.sin(angle) + uy * Math.cos(angle);

  const halfWidth = Math.max(0.5, (arenaBounds?.worldWidthMeters ?? 10) / 2 - 0.4);
  const halfDepth = Math.max(0.5, (arenaBounds?.worldDepthMeters ?? 7.5) / 2 - 0.4);
  const rawX = opponentPosition.x + dirX * targetDistance;
  const rawY = opponentPosition.y + dirY * targetDistance;

  return {
    x: Math.max(-halfWidth, Math.min(halfWidth, rawX)),
    y: Math.max(-halfDepth, Math.min(halfDepth, rawY)),
  };
}

/**
 * Compute a retreat step target away from the opponent (along the direction
 * from the human opponent to the AI, so moveAIPlayer steps back, never toward
 * or through the human).
 */
function computeRetreatTarget(
  aiPosition: Position,
  opponentPosition: Position,
  arenaBounds: CombatContext["arenaBounds"],
  retreatDistanceMeters = 1.5,
): Position {
  const dx = aiPosition.x - opponentPosition.x;
  const dy = aiPosition.y - opponentPosition.y;
  const len = Math.hypot(dx, dy);
  const ux = len > 1e-4 ? dx / len : 1;
  const uy = len > 1e-4 ? dy / len : 0;

  const halfWidth = Math.max(0.5, (arenaBounds?.worldWidthMeters ?? 10) / 2 - 0.5);
  const halfDepth = Math.max(0.5, (arenaBounds?.worldDepthMeters ?? 7.5) / 2 - 0.5);

  return {
    x: Math.max(
      -halfWidth,
      Math.min(halfWidth, aiPosition.x + ux * retreatDistanceMeters),
    ),
    y: Math.max(
      -halfDepth,
      Math.min(halfDepth, aiPosition.y + uy * retreatDistanceMeters),
    ),
  };
}

/**
 * Compute an observation position on a safe ring (~1.3m center-to-center) around
 * the opponent, stepping tangentially from player's current bearing so Hacker
 * actually circles instead of standing on stale coordinates or walking onto opponent.
 */
function computeObservationOrbitTarget(
  playerPosition: Position,
  opponentPosition: Position,
  arenaBounds: CombatContext["arenaBounds"],
  orbitDir: 1 | -1 = 1,
): Position {
  const baseAngle = Math.atan2(
    playerPosition.y - opponentPosition.y,
    playerPosition.x - opponentPosition.x,
  );
  const step = orbitDir * (0.3 + Math.random() * 0.15);
  const angle = baseAngle + step;

  const halfWidth = Math.max(0.5, (arenaBounds?.worldWidthMeters ?? 10) / 2 - 0.5);
  const halfDepth = Math.max(0.5, (arenaBounds?.worldDepthMeters ?? 7.5) / 2 - 0.5);
  const rawX = opponentPosition.x + Math.cos(angle) * OBSERVATION_RING_METERS;
  const rawY = opponentPosition.y + Math.sin(angle) * OBSERVATION_RING_METERS;

  return {
    x: Math.max(-halfWidth, Math.min(halfWidth, rawX)),
    y: Math.max(-halfDepth, Math.min(halfDepth, rawY)),
  };
}

/**
 * Low-cost basic jab usable in the player's current stance when ki/stamina are
 * too low for named trigram techniques. Uses standard punch reach so it passes
 * the exact same landable check as other techniques.
 */
function createBasicJabForStance(stance: TrigramStance): KoreanTechnique {
  return {
    id: `basic_jab_${stance}`,
    name: { korean: "기본 잽", english: "Basic Jab", romanized: "gibon jeb" },
    koreanName: "기본 잽",
    englishName: "Basic Jab",
    romanized: "gibon jeb",
    description: {
      korean: "기본 펀치 공격",
      english: "Basic punch attack",
    },
    stance,
    type: "attack" as const,
    damageType: "physical" as const,
    damage: 12,
    kiCost: BASIC_JAB_KI_COST,
    staminaCost: BASIC_JAB_STAMINA_COST,
    accuracy: 0.85,
    reachConfig: {
      bodyPart: "arm" as const,
      techniqueType: "punch" as const,
      baseExtension: 0.95,
    },
    executionTime: 350,
    recoveryTime: 250,
    critChance: 0.05,
    critMultiplier: 1.5,
    animationType: AnimationType.JAB,
  };
}

function getViableTechniques(
  distance: number,
  stance: TrigramStance,
  stamina: number,
  archetype: PlayerState["archetype"],
  recentTechniques: string[] = [],
  ki: number = Number.POSITIVE_INFINITY,
  defenderBodyRadius: number = DEFAULT_DEFENDER_BODY_RADIUS_METERS,
): readonly KoreanTechnique[] {
  const stanceTechniques = [
    ...KoreanTechniquesSystem.getAllAvailableTechniques(stance, archetype),
    ...getArchetypeTechniques(archetype, stance).filter((tech) => tech.stance === stance),
  ];

  if (stanceTechniques.length === 0) {
    return [];
  }

  const physicalAttributes = getArchetypePhysicalAttributes(archetype);

  const viableTechniques = stanceTechniques.filter((tech) =>
    isTechniqueLandableAtDistance(
      tech,
      physicalAttributes,
      stance,
      distance,
      stamina,
      ki,
      defenderBodyRadius,
    ),
  );

  const recentUseCounts = new Map<string, number>();
  for (const tech of viableTechniques) {
    recentUseCounts.set(
      tech.id,
      recentTechniques.filter((id) => id === tech.id).length,
    );
  }

  return viableTechniques.sort((a, b) => {
    const baseEffectivenessA = (a.damage ?? 0) * (a.accuracy ?? 0.8);
    const baseEffectivenessB = (b.damage ?? 0) * (b.accuracy ?? 0.8);

    const recentUsesA = recentUseCounts.get(a.id) ?? 0;
    const recentUsesB = recentUseCounts.get(b.id) ?? 0;

    const penaltyA = Math.min(0.6, recentUsesA * 0.2);
    const penaltyB = Math.min(0.6, recentUsesB * 0.2);

    const finalEffectivenessA = baseEffectivenessA * (1 - penaltyA);
    const finalEffectivenessB = baseEffectivenessB * (1 - penaltyB);

    return finalEffectivenessB - finalEffectivenessA;
  });
}

/**
 * Select optimal vital point for attack based on stance compatibility and archetype priority
 *
 * Prioritizes vital points by:
 * 1. Archetype vital target priority (health/pain/consciousness/balanced)
 * 2. Stance compatibility (must be in effectiveStances array)
 * 3. Base damage threshold (>25 damage preferred)
 * 4. Targeting difficulty vs AI skill level
 *
 * @korean 자세 효과 및 원형 우선순위에 따른 최적 급소 선택
 *
 * @param stance - Current trigram stance
 * @param difficultyLevel - AI difficulty level (0.0-1.0)
 * @param archetype - Player archetype for priority targeting
 * @returns Vital point ID or null if no suitable target
 */
function selectOptimalVitalPoint(
  stance: TrigramStance,
  difficultyLevel: number,
  archetype: PlayerState["archetype"],
): string | null {
  if (KOREAN_VITAL_POINTS.length === 0) {
    return null;
  }

  const behavior = getArchetypeBehavior(archetype);

  const effectivePoints = KOREAN_VITAL_POINTS.filter((point) =>
    point.effectiveStances?.includes(stance),
  );

  if (effectivePoints.length === 0) {
    const fallbackPoint =
      KOREAN_VITAL_POINTS[
        Math.floor(Math.random() * KOREAN_VITAL_POINTS.length)
      ];
    return fallbackPoint?.id ?? null;
  }

  const HIGH_DAMAGE_THRESHOLD = 25;

  const highDamagePoints = effectivePoints.filter(
    (point) => (point.baseDamage ?? 0) > HIGH_DAMAGE_THRESHOLD,
  );

  const targetPoints =
    highDamagePoints.length > 0 ? highDamagePoints : effectivePoints;

  const sortedPoints = [...targetPoints].sort((a, b) => {
    const baseSuitabilityA =
      (a.baseDamage ?? 0) *
      (1 - Math.abs(difficultyLevel - a.targetingDifficulty));
    const baseSuitabilityB =
      (b.baseDamage ?? 0) *
      (1 - Math.abs(difficultyLevel - b.targetingDifficulty));

    const priorityMultiplierA = getVitalPointPriorityScore(
      a,
      behavior.vitalTargetPriority,
    );
    const priorityMultiplierB = getVitalPointPriorityScore(
      b,
      behavior.vitalTargetPriority,
    );

    const finalSuitabilityA = baseSuitabilityA * priorityMultiplierA;
    const finalSuitabilityB = baseSuitabilityB * priorityMultiplierB;

    return finalSuitabilityB - finalSuitabilityA;
  });

  return sortedPoints[0]?.id ?? null;
}

/**
 * Calculate priority score for vital point based on archetype targeting preference
 *
 * @korean 원형 타격 우선순위 점수 계산
 *
 * @param vitalPoint - Vital point to score
 * @param priority - Archetype vital target priority
 * @returns Priority multiplier (1.0 = neutral, >1.0 = preferred, <1.0 = deprioritized)
 */
function getVitalPointPriorityScore(
  vitalPoint: (typeof KOREAN_VITAL_POINTS)[0],
  priority: import("@/systems/ai/AIPersonality").VitalTargetPriority,
): number {
  const effects = vitalPoint.effects ?? [];

  switch (priority) {
    case "health":
      return (vitalPoint.baseDamage ?? 0) > 30 ? 1.5 : 1.0;

    case "pain":
      const hasPainEffect = effects.some(
        (e) =>
          String(e).toLowerCase().includes("pain") ||
          String(e).toLowerCase().includes("disorientation"),
      );
      return hasPainEffect ? 1.5 : 1.0;

    case "consciousness":
      const hasConsciousnessEffect = effects.some(
        (e) =>
          String(e).toLowerCase().includes("unconscious") ||
          String(e).toLowerCase().includes("stun") ||
          String(e).toLowerCase().includes("breathless"),
      );
      return hasConsciousnessEffect ? 1.5 : 1.0;

    case "balanced":
    default:
      return 1.0;
  }
}

/**
 * Check if a technique is a signature move for the given archetype
 *
 * Signature techniques are identified by:
 * - Damage type and attack type matching archetype preferences
 * - Ki/Stamina costs indicating advanced techniques
 * - Specific technique characteristics (e.g., nerve strikes for Amsalja)
 *
 * @korean 원형 대표 기술 확인
 *
 * @param technique - Technique to check
 * @param archetype - Player archetype
 * @returns True if technique is signature for the archetype
 */
function isSignatureTechnique(
  technique: KoreanTechnique,
  archetype: PlayerState["archetype"],
): boolean {
  if (technique.id === getSignatureMove(archetype)) return true;
  const damageType = technique.damageType;
  const attackType = technique.type;
  const isAdvanced =
    (technique.kiCost ?? 0) >= 10 || (technique.staminaCost ?? 0) >= 15;

  switch (archetype) {
    case PlayerArchetype.MUSA:
      return (
        damageType === DamageType.JOINT ||
        damageType === DamageType.CRUSHING ||
        (damageType === DamageType.BLUNT && isAdvanced)
      );

    case PlayerArchetype.AMSALJA:
      return (
        damageType === DamageType.NERVE ||
        damageType === DamageType.PRESSURE ||
        attackType === CombatAttackType.NERVE_STRIKE ||
        attackType === CombatAttackType.PRESSURE_POINT
      );

    case PlayerArchetype.HACKER:
      return (
        damageType === DamageType.INTERNAL ||
        damageType === DamageType.NERVE ||
        (isAdvanced && (technique.accuracy ?? 0) >= 0.8) // High accuracy represents calculation
      );

    case PlayerArchetype.JEONGBO_YOWON:
      return (
        damageType === DamageType.PRESSURE ||
        damageType === DamageType.JOINT ||
        attackType === CombatAttackType.GRAPPLE
      );

    case PlayerArchetype.JOJIK_POKRYEOKBAE:
      return (
        (technique.damage ?? 0) >= 30 || // High raw damage
        damageType === DamageType.SLASHING || // Brutal cutting
        damageType === DamageType.PIERCING // Dirty stabbing techniques
      );

    default:
      return false;
  }
}

/**
 * Update technique usage frequency and rotation queue
 *
 * Tracks technique usage for diversity enforcement:
 * 1. Updates usage frequency counter
 * 2. Adds to recent techniques queue (last 5)
 * 3. Marks as used in current match
 * 4. Resets "all used" when all 4 archetype techniques completed
 *
 * @korean 기술 사용 빈도 및 순환 큐 업데이트
 *
 * @param techniqueId - ID of technique just used
 * @param rotationQueue - Technique rotation tracking object
 * @param archetypeTechniqueIds - All technique IDs for this archetype (for reset detection)
 */
function updateTechniqueRotation(
  techniqueId: string,
  rotationQueue: TechniqueRotationQueue,
  archetypeTechniqueIds: Set<string>,
): void {
  const current = rotationQueue.frequency.get(techniqueId) ?? 0;
  rotationQueue.frequency.set(techniqueId, current + 1);

  rotationQueue.totalAttacks++;

  rotationQueue.used.push(techniqueId);
  if (rotationQueue.used.length > 5) {
    rotationQueue.used.shift(); // Keep only last 5
  }

  rotationQueue.allUsed.add(techniqueId);

  let allTechniquesUsed = true;
  for (const techId of archetypeTechniqueIds) {
    if (!rotationQueue.allUsed.has(techId)) {
      allTechniquesUsed = false;
      break;
    }
  }

  if (allTechniquesUsed) {
    rotationQueue.allUsed.clear();
    rotationQueue.frequency.clear();
    rotationQueue.totalAttacks = 0;
  }
}

/**
 * Check if technique is overused (exceeds 40% threshold)
 *
 * Enforces variety by identifying techniques that have been
 * used more than 40% of total attacks.
 *
 * @korean 기술 과다 사용 확인 (40% 임계값)
 *
 * @param techniqueId - Technique ID to check
 * @param rotationQueue - Technique rotation tracking object
 * @returns True if technique exceeds 40% usage threshold
 */
function isOverused(
  techniqueId: string,
  rotationQueue: TechniqueRotationQueue,
): boolean {
  if (rotationQueue.totalAttacks === 0) {
    return false;
  }

  const uses = rotationQueue.frequency.get(techniqueId) ?? 0;
  const percentage = uses / rotationQueue.totalAttacks;
  return percentage > 0.4; // >40% threshold
}

/**
 * Select technique with rotation bias for diversity
 *
 * Prioritizes techniques in this order:
 * 1. Never used in this match (highest priority)
 * 2. Not used in last 5 techniques (avoid repetition)
 * 3. Any viable technique (fallback)
 *
 * Within each priority tier, selects by effectiveness (damage × accuracy).
 *
 * @korean 다양성을 위한 순환 편향 기술 선택
 *
 * @param viableTechniques - Techniques that are viable (range, stamina, stance)
 * @param rotationQueue - Technique rotation tracking object
 * @returns Best technique with rotation bias applied
 */
function selectTechniqueWithRotation(
  viableTechniques: readonly KoreanTechnique[],
  rotationQueue: TechniqueRotationQueue,
): KoreanTechnique | undefined {
  if (viableTechniques.length === 0) {
    return undefined;
  }

  const balancedTechniques = viableTechniques.filter(
    (t) => !isOverused(t.id, rotationQueue),
  );

  const candidates =
    balancedTechniques.length > 0 ? balancedTechniques : viableTechniques;

  const neverUsed = candidates.filter((t) => !rotationQueue.allUsed.has(t.id));

  if (neverUsed.length > 0) {
    return [...neverUsed].sort((a, b) => {
      const effA = (a.damage ?? 0) * (a.accuracy ?? 0.8);
      const effB = (b.damage ?? 0) * (b.accuracy ?? 0.8);
      return effB - effA;
    })[0];
  }

  const unusedRecently = candidates.filter(
    (t) => !rotationQueue.used.includes(t.id),
  );

  if (unusedRecently.length > 0) {
    return [...unusedRecently].sort((a, b) => {
      const effA = (a.damage ?? 0) * (a.accuracy ?? 0.8);
      const effB = (b.damage ?? 0) * (b.accuracy ?? 0.8);
      return effB - effA;
    })[0];
  }

  return [...candidates].sort((a, b) => {
    const effA = (a.damage ?? 0) * (a.accuracy ?? 0.8);
    const effB = (b.damage ?? 0) * (b.accuracy ?? 0.8);
    return effB - effA;
  })[0];
}

/**
 * Filter techniques by cooldown availability
 *
 * Returns only techniques that are off cooldown and ready to use.
 * If all techniques are on cooldown, returns empty array.
 *
 * @korean 재사용 대기시간별 기술 필터링
 *
 * @param techniques - Techniques to filter
 * @param cooldownMap - Map of technique ID to last use timestamp
 * @returns Techniques that are off cooldown
 */
function filterByCooldown(
  techniques: readonly KoreanTechnique[],
  cooldownMap: TechniqueCooldownMap,
): readonly KoreanTechnique[] {
  const now = Date.now();

  return techniques.filter((t) => {
    const lastUsed = cooldownMap.get(t.id);
    if (lastUsed === undefined) return true;
    const cooldown = (t.recoveryTime ?? 0) + (t.executionTime ?? 0);
    return now - lastUsed >= cooldown;
  });
}

/**
 * Get all techniques for an archetype (for cross-stance usage)
 *
 * Returns all 4 techniques available to the archetype,
 * regardless of stance requirements.
 *
 * @korean 원형의 모든 기술 가져오기 (교차 자세 사용)
 *
 * @param archetype - Player archetype
 * @returns All techniques for the archetype
 */
function getArchetypeTechniques(
  archetype: PlayerState["archetype"],
  stance: TrigramStance,
): readonly KoreanTechnique[] {
  return getTechniquesForArchetype(archetype).map((technique) =>
    convertTechniqueToKorean(technique, stance),
  );
}

function getAllArchetypeTechniques(
  archetype: PlayerState["archetype"],
  stance: TrigramStance = TrigramStance.GEON,
): readonly KoreanTechnique[] {
  return [
    ...getArchetypeTechniques(archetype, stance),
    ...KoreanTechniquesSystem.getTechniquesByArchetype(archetype),
  ];
}

/**
 * Apply cross-stance damage modifier to technique
 *
 * Creates a modified copy of the technique with 80% damage for cross-stance usage.
 * This prevents mutation of the original technique object.
 *
 * **Design Rationale for 80% Effectiveness:**
 * Cross-stance techniques are performed from a non-optimal stance, reducing
 * power generation and body mechanics efficiency. The 80% modifier reflects:
 * - Suboptimal weight transfer and leverage
 * - Reduced muscle engagement from non-ideal positioning
 * - Decreased stability and balance during execution
 *
 * This is consistent with Korean martial arts philosophy where proper stance
 * (자세) is fundamental to technique effectiveness. Other properties like
 * accuracy and execution time remain unchanged as the technique mechanics
 * themselves are unchanged, only the power generation is affected.
 *
 * @korean 교차 자세 피해 배율 적용 (80% 효과)
 *
 * @param technique - Original technique
 * @param isCrossStance - Whether technique is from different stance
 * @returns Modified technique with 80% damage if cross-stance, original otherwise
 */
function applyCrossStanceDamageModifier(
  technique: KoreanTechnique,
  isCrossStance: boolean,
): KoreanTechnique {
  if (!isCrossStance || !technique.damage) {
    return technique;
  }

  return {
    ...technique,
    damage: Math.floor(technique.damage * 0.8),
  };
}

/**
 * Helper to select technique for AI action with rotation and cooldown awareness
 *
 * Enhanced technique selection with:
 * - Technique rotation queue for diversity (prevents >70% repetition → targets <40%)
 * - Cooldown-aware filtering (prioritizes ready techniques)
 * - Cross-stance fallback (uses other techniques at 80% effectiveness)
 * - Archetype signature bias (maintains 40%+ signature technique usage)
 *
 * @korean 순환 및 재사용 대기시간을 고려한 기술 선택
 *
 * @param isSpecialTechnique - Whether to filter for high-cost special techniques
 * @param context - Current combat context
 * @param player - AI player state
 * @param adaptiveDifficulty - Adaptive difficulty system
 * @param rotationQueue - Technique rotation tracking object
 * @param cooldownMap - Technique cooldown tracking map
 * @returns Selected technique, vital point, action type, and cross-stance flag
 */
function selectTechniqueForAction(
  isSpecialTechnique: boolean,
  context: CombatContext,
  player: PlayerState,
  adaptiveDifficulty: AdaptiveDifficulty,
  rotationQueue: TechniqueRotationQueue,
  cooldownMap: TechniqueCooldownMap,
  defenderBodyRadius: number = DEFAULT_DEFENDER_BODY_RADIUS_METERS,
): {
  technique?: KoreanTechnique;
  vitalPoint?: string;
  actionType: string;
  isCrossStance?: boolean;
} {
  if (shouldExecuteSignatureMove(player.archetype, context)) {
    const signatureMoveId = getSignatureMove(player.archetype);
    const allTechniques = getAllArchetypeTechniques(player.archetype, player.currentStance);
    const signatureTechnique = allTechniques.find(
      (t) => t.id === signatureMoveId,
    );

    if (signatureTechnique) {
      const now = Date.now();
      const lastUsed = cooldownMap.get(signatureMoveId);

      const techniqueCooldown =
        (signatureTechnique.recoveryTime ?? 0) +
        (signatureTechnique.executionTime ?? 0);
      const cooldownRemaining = lastUsed === undefined ? 0 : Math.max(
        0, techniqueCooldown - (now - lastUsed),
      );

      const signatureStance = signatureTechnique.stance;
      if (
        cooldownRemaining === 0 &&
        player.stamina >= signatureTechnique.staminaCost &&
        player.ki >= signatureTechnique.kiCost &&
        Math.max(0, context.distanceToOpponent - defenderBodyRadius) <=
          getTechniqueMaxEffectiveReach(
            getArchetypePhysicalAttributes(player.archetype),
            signatureTechnique,
            signatureStance,
          )
      ) {
        const difficultyLevel = adaptiveDifficulty.calculatePlayerSkill();
        const vitalPoint =
          selectOptimalVitalPoint(
            player.currentStance,
            difficultyLevel,
            player.archetype,
          ) ?? undefined;

        return {
          technique: signatureTechnique,
          vitalPoint,
          actionType: "technique",
          isCrossStance: signatureTechnique.stance !== player.currentStance,
        };
      }
    }
  }

  const viableTechniques = getViableTechniques(
    context.distanceToOpponent,
    player.currentStance,
    player.stamina,
    player.archetype,
    rotationQueue.used, // Pass recent techniques for penalty
    player.ki,
    defenderBodyRadius,
  );

  const readyTechniques = filterByCooldown(viableTechniques, cooldownMap);

  let candidates =
    readyTechniques.length > 0 ? readyTechniques : viableTechniques;

  if (isSpecialTechnique) {
    const specialCandidates = candidates.filter(
      (tech) => tech.kiCost >= 10 || tech.staminaCost >= 15,
    );
    candidates = specialCandidates.length > 0 ? specialCandidates : candidates;
  }

  // Counter-window preference: while the opponent's limb-exposure window is
  // open, prefer techniques from the window's recommended counters. The
  // candidate pool is already viability-filtered (distance, resources,
  // cooldown), so this only biases selection among landable techniques —
  // previously the COUNTER action picked generically and the window's
  // recommendations were never acted on.
  const recommendedCounters = context.counterOpportunity?.recommendedCounters;
  if (recommendedCounters && recommendedCounters.length > 0) {
    const counterCandidates = candidates.filter((tech) =>
      recommendedCounters.includes(tech.id),
    );
    if (counterCandidates.length > 0) {
      candidates = counterCandidates;
    }
  }

  let isCrossStance = false;
  if (candidates.length === 0) {
    const allTechniques = getAllArchetypeTechniques(player.archetype, player.currentStance);
    const crossStanceTechniques = allTechniques.filter(
      (t) =>
        t.stance !== player.currentStance &&
        isTechniqueLandableAtDistance(
          t,
          getArchetypePhysicalAttributes(player.archetype),
          t.stance, // stance AI switches into via onStanceChange before impact
          context.distanceToOpponent,
          player.stamina,
          player.ki,
          defenderBodyRadius,
        ) &&
        !isOverused(t.id, rotationQueue), // Apply rotation diversity to cross-stance
    );

    const readyCrossStance = filterByCooldown(
      crossStanceTechniques,
      cooldownMap,
    );
    candidates =
      readyCrossStance.length > 0 ? readyCrossStance : crossStanceTechniques;
    isCrossStance = candidates.length > 0;
  }

  if (candidates.length > 0) {
    const signatureTechniques = candidates.filter((tech) =>
      isSignatureTechnique(tech, player.archetype),
    );

    const useSignature = signatureTechniques.length > 0 && Math.random() < 0.6;

    const selectedCandidates = useSignature ? signatureTechniques : candidates;
    const technique = selectTechniqueWithRotation(
      selectedCandidates,
      rotationQueue,
    );

    if (technique) {
      const difficultyLevel = adaptiveDifficulty.calculatePlayerSkill();
      const vitalPoint =
        selectOptimalVitalPoint(
          player.currentStance,
          difficultyLevel,
          player.archetype,
        ) ?? undefined;

      const finalTechnique = applyCrossStanceDamageModifier(
        technique,
        isCrossStance,
      );

      return {
        technique: finalTechnique,
        vitalPoint,
        actionType: isSpecialTechnique ? "technique" : "attack",
        isCrossStance,
      };
    }
  }

  return { actionType: "approach" };
}

/**
 * Determine if AI should switch stance laterality based on personality and tactical situation.
 *
 * Strategic laterality decisions in Korean martial arts:
 * - **Aggressive personality**: Prefers matched stances (same laterality) for offensive advantage
 *   Matched stances expose centerlines, creating attack opportunities
 * - **Defensive personality**: Prefers mismatched stances (opposite laterality) for protection
 *   Mismatched stances naturally guard centerlines with lead hand
 * - **Health-based modifier**: Low health increases defensive preference
 *
 * @param aiLaterality - AI's current stance laterality
 * @param opponentLaterality - Opponent's stance laterality
 * @param personality - AI personality archetype
 * @param aiHealth - AI's current health (0-100)
 * @param lastSwitchTime - Timestamp of last laterality switch
 * @param currentTime - Current timestamp for cooldown check
 * @returns true if AI should switch laterality, false otherwise
 *
 * @korean AI 측면성 전환 결정
 */
function shouldAISwitchLaterality(
  aiLaterality: "left" | "right",
  opponentLaterality: "left" | "right",
  personality: AIPersonality,
  aiHealth: number,
  lastSwitchTime: number,
  currentTime: number,
): boolean {
  const LATERALITY_COOLDOWN = 3000;
  if (currentTime - lastSwitchTime < LATERALITY_COOLDOWN) {
    return false;
  }

  const isMatched = aiLaterality === opponentLaterality;

  const aggressionFactor = personality.aggressionLevel;
  const defenseFactor = personality.defensePreference;

  const healthFactor = aiHealth / 100;
  const effectiveAggression = aggressionFactor * Math.max(0.3, healthFactor);
  const effectiveDefense = defenseFactor * (1.2 - healthFactor * 0.2);

  if (effectiveAggression > 0.6 && !isMatched) {
    return Math.random() < 0.3; // 30% chance to switch to matched
  }

  if (effectiveDefense > 0.6 && isMatched) {
    return Math.random() < 0.25; // 25% chance to switch to mismatched
  }

  if (aiHealth < 30 && isMatched) {
    return Math.random() < 0.4; // 40% chance when critically low health
  }

  return false;
}

/**
 * AI state management
 */
interface AIState {
  nextAction: number;
  targetPosition: Position;
  lastActionType: string;
  consecutiveAttacks: number;
  actionCooldown: number;
  aggressionLevel: number;
  selectedTechnique?: KoreanTechnique;
  targetVitalPoint?: string;
  recentTechniques: string[]; // Track last 5 techniques for variation
}

/**
 * Technique rotation queue for enforcing variety
 *
 * Tracks technique usage to prevent repetitive patterns:
 * - Last 5 techniques used (for immediate variation)
 * - All techniques used in current match (for full arsenal tracking)
 * - Usage frequency per technique (for 40% threshold enforcement)
 * - Total attacks counter (for percentage calculation)
 *
 * @korean 기술 순환 큐 (다양성 강화)
 */
interface TechniqueRotationQueue {
  used: string[]; // Last 5 technique IDs (FIFO)
  allUsed: Set<string>; // All techniques used this match
  frequency: Map<string, number>; // Usage count per technique ID
  totalAttacks: number; // Total attack count for percentage calculation
}

/**
 * Technique cooldown tracking
 *
 * Maps technique ID to timestamp of last use
 * Used for cooldown-aware technique selection
 *
 * @korean 기술 재사용 대기시간 추적
 */
type TechniqueCooldownMap = Map<string, number>;

/**
 * AI combat hook configuration
 */
interface UseAICombatConfig {
  readonly player: PlayerState;
  readonly opponent: PlayerState;
  readonly personality: AIPersonality;
  readonly adaptiveDifficulty: AdaptiveDifficulty;
  readonly isPaused: boolean;
  readonly roundStarted: boolean;
  readonly roundEnded: boolean;
  readonly arenaBounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly scale?: number;
    readonly worldWidthMeters: number; // Arena width in meters for physics calculations
    readonly worldDepthMeters: number; // Arena depth in meters for physics calculations
  };
  /** Return false when an action could not start; void remains supported for legacy consumers. */
  readonly onExecuteAction: (
    action: string,
    targetPosition?: Position,
    selectedTechnique?: KoreanTechnique,
    targetVitalPoint?: string,
  ) => boolean | void;
  readonly onStanceChange?: (stance: TrigramStance) => boolean | void;
  readonly onLateralityChange?: () => void;
  readonly playerLaterality?: "left" | "right";
  readonly opponentLaterality?: "left" | "right";
}

/**
 * AI combat hook return type
 */
interface UseAICombatReturn {
  readonly aiState: AIState;
  readonly comboSystem: AIComboSystem;
  readonly decisionTree: AIDecisionTree;
  readonly adjustedPersonality: AIPersonality;
  readonly executeAIAction: (
    action: string,
    targetPosition?: Position,
    selectedTechnique?: KoreanTechnique,
    targetVitalPoint?: string,
  ) => boolean;
  readonly currentDifficultyParams: DifficultyParameters;
  readonly updateDifficultyTarget: (newParams: DifficultyParameters) => void;
}

/**
 * Custom hook for AI combat behavior
 */
export function useAICombat(config: UseAICombatConfig): UseAICombatReturn {
  const {
    player,
    opponent,
    personality,
    adaptiveDifficulty,
    isPaused,
    roundStarted,
    roundEnded,
    arenaBounds,
    onExecuteAction,
    onStanceChange,
    onLateralityChange,
    playerLaterality,
    opponentLaterality,
  } = config;

  const comboSystem = useMemo(() => new AIComboSystem(), []);
  const decisionTree = useMemo(() => new AIDecisionTree(), []);

  const adjustedPersonality = useMemo(
    () => adaptiveDifficulty.adjustAIPersonality(personality),
    [adaptiveDifficulty, personality],
  );

  const lastSkillLevelRef = useRef(0.5);
  useEffect(() => {
    const newSkillLevel = adaptiveDifficulty.calculatePlayerSkill();
    if (Math.abs(newSkillLevel - lastSkillLevelRef.current) > 0.01) {
      lastSkillLevelRef.current = newSkillLevel;
      decisionTree.setDifficultyLevel(newSkillLevel);
    }
  }, [adaptiveDifficulty, decisionTree]);

  const [currentParams, setCurrentParams] = useState<DifficultyParameters>(() =>
    adaptiveDifficulty.getDifficultyParameters(),
  );
  const [targetParams, setTargetParams] = useState<DifficultyParameters>(() =>
    adaptiveDifficulty.getDifficultyParameters(),
  );
  const startParamsRef = useRef<DifficultyParameters>(currentParams);
  const transitionStartTimeRef = useRef<number>(0);
  const transitionDurationMs = 10000; // 10 seconds for smooth transition

  const [aiState, setAiState] = useState<AIState>(() => {
    const now = Date.now();
    return {
      nextAction: now,
      targetPosition: player.position,
      lastActionType: "idle",
      consecutiveAttacks: 0,
      actionCooldown: 500,
      aggressionLevel: adjustedPersonality.aggressionLevel,
      selectedTechnique: undefined,
      targetVitalPoint: undefined,
      recentTechniques: [],
    };
  });

  const lastDecisionTimeRef = useRef(0);
  const [initialMatchTime] = useState(() => Date.now());
  const matchStartTimeRef = useRef(initialMatchTime);
  const previousDamageRef = useRef(0);
  const [initialActionTime] = useState(() => Date.now());
  const nextActionRef = useRef(initialActionTime);
  const lastWarningTimeRef = useRef(0);
  const lastLateralitySwitchRef = useRef(0); // Track last laterality switch for cooldown
  const aiStateRef = useRef(aiState);
  const latestRef = useRef({
    player, opponent, adaptiveDifficulty, adjustedPersonality, arenaBounds,
    onExecuteAction, onStanceChange, onLateralityChange, playerLaterality, opponentLaterality,
  });

  // The decision loop owns one interval for the active round. React renders (including
  // animation frames, health updates and inline callbacks) only refresh its inputs.
  useEffect(() => {
    latestRef.current = {
      player, opponent, adaptiveDifficulty, adjustedPersonality, arenaBounds,
      onExecuteAction, onStanceChange, onLateralityChange, playerLaterality, opponentLaterality,
    };
  }, [player, opponent, adaptiveDifficulty, adjustedPersonality, arenaBounds,
    onExecuteAction, onStanceChange, onLateralityChange, playerLaterality, opponentLaterality]);

  const techniqueRotationQueueRef = useRef<TechniqueRotationQueue>({
    used: [],
    allUsed: new Set(),
    frequency: new Map(),
    totalAttacks: 0,
  });

  const techniqueCooldownMapRef = useRef<TechniqueCooldownMap>(new Map());
  const observationOrbitDirRef = useRef<1 | -1>(1);

  const archetypeTechniqueIds = useMemo(() => {
    const allTechs = getAllArchetypeTechniques(player.archetype);
    return new Set(allTechs.map((t) => t.id));
  }, [player.archetype]);

  const [initialStanceFatigue] = useState(() => ({
    currentStance: player.currentStance,
    lastSwitchTime: Date.now(),
  }));
  const stanceFatigueRef = useRef(initialStanceFatigue);

  useEffect(() => {
    if (roundStarted) {
      const now = Date.now();
      matchStartTimeRef.current = now;
      nextActionRef.current = now;
      lastLateralitySwitchRef.current = 0;
      previousDamageRef.current = player.totalDamageReceived;
      decisionTree.reset();
      comboSystem.resetCombo();

      stanceFatigueRef.current = {
        currentStance: player.currentStance,
        lastSwitchTime: Date.now(),
      };

      techniqueRotationQueueRef.current = {
        used: [],
        allUsed: new Set(),
        frequency: new Map(),
        totalAttacks: 0,
      };

      techniqueCooldownMapRef.current.clear();
      const resetState: AIState = {
        nextAction: now, targetPosition: player.position, lastActionType: "idle",
        consecutiveAttacks: 0, actionCooldown: 500, aggressionLevel: adjustedPersonality.aggressionLevel,
        recentTechniques: [],
      };
      aiStateRef.current = resetState;
      setAiState(resetState);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundStarted, decisionTree, comboSystem]);

  useEffect(() => {
    if (!roundStarted || roundEnded || isPaused) {
      return;
    }

    if (player.currentStance !== stanceFatigueRef.current.currentStance) {
      stanceFatigueRef.current = {
        currentStance: player.currentStance,
        lastSwitchTime: Date.now(),
      };
    }
  }, [player.currentStance, roundStarted, roundEnded, isPaused]);

  useEffect(() => {
    if (isPaused || !roundStarted || roundEnded) {
      return;
    }

    let animationFrameId: number;
    let isComplete = false;

    const animate = () => {
      if (isComplete) return;

      const now = Date.now();
      const elapsed = now - transitionStartTimeRef.current;
      const progress = Math.min(1.0, elapsed / transitionDurationMs);

      if (progress < 1.0) {
        const interpolated = interpolateDifficultyParameters(
          startParamsRef.current,
          targetParams,
          progress,
        );
        setCurrentParams(interpolated);
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCurrentParams(targetParams);
        isComplete = true;
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isPaused, roundStarted, roundEnded, targetParams, transitionDurationMs]);

  useEffect(() => {
    decisionTree.setDifficultyParameters(currentParams);
  }, [decisionTree, currentParams]);

  /**
   * Execute AI action callback
   *
   * Passes technique and vital point directly to avoid React state async issues
   *
   * @korean AI 행동 실행 콜백
   */
  const executeAIAction = useCallback(
    (
      action: string,
      targetPosition?: Position,
      selectedTechnique?: KoreanTechnique,
      targetVitalPoint?: string,
    ) => {
      return latestRef.current.onExecuteAction(
        action, targetPosition, selectedTechnique, targetVitalPoint,
      ) !== false;
    },
    [],
  );

  /**
   * Update difficulty target parameters
   * Triggers smooth interpolation to new difficulty level
   *
   * @korean 난이도 목표 매개변수 업데이트
   */
  const updateDifficultyTarget = useCallback(
    (newParams: DifficultyParameters) => {
      startParamsRef.current = currentParams;
      transitionStartTimeRef.current = Date.now();
      setTargetParams(newParams);
    },
    [currentParams],
  );

  /**
   * Build combat context for decision-making.
   *
   * **Physics-first**: Positions are now in METERS, so distance is already in meters.
   * No scale conversion needed - direct physics-based calculations.
   *
   * @korean 전투 컨텍스트 구축
   */
  const buildCombatContext = useCallback((): CombatContext => {
    const { player, opponent, arenaBounds } = latestRef.current;
    const dx = player.position.x - opponent.position.x;
    const dy = player.position.y - opponent.position.y;
    const distanceInMeters = Math.sqrt(dx * dx + dy * dy);

    const recentDamageTaken = Math.max(
      0,
      player.totalDamageReceived - previousDamageRef.current,
    );
    previousDamageRef.current = player.totalDamageReceived;

    const opponentBalance = getBalanceState(opponent.balance);

    // Limb-exposure counter window from the opponent's in-flight technique
    // (tracked on PlayerState by useCombatActions). This was never populated
    // before, so DecisionTree's limb-exposure counter branch was dead in
    // live play despite being fully unit-tested with synthetic contexts.
    const opponentTechniqueElapsedMs =
      opponent.currentTechnique && opponent.currentTechniqueStartedAt
        ? Date.now() - opponent.currentTechniqueStartedAt
        : undefined;
    const counterOpportunity =
      opponent.currentTechnique && opponentTechniqueElapsedMs !== undefined
        ? calculateCounterOpportunity(
            opponent.currentTechnique,
            opponentTechniqueElapsedMs,
          )
        : undefined;

    return {
      playerPosition: player.position,
      opponentPosition: opponent.position,
      playerHealth: player.health,
      playerMaxHealth: player.maxHealth,
      playerKi: player.ki,
      playerMaxKi: player.maxKi,
      playerStamina: player.stamina,
      playerMaxStamina: player.maxStamina,
      opponentHealth: opponent.health,
      opponentMaxHealth: opponent.maxHealth,
      opponentStance: opponent.currentStance,
      playerStance: player.currentStance,
      distanceToOpponent: distanceInMeters, // Physics-first: distance in meters
      timeInMatch: Date.now() - matchStartTimeRef.current,
      isOpponentAttacking:
        opponent.combatState === "attacking" ||
        opponent.currentTechnique != null,
      counterOpportunity,
      recentDamageTaken,
      opponentBalance, // Added for kill mode detection
      opponentStamina: opponent.stamina, // Added for vulnerability exploitation (Issue #enhance-intelligence-operative-ai)
      opponentMaxStamina: opponent.maxStamina, // Added for vulnerability exploitation
      opponentKi: opponent.ki, // Added for vulnerability exploitation (Issue #enhance-intelligence-operative-ai)
      opponentMaxKi: opponent.maxKi, // Added for vulnerability exploitation
      stanceFatigue: {
        timeInStance: Date.now() - stanceFatigueRef.current.lastSwitchTime,
      },
      arenaBounds,
    };
  }, []);

  /**
   * AI decision loop (fixed memory leak - issue #2529466989)
   */
  useEffect(() => {
    if (isPaused || !roundStarted || roundEnded) {
      return;
    }

    const aiInterval = setInterval(() => {
      const now = Date.now();
      const {
        player, opponent, adaptiveDifficulty, adjustedPersonality, arenaBounds,
        onStanceChange, onLateralityChange, playerLaterality, opponentLaterality,
      } = latestRef.current;
      const aiState = aiStateRef.current;

      if (now < nextActionRef.current || player.health <= 0 ||
          player.isStunned || player.combatState === CombatState.STUNNED ||
          player.combatState === CombatState.GRAPPLED ||
          player.combatState === CombatState.GRAPPLING) {
        // Grappled: struggle handled by the screen grapple tick. Grappling:
        // the controller stands firm maintaining the hold until the tick
        // resolves it (grip decay / stamina / escape) — no free strikes,
        // stance swaps, or walking while holding the opponent.
        return;
      }

      const decisionStart = performance.now();

      const context = buildCombatContext();

      const decision = decisionTree.makeDecision(
        context,
        adjustedPersonality,
        comboSystem,
      );

      const decisionTime = performance.now() - decisionStart;
      if (decisionTime > AI_DECISION_THRESHOLD_MS) {
        const now = Date.now();
        if (now - lastWarningTimeRef.current > WARNING_THROTTLE_MS) {
          console.warn(
            `AI decisions running slow: ${decisionTime.toFixed(2)}ms`,
          );
          lastWarningTimeRef.current = now;
        }
      }
      lastDecisionTimeRef.current = decisionTime;

      const defenderBodyRadius = calculateBodyRadius(
        getArchetypePhysicalAttributes(opponent.archetype),
      );
      const physicalAttrs = getArchetypePhysicalAttributes(player.archetype);

      // Hacker observation phase: mirror DecisionTree's observation conditions so
      // reaction-cooldown WAIT ticks between observation decisions stay in observation
      // (circling on a safe ~1.3m ring, never walking onto the human or attacking).
      const isHackerObserving =
        adjustedPersonality.archetype === PlayerArchetype.HACKER &&
        context.timeInMatch < HACKER_OBSERVATION_DURATION_MS &&
        context.playerHealth / Math.max(1, context.playerMaxHealth) >=
          adjustedPersonality.tacticalRetreatThreshold &&
        context.opponentHealth / Math.max(1, context.opponentMaxHealth ?? context.playerMaxHealth) >=
          0.3 &&
        context.opponentBalance !== "VULNERABLE" &&
        context.opponentBalance !== "HELPLESS";

      let actionType: string;
      let newTargetPosition = aiState.targetPosition;
      let newConsecutiveAttacks = aiState.consecutiveAttacks;
      let selectedTechnique: KoreanTechnique | undefined;
      let targetVitalPoint: string | undefined;
      let stanceChangedThisTick = false;

      switch (decision.action) {
        case AIActionType.ATTACK:
        case AIActionType.TECHNIQUE:
          {
            const result = selectTechniqueForAction(
              decision.action === AIActionType.TECHNIQUE,
              context,
              player,
              adaptiveDifficulty,
              techniqueRotationQueueRef.current,
              techniqueCooldownMapRef.current,
              defenderBodyRadius,
            );
            selectedTechnique = result.technique;
            targetVitalPoint = decision.targetVitalPoint ?? result.vitalPoint;
            actionType = result.actionType;
          }
          break;

        case AIActionType.COMBO:
          if (!comboSystem.isComboActive()) {
            comboSystem.startCombo(player, opponent, adjustedPersonality);
          }

          if (
            comboSystem.shouldContinueCombo(
              player,
              opponent,
              adjustedPersonality,
            )
          ) {
            const technique = comboSystem.peekNextComboTechnique();
            if (technique && technique.stance === player.currentStance &&
              isTechniqueLandableAtDistance(
                technique, physicalAttrs, player.currentStance,
                context.distanceToOpponent, player.stamina, player.ki, defenderBodyRadius,
              )) {
              selectedTechnique = technique;
              actionType = "technique";
            } else {
              // Do not consume a combo step that cannot be performed from this stance/range.
              actionType = "approach";
            }
          } else {
            comboSystem.resetCombo();
            actionType = "idle";
          }
          break;

        case AIActionType.DEFEND:
          actionType = "defend";
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.COUNTER:
          {
            const result = selectTechniqueForAction(
              false, context, player, adaptiveDifficulty,
              techniqueRotationQueueRef.current, techniqueCooldownMapRef.current, defenderBodyRadius,
            );
            selectedTechnique = result.technique;
            targetVitalPoint = decision.targetVitalPoint ?? result.vitalPoint;
            actionType = selectedTechnique ? "counter" : "approach";
            newConsecutiveAttacks = 0;
          }
          break;

        case AIActionType.RETREAT:
          actionType = "retreat";
          // context.playerPosition is the AI's own position (player prop = AI),
          // context.opponentPosition is the human's position.
          newTargetPosition =
            decision.targetPosition ??
            computeRetreatTarget(
              context.playerPosition,
              context.opponentPosition,
              arenaBounds,
              1.5,
            );
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.APPROACH:
          actionType = "approach";
          newTargetPosition = decision.targetPosition ?? computeStrikeApproachTarget(
            context.playerPosition,
            context.opponentPosition,
            arenaBounds,
            AI_STRIKE_DISTANCE_METERS,
          );
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.CIRCLE:
          actionType = "circle";
          newTargetPosition =
            decision.targetPosition ??
            computeObservationOrbitTarget(
              context.playerPosition,
              context.opponentPosition,
              arenaBounds,
              observationOrbitDirRef.current,
            );
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.STANCE_CHANGE:
          if (
            decision.targetStance &&
            decision.targetStance !== player.currentStance &&
            onStanceChange
          ) {
            stanceChangedThisTick = onStanceChange(decision.targetStance) !== false;
          }
          // Stance switch tick: step toward striking range without playing an
          // attack animation on top of the stance-change transition. Strike next tick.
          actionType = "approach";
          newTargetPosition = computeStrikeApproachTarget(
            context.playerPosition,
            context.opponentPosition,
            arenaBounds,
            AI_STRIKE_DISTANCE_METERS,
          );
          selectedTechnique = undefined;
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.FEINT:
          actionType = "feint";
          newConsecutiveAttacks = 0;
          break;

        case AIActionType.WAIT:
        default:
          actionType = "idle";
          newConsecutiveAttacks = 0;
          break;
      }

      if (selectedTechnique && selectedTechnique.stance !== player.currentStance) {
        if (onStanceChange && !stanceChangedThisTick) {
          if (onStanceChange(selectedTechnique.stance) === false) {
            nextActionRef.current = now + AI_RETRY_DELAY_MS;
            return;
          }
          stanceChangedThisTick = true;
        }
        actionType = "approach";
        selectedTechnique = undefined;
        targetVitalPoint = undefined;
        newTargetPosition = computeStrikeApproachTarget(
          context.playerPosition, context.opponentPosition, arenaBounds, AI_STRIKE_DISTANCE_METERS,
        );
      }

      if (isHackerObserving) {
        selectedTechnique = undefined;
        targetVitalPoint = undefined;
        newConsecutiveAttacks = 0;
        if (context.distanceToOpponent > OBSERVATION_RING_METERS + 0.25) {
          actionType = "approach";
          newTargetPosition = computeStrikeApproachTarget(
            context.playerPosition,
            context.opponentPosition,
            arenaBounds,
            OBSERVATION_RING_METERS,
          );
        } else {
          actionType = "circle";
          newTargetPosition = computeObservationOrbitTarget(
            context.playerPosition,
            context.opponentPosition,
            arenaBounds,
            observationOrbitDirRef.current,
          );
        }
      } else {
        // Unified striking & approach engagement policy (current stance only so
        // both the played animation and CombatSystem.canExecuteTechnique match at peak).
        // - Strikes only techniques that actually land from this center-to-center
        //   distance using CombatSystem's reach (reachConfig + defender body radius)
        //   and ki/stamina requirements (plus a low-cost basic jab fallback).
        // - Converts reaction-delay WAIT/idle and circling-at-reach into strikes
        //   or closes the gap to ~1.0m where stance techniques land.
        const engagementActions = new Set([
          "idle",
          "circle",
          "approach",
          "attack",
          "technique",
        ]);

        const tacticalCircle = actionType === "circle" && aiState.lastActionType !== "circle" &&
          context.distanceToOpponent >= 0.9 && context.distanceToOpponent <= 1.6 &&
          (adjustedPersonality.archetype === PlayerArchetype.AMSALJA ||
            adjustedPersonality.archetype === PlayerArchetype.HACKER ||
            adjustedPersonality.archetype === PlayerArchetype.JEONGBO_YOWON ||
            adjustedPersonality.archetype === PlayerArchetype.JOJIK_POKRYEOKBAE);

        if (stanceChangedThisTick) {
          actionType = "approach";
          selectedTechnique = undefined;
          targetVitalPoint = undefined;
        } else if (tacticalCircle) {
          selectedTechnique = undefined;
          targetVitalPoint = undefined;
        } else if (engagementActions.has(actionType)) {
          const selectedIsLandableHere =
            actionType === "attack" || actionType === "technique"
              ? Boolean(
                  selectedTechnique &&
                    selectedTechnique.stance === player.currentStance &&
                    !player.isStunned &&
                    isTechniqueLandableAtDistance(
                      selectedTechnique,
                      physicalAttrs,
                      player.currentStance,
                      context.distanceToOpponent,
                      player.stamina,
                      player.ki,
                      defenderBodyRadius,
                    ),
                )
              : false;

          const viableInCurrentStance = player.isStunned
            ? []
            : [
                ...getViableTechniques(
                  context.distanceToOpponent,
                  player.currentStance,
                  player.stamina,
                  player.archetype,
                  aiState.recentTechniques,
                  player.ki,
                  defenderBodyRadius,
                ),
              ];

          const basicJab = createBasicJabForStance(player.currentStance);
          if (
            !player.isStunned &&
            isTechniqueLandableAtDistance(
              basicJab,
              physicalAttrs,
              player.currentStance,
              context.distanceToOpponent,
              player.stamina,
              player.ki,
              defenderBodyRadius,
            )
          ) {
            viableInCurrentStance.push(basicJab);
          }

          const stillClosing =
            actionType === "approach" &&
            context.distanceToOpponent > AI_STRIKE_DISTANCE_METERS + 0.18;

          if (selectedIsLandableHere && !stillClosing) {
            if (actionType === "approach" || actionType === "idle") {
              actionType = "attack";
            }
          } else if (viableInCurrentStance.length > 0 && !stillClosing) {
            selectedTechnique = viableInCurrentStance[0];
            actionType = actionType === "technique" ? "technique" : "attack";
          } else {
            actionType = "approach";
            selectedTechnique = undefined;
            targetVitalPoint = undefined;
            if (decision.action !== AIActionType.APPROACH || !decision.targetPosition) {
              newTargetPosition = computeStrikeApproachTarget(
                context.playerPosition, context.opponentPosition, arenaBounds,
                AI_STRIKE_DISTANCE_METERS,
              );
            }
          }
        }
      }

      if (!AI_STRIKE_ACTIONS.has(actionType) && !stanceChangedThisTick &&
          onLateralityChange && playerLaterality && opponentLaterality) {
        const shouldSwitch = shouldAISwitchLaterality(
          playerLaterality,
          opponentLaterality,
          adjustedPersonality,
          player.health,
          lastLateralitySwitchRef.current,
          now,
        );

        if (shouldSwitch) {
          onLateralityChange();
          lastLateralitySwitchRef.current = now;
        }
      }

      const strike = AI_STRIKE_ACTIONS.has(actionType);
      const actionCooldown = strike
        ? 200 + Math.random() * 150 // 200-350ms for strikes
        : 150 + Math.random() * 150; // 150-300ms for movement/defense

      if (!executeAIAction(actionType, newTargetPosition, selectedTechnique, targetVitalPoint)) {
        nextActionRef.current = now + AI_RETRY_DELAY_MS;
        return;
      }

      if (strike) newConsecutiveAttacks++;
      if (strike && selectedTechnique) {
        updateTechniqueRotation(selectedTechnique.id, techniqueRotationQueueRef.current, archetypeTechniqueIds);
        techniqueCooldownMapRef.current.set(selectedTechnique.id, now);
        if (decision.action === AIActionType.COMBO && comboSystem.isComboActive()) {
          comboSystem.getNextComboTechnique();
        } else if (getNextComboTechnique(selectedTechnique.id, player.archetype)) {
          comboSystem.startCombo(player, opponent, adjustedPersonality);
        }
      }

      nextActionRef.current = now + actionCooldown;
      const recentTechniques = selectedTechnique
        ? [...aiState.recentTechniques, selectedTechnique.id].slice(-5)
        : aiState.recentTechniques;
      const nextState: AIState = {
        nextAction: nextActionRef.current,
        targetPosition: newTargetPosition,
        lastActionType: actionType,
        consecutiveAttacks: newConsecutiveAttacks,
        actionCooldown,
        aggressionLevel: adjustedPersonality.aggressionLevel,
        selectedTechnique,
        targetVitalPoint,
        recentTechniques,
      };
      aiStateRef.current = nextState;
      setAiState(nextState);
    }, 50); // 50ms loop for responsive AI

    return () => clearInterval(aiInterval);
  }, [
    isPaused, roundStarted, roundEnded, buildCombatContext, decisionTree,
    comboSystem, executeAIAction, archetypeTechniqueIds,
  ]);

  return {
    aiState,
    comboSystem,
    decisionTree,
    adjustedPersonality,
    executeAIAction,
    currentDifficultyParams: currentParams,
    updateDifficultyTarget,
  };
}
