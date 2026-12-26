/**
 * Tests for Korean theme helper utilities
 */

import { describe, it, expect, vi } from "vitest";
import {
  formatBilingualText,
  getResponsiveSpacing,
  getEnhancedKoreanOverlayStyles,
  getKoreanButtonWithGlow,
  getButtonVisualEffectsOnly,
} from "./koreanThemeHelpers";
import { KOREAN_COLORS, FONT_FAMILY } from "../types/constants";
import { SPACING, BORDER_RADIUS } from "../types/constants/ui";

describe("koreanThemeHelpers", () => {
  describe("formatBilingualText", () => {
    it("should format text with pipe separator", () => {
      const result = formatBilingualText("체력", "Health", "pipe");
      expect(result).toBe("체력 | Health");
    });

    it("should format text with parentheses", () => {
      const result = formatBilingualText("공격", "Attack", "parentheses");
      expect(result).toBe("공격 (Attack)");
    });

    it("should format text with brackets", () => {
      const result = formatBilingualText("방어", "Defense", "bracket");
      expect(result).toBe("방어 [Defense]");
    });

    it("should format text with slash", () => {
      const result = formatBilingualText("속도", "Speed", "slash");
      expect(result).toBe("속도 / Speed");
    });

    it("should default to pipe format", () => {
      const result = formatBilingualText("힘", "Strength");
      expect(result).toBe("힘 | Strength");
    });

    it("should handle empty strings", () => {
      const result = formatBilingualText("", "", "pipe");
      expect(result).toBe(" | ");
    });
  });

  describe("getResponsiveSpacing", () => {
    it("should return desktop spacing", () => {
      expect(getResponsiveSpacing("xs", false)).toBe(SPACING.XS);
      expect(getResponsiveSpacing("sm", false)).toBe(SPACING.SM);
      expect(getResponsiveSpacing("md", false)).toBe(SPACING.MD);
      expect(getResponsiveSpacing("lg", false)).toBe(SPACING.LG);
      expect(getResponsiveSpacing("xl", false)).toBe(SPACING.XL);
      expect(getResponsiveSpacing("xxl", false)).toBe(SPACING.XXL);
    });

    it("should return mobile-scaled spacing (87.5%)", () => {
      const mobileScale = 0.875;

      expect(getResponsiveSpacing("xs", true)).toBe(
        Math.round(SPACING.XS * mobileScale)
      );
      expect(getResponsiveSpacing("md", true)).toBe(
        Math.round(SPACING.MD * mobileScale)
      );
      expect(getResponsiveSpacing("xl", true)).toBe(
        Math.round(SPACING.XL * mobileScale)
      );
    });

    it("should default to desktop spacing when isMobile is not provided", () => {
      expect(getResponsiveSpacing("md")).toBe(SPACING.MD);
    });

    it("should handle case conversion internally", () => {
      // Function converts lowercase to uppercase internally
      expect(getResponsiveSpacing("md", false)).toBe(SPACING.MD);
      expect(getResponsiveSpacing("lg", false)).toBe(SPACING.LG);
    });

    it("should warn and fallback on invalid size", () => {
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const result = getResponsiveSpacing("invalid" as any, false);

      expect(result).toBe(SPACING.MD);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Invalid spacing size")
      );

      consoleSpy.mockRestore();
    });

    it("should handle mobile scaling for invalid size fallback", () => {
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const result = getResponsiveSpacing("invalid" as any, true);

      expect(result).toBe(Math.round(SPACING.MD * 0.875));

      consoleSpy.mockRestore();
    });
  });

  describe("getEnhancedKoreanOverlayStyles", () => {
    it("should return enhanced overlay styles with default options", () => {

      const styles = getEnhancedKoreanOverlayStyles({});

      expect(styles).toHaveProperty("backgroundColor");
      expect(styles).toHaveProperty("border");
      expect(styles).toHaveProperty("borderRadius");
      expect(styles).toHaveProperty("boxShadow");
      expect(styles.fontFamily).toBe(FONT_FAMILY.KOREAN);
    });

    it("should support custom opacity", () => {

      const styles = getEnhancedKoreanOverlayStyles({ opacity: 0.5 });

      expect(styles.backgroundColor).toContain("0.5");
    });

    it("should include neon glow effect based on intensity", () => {

      const stylesSubtle = getEnhancedKoreanOverlayStyles({ glowIntensity: "subtle" });
      const stylesStrong = getEnhancedKoreanOverlayStyles({ glowIntensity: "strong" });

      expect(stylesSubtle.boxShadow).toBeDefined();
      expect(stylesStrong.boxShadow).toBeDefined();
      expect(stylesStrong.boxShadow?.length ?? 0).toBeGreaterThan(stylesSubtle.boxShadow?.length ?? 0);
    });

    it("should include backdrop blur when enabled", () => {

      const styles = getEnhancedKoreanOverlayStyles({ includeBackdropBlur: true });

      expect(styles.backdropFilter).toBeDefined();
      expect(styles.backdropFilter).toContain("blur");
    });

    it("should include gradient when enabled", () => {

      const styles = getEnhancedKoreanOverlayStyles({ includeGradient: true });

      expect(styles.background).toBeDefined();
    });

    it("should support custom depth layers", () => {

      const styles2 = getEnhancedKoreanOverlayStyles({ depthLayers: 2 });
      const styles4 = getEnhancedKoreanOverlayStyles({ depthLayers: 4 });

      expect(styles2.boxShadow).toBeDefined();
      expect(styles4.boxShadow).toBeDefined();
    });
  });

  describe("getKoreanButtonWithGlow", () => {
    it("should return button styles with glow effect", () => {
      
      const styles = getKoreanButtonWithGlow({ variant: "primary" });

      expect(styles).toHaveProperty("backgroundColor");
      expect(styles).toHaveProperty("border");
      expect(styles).toHaveProperty("color");
      expect(styles).toHaveProperty("boxShadow");
      expect(styles).toHaveProperty("transition");
      expect(styles.fontFamily).toBe(FONT_FAMILY.KOREAN);
    });

    it("should support different variants", () => {

      const primaryStyles = getKoreanButtonWithGlow({ variant: "primary" });
      const secondaryStyles = getKoreanButtonWithGlow({ variant: "secondary" });
      const dangerStyles = getKoreanButtonWithGlow({ variant: "danger" });

      expect(primaryStyles.backgroundColor).toBeDefined();
      expect(secondaryStyles.backgroundColor).toBeDefined();
      expect(dangerStyles.backgroundColor).toBeDefined();
      // Variants differ by border color, not background
      expect(primaryStyles.border).not.toBe(secondaryStyles.border);
    });

    it("should enhance glow on hover", () => {
      
      const normalStyles = getKoreanButtonWithGlow({ variant: "primary", isHovered: false });
      const hoverStyles = getKoreanButtonWithGlow({ variant: "primary", isHovered: true });

      expect(normalStyles.boxShadow).toBeDefined();
      expect(hoverStyles.boxShadow).toBeDefined();
      expect(hoverStyles.transform).toContain("scale");
    });

    it("should show pressed state", () => {
      const pressedStyles = getKoreanButtonWithGlow({ variant: "primary", isPressed: true });

      expect(pressedStyles.transform).toContain("scale");
    });

    it("should show focused state", () => {
      const focusedStyles = getKoreanButtonWithGlow({ variant: "primary", isFocused: true });

      expect(focusedStyles.boxShadow).toBeDefined();
    });

    it("should support different glow intensities", () => {
      
      const subtleGlow = getKoreanButtonWithGlow({ variant: "primary", glowIntensity: "subtle" });
      const strongGlow = getKoreanButtonWithGlow({ variant: "primary", glowIntensity: "strong" });

      expect(subtleGlow.boxShadow).toBeDefined();
      expect(strongGlow.boxShadow).toBeDefined();
    });

    it("should support different hover animations", () => {
      
      const glowAnimation = getKoreanButtonWithGlow({ variant: "primary", isHovered: true, hoverAnimation: "glow" });
      const scaleAnimation = getKoreanButtonWithGlow({ variant: "primary", isHovered: true, hoverAnimation: "scale" });
      const combinedAnimation = getKoreanButtonWithGlow({ variant: "primary", isHovered: true, hoverAnimation: "combined" });

      expect(glowAnimation.transform).toBeDefined();
      expect(scaleAnimation.transform).toContain("scale");
      expect(combinedAnimation.transform).toContain("scale");
    });
  });

  describe("getButtonVisualEffectsOnly", () => {
    it("should return only visual effect properties", () => {
      const visualEffects = getButtonVisualEffectsOnly({ 
        variant: "primary", 
        glowIntensity: "strong" 
      });

      // Should have visual effects
      expect(visualEffects).toHaveProperty("boxShadow");
      expect(visualEffects).toHaveProperty("transition");
      expect(visualEffects).toHaveProperty("textShadow");
      // transform may be undefined if not hovered, so we just check the property exists
      expect("transform" in visualEffects).toBe(true);

      // Should NOT have color-related properties
      expect(visualEffects).not.toHaveProperty("color");
      expect(visualEffects).not.toHaveProperty("background");
      expect(visualEffects).not.toHaveProperty("border");
      expect(visualEffects).not.toHaveProperty("backgroundColor");
      expect(visualEffects).not.toHaveProperty("borderColor");
    });

    it("should preserve visual effects from different configurations", () => {
      const normalEffects = getButtonVisualEffectsOnly({ 
        variant: "primary", 
        isHovered: false,
        glowIntensity: "medium" 
      });
      const hoveredEffects = getButtonVisualEffectsOnly({ 
        variant: "primary", 
        isHovered: true,
        glowIntensity: "strong",
        hoverAnimation: "combined"
      });

      // Both should have visual effects but with different values
      expect(normalEffects.boxShadow).toBeDefined();
      expect(hoveredEffects.boxShadow).toBeDefined();
      expect(normalEffects.boxShadow).not.toBe(hoveredEffects.boxShadow);
      
      // Hovered should have transform animation
      expect(hoveredEffects.transform).toBeDefined();
    });
  });

});
