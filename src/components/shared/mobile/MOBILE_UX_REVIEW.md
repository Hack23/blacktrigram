# Mobile UX Review — movement pad sizing & input correctness

Review date: 2026-12-31. Scope: `src/components/shared/mobile/` plus the
shared geometry in `src/utils/mobileControlLayout.ts`.

## Target devices

| Device | Physical px | Approx. CSS viewport (Chrome) | Notes |
|---|---|---|---|
| Motorola Edge 60 Pro | 2712×1220 | ~412×915 portrait / ~915×412 landscape | 6.7", ~120/144 Hz capable |
| Motorola Edge 50 Fusion | 2400×1080 | ~412×915 portrait / ~915×412 landscape | 6.7", 144 Hz |

All control sizing is in CSS px, so the fix is expressed in CSS-px
formulas, not per-model constants. On these phones the screen is *large* —
the old controls simply did not use the space.

## Diagnosis (before this change)

1. **The movement "wheel" was eight discrete buttons, not a pad.**
   Changing direction meant lifting the thumb and tapping a different
   44–48px button while watching the opponent. There was no slide/drag
   handling at all in `MobileControlsPure` or `VirtualDPad`.
2. **Radial layouts overlapped their own targets.** A 140px pad with 48px
   sector buttons at radius 0.32×140 puts neighbours ~35px apart
   centre-to-centre — the diagonals were partly buried under the
   cardinals, and whichever button was later in the DOM won the touch.
3. **Sizes were pinned to the minimums.** Embedded combat controls were a
   fixed 3×3 grid of 48px (portrait) / 44px (landscape) cells regardless
   of viewport: 144px / 132px pads on a 412px-wide phone. The grid also
   wasted its centre cell and had 0px gaps between targets.
4. **Legacy drei buttons could double-fire or lag.** `VirtualDPad` and
   `ActionButtons` wired touch + mouse handlers with no pointer guard
   (the pure-DOM pad already had one), throttled `onMove`/`onAttack` by
   16ms with a *trailing* call that could deliver a stale "start" after
   release, and deferred the actual attack/block callbacks to
   `requestIdleCallback` — arbitrarily late while the 3D fight renders.
5. **Two implementations of everything.** Direction tables, angle maths
   and press handling were duplicated across `MobileControlsPure`,
   `VirtualDPad` and `ActionButtons`, and had drifted (glyphs, overlap,
   throttle behaviour).
6. **Vacuous tests.** `VirtualDPad.test`, `ActionButtons.test`,
   `StanceWheel.test` and `VirtualDPad.integration` never rendered the
   components; they asserted the behaviour of mocks/local copies of the
   logic, so none of the above could be caught.
7. **Smaller correctness bugs found while auditing**
   - `TouchOptimizer`: `getCoalescedEvents()` was called on `TouchEvent`
     (the API exists only on `PointerEvent` — dead code); document-level
     listeners were torn down/re-added on every render because the
     callbacks were effect dependencies.
   - `PerformanceMonitor`: after the sample window filled,
     `frameTimes.length === sampleWindow` stayed true every frame, so
     `frameDrops` was reset to 0 constantly and `hasFrameDrops()` could
     never be true.
   - `GestureRecognizerPure`: feedback ids came from state (duplicate
     React keys for bursts in one tick), and its ageing interval ran for
     the whole session at 10 Hz even with nothing on screen.
   - `HapticController`/`PerformanceMonitor`/`TouchOptimizer` had zero
     consumers outside the mobile barrel (the legacy `ActionButtons`
     was the last internal user of `HapticController`) — they were
     deleted in the follow-up audit rather than kept as exports.

## What changed

- **Sliding pad** (`useSlidingPad` + `dpadDirection`): the whole pad face
  is one hit surface with pointer capture. Direction follows the thumb
  continuously from the pad centre, with a centre deadzone
  (intentionally stop without lifting) and 7° sector hysteresis (no
  boundary flicker while steering through diagonals). Only the first
  pointer owns the pad, so a second thumb can hit Attack/Block
  simultaneously. The thumb nub follows the finger via a direct DOM
  transform (no React re-render per move event — relevant at 120 Hz
  touch sampling); React state only changes when the *direction*
  changes. Keyboard: one tab stop, Arrows/WASD combine into diagonals,
  `aria-live` announces the active direction.
- **Shared press lifecycle** (`usePressControls`): pointer-first with
  capture, mouse/touch as guarded fallbacks, synchronous callbacks.
  Used by the pure actions, `ActionButtons`, and `StanceWheelPure`
  (whose duplicated compact/circular buttons are now one component).
- **Viewport-scaled geometry** (`mobileControlLayout`):
  - Portrait pad: 144px → up to **181px** on a 412px-wide phone
    (sectors 48 → 54px). This is free: the action column already
    reserves ~186px of control-row height, so the arena does not shrink.
    Narrow phones keep the fit invariant (pad + stance + actions +
    padding ≤ width).
  - Landscape pad: 132px → **140px** on a 412px-tall viewport (≈34% of
    height, 144px cap), bounded so the bottom band cannot starve the
    arena — an earlier 156px cap cost ~14% arena width on short
    landscape phones and was revised down after `useCombatLayout`
    arena-bounds tests exposed the tradeoff. The sliding surface is
    what makes ~132px feel large; it no longer matters that any one
    sector is small.
  - Legacy floating pad: 140px cap → up to **176px**, sectors visual-only.
  - Stance targets: compact 44px → **48px** (210×102 grid, label glyphs
    8px → 10px), floating wheel 50px/200px → **56px/224px**, collapsed
    toggle 60px → **64px**.
- **`VirtualDPad` / `ActionButtons`** rebuilt on the same hooks in the
  first pass, then deleted in the integration audit below once it was
  proven no screen renders them (replaced by the pure-DOM clusters).
- **Tests**: the vacuous suites were replaced with real renders
  (drei `Html` stubbed as passthrough) driving pointer slides, keyboard
  combinations, multi-touch ownership, disable-mid-press release, and a
  true `VirtualDPad → useDPadKeys` integration test asserting WASD
  key-diff sequences. New pure-geometry tests cover all eight sectors,
  deadzone, hysteresis, clamping and key combinations.

## Deliberately not changed

- HUD grid structure (`CombatMobileHUD`) and action-button sizes — the
  portrait pad growth fits inside the existing reservation; landscape
  is capped to protect arena height.
- The drei `<Html>` variants and the unused library modules
  (`HapticController`, mobile `PerformanceMonitor`, `TouchOptimizer`)
  were deleted in the follow-up integration audit (below) after
  reachability from both screens was disproven.

## On-device validation still needed (cannot be done in jsdom)

- [ ] Edge 60 Pro / 50 Fusion, portrait + landscape: slide up → up-right
      → right without lifting; confirm diagonals "catch" reliably.
- [ ] Simultaneous thumb-on-pad + thumb-on-Attack (multi-touch).
- [ ] Stance toggle opens on one tap (no double-toggle on real Chrome
      touch → synthesised mouse events).
- [ ] Gesture-navigation bar / safe-area insets at the bottom corners.
- [ ] Long-press during a held slide does not raise the context menu.
- [ ] Feel at the phone's native refresh rate (120/144 Hz): nub tracking
      smoothness, haptic ticks at sector crossings.
- Future: mirrored (left-handed) thumb layout, pad-size user setting.

---

# Integration audit (2026-12-31, follow-up)

## What the screens actually render

| Screen | Movement | Actions | Stance | Gestures |
|---|---|---|---|---|
| Combat (`CombatScreen3D` → `CombatMobileHUD`, only when `isMobile && mobileLayout`) | `MobileMovementPad` (left/bottom cell) | `MobileActionButtons` (+ collapsed stance toggle in same cluster) | `StanceWheelPure embedded` (replaces technique bar when expanded) | `GestureRecognizerPure embedded`, hints off |
| Training (`TrainingScreen3D`, only when `isMobile`) | `MobileControlsOverlay` floating (composes the same two clusters) | via overlay | `StanceWheelPure` floating, `bottom = controlsBottom + padSize + 12`, centred above the pad | `GestureRecognizerPure`, hints off |

Both screens drive movement through the same `useDPadKeys`
(synthetic WASD), attack/block/switch/stance callbacks are the screens'
own handlers, and `disabled` in combat is `!mobileControlsEnabled`
(pause / menus / round state / technique execution). Training has no
pause state and its keyboard router is equally ungated in the sandbox,
so `disabled={false}` there is consistent rather than an oversight.

## Findings fixed

- **Training stance toggle overlapped the technique bar.** It used the
  floating default `bottom: 34` centred — inside the bottom HUD band
  (hudHeight ≈95px) directly over the centred technique cards. It now
  sits centred above the floating pad, and receives viewport
  dimensions like every other control.
- **Training showed the gesture hint panel permanently** (top-right,
  over the top HUD). Combat already passes `showInstructions={false}`;
  training now does too. Gesture feedback indicators still appear.
- **Combat mounted two `MobileControlsOverlay` instances**, each
  receiving (and subscribing to) all callbacks while rendering only
  half of them. `MobileControlsPure` now exports the single-purpose
  `MobileMovementPad` / `MobileActionButtons` clusters; the overlay
  composes them for training, the HUD mounts each cluster once with
  only the callbacks it fires.

## Deleted as dead code (no screen rendered them)

Reachability was traced from both screens and from the package entry
(`src/index.ts` → screens/hooks barrels):

- `MobileControlsWrapper` (+ test) — never rendered; combat uses
  `CombatMobileHUD`, training uses the overlay directly. Removed from
  the combat components barrel.
- drei `VirtualDPad` and `ActionButtons` (+ tests) — only reachable
  through the wrapper above. The `VirtualDPad → useDPadKeys`
  integration coverage moved to `MobileControlsPure.integration.test`
  against the live overlay. `Direction`/`DPadEventType` canonical home
  is now `dpadDirection.ts`; `ButtonEventType` lives in
  `usePressControls.ts`; `useDPadKeys` and `CombatScreen3D` import
  from those.
- `HapticController`, mobile `PerformanceMonitor`, `TouchOptimizer`
  (+ tests) — zero consumers outside the mobile barrel. The mobile
  `PerformanceMonitor` also duplicated the live
  `src/utils/performance/PerformanceMonitor` (used by
  `PerformanceOverlay3D` in combat). The barrel itself was trimmed to
  components/types the screens consume; building-block hooks are
  imported by path inside the folder.
- `StanceWheel` / `GestureRecognizer` barrel aliases — unused; tests
  merged into `StanceWheelPure.test` / a new real-render
  `GestureRecognizerPure.test` (touchstart→touchend swipe through the
  real `useTouchControls` hook).
- `src/components/shared/ui/MobileHUDLayout` (found during the audit,
  outside this folder) — a superseded drei HUD layout used only by its
  own test; `CombatMobileHUD` owns mobile combat layout now. Deleted
  with its test. (`src/utils/mobileUIUtils.ts` was checked and is live:
  intro + training stats.)

The folder went from 12 implementation files + 7 test files to
7 implementation files + 5 test files, all of them rendered by at
least one screen or by the clusters those screens mount.

## Performance characteristics of the live code

- Pad move events update only the nub's DOM transform; React state
  changes exclusively on direction changes (edge-triggered emissions).
- No throttles and no `requestIdleCallback` deferrals on the input
  path: press → callback is synchronous.
- Gesture feedback ageing interval runs only while feedback is visible.
- Sector indicators are `pointer-events: none` decoration; one pointer
  capture per pad press regardless of slide distance.
