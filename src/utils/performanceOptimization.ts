/**
 * Performance Optimization Utilities
 * 
 * Collection of utilities for optimizing React rendering performance:
 * - Memoization helpers for expensive calculations
 * - Shallow comparison utilities for React.memo
 * - GPU acceleration style helpers
 * - Performance measurement utilities
 * 
 * @module utils/performanceOptimization
 * @category Performance
 * @korean 성능 최적화 유틸리티
 */

import React from 'react';

/**
 * GPU acceleration styles
 * Forces GPU layer creation for smooth animations
 */
const GPU_ACCELERATION_STYLES = {
  /**
   * Force GPU layer with translateZ
   */
  transform: 'translateZ(0)',
  
  /**
   * Enable hardware acceleration
   */
  backfaceVisibility: 'hidden' as const,
  
  /**
   * Hint browser about upcoming changes
   */
  willChange: 'transform, opacity' as const,
} as const;

/**
 * Apply GPU acceleration to CSS-in-JS style object
 * 
 * @param styles - Base styles
 * @returns Styles with GPU acceleration
 */
export function withGPUAcceleration<T extends React.CSSProperties>(
  styles: T
): T & typeof GPU_ACCELERATION_STYLES {
  return {
    ...styles,
    ...GPU_ACCELERATION_STYLES,
  };
}

