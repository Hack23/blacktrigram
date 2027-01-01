/**
 * Tests for KoreanCulture static data and phrases.
 *
 * Replaces the previous placeholder ("module exports something") test
 * with contract checks: every stance has bilingual philosophy text,
 * martial values/terms are complete, and the phrase providers return
 * well-formed KoreanText.
 */

import { describe, expect, it } from "vitest";
import { TrigramStance } from "@/types/common";
import { KoreanCulture } from "./KoreanCulture";

describe("KoreanCulture trigram philosophy", () => {
  it("covers all eight stances with bilingual text", () => {
    const stances = Object.values(TrigramStance);
    expect(Object.keys(KoreanCulture.TRIGRAM_PHILOSOPHY).sort()).toEqual(
      [...stances].sort(),
    );

    for (const stance of stances) {
      const text = KoreanCulture.TRIGRAM_PHILOSOPHY[stance];
      expect(text.korean.trim(), stance).not.toBe("");
      expect(text.english.trim(), stance).not.toBe("");
      // Philosophy entries are display text, not identifiers.
      expect(text.korean, stance).not.toBe(text.english);
    }
  });

  it("getStanceWisdom returns the philosophy entry for a stance", () => {
    for (const stance of Object.values(TrigramStance)) {
      expect(KoreanCulture.getStanceWisdom(stance)).toBe(
        KoreanCulture.TRIGRAM_PHILOSOPHY[stance],
      );
    }
  });
});

describe("KoreanCulture martial values and terms", () => {
  it("defines the six traditional martial values bilingually", () => {
    const values = KoreanCulture.MARTIAL_VALUES;
    expect(Object.keys(values).sort()).toEqual([
      "discipline",
      "honor",
      "loyalty",
      "perseverance",
      "respect",
      "righteousness",
    ]);
    for (const entry of Object.values(values)) {
      expect(entry.korean.trim()).not.toBe("");
      expect(entry.english.trim()).not.toBe("");
    }
    expect(values.honor).toEqual({ korean: "명예", english: "Honor" });
  });

  it("defines complete technique, body-part, and concept terminology", () => {
    const terms = KoreanCulture.MARTIAL_TERMS;
    expect(Object.keys(terms.techniques).sort()).toEqual([
      "block",
      "lock",
      "pressure",
      "strike",
      "throw",
    ]);
    expect(Object.keys(terms.body_parts).sort()).toEqual([
      "arm",
      "head",
      "leg",
      "neck",
      "torso",
    ]);
    expect(Object.keys(terms.concepts).sort()).toEqual([
      "balance",
      "center",
      "flow",
      "harmony",
      "ki",
    ]);

    for (const group of [terms.techniques, terms.body_parts, terms.concepts]) {
      for (const entry of Object.values(group)) {
        expect(entry.korean.trim()).not.toBe("");
        expect(entry.english.trim()).not.toBe("");
      }
    }
  });
});

describe("KoreanCulture phrases", () => {
  it("provides the greeting and respect phrases", () => {
    expect(KoreanCulture.getMartialGreeting()).toEqual({
      korean: "태권도!",
      english: "Taekwondo!",
    });
    expect(KoreanCulture.getRespectPhrase()).toEqual({
      korean: "경례!",
      english: "Bow with respect!",
    });
  });

  it("provides multiple distinct motivation phrases", () => {
    const phrases = KoreanCulture.getMotivationPhrases();
    expect(phrases.length).toBeGreaterThanOrEqual(3);
    for (const phrase of phrases) {
      expect(phrase.korean.trim()).not.toBe("");
      expect(phrase.english.trim()).not.toBe("");
    }
    const koreanPhrases = phrases.map((phrase) => phrase.korean);
    expect(new Set(koreanPhrases).size).toBe(koreanPhrases.length);
  });
});
