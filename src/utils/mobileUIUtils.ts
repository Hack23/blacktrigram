/**
 * Mobile UI utilities for responsive touch-optimized interfaces
 * 
 * Provides helpers for touch target sizing, responsive font scaling,
 * and mobile-specific layout calculations following iOS/Android guidelines.
 * 
 * PRIORITY: High-end mobile devices (Super HD, 2K+) are top priority and get:
 * - Enhanced touch targets (56px vs 48px)
 * - Larger Korean fonts (+10% for better readability)
 * - Optimized spacing and layout
 * - Full feature parity with desktop
 * 
 * Supported Devices (Priority Order):
 * 1. Super HD Mobile (≥768px): Motorola Edge 60 Pro, Galaxy S-series
 * 2. Standard Mobile (375-767px): iPhone 12/13/14, standard Android
 * 3. Small Mobile (<375px): iPhone SE, budget devices
 * 
 * @module utils/mobileUIUtils
 * @category Mobile Utilities
 * @korean 모바일UI유틸리티
 */

import {
  KOREAN_MOBILE_FONT_SIZES,
  getKoreanFontSize,
} from "../types/constants/typography";

/**
 * Get responsive Korean font size for mobile
 * Ensures minimum 16px for body text on mobile
 * 
 * PRIORITY: High-end mobile (Super HD, 2K+) get enhanced font sizes for better readability
 * 
 * @param size - Size category ('SMALL', 'MEDIUM', 'LARGE')
 * @param viewportWidth - Viewport width in pixels
 * @returns Font size in pixels
 * 
 * @korean 모바일한글글꼴크기얻기
 */
export function getMobileKoreanFontSize(
  size: keyof typeof KOREAN_MOBILE_FONT_SIZES,
  viewportWidth: number
): number {
  const fontSize = getKoreanFontSize(size, viewportWidth);
  
  // Super HD mobile devices (≥768px) get enhanced font sizes
  // for better readability on high-resolution displays
  if (viewportWidth >= 768) {
    return Math.ceil(fontSize * 1.1); // 10% larger for Super HD
  }
  
  return fontSize;
}

