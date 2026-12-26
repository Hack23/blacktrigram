/**
 * DamageCalculator — defense-based damage reduction model.
 *
 * **Korean**: 피해 계산기 (Damage Calculator)
 *
 * This class previously also exposed vital-point damage, technique damage,
 * critical-chance, throw-impact, and earth-healing calculators. None of
 * them had any production caller (all damage flow goes through
 * CombatSystem.calculateDamage), so they were removed along with their
 * tests. Only the defense/blocking reduction model — used by CombatSystem —
 * remains.
 *
 * @module systems/vitalpoint/DamageCalculator
 * @korean 피해계산기
 */
export class DamageCalculator {
  /**
   * Calculate damage reduction from defense.
   *
   * Defense reduces incoming damage by `defense / 200` (capped at 80%);
   * an effective block additionally halves the remainder. The result is
   * floored at 1 so a fully mitigated hit still chips for 1 damage.
   *
   * @param incomingDamage - Damage before reduction
   * @param defenderDefense - Defender's defense stat
   * @param isBlocking - Whether the defender effectively blocked
   * @returns Damage after defense and blocking reduction (min 1)
   */
  static calculateDamageReduction(
    incomingDamage: number,
    defenderDefense: number,
    isBlocking: boolean = false,
  ): number {
    const blockMultiplier = isBlocking ? 0.5 : 1.0;
    const defenseReduction = Math.min(0.8, defenderDefense / 200); // Max 80% reduction

    return Math.max(
      1,
      incomingDamage * (1 - defenseReduction) * blockMultiplier,
    );
  }
}
