/**
 * Accessibility tests for WCAG 2.1 Level AA compliance
 * Tests keyboard navigation and bilingual labels for live accessibility helpers
 */

import { describe, it, expect } from 'vitest';
import { handleKeyboardNav } from './accessibility';
import { createBilingualLabel } from '../types/AccessibilityTypes';

describe('Accessibility Utilities', () => {
  describe('Keyboard Navigation', () => {
    it('should handle Enter key activation', () => {
      let activated = false;
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      
      handleKeyboardNav(event, {
        onActivate: () => { activated = true; },
      });

      expect(activated).toBe(true);
    });

    it('should handle Space key activation', () => {
      let activated = false;
      const event = new KeyboardEvent('keydown', { key: ' ' });
      
      handleKeyboardNav(event, {
        onActivate: () => { activated = true; },
      });

      expect(activated).toBe(true);
    });

    it('should handle Escape key cancellation', () => {
      let cancelled = false;
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      
      handleKeyboardNav(event, {
        onCancel: () => { cancelled = true; },
      });

      expect(cancelled).toBe(true);
    });

    it('should handle arrow key navigation', () => {
      let direction: string | undefined;
      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
      
      handleKeyboardNav(event, {
        onNavigate: (dir) => { direction = dir; },
      });

      expect(direction).toBe('up');
    });
  });

  describe('Bilingual Labels', () => {
    it('should create Korean | English bilingual label', () => {
      const label = createBilingualLabel('공격', 'Attack');
      expect(label.korean).toBe('공격');
      expect(label.english).toBe('Attack');
      expect(label.label).toBe('공격 | Attack');
    });
  });

});
