import { describe, it, expect } from "vitest";
import { resolveAssetPath } from "./assetConfig";

describe("assetConfig", () => {
  describe("resolveAssetPath", () => {
    it("returns path unchanged when no base path set", () => {
      expect(resolveAssetPath("/assets/audio/music/intro_theme.mp3")).toBe(
        "/assets/audio/music/intro_theme.mp3",
      );
    });

    it("normalizes missing leading slash when no base path set", () => {
      expect(resolveAssetPath("assets/audio/music/intro_theme.mp3")).toBe(
        "/assets/audio/music/intro_theme.mp3",
      );
    });

  });
});
