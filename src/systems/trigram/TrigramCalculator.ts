import { TrigramStance } from "../../types/common";
import { TRIGRAM_STANCES_ORDER } from "./types";
import { StanceLaterality } from "./types";

/**
 * Canonical stance-counter relationships (상극 관계) — single source of truth.
 *
 * Each stance is countered by exactly one stance and counters exactly one
 * stance, forming the eight-cycle described in TrigramSystem:
 *
 *   GEON(Heaven) → SON(Wind) → LI(Fire) → GAN(Mountain) → JIN(Thunder)
 *   → GON(Earth) → TAE(Lake) → GAM(Water) → GEON …
 *
 * (Read "A → B" as "A counters B".)
 *
 * Keyed by the victim stance: `STANCE_COUNTER_MAP[GEON] === GAM` means
 * GAM counters GEON.
 *
 * The effectiveness matrix below is DERIVED from this map, so
 * `getCounterStance`, `isCounterStance`, and stance effectiveness can never
 * disagree with each other.
 *
 * @korean 상극관계
 */
export const STANCE_COUNTER_MAP: Record<TrigramStance, TrigramStance> = {
  [TrigramStance.GEON]: TrigramStance.GAM, // Water flows around Heaven
  [TrigramStance.TAE]: TrigramStance.GON, // Earth contains and grounds Lake
  [TrigramStance.LI]: TrigramStance.SON, // Wind disperses Fire
  [TrigramStance.JIN]: TrigramStance.GAN, // Mountain absorbs Thunder
  [TrigramStance.SON]: TrigramStance.GEON, // Heaven overpowers Wind
  [TrigramStance.GAM]: TrigramStance.TAE, // Lake contains and channels Water
  [TrigramStance.GAN]: TrigramStance.LI, // Fire melts Mountain
  [TrigramStance.GON]: TrigramStance.JIN, // Thunder breaks Earth
};

/** Effectiveness when the attacker's stance counters the defender's stance. */
export const STANCE_ADVANTAGE_MULTIPLIER = 1.2;

/** Effectiveness when the defender's stance counters the attacker's stance. */
export const STANCE_DISADVANTAGE_MULTIPLIER = 0.8;

/**
 * Stance effectiveness matrix derived from {@link STANCE_COUNTER_MAP}:
 * countering stance → 1.2, countered-by stance → 0.8, everything else
 * (including same stance) → neutral 1.0.
 */
const STANCE_EFFECTIVENESS_MATRIX: Record<
  TrigramStance,
  Partial<Record<TrigramStance, number>>
> = Object.fromEntries(
  TRIGRAM_STANCES_ORDER.map((attacker) => [
    attacker,
    Object.fromEntries(
      TRIGRAM_STANCES_ORDER.map((defender) => [
        defender,
        STANCE_COUNTER_MAP[defender] === attacker
          ? STANCE_ADVANTAGE_MULTIPLIER
          : STANCE_COUNTER_MAP[attacker] === defender
            ? STANCE_DISADVANTAGE_MULTIPLIER
            : 1.0,
      ]),
    ),
  ]),
) as Record<TrigramStance, Partial<Record<TrigramStance, number>>>;

export class TrigramCalculator {
  /**
   * Calculate effectiveness of one stance against another.
   *
   * Returns 1.2 when the attacker stance counters the defender stance,
   * 0.8 when the defender counters the attacker, and 1.0 otherwise
   * (including same-stance matchups).
   */
  static calculateStanceEffectiveness(
    attackerStance: TrigramStance,
    defenderStance: TrigramStance,
  ): number {
    if (attackerStance === defenderStance) {
      return 1.0; // Neutral when same stance
    }

    const effectiveness =
      STANCE_EFFECTIVENESS_MATRIX[attackerStance]?.[defenderStance];
    return effectiveness ?? 1.0; // Default to neutral if no specific relationship
  }

  /**
   * Instance delegate — single implementation in the static method.
   */
  calculateStanceEffectiveness(
    attackerStance: TrigramStance,
    defenderStance: TrigramStance,
  ): number {
    return TrigramCalculator.calculateStanceEffectiveness(
      attackerStance,
      defenderStance,
    );
  }

  /**
   * Get the stance that counters the given stance (상극 자세).
   */
  static getCounterStance(opponentStance: TrigramStance): TrigramStance {
    return STANCE_COUNTER_MAP[opponentStance];
  }

  /**
   * Instance delegate — single implementation in the static method.
   */
  getCounterStance(targetStance: TrigramStance): TrigramStance {
    return TrigramCalculator.getCounterStance(targetStance);
  }

  /**
   * Calculate transition difficulty between stances (0 = same stance).
   *
   * Adjacency is measured on the canonical UI stance order
   * ({@link TRIGRAM_STANCES_ORDER}), so difficulty always matches the
   * stance wheel the player sees.
   */
  static calculateTransitionDifficulty(
    fromStance: TrigramStance,
    toStance: TrigramStance,
  ): number {
    if (fromStance === toStance) {
      return 0; // No transition needed
    }

    const fromIndex = TRIGRAM_STANCES_ORDER.indexOf(fromStance);
    const toIndex = TRIGRAM_STANCES_ORDER.indexOf(toStance);

    if (fromIndex === -1 || toIndex === -1) {
      return 1.0; // Unknown stances, high difficulty
    }

    // Base difficulty for any transition (adjacent stances are easier)
    const baseDifficulty = 0.5;

    // Calculate circular distance on the canonical order
    const distance = Math.min(
      Math.abs(toIndex - fromIndex),
      TRIGRAM_STANCES_ORDER.length - Math.abs(toIndex - fromIndex),
    );

    // Normalize distance to 0-1 range and add base difficulty
    const normalizedDistance = distance / (TRIGRAM_STANCES_ORDER.length / 2);
    return baseDifficulty + normalizedDistance * 0.5;
  }

  /**
   * Instance delegate — single implementation in the static method.
   */
  calculateTransitionDifficulty(
    fromStance: TrigramStance,
    toStance: TrigramStance,
  ): number {
    return TrigramCalculator.calculateTransitionDifficulty(
      fromStance,
      toStance,
    );
  }

  /**
   * Calculate laterality modifier based on stance matching.
   *
   * In Korean martial arts, matched stances (both fighters in same laterality)
   * create tactical advantages for mid-level attacks as centerlines are more exposed.
   * Mismatched stances (opposite laterality) provide defensive advantages as lead guards
   * naturally protect the centerline.
   *
   * @param attackerLaterality - Attacker's stance laterality (left or right)
   * @param defenderLaterality - Defender's stance laterality (left or right)
   * @param attackLevel - Attack level: "high", "mid", or "low"
   * @returns Damage multiplier (1.0 = neutral, >1.0 = advantage, <1.0 = disadvantage)
   *
   * @example
   * ```typescript
   * // Matched stances: attacker gains mid-level advantage
   * const modifier = TrigramCalculator.calculateLateralityModifier("left", "left", "mid");
   * // Returns 1.15 (+15% effectiveness)
   *
   * // Mismatched stances: defender's guard protects centerline
   * const modifier = TrigramCalculator.calculateLateralityModifier("left", "right", "mid");
   * // Returns 0.90 (-10% effectiveness)
   * ```
   *
   * @korean 측면성수정자계산
   */
  static calculateLateralityModifier(
    attackerLaterality: StanceLaterality,
    defenderLaterality: StanceLaterality,
    attackLevel: "high" | "mid" | "low" = "mid",
  ): number {
    const isMatched = attackerLaterality === defenderLaterality;

    // Laterality primarily affects mid-level attacks (centerline attacks)
    if (attackLevel === "mid") {
      // Matched stances: Open centerline = offensive advantage
      // Mismatched stances: Protected centerline = defensive advantage
      return isMatched ? 1.15 : 0.9;
    }

    // High and low attacks less affected by laterality
    // Slight tactical variation still exists
    if (attackLevel === "high") {
      return isMatched ? 1.05 : 0.98;
    }

    if (attackLevel === "low") {
      return isMatched ? 1.03 : 0.99;
    }

    // Default neutral
    return 1.0;
  }
} // end of class

export { STANCE_EFFECTIVENESS_MATRIX };
