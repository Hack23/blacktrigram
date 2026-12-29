/**
 * Tests for the technique → animation resolver.
 *
 * These tests protect against a past regression where display names and broad
 * `/strike/` / `/punch/` rules collapsed stance-specific attacks to generic
 * animations. Resolution now uses only canonical technique IDs.
 *
 * 기술-애니메이션 해결 테스트
 */

import { describe, expect, it } from "vitest";
import { TRIGRAM_TECHNIQUES } from "../../trigram/techniques";
import {
  ALL_ANIMATIONS,
  resolveTechniqueAnimation,
} from "./AnimationRegistry";

describe("resolveTechniqueAnimation", () => {
  it("returns 'jab' for null/undefined input", () => {
    expect(resolveTechniqueAnimation(null)).toBe("jab");
    expect(resolveTechniqueAnimation(undefined)).toBe("jab");
  });

  it("rejects conflicting IDs instead of preferring an alias", () => {
    expect(() => resolveTechniqueAnimation({
      id: "something_else",
      animationId: "geon_heaven_strike",
      name: { english: "Thunder Strike" },
    })).toThrow(/conflicting animationId/);
  });

  it("falls back to id when animationId is absent", () => {
    expect(
      resolveTechniqueAnimation({
        id: "li_temple_strike",
        name: { english: "Temple Strike" },
      }),
    ).toBe("li_temple_strike");
  });

  it("does NOT collapse stance-specific English names to the generic 'jab'", () => {
    // Regression guard: previously "Thunder Strike" matched /strike/ → "jab".
    // In the real code path the resolver receives the full technique object
    // (id/animationId + english name), so it gets the specific animation.
    const techniques = [
      { id: "geon_heaven_strike", name: { english: "Thunder Strike" } },
      { id: "geon_heavenly_fist", name: { english: "Heavenly Fist" } },
      { id: "jin_lightning_flash", name: { english: "Shocking Strike" } },
      { id: "li_nerve_strike", name: { english: "Nerve Strike" } },
    ];
    for (const tech of techniques) {
      const resolved = resolveTechniqueAnimation(tech);
      expect(resolved).not.toBe("jab");
      // And each must also be a registered animation key.
      expect(ALL_ANIMATIONS.has(resolved)).toBe(true);
    }
  });

  it("returns a key registered in ALL_ANIMATIONS for every trigram technique", () => {
    for (const techniques of Object.values(TRIGRAM_TECHNIQUES)) {
      for (const tech of techniques) {
        const anim = resolveTechniqueAnimation(tech);
        expect(ALL_ANIMATIONS.has(anim)).toBe(true);
      }
    }
  });

  it("produces distinct animation keys across distinct technique ids", () => {
    // If every technique maps to the same animation key we have the old bug
    // back. We don't require a strict 1-1 — sharing reasonable base animations
    // (e.g., multiple front kicks reusing "front_kick") is fine — but the set
    // of resolved animations should have more than one element per stance.
    for (const [stance, techniques] of Object.entries(TRIGRAM_TECHNIQUES)) {
      if (techniques.length < 2) continue;
      const resolved = new Set(
        techniques.map((t) => resolveTechniqueAnimation(t)),
      );
      expect(
        resolved.size,
        `Stance ${stance} collapses all techniques to a single animation`,
      ).toBeGreaterThan(1);
    }
  });
});


describe("canonical technique clip registry", () => {
  it("maps every canonical technique ID to a distinct same-ID clip", async () => {
    const { CANONICAL_TECHNIQUE_ID_ANIMATIONS, CANONICAL_TECHNIQUE_IDS } =
      await import("../catalogs/StanceAttackAnimations");
    const clips = new Set();
    for (const id of CANONICAL_TECHNIQUE_IDS) {
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id);
      expect(clip, id).toBeDefined();
      expect(clip!.name).toBe(id);
      expect(resolveTechniqueAnimation({ id })).toBe(id);
      expect(ALL_ANIMATIONS.get(id)).toBe(clip);
      clips.add(clip);
    }
    expect(clips.size).toBe(CANONICAL_TECHNIQUE_IDS.length);
  });

  it("does not use display names or generic types to override a technique", () => {
    expect(resolveTechniqueAnimation({
      id: "geon_heaven_strike",
      animationType: "jab",
      name: { english: "Thunder Strike" },
    })).toBe("geon_heaven_strike");
    expect(resolveTechniqueAnimation({
      id: "ai_basic_attack",
      animationType: "jab",
    })).toBe("jab");
    expect(() => resolveTechniqueAnimation({ id: "unknown_technique" })).toThrow(
      /No animation mapping/,
    );
    expect(() => resolveTechniqueAnimation({
      id: "unknown_technique",
      animationType: "jab",
      name: { english: "Thunder Strike" },
    })).toThrow(/No animation mapping/);
    expect(resolveTechniqueAnimation({
      id: "ai_special_technique",
      animationType: "spinning_hook",
    })).toBe("spinning_hook");
    expect(resolveTechniqueAnimation({
      id: "basic_jab_tae",
      animationType: "jab",
    })).toBe("jab");
    expect(() => resolveTechniqueAnimation({
      id: "basic_jab_unknown",
      animationType: "jab",
    })).toThrow(/No animation mapping/);
  });
});
