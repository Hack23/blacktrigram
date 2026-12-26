/**
 * Tests for responsive layout utilities
 */

import { describe, expect, it } from 'vitest';
import {
  BREAKPOINTS,
  calculateHUDHeight,
  calculateProgressBarSize,
  getHUDHeight,
  getResponsiveFontSize,
  getResponsivePadding,
  getResponsiveSize,
  isValidTouchTarget,
  parsePercentageToRatio,
  shouldShowMobileControls,
} from './responsiveLayout';

describe('responsiveLayout utilities', () => {
  describe('parsePercentageToRatio', () => {
    it('should convert percentage strings to decimal ratios', () => {
      expect(parsePercentageToRatio('70%')).toBe(0.7);
      expect(parsePercentageToRatio('100%')).toBe(1);
    });

    it('should fall back to full width for invalid percentage strings', () => {
      expect(parsePercentageToRatio('auto')).toBe(1);
      expect(parsePercentageToRatio('70')).toBe(1);
      expect(parsePercentageToRatio('70px')).toBe(1);
      expect(parsePercentageToRatio('')).toBe(1);
    });
  });

  describe('isValidTouchTarget', () => {
    it('should validate minimum touch target size (44x44px)', () => {
      expect(isValidTouchTarget(44, 44)).toBe(true);
      expect(isValidTouchTarget(50, 50)).toBe(true);
      expect(isValidTouchTarget(60, 60)).toBe(true);
    });

    it('should reject targets below minimum size', () => {
      expect(isValidTouchTarget(43, 43)).toBe(false);
      expect(isValidTouchTarget(30, 30)).toBe(false);
      expect(isValidTouchTarget(20, 50)).toBe(false);
    });

    it('should use custom minimum size', () => {
      expect(isValidTouchTarget(40, 40, 40)).toBe(true);
      expect(isValidTouchTarget(39, 39, 40)).toBe(false);
    });

    it('should require both dimensions to meet minimum', () => {
      expect(isValidTouchTarget(50, 30)).toBe(false);
      expect(isValidTouchTarget(30, 50)).toBe(false);
      expect(isValidTouchTarget(50, 50)).toBe(true);
    });
  });

  describe('calculateHUDHeight', () => {
    it('should return compact height for small mobile portrait', () => {
      const height = calculateHUDHeight(350, false);
      expect(height).toBe(80);
    });

    it('should return standard mobile height for portrait', () => {
      // 375px is <= 375, so isSmallMobile = true, returns 80
      const height = calculateHUDHeight(375, false);
      expect(height).toBe(80);
    });

    it('should return minimized height for mobile landscape', () => {
      const heightSmall = calculateHUDHeight(350, true);
      const heightStandard = calculateHUDHeight(667, true);

      expect(heightSmall).toBe(60);
      expect(heightStandard).toBe(70);
    });

    it('should return larger height for desktop', () => {
      const height = calculateHUDHeight(1920, false);
      expect(height).toBe(120);
    });

    it('should minimize HUD in landscape to maximize gameplay', () => {
      const portrait = calculateHUDHeight(375, false);
      const landscape = calculateHUDHeight(667, true);

      expect(landscape).toBeLessThan(portrait);
    });
  });

  describe('calculateProgressBarSize', () => {
    it('should return larger health bar on mobile', () => {
      const health = calculateProgressBarSize(true, 'health');
      const ki = calculateProgressBarSize(true, 'ki');
      const stamina = calculateProgressBarSize(true, 'stamina');

      expect(health.height).toBeGreaterThan(ki.height);
      expect(health.height).toBeGreaterThan(stamina.height);
    });

    it('should meet minimum touch target for mobile health bar', () => {
      const { width, height } = calculateProgressBarSize(true, 'health');

      expect(width).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
    });

    it('should return larger bars for desktop', () => {
      const mobileHealth = calculateProgressBarSize(true, 'health');
      const desktopHealth = calculateProgressBarSize(false, 'health');

      expect(desktopHealth.width).toBeGreaterThan(mobileHealth.width);
      expect(desktopHealth.height).toBeGreaterThan(mobileHealth.height);
    });

    it('should differentiate between bar types', () => {
      const health = calculateProgressBarSize(false, 'health');
      const ki = calculateProgressBarSize(false, 'ki');
      const stamina = calculateProgressBarSize(false, 'stamina');

      expect(health.height).toBeGreaterThan(ki.height);
      expect(ki.height).toBe(stamina.height);
    });
  });

  // NEW RESOLUTION-BASED SIZING TESTS
  describe('BREAKPOINTS', () => {
    it('should have correct breakpoint values', () => {
      expect(BREAKPOINTS.mobile).toBe(768);
      expect(BREAKPOINTS.tablet).toBe(1280);
      expect(BREAKPOINTS.desktop).toBe(1920);
      expect(BREAKPOINTS.ultrawide).toBe(2560);
    });

    it('should be readonly', () => {
      expect(Object.isFrozen(BREAKPOINTS)).toBe(true);
    });
  });

  describe('getResponsiveSize', () => {
    const sizes = { mobile: 12, tablet: 14, desktop: 16 };

    it('should return mobile size for width < mobile breakpoint', () => {
      expect(getResponsiveSize(320, sizes)).toBe(12);
      expect(getResponsiveSize(500, sizes)).toBe(12);
      expect(getResponsiveSize(767, sizes)).toBe(12);
    });

    it('should interpolate between mobile and tablet', () => {
      const midpoint = (BREAKPOINTS.mobile + BREAKPOINTS.tablet) / 2;
      const result = getResponsiveSize(midpoint, sizes);
      expect(result).toBeCloseTo(13, 1); // Halfway between 12 and 14
    });

    it('should interpolate between tablet and desktop', () => {
      const midpoint = (BREAKPOINTS.tablet + BREAKPOINTS.desktop) / 2;
      const result = getResponsiveSize(midpoint, sizes);
      expect(result).toBeCloseTo(15, 1); // Halfway between 14 and 16
    });

    it('should return desktop size for width >= desktop breakpoint', () => {
      expect(getResponsiveSize(1920, sizes)).toBe(16);
      expect(getResponsiveSize(2560, sizes)).toBe(16);
      expect(getResponsiveSize(3840, sizes)).toBe(16);
    });

    it('should handle edge cases at exact breakpoints', () => {
      expect(getResponsiveSize(BREAKPOINTS.mobile, sizes)).toBe(12);
      expect(getResponsiveSize(BREAKPOINTS.tablet, sizes)).toBe(14);
      expect(getResponsiveSize(BREAKPOINTS.desktop, sizes)).toBe(16);
    });
  });

  describe('getHUDHeight', () => {
    it('should calculate percentage of screen height', () => {
      expect(getHUDHeight(1000, 0.08)).toBe(80);
      expect(getHUDHeight(1080, 0.08)).toBeCloseTo(86.4, 1);
      expect(getHUDHeight(2160, 0.08)).toBeCloseTo(120, 1); // Capped at 120
    });

    it('should enforce minimum height of 40px', () => {
      expect(getHUDHeight(400, 0.08)).toBe(40);
      expect(getHUDHeight(100, 0.08)).toBe(40);
      expect(getHUDHeight(300, 0.1)).toBe(40);
    });

    it('should enforce maximum height of 120px', () => {
      expect(getHUDHeight(2000, 0.08)).toBe(120);
      expect(getHUDHeight(3000, 0.08)).toBe(120);
      expect(getHUDHeight(2160, 0.1)).toBe(120);
    });

    it('should handle different percentage values', () => {
      expect(getHUDHeight(1000, 0.06)).toBe(60);
      expect(getHUDHeight(1000, 0.10)).toBe(100);
      expect(getHUDHeight(800, 0.125)).toBe(100);
    });
  });

  describe('getResponsivePadding', () => {
    it('should return correct padding for mobile', () => {
      expect(getResponsivePadding(320)).toBe(8);
      expect(getResponsivePadding(500)).toBe(8);
    });

    it('should interpolate padding between breakpoints', () => {
      const midpoint = (BREAKPOINTS.mobile + BREAKPOINTS.tablet) / 2;
      const result = getResponsivePadding(midpoint);
      expect(result).toBeGreaterThan(8);
      expect(result).toBeLessThan(12);
    });

    it('should return correct padding for desktop', () => {
      expect(getResponsivePadding(1920)).toBe(16);
      expect(getResponsivePadding(3840)).toBe(16);
    });
  });

  describe('getResponsiveFontSize', () => {
    it('should return correct font size for mobile', () => {
      expect(getResponsiveFontSize(320)).toBe(12);
      expect(getResponsiveFontSize(500)).toBe(12);
    });

    it('should interpolate font size between breakpoints', () => {
      const midpoint = (BREAKPOINTS.mobile + BREAKPOINTS.tablet) / 2;
      const result = getResponsiveFontSize(midpoint);
      expect(result).toBeGreaterThan(12);
      expect(result).toBeLessThan(14);
    });

    it('should return correct font size for desktop', () => {
      expect(getResponsiveFontSize(1920)).toBe(16);
      expect(getResponsiveFontSize(3840)).toBe(16);
    });
  });

  describe('shouldShowMobileControls', () => {
    it('should show controls for narrow screens regardless of isMobile', () => {
      expect(shouldShowMobileControls(320, false)).toBe(true);
      expect(shouldShowMobileControls(500, false)).toBe(true);
      expect(shouldShowMobileControls(767, false)).toBe(true);
    });

    it('should not show controls for wide screens when isMobile is false', () => {
      expect(shouldShowMobileControls(768, false)).toBe(false);
      expect(shouldShowMobileControls(1024, false)).toBe(false);
      expect(shouldShowMobileControls(1920, false)).toBe(false);
    });

    it('should show controls when isMobile is true regardless of width', () => {
      expect(shouldShowMobileControls(1920, true)).toBe(true);
      expect(shouldShowMobileControls(1024, true)).toBe(true);
      expect(shouldShowMobileControls(320, true)).toBe(true);
    });

    it('should default isMobile to false when not provided', () => {
      expect(shouldShowMobileControls(500)).toBe(true);
      expect(shouldShowMobileControls(1920)).toBe(false);
    });
  });

  describe('Multi-resolution scenarios', () => {
    const testResolutions = [
      { name: 'iPhone SE', width: 375, height: 667 },
      { name: 'iPhone 12', width: 390, height: 844 },
      { name: 'iPad', width: 768, height: 1024 },
      { name: 'Desktop HD', width: 1920, height: 1080 },
      { name: '4K', width: 3840, height: 2160 },
    ];

    it('should scale smoothly across all resolutions', () => {
      testResolutions.forEach(({ width, height }) => {
        const padding = getResponsivePadding(width);
        const fontSize = getResponsiveFontSize(width);
        const hudHeight = getHUDHeight(height, 0.08);

        // All values should be within reasonable bounds
        expect(padding).toBeGreaterThanOrEqual(8);
        expect(padding).toBeLessThanOrEqual(16);
        expect(fontSize).toBeGreaterThanOrEqual(12);
        expect(fontSize).toBeLessThanOrEqual(16);
        expect(hudHeight).toBeGreaterThanOrEqual(40);
        expect(hudHeight).toBeLessThanOrEqual(120);
      });
    });
  });
});
