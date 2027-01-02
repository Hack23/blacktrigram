/**
 * Tests for the localization module.
 *
 * Covers the bilingual formatting helpers, the `t()` accessor and — most
 * importantly — the catalog integrity invariant that every HUD message
 * contains both Korean Hangul and English.
 */

import { describe, expect, it } from "vitest";
import {
  bilingual,
  formatBilingual,
  formatBilingualText,
  getMessage,
  HUD_MESSAGES,
  interpolate,
  SEVERITY_LABELS,
  t,
  type MessageKey,
} from "../index";

const HANGUL = /[가-힣]/;
const LATIN = /[A-Za-z]/;

describe("formatBilingualText", () => {
  it("joins Korean and English with a pipe by default", () => {
    expect(formatBilingualText("체력", "Health")).toBe("체력 | Health");
  });

  it("supports parentheses, bracket and slash separators", () => {
    expect(formatBilingualText("공격", "Attack", "parentheses")).toBe(
      "공격 (Attack)",
    );
    expect(formatBilingualText("공격", "Attack", "bracket")).toBe(
      "공격 [Attack]",
    );
    expect(formatBilingualText("공격", "Attack", "slash")).toBe(
      "공격 / Attack",
    );
  });

  it("is exposed through the bilingual shorthand", () => {
    expect(bilingual("방어", "Defense")).toBe("방어 | Defense");
  });
});

describe("formatBilingual", () => {
  it("formats a BilingualText pair", () => {
    expect(formatBilingual({ korean: "기력", english: "Stamina" })).toBe(
      "기력 | Stamina",
    );
  });
});

describe("interpolate", () => {
  it("replaces {token} placeholders with provided values", () => {
    expect(interpolate("라운드 {round} 시작", { round: 3 })).toBe(
      "라운드 3 시작",
    );
  });

  it("leaves unknown placeholders untouched", () => {
    expect(interpolate("라운드 {round} {missing}", { round: 2 })).toBe(
      "라운드 2 {missing}",
    );
  });
});

describe("t", () => {
  it("resolves a key to a pipe-joined bilingual string", () => {
    expect(t("combat.round")).toBe("라운드 | Round");
  });

  it("substitutes interpolation variables in both languages", () => {
    expect(t("combat.roundStarting", { round: 4 })).toBe(
      "라운드 4 시작 중 | Round 4 starting",
    );
  });

  it("supports custom separators", () => {
    expect(t("common.close", undefined, "slash")).toBe("닫기 / Close");
  });

  it("getMessage returns the raw pair with variables applied", () => {
    expect(getMessage("combat.roundStarting", { round: 2 })).toEqual({
      korean: "라운드 2 시작 중",
      english: "Round 2 starting",
    });
  });
});

describe("HUD_MESSAGES catalog integrity", () => {
  const keys = Object.keys(HUD_MESSAGES) as MessageKey[];

  it("is non-empty", () => {
    expect(keys.length).toBeGreaterThan(0);
  });

  it.each(keys)("message %s has both Hangul and English", (key) => {
    const message = HUD_MESSAGES[key];
    expect(message.korean.trim(), `${key}: korean must not be empty`).not.toBe(
      "",
    );
    expect(
      message.english.trim(),
      `${key}: english must not be empty`,
    ).not.toBe("");
    expect(HANGUL.test(message.korean), `${key}: korean must contain Hangul`).toBe(
      true,
    );
    expect(
      LATIN.test(message.english),
      `${key}: english must contain Latin letters`,
    ).toBe(true);
  });

  it("does not let English bleed into the Korean field or vice versa", () => {
    for (const key of keys) {
      const { korean, english } = HUD_MESSAGES[key];
      expect(
        HANGUL.test(english),
        `${key}: english field must not contain Hangul`,
      ).toBe(false);
      // Korean fields may include numerals/symbols but must stay Hangul-led.
      expect(
        HANGUL.test(korean),
        `${key}: korean field must contain Hangul`,
      ).toBe(true);
    }
  });

  it("uses only valid interpolation tokens", () => {
    const validToken = /^\w+$/;
    for (const key of keys) {
      const message = HUD_MESSAGES[key];
      for (const text of [message.korean, message.english]) {
        const tokens = text.match(/\{(\w+)\}/g) ?? [];
        for (const token of tokens) {
          expect(validToken.test(token.slice(1, -1)), `${key}: bad token`).toBe(
            true,
          );
        }
      }
    }
  });
});

describe("SEVERITY_LABELS", () => {
  it("covers every vital point severity with a bilingual label", () => {
    for (const [severity, label] of Object.entries(SEVERITY_LABELS)) {
      expect(HANGUL.test(label.korean), severity).toBe(true);
      expect(LATIN.test(label.english), severity).toBe(true);
    }
  });
});

describe("newly localized HUD messages", () => {
  it("renders the combo counter label bilingual via t()", () => {
    expect(t("combat.combo")).toBe("연속 타격! | HIT COMBO!");
  });

  it("renders combo milestone labels bilingual via t()", () => {
    expect(t("combat.comboGreat")).toBe("훌륭합니다! | Great!");
    expect(t("combat.comboAmazing")).toBe("놀라운 연속 공격! | Amazing!");
    expect(t("combat.comboLegendary")).toBe("전설적인 공격! | Legendary!");
    expect(t("combat.comboGodlike")).toBe("신의 일격! | GODLIKE!");
  });

  it("renders the counter-opportunity label bilingual via t()", () => {
    expect(t("combat.counterOpportunity")).toBe(
      "반격 기회 | Counter Opportunity",
    );
  });

  it("renders the health and stamina bar labels bilingual via t()", () => {
    expect(t("combat.health")).toBe("체력 | Health");
    expect(t("combat.stamina")).toBe("기력 | Stamina");
  });

  it("renders vital-point region options bilingual via t()", () => {
    expect(t("vitalPoint.regionAll")).toBe("전체 | All Regions");
    expect(t("vitalPoint.regionHead")).toBe("머리 | Head");
    expect(t("vitalPoint.regionTorso")).toBe("몸통 | Torso");
    expect(t("vitalPoint.regionArms")).toBe("팔 | Arms");
    expect(t("vitalPoint.regionLegs")).toBe("다리 | Legs");
  });

  it("renders vital-point control labels bilingual via t()", () => {
    expect(t("vitalPoint.displayOptions")).toBe("표시 옵션 | Display Options");
    expect(t("vitalPoint.showLabels")).toBe("라벨 표시 | Show Labels");
    expect(t("vitalPoint.animations")).toBe("애니메이션 | Animations");
    expect(t("vitalPoint.search")).toBe("검색 | Search");
    expect(t("vitalPoint.resetFilters")).toBe("필터 초기화 | Reset Filters");
    expect(t("vitalPoint.scale")).toBe("크기 | Scale");
  });

  it("renders the splash dojang title and menu label bilingual via t()", () => {
    expect(t("splash.dojang")).toBe("한국 무예 도장 | Korean Martial Arts Dojang");
    expect(t("training.menu")).toBe("메뉴 | Menu");
  });

  it("renders audio quick-settings labels bilingual via t()", () => {
    expect(t("audio.sfxVolume")).toBe("효과음 | SFX Volume");
    expect(t("audio.musicVolume")).toBe("음악 | Music Volume");
    expect(t("audio.muteAll")).toBe("음소거 | Mute All");
  });
});

