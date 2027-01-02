/**
 * Centralized body rendering constants for Black Trigram.
 *
 * **Korean**: 신체 렌더링 상수 (Body Rendering Constants)
 *
 * This module consolidates all constants related to character body rendering,
 * including bone thickness, muscle scaling, and visual amplification factors.
 * Having them centralized makes it easier to tune the visual appearance.
 *
 * ## Design Philosophy
 *
 * - All values are tuned for realistic Korean martial arts fighter proportions
 * - Constants are grouped by system (bones, muscles, etc.)
 * - Amplification is kept minimal for anatomical accuracy
 *
 * Only constants and helpers that are actually consumed by rendering code
 * live here. Proportional reference data used by gameplay systems belongs
 * in `utils/characterScaling` / `systems/vitalpoint`, which own their own
 * tables; duplicating them here previously produced dead exports
 * (`BODY_PROPORTIONS`, `amplifyScaling`) that drifted from the live copies.
 *
 * @module constants/bodyRenderingConstants
 * @category Rendering
 * @korean 신체렌더링상수
 */

// ============================================================================
// REFERENCE VALUES (기준값)
// ============================================================================

/**
 * Reference muscle mass for thickness calculations (kg).
 *
 * @korean 기준근육량
 */
export const REFERENCE_MUSCLE_MASS = 35;

/**
 * Reference fat mass for thickness calculations (kg).
 *
 * @korean 기준지방량
 */
const REFERENCE_FAT_MASS = 12;

/**
 * Reference physical attributes for body-surface / clothing rendering when
 * a caller does not supply its own. These are also the denominators of the
 * torso/arm/leg scale ratios in BodySurface and BoneClothing, so every
 * consumer must share this object rather than restating (and drifting from)
 * its own copy — BoneClothing previously defaulted `armLength` to 62 while
 * BodySurface and BoneRenderer used 77.
 *
 * @korean 기준신체속성
 */
export const REFERENCE_PHYSICAL_ATTRIBUTES = {
  muscleMass: REFERENCE_MUSCLE_MASS,
  fatMass: REFERENCE_FAT_MASS,
  shoulderWidth: 45,
  torsoLength: 59,
  armLength: 77,
  legLength: 96,
} as const;

// ============================================================================
// BONE THICKNESS CONSTANTS (뼈 렌더링)
// ============================================================================

/**
 * Minimum bone thickness multiplier.
 *
 * Ensures even lean archetypes maintain visible body mass.
 *
 * @korean 최소뼈두께배수
 */
const MIN_BONE_THICKNESS_MULTIPLIER = 0.75;

/**
 * Maximum bone thickness multiplier.
 *
 * Prevents overly bulky appearance for high muscle mass archetypes.
 *
 * @korean 최대뼈두께배수
 */
const MAX_BONE_THICKNESS_MULTIPLIER = 1.3;

/**
 * Visual amplification for bone thickness differences.
 *
 * Amplifies the visual difference between lean and muscular archetypes.
 * Lower values = more subtle differences, higher = more dramatic.
 *
 * @korean 뼈두께시각적증폭
 */
const BONE_THICKNESS_AMPLIFICATION = 1.5;

/**
 * Muscle contribution percentage to bone thickness.
 *
 * @korean 근육기여율
 */
const MUSCLE_THICKNESS_CONTRIBUTION = 0.7;

/**
 * Fat contribution percentage to bone thickness.
 *
 * @korean 지방기여율
 */
const FAT_THICKNESS_CONTRIBUTION = 0.3;

// ============================================================================
// MUSCLE RENDERING CONSTANTS (근육 렌더링)
// ============================================================================

/**
 * Muscle geometry normalization factor.
 *
 * When muscles are the primary body shape (bones hidden), this should be 1.0
 * to use radius values directly. The muscle radii (0.10-0.16) are already
 * sized appropriately for athletic martial artist proportions.
 *
 * Previous values (0.35, 0.55) caused double-scaling issues when combined
 * with mesh scale transforms, resulting in skeleton showing through muscles.
 *
 * @korean 근육정규화계수
 */
export const MUSCLE_GEOMETRY_NORMALIZATION = 1.0;

/**
 * Base muscle amplification factor for visual differences.
 *
 * Amplifies muscle size differences between archetypes.
 * Previous: 4.0 (caused 0.64x-1.91x range, too extreme)
 * Current: 0.8 (produces 0.84x-1.30x range, realistic)
 *
 * @korean 근육증폭기본계수
 */
export const MUSCLE_AMPLIFICATION_BASE = 0.8;

/**
 * Exponent for muscle scaling curve.
 *
 * Previous: 1.5 (exponential, too extreme for lean archetypes)
 * Current: 1.0 (linear, proportional differences)
 *
 * @korean 근육증폭지수
 */
export const MUSCLE_AMPLIFICATION_EXPONENT = 1.0;

/**
 * Minimum muscle scale factor.
 *
 * Floor to prevent muscles from vanishing on lean archetypes.
 * 0.82 ensures Hacker (28kg) still has visible musculature.
 *
 * @korean 최소근육크기
 */
export const MIN_MUSCLE_SCALE = 0.82;

// ============================================================================
// HELPER FUNCTIONS (도우미 함수)
// ============================================================================

/**
 * Coerce a mass input to a usable positive value.
 *
 * Physical attributes originate from archetype data, but a non-finite or
 * non-positive value (corrupt save, partial test fixture, NaN propagation
 * upstream) must not reach `Math.sqrt` — `Math.sqrt` of a negative ratio is
 * NaN and NaN then sails through `Math.max`/`Math.min` clamps, producing
 * NaN mesh scales. Unusable input falls back to the reference mass, which
 * yields a neutral (1.0-ratio) contribution.
 *
 * @korean 질량값정규화
 */
const sanitizeMass = (mass: number, referenceMass: number): number =>
  Number.isFinite(mass) && mass > 0 ? mass : referenceMass;

/**
 * Calculate bone thickness multiplier from physical attributes.
 *
 * @param muscleMass - Muscle mass in kg
 * @param fatMass - Fat mass in kg
 * @returns Thickness multiplier clamped to [0.75, 1.3]; always finite
 * @korean 뼈두께배수계산
 */
export function calculateBoneThickness(
  muscleMass: number,
  fatMass: number,
): number {
  const muscleRatio =
    sanitizeMass(muscleMass, REFERENCE_MUSCLE_MASS) / REFERENCE_MUSCLE_MASS;
  const fatRatio = sanitizeMass(fatMass, REFERENCE_FAT_MASS) / REFERENCE_FAT_MASS;

  const muscleContribution =
    Math.sqrt(muscleRatio) * MUSCLE_THICKNESS_CONTRIBUTION;
  const fatContribution = Math.sqrt(fatRatio) * FAT_THICKNESS_CONTRIBUTION;

  const rawMultiplier = muscleContribution + fatContribution;
  const deviation = rawMultiplier - 1.0;
  const amplified = 1.0 + deviation * BONE_THICKNESS_AMPLIFICATION;

  return Math.max(
    MIN_BONE_THICKNESS_MULTIPLIER,
    Math.min(MAX_BONE_THICKNESS_MULTIPLIER, amplified),
  );
}

/**
 * Calculate body thickness multiplier for skin/clothing surface layers.
 *
 * Linear scaling (deliberately gentler than {@link calculateBoneThickness})
 * to prevent excessive inflation for heavy characters. This is the single
 * implementation shared by BodySurface and BoneClothing — both files used
 * to carry private copies of this formula that could drift apart.
 *
 * @param muscleMass - Muscle mass in kg
 * @param fatMass - Fat mass in kg
 * @returns Body thickness multiplier clamped to [0.75, 1.2]; always finite
 * @korean 신체두께계산
 */
export function calculateBodyThickness(
  muscleMass: number,
  fatMass: number,
): number {
  const muscleRatio =
    sanitizeMass(muscleMass, REFERENCE_MUSCLE_MASS) / REFERENCE_MUSCLE_MASS;
  const fatRatio = sanitizeMass(fatMass, REFERENCE_FAT_MASS) / REFERENCE_FAT_MASS;

  const muscleContribution = (muscleRatio - 1.0) * 0.15;
  const fatContribution = (fatRatio - 1.0) * 0.2;

  return Math.max(
    0.75,
    Math.min(1.2, 0.85 + muscleContribution + fatContribution),
  );
}
