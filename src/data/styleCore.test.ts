/**
 * Shared style-taxonomy primitives (기법 유형 공통부) test suite.
 *
 * These helpers are the single source of normalisation, labelling, reverse
 * indexing and defence/counter detection for every discipline table, so they are
 * pinned here once instead of being re-tested in each table.
 */

import { describe, expect, it } from "vitest";
import {
  KOREAN_ART_SOURCES,
  bilingualStyleLabel,
  indexTechniqueIdsByStyle,
  isCounterKey,
  isDefenseKey,
  normalizeStyleKey,
} from "./styleCore";

describe("styleCore (기법 유형 공통부)", () => {
  it("lists the seven Korean arts the techniques are authored from", () => {
    expect(KOREAN_ART_SOURCES).toEqual([
      "Taekwondo",
      "Taekkyon",
      "Tang Soo Do",
      "Hapkido",
      "Ssireum",
      "Yudo",
      "Gongkwon Yusul",
    ]);
  });

  it("normalises technique IDs, animation types and spaced/romanised keys alike", () => {
    expect(normalizeStyleKey("  Roundhouse-Kick ")).toBe("roundhouse_kick");
    expect(normalizeStyleKey("Axe  Kick")).toBe("axe_kick");
    expect(normalizeStyleKey("AXE_KICK")).toBe("axe_kick");
    expect(normalizeStyleKey("")).toBe("");
  });

  it("renders a bilingual Hangul · English label", () => {
    expect(bilingualStyleLabel("내려차기", "Axe Kick")).toBe("내려차기 · Axe Kick");
  });

  it("indexes technique IDs by style, sorted, with an entry per style", () => {
    const styles = ["a", "b", "c"] as const;
    const index = indexTechniqueIdsByStyle(styles, {
      zeta: "a",
      alpha: "a",
      beta: "b",
    });
    expect(index).toEqual({
      a: ["alpha", "zeta"],
      b: ["beta"],
      c: [],
    });
  });

  it("recognises defence and counter keys, and nothing else", () => {
    expect(isDefenseKey("sweep_defense")).toBe(true);
    expect(isDefenseKey("iron defence")).toBe(true);
    expect(isDefenseKey("defense")).toBe(true);
    expect(isDefenseKey("joint_lock_defense")).toBe(true);
    expect(isDefenseKey("defensive_strike")).toBe(false);
    expect(isDefenseKey("block")).toBe(false);

    expect(isCounterKey("wrist_twist_counter")).toBe(true);
    expect(isCounterKey("counter")).toBe(true);
    expect(isCounterKey("gan_reversal_technique")).toBe(true);
    expect(isCounterKey("counterpunch")).toBe(false);
    expect(isCounterKey("counter_strike")).toBe(true);
    expect(isCounterKey("parry_counter")).toBe(true);
  });
});
