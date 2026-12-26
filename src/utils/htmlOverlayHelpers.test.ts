/**
 * Unit tests for Html Overlay Helpers
 * 
 * Tests positioning, bounds checking, z-index management,
 * and text measurement for Three.js Html overlays.
 * 
 * @module utils/htmlOverlayHelpers.test
 */

import { describe, it, expect } from "vitest";
import {
  applyHtmlOverlayStyles,
  calculateDistanceFactor,
} from "./htmlOverlayHelpers";
import { Z_INDEX } from "../types/LayoutTypes";
import { FONT_FAMILY } from "../types/constants";

describe("htmlOverlayHelpers", () => {
  describe("applyHtmlOverlayStyles", () => {
    it("should create non-interactive overlay style", () => {
      const style = applyHtmlOverlayStyles("hud", false);

      expect(style.zIndex).toBe(Z_INDEX.HUD);
      expect(style.pointerEvents).toBe("none");
      expect(style.center).toBe(true);
      expect(style.distanceFactor).toBe(10);
    });

    it("should create interactive overlay style", () => {
      const style = applyHtmlOverlayStyles("modal", true);

      expect(style.zIndex).toBe(Z_INDEX.MODAL);
      expect(style.pointerEvents).toBe("all");
    });

    it("should apply custom distance factor", () => {
      const style = applyHtmlOverlayStyles("hud", false, 15);

      expect(style.distanceFactor).toBe(15);
    });

    it("should apply z-index offset", () => {
      const style = applyHtmlOverlayStyles("hud", false, 10, true, false, 5);

      expect(style.zIndex).toBe(Z_INDEX.HUD + 5);
    });

    it("should enable occlusion when specified", () => {
      const style = applyHtmlOverlayStyles("players", false, 10, true, true);

      expect(style.occlude).toBe(true);
    });

    it("should include GPU acceleration transform", () => {
      const style = applyHtmlOverlayStyles("hud", false);

      expect(style.transform).toBe("translateZ(0)");
    });
  });

  describe("calculateDistanceFactor", () => {
    it("should return different factors for different overlay types", () => {
      const textFactor = calculateDistanceFactor(1920, "text", false);
      const buttonFactor = calculateDistanceFactor(1920, "button", false);
      const panelFactor = calculateDistanceFactor(1920, "panel", false);

      expect(textFactor).toBeLessThan(buttonFactor);
      expect(buttonFactor).toBeLessThan(panelFactor);
    });

    it("should increase factor for mobile", () => {
      const desktop = calculateDistanceFactor(1920, "text", false);
      const mobile = calculateDistanceFactor(1920, "text", true);

      expect(mobile).toBeGreaterThan(desktop);
    });

    it("should adjust for smaller screens", () => {
      const large = calculateDistanceFactor(1920, "text", false);
      const small = calculateDistanceFactor(1024, "text", false);

      expect(small).toBeGreaterThan(large);
    });

    it("should return consistent values for same inputs", () => {
      const factor1 = calculateDistanceFactor(1920, "button", false);
      const factor2 = calculateDistanceFactor(1920, "button", false);

      expect(factor1).toBe(factor2);
    });
  });
});
