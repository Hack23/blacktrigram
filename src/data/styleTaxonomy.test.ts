/**
 * Discipline taxonomy conformance (관절기 · 던지기 · 막기 · 팔꿈치 유형).
 *
 * Every Korean discipline table on top of `styleCore` must satisfy the same
 * contract: bilingual named styles attributed to a known Korean art, a reverse
 * index that round-trips, keyword fallbacks for keys no table lists, and a
 * defence carve-out so a block never masquerades as the technique it stops.
 * The table adapters below keep that contract in one place instead of four
 * near-identical suites.
 */

import { describe, expect, it } from "vitest";
import {
  DEFENSE_STYLE_BY_TECHNIQUE_ID,
  DEFENSE_STYLES,
  DEFENSE_STYLE_INFO,
  getDefenseStyle,
  getDefenseStyleLabel,
  getTechniqueIdsForDefenseStyle,
} from "./defenseStyles";
import {
  ELBOW_STYLE_BY_TECHNIQUE_ID,
  ELBOW_STYLES,
  ELBOW_STYLE_INFO,
  getElbowStyle,
  getElbowStyleLabel,
  getTechniqueIdsForElbowStyle,
} from "./elbowStyles";
import {
  GRAPPLE_STYLES,
  GRAPPLE_STYLE_BY_TECHNIQUE_ID,
  GRAPPLE_STYLE_INFO,
  getGrappleStyle,
  getGrappleStyleLabel,
  getTechniqueIdsForGrappleStyle,
} from "./grappleStyles";
import { KOREAN_ART_SOURCES, normalizeStyleKey } from "./styleCore";
import {
  THROW_STYLES,
  THROW_STYLE_BY_TECHNIQUE_ID,
  THROW_STYLE_INFO,
  getTechniqueIdsForThrowStyle,
  getThrowStyle,
  getThrowStyleLabel,
} from "./throwStyles";

interface Taxonomy<Style extends string> {
  /** Discipline name for readable assertions */
  readonly name: string;
  /** Every style in table order */
  readonly styles: readonly Style[];
  /** Authored metadata */
  readonly info: Readonly<Record<Style, { korean: string; english: string; romanized: string; sourceArt: string; principle: { korean: string; english: string } }>>;
  /** Technique IDs authored on this discipline */
  readonly techniqueIds: Readonly<Record<string, Style>>;
  /** Resolver */
  readonly resolve: (key: string | null | undefined) => Style | null;
  /** Bilingual label */
  readonly label: (style: Style) => string;
  /** Reverse index */
  readonly idsFor: (style: Style) => readonly string[];
  /** A key that only the keyword fallback can resolve, and its expected style */
  readonly keywordProbe: readonly [string, Style];
}

const TAXONOMIES: readonly Taxonomy<string>[] = [
  {
    name: "grapple (관절기)",
    styles: GRAPPLE_STYLES,
    info: GRAPPLE_STYLE_INFO,
    techniqueIds: GRAPPLE_STYLE_BY_TECHNIQUE_ID,
    resolve: getGrappleStyle,
    label: getGrappleStyleLabel,
    idsFor: getTechniqueIdsForGrappleStyle,
    keywordProbe: ["hapkido_small_circle_variant", "small_circle"],
  },
  {
    name: "throw (던지기)",
    styles: THROW_STYLES,
    info: THROW_STYLE_INFO,
    techniqueIds: THROW_STYLE_BY_TECHNIQUE_ID,
    resolve: getThrowStyle,
    label: getThrowStyleLabel,
    idsFor: getTechniqueIdsForThrowStyle,
    keywordProbe: ["trainer_hip_wheel", "hip_throw"],
  },
  {
    name: "defence (막기)",
    styles: DEFENSE_STYLES,
    info: DEFENSE_STYLE_INFO,
    techniqueIds: DEFENSE_STYLE_BY_TECHNIQUE_ID,
    resolve: getDefenseStyle,
    label: getDefenseStyleLabel,
    idsFor: getTechniqueIdsForDefenseStyle,
    keywordProbe: ["gan_high_block", "high_block"],
  },
  {
    name: "elbow (팔꿈치)",
    styles: ELBOW_STYLES,
    info: ELBOW_STYLE_INFO,
    techniqueIds: ELBOW_STYLE_BY_TECHNIQUE_ID,
    resolve: getElbowStyle,
    label: getElbowStyleLabel,
    idsFor: getTechniqueIdsForElbowStyle,
    keywordProbe: ["son_spinning_back_elbow", "back"],
  },
];

describe.each(TAXONOMIES)("$name taxonomy", (taxonomy) => {
  it("declares every style exactly once with metadata", () => {
    expect(new Set(taxonomy.styles).size).toBe(taxonomy.styles.length);
    expect(Object.keys(taxonomy.info).sort()).toEqual([...taxonomy.styles].sort());
  });

  it("names every style bilingually after a Korean art", () => {
    const koreanNames = new Set<string>();
    for (const style of taxonomy.styles) {
      const info = taxonomy.info[style];
      expect(info.korean, `${style} Hangul`).toMatch(/[\uAC00-\uD7A3]/);
      expect(info.english, `${style} English`).toMatch(/^[A-Z][\w &'-]+$/);
      expect(info.romanized, `${style} romanization`).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(KOREAN_ART_SOURCES).toContain(info.sourceArt);
      expect(info.principle.korean).toMatch(/[\uAC00-\uD7A3]/);
      expect(info.principle.english.length).toBeGreaterThan(15);
      expect(koreanNames.has(info.korean), `${style} duplicate Hangul`).toBe(false);
      koreanNames.add(info.korean);
    }
  });

  it("labels a style as Hangul · English", () => {
    for (const style of taxonomy.styles) {
      const info = taxonomy.info[style];
      expect(taxonomy.label(style)).toBe(`${info.korean} · ${info.english}`);
    }
  });

  it("round-trips its reverse index and resolves keyword fallbacks", () => {
    let indexed = 0;
    for (const style of taxonomy.styles) {
      for (const id of taxonomy.idsFor(style)) {
        expect(taxonomy.resolve(id), `${id} → ${style}`).toBe(style);
        indexed += 1;
      }
    }
    expect(indexed).toBe(Object.keys(taxonomy.techniqueIds).length);
    const [key, style] = taxonomy.keywordProbe;
    expect(taxonomy.resolve(key)).toBe(style);
  });

  it("normalises keys before lookup", () => {
    const [key, style] = taxonomy.keywordProbe;
    expect(taxonomy.resolve(normalizeStyleKey(key))).toBe(style);
    expect(taxonomy.resolve(`  ${key.toUpperCase()}  `)).toBe(style);
    expect(taxonomy.resolve("")).toBeNull();
    expect(taxonomy.resolve(null)).toBeNull();
  });

  it("never claims a defence key", () => {
    if (taxonomy.name.startsWith("defence")) return;
    expect(taxonomy.resolve("wrist_lock_defense")).toBeNull();
    expect(taxonomy.resolve("takedown_defense")).toBeNull();
  });
});

describe("defence carve-out across disciplines (방어 우선)", () => {
  it("lets only the defence table claim a defence key", () => {
    expect(getDefenseStyle("joint_lock_defense")).toBe("catch");
    expect(getGrappleStyle("joint_lock_defense")).toBeNull();
    expect(getThrowStyle("takedown_defense")).toBeNull();
    expect(getElbowStyle("elbow_lock_defense")).toBeNull();
  });

  it("distinguishes a block from the parry that answers it", () => {
    expect(getDefenseStyle("low_block")).toBe("low_block");
    expect(getDefenseStyle("parry")).toBe("parry");
    expect(getDefenseStyle("continuous_deflection")).toBe("deflection");
    expect(getDefenseStyle("takedown_counter")).toBe("catch");
  });
});
