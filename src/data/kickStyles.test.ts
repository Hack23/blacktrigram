/**
 * Korean kick-style taxonomy (발차기 유형) — data contract.
 *
 * Pins that every kick in the game resolves to an authentic mechanical style
 * through `src/data/kickStyles.ts`, that the Korean metadata is bilingual and
 * complete, and that the technique IDs referenced by the taxonomy actually
 * exist in the technique data (so combat and training play the right clip).
 *
 * @module data/kickStyles.test
 * @category Tests
 * @korean 발차기유형테스트
 */

import { describe, expect, it } from "vitest";
import {
  KICK_STYLES,
  KICK_STYLE_BY_ANIMATION_KEY,
  KICK_STYLE_BY_TECHNIQUE_ID,
  KICK_STYLE_INFO,
  getKickFamily,
  getKickSpin,
  getKickStyle,
  getKickStyleLabel,
  getTechniqueIdsForKickStyle,
  isAerialKickStyle,
  isSpinningKickStyle,
} from "./kickStyles";
import { getAllTechniques } from "@/systems/trigram/techniques";
import { DARK_OPS_TECHNIQUES } from "@/systems/trigram/techniques/DarkOpsTechniques";
import { getCanonicalCombatFamily } from "@/systems/animation/catalogs/StanceAttackAnimations";

const ALL_TECHNIQUES = [...getAllTechniques(), ...DARK_OPS_TECHNIQUES];

describe("kick style taxonomy (발차기 유형)", () => {
  it("covers 25 distinct styles", () => {
    expect(KICK_STYLES).toHaveLength(25);
    expect(new Set(KICK_STYLES).size).toBe(KICK_STYLES.length);
    expect(Object.keys(KICK_STYLE_INFO)).toHaveLength(KICK_STYLES.length);
  });

  it("gives every style bilingual, sourced mechanics", () => {
    for (const style of KICK_STYLES) {
      const info = KICK_STYLE_INFO[style];
      expect(info.korean, `${style} 한글`).toMatch(/[\uac00-\ud7af]/);
      expect(info.romanized.length, `${style} romanization`).toBeGreaterThan(2);
      expect(info.romanized, `${style} romanization is ascii`).toMatch(
        /^[a-z-]+$/,
      );
      expect(info.english.length, `${style} english`).toBeGreaterThan(3);
      expect(["low", "mid", "high"]).toContain(info.height);
      expect(
        ["ball", "instep", "blade", "heel", "sole", "shin", "knee"],
      ).toContain(info.foot);
      expect(["left", "right", "both"]).toContain(info.leg);
      expect(["kick", "low_kick", "knee"]).toContain(info.family);
      expect(
        ["linear", "lateral", "rising", "descending", "rotational"],
      ).toContain(info.arc);
      expect(info.principle.korean.length, `${style} principle 한국어`).toBeGreaterThan(
        10,
      );
      expect(
        info.principle.korean,
        `${style} principle is Korean`,
      ).toMatch(/[\uac00-\ud7af]/);
      expect(info.principle.english.length).toBeGreaterThan(20);
    }
  });

  it("only rotational styles turn the whole body, and only aerial styles jump", () => {
    const spinning = KICK_STYLES.filter(isSpinningKickStyle);
    expect(spinning.sort()).toEqual(
      ["back", "spinning_heel", "spinning_hook", "tornado"].sort(),
    );
    for (const style of spinning) {
      // 뒤차기 is a half turn: the back has to face the target, not a full revolution.
      const expected = style === "back" ? Math.PI : Math.PI * 2;
      expect(getKickSpin(style)).toBeCloseTo(expected, 8);
      expect(KICK_STYLE_INFO[style].arc).toBe("rotational");
    }
    const aerial = KICK_STYLES.filter(isAerialKickStyle);
    expect(aerial.sort()).toEqual(
      ["flying_side", "jumping_front", "tornado", "knee_flying", "spinning_hook", "spinning_heel"].sort(),
    );
    for (const style of KICK_STYLES) {
      if (!spinning.includes(style)) expect(getKickSpin(style)).toBe(0);
    }
  });

  it("kicks with the rear leg, except footwork and knee strikes", () => {
    for (const style of KICK_STYLES) {
      const info = KICK_STYLE_INFO[style];
      const leadLeg = style === "footwork" || info.family === "knee";
      expect(info.leg, style).toBe(leadLeg ? "right" : "left");
    }
  });

  it("keeps each style's family and striking surface coherent with its arc", () => {
    expect(KICK_STYLE_INFO.axe.arc).toBe("descending");
    expect(KICK_STYLE_INFO.axe.foot).toBe("heel");
    expect(KICK_STYLE_INFO.axe.height).toBe("high");
    expect(KICK_STYLE_INFO.roundhouse.arc).toBe("lateral");
    expect(KICK_STYLE_INFO.roundhouse.foot).toBe("instep");
    expect(KICK_STYLE_INFO.side.foot).toBe("blade");
    expect(KICK_STYLE_INFO.push.foot).toBe("sole");
    expect(KICK_STYLE_INFO.knee.family).toBe("knee");
    expect(KICK_STYLE_INFO.low.family).toBe("low_kick");
    expect(KICK_STYLE_INFO.sweep.family).toBe("low_kick");
    expect(KICK_STYLE_INFO.stomp.family).toBe("kick");
  });
});

describe("kick style resolution", () => {
  it("resolves every mapped technique id to its authored style", () => {
    for (const [id, style] of Object.entries(KICK_STYLE_BY_TECHNIQUE_ID)) {
      expect(getKickStyle(id), id).toBe(style);
      expect(getKickFamily(id), id).toBe(KICK_STYLE_INFO[style].family);
    }
  });

  it("resolves every mapped animation key to its authored style", () => {
    for (const [key, style] of Object.entries(KICK_STYLE_BY_ANIMATION_KEY)) {
      expect(getKickStyle(key), key).toBe(style);
    }
  });

  it("maps the technique IDs that actually exist in the game data", () => {
    const ids = new Set(ALL_TECHNIQUES.map((technique) => technique.id));
    const missing = Object.keys(KICK_STYLE_BY_TECHNIQUE_ID).filter(
      (id) => !ids.has(id),
    );
    expect(missing).toEqual([]);
  });

  it("styles every technique that declares itself a kick", () => {
    const unstyled = ALL_TECHNIQUES.filter((technique) => {
      const kicks =
        String(technique.type) === "kick" ||
        technique.reachConfig?.techniqueType === "kick";
      return kicks && getKickStyle(technique.id) === null;
    }).map((technique) => technique.id);
    expect(unstyled).toEqual([]);
  });

  it("agrees with the canonical combat family for every kick technique", () => {
    for (const technique of ALL_TECHNIQUES) {
      const family = getKickFamily(technique.id);
      if (!family) continue;
      expect(family, technique.id).toBe(getCanonicalCombatFamily(technique.id));
    }
  });

  it("never mistakes a punch, throw, lock, block, or stance for a kick", () => {
    const notKicks = [
      "jab",
      "cross",
      "hook",
      "uppercut",
      "palm_strike",
      "spear_hand_strike",
      "ear_strike",
      "temple_strike",
      "elbow_strike",
      "mountain_breaker",
      "slam",
      "hip_throw",
      "sacrifice_throw",
      "small_circle_lock",
      "wrist_lock",
      "silent_carotid",
      "iron_block",
      "fortress_counter_strike",
      "son_spinning_elbow",
      "spinning_backfist",
      "musa_thunder_strike",
      "tae_shoulder_lock",
      "gam_flowing_block",
    ];
    for (const key of notKicks) {
      expect(getKickStyle(key), key).toBeNull();
    }
  });

  it("treats a knee strike as a knee and a knee-high kick as a kick", () => {
    expect(getKickFamily("knee_kick")).toBe("knee");
    expect(getKickFamily("jin_knee_strike")).toBe("knee");
    expect(getKickFamily("roundhouse_kick")).toBe("kick");
  });

  it("labels a style bilingually and lists its techniques", () => {
    expect(getKickStyleLabel("axe")).toBe("내려차기 · Axe Kick");
    expect(getTechniqueIdsForKickStyle("tornado")).toEqual(["jin_tornado_kick"]);
    expect(getTechniqueIdsForKickStyle("axe")).toEqual(["geon_axe_kick"]);
    expect(getTechniqueIdsForKickStyle("low")).toEqual([
      "son_sweeping_low_kick",
    ]);
    // Low kicks target four different surfaces, so each keeps its own style.
    expect(getTechniqueIdsForKickStyle("low_achilles")).toEqual([
      "darkops_achilles_sever",
    ]);
    expect(getTechniqueIdsForKickStyle("low_femoral")).toEqual([
      "darkops_femoral_nerve_strike",
    ]);
  });
});
