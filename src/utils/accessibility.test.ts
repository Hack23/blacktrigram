/**
 * Accessibility tests for WCAG 2.1 Level AA compliance
 * Tests keyboard navigation and bilingual labels for live accessibility helpers
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  announceToScreenReader,
  channelLuminance,
  contrastRatio,
  getFocusStyle,
  handleKeyboardNav,
  hexToRgbNormalized,
  isContrastCompliant,
  validateContrastPalette,
  WCAG_AA_LARGE_TEXT,
  WCAG_AA_NORMAL_TEXT,
} from './accessibility';
import { createBilingualLabel } from '../types/AccessibilityTypes';
import { KOREAN_COLORS } from '../types/constants';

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

describe('handleKeyboardNav (extended)', () => {
  const makeEvent = (key: string, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    const preventDefault = vi.spyOn(event, 'preventDefault');
    return { event, preventDefault };
  };

  it('prevents default on Enter/Space/arrows/Home/End/Escape but not Tab', () => {
    for (const key of ['Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      const { event, preventDefault } = makeEvent(key);
      handleKeyboardNav(event, {});
      expect(preventDefault, key).toHaveBeenCalledTimes(1);
    }
    const tab = makeEvent('Tab');
    handleKeyboardNav(tab.event, {});
    // Natural Tab order must be preserved for keyboard users.
    expect(tab.preventDefault).not.toHaveBeenCalled();
  });

  it('maps arrow keys to navigation directions', () => {
    const dirs: string[] = [];
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
      handleKeyboardNav(new KeyboardEvent('keydown', { key }), { onNavigate: (d) => dirs.push(d) });
    }
    expect(dirs).toEqual(['up', 'down', 'left', 'right']);
  });

  it('passes shiftKey through to onTab and maps Home/End to jump targets', () => {
    const tabShifts: boolean[] = [];
    handleKeyboardNav(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }), { onTab: (s) => tabShifts.push(s) });
    handleKeyboardNav(new KeyboardEvent('keydown', { key: 'Tab' }), { onTab: (s) => tabShifts.push(s) });
    expect(tabShifts).toEqual([true, false]);

    const jumps: string[] = [];
    handleKeyboardNav(new KeyboardEvent('keydown', { key: 'Home' }), { onJump: (t) => jumps.push(t) });
    handleKeyboardNav(new KeyboardEvent('keydown', { key: 'End' }), { onJump: (t) => jumps.push(t) });
    expect(jumps).toEqual(['start', 'end']);
  });

  it('does nothing for unhandled keys and tolerates missing action callbacks', () => {
    const onActivate = vi.fn();
    handleKeyboardNav(new KeyboardEvent('keydown', { key: 'a' }), { onActivate });
    expect(onActivate).not.toHaveBeenCalled();

    for (const key of ['Enter', ' ', 'Escape', 'Tab', 'ArrowDown', 'Home', 'End']) {
      expect(() => handleKeyboardNav(new KeyboardEvent('keydown', { key }), {})).not.toThrow();
    }
  });
});

describe('getFocusStyle', () => {
  // PRIMARY_CYAN = 0x00e6e6 → rgb(0, 230, 230)
  it('returns only a transition when unfocused (preserving the browser default indicator)', () => {
    const style = getFocusStyle(false);
    expect(style.outline).toBeUndefined();
    expect(style.transition).toBe('all 0.2s ease');
  });

  it('returns the default high-contrast cyan outline when focused', () => {
    const style = getFocusStyle(true);
    expect(style.outline).toBe('2px solid rgb(0, 230, 230)');
    expect(style.outlineOffset).toBe('2px');
    expect(style.boxShadow).toBe('0 0 0 2px rgba(0, 230, 230, 0.5)');
    expect(style.transition).toBe('all 0.2s ease');
  });

  it('derives the glow color/width from custom overrides instead of the defaults', () => {
    const style = getFocusStyle(true, { outlineColor: 0xff0000, outlineWidth: 3, outlineOffset: 4, outlineStyle: 'dashed' });
    expect(style.outline).toBe('3px dashed rgb(255, 0, 0)');
    expect(style.outlineOffset).toBe('4px');
    expect(style.boxShadow).toBe('0 0 0 3px rgba(255, 0, 0, 0.5)');
  });

  it('honors an explicit custom boxShadow and transition duration', () => {
    const style = getFocusStyle(true, { boxShadow: '0 0 8px #fff', transitionDuration: 0.5 });
    expect(style.boxShadow).toBe('0 0 8px #fff');
    expect(style.transition).toBe('all 0.5s ease');
  });
});

describe('announceToScreenReader', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.getElementById('sr-live-region')?.remove();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    document.getElementById('sr-live-region')?.remove();
  });

  const region = () => document.getElementById('sr-live-region');

  it('creates a visually-hidden atomic live region with the message', () => {
    announceToScreenReader({ message: '공격 성공 | Attack successful' });
    vi.runOnlyPendingTimers();
    const el = region();
    expect(el).not.toBeNull();
    expect(el?.textContent).toBe('공격 성공 | Attack successful');
    expect(el?.getAttribute('aria-live')).toBe('polite');
    expect(el?.getAttribute('aria-atomic')).toBe('true');

    vi.advanceTimersByTime(3000);
    expect(region()?.textContent).toBe('');
  });

  it('reuses the same region and updates politeness when it changes', () => {
    announceToScreenReader({ message: 'first' });
    vi.advanceTimersByTime(0);
    const first = region();
    announceToScreenReader({ message: 'second', politeness: 'assertive' });
    vi.advanceTimersByTime(0);
    expect(region()).toBe(first);
    expect(region()?.getAttribute('aria-live')).toBe('assertive');
    expect(region()?.textContent).toBe('second');
  });

  it('does not erase a newer announcement with the previous clear timer', () => {
    announceToScreenReader({ message: 'first' });
    vi.advanceTimersByTime(1000); // message set, clear scheduled at +3000
    announceToScreenReader({ message: 'second' });
    vi.advanceTimersByTime(0);
    expect(region()?.textContent).toBe('second');

    // 2000ms later: the first announcement's original clear deadline passes.
    vi.advanceTimersByTime(2000);
    expect(region()?.textContent).toBe('second');

    // Full 3000ms after the second announcement: now it may clear.
    vi.advanceTimersByTime(1000);
    expect(region()?.textContent).toBe('');
  });

  it('honors the delay option', () => {
    announceToScreenReader({ message: 'delayed', delay: 500 });
    expect(region()).toBeNull();
    vi.advanceTimersByTime(499);
    expect(region()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(region()?.textContent).toBe('delayed');
  });

  it('re-attaches the live region if it was removed from the DOM', () => {
    announceToScreenReader({ message: 'first' });
    vi.advanceTimersByTime(0);
    const el = region();
    el?.remove();
    expect(el?.isConnected).toBe(false);

    announceToScreenReader({ message: 'again' });
    vi.advanceTimersByTime(0);
    expect(region()).toBe(el);
    expect(el?.isConnected).toBe(true);
    expect(el?.textContent).toBe('again');
  });
});

describe('Colour Contrast (WCAG 2.1)', () => {
  describe('contrastRatio', () => {
    it('returns 21 for black vs white', () => {
      expect(contrastRatio(0x000000, 0xffffff)).toBe(21);
    });

    it('returns 1 for identical colours', () => {
      expect(contrastRatio(0x123456, 0x123456)).toBe(1);
    });

    it('is symmetric regardless of argument order', () => {
      const ab = contrastRatio(0xffffff, 0x0a0a0a);
      const ba = contrastRatio(0x0a0a0a, 0xffffff);
      expect(ab).toBe(ba);
    });

    it('normalizes channels via hexToRgbNormalized', () => {
      const { r, g, b } = hexToRgbNormalized(0xffffff);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    it('applies the linear segment below the 0.03928 threshold', () => {
      expect(channelLuminance(0)).toBe(0);
      expect(channelLuminance(0.03928)).toBeLessThan(0.0031);
    });
  });

  describe('isContrastCompliant', () => {
    it('passes white on black for normal text', () => {
      expect(isContrastCompliant(KOREAN_COLORS.TEXT_PRIMARY, KOREAN_COLORS.UI_BACKGROUND_DARK)).toBe(true);
    });

    it('rejects a low-contrast pair', () => {
      // near-identical mid tones
      expect(isContrastCompliant(0x777777, 0x888888)).toBe(false);
    });

    it('allows a pair that meets only the large-text threshold', () => {
      // 0x707070 on 0x0a0a0a has a ratio between 3 (large text) and 4.5 (normal text)
      const ratio = contrastRatio(0x707070, 0x0a0a0a);
      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_LARGE_TEXT);
      expect(ratio).toBeLessThan(WCAG_AA_NORMAL_TEXT);
      expect(isContrastCompliant(0x707070, 0x0a0a0a)).toBe(false);
      expect(isContrastCompliant(0x707070, 0x0a0a0a, true)).toBe(true);
    });
  });

  describe('validateContrastPalette', () => {
    it('validates the real HUD palette against WCAG AA', () => {
      const result = validateContrastPalette([
        { name: 'Primary text on dark background', foreground: KOREAN_COLORS.TEXT_PRIMARY, background: KOREAN_COLORS.UI_BACKGROUND_DARK },
        { name: 'Secondary text on dark background', foreground: KOREAN_COLORS.TEXT_SECONDARY, background: KOREAN_COLORS.UI_BACKGROUND_DARK },
        { name: 'Primary cyan accent on dark background', foreground: KOREAN_COLORS.PRIMARY_CYAN, background: KOREAN_COLORS.UI_BACKGROUND_DARK },
        { name: 'Accent gold on dark background', foreground: KOREAN_COLORS.ACCENT_GOLD, background: KOREAN_COLORS.UI_BACKGROUND_DARK },
        { name: 'Warning red on dark background', foreground: KOREAN_COLORS.ACCENT_RED, background: KOREAN_COLORS.UI_BACKGROUND_DARK },
      ]);

      expect(result.total).toBe(5);
      expect(result.violations).toEqual([]);
      expect(result.passed).toBe(true);
    });

    it('reports failing pairs with their ratio and required threshold', () => {
      const result = validateContrastPalette([
        { name: 'bad', foreground: 0x777777, background: 0x888888 },
      ]);
      expect(result.passed).toBe(false);
      expect(result.violations).toHaveLength(1);
      expect(result.violations[0]).toMatchObject({ name: 'bad', required: WCAG_AA_NORMAL_TEXT });
      expect(result.violations[0].ratio).toBeLessThan(WCAG_AA_NORMAL_TEXT);
    });
  });
});
