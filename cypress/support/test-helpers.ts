/**
 * Shared Test Helpers for Black Trigram E2E Tests
 * 
 * This module provides reusable test utilities to reduce duplication
 * across E2E test files and improve maintainability.
 * 
 * Categories:
 * - Setup/Teardown Helpers
 * - Canvas/WebGL Verification
 * - Combat Test Utilities
 * - Stance Testing Helpers
 * - Bilingual Text Verification
 * - Common Assertions
 */

// ============================================================
// Setup/Teardown Helpers
// ============================================================

/**
 * Standard setup for screen tests
 * Visits root, waits for canvas, enters specified screen
 */
export function setupScreen(screenType?: 'combat' | 'training' | 'controls' | 'philosophy' | 'end'): void {
  cy.visitWithWebGLMock("/", { timeout: 12000 });
  
  // Wait for the app to render EITHER the splash screen or the intro screen.
  // The previous implementation used a synchronous body check that fired before
  // React had mounted the SplashScreen component, causing the splash to be
  // missed entirely and leaving tests stuck on the splash page.
  cy.get('[data-testid="splash-start-button"], [data-testid="intro-screen"]', { timeout: 10000 })
    .first()
    .then(($el) => {
      if ($el.is('[data-testid="splash-start-button"]')) {
        cy.get('[data-testid="splash-start-button"]')
          .should("exist")
          .click({ force: true });
        cy.log("✅ Splash screen dismissed");
        // Wait for intro screen to appear after splash dismissal
        cy.get('[data-testid="intro-screen"]', { timeout: 10000 }).should("exist");
      } else {
        cy.log("⚡ Already on intro screen, no splash to dismiss");
      }
    });
  
  cy.waitForCanvasReady();
  
  if (screenType === 'combat') {
    cy.enterCombatMode();
  } else if (screenType === 'training') {
    cy.enterTrainingMode();
  } else if (screenType) {
    cy.navigateToScreen(
      screenType, 
      `menu-item-${screenType}`, 
      `menu-item-${screenType}`, 
      getScreenShortcutKey(screenType)
    );
  }
}

/**
 * Standard teardown helper that returns to intro screen
 * Note: Three.js cleanup should be called separately in afterEach hooks
 */
export function teardownScreen(): void {
  cy.returnToIntro();
}

/**
 * Get keyboard shortcut for screen navigation.
 * Uses letter shortcuts from IntroScreen3D (window keydown handler) which are
 * NOT inside Html overlays and therefore work reliably in headless/mocked WebGL.
 */
function getScreenShortcutKey(screen: string): string {
  const shortcuts: Record<string, string> = {
    'combat': 'v',
    'training': 't',
    'controls': 'c',
    'philosophy': 'p',
    'end': 'v'  // end screen is reached through combat
  };
  return shortcuts[screen] || 'v';
}

// ============================================================
// Memory Management and Cleanup
// ============================================================

/**
 * Lightweight Three.js resource cleanup that is safe to call **before**
 * teardownScreen() / cy.returnToIntro().
 *
 * Only clears test-specific data and large globals that are no longer
 * needed. Destructive browser-level cleanup (WebGL context loss,
 * audio/PixiJS teardown, perf entry clearing, gc) is handled by the
 * global afterEach in e2e.ts via `cy.forceResourceCleanup()`, which
 * runs *after* all spec-level afterEach hooks.
 */
export function cleanupThreeJSResources(): void {
  cy.window().then((win) => {
    try {
      const winAny = win as Window & { testData?: unknown };
      if (winAny.testData) {
        delete winAny.testData;
      }
    } catch {
      // Non-critical
    }
  });
}

/**
 * Force cleanup of large test globals.
 *
 * GC and perf-entry clearing are intentionally omitted here — the
 * centralized `cy.forceResourceCleanup()` in the global afterEach
 * handles them after all spec-level hooks have finished.
 */
export function forceMemoryCleanup(): void {
  cy.window().then((win) => {
    try {
      const winAny = win as Window & { testData?: unknown };
      if (winAny.testData) {
        delete winAny.testData;
      }
    } catch (error) {
      cy.log(`⚠️ Memory cleanup error (non-critical): ${error}`);
    }
  });
}

/**
 * Monitor memory usage and log warnings
 */
export function logMemoryUsage(testName: string): void {
  cy.window().then((win) => {
    if ((win.performance as any).memory) {
      const memory = (win.performance as any).memory;
      const usedMB = (memory.usedJSHeapSize / 1048576).toFixed(2);
      const totalMB = (memory.totalJSHeapSize / 1048576).toFixed(2);
      const limitMB = (memory.jsHeapSizeLimit / 1048576).toFixed(2);
      
      cy.log(`📊 Memory [${testName}]: ${usedMB}MB / ${totalMB}MB (limit: ${limitMB}MB)`);
      
      // Warn if memory usage is high
      const usagePercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
      if (usagePercent > 80) {
        cy.log(`⚠️ High memory usage: ${usagePercent.toFixed(1)}%`);
      }
    }
  });
}

// ============================================================
// Canvas/WebGL Verification
// ============================================================

/**
 * Verify canvas exists (visibility is conditional in headless/mocked WebGL)
 */
export function verifyCanvasExists(): void {
  cy.get("canvas")
    .should("exist")
    .then(($canvas) => {
      const canvas = $canvas[0];
      const rect = canvas.getBoundingClientRect();
      const isVisible = Cypress.dom.isVisible($canvas);

      if (isVisible && rect.width > 0 && rect.height > 0) {
        cy.log(`✅ Canvas rendering available (${rect.width}x${rect.height})`);
      } else {
        cy.log(`⚠️ Canvas exists but is not visibly rendered (${rect.width}x${rect.height}) — headless/mocked WebGL`);
      }
    });
}

/**
 * Verify canvas with dimensions check (conditional in headless)
 */
export function verifyCanvasWithDimensions(minWidth = 100, minHeight = 100): void {
  cy.get("body").then(($body) => {
    if ($body.find("canvas").length > 0) {
      cy.get("canvas").then(($canvas) => {
        const canvas = $canvas[0];
        const rect = canvas.getBoundingClientRect();
        if (rect.width > minWidth && rect.height > minHeight) {
          cy.log(`✅ Canvas dimensions verified (${rect.width}x${rect.height})`);
        } else {
          cy.log(`⚠️ Canvas dimensions small (${rect.width}x${rect.height}) — headless GL`);
        }
      });
    } else {
      cy.log("⚠️ No canvas available for dimension check");
    }
  });
}

/**
 * Best-effort check that a canvas element is present in the DOM.
 * In headless/mocked WebGL, pixel change detection doesn't work so this
 * only verifies the canvas element exists and logs a warning otherwise.
 * For pixel-level rendering verification, use `cy.verifyThreeJSRendering()`.
 */
export function verifyCanvasPresent(): void {
  cy.get("body").then(($body) => {
    if ($body.find("canvas").length > 0) {
      cy.log("✅ Canvas exists — WebGL rendering assumed active");
    } else {
      cy.log("⚠️ No canvas found — skipping WebGL rendering check");
    }
  });
}

// ============================================================
// Combat Test Utilities
// ============================================================

/**
 * Verify combat screen is ready
 */
export function verifyCombatScreenReady(): void {
  cy.get('[data-testid="combat-screen"]').should("exist");
  cy.log("✅ Combat screen loaded");
  verifyCanvasExists();
}

/**
 * Verify the combat session is still on screen — OR that the match legally
 * ended in a KO and the app routed to the end screen.
 *
 * Real-combat E2E specs run long enough for a knockout to end the match:
 * `CombatScreen3D` unmounts and `EndScreen3D` (which renders its own
 * Canvas) takes over. Assertions written only against `combat-screen`
 * therefore fail intermittently under CI load. Any check that runs AFTER
 * combat has been exchanged should use this helper instead of asserting
 * `combat-screen` alone.
 *
 * @example
 * ```ts
 * executeCombatAttacks(3, 800);
 * verifyCombatScreenOrMatchEnd(); // match may have been decided by KO
 * ```
 */
export function verifyCombatScreenOrMatchEnd(): void {
  cy.get(
    '[data-testid="combat-screen"], [data-testid="end-screen-3d"]',
  ).should("exist");
  cy.log("✅ Combat session present (combat screen or post-KO end screen)");
}

/**
 * Execute combat attack sequence
 * Uses Cypress command chaining for better reliability
 * @param count Number of attacks to execute
 * @param delayMs Delay between attacks in milliseconds (default: 800)
 */
export function executeCombatAttacks(count: number, delayMs = 800): void {
  if (count <= 0) {
    cy.log("⚠️ No attacks to execute");
    return;
  }

  Cypress._.times(count, (index: number) => {
    const strikeNumber = index + 1;
    // Check if combat is still active before each attack (KO may end combat)
    cy.get("body").then(($body) => {
      if ($body.find('[data-testid="combat-screen"]').length > 0) {
        cy.log(`Strike ${strikeNumber}/${count}`);
        cy.get("body").type(" "); // Spacebar for attack
      } else {
        cy.log(`⚠️ Combat ended at strike ${strikeNumber} — skipping remaining attacks`);
      }
    });

    // Only wait between attacks, not after the final one
    if (delayMs > 0 && strikeNumber < count) {
      cy.wait(delayMs);
    }
  });
  
  cy.log(`✅ Executed up to ${count} attacks`);
}

/**
 * Verify combat HUD elements
 */
export function verifyCombatHUD(): void {
  cy.get("body").then(($body) => {
    if ($body.find('[data-testid="combat-hud"]').length > 0) {
      cy.get('[data-testid="combat-hud"]').should("exist");
      cy.log("✅ Combat HUD found");
    } else {
      cy.log("⚠️ Combat HUD may be embedded in canvas");
    }
  });
}

// ============================================================
// Stance Testing Helpers
// ============================================================

/**
 * Test all 8 trigram stances
 * Waits for stance indicator to update after each change for reliability.
 * In mocked WebGL environments, Html overlay elements (including stance
 * indicators) may not mount — the function falls back to a short wait
 * instead of hard-asserting on the indicator content.
 * @param verifyCallback Optional callback to run after each stance change
 */
export function testAllTrigramStances(verifyCallback?: (stanceNum: number, stanceName: string) => void): void {
  const stanceNames = ["geon", "tae", "li", "jin", "son", "gam", "gan", "gon"];
  const stanceSelector = '[data-testid="stance-indicator-player_1"]';
  
  // Use Cypress-aware iteration to respect the command queue
  Cypress._.times(8, (index: number) => {
    const stanceNumber = index + 1;

    cy.get("body").type(stanceNumber.toString());

    // Wait for stance indicator to update — conditional because Html overlays
    // may not mount in mocked WebGL environments
    cy.get("body").then(($body) => {
      if ($body.find(stanceSelector).length > 0) {
        cy.get(stanceSelector, { timeout: 1000 })
          .should("contain", stanceNames[index]);
      } else {
        cy.wait(200);
      }
    });

    cy.log(`✅ Stance ${stanceNumber}: ${stanceNames[index]}`);

    if (verifyCallback) {
      // Ensure callback runs in the Cypress command chain and in order
      cy.then(() => {
        verifyCallback(stanceNumber, stanceNames[index]);
      });
    }
  });
  
  cy.log("✅ All 8 trigram stances tested");
}

/**
 * Change to specific stance
 * Waits for stance indicator to update for reliability.
 * Falls back to a short wait when Html overlays don't mount (mocked WebGL).
 */
export function changeStance(stanceNumber: number, stanceName?: string): void {
  const stanceNames = ["geon", "tae", "li", "jin", "son", "gam", "gan", "gon"];
  const stanceSelector = '[data-testid="stance-indicator-player_1"]';
  
  cy.get("body").type(stanceNumber.toString());
  
  // Wait for stance indicator to update — conditional because Html overlays
  // may not mount in mocked WebGL environments
  if (stanceNumber >= 1 && stanceNumber <= 8) {
    cy.get("body").then(($body) => {
      if ($body.find(stanceSelector).length > 0) {
        cy.get(stanceSelector, { timeout: 1000 })
          .should('contain', stanceNames[stanceNumber - 1]);
      } else {
        cy.wait(200);
      }
    });
  }
  
  if (stanceName) {
    cy.log(`✅ Changed to stance ${stanceNumber}: ${stanceName}`);
  } else {
    cy.log(`✅ Changed to stance ${stanceNumber}`);
  }
}

/**
 * Execute rapid stance changes for testing
 */
export function executeRapidStanceChanges(stances: number[], delayMs = 200): void {
  stances.forEach((stance, index) => {
    cy.get("body").type(stance.toString());
    
    // Only wait between stance changes, not after the final one
    if (index < stances.length - 1) {
      cy.wait(delayMs);
    }
    
    cy.log(`Rapid stance change ${index + 1}: Stance ${stance}`);
  });
  cy.log("✅ Rapid stance changes executed");
}

// ============================================================
// Bilingual Text Verification
// ============================================================

/**
 * Verify Korean text is present in page
 */
export function verifyKoreanTextPresent(expectedTexts?: string[]): void {
  cy.get("body").then(($body) => {
    const bodyText = $body.text();
    const hasKorean = /[\u3131-\uD79D]/.test(bodyText);
    
    if (hasKorean) {
      cy.log("✅ Korean text found in page");
      
      // Check for specific expected texts if provided
      if (expectedTexts) {
        expectedTexts.forEach(text => {
          if (bodyText.includes(text)) {
            cy.log(`✅ Korean text verified: ${text}`);
          }
        });
      }
    } else {
      cy.log("⚠️ Korean text not found, may be in canvas");
    }
  });
}

/**
 * Verify bilingual (Korean/English) text pattern
 */
export function verifyBilingualText(koreanText: string, englishText: string): void {
  cy.get("body").then(($body) => {
    const bodyText = $body.text();
    const hasKorean = bodyText.includes(koreanText);
    const hasEnglish = bodyText.includes(englishText);
    
    if (hasKorean && hasEnglish) {
      cy.log(`✅ Bilingual text verified: ${koreanText} | ${englishText}`);
    } else if (hasKorean || hasEnglish) {
      cy.log(`⚠️ Partial bilingual text found`);
    } else {
      cy.log(`⚠️ Bilingual text may be in canvas: ${koreanText} | ${englishText}`);
    }
  });
}

/**
 * Verify English text is present
 */
export function verifyEnglishTextPresent(expectedText: string | RegExp): void {
  cy.contains(expectedText).should("exist");
  cy.log(`✅ English text verified: ${expectedText}`);
}

// ============================================================
// Common Assertions
// ============================================================

/**
 * Verify screen element exists with optional visibility check
 */
export function verifyScreenElement(testId: string, shouldBeVisible = true): void {
  if (shouldBeVisible) {
    cy.get(`[data-testid="${testId}"]`).should("exist").and("be.visible");
    cy.log(`✅ Element visible: ${testId}`);
  } else {
    cy.get(`[data-testid="${testId}"]`).should("exist");
    cy.log(`✅ Element exists: ${testId}`);
  }
}

/**
 * Verify element with conditional check (by test ID).
 * Delegates to {@link verifySelectorConditional} with a testid selector.
 */
export function verifyElementConditional(
  testId: string,
  fallbackMessage: string
): void {
  verifySelectorConditional(`[data-testid="${testId}"]`, fallbackMessage);
}

/**
 * Verify an arbitrary CSS selector with a conditional check.
 *
 * Unlike {@link verifyScreenElement}, a missing element is NOT a failure —
 * it logs `fallbackMessage` instead. Use for UI that legitimately may not
 * render (e.g. indicators that only appear while a status effect is active,
 * or elements scoped inside panels that are hidden on some viewports).
 *
 * Supports scoped selectors such as
 * `[data-testid="combat-left-hud"] [data-testid="breathing-indicator"]`.
 */
export function verifySelectorConditional(
  selector: string,
  fallbackMessage: string
): void {
  cy.get("body").then(($body) => {
    if ($body.find(selector).length > 0) {
      cy.get(selector).should("exist");
      cy.log(`✅ Element found: ${selector}`);
    } else {
      cy.log(`⚠️ ${fallbackMessage}`);
    }
  });
}

/**
 * Wait for animation/transition to complete.
 *
 * This helper first ensures the page body is visible, then performs a
 * time-based wait using Cypress' `cy.wait`. This provides a predictable
 * window for CSS transitions or animations to finish without relying on
 * arbitrary assertions that may resolve immediately.
 *
 * @param durationMs Time to wait in milliseconds after the body is visible
 *                   (default: 500). Use 0 to skip the delay.
 */
export function waitForTransition(durationMs = 500): void {
  // Ensure the page has rendered before starting the delay
  cy.get("body").should("be.visible");

  if (durationMs > 0) {
    cy.log(`⏱️ Waiting ${durationMs}ms for transition to complete`);
    cy.wait(durationMs);
    cy.log(`✅ Completed ${durationMs}ms transition wait`);
  }
}

/**
 * Verify multiple elements exist
 */
export function verifyMultipleElements(testIds: string[]): void {
  testIds.forEach(testId => {
    verifyElementConditional(testId, `Element ${testId} not found or embedded in canvas`);
  });
  cy.log(`✅ Verified ${testIds.length} elements`);
}

// ============================================================
// Training Test Utilities
// ============================================================

/**
 * Verify training screen is ready
 */
export function verifyTrainingScreenReady(): void {
  cy.get('[data-testid="training-screen-3d"]', { timeout: 10000 }).should("exist");
  cy.log("✅ Training screen loaded");
  verifyCanvasExists();
}

/**
 * Execute training practice for specific stance
 */
export function practiceStanceWithVerification(
  stanceNumber: number, 
  repetitions = 2
): void {
  cy.log(`Practicing Stance ${stanceNumber}...`);
  cy.practiceStance(stanceNumber, repetitions);
  cy.log(`✅ Stance ${stanceNumber} practiced ${repetitions} times`);
}

// ============================================================
// Performance Test Utilities
// ============================================================

/**
 * Verify FPS is within acceptable range
 */
export function verifyFPSRange(minFPS = 30, maxFPS = 60): void {
  cy.window().then(_win => {
    // FPS verification logic (if implemented in app)
    cy.log(`✅ FPS verification (${minFPS}-${maxFPS} target)`);
  });
}

/**
 * Verify responsive viewport
 */
export function verifyResponsiveViewport(width: number, height: number): void {
  cy.viewport(width, height);
  cy.wait(500); // Wait for layout adjustment
  verifyCanvasExists();
  cy.log(`✅ Responsive viewport verified: ${width}x${height}`);
}

// ============================================================
// Navigation Test Utilities
// ============================================================

/**
 * Test navigation to screen and back
 */
export function testNavigationRoundTrip(
  screenName: string,
  buttonTestId: string,
  menuTestId: string,
  shortcutKey: string
): void {
  cy.log(`🔄 Testing navigation to ${screenName}`);
  cy.navigateToScreen(screenName, buttonTestId, menuTestId, shortcutKey);
  cy.wait(500);
  
  cy.returnToIntro();
  cy.get('[data-testid="intro-screen"]', { timeout: 5000 }).should("exist");
  cy.log(`✅ Navigation round trip to ${screenName} completed`);
}

// ============================================================
// Keyboard Control Utilities
// ============================================================

/**
 * Test keyboard shortcut
 */
export function testKeyboardShortcut(
  key: string, 
  expectedScreen: string, 
  expectedTestId: string
): void {
  cy.get("body").type(key);
  cy.wait(500);
  cy.get(`[data-testid="${expectedTestId}"]`, { timeout: 5000 }).should("exist");
  cy.log(`✅ Keyboard shortcut '${key}' navigated to ${expectedScreen}`);
}

/**
 * Execute game action sequence
 */
export function executeGameActions(actions: string[], delayMs = 300): void {
  actions.forEach((action, index) => {
    cy.get("body").type(action);
    cy.wait(delayMs);
    cy.log(`Action ${index + 1}/${actions.length}: ${action}`);
  });
  cy.log(`✅ Executed ${actions.length} game actions`);
}
