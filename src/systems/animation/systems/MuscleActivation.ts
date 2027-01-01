/**
 * Muscle activation system for realistic combat physiology
 *
 * Maps Korean martial arts techniques to anatomically accurate muscle activation patterns.
 * Manages dynamic muscle tension, stamina effects, and smooth relaxation transitions.
 * Includes stance-specific leg muscle tension for isometric holds and weight-bearing.
 *
 * @module systems/animation/MuscleActivation
 * @category Combat Animation
 * @korean 근육활성화시스템
 */

import type { TrigramStance } from "@/types/common";
import type {
  MuscleActivationMap,
  MuscleActivationState,
  MuscleGroupName,
  MuscleSystemConfig,
} from "@/types/muscle";
import { KOREAN_STANCE_BIOMECHANICS } from "../builders/MartialArtsConstants";

/**
 * Type-safe mapping of TrigramStance to biomechanics keys
 * Defined at module level to avoid recreation at 60fps
 * @korean 자세생체역학매핑
 */
/** Clamp a number into the inclusive [min, max] range. Non-finite input falls back to `fallback`. */
const clampNumber = (
  value: number,
  min: number,
  max: number,
  fallback: number,
): number => {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
};

/** Sanitize a frame delta (seconds): non-finite/negative deltas mean "no time passed". */
const sanitizeDelta = (delta: number): number =>
  Number.isFinite(delta) && delta > 0 ? delta : 0;

/** Interpolation factor for a speed (per-second) over `delta`, always within [0, 1]. */
const interpolationFactor = (speed: number, delta: number): number =>
  clampNumber(speed * sanitizeDelta(delta), 0, 1, 0);

const STANCE_TO_BIOMECH_KEY = {
  geon: "GEON_HEAVEN",
  tae: "TAE_LAKE",
  li: "LI_FIRE",
  jin: "JIN_THUNDER",
  son: "SON_WIND",
  gam: "GAM_WATER",
  gan: "GAN_MOUNTAIN",
  gon: "GON_EARTH",
} as const satisfies Record<
  TrigramStance,
  keyof typeof KOREAN_STANCE_BIOMECHANICS
>;

/**
 * Get leg muscle tension for a specific trigram stance
 *
 * Calculates realistic leg muscle activation based on stance biomechanics:
 * - Weight distribution (체중부하) - Which leg bears more load
 * - Knee flexion angles (무릎굽힘각도) - Deep stances require more tension
 * - Isometric contraction (등척성수축) - Holding positions activates muscles
 *
 * Based on authentic Korean martial arts stance mechanics:
 * - Deep stances (Jin 90°, Gon 80°) = High quad/calf tension
 * - Front-weighted (Geon 60/40) = Front leg emphasis
 * - Back-weighted (Tae 10/90, Gam 30/70) = Back leg emphasis
 *
 * @param stance - Trigram stance (e.g., TrigramStance.GEON)
 * @returns Map of leg muscle groups to tension levels (0-1)
 *
 * @example
 * ```typescript
 * const jinMuscles = getMuscleTensionForStance(TrigramStance.JIN);
 * // Returns: Map {
 * //   "QUAD_L" => 0.90,  // Deep 90° knee bend
 * //   "QUAD_R" => 0.90,  // Equal weight distribution
 * //   "CALF_L" => 0.85,  // Isometric hold
 * //   "CALF_R" => 0.85,
 * //   "HAMSTRING_L" => 0.45,
 * //   "HAMSTRING_R" => 0.45,
 * //   "GLUTE_L" => 0.40,
 * //   "GLUTE_R" => 0.40
 * // }
 * ```
 *
 * @korean 자세다리근육긴장도
 */
export const getMuscleTensionForStance = (
  stance: TrigramStance,
): MuscleActivationMap => {
  const activations = new Map<MuscleGroupName, number>();

  // Get biomechanical data for stance (type-safe lookup)
  const biomechKey = STANCE_TO_BIOMECH_KEY[stance];
  const biomech = KOREAN_STANCE_BIOMECHANICS[biomechKey];

  if (!biomech) {
    // This branch should never execute with proper typing, but kept for safety
    // Provide conservative defaults for all muscle groups to keep map consistent
    activations.set("QUAD_L", 0.2);
    activations.set("QUAD_R", 0.2);
    activations.set("CALF_L", 0.1);
    activations.set("CALF_R", 0.1);
    activations.set("HAMSTRING_L", 0.1);
    activations.set("HAMSTRING_R", 0.1);
    activations.set("GLUTE_L", 0.1);
    activations.set("GLUTE_R", 0.1);
    return activations;
  }

  // Calculate quadriceps tension based on knee flexion
  // Formula (base tension): baseTension = (180° - kneeAngle) / 110°
  // Range: 90° knee → 0.82 base tension, 180° knee → 0.0 base tension
  // This base value is then combined with weight distribution for final tension
  const frontQuadTensionFromBend = Math.max(
    0,
    Math.min(1.0, (180 - biomech.frontKneeBend) / 110),
  );
  const backQuadTensionFromBend = Math.max(
    0,
    Math.min(1.0, (180 - biomech.backKneeBend) / 110),
  );

  // Apply weight distribution to muscle tension
  // Front leg quadriceps (체중부하 + 등척성수축)
  // Base tension from bend + weight factor
  // Note: Even with 0% weight, deep knee flexion produces tension
  // (e.g., raised leg in crane stance requires quad engagement to hold position)
  const frontQuadTension = Math.min(
    1.0,
    frontQuadTensionFromBend * 0.6 + biomech.weightDistribution.front * 0.4,
  );

  // Back leg quadriceps
  const backQuadTension = Math.min(
    1.0,
    backQuadTensionFromBend * 0.6 + biomech.weightDistribution.back * 0.4,
  );

  // Set quadriceps tension (right = front, left = back in standard stance)
  activations.set("QUAD_R", frontQuadTension);
  activations.set("QUAD_L", backQuadTension);

  // Calculate hamstring tension (antagonist muscles, lower activation)
  // Hamstrings activate more in bent positions for stabilization
  const frontHamstringTension =
    frontQuadTensionFromBend * 0.5 * biomech.weightDistribution.front;
  const backHamstringTension =
    backQuadTensionFromBend * 0.5 * biomech.weightDistribution.back;

  activations.set("HAMSTRING_R", Math.min(0.8, frontHamstringTension));
  activations.set("HAMSTRING_L", Math.min(0.8, backHamstringTension));

  // Calculate calf tension for deep stances (isometric hold support)
  // Very deep stances (< 100° knee angle) require significant calf engagement
  const frontCalfTension =
    biomech.frontKneeBend < 100
      ? Math.min(0.9, 0.5 + ((100 - biomech.frontKneeBend) / 50) * 0.4) *
        biomech.weightDistribution.front
      : 0.25 * biomech.weightDistribution.front;

  const backCalfTension =
    biomech.backKneeBend < 100
      ? Math.min(0.9, 0.5 + ((100 - biomech.backKneeBend) / 50) * 0.4) *
        biomech.weightDistribution.back
      : 0.25 * biomech.weightDistribution.back;

  activations.set("CALF_R", frontCalfTension);
  activations.set("CALF_L", backCalfTension);

  // Calculate glute activation (hip extension support)
  // Glutes engage more in deep stances for posture maintenance
  const gluteBaseActivation = (1.0 - biomech.hipHeight) * 0.5;

  activations.set(
    "GLUTE_R",
    Math.min(
      0.7,
      gluteBaseActivation +
        frontQuadTensionFromBend * 0.2 * biomech.weightDistribution.front,
    ),
  );
  activations.set(
    "GLUTE_L",
    Math.min(
      0.7,
      gluteBaseActivation +
        backQuadTensionFromBend * 0.2 * biomech.weightDistribution.back,
    ),
  );

  return activations;
};

/**
 * Get muscle activation mapping for a specific Korean martial arts technique
 *
 * Maps technique names to muscle groups with tension levels (0-1 scale).
 * Based on authentic Korean martial arts (Taekwondo, Hapkido, Taekyon).
 *
 * @param technique - Technique name (e.g., "jab", "cross", "front_kick", "block")
 * @returns Map of muscle groups to target tension levels
 *
 * @example
 * ```typescript
 * const jabMuscles = getMuscleActivationForTechnique("jab");
 * // Returns: Map {
 * //   "SHOULDER_R" => 0.8,
 * //   "TRICEP_R" => 1.0,   // primary mover (arm extension)
 * //   "BICEP_R" => 0.3,    // antagonist stabilizer
 * //   "CORE" => 0.5,
 * //   "PECTORALS" => 0.5
 * // }
 * ```
 *
 * Unknown, empty, or non-string technique names (possible from untyped JS
 * callers) fall back to the default minimal `CORE` activation instead of
 * throwing, so animation code can never crash on a bad technique name.
 *
 * @korean 기법근육활성화가져오기
 */
export const getMuscleActivationForTechnique = (
  technique: string,
): MuscleActivationMap => {
  const activations = new Map<MuscleGroupName, number>();

  const normalized = typeof technique === "string" ? technique.toLowerCase() : "";
  switch (normalized) {
    // Punching techniques - 주먹 기술
    case "jab":
    case "정권": // Front jab
      activations.set("SHOULDER_R", 0.8);
      activations.set("TRICEP_R", 1.0); // Primary mover for arm extension
      activations.set("BICEP_R", 0.3); // Antagonist - stabilization only
      activations.set("CORE", 0.5);
      activations.set("PECTORALS", 0.5); // Shoulder horizontal adduction
      break;

    case "cross":
    case "역권": // Reverse punch
      activations.set("SHOULDER_L", 0.9);
      activations.set("TRICEP_L", 1.0); // Primary mover for arm extension
      activations.set("BICEP_L", 0.3); // Antagonist - stabilization only
      activations.set("CORE", 0.8); // More core rotation
      activations.set("PECTORALS", 0.7); // Chest drive for power
      activations.set("OBLIQUES", 0.8); // Torso rotation for hip transfer
      break;

    case "hook":
    case "갈고리주먹": // Hook punch
      activations.set("SHOULDER_R", 1.0); // Primary mover for horizontal arc
      activations.set("BICEP_R", 0.8); // Maintains elbow angle during arc
      activations.set("FOREARM_R", 0.8);
      activations.set("CORE", 0.8); // Drives rotational power
      activations.set("OBLIQUES", 0.9); // Primary torso rotation driver
      break;

    case "uppercut":
    case "올려치기": // Uppercut
      activations.set("SHOULDER_R", 0.95); // Drives upward arc
      activations.set("BICEP_R", 0.9); // Maintains elbow angle for upward drive
      activations.set("TRICEP_R", 0.5); // Partial extension
      activations.set("CORE", 0.9);
      activations.set("ABS", 0.8);
      activations.set("QUAD_R", 0.7); // Lower body drive (legs push up)
      activations.set("GLUTE_R", 0.6); // Hip extension for power
      break;

    // Kicking techniques - 발차기 기술
    case "front_kick":
    case "앞차기": // Mae Chagi
      activations.set("QUAD_R", 1.0); // Kicking leg fully flexed
      activations.set("GLUTE_R", 0.9);
      activations.set("CALF_R", 0.7);
      activations.set("CORE", 0.6); // Balance
      activations.set("ABS", 0.7);
      activations.set("QUAD_L", 0.4); // Support leg tensed
      activations.set("CALF_L", 0.5);
      break;

    case "roundhouse_kick":
    case "dollyeochagi":
    case "돌려차기": // Dollyeo Chagi
      activations.set("QUAD_R", 1.0);
      activations.set("HAMSTRING_R", 0.8);
      activations.set("GLUTE_R", 0.95);
      activations.set("CORE", 0.8);
      activations.set("OBLIQUES", 0.9); // Hip rotation
      activations.set("QUAD_L", 0.5);
      break;

    case "side_kick":
    case "옆차기": // Yeop Chagi
      activations.set("QUAD_R", 1.0);
      activations.set("GLUTE_R", 1.0);
      activations.set("HAMSTRING_R", 0.85);
      activations.set("CALF_R", 0.8);
      activations.set("CORE", 0.7);
      activations.set("OBLIQUES", 0.8);
      break;

    case "back_kick":
    case "뒤차기": // Dwi Chagi
      activations.set("GLUTE_R", 1.0);
      activations.set("HAMSTRING_R", 0.95);
      activations.set("QUAD_R", 0.8);
      activations.set("CORE", 0.9);
      activations.set("ABS", 0.8);
      break;

    case "axe_kick":
    case "내려차기": // Naeryeo Chagi
      activations.set("QUAD_R", 0.9);
      activations.set("HAMSTRING_R", 1.0); // Maximum hamstring flex
      activations.set("GLUTE_R", 0.85);
      activations.set("CORE", 0.8);
      activations.set("ABS", 0.9);
      break;

    // Defensive techniques - 방어 기술
    case "block":
    case "makgi":
    case "막기": // Block
      activations.set("SHOULDER_L", 0.9);
      activations.set("SHOULDER_R", 0.9);
      activations.set("BICEP_L", 0.7);
      activations.set("BICEP_R", 0.7);
      activations.set("FOREARM_L", 0.8);
      activations.set("FOREARM_R", 0.8);
      activations.set("CORE", 0.8); // Brace for impact
      activations.set("ABS", 0.7);
      break;

    case "parry":
    case "흘려막기": // Deflecting block
      activations.set("SHOULDER_R", 0.6);
      activations.set("FOREARM_R", 0.7);
      activations.set("CORE", 0.5);
      break;

    // Elbow techniques - 팔꿈치 기술
    case "elbow_strike":
    case "팔꿈치치기": // Palkumchi Chigi
      activations.set("SHOULDER_R", 1.0);
      activations.set("TRICEP_R", 0.95);
      activations.set("FOREARM_R", 0.9);
      activations.set("CORE", 0.85);
      activations.set("OBLIQUES", 0.8);
      break;

    // Knee techniques - 무릎 기술
    case "knee_strike":
    case "무릎치기": // Mureup Chigi
      activations.set("QUAD_R", 1.0);
      activations.set("HAMSTRING_R", 0.9);
      activations.set("GLUTE_R", 0.85);
      activations.set("CORE", 0.9);
      activations.set("ABS", 0.85);
      break;

    // Grappling techniques - 잡기 기술 (Hapkido)
    case "grab":
    case "잡기":
      activations.set("FOREARM_L", 0.9);
      activations.set("FOREARM_R", 0.9);
      activations.set("BICEP_L", 0.7);
      activations.set("BICEP_R", 0.7);
      activations.set("CORE", 0.6);
      break;

    // Stance changes - 자세 전환
    case "stance_change":
    case "자세전환":
      activations.set("CORE", 0.7);
      activations.set("ABS", 0.6);
      activations.set("QUAD_L", 0.5);
      activations.set("QUAD_R", 0.5);
      activations.set("CALF_L", 0.5);
      activations.set("CALF_R", 0.5);
      break;

    // Default - minimal activation
    default:
      activations.set("CORE", 0.3);
      break;
  }

  return activations;
};

/**
 * Muscle activation manager for real-time combat physiology
 *
 * Manages 60fps muscle tension updates, stamina effects, and smooth transitions.
 * Optimized for performance with ref-based updates to avoid React re-renders.
 *
 * @korean 근육활성화관리자
 */
export class MuscleActivationManager {
  private activations: Map<MuscleGroupName, MuscleActivationState>;
  private config: MuscleSystemConfig;
  private scratchMap: Map<string, number>; // Reusable map for state sync to avoid allocations
  private disposed = false;

  /**
   * Create a new muscle activation manager
   *
   * @param config - Optional configuration (uses defaults if not provided).
   *   Numeric fields are sanitized: non-finite values fall back to the
   *   defaults above, speeds are clamped to be non-negative, and the
   *   exhaustion threshold is clamped to the 0-100 stamina range. This
   *   prevents a bad config (e.g. from untyped JS callers) from poisoning
   *   every tension value with NaN.
   * @korean 생성자
   */
  constructor(config: Partial<MuscleSystemConfig> = {}) {
    const merged: MuscleSystemConfig = {
      maxFrameTime: 3,
      muscleCount: 20,
      useInstancing: false,
      relaxationDelay: 0.3,
      exhaustionThreshold: 20,
      shakeFrequency: 20,
      shakeAmplitude: 0.02,
      activationSpeed: 5.0,
      relaxationSpeed: 3.0,
      shakingTensionThreshold: 0.3,
      ...config,
    };
    this.config = {
      ...merged,
      maxFrameTime: clampNumber(merged.maxFrameTime, 0, Number.MAX_SAFE_INTEGER, 3),
      muscleCount: Math.round(
        clampNumber(merged.muscleCount, 0, Number.MAX_SAFE_INTEGER, 20),
      ),
      relaxationDelay: clampNumber(merged.relaxationDelay, 0, Number.MAX_SAFE_INTEGER, 0.3),
      exhaustionThreshold: clampNumber(merged.exhaustionThreshold, 0, 100, 20),
      shakeFrequency: clampNumber(merged.shakeFrequency, 0, Number.MAX_SAFE_INTEGER, 20),
      shakeAmplitude: clampNumber(merged.shakeAmplitude, 0, Number.MAX_SAFE_INTEGER, 0.02),
      activationSpeed: clampNumber(merged.activationSpeed, 0, Number.MAX_SAFE_INTEGER, 5.0),
      relaxationSpeed: clampNumber(merged.relaxationSpeed, 0, Number.MAX_SAFE_INTEGER, 3.0),
      shakingTensionThreshold: clampNumber(merged.shakingTensionThreshold, 0, 1, 0.3),
    };

    // Initialize all muscle groups to relaxed state
    this.activations = new Map();
    // Initialize reusable scratch map for state sync
    this.scratchMap = new Map();
    const allMuscles: MuscleGroupName[] = [
      "SHOULDER_L",
      "SHOULDER_R",
      "BICEP_L",
      "BICEP_R",
      "TRICEP_L",
      "TRICEP_R",
      "FOREARM_L",
      "FOREARM_R",
      "PECTORALS",
      "CORE",
      "ABS",
      "OBLIQUES",
      "QUAD_L",
      "QUAD_R",
      "HAMSTRING_L",
      "HAMSTRING_R",
      "CALF_L",
      "CALF_R",
      "GLUTE_L",
      "GLUTE_R",
    ];

    allMuscles.forEach((muscle) => {
      this.activations.set(muscle, {
        muscleGroup: muscle,
        tension: 0,
        targetTension: 0,
        isShaking: false,
      });
    });
  }

  /**
   * Update muscle activations for a technique at 60fps
   *
   * @param technique - Technique name
   * @param stamina - Current stamina (0-100)
   * @param delta - Time since last frame in seconds
   *
   * @korean 업데이트
   */
  update(technique: string, stamina: number, delta: number): void {
    if (this.disposed) return;
    const targetActivations = getMuscleActivationForTechnique(technique);
    // Clamp stamina into the documented 0-100 range first: values above 100
    // previously amplified targets above 1.0 (e.g. TRICEP_R jab → 1.5).
    const safeStamina = clampNumber(stamina, 0, 100, 0);
    const isExhausted = safeStamina < this.config.exhaustionThreshold;
    // Minimum 30% effectiveness even when exhausted.
    const staminaFactor = Math.max(0.3, safeStamina / 100);
    // Clamp the interpolation factor: a long frame (tab switch, GC pause)
    // must snap to the target, never overshoot it or drive tension negative.
    const t = interpolationFactor(this.config.activationSpeed, delta);

    // Update each muscle group
    this.activations.forEach((state, muscleGroup) => {
      const targetTension = targetActivations.get(muscleGroup) ?? 0;
      const adjustedTarget = clampNumber(targetTension * staminaFactor, 0, 1, 0);

      const newTension = clampNumber(
        state.tension + (adjustedTarget - state.tension) * t,
        0,
        1,
        state.tension,
      );

      // Shaking reflects the tension actually reached this frame.
      const isShaking =
        isExhausted && newTension > this.config.shakingTensionThreshold;

      // Update state directly for performance
      state.tension = newTension;
      state.targetTension = adjustedTarget;
      state.isShaking = isShaking;
    });
  }

  /**
   * Gradually relax all muscles to idle state
   *
   * Used after technique completion with configurable delay.
   *
   * @param delta - Time since last frame in seconds
   *
   * @korean 근육이완
   */
  relaxAllMuscles(delta: number): void {
    if (this.disposed) return;
    // Clamped factor: a long frame relaxes fully to 0, never below it.
    const t = interpolationFactor(this.config.relaxationSpeed, delta);
    this.activations.forEach((state) => {
      state.tension = clampNumber(state.tension * (1 - t), 0, 1, 0);
      state.targetTension = 0;
      state.isShaking = false;
    });
  }

  /**
   * Smoothly move tensions toward an explicit target map.
   *
   * Muscles present in `targets` move toward their target value; every other
   * muscle relaxes toward 0 (previously, idle/stance rendering only updated
   * stance muscles, leaving punch/kick muscles frozen at stale tension).
   * Targets and the interpolation factor are clamped, so tension always
   * stays within [0, 1] for any delta/target input.
   *
   * @param targets - Muscle group → target tension (0-1)
   * @param delta - Time since last frame in seconds
   *
   * @korean 목표긴장도적용
   */
  updateTensionsToward(
    targets: ReadonlyMap<MuscleGroupName, number>,
    delta: number,
  ): void {
    if (this.disposed) return;
    const t = interpolationFactor(this.config.activationSpeed, delta);
    this.activations.forEach((state, muscleGroup) => {
      const target = clampNumber(targets.get(muscleGroup) ?? 0, 0, 1, 0);
      state.tension = clampNumber(
        state.tension + (target - state.tension) * t,
        0,
        1,
        state.tension,
      );
      state.targetTension = target;
      state.isShaking = false;
    });
  }

  /**
   * Get current tension for a specific muscle group
   *
   * @param muscleGroup - Muscle group name
   * @returns Current tension (0-1) or 0 if not found
   *
   * @korean 긴장도가져오기
   */
  getTension(muscleGroup: MuscleGroupName): number {
    return this.activations.get(muscleGroup)?.tension ?? 0;
  }

  /**
   * Get shaking state for a specific muscle group
   *
   * @param muscleGroup - Muscle group name
   * @returns Whether muscle is shaking
   *
   * @korean 흔들림상태가져오기
   */
  isShaking(muscleGroup: MuscleGroupName): boolean {
    return this.activations.get(muscleGroup)?.isShaking ?? false;
  }

  /**
   * Get all current muscle activations
   *
   * @returns Map of muscle groups to current states
   *
   * @korean 모든활성화가져오기
   */
  getAllActivations(): ReadonlyMap<MuscleGroupName, MuscleActivationState> {
    return this.activations;
  }

  /**
   * Get reusable scratch map with current tension values for state sync
   *
   * Populates and returns a reusable Map to avoid allocations during state sync.
   * This map is cleared and repopulated on each call.
   *
   * @returns Reusable Map with current tension values
   *
   * @korean 상태동기화맵가져오기
   */
  getScratchMapForSync(): Map<string, number> {
    this.scratchMap.clear();
    this.activations.forEach((state, name) => {
      this.scratchMap.set(name, state.tension);
    });
    return this.scratchMap;
  }

  /**
   * Reset all muscles to relaxed state immediately
   *
   * @korean 즉시이완
   */
  reset(): void {
    this.activations.forEach((state) => {
      state.tension = 0;
      state.targetTension = 0;
      state.isShaking = false;
    });
    this.scratchMap.clear();
  }

  /**
   * Dispose of the muscle activation system
   *
   * Clears all internal state and references to prevent memory leaks.
   * Should be called when the system is no longer needed (e.g., component unmount).
   * Idempotent: calling it twice is a no-op. Afterwards `update`,
   * `relaxAllMuscles`, and `updateTensionsToward` are no-ops and tension
   * getters report the relaxed state instead of resurrecting cleared state.
   *
   * @korean 근육시스템해제
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.activations.clear();
    this.scratchMap.clear();
  }
}
