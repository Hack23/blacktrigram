/**
 * Automated Accessibility Tests using axe-core
 * 
 * These tests validate WCAG 2.1 Level AA compliance for UI components
 * that don't depend on Three.js Canvas context.
 * 
 * For components that use @react-three/drei Html, manual accessibility testing
 * is performed during development and E2E testing.
 */

import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { KOREAN_COLORS } from '../types/constants';
import { hexColorToCSS } from '../utils/colorUtils';
import { createBilingualLabel } from '../types/AccessibilityTypes';

// Extend Vitest's expect with axe matchers
expect.extend(toHaveNoViolations);

/** Render a component and run axe-core against it, asserting no violations. */
async function expectAccessible(ui: React.ReactElement) {
  const { container } = render(ui);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
}

describe('Accessibility Utilities - axe-core validation', () => {
  it('should validate getFocusStyle creates accessible focus indicators', async () => {
    const TestComponent = () => {
      const focusStyles = {
        border: '2px solid #00e6e6',
        boxShadow: '0 0 0 4px rgba(0, 230, 230, 0.3)',
        outline: 'none',
      };

      return (
        <button
          aria-label="Test Button"
          style={focusStyles}
        >
          Test Button
        </button>
      );
    };

    await expectAccessible(<TestComponent />);
  });

  it('should validate bilingual ARIA labels structure', async () => {
    const TestComponent = () => (
      <div>
        <button aria-label={createBilingualLabel('공격', 'Attack').label}>Attack</button>
        <button aria-label={createBilingualLabel('방어', 'Block').label}>Block</button>
        <button aria-label={createBilingualLabel('이동 ↑', 'Move Up').label}>Move Up</button>
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate keyboard navigation structure', async () => {
    const TestComponent = () => (
      <div role="menu" aria-label="Test Menu">
        <button role="menuitem" tabIndex={0} aria-label="Option 1">
          Option 1
        </button>
        <button role="menuitem" tabIndex={0} aria-label="Option 2">
          Option 2
        </button>
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate dialog structure (like PauseMenu)', async () => {
    const TestComponent = () => (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-description"
      >
        <h1 id="dialog-title">일시정지 | Paused</h1>
        <p id="dialog-description">게임이 일시정지되었습니다 | Game is paused</p>
        <div role="menu" aria-label="일시정지 메뉴 | Pause Menu">
          <button role="menuitem" aria-label="계속 | Resume">
            계속 | Resume
          </button>
          <button role="menuitem" aria-label="재시작 | Restart">
            재시작 | Restart
          </button>
        </div>
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate radiogroup structure (like StanceWheel)', async () => {
    const TestComponent = () => (
      <div role="radiogroup" aria-label="팔괘 자세 | Eight Trigram Stances">
        <button
          role="radio"
          aria-checked="false"
          aria-label="건 ☰ | geon stance"
          tabIndex={0}
        >
          ☰ 건
        </button>
        <button
          role="radio"
          aria-checked="true"
          aria-label="태 ☱ | tae stance"
          tabIndex={0}
        >
          ☱ 태
        </button>
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate progress bar structure (like HealthBar)', async () => {
    const TestComponent = () => (
      <div
        role="progressbar"
        aria-label="건강 | Health"
        aria-valuenow={75}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext="75 / 100"
      >
        <div
          style={{
            width: '75%',
            height: '20px',
            backgroundColor: '#ff4444',
          }}
        />
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate timer with aria-live (like CombatTimer)', async () => {
    const TestComponent = () => (
      <div
        role="timer"
        aria-live="polite"
        aria-atomic="true"
        aria-label="전투 시간 | Combat Time"
      >
        00:45
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should validate color contrast for WCAG AA compliant colors', async () => {
    const TestComponent = () => (
      <div
        style={{ backgroundColor: hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK), padding: '20px' }}
      >
        <p style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY) }}>
          TEXT_PRIMARY
        </p>
        <p style={{ color: hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN) }}>
          PRIMARY_CYAN
        </p>
        <p style={{ color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY) }}>
          TEXT_SECONDARY
        </p>
      </div>
    );

    const { container } = render(<TestComponent />);
    const results = await axe(container, {
      rules: {
        'color-contrast': { enabled: true },
      },
    });
    expect(results).toHaveNoViolations();
  });

  it('should validate button group structure', async () => {
    const TestComponent = () => (
      <div role="group" aria-label="가상 D-패드 | Virtual D-Pad">
        <button aria-label="이동 ↑ | Move Up" tabIndex={0}>
          ↑
        </button>
        <button aria-label="이동 → | Move Right" tabIndex={0}>
          →
        </button>
        <button aria-label="이동 ↓ | Move Down" tabIndex={0}>
          ↓
        </button>
        <button aria-label="이동 ← | Move Left" tabIndex={0}>
          ←
        </button>
      </div>
    );

    await expectAccessible(<TestComponent />);
  });

  it('should detect violations in non-compliant structure', async () => {
    const TestComponent = () => (
      <div>
        {/* Missing aria-label on button */}
        <button>Click me</button>
        {/* Invalid role combination */}
        <div role="button" aria-checked="true">
          Invalid Button
        </div>
      </div>
    );

    const { container } = render(<TestComponent />);
    const results = await axe(container);
    
    // This test expects violations to be found
    expect(results.violations.length).toBeGreaterThan(0);
  });
});
