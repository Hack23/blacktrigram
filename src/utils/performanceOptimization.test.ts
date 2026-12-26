/**
 * Unit tests for performanceOptimization utilities
 */

import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { withGPUAcceleration } from './performanceOptimization';

describe('performanceOptimization utilities', () => {
  describe('withGPUAcceleration', () => {
    it('should add GPU acceleration styles', () => {
      const baseStyles = { color: 'red', fontSize: 16 };
      const result = withGPUAcceleration(baseStyles);
      
      expect(result).toMatchObject(baseStyles);
      expect(result.transform).toBe('translateZ(0)');
      expect(result.backfaceVisibility).toBe('hidden');
      expect(result.willChange).toBe('transform, opacity');
    });

    it('should preserve existing styles', () => {
      const baseStyles = { 
        color: 'blue', 
        fontSize: 20,
        padding: '10px'
      };
      const result = withGPUAcceleration(baseStyles);
      
      expect(result.color).toBe('blue');
      expect(result.fontSize).toBe(20);
      expect(result.padding).toBe('10px');
    });

    it('should contain all GPU acceleration styles', () => {
      const result = withGPUAcceleration({});

      expect(result.transform).toBe('translateZ(0)');
      expect(result.backfaceVisibility).toBe('hidden');
      expect(result.willChange).toBe('transform, opacity');
    });
  });

});
