/**
 * Seeded pseudo-random number generator (mulberry32).
 *
 * **Korean**: 시드 기반 확률 난수 생성기 (mulberry32)
 *
 * Produces a deterministic sequence of floats in [0, 1) for a given seed,
 * enabling replayable, diffable AI behavior and non-flaky tests. Used by
 * {@link AIDecisionTree} when a seed is provided instead of relying on the
 * non-deterministic global `Math.random`.
 *
 * @example
 * ```typescript
 * const rng = createSeededRandom(42);
 * rng(); // same value every run for seed 42
 * ```
 *
 * @module systems/ai/seededRandom
 * @korean 시드난수
 */

/**
 * Create a seeded PRNG function returning floats in [0, 1).
 *
 * mulberry32 is a fast, well-distributed 32-bit PRNG; the same seed always
 * yields the same sequence, making AI decisions reproducible across runs.
 *
 * @param seed - Integer seed (coerced with `| 0`; any 32-bit value works)
 * @returns A deterministic `() => number` in [0, 1)
 * @korean 시드 난수 생성
 */
export function createSeededRandom(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
