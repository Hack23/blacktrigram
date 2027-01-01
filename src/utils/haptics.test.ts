/**
 * Unit tests for haptics utility
 * Tests vibration feedback system and combat haptic patterns
 * 
 * @category Testing
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { triggerHaptic } from './haptics';

describe('haptics', () => {
  let vibrateSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Mock navigator.vibrate
    vibrateSpy = vi.fn();
    Object.defineProperty(navigator, 'vibrate', {
      writable: true,
      configurable: true,
      value: vibrateSpy,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('triggerHaptic', () => {
    it('should trigger light haptic feedback', () => {
      triggerHaptic('light');
      expect(vibrateSpy).toHaveBeenCalledWith([10]);
    });

    it('should trigger medium haptic feedback', () => {
      triggerHaptic('medium');
      expect(vibrateSpy).toHaveBeenCalledWith([50]);
    });

    it('should trigger heavy haptic feedback', () => {
      triggerHaptic('heavy');
      expect(vibrateSpy).toHaveBeenCalledWith([100]);
    });

    it('should not throw when vibrate API is not supported', () => {
      // @ts-expect-error Testing missing API
      delete navigator.vibrate;
      expect(() => triggerHaptic('medium')).not.toThrow();
    });

    it('should not call vibrate when API is not supported', () => {
      // @ts-expect-error Testing missing API
      delete navigator.vibrate;
      triggerHaptic('medium');
      expect(vibrateSpy).not.toHaveBeenCalled();
    });
  });

});

describe('haptics hardening (legacy module)', () => {
  let vibrateSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vibrateSpy = vi.fn();
    Object.defineProperty(navigator, 'vibrate', {
      writable: true,
      configurable: true,
      value: vibrateSpy,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores an unknown intensity from an untyped caller instead of throwing', () => {
    expect(() => triggerHaptic('extreme' as never)).not.toThrow();
    expect(vibrateSpy).not.toHaveBeenCalled();
  });

  it('swallows errors thrown by navigator.vibrate', () => {
    vibrateSpy.mockImplementation(() => { throw new TypeError('not allowed'); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => triggerHaptic('heavy')).not.toThrow();
  });

  it('passes a copy of the pattern, not the shared array', () => {
    triggerHaptic('light');
    const passed = vibrateSpy.mock.calls[0][0] as number[];
    passed.push(999);
    triggerHaptic('light');
    expect(vibrateSpy.mock.calls[1][0]).toEqual([10]);
  });
});
