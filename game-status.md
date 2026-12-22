# 🎮 Black Trigram (흑괘) – Comprehensive Game Status Report

**🔐 ISMS Alignment:** This document follows [Hack23 Secure Development Policy](https://github.com/Hack23/ISMS-PUBLIC/blob/main/Secure_Development_Policy.md) quality assurance and reporting requirements.

**Analysis Date**: December 18, 2026 (**main baseline**; branch update re-measured December 22, 2026 on PR #2599)
**How to read scores here (PR #2599 branch review, Dec 22, 2026)**: **Ratings / `/10` scores on this branch are updated for PR #2599** (`arena/d03f243c-blacktrigram`), with the **`main` baseline** (`4.5/10` overall, `2.5/10` Hit↔Animation, `4.5/10` Skeletal, `3/10` AI, `40/66` KT landable) shown alongside so the change is explicit. Only **coverage percentages** (`72.56%`/`64.71%` overall, `92.3%` animation, `41.46%`/`40.4%` `CombatScreen3D`, `55.9%` training, `89.7%` `src/systems`, etc.) are kept as **`main` coverage** figures — because `vitest run --coverage` was **not** run on branch, so inventing a new branch coverage % would be false. GitHub CI on branch code commit `831d383` passed **`unit-tests`**, **`build-validation`**, **`e2e-tests`**, **`Capture UI/UX Screenshots`**, **`CodeQL`**, **`Detect unused files`**, and accessibility checks. **P0-4 (`counterOpportunity` / limb-exposure counters) remains 🔴 OPEN.**
**Assessment Scope**: **Full assessment of all parts.** Every section below is verified against the running code base on December 18, 2026 using executed commands (`tsc`, `eslint`, `vitest`, `vitest --coverage`, `vite build`, `npm audit`, GitHub API, import-graph audits) and purpose-built diagnostic probes covering every directory (`components`, `systems`, `hooks`, `audio`, `data`, `types`, `utils`, `test`, `cypress`, config). Every rating is backed by execution; anything not observable in this environment is marked ⛔ Unverified.

**Method note & environment limits**: This assessment executed the test suite, coverage, lint, type-check and production build, and drove real gameplay subsystems (AI decision tree, combat hit resolution, animation registries) through diagnostic probes. **No browser/WebGL was available in the analysis sandbox**, so frame-rate, visual smoothness and end-to-end (Cypress) behaviour were **not observed at runtime** — items that could not be executed are explicitly marked **⛔ Unverified**.

---

## 📋 Quick Reference Dashboard

> **Reading this dashboard**: ratings and coverage cells keep their **Dec 18 `main` baseline** numbers (so historical scores are not rewritten). Cells updated below show both `main` and the **PR #2599 branch** result where the branch changes it.

| Category | `main` baseline | Branch (PR #2599) | Branch Status | Key Metrics (measured Dec 22, 2026 unless labeled `main` coverage) |
|----------|-----------------|-------------------|---------------|----------------------------------------------------------------------|
| **Overall Implementation** | 4.5/10 | **6/10** | 🟡 Improved prototype — not production-ready | `main` had 4 red P0s; **branch** fixes P0-1 timing cause (66/66 KT landable vs 40/66), P0-2 AI dead-zone in 8-stance sims, P0-3 handler peak-timing + canonical peak keyframes; **P0-4 still 🔴 OPEN**, blocking `isBlocked:false` unchanged, no root motion |
| **Combat System (Backend)** | 7/10 | **7/10** (unchanged) | 🟢 Solid logic; blocking still cosmetic | `CombatSystem.ts` `isBlocked: false` unchanged; `src/systems` 89.7% is `main` coverage; branch `useCombatActions` resolves hits once at `peakTime` |
| **Hit ↔ Animation Integration** | 2.5/10 | **6.5/10** | 🟡 Wired & unit-tested (browser visual feel ⛔) | `main`: damage at input, 26/66 KT unlandable, clip/AT mismatch. **Branch**: `resolveAttack` scheduled at `hitWindow.peakTime` in P1/AI handlers; all 193 timed ATs & 87 tech clips have exact peak keyframe; `CombatScreen3D` uses `attackAnimation`/`clip.duration`/`playbackKey` (20 tests pass) |
| **CombatScreen3D (UI)** | 4.5/10 | **5/10** | 🟠 Weak container, canonical attack playback fixed | Branch: 2,917 lines (`main`: 2,875); `attackAnimation` = canonical tech clip (`clip.name = id`), `attackDuration`/`transitionToAttack(clip.duration)` tested for P1 Q/E/Space & AI attack/counter/technique/combo; `main` coverage 41.46% not re-measured; still a large monolithic component |
| **Control System** | 6/10 | **6/10** (unchanged) | 🟡 Works, doc drift | `main` baseline control mapping text below; unchanged by PR |
| **Vital Points** | 9/10 | **9/10** | ✅ Verified | 70/70 data verified; on branch `66/66` KT techniques have timing (`ktLandable` 66/66), removing the `main` timing barrier to reaching them |
| **Body Part Health** | 8/10 | **8/10** (unchanged) | 🟢 Wired | 8 parts tracked, HUD rendered — unchanged by PR |
| **Enhanced Anatomy** | 7/10 | **7/10** (unchanged) | 🟡 Implemented, perf unverified | Polygon zones via `VitalPointSystem`; <0.01ms claim ⛔ unverified — unchanged by PR |
| **Skeletal Animation** | 4.5/10 | **6/10** | 🟡 Canonical IK combat base, not complete | `main`: 370 `ALL_ANIMATIONS` clips, 64/207 timed ATs, `getAnimation("jab")` 4kf/0.55s, floating/unpinned soles; **branch**: 482 `ALL_ANIMATIONS` (193 canonical 5kf AT clips + 87 own-name tech-ID clips), IK grounding verified by costume FK on all 5 archetypes (soles in `[-0.03,0.01]`m on 280 clips), elbow forward/level. Held down by family-template reuse (~20 motion styles, not 280 unique choreographies), no root motion |
| **Visual Feedback** | 7.5/10 | **7.5/10** | 🟢 Wired (timing improved on branch) | DamageNumbers/HitEffects3D/ComboCounter/ActionFeedback rendered; on branch `resolveAttack` runs at `peakTime` instead of input time, moving hit-triggered feedback to peak (score kept at `7.5` since visual feel unverified) |
| **Audio System** | 7.5/10 | **7.5/10** (unchanged) | 🟢 Mature | `88.1%` is `main` coverage; 370 audio clip entries unchanged — score not inflated |
| **Player Archetypes** | 8/10 | **8/10** | 🟢 Complete data (AI range caveat improved on branch) | 5/5 with lore; data unchanged, AI range behaviour fixed in branch sims (see AI row) |
| **Trigram Stances** | 8/10 | **8.5/10** | 🟢 Complete data; basics landable by timing on branch | 8/8 stances; `main` had 26/66 KT unlandable on timing (incl. basics); **branch** `66/66` KT landable by timing (`ktLandable` 66/66, `getAnimation` own clip per tech) |
| **AI System** | 3/10 | **5.5/10** | 🟡 Engagement fixed in sims; P0-4 counters still 🔴 dead | `main`: JEONGBO stuck at 1.50m, 0 landable hits, idle spam. **Branch**: `useAICombat`+`DecisionTree`+`PhysicalReachCalculator` close from 1.45–1.6m in all 8 stances, land ≥5 hits/15s (Jeongbo GAN ≥10 in 20s at 1.5m with 0 idle ticks), never stack (<0.6m), Hacker circles safely during first 10s then attacks (`useAICombat.test.ts`, 41 tests). `counterOpportunity` still never set (P0-4) |
| **Test Coverage** | 7/10 | **7/10** (score kept; % not re-measured) | 🟡 +31 more passing unit tests; coverage % only on `main` | `72.56%`/`64.71%` are `main` coverage. Branch `vitest run`: **11,860 passed / 0 failed / 22 skipped (457 files)** vs `main` `94045c7` **11,829 / 0 failed / 22 skipped (same 457 files)**; GitHub CI `unit-tests` & `e2e-tests` pass on branch code |
| **Performance** | ⛔ Unverified | ⛔ Unverified (unchanged) | ⚠️ Bundle budget & FPS still unverified | Bundle/FPS not re-measured on branch (`main` bundle 2,681 KB vs 180 KB budget on `main`) |

### Combat Realism Systems Progress

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'primaryColor':'#27ae60', 'primaryTextColor':'#fff', 'primaryBorderColor':'#229954', 'lineColor':'#3498db', 'secondaryColor':'#e67e22', 'tertiaryColor':'#e74c3c'}}}%%
pie title Combat Realism Systems — Gameplay-Wired Status (14 tracked)
    "✅ Wired into gameplay" : 10
    "🟡 Implemented, partial wiring" : 3
    "🔴 Dead code (never runs in game)" : 1
```

| System | Wired in game? | Measured status (Dec 2026) | Notes |
|--------|----------------|----------------------------|-------|
| 🏥 Body Part Health | ✅ Yes | 100% | 8 parts; HUD in CombatLeft/RightHUD; `movementPenaltySystem` used in `moveAIPlayer` |
| 🎯 Vital Point Targeting | ✅ Yes | 100% data / 85% wiring | 70/70 verified; AI passes `targetVitalPointId`; `main` had 26/66 KT unlandable (P0-1 on `main`); branch: 66/66 KT landable |
| 🫀 Enhanced Anatomy | ✅ Yes | 90% | Polygon zones in `KoreanAnatomy.ts` via `VitalPointSystem`; perf claim ⛔ Unverified |
| ✨ Visual Feedback | ✅ Yes | 90% | DamageNumbers, HitEffects3D, ComboCounter, ActionFeedback all rendered |
| 😫 Pain Response | ✅ Yes | 95% | `PainResponseSystem` invoked by `CombatSystem`; 87.2% subsystem coverage |
| 🧠 Consciousness Levels | ✅ Yes | 95% | `ConsciousnessSystem` in `CombatSystem.applyCombatResult` path |
| 💨 Breathing Disruption | ✅ Yes | 90% | Used by `CombatSystem` + `PlayerEffectManager`; `BreathingIndicator` UI rendered |
| 🩹 Trauma Visualization | ✅ Yes | 85% | `TraumaOverlay3D` rendered twice in CombatScreen3D; `onInjuryCreated` wired |
| ⚖️ Balance/Vulnerability | ✅ Yes | 85% | `BalanceSystem` + `BalanceIndicatorOverlayHtml` + `getBalanceState` in AI context |
| 📊 Combat Readiness HUD | ✅ Yes | 80% | `CombatReadinessBar` → `PlayerHUD` → combat HUD components |
| 🚶 Injury-Based Movement | ✅ Partial | 70% | Applied to AI movement (`moveAIPlayer`); player-movement path via `SpeedModifierSystem` ⛔ partially verified |
| 🔊 Bone Impact Audio | ✅ Yes | 85% | `playBoneImpactSound` called in both player and AI hit handlers; 385 assets |
| **🤜 Grappling System** | ⚠️ Partial | 60% | `GrappleSystem` resolves inside `CombatSystem`, but `GrapplingIndicator3D` is **never rendered** |
| **🎯 Limb Exposure/Counter-Attacks** | 🔴 **No** | **0% in game** | `counterOpportunity` never populated; `AICounterAttackIntegration` has **0 runtime importers**; indicator never rendered (P0-4) |

**Status**: 🟠 10/14 fully wired, 3 partial, **1 dead** (grapple UI partial; limb-exposure/counters dead code).

### Quick Links
- [Combat Realism Systems Status](#-combat-realism-systems-status) - Detailed breakdown of all 14 tracked systems with wiring evidence
- [Skeletal Animation System](#-skeletal-animation-system--610--improved-content) - Branch **6/10** (`main` 4.5/10): 482 `ALL_ANIMATIONS` on branch vs 370 on `main`, 193 AT + 87 tech canonical IK clips, FK grounding measured on 5 archetypes
- [Vital Point System](#2-vital-point-system--910--verified) - Complete 70-point database (verified)
- [Performance Metrics](#-performance-metrics--benchmarks-q1-2026--dec-2026-refresh) - Bundle measured; FPS/memory unverified
- [Technical Debt](#-technical-debt--outstanding-work-dec-2026) - 16 TODOs, 10 issues, 1 PR, dead-code audit, P0 defects
- [Test Coverage](#-testing--quality-metrics) - 72.56% main baseline coverage by system (branch coverage not re-measured)
- [CombatScreen3D Details](#combatscreen3d--510--weak-integration-layer-main-4510) - Branch **5/10** (`main` 4.5/10): canonical technique playback wired, monolithic size/coverage limits remain
- [Audio System](#-audio-system--7510-mature-implementation) - 88.1% coverage
- [Roadmap](#-priority-development-roadmap) - P0/P1/P2 fix plan with timeline
- [Unique Selling Points](#-unique-selling-points-implementation-status) - USP implementation status

---

## 📊 Executive Summary

### Overall Status: **6/10** 🟡 Improved Prototype — Not Production-Ready

*(This `6/10` score is for **PR #2599 branch**. The `main` baseline score was **`4.5/10`** (Dec 18 audit on `main`, re-checked on `main` `94045c7` where noted). Score rose +1.5 points because 3 of the 4 P0 combat-loop causes (P0-1 hit timing, P0-2 AI dead-zone engagement in sims, P0-3 handler peak-time damage + canonical clip peaks) are fixed and tested on branch — held below production-ready by **P0-4 still 🔴 OPEN**, cosmetic blocking (`isBlocked:false`), no hit-stop or root motion, unchanged coverage % (`main` numbers below), and browser visual feel not manually playtested.)*

### Branch Status Summary (PR #2599, `arena/d03f243c-blacktrigram` — measured Dec 22, 2026)
- **Hit-timing P0-1 cause — fixed on branch**: `ANIMATION_HIT_TIMING` (`getAnimationHitTiming(at)`) covers **193/207** `AnimationType` values on branch vs **64/207** on `main` (`143` untimed on `main`). The 14 untimed branch ATs are non-combat locomotion/guard types (`NON_COMBAT_ANIMATION_TYPES`: `step_forward`, `step_back`, `sidestep`, `pivot`, `duck`, `lean`, `walk`, `idle_stance`, `forward_dash`, `backward_retreat`, `side_step`, `recovery`, `idle`, `stance`) and all 14 stay in `ANIMATION_REGISTRY`/`getAnimationByType`.
- **Techniques landable — 66/66 on branch vs 40/66 on `main`**: `ktLandable` (`getAnimationHitTiming(t.animationType)` defined and `isWithinHitWindow(at, peakTime)` true) is **66/66** on branch vs **40/66** on `main` (`94045c7`), so **0 of 66** KT techniques fail on missing timing on branch (vs **26/66** on `main`).
- **Canonical IK clips**: all **193** timed ATs resolve through `ANIMATION_REGISTRY.get(at)` and `getAnimationByType(at)` to their own canonical clip (`name === String(at)`, `loop === false`, 5 keyframes, exact keyframe at `hitWindow.peakTime`, `validateRecoveryPhase` valid). All **87** canonical technique IDs (66 `KOREAN_TECHNIQUE_ANIMATION_MAP` keys + 21 `TECHNIQUE_TO_ANIMATION_TYPE` keys) resolve via `getAnimation(id)` and `getAnimationById(id)` to the **same reference** (`name === id`, `loop === false`, duration `= lastKeyframe.time`, exact keyframe at mapped AT's `peakTime`) and **distinct** from the shared `getAnimationByType` AT clips. (All 82 distinct UI `getTechniquesForStanceAndArchetype` technique IDs fall inside those 87.)
- **25 overlap strings**: 25 technique IDs have strings equal to 25 timed `AnimationType` values. For those keys `ANIMATION_REGISTRY.get(at)` and `getAnimationByType(at)` return the **AT clip**, while `getAnimation(id)` and `getAnimationById(id)` (and `ALL_ANIMATIONS.get(id)`) return the **technique-ID clip** (`ALL_ANIMATIONS` spreads technique-ID clips last).
- **Actual gameplay playback (`CombatScreen3D`)**: P1 `Q`/`E` technique hotkeys and Spacebar default attack and AI `attack`/`counter`/`technique`/`combo` play the selected technique's canonical clip (`attackAnimation = clip.name = technique.id`, resolved by `useSkeletalAnimation` via `getAnimation(attackAnimation)` during `attack`/`technique_execute`/`counter` states; `techniqueId` stored in `player1TechniqueId`/`player2TechniqueId`), pass `clip.duration` to `attackDuration`/`transitionToAttack`, and bump `playbackKey` so `useSkeletalAnimation` resets `animTimeRef` and replays. Covered by `CombatScreen3D.test.tsx` (20/20 pass).
- **Peak-time damage & AI engagement (branch handlers)**: `useCombatActions` schedules a single `resolveAttack` via `scheduleStrikeAtPeak` at `hitWindow.peakTime` for `handleAttack` (`animationType ?? JAB`), `handleAIAttack` (`animationType ?? JAB`), and `handleAITechnique` (`animationType ?? SPINNING_HOOK`); canonical KT clips also have an exact keyframe at that handler peak (verified 66/66 KT and all 82 UI techniques in `AnimationRegistry.test.ts`). AI engagement-dead-zone changes in `useAICombat.ts`/`DecisionTree.ts`/`PhysicalReachCalculator.ts` pass 8-stance engagement simulations (`useAICombat.test.ts`: lands hits, no idle ticks, never stacks onto opponent).
- **What is STILL open / not claimed done**: **Skeletal Animation is NOT complete** — no root-motion translation is authored (movement still driven by gameplay code), browser visual smoothness/FPS and feel are ⛔ **unverified** (no browser/WebGL run), blocking interception is unchanged (`isBlocked: false` in `CombatSystem.ts`), **coverage (`72.56%`/`64.71%`, `41.46%`) is `main` coverage** (`vitest --coverage` was not re-run on branch), and **P0-4 limb-exposure/counter integration remains 🔴 OPEN**.

**🎯 What execution revealed**: driving the real subsystems (AI decision tree, combat hit resolution, animation registries) surfaced four P0 gameplay defects that break core combat loops — matching the reported experience ("animations extremely bad, AI fighters not working"). Every green number below is real; the defects live in the gameplay layer those numbers do not measure.

**📈 Core Metrics (Dec 18, 2026 `main` baseline unless labeled branch)**:
- ✅ **Type-check**: `tsc -b` → 0 errors
- ✅ **Lint**: `eslint .` → 0 errors, 3 warnings
- ✅ **Unit tests (`main` Dec 18 baseline)**: `11,829` passed / `0` failed / `22` skipped (457 files, 9m21s). **Re-measured Dec 22 on the same `main` commit `94045c7` and on branch with `npx vitest run --no-color`** (`main` run in detached worktree `/tmp/bt-main` on `94045c7`): `main` (`94045c7`) = **11,829 passed / 0 failed / 22 skipped** (457 files, exit 0, 551.0s); **branch** = **11,860 passed / 0 failed / 22 skipped** (457 files, exit 0, 559.3s). Branch adds **+31 passing tests** with the **same 457 test files** — every new test lives **inside pre-existing test files only** (zero net added files vs `main`).
- ⚠️ **Coverage (`main` baseline)**: **72.56% lines / 64.71% branches** are **`main` coverage** measured Dec 18, 2026 — **not branch coverage** (`vitest --coverage` was not re-run on branch) — repo goal is 75%
- ✅ **Build**: production build succeeds; single **2,681 KB JS chunk (691 KB gzip)** vs 180 KB budget
- ❌ **`npm ci`**: fails — lockfile out of sync (`Missing: typescript@5.9.3 from lock file`)
- ✅ **Vital Points**: 70/70 (4 regions, 5 severities) — **verified by executed tests**
- ✅ **Skeletal system (`main` baseline)**: `main` `ALL_ANIMATIONS` = 370 clips, 28-bone rig, 7 hand poses (branch: `ALL_ANIMATIONS` = 482 clips — 193 AT clips + 87 tech-ID clips expanded, non-combat/locomotion and stance clips kept; content improved on branch, still not marked complete — see Skeletal Animation section)
- 🟡 **Combat Realism**: 10/14 systems wired, 3 partial, **1 dead** (limb-exposure/counters **still 1 dead on branch**)
- 🟡 **AI (`main` 🔴 → branch `5.5/10`)**: `main` baseline had JEONGBO/HACKER stalling out of reach; **on branch** all 8 stances close from dead-zone and land hits in sims (`useAICombat.test.ts` 41 tests); browser playtest ⛔
- ⛔ **Performance**: 60fps/55fps claims **not verified** (no browser in sandbox)
- **Open Issues**: 10 (via GitHub API, Dec 18 2026)
- **Open PRs**: 1 (dependency bump, via GitHub API)
- **Technical Debt**: 16 non-test TODO/FIXME comments; **npm audit: 0 production / 16 dev-only vulnerabilities (1 low, 11 moderate, 4 high)**

**Critical Findings (P0 — `main` baseline on left, branch status inline where changed):**
- 🔴 **P0-1 (`main` baseline) — 26 of 66 KT techniques (~39%) can never land a hit on `main`.** On `main` (`94045c7`), `ktLandable` = **40/66** (so 26 of 66 fail): those 26 KT techniques point to `animationType` values without an `ANIMATION_HIT_TIMING` entry (`getAnimationHitTiming` undefined → `isWithinHitWindow()` returns `false`), and **143 of 207** `AnimationType` values lack timing on `main` (`64` timed on `main`). *(Dec 18 probe on an earlier commit also measured `geon_heavenly_fist` 0% at 0.6 m and GAM/GAN/GON default basics whiffing on that Dec 18 `main`.)*
  - ✅ **P0-1 hit-timing table fixed on branch (PR #2599)**: **193/207** ATs timed (`129` timed ATs added since `main`'s `64`), **66/66** KT techniques' `animationType` entries are defined and `isWithinHitWindow(at, peakTime)` is true for all 66 (`ktLandable` **66/66**), and canonical clips have a keyframe at exact `peakTime` (asserted in `AnimationRegistry.test.ts` and `fighterCostume.test.ts`).
- ✅/🟠 **P0-2 & P0-3 branch note**: on branch (`2272039` handlers/hooks preserved and tested here), `useCombatActions` resolves damage on a timer at `hitWindow.peakTime` (not at button press; tested with fake timers in `useCombatActions.test.ts`, 53 tests) and AI dead-zone engagement closes and lands hits in `useAICombat.test.ts` (41 tests) — both measured on branch below their `main` descriptions.
- 🔴 **P0-2 (`main` baseline — dead zone fixed on branch per tests; browser playtest ⛔) — AI engagement dead zone on `main`.** The decision tree attacks up to `optimalRange × 2.0` (legacy grid-cell math) while physical reach is 1.10–1.39 m. Real `AIDecisionTree` simulation: JEONGBO AI closed from 4 m → **stuck at 1.50 m with 151 attack attempts, 0 landable, 43 s elapsed, never approaching again**. Hacker additionally has a hard-coded 10 s observation phase. Players spawn 1.2–2.8 m apart — outside reach from frame one.
- 🔴 **P0-3 (`main` baseline — scheduled-at-peak on branch handlers; visual feel ⛔) — Damage resolves before the animation reaches contact on `main`.** Both handlers pass a *synthetic* `peakTime` into `resolveAttack` at input time; the 0.55–0.8 s animation plays afterwards. Hits/knockback/flinch register before the limb extends — the core reason combat visually reads as broken. No hit-stop, no root motion, AI attack cadence (200–350 ms) shorter than clips (restarts mid-blend).
- 🔴 **P0-4 — Limb-exposure/counter-attack AI integration is dead code.** `buildCombatContext()` never sets `counterOpportunity`; `AICounterAttackIntegration.ts` has 0 runtime importers; `LimbExposureSystem` only reachable through dead paths; `LimbExposureIndicator3D`/`GrapplingIndicator3D` never rendered. Its 132 tests exercise code the game never runs. **🔴 P0-4 remains OPEN on PR #2599 branch too (verified Dec 22: `buildCombatContext` still never sets `counterOpportunity`, limb-exposure indicators still unwired — deliberately untouched by this canonical animation work).**

**✅ Genuine strengths (verified):** `main` baseline: all quality gates green (tsc/eslint/11,829 tests/build on Dec 18 `main`); `src/systems` logic at 89.7% line coverage on `main` (Dec 18 `main` coverage); complete and authentic data layer (70 vital points, 8 stances, 5 archetypes, 66 techniques, Korean terminology throughout); mature audio system; EndScreen fully implemented (8 test files, 103 tests); visual feedback components present and rendered.

### Vital Point System Expansion (100% Complete)
- ✅ **70/70 vital points** — **verified**: `KOREAN_VITAL_POINTS.length === 70` asserted by `KoreanVitalPoints.test.ts`; 70 `severity` entries in `VitalPointsData.ts`
- ✅ **4 regions**: Head (12), Torso (24), Arms (17), Legs (17) — verified by data structure + tests
- ✅ **5 severity levels**: Lethal (4), Critical (18), Major (28), Moderate (16), Minor (4) — verified by tests
- ✅ **7 categories** and **14 TCM meridians** mapped; **127 medical references** cited — asserted by test suite
- ✅ Visual overlay controls with filtering — `VitalPointOverlayControlsHtml` rendered in Combat + Training screens
- ✅ Documentation in `docs/vital-points/` — present
- ⚠️ Caveat: `main` baseline: 26 of 66 KT techniques lacked timing (P0-1 on `main`); **branch**: all 66 KT techniques have timing and landable peak windows

### CombatScreen3D Refactoring (5/10 on branch, main 4.5/10)
- ✅ **Body Part Health Display** — rendered via `CombatLeftHUD`/`CombatRightHUD` (`BodyPartHealthDisplay.tsx`)
- ✅ **Performance Monitoring** — `FPSMonitor.tsx` rendered (line 2585)
- ✅ **Mobile Controls** — `MobileControlsWrapper` (VirtualDPad, ActionButtons, StanceWheel) present with tests
- ⚠️ **Code organization**: file **grew** from 2,228 → **2,875 lines** (the opposite of the refactoring goal)
- ❌ **Test coverage**: **41.46% lines / 29.74% branches** — 18 tests are smoke-only ("renders without crashing"), no gameplay-behaviour tests

### Enhanced Anatomical System
- ✅ Polygon-based zone detection — `ENHANCED_ANATOMICAL_ZONES` + `isPointInPolygon` in `src/systems/vitalpoint/KoreanAnatomy.ts` (note: the previously cited `EnhancedAnatomy.ts` **does not exist**; only `EnhancedAnatomy.test.ts` does, testing `KoreanAnatomy`)
- ✅ Zones with vulnerability calculations wired through `VitalPointSystem` → `CombatSystem`
- ⛔ **<0.01ms per check** performance claim — **not re-measured** in this assessment
- ✅ Test coverage present (`EnhancedAnatomy.test.ts`, `KoreanAnatomy.test.ts`)

### Visual Feedback System (Issue #884)
- ✅ Floating damage numbers with color-coding (Normal: cyan, Critical: gold, Vital: red)
- ✅ Hit spark particle effects (7 primary types tested) — `HitEffects3D.tsx` rendered in CombatScreen3D
- ✅ Combo counter with milestone celebrations — `ComboCounter.tsx` rendered
- ✅ Technique name display (Korean + English bilingual)
- ✅ Block/Parry visual confirmation — `ActionFeedback.tsx` rendered
- ✅ Critical hit burst effects with starburst geometry
- ✅ Mobile optimization (375x667) — components responsive (unit-tested; runtime ⛔ unverified)
- ⛔ 60fps performance with 20 simultaneous effects — **not re-measured** (unit-test level only; actual FPS requires e2e)

### Control System Consolidation
- ✅ **CONTROLS.md** — 639 lines, single source of truth document
- ✅ **Implemented core controls (verified in code)**: Stances (1–8, `CombatScreen3D.tsx:2128`), Movement (WASD/arrows via `usePlayerMovement`), Attack (Space, line 2144), Defend (**Shift**, line 2151), Vital overlay (V, line 350), Pause (Escape, line 2100), Stance side switch (**F**), Technique hotkeys (Q/E/R/T/Y/F/G/Z/X/C via `useTechniqueSelection`), F1 hints (`useKeyboardControls`)
- ⚠️ **Documented but NOT implemented** (grep-verified): **B** (block — actual key is Shift), **M** (mute), **CTRL** (precision targeting), **TAB** (technique cycle), **R** (reset stance), frame-data input queue (queue exists as `queuedInputs` display, but no 6-frame buffer semantics), gamepad
- 🔴 **Key conflict**: **F** is bound both to technique slot 5 (`useTechniqueSelection`) and to laterality switch (`handleStanceSideSwitch(0)`); both keydown listeners fire
- 🔴 **Duplicate handlers**: stance keys 1–8 are processed by **two** listeners (`useKeyboardControls` mapper + `CombatScreen3D.handleCombatInput`)
- 🚧 Advanced controls (X swap foot, Z+arrow step, directional attacks) — not found in code

---

## 🩸 Combat Realism Systems Status

### Overview
Black Trigram's **combat realism systems** distinguish it from traditional fighting games by implementing authentic martial arts consequences with anatomical pain, consciousness degradation, and combat effectiveness tracking. The systems themselves are largely implemented and unit-tested (89.7% line coverage in `src/systems`); the gaps found by this assessment are in **wiring** (which systems actually receive game events) and in the **hit/animation contract** that all of them ultimately depend on.

**🔴 Why combat reads as broken — the hit pipeline as executed:**

**Diagram below = `main` baseline flow (Dec 18). On branch PR #2599, handlers schedule `resolveAttack` at `hitWindow.peakTime` and 193/207 ATs (incl. all 66 KT types) have timing; P0-4 limb-exposure path is unaffected.**

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'primaryColor':'#e74c3c', 'primaryTextColor':'#fff', 'primaryBorderColor':'#c0392b', 'lineColor':'#e74c3c'}}}%%
flowchart LR
    A["🎯 Input<br/>Space / AI decision"] --> B["⚔️ resolveAttack()<br/>synthetic peakTime"]
    B --> C["💥 Damage applied<br/>at input time"]
    B --> D{"🎯 isWithinHitWindow?<br/>main baseline timing"}
    D -->|"✅ entry exists (64/207 on main)"| E["Hit can land"]
    D -->|"❌ missing on main (143/207)"| F["🔴 Always whiff on main<br/>26/66 KT on main"]
    C --> G["🎬 Animation plays after damage<br/>(on main; branch: peak-timed)"]
    G --> H["😡 Hit reaction precedes<br/>the visual strike (P0-3)"]
    style F fill:#c0392b,color:#fff
    style H fill:#c0392b,color:#fff
    style C fill:#e67e22,color:#fff
    style E fill:#27ae60,color:#fff
    style D fill:#3498db,color:#fff
```

### System Implementation Matrix

| System | Status | Completion % (Dec 2026) | Priority | Notes |
|--------|--------|--------------|----------|-------|
| **Body Part Health** | ✅ Wired | 100% | Complete | 8-part tracking, HUD rendered, AI movement penalties applied |
| **Vital Point Targeting** | ✅ Wired | 95% | Complete | 70/70 data verified; hit path works when timing entry exists |
| **Enhanced Anatomy** | ✅ Wired | 90% | Complete | Polygon zones in `KoreanAnatomy.ts` via `VitalPointSystem` |
| **Visual Feedback** | ✅ Wired | 90% | Complete | All 5 components rendered in CombatScreen3D |
| **Pain Response** | ✅ Wired | 95% | Complete | Inside `CombatSystem`; 87.2% subsystem coverage |
| **Consciousness** | ✅ Wired | 95% | Complete | Inside `CombatSystem`; fall integration present |
| **Breathing Disruption** | ✅ Wired | 90% | Complete | `CombatSystem` + `PlayerEffectManager` + indicator UI |
| **Trauma Visualization** | ✅ Wired | 85% | Complete | `TraumaOverlay3D` rendered ×2; injury callback wired |
| **Balance/Vulnerability** | ✅ Wired | 85% | 🟡 High | `BalanceSystem` + overlay + AI context input |
| **Combat Readiness HUD** | ✅ Wired | 80% | 🟡 High | `CombatReadinessBar` → `PlayerHUD` → HUD |
| **Injury-Based Movement** | ⚠️ Partial | 70% | 🟡 High | AI path confirmed; player path partially traced |
| **Bone Impact Audio** | ✅ Wired | 85% | Complete | Called in player + AI hit handlers |
| **Grappling System** | ⚠️ Partial | 60% | 🟡 High | Resolves in `CombatSystem`; **indicator never rendered** |
| **Limb Exposure/Counter-Attacks** | 🔴 Dead | **0% in game** | 🔴 P0 | Never populated, never rendered; 132 tests test dead code |

### Detailed System Status

#### ✅ Body Part Health System (100% Complete)
**Implementation**: December 2024 (Related to Issue #981) — **verified Dec 2026**
- **Component**: `BodyPartHealthDisplay.tsx` (rendered by `CombatLeftHUD.tsx` / `CombatRightHUD.tsx`)
- **Features (verified)**:
  - 8 individual health bars: Head, Torso, Arms (L/R), Legs (L/R) (`BodyPart` enum: head, neck, torsoUpper, torsoLower, armLeft, armRight, legLeft, legRight)
  - Color-coded health indicators; Korean/English bilingual labels
  - `movementPenaltySystem.calculateModifiedSpeed()` applied to AI movement with directional leg-damage factors
- **Integration**: ✅ Combat screen HUD + movement penalties
- **Related Issue**: Part of CombatScreen3D refactoring

#### ✅ Vital Point Targeting System (100% data / 95% wiring)
**Implementation**: December 2024 (Issues #989-#990) — **verified Dec 2026**
- **Data**: `VITAL_POINTS_DATA` — 70 points (test-asserted), `VitalPointsData.ts` (1,782 lines)
- **Components** (all rendered in Combat + Training screens):
  - `VitalPointMarkers3D.tsx` - 3D visualization
  - `VitalPointOverlayControlsHtml` - Filtering UI
- **Features**: 70 points / 4 regions / 5 severities / 7 categories; real-time filtering; 14 meridians; 127 references
- **Wiring**: `CombatSystem` uses `VitalPointSystem` (593 lines) for `processVitalPointHit` when `targetVitalPointId` is supplied; AI supplies it via `selectOptimalVitalPoint`
- **⚠️ Caveat (P0-1 on `main` baseline)**: on `main` 26 of 66 KT techniques lack hit timing on their `animationType` and cannot reach a landing window; **on branch PR #2599 this is fixed for timing (`ktLandable` 66/66)**
- **Test Coverage**: `KoreanVitalPoints.test.ts` asserts 70/70 uniqueness/severity/category distributions
- **Related Issue**: Vital point expansion project

#### ✅ Enhanced Anatomical Zones (90% Complete)
**Implementation**: `ENHANCED_ANATOMICAL_ZONES` in `src/systems/vitalpoint/KoreanAnatomy.ts` (Issue #828)
- **Actual implementation file**: `src/systems/vitalpoint/KoreanAnatomy.ts` — `ENHANCED_ANATOMICAL_ZONES`, `isPointInPolygon`, `getEnhancedZonesByPosition`, `calculateEnhancedVulnerability`, `generateVulnerabilityHeatMap`
- ⚠️ The previously cited `src/systems/vitalpoint/EnhancedAnatomy.ts` **does not exist** — only `EnhancedAnatomy.test.ts` (which tests `KoreanAnatomy`)
- **Features**: polygon-based zone detection, base zone vulnerability (0.8×–2.0×), stance modifier (0.6×–1.3×), meridian factor, time-of-day factor, capped 0.5×–3.0×
- **Wiring**: imported by `VitalPointSystem` → used by `CombatSystem`
- ⛔ **<0.01ms per check** — performance claim **not re-measured**
- **Test Coverage**: `EnhancedAnatomy.test.ts` + `KoreanAnatomy.test.ts` passing

#### ✅ Visual Feedback System (90% Complete)
**Implementation**: November-December 2024 (Issue #884) — **verified Dec 2026**
- **Components** (all with importers in `CombatScreen3D.tsx`):
  - `DamageNumbers.tsx` — rendered
  - `HitEffects3D.tsx` — rendered
  - `ComboCounter.tsx` — rendered
  - `ActionFeedback.tsx` — rendered
  - `useActionFeedback.ts` — used
- **Features**: floating color-coded damage numbers, particle hit effects, combo milestones, bilingual technique flash, block/parry confirmation, critical bursts
- ⛔ "60fps validated with 20 simultaneous effects" — unit-test level; **runtime FPS not measured**

#### ✅ Pain Response System (95% Complete - Production-Ready)
**Current Status**: Production Implementation (Issue #982) — **verified Dec 2026**
- **Component**: `src/systems/combat/PainResponseSystem.ts` (16,763 bytes; 87.2% `systems/combat` coverage)
- **Implemented (verified present + unit-tested)**:
  - Pain accumulation/decay; balance transitions READY → SHAKEN → VULNERABLE → HELPLESS
  - 충격통 (Shock Pain), 누적외상 (Cumulative Trauma), 통증과부하 (Pain Overload), 무력화한계 (Incapacitation Threshold)
  - 5 pain levels with −10%…−50% performance penalties
- **Integration**: ✅ Invoked by `CombatSystem` (`painConsciousnessUtils` bridge)
- **Test Coverage**: `PainResponseSystem.test.ts` (22,881 bytes) + utils tests passing
- **Remaining**: minor UI polish

#### ✅ Consciousness Levels (95% Complete - Production-Ready)
**Current Status**: Production Implementation (Issue #982) — **verified Dec 2026**
- **Component**: `src/systems/combat/ConsciousnessSystem.ts` (19,675 bytes)
- **Implemented (verified)**: 0–100 consciousness, head/nerve strike deductions, HELPLESS at ≤0 (3 s recovery), 4 levels (전투각성/혼란상태/기절직전/무의식), fall integration (`determineFallFromStance`)
- **Integration**: ✅ Inside `CombatSystem`; fall checks called in both hit handlers
- **Test Coverage**: `ConsciousnessSystem.test.ts` (27,849 bytes) passing
- **Remaining**: edge-case handling

#### ✅ Balance & Vulnerability (85% Complete)
**Current Status**: Wired Implementation — **wired — verified Dec 2026**
- **Implemented**:
  - 4 balance states with transitions from pain/health/consciousness/bloodLoss
  - Movement penalties (−10%/−20%/−40%), block cost modifiers
  - `BalanceIndicatorOverlayHtml` rendered; `getBalanceState()` feeds AI decision context (`opponentBalance` for kill-mode/exploitation)
- **Verified**: `BalanceSystem.ts` (32,441 bytes incl. fall/recovery tests), imported by CombatScreen3D
- **Remaining**: stance-specific vulnerability windows partially implemented

#### ✅ Trauma Visualization (85% Complete)
**Current Status**: Wired Implementation — **wired — verified Dec 2026**
- **Component**: `TraumaOverlay3D.tsx` — **rendered twice** in CombatScreen3D (lines 2416, 2426)
- **Implemented**: 4 injury types (BRUISE, CUT, LACERATION, FRACTURE), shader color blending, per-player injury tracking via `onInjuryCreated` callback (wired in both player and AI hit handlers), Korean-themed visualization
- **Remaining**: progressive bleeding rendering depth (경상출혈/중등외상/중상출혈 stages), full persistence

#### ✅ Combat Readiness HUD (80% Complete)
**Current Status**: Wired — **wired — verified Dec 2026**
- **Implemented**: `CombatReadinessBar.tsx` rendered through `PlayerHUD.tsx`, used by `CombatLeftHUD`/`CombatRightHUD`
- **Integration**: pain/consciousness/balance inputs available from `PlayerState`
- **Remaining**: mobile optimization, real-time polish

#### ✅ Breathing Disruption System (90% Complete)
**Status**: Wired — **wired — verified Dec 2026**
- **Component**: `src/systems/breathing/BreathingDisruptionSystem.ts` + `feedback.ts`
- **Integration (verified)**: imported by `src/systems/CombatSystem.ts` **and** `src/systems/PlayerEffectManager.ts`; UI via `src/components/shared/three/ui/BreathingIndicator.tsx`
- **Implemented**: 3 disruption levels (바람맞음 25% / 헐떡임 50% / severe 75% stamina penalties), Korean terminology (명치, 늑골, 횡격막)
- **Remaining**: gasping/wheezing audio cues

#### ✅ Injury-Based Movement System (70% Complete)
**Status**: Partially wired — **partially wired — verified Dec 2026**
- **Implemented**: `src/systems/bodypart/MovementPenaltySystem.ts` — directional speed penalties from body-part damage
- **Verified usage**: `useCombatActions.moveAIPlayer()` applies it every AI movement step
- **Partially verified**: player movement path via `src/systems/physics/SpeedModifierSystem.ts` (imported by combat screen) — ⛔ full trace not completed
- **Remaining**: arm-damage attack penalties, stamina coupling

#### ✅ Bone Impact Audio (85% Complete)
**Status**: Wired — **wired — verified Dec 2026**
- **Verified calls**: `combatAudio.playBoneImpactSound({damage, remainingHealth, vitalPoint, hitPosition})` in **both** `handleAttack` (player) and `handleAIAttack` (AI)
- **Audio library**: 385 audio files under `src/assets/audio` (music + sfx); `BoneImpactAudioSystem.ts` with anatomical region detection
- **Remaining**: Korean-English audio cues (TODO in code), fracture-specific variety

#### ⚠️ Grappling System (60% Complete — partially dead UI)
**Status**: Logic wired, **visual layer dead** (verified Dec 2026)
- **Wired**: `GrappleSystem.ts` (20,796 bytes) imported by `CombatSystem`; grapple techniques resolve (`handleGrappleTechnique`, 30% initial damage, control establishment)
- **Dead**: `GrapplingIndicator3D.tsx` — **0 renderers anywhere in src**; grappling state has no on-screen indicator
- **Animation**: grapple clip fallbacks exist in `useSkeletalAnimation` (`grapple_entry` → `grapple`, etc.)
- **Audio**: `useGrapplingAudio.ts` present with tests
- **Remaining**: render the indicator, expose grapple state in HUD

#### 🔴 Limb Exposure/Counter-Attacks (0% in game — DEAD CODE)
**Status**: **Not wired — the system never runs during gameplay** (verified Dec 2026)
- `DecisionTree.analyzeCounterOpportunity()` only reads `context.counterOpportunity` (`DecisionTree.ts:753-770`)
- **`buildCombatContext()` in `useAICombat.ts` never sets `counterOpportunity`**; no file under `src/components/screens/combat/**` references `LimbExposureSystem`, `detectExposure`, or `counterOpportunity`
- `src/systems/combat/AICounterAttackIntegration.ts` → **0 non-test importers**
- `src/systems/combat/LimbExposureSystem.ts` → reachable only from the dead integration module + barrel
- `LimbExposureIndicator3D.tsx` → **never rendered**
- **Conclusion**: the "100% complete / 132 tests" system is inert; its tests validate unreachable code (P0-4)

### Combat Realism Roadmap (Current Remaining Work)

**✅ Fully wired (no action)**: Body Part Health, Pain Response, Consciousness, Breathing Disruption, Bone Impact Audio, Visual Feedback, Enhanced Anatomy, Vital Point targeting.

**Remaining work (critical → polish)**:
1. 🔴 **Limb Exposure/Counter-Attacks**: wire `counterOpportunity` + render indicator, or delete the dead system (P0-4)
2. 🔴 **Hit ↔ animation sync**: resolve damage on animation hit frames; complete hit-timing table (P0-1/P0-3)
3. 🟡 **Grappling**: render `GrapplingIndicator3D`; expose grapple state in HUD
4. 🟡 **Injury-Based Movement**: verify player-movement path (AI path confirmed)
5. 🟡 **Trauma**: progressive bleeding stages (경상출혈/중등외상/중상출혈)
6. 🟡 **Breathing**: gasping/wheezing audio cues
7. 🟡 **Balance**: stance-specific vulnerability windows
8. 🟢 **Combat Readiness HUD**: mobile optimization & polish

Full fix plan with owners/timing: [Priority Development Roadmap](#-priority-development-roadmap).

### Performance Targets

- ⛔ **60fps** target on mid-range hardware — **NOT verified in this assessment** (no browser)
- ⛔ **<2ms** overhead per system per frame — **NOT re-measured**
- ✅ **Mobile-responsive** layouts (375x667+) — responsive helpers + mobile components present, unit-tested
- ✅ **Accessible** with ARIA labels and keyboard navigation — keyboard nav present; axe tests in suite (jest-axe dependency present)

---

## 🎯 Game-Design.md Compliance Matrix

*Spec: `game-design.md` (1,597 lines). Graded Dec 18, 2026 against executed code.*

| Feature Category | game-design.md Spec | Implementation Status | Completion % | Priority |
|------------------|---------------------|----------------------|--------------|----------|
| **Core Combat Mechanics** |
| Health System | Lines 43-52 | ✅ Fully Implemented | 100% | ✅ Complete |
| Pain Response | Lines 56-61 | ✅ Wired + tested (PainResponseSystem in CombatSystem) | 95% | ✅ Complete |
| Balance/Vulnerability | Lines 62-70 | ✅ Wired (states, penalties, overlay, AI input) | 85% | ✅ Complete |
| Consciousness Levels | Lines 72-78 | ✅ 4-level gradation wired + tested | 95% | ✅ Complete |
| **Player Archetypes** |
| Musa (무사) | Lines 81-100 | ✅ Fully Implemented | 100% | ✅ Complete |
| Amsalja (암살자) | Lines 107-131 | ✅ Fully Implemented | 100% | ✅ Complete |
| Hacker (해커) | Lines 132-156 | ✅ Data complete / 🔴 AI stalling (10s observation + 2.4m dead zone) | 80% | 🔴 P0 (AI) |
| Jeongbo Yowon (정보요원) | Lines 157-181 | ✅ Data complete / 🔴 AI dead zone at 1.5m (simulated stall) | 75% | 🔴 P0 (AI) |
| Jojik Pokryeokbae (조직폭력배) | Lines 182-206 | ✅ Fully Implemented | 100% | ✅ Complete |
| **Trigram System** |
| Eight Stances (☰☱☲☳☴☵☶☷) | Lines 207-272 | ✅ All 8 Implemented | 100% | ✅ Complete |
| Stance Transitions | Impl in TrigramSystem | ✅ Fully Functional | 95% | ✅ Complete |
| Stance Matchups | TrigramCalculator | ✅ Used in `resolveAttack` (stanceEffectiveness) | 90% | ✅ Complete |
| Base Techniques | 1 per stance | ✅ 6-7 per stance (51 + 15 Dark Ops = 66) — main baseline: 26 of 66 unlandable; branch: 66/66 landable | 60% | 🔴 Critical |
| **Vital Point System** |
| Total Vital Points | 70 points required | ✅ 70 Implemented & test-verified | 100% | ✅ Complete |
| Head/Neck Points | ~15 points | ✅ 12 Implemented | 80% | ✅ Complete |
| Torso Points | ~20 points | ✅ 24 Implemented | 120% | ✅ Complete |
| Limb Points | ~25 points | ✅ 34 Implemented | 136% | ✅ Complete |
| Hit Detection | Functional | ✅ Polygon-based (`KoreanAnatomy`) + reach/window checks | 100% | ✅ Complete |
| Visual Overlay | Required | ✅ Full controls (Combat + Training screens) | 100% | ✅ Complete |
| **Visual & Audio** |
| Combat Effects | Lines 273-298 | ✅ Visual Feedback System rendered | 85% | ✅ Good |
| Damage Numbers | Issue #884 | ✅ Implemented & rendered | 100% | ✅ Complete |
| Hit Effects | Issue #884 | ✅ 7+ effect types rendered | 100% | ✅ Complete |
| Combo Counter | Issue #884 | ✅ Tiered system rendered | 100% | ✅ Complete |
| Blood/Trauma | Lines 277-283 | ⚠️ TraumaOverlay3D rendered; bleeding stages partial | 70% | 🟡 High |
| Sound Design | Lines 284-291 | ✅ 385 assets, bone-impact wired, 88.1% coverage | 85% | ✅ Good |
| Body Response | Lines 292-298 | ⚠️ Hit reactions exist but **desynced from damage** (P0-3) | 40% | 🔴 Critical |
| **Training Modes** |
| Anatomical Study | Lines 317-323 | ⚠️ Vital point practice present (markers + overlay in training) | 60% | 🟡 High |
| Martial Techniques | Lines 324-330 | ⚠️ Technique execution works; main: 26/66 KT unlandable; branch: 66/66 landable (P0-1 timing fixed on branch) | 55% | 🔴 Critical |
| Combat Training | Lines 331-337 | ⚠️ Single dummy mode (`TrainingDummy3D`) | 45% | 🟡 High |
| Mental Cultivation | Lines 338-344 | ❌ Not Implemented | 0% | 🟠 Medium |
| **Game Screens** |
| Intro Screen | Functional | ✅ Three.js (612 lines, 75.6% coverage) | 90% | ✅ Good |
| Combat Screen | Functional | ⚠️ Functional but P0 defects (AI/animation/hit-sync) | 55% | 🔴 Critical |
| Training Screen | Functional | ✅ Three.js (1,073 lines, 55.9% coverage) | 70% | 🟡 Needs Work |
| Controls Screen | Functional | ✅ Three.js (1,566 lines, 87.8% coverage) | 95% | ✅ Complete |
| Philosophy Screen | Functional | ✅ Three.js (702 lines, 78.3% coverage) | 95% | ✅ Complete |
| End Screen | Required | ✅ Implemented (448 lines, 8 test files/103 tests) | 100% | ✅ Complete |

---

## 🔬 Detailed System Analysis

### 1. Combat System Deep Dive – **7/10** ⚠️ Strong logic, broken contracts

**Note**: This rating reflects the **backend combat logic** (`CombatSystem.ts`), distinct from **CombatScreen3D** (branch **5/10**, `main` 4.5/10) which is the UI component.

**What's Implemented (verified):**
- ✅ Core combat resolution (`CombatSystem.resolveAttack`) — reach + hit-window + accuracy + stance effectiveness
- ✅ Damage calculation with stance modifiers, crit rolls, knockback physics (`calculateKnockback`)
- ✅ Body part health tracking (8 parts) + directional movement penalties
- ✅ Pain accumulation (충격통/누적외상/통증과부하) wired via `painConsciousnessUtils`
- ✅ Consciousness 4-level state machine wired, with fall integration
- ✅ Balance state machine (READY → SHAKEN → VULNERABLE → HELPLESS)
- ✅ Breathing disruption wired; grapple techniques resolve; vital-point targeting path
- ✅ Ki/stamina economy, technique cooldowns, isExecutingTechnique gating

**Implementation Files (measured):**
- `src/systems/CombatSystem.ts` (**1,585 lines**, 86.56% lines / 77.74% branches)
- `src/systems/combat/*` — BalanceSystem, ConsciousnessSystem, PainResponseSystem, GrappleSystem, LimbExposureSystem (dead), SlowMotionController (dead), etc. (87.2% lines)
- `src/systems/VitalPointSystem.ts` (593 lines) — used by CombatSystem
- `src/systems/TrigramSystem.ts` (553 lines) — stance effectiveness
- `src/components/screens/combat/hooks/useCombatActions.ts` (1,340 lines) — player/AI action handlers

**What's Missing / Broken (Dec 2026 findings):**
- 🟡 **Hit window table (`main` baseline incomplete)** — on `main` **143/207** `AnimationType` values lack timing and 26/66 KT lack a landable window (`40/66` landable); **on branch** 193/207 ATs are timed (`14` non-combat types untimed) and **66/66 KT** are landable (P0-1 timing gap closed on branch)
- 🟡 **Damage timing (`main` decoupled; branch scheduled at peak)**: on `main` damage resolved at input time; on branch `handleAttack`/`handleAIAttack`/`handleAITechnique` in `useCombatActions.ts` schedule `resolveAttack` once at `hitWindow.peakTime` (`scheduleStrikeAtPeak`) and `CombatScreen3D` plays peak-aligned canonical clips (unit-tested; real-time visual contact alignment in browser ⛔)
- 🔴 **Blocking does not intercept damage** — `isBlocked` is hardcoded `false` in every `resolveAttack` return; `handleDefend` only toggles a flag + message for 1 s
- ⚠️ Dead code with latent bug: `handleTechniqueExecute` (unused) contains pixel-era `distance < 150` check that is always true in metres
- ⚠️ `SlowMotionController` (0 importers), `TrainingCombatSystem` (barrel-only)
- ⚠️ Adaptive difficulty fed with hardcoded TODO stubs (`combosExecuted: 0`, `avgReactionTimeMs: 600`…)

**Test Coverage** (measured):
- `CombatSystem.test.ts`: 1,801 lines of tests; `src/systems` overall **89.7% lines / 81.1% branches**
- Combat screen coverage: **40.4% on `main`** (`main` coverage — branch `--coverage` not run; branch added +2 behavioral playback tests to `CombatScreen3D.test.tsx` and CI `unit-tests`/`e2e-tests` pass on branch)

**Priority Actions:**
1. ✅ Done on branch: `ANIMATION_HIT_TIMING` covers 193/207 ATs incl. all 66 KT techniques with tests in `AnimationRegistry.test.ts` (`main` still needs PR merge) — P0-1 timing cause closed on branch
2. 🟡 On branch: hits resolve at `hitWindow.peakTime` in handlers (tests pass); still open beyond branch: hit-stop, browser visual verification, and exact impact-frame parity in live rendering (P0-3 residual)
3. 🔴 Make block/parry actually intercept `resolveAttack`
4. 🟡 Wire or delete limb-exposure/counter integration (P0-4)
5. 🟡 Replace adaptive-difficulty TODO stubs with real metrics

---

### 2. Vital Point System – **9/10** ✅ Verified

**Current Implementation (verified Dec 18, 2026):**
```
Implemented: 70 vital points (100% of target) — test-asserted (KoreanVitalPoints.test.ts)
Files:
- src/systems/vitalpoint/KoreanVitalPoints.ts (KOREAN_VITAL_POINTS export)
- src/systems/vitalpoint/VitalPointsData.ts (1,782 lines, 70 severity-tagged entries)
- src/systems/VitalPointSystem.ts (593 lines, used by CombatSystem)
- docs/vital-points/ (documentation present)
```

**Implemented Vital Points (70 total):**

**Head Region (12 points)**:
1. 백회혈 (baekhoeheol) - Crown Point / Anterior Fontanelle - Critical
2. 태양혈 (taeyang-hyeol) - Temple / Temporal Region - Critical
3. 인영 (inmyeong) - Man's Welcome / Carotid Artery - Lethal
4-12. Plus 9 additional head points (jaw, eye regions, back of skull, etc.)

**Torso Region (24 points)**:
1. 명문 (myeongmun) - Gate of Life / L2-L3 Vertebrae - Major
2. Solar plexus, liver, kidneys, floating ribs, sternum
3-24. Plus 22 additional torso points

**Arms Region (17 points)**:
- Shoulder, elbow, wrist, hand pressure points, joint manipulation points, nerve pathways

**Legs Region (17 points)**:
- Hip, knee, ankle, foot pressure points, mobility/structural destruction points, balance disruption points

**Statistics (test-verified):**
- **Severity Distribution**: Lethal (4), Critical (18), Major (28), Moderate (16), Minor (4)
- **Category Distribution**: Neurological (22), Skeletal (15), Joint (12), Organ (9), Muscular (7), Vascular (3), Respiratory (2)
- **TCM Integration**: 14 meridians mapped; **Medical References**: 127 sources cited

**What Works Excellently:**
- ✅ Complete 70-point database with bilingual names — **verified by executed tests**
- ✅ Visual overlay controls (`VitalPointOverlayControlsHtml`) rendered in Combat + Training
- ✅ Polygon-based hit detection (`isPointInPolygon` in `KoreanAnatomy.ts`)
- ✅ TCM meridian associations; effect system integration
- ✅ Mobile-responsive overlay; bilingual interface

**VitalPointSystem.ts Implementation:**
- ✅ Hit processing, damage multipliers by severity, status effect application
- ✅ Advanced vulnerability calculations (meridian flow, time-of-day, stance) via `ENHANCED_ANATOMICAL_ZONES`

**What's Missing:**
- 🔴/🟢 **Reachability gap (P0-1 on `main`)**: on `main`, 26/66 KT techniques have no hit window for their `animationType` (`40/66` landable); on branch PR #2599 all **66/66** KT techniques' `animationType` has timing and is landable at peak (0% point-blank whiff rate caused by missing timing eliminated on branch; positional reach still applies)
- ⚠️ Difficulty-based vital point availability — not implemented
- ⚠️ Visual anatomical diagrams (SVG/PNG) — not present
- ⚠️ In-game encyclopedia mode — not present

**Priority Actions:**
1. 🟢 On branch PR #2599: hit-timing table expanded to 193/207 ATs and 66/66 KT landable (P0-1 timing item done on branch; action item remaining relevant to `main` until PR merges)
2. 🟢 Difficulty-based filtering for training mode
3. 🟢 SVG anatomical diagrams; in-game encyclopedia

---

### 3. Trigram System – **8.5/10** ✅ Strong Foundation (data & branch timing verified)

*(Branch rating: `8.5/10` vs `main` baseline `8/10` — data model unchanged, raised half a point because on branch all 66 KT techniques and each stance's basic attack now have hit timing and a canonical technique-ID clip instead of missing windows/generic fallback.)*

**Implementation Status:**

**Eight Trigram Stances** (All Implemented):
- ☰ **건 (Geon)** - Heaven: Direct force techniques ✅
- ☱ **태 (Tae)** - Lake: Fluid joint manipulation ✅
- ☲ **리 (Li)** - Fire: Precise nerve strikes ✅
- ☳ **진 (Jin)** - Thunder: Explosive power techniques ✅
- ☴ **손 (Son)** - Wind: Continuous pressure attacks ✅
- ☵ **감 (Gam)** - Water: Flow and adaptation techniques ✅
- ☶ **간 (Gan)** - Mountain: Defensive mastery ✅
- ☷ **곤 (Gon)** - Earth: Grounding and takedown techniques ✅

**System Files (measured):**
- `src/systems/TrigramSystem.ts` (553 lines) - stance effectiveness used in every `resolveAttack`
- `src/systems/trigram/TrigramCalculator.ts` - stance matchups
- `src/systems/trigram/TransitionCalculator.ts` - transition costs
- `src/systems/trigram/KoreanCulture.ts` - cultural authenticity
- `src/systems/trigram/KoreanTechniques.ts` - technique management API
- `src/systems/trigram/techniques/*.ts` - **66 technique definitions** (measured)
- `src/systems/trigram/StanceManager.ts` - laterality switching (used by `handleStanceSideSwitch`)

**Techniques Implemented (measured Dec 2026):**
| Stance | Count | Examples | Hit-timing status |
|--------|-------|----------|-------------------|
| Geon | 7 | Heaven Strike (천둥벽력), + `geon_heavenly_fist` etc. | main baseline: 5/7 unlandable; branch: 7/7 GEON KT landable |
| Tae | 7 | Flowing Strikes (유수연타) | ⚠️ 1/7 unlandable |
| Li | 6 | Flame Spear (화염지창) | ✅ all landable |
| Jin | 6 | Lightning Flash (벽력일섬) | ⚠️ 2/6 unlandable |
| Son | 6 | Whirlwind Barrage (선풍연격) | ⚠️ 4/6 unlandable |
| Gam | 6 | Water Counter (수류반격) | 🔴 **basic attack unlandable** (no timing) |
| Gan | 6 | Rock Defense (반석방어) | 🔴 **basic attack unlandable** (no timing) + defensive technique listed first |
| Gon | 6 | Earth Embrace (대지포옹) | 🔴 **basic attack unlandable** (no timing) |
| Dark Ops (Amsalja) | 15 | nerve/choke/lock techniques | ⚠️ several unlandable |
| **Total** | **66** | | **main baseline: 26 (39%) cannot hit on main; branch: 0 missing-timing fails (66/66 landable)** |

**What's Missing:**
- 🟡 **Hit-timing coverage**: `main` had P0-1 gaps (see above); **on branch 66/66 KT techniques have timing and landable windows (`ktLandable` 66/66)**, covered by guard tests
- ⚠️ Advanced/Master level techniques — not implemented
- ⚠️ Combo chains — `AIComboSystem` exists but combo flow in-game is limited
- ⚠️ Technique lists mix defensive techniques into attack slots (e.g., `gan_rock_defense` is Geon-slot #1)

**Test Coverage:**
- `TrigramSystem.test.ts`, `TrigramCalculator.test.ts`, `TransitionCalculator.test.ts`, `KoreanCulture.test.ts`, `KoreanTechniques.test.ts` — all passing; trigram subsystem ~90% covered

**Priority Actions:**
1. ✅ On branch: hit timing added for all 66 techniques + guard tests in `AnimationRegistry.test.ts` (`main` needs PR merge)
2. 🟡 Reorder/curate stance technique lists (attack slots should be attacks)
3. 🟠 Expand combo chains; archetype-specific variants

---

### 4. Player Archetypes – **8/10** ✅ Complete data, AI behaviour caveats

All 5 archetypes from game-design.md fully implemented with complete data (**verified Dec 2026**):

#### 1. 무사 (Musa) - Traditional Warrior ✅
- **Philosophy**: Honor through strength, disciplined combat
- **Combat Style**: Direct confrontation, overwhelming force
- **Preferred Trigrams**: ☰ Heaven, ☳ Thunder
- **Techniques**: 관절기법 (Joint Techniques), 급소타격 (Vital Point Strikes), 제압술 (Submission)
- **Bonuses**: Damage resistance +20%, Joint techniques +50%, Military discipline +30%
- **AI**: `AGGRESSIVE_STRIKER` personality (optimalRange 0.4 m) — **closes and fights correctly** (probe: approach 97% at 1.0 m, attacks at 0.8 m)
- **Status**: Fully implemented; `main` baseline had 5/7 GEON techniques unlandable (P0-1 on `main`); on branch all 66 KT techniques (incl. all 7 GEON) are landable

#### 2. 암살자 (Amsalja) - Shadow Assassin ✅
- **Philosophy**: Efficiency through invisibility, one perfect strike
- **Combat Style**: Stealth approaches, instant takedowns (15 Dark Ops techniques)
- **Preferred Trigrams**: ☴ Wind, ☵ Water
- **Techniques**: 무성제압 (Silent Takedowns), 신경파괴 (Nerve Strikes), 호흡차단 (Respiratory Attacks)
- **Bonuses**: Stealth +80%, One-strike kill +100%, Silent movement +50%
- **Status**: Fully implemented; ⚠️ 4/8 SON techniques unlandable

#### 3. 해커 (Hacker) - Cyber Warrior ⚠️
- **Philosophy**: Information as power, technological advantage
- **Combat Style**: Environmental manipulation, tech-assisted strikes
- **Preferred Trigrams**: ☲ Fire, ☱ Lake
- **Techniques**: 해부학적분석 (Anatomical Analysis), 생체역학파괴 (Biomechanical Destruction), 체계적제압 (Systematic Incapacitation)
- **Bonuses**: Precision analysis +60%, Environmental control +40%, Data optimization +30%
- **AI**: `main` 🔴 had 10-second observation + attack range 2.4 m ≫ physical reach 1.2 m → whiff zone 1.2–2.4 m (P0-2). **Branch**: post-observation `DecisionTree` uses physics strike ranges (`getArchetypeCloseRange`/`getArchetypeMaxReach` + defender radius), and `useAICombat` moves Hacker on a safe ring during the first 10 s observation instead of walking to 1.2 m (`useAICombat.test.ts`). Note: the **10 s observation duration itself is unchanged**.
- **Status**: Data complete; **AI does not reliably engage**

#### 4. 정보요원 (Jeongbo Yowon) - Intelligence Operative ⚠️
- **Philosophy**: Knowledge through observation, strategic thinking
- **Combat Style**: Psychological manipulation, precise timing
- **Preferred Trigrams**: ☶ Mountain, ☷ Earth
- **Techniques**: 고통순응 (Pain Compliance), 심리적압박 (Psychological Pressure), 정보추출 (Information Extraction)
- **Bonuses**: Psychological warfare +50%, Strategic analysis +40%, Pain compliance +70%
- **AI**: `main` 🔴 `BALANCED_FIGHTER` **stalled at 1.50 m, 151 whiffing attacks** (P0-2); **branch 🟢** 8-stance simulations (incl. JEONGBO) close into reach and land ≥5 hits in 15 s (`useAICombat.test.ts`, 41 tests)
- **Status**: Data complete; **AI does not reliably engage**

#### 5. 조직폭력배 (Jojik Pokryeokbae) - Organized Crime ✅
- **Philosophy**: Survival through ruthlessness, practical violence
- **Combat Style**: Dirty fighting, improvised weapons
- **Preferred Trigrams**: ☳ Thunder, ☵ Water
- **Techniques**: 환경활용 (Environmental Usage), 더러운기법 (Dirty Techniques), 생존격투 (Survival Fighting)
- **Bonuses**: Dirty fighting +80%, Survival instinct +60%, Street smart +50%
- **Status**: Fully implemented (optimalRange 0.4 m → AI closes correctly)

**Implementation Files**: `src/data/archetypePhysicalAttributes.ts`, `src/systems/ai/AIPersonality.ts` (ARCHETYPE_BEHAVIORS), `src/systems/trigram/techniques/*`

**What's Missing:**
- ⚠️ Archetype-specific story/lore screens (brief descriptions only)
- ⚠️ Visual differentiation in combat (shared animation set)
- 🟡 `main` AI range defects for 2/5 archetypes: **engagement fixed on branch in sims**; the 10 s Hacker observation *duration* itself is still 10 s (Hacker circles on a safe ring during it)

---

### 5. Screen-by-Screen Analysis

#### IntroScreen – **7.5/10** ✅ Production Ready

**File**: `src/components/screens/intro/IntroScreen3D.tsx` (612 lines)

**What Works (verified):**
- ✅ Three.js implementation with Html overlays
- ✅ Archetype selection carousel (5 archetypes)
- ✅ Bilingual UI (Korean/English); Korean cyberpunk aesthetic
- ✅ Audio integration (menu sounds, archetype themes)
- ✅ Menu navigation (Combat, Training, Controls, Philosophy)
- ✅ Responsive layout helpers

**Components**: `ArchetypeCardGrid`, `EnhancedArchetypeDisplay`, menu sections (multiple `*.test.tsx` passing)

**What's Missing:**
- ⚠️ Background parallax (static currently); animated cityscape layers
- ⚠️ Touch swipe to change archetype
- ⚠️ Version/MOTD blocks hardcoded

**Test Coverage (measured)**: screen dir **75.6% lines / 75.4% branches**; `IntroScreen3D.tsx` 64.64% lines

**Priority Actions:**
1. 🟡 Parallax background layers
2. 🟠 Touch gestures; dynamic version/news loading

---

#### CombatScreen3D – **5/10** 🟠 Weak Integration Layer (main 4.5/10)

**File**: `src/components/screens/combat/CombatScreen3D.tsx` (**2,917 lines on branch**; `main` baseline: 2,875 lines)

**Score rationale (branch `5/10` vs `main` `4.5/10`)**: Raised by half a point because attacks now play the selected technique's canonical IK clip with matching duration and `playbackKey` restart (tested in `CombatScreen3D.test.tsx`), and handlers fire `resolveAttack` at `peakTime`. Held at `5` (still 🟠 weak integration layer) because the file is still ~2.9k lines, `41.46%` screen coverage is a `main` coverage number not re-measured on branch, and real-browser feel was not manually reviewed.

**What Works (verified):**
- ✅ Three.js arena, 3D characters, camera framing (`CombatFighterCamera`, `combatCameraFraming`)
- ✅ Player movement (WASD via `usePlayerMovement`), round system, pause, restart, match scoring
- ✅ Hit detection & damage application (both directions), knockback, fall checks
- ✅ AI opponent wiring (`useAICombat` → `executeAIActionCallback`) — actions fire; see AI section for defects
- ✅ Stance switching 1–8, laterality switch (F), technique hotkeys (Q/E/R/T/Y/F/G/Z/X/C)
- ✅ **Body Part Health Display** (via `CombatLeftHUD`/`CombatRightHUD`)
- ✅ **FPSMonitor** rendered
- ✅ **Mobile Controls Wrapper** (VirtualDPad, ActionButtons, StanceWheel) + `GestureRecognizerPure`
- ✅ **Visual Feedback (Issue #884)**: DamageNumbers, HitEffects3D, ComboCounter, ActionFeedback all rendered
- ✅ **TraumaOverlay3D** rendered ×2; **VitalPointMarkers3D** + overlay controls
- ✅ **Input buffer display** (`InputBufferDisplay` + `queuedInputs` from `useKeyboardControls`)
- ✅ **Canonical technique playback (`branch` verified in `CombatScreen3D.test.tsx`)**: P1 `Q`/`E`/Spacebar and AI `attack`/`counter`/`technique`/`combo` set `attackAnimation` to canonical tech clip (`clip.name = id`), `attackDuration`/`transitionToAttack` to `clip.duration`, set `player1TechniqueId`/`player2TechniqueId`, and increment `playbackKey` so `useSkeletalAnimation` restarts from `t = 0`

**Components (measured)**: `src/components/screens/combat/**` = 59 files, 3,965 instrumented lines

**Hooks (measured coverage)**:
- `useCombatState.ts`, `useCombatActions.ts` (branch 1,499 lines; `main` 1,340 lines), `useCombatAudio.ts`, `useAICombat.ts` (branch 1,767 lines; `main` 1,424 lines), `useCombatLayout.ts`, `useCombatAttackMovement.ts`, `usePreloadCombatAudio.ts`, `useGrapplingAudio.ts`

**What's Broken (P0, see Executive Summary):**
- 🟡 AI dead zone (`main` 🔴 → `branch` fixed in sims): JEONGBO/HACKER dead-zone stall fixed in 8-stance meter simulations (`useAICombat.test.ts`); browser manual playtest still ⛔
- 🟡 Damage timing (`main` at input time → `branch` scheduled at `hitWindow.peakTime` in `useCombatActions.ts`, tested with fake timers; live visual contact timing ⛔)
- 🔴 Limb-exposure/counter integration never populated (P0-4)
- 🔴 On `main` baseline: 26/66 KT techniques can never land due to missing timing (P0-1 on `main`); **on branch**: 66/66 KT landable at `peakTime` (P0-1 timing cause fixed)
- ⚠️ Two keydown listeners both process stance keys 1–8; **F key conflict** (technique slot 5 vs laterality switch)
- ⚠️ God-component: 2,875 lines owning rounds, AI, animation, input, HUD, camera, audio, difficulty

**Test Coverage (measured)**:
- `CombatScreen3D.test.tsx`: **18 smoke tests** ("renders without crashing", responsive variants)
- Screen dir: **40.4% lines / 38.8% branches**; `CombatScreen3D.tsx` itself **41.46% lines / 29.74% branches**
- No automated test drives a full round, an AI engagement, or a hit/animation sequence

**Priority Actions:**
1. 🟡 On branch: P0-1 hit-timing fixed (`66/66` KT landable) and P0-2/P0-3 handler tests green; **P0-4 still 🔴 OPEN** (see roadmap)
2. 🔴 Add behavioural integration tests (simulated round: AI closes, hits land, health drops)
3. 🟡 Extract round controller / AI wiring / animation controller from the god component
4. 🟡 Resolve key conflicts (F, duplicate 1–8 handlers); align CONTROLS.md with reality
5. 🟢 Raise screen coverage toward the repo's own 75% bar

---

#### TrainingScreen3D – **6.5/10** ⚠️ Functional But Limited

**File**: `src/components/screens/training/TrainingScreen3D.tsx` (1,073 lines)

**What Works (verified):**
- ✅ Training arena with `TrainingDummy3D` target
- ✅ Vital point targeting practice (`VitalPointMarkers3D` + overlay controls imported)
- ✅ Distance/accuracy tracking; stance switching; bilingual feedback
- ✅ Uses `AnimationUpdater`, `CombatFighterCamera`, `CombatArena3D` (shared with combat)
- ✅ Mobile controls (StanceWheel DOM version) + gesture recognizer
- ✅ Lazy-loaded screen (code-split in App.tsx)

**What's Missing:**
- ❌ Progressive difficulty system; dummy movement/reactions
- ❌ Combo practice mode; score persistence/leaderboard
- ❌ Audio coaching; multiple training scenarios
- 🟡 Training timing: TrainingScreen3D uses its own `useTrainingActions` reach-based frame path (`gap <= reach` at `impactFrame`), not `CombatSystem.resolveAttack`; `main` doc cited P0-1 for GAM/GAN/GON basics. On branch all 66 KT have timing and canonical clips — hit success in training is governed by stance positioning (`gap <= reach`).

**Test Coverage (measured)**: screen dir **55.9% lines / 54.6% branches**; `TrainingScreen3D.tsx` 59.37% lines / 29.22% branches

**Priority Actions:**
1. 🟡 Difficulty progression, moving targets, audio coaching
2. 🟠 Multiple training scenarios; mental cultivation mode (game-design.md lines 338-344)
3. 🟡 Branch unblocks KT hit timing (66/66 KT timed on branch); Training practice hits still depend on practice reach (`gap <= reach`) — unchanged hit formula

---

#### ControlsScreen – **8.5/10** ✅ Excellent (with doc-drift caveat)

**File**: `src/components/screens/controls/ControlsScreen3D.tsx` (1,566 lines)

**What Works (verified):**
- ✅ Comprehensive control listing, bilingual, organized by category
- ✅ Keyboard navigation; responsive layout; visual styling
- ✅ `ControlsGuide`, `KeyboardHints`, `ControlBindingsOverlayHtml` components

**What's Missing / Drift:**
- ⚠️ **Documented controls that don't exist in code**: B (block), M (mute), CTRL (precision targeting), TAB (cycle techniques), R (reset stance), frame-perfect input buffer semantics, gamepad
- ⚠️ Actual bindings differ (Shift = defend, F = laterality + technique slot 5 conflict)
- ⚠️ No interactive preview; no touch-control guide detail

**Test Coverage (measured)**: screen dir **87.8% lines / 67.3% branches** (highest of all screens)

**Priority Actions:**
1. 🔴 Reconcile CONTROLS.md / ControlsScreen content with implemented keys
2. 🟠 Interactive control demos; gamepad documentation (if implemented later)

---

#### PhilosophyScreen – **8.5/10** ✅ Excellent

**File**: `src/components/screens/philosophy/PhilosophyScreen3D.tsx` (702 lines)

**What Works (verified):**
- ✅ Eight trigram philosophy detailed; archetype philosophies
- ✅ Korean martial arts values; bilingual content; cultural authenticity
- ✅ Layout + components tested

**What's Missing:**
- ⚠️ Content hardcoded (should be data-driven)
- ⚠️ No ambient audio/narration; no interactive elements

**Test Coverage (measured)**: screen dir **78.3% lines / 78.2% branches**

**Priority Actions:**
1. 🟠 Externalize content to data files; ambient soundscape; interactive demos

---

#### EndScreen – **8.5/10** ✅ FULLY IMPLEMENTED

**Status**: ✅ Fully functional — **verified Dec 2026**

**Implemented Features (verified)**:
- ✅ Victory/Defeat determination based on health/consciousness
- ✅ Winner announcement, bilingual Korean-English display
- ✅ Match statistics (hits, vital points, combos, techniques)
- ✅ Performance metrics + S/A/B/C/D/F rating system
- ✅ 3D victory/defeat animations (VictoryAnimation3D, DefeatAnimation3D)
- ✅ Korean cyberpunk aesthetic with particle effects
- ✅ Navigation: Return to Menu, Rematch, Training Mode
- ✅ Responsive layout
- ✅ **Unit tests: 103 passing tests across 8 test files** (counted from test files)
- ✅ E2E spec: `cypress/e2e/screens/end-screen.cy.ts` exists (⛔ not run here)

**Components**: `EndScreen3D.tsx` (448 lines) + WinnerDisplay, MatchStatistics, PerformanceBreakdown, PerformanceRating, NavigationButtons overlay components

**Integration**: ✅ App.tsx routing, CombatScreen3D → EndScreen flow, rematch, training navigation

**Coverage caveat (measured)**: screen dir **55.7% lines / 57.1% branches** — mid-range; no behavioural round/AI tests

**Priority**: ✅ Complete for v1.0 flow; raise coverage, verify e2e in CI with real WebGL

---

## 🦴 Skeletal Animation System – **6/10** 🟡 Improved Content

> **Score rationale (`6/10` on branch vs `4.5/10` on `main`)**: Scores the **branch** skeletal system. Sub-score rows in the table below average to **≈6.0/10**: Hit Timing (`2 → 8`), IK (`5` on `main` where it was unmeasured → `8` with FK-verified ground contact), Technique Animations (`3 → 6.5` with 193 AT + 87 tech-ID canonical IK clips), and Hit Reactions (`3 → 5` because `resolveAttack` now fires at `peakTime` in branch handlers) improved substantially, while **Walk/Run root motion (`4`)**, **Defend/Block (`3`)**, **Combo flow (`4`)**, and **Grapple UI (`5`)** were not fixed. **Not complete**: canonical clips use ~20 family-level IK motion templates with per-technique peak/recovery timing rather than 280 bespoke choreographies, and real-browser visual feel was not manually assessed (GitHub CI `e2e-tests` do pass on branch code).

### Executive Summary

The **Black Trigram Skeletal Animation System** provides a 28-bone rig, state machine, hand poses, IK helpers, and hit-timing hooks — **`ALL_ANIMATIONS` grew from 370 on `main` to 482 on branch** (193 canonical combat AT clips + 87 dedicated technique-ID clips added on top of existing locomotion/stance/non-combat clips). Line coverage of **92.3%** in `src/systems/animation/` is **`main` coverage** (branch `--coverage` not re-run, though CI `unit-tests` passes on branch). Branch rates **6/10 overall** (`main` was **4.5/10**): the *engine* is sound (~7/10) and *canonical IK combat content + timing* is now grounded and peak-aligned on all 5 archetypes (measured below), while *procedural 5-keyframe family templates*, *lack of root motion*, *cosmetic blocking*, and *unverified live visual feel* keep it well below completion.

**Verified Dec 18, 2026 (measured):**
- ✅ **Full 28-bone hierarchy** — `SkeletalPlayer3D.tsx` + `useSkeletalAnimation.ts` (verified)
- ✅ **370 clips registered** in `ANIMATION_CLIP_IDS`/`AUDIO_CLIP_IDS` (measured); 33 in `MartialArtsAnimationBuilder` base catalog
- ✅ **AnimationStateMachine.ts** (1,971 lines) with stance/technique/crouch/grapple transitions
- ✅ **AnimationHitTiming.ts** — hit windows with per-type overrides (`HIT_WINDOW_OVERRIDES` for technique types, ground_3/4, clinch)
- ✅ **AnimationPoseUtils** with mirrored stance poses; **AnimationRhythm** beat-sync; **AnimationQuality** adaptive LOD
- ✅ **AnimationBuilderRegistry** lazy-loads builders for `combat_*` types; **AnimationFactoryRegistry** similar for fighters
- ✅ **Hand pose subsystem**: 7 authored `HandPose` presets (fist/palm/grab/ridge-hand etc.) with `applyHandPoseToRig` blending
- ✅ **Cinematic camera system** + `CinematicCombatSequence` (slow-mo sequences exist — but `SlowMotionController` is unwired dead code)
- ✅ Documentation: `src/systems/animation/README.md` describes the full architecture

**What's Weak / Broken (measured):**
- ✅/🔴 **Hit-window table status** (`main` baseline 🔴, **branch** ✅ for combat): on `main` `ANIMATION_HIT_TIMING` lacks **143/207** AT values (`64` timed) and 26/66 KT techniques' `animationType` has no timing (`40/66` KT landable); **on branch** `ANIMATION_HIT_TIMING` has **193/207** entries (only the 14 `NON_COMBAT_ANIMATION_TYPES` untimed) and **66/66** KT techniques are landable at `peakTime`
- 🔴/🟢 **Damage timing (P0-3 on `main`; scheduled at peak on branch handlers)**: on `main` damage fired at input time with synthetic `peakTime`; on branch `useCombatActions` handlers (`handleAttack`, `handleAIAttack`, `handleAITechnique`) schedule `resolveAttack` once at `hitWindow.peakTime` and `CombatScreen3D` transitions to the matching canonical clip whose peak keyframe is at that time (unit-tested on branch; browser visual confirmation ⛔ not run)
- ⚠️ **AI cadence vs clips** (`main` issue; mitigated on branch timing hooks, full cadence tuning ⛔ unverified visually) — original `main` finding: AI cadence 200–350 ms vs clips 0.55–0.8 s caused mid-blend restarts; on branch clips use per-technique `clip.duration` and `playbackKey` restarts, but browser visual smoothness remains ⛔ unverified
- ⚠️ **Sparse keyframes**: measured in builder catalog — jab **4 keyframes/0.55 s**, walk **5 keyframes/0.8 s**, stance idle **7 keyframes/2.4 s played at 0.5× speed** (4.8 s effective). Motion between authored Euler poses is engine-interpolated, not authored.
- ⚠️ **No root motion**: characters stay in place (translation handled by gameplay code) — charges/retreats read as sliding — **still true on branch** (no root-motion translation authored on branch canonical clips either)
- ⚠️ **Pose data** (`main` vs branch) — `main` baseline: hand-authored Euler poses, 33-builder base catalog vs 370 `ALL_ANIMATIONS` IDs; **branch**: 193 timed AT clips + 87 technique-ID clips generated by canonical IK pose solver in `SkeletonRig.ts`/`StanceAttackAnimations.ts` (still procedurally posed keyframes rather than mocap, and many non-combat legacy clips unchanged)
- ⚠️ `AnimationHitTiming.ts` file itself has **no dedicated test file** (coverage 89.7% via indirect imports)

### Branch Update (PR #2599) — Canonical IK Combat & Technique Clips (Dec 22, 2026)

Everything in this subsection was measured on **Dec 22, 2026** by executing scripts (`tsx`) and unit tests (`vitest`) against `main` (`94045c7`, in a detached worktree) and branch `arena/d03f243c-blacktrigram`.

#### Measured `main` vs branch comparison

| Metric | `main` (`94045c7` baseline) | Branch (`arena/d03f243c-blacktrigram`, PR #2599) |
|--------|------------------------------|-----------------------------------------------|
| `AnimationType` enum values | 207 | 207 |
| Timed ATs (`getAnimationHitTiming(at)` defined) | **64/207** (**143** lack timing on `main`) | **193/207** (the 14 untimed are `NON_COMBAT_ANIMATION_TYPES` — step/dash/walk/duck/lean/pivot/recovery/idle/stance locomotion-guard types — all 14 still present in `ANIMATION_REGISTRY` and `getAnimationByType`) |
| `ktLandable` (`getAnimationHitTiming(t.animationType)` defined and `isWithinHitWindow(at, peakTime)` true for all 66 `KoreanTechniquesSystem` techniques) | **40/66** (`26/66` KT lack timing on `animationType`) | **66/66** (`0/66` missing timing; every KT clip also has an exact keyframe at that peak time) |
| `ALL_ANIMATIONS.size` (skeletal clip map, not audio IDs) | 370 | **482** |
| `ANIMATION_REGISTRY.size` | 182 | **207** (all 207 `AnimationType` keys present) |
| `ANIMATION_ID_REGISTRY.size` | 60 | **99** |
| `getAnimationByType(at)` canonical properties (`name === String(at)`, `loop === false`, `duration === lastKf.time`, exact keyframe at `peakTime`, `validateRecoveryPhase` valid) for all 193 timed ATs | Not canonical on `main` (e.g. `getAnimationByType(JAB)` on `main` has 9 keyframes / 0.75 s, and `getAnimation("jab")` on `main` is a separate 4 kf / 0.55 s clip) | **193/193 pass all six checks** on branch; `getAnimation("jab")` also resolves the canonical 5-keyframe JAB (`0.35` s) |
| Own-name technique lookup `getAnimation(t.id)?.name === t.id` for the 66 KT IDs | 62/66 | **66/66** (`getAnimation(t.id) === getAnimationById(t.id)`) |
| Canonical technique-ID clips (`CANONICAL_TECHNIQUE_IDS` = 87 IDs: 66 KT map keys + 21 `TECHNIQUE_TO_ANIMATION_TYPE` keys) | Set not exported on `main` | **87/87** have `getAnimation(id) === getAnimationById(id)`, `name === id`, `loop === false`, `duration === lastKf.time`, exact kf at mapped AT `peakTime`, valid `validateRecoveryPhase`, and **distinct** clip reference from `getAnimationByType` |
| Canonical AT clips exported in `CANONICAL_COMBAT_ANIMATIONS` | Not exported on `main` | **193** clips (all 193 timed ATs) |
| `AnimationHitTiming.ts` size | 970 lines | 1,747 lines (timing table expanded to 193 AT entries) |
| `SkeletonRig.ts` size | 1,260 lines | 1,737 lines (two-bone IK helpers + canonical pose/keyframe builder added in existing file) |

**25 overlap strings — which lookup returns which clip:**
- 25 technique IDs have string values identical to 25 timed `AnimationType` values.
- `ANIMATION_REGISTRY.get(at)` and `getAnimationByType(at)` return the **AT clip** (`.name === String(at)`, peak at that AT's `hitWindow.peakTime`).
- `getAnimation(id)` and `getAnimationById(id)` return the **technique-ID clip** (`.name === id`, peak at `getAnimationTypeForTechnique(id)`'s `hitWindow.peakTime`). This is also why `getAnimation("jab")` (`"jab"` is not one of the overlap tech IDs) returns canonical JAB, whereas the 4 overlap IDs whose AT peak differs from their mapped AT peak (`geon_heaven_strike`, `gon_ankle_pick`, `gon_body_lock_takedown`, `gon_ssireum_throw`) intentionally have different peaks on `getAnimationByType(at)` vs `getAnimation(id)`.

#### How canonical clips are built and why peaks align with damage
- `StanceAttackAnimations.ts` (existing file extended, bottom canonical block) exports `CANONICAL_COMBAT_ANIMATIONS` (193 AT clips) and `CANONICAL_TECHNIQUE_ID_ANIMATIONS` (87 technique-ID clips). Clips are non-looping and use **5 keyframes** at strictly increasing times: `0` (guard), `windup`, exact `peakTime` (`hitWindow.peakTime` of the governing AT), `recoverMid`, and `duration` (neutral recovery). `validateRecoveryPhase` passes for all 193 AT clips and all 87 technique-ID clips (`recoveryDuration` 150–250 ms window, last keyframe neutral rotations, no foot `bonePositions`).
- Named recovery pins preserved and asserted: `CROSS` recovery ≈ **220 ms**, `ELBOW_STRIKE` ≈ **160 ms**, `KNEE_STRIKE` ≈ **190 ms**, `JAB` **200 ms** (`160 < jab < cross` ordering holds), alongside all existing pins in `AnimationRegistry.integration.test.ts` (29/29 pass).
- Peak alignment with handlers: on branch `useCombatActions` calls `scheduleStrikeAtPeak(peakTime, ...)` using `hitWindow.peakTime` of `animationType` for `handleAttack`/`handleAIAttack` (default `JAB`) and `handleAITechnique` (`animationType ?? SPINNING_HOOK`). `CombatScreen3D`'s `getCombatAttackVisual` resolves `CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)` whose peak keyframe matches that handler peak (`66/66` KT techniques match `k.animationType ?? JAB` peak, and all `82` distinct UI techniques match `convertTechniqueToKorean`'s `mappedAnimationType` peak).

#### Biomechanics verified with real costume FK (not just Euler checks)
Tested in `src/components/shared/three/models/__tests__/fighterCostume.test.ts` (5/5 tests pass) using `createScaledHumanoidRig` + `createFighterCostume` + `SkeletalPosePlayback` (`prepareSkeletalPose` + `apply`) + `updateFighterCostume` + `getBootSupportHeight` across **all 5 `PlayerArchetype` values** (`musa`, `amsalja`, `hacker`, `jeongbo_yowon`, `jojik_pokryeokbae`), with `dispose()` in `finally`:
- **Support boot soles** (`[-0.03, 0.01]` m range) verified on **all 280 canonical clips (193 AT + 87 tech)**: at guard (`t = 0`) both soles are inside the band on all 5 archetypes, and at the peak keyframe support soles (`foot_L` for one-legged kick/knee families — support is left leg in `canonicalIsOneLegged` families, kicking foot is right — both soles otherwise) stay in `[-0.03, 0.01]` m on all 5 archetypes. (Runtime `SkeletalPlayer3D` ground correction is lift-only `max(0, -sole)`, so positive float matters — and measured positive float stays ≤ 0.01 m.)
- **Elbow strikes (10 canonical elbow-family clips)** at peak on all 5 archetypes: `elbow_R` is horizontal (level with `shoulder_R` within `0.05` m; measured max `|elbow_R.y − shoulder_R.y|` ≈ `0.028` m), strikes forward along `+Z` (`elbow_R.z > 0.5` m, measured min `≈ 0.65` m), and `elbow_R` is **ahead of `hand_R`** (`elbow_R.z − hand_R.z > 0.2` m; measured min `≈ 0.386` m).
- **Keyframe biomechanics pins** in `AnimationRegistry.test.ts` (93/93 pass): non-linear kicks (name contains `kick`/`chagi`, excluding the 7 explicit linear kick keys) max `|pelvis.y| >= 0.5` (26/26 clips in `ALL_ANIMATIONS` checked); 4 roundhouse keys (`roundhouse_kick`, `geon_roundhouse`, `spinning_heel_kick`, `spinning_back_kick`) pivot with `|FOOT_L.rotation.y| >= 1.0`; all 19 kick types keep guard (`shoulder` `|x| > 0.2` & `elbow` `|z| > 0.5`); punch guard `slice(1, -1)` `shoulder_L.x < -0.3 || shoulder_R.x < -0.3` holds on 55/55 punch-family timed ATs (and `>50%` of punch/jab/cross/strike named `ALL_ANIMATIONS` keys).

#### Gameplay wiring (`CombatScreen3D` → `Player3DWithTransitions` → `SkeletalPlayer3D` → `useSkeletalAnimation`)
- `CombatScreen3D` calls `getCombatAttackVisual` which uses `CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id)` first (`animationName = clip.name`, `duration = clip.duration`).
- P1 hotkey techniques (`Q`/`E` via `useTechniqueSelection` `onTechniqueExecute` → `handleAttack`) and Spacebar basic attack (`handleAttackWithFeedback`) set `player1AttackAnimation`, `player1TechniqueId` (technique ID in `techniqueId` state), `player1PlaybackKey` (+1), `player1AttackDuration` (via `getAttackPresentation` → `getAnimation(id).duration === clip.duration` for all 87 IDs), and call `player1Animation.transitionToAttack(clip.duration)`.
- AI `attack`/`counter` and `technique`/`combo` (when special costs are affordable; JAB fallback when `specialRuns` is false or `selectedTechnique` undefined) set `player2AttackAnimation`, `player2TechniqueId`, `player2AttackDuration = visual.duration`, bump `player2PlaybackKey`, and call `player2Animation.transitionToAttack(visual.duration)`.
- `Player3DWithTransitions` passes `attackAnimation` and `playbackKey` (via `...playerProps`) into `SkeletalPlayer3D` → `useSkeletalAnimation`, which for `attack`/`technique_execute`/`counter` selects `getAnimation(attackAnimation)` (the canonical technique-ID clip) and rebuilds its playback `session` (resetting `animTimeRef.current = 0`) whenever `clip`/`name`/`playbackKey` changes — so changing `playbackKey` restarts even the same clip.
- Verified in `CombatScreen3D.test.tsx` (20/20 pass — 18 pre-existing tests unchanged and still green, plus 2 new tests driving real keydown events for P1 `Q`/`E`/Spacebar and captured AI `onExecuteAction` for `attack`/`counter`/`technique`/`combo`).

#### What is still limited on branch (not claimed complete)
- **Skeletal Animation overall is still not a "complete" 10/10 system.** Canonical clips are procedural two-bone IK + authored pelvis/torso keys sampled at 5 keyframes — smoother IK reach and consistent peak timing, but **visual art quality and feel are not visually verified** (no browser/WebGL playtest in this environment — **⛔ Unverified**).
- **No root motion**: `bonePositions` on canonical keyframes only translate `PELVIS` (and canonical clips do not author world root travel on `FOOT_L`/`FOOT_R` — `bonePositions` never pin feet positions). Character forward travel is still handled by gameplay movement code (`useCombatAttackMovement` etc.).
- **14 non-combat `AnimationType`s stay untimed on purpose** (`walk`, `idle`, `stance`, steps, duck, lean, pivot, recovery); they remain in `ANIMATION_REGISTRY` and `getAnimationByType` (locomotion/idle clips preserved; `walk_geon` still `=== GEON_WALK_ANIMATION`, `stance_geon.loop === true`).
- **Coverage numbers `92.3%` (animation), `72.56%`/`64.71%` (overall), `41.46%` (`CombatScreen3D.tsx`) are `main` baseline coverage from Dec 18** — `vitest --coverage` was **not** re-run on branch.
- **Blocking interception (`isBlocked: false` in `CombatSystem.ts`) is unchanged**, hit-stop is not added, and **P0-4 limb-exposure/counter integration remains 🔴 OPEN** (`counterOpportunity` never set in `buildCombatContext`).
- **Tests were folded into pre-existing test files only** (zero net added files vs `main`): `AnimationRegistry.test.ts`, `fighterCostume.test.ts`, `CombatScreen3D.test.tsx`, `useCombatActions.test.ts` (folded `costs` tests, 53 total tests pass), `useAICombat.test.ts` (folded `engagement` tests, 41 total tests pass). The 4 standalone source files added in `2272039` were removed and their content lives in existing catalog/core/data files.

### Animation Implementation Files (measured on `main` baseline unless noted)
```
src/systems/animation/           — 84 non-test files (177 with tests)
├── README.md                    — architecture docs
├── AnimationStateMachine.ts     — 1,971 lines — core state machine
├── MartialArtsAnimationBuilder.ts — 3,873 lines — 33 builders (jab/walk/idle/strike/...)
├── AnimationHitTiming.ts        — hit windows + isWithinHitWindow + HIT_WINDOW_OVERRIDES
├── AnimationBuilderRegistry.ts  — lazy builder loading per AnimationType
├── AnimationFactoryRegistry.ts  — fighter animation factories
├── AnimationPoseUtils.ts        — mirrored stance poses, defaults
├── AnimationRhythm.ts           — music-beat-synced timing
├── AnimationQuality.ts          — adaptive quality (fps-aware)
├── AnimationClipUtils.ts, AnimationEventBus.ts, AnimationEffects.ts, AnimationCatalog*, AnimationTypes
src/systems/animation/builder/   — additional builder modules (AnimationFighterBuilder, AttackSequenceBuilder, ...)
src/hooks/useSkeletalAnimation.ts — 250 lines — clip selection + crossfade (90 ms) + mirror
src/components/shared/three/models/SkeletalPlayer3D.tsx — 548 lines — bone rig + update loop
src/components/shared/three/models/SkeletalPosePlayback.ts — pose player + crossfade
```

**🦴 28-bone rig (verified in `SkeletonRig.ts`, 1,260 lines): 1 root + 3 spine + 2 head + 6×2 arms + 5×2 legs = 28**

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'primaryColor':'#9b59b6', 'secondaryColor':'#3498db', 'tertiaryColor':'#2ecc71'}}}%%
graph TB
    Root["🦴 Root: Pelvis<br/>Center of Mass"] --> Spine["🦴 Spine x3<br/>Lower, Mid, Upper"]
    Root --> LegL["🦵 Left Leg x5"]
    Root --> LegR["🦵 Right Leg x5"]
    Spine --> Head["🧠 Head x2<br/>Neck, Head"]
    Spine --> ArmL["💪 Left Arm x6"]
    Spine --> ArmR["💪 Right Arm x6"]
    LegL --> LegL1["Hip→Thigh→Knee<br/>→Shin→Foot"]
    LegR --> LegR1["Hip→Thigh→Knee<br/>→Shin→Foot"]
    ArmL --> ArmL1["Shoulder→Upper→Elbow<br/>→Forearm→Wrist→Hand"]
    ArmR --> ArmR1["Shoulder→Upper→Elbow<br/>→Forearm→Wrist→Hand"]
    style Root fill:#e74c3c,color:#fff
    style Spine fill:#9b59b6,color:#fff
    style Head fill:#3498db,color:#fff
    style ArmL fill:#2ecc71,color:#fff
    style ArmR fill:#2ecc71,color:#fff
    style LegL fill:#f39c12,color:#fff
    style LegR fill:#f39c12,color:#fff
```

### Current Animation State (measured `main` baseline table — branch cells added inline in Technique/Hit Timing/Coverage rows)

| Feature | Engine (verified) | Content/Integration (`main` vs branch, measured Dec 22 on branch) | Rating (`main` → branch) |
|---------|-------------------|----------------------------------------------------------------|--------------------------|
| Bone Hierarchy | 28 bones full body ✓ | Rig complete (28 bones in skeleton graph); canonical IK targets use these bones | 🟢 7/10 → **7/10** (unchanged) |
| Stance Transitions | state machine with crossfade ✓ | Idle poses unchanged on branch (7kf effective slow idle noted on `main`); transitions OK | 🟢 6/10 → **6/10** (unchanged) |
| Technique Animations | builders + canonical IK ✓ | `main`: `getAnimation("jab")` 4kf/0.55s, 143/207 ATs untimed, tech IDs aliased to shared clips. **Branch**: 193 canonical 5kf AT clips (`name` matches AT) + 87 own-name tech-ID clips, each with exact keyframe at `peakTime`, family IK templates (~20 motion styles) | 🔴 3/10 → **🟡 6.5/10** |
| Hit Timing | `isWithinHitWindow` ✓ | `main`: 26/66 KT unlandable (missing timing). **Branch**: 193/207 ATs timed, **66/66 KT landable** by timing, handlers resolve `resolveAttack` at `hitWindow.peakTime`, completeness tests guard it | 🔴 2/10 → **🟢 8/10** |
| Walk/Run | builder ✓ | `main` & **branch**: no root-motion translation authored (still gameplay-driven movement); stance walk/idle `loop` pins preserved | 🟡 4/10 → **4/10** (unchanged) |
| Defend/Block | builders ✓ | Blocking still does not intercept damage (`isBlocked: false` hardcoded in `CombatSystem.ts` on both `main` and branch) | 🔴 3/10 → **3/10** (unchanged) |
| Combo Chaining | crossfade engine + `playbackKey` ✓ | `playbackKey` restart and per-clip `clip.duration` wired in `CombatScreen3D` on branch (verified in tests); overall combo feel/cadence not visually assessed in browser | 🟡 4/10 → **4/10** (engine ready, feel ⛔) |
| Hit Reactions | flinch/knockdown builders ✓ | `main`: flinch/knockback at input time. **Branch**: triggered inside `resolveAttack`, which handlers schedule at `peakTime` (verified by fake-timer tests in `useCombatActions.test.ts`; hit-stop still absent) | 🔴 3/10 → **🟡 5/10** |
| Ground Recovery | ground poses + fall integration ✓ | Wired to consciousness system — unchanged | 🟢 6/10 → **6/10** (unchanged) |
| Grapple | grapple clip fallbacks in hooks ✓ | Indicator (`GrapplingIndicator3D`) still never rendered — unchanged | 🟡 5/10 → **5/10** (unchanged) |
| Hand Poses | 7 presets ✓ | Applied via hand-pose transitions — unchanged | 🟢 7/10 → **7/10** (unchanged) |
| IK | foot/arm IK in `SkeletonRig.ts` (two-bone `solveArm`/`solveLeg` on branch) | `main`: present in rig, effectiveness unmeasured. **Branch**: used by all 280 canonical clips; costume FK soles verified in `[-0.03, 0.01]` m on all 5 archetypes at guard & peak; elbows level/forward | 🟡 5/10 (unmeasured on `main`) → **🟢 8/10** |
| Crossfade | 90 ms blend ✓ | `90 ms` blend unchanged; `playbackKey` resets `useSkeletalAnimation` session cleanly | 🟢 6/10 → **6/10** (unchanged) |
| Test Coverage | `92.3%` lines on `main` | **`92.3%` is `main` coverage** (branch `--coverage` not re-run); on branch animation vitest suites and CI `unit-tests` pass 100% | 🟢 8/10 (`main` % kept — not re-measured) |
| **Overall** | **Engine ~7/10** | **Canonical combat content/timing improved; Walk/Block/Combo/root-motion & live visual feel still limited** (sub-score mean ≈ 5.96) | **`main` 4.5/10** → **Branch `6/10`** |

### Hand Pose System (7 Poses)

**Verified in `src/systems/animation/builders/HandPoses.ts` (Dec 2026):** all **7 authored poses** present with finger-bone rotations and `applyHandPoseToRig` blending:

| Pose | HandPoseType | Use |
|------|--------------|-----|
| `FIST_POSE` | FIST | Punches, hammer fists |
| `KNIFE_HAND_POSE` | KNIFE_HAND | Knife-hand strikes (손날) |
| `SPEAR_HAND_POSE` | SPEAR_HAND | Spear-hand thrusts (관수) |
| `PALM_HEEL_POSE` | PALM_HEEL | Palm strikes (장갑) |
| `GRAPPLING_POSE` | GRAPPLING | Clinch/seize (채근) |
| `OPEN_POSE` | OPEN | Open-hand parries |
| `RELAXED_POSE` | RELAXED | Idle/transition default |

- Plus `TECHNIQUE_HAND_POSES` map (per-technique overrides) and `useHandPoseTransitions` hook (smooth pose blending)
- `HandPoseApplicator.ts` applies poses to the rig during action completion

### Animation Features ✅

- ✅ **28-bone humanoid rig** — `SkeletonRig.ts` (verified: 3 spine bones, head, L/R arms, legs hierarchy)
- ✅ **State machine** — `AnimationStateMachine.ts` (1,971 lines): stance/technique/crouch/grapple/ground transitions
- ✅ **Crossfade blending** — 90 ms blends in `useSkeletalAnimation` / `SkeletalPosePlayback`
- ✅ **Hit timing hooks** — `isWithinHitWindow` + `HIT_WINDOW_OVERRIDES` (**branch**: table covers 193/207 ATs incl. all 66 KT types — only the 14 `NON_COMBAT_ANIMATION_TYPES` intentionally have no hit window; `main` baseline had only 64/207)
- ✅ **Rhythm sync** — `AnimationRhythm.ts` (music-beat timing)
- ✅ **Adaptive quality** — `AnimationQuality.ts` (fps-aware LOD)
- ✅ **Mirrored stance poses** — `AnimationPoseUtils.ts` (left/right laterality)
- ✅ **Registry-based lazy loading** — `AnimationBuilderRegistry` / `AnimationFactoryRegistry`
- ✅ **Hand poses** — 7 presets + per-technique overrides (see above)

### Integration & Performance

- **Wired into**: CombatScreen3D (via `SkeletalPlayer3D`), TrainingScreen3D (shared rig), `AnimationUpdater`
- **Clip selection**: `useSkeletalAnimation` picks clips via `getAnimation(name)` (backed by `ALL_ANIMATIONS` + `ANIMATION_ID_REGISTRY` — `370` entries in `ALL_ANIMATIONS` on `main` vs `482` on branch, with the 87 canonical tech IDs resolving to their own clips on branch) with fallbacks (grapple/ground chains included)
- ⛔ **Performance claims NOT re-measured** (no browser): 60fps with 40+ characters, 95% GPU utilization
- ⚠️ Clip sparsity + mid-blend AI restarts dominate perceived quality more than raw performance

### What Works Well
- ✅ Engine architecture: state machine, registries, rhythm sync, quality scaling — clean and tested
- ✅ Stance visual differences (8 mirrored stance poses via `AnimationPoseUtils`)
- ✅ Hit-reaction variety (flinch/knockback/knockdown/fall + consciousness-linked falls)
- ✅ Ground recovery system with 3 get-up options (quick/roll/defensive — keyed in `useKeyboardControls`)
- ✅ Hand pose system (7 presets) applied correctly
- ✅ `92.3%` line coverage on `main` (Dec 18 `main` coverage — best-tested major subsystem on `main`; branch coverage % not re-measured, branch `vitest` 0 failures verified)

### What Needs Improvement (branch priorities after PR #2599)
1. ✅ **On branch**: hit-window coverage added for all 66 KT techniques (`66/66` landable) and all combat ATs (`193/207` timed; 14 non-combat locomotion ATs intentionally untimed) with tests in `AnimationRegistry.test.ts` (do this on `main` by merging PR #2599)
2. 🟢 **On branch handlers**: damage resolves on `setTimeout` at `hitWindow.peakTime` (`scheduleStrikeAtPeak`) — still needed beyond branch: verify browser sync visually (`⛔`) and decide on hit-stop; blocking interception still `isBlocked: false`
3. 🔴 **Lengthen/repair clip content**: more keyframes per action, match AI cadence to clip length
4. 🟡 Add root motion for charges/retreats; enrich walk (5kf is too sparse)
5. 🟡 Fix blocking so it intercepts damage (currently cosmetic)
6. 🟡 Add `AnimationHitTiming`-focused unit tests; visual-regression (requires browser CI)

### Performance Notes
- ⛔ **60fps with 40+ characters / 95% GPU utilization** claims **not re-measured** (no browser in sandbox)
- ⚠️ Clip count grew (33 builders → 370 `ALL_ANIMATIONS` IDs on `main` (`482` on branch)); lazy registries mitigate load — startup effect ⛔ unverified
- ✅ `AnimationQuality` adaptive system exists to scale with FPS

---

## 🎵 Audio System – **7.5/10** Mature Implementation

**Verified Dec 18, 2026**

### Audio Infrastructure

**What Works (verified):**
- ✅ **AudioManager.ts** (1,343 lines) with Web Audio API: spatial audio, bone-impact routing, volume/bus management
- ✅ **AudioAssetRegistry.ts** (1,257 lines) — 370 clip entries with Korean names, categories, 60-id registry
- ✅ **385 audio files** under `src/assets/audio` (music + sfx)
- ✅ **Bone impact audio wired**: `playBoneImpactSound({damage, remainingHealth, vitalPoint, hitPosition})` called in both player and AI hit handlers
- ✅ **Procedural SFX fallback** — `ProceduralSFX.ts` covers missing clips; adaptive music engine with state transitions
- ✅ **Mobile audio**: DOM element fallback, `useMobileAudio` hook
- ✅ **Grappling audio hook** (`useGrapplingAudio`) + combat audio hooks (`useCombatAudio`, `usePreloadCombatAudio`)

**What's Missing / Weak:**
- ⚠️ `MANUAL_MUSIC_ASSET_IDS` (20 songs) are placeholders requiring manual wiring — music coverage in-game ⛔ partially unverified
- ⚠️ Sound-effect name fixes (TODO in AudioAssetRegistry); Korean-English dual cues TODO
- ⚠️ Fracture-specific impact variety incomplete
- ⚠️ "Adaptive music with combat-intensity layering" — engine exists; runtime behaviour ⛔ unverified
- ⚠️ **`npm audit` found 4 high + 11 moderate dev-only vulnerabilities** (none in runtime deps)

### Test Coverage (measured)

- `src/audio/**`: **88.1% lines / 75.8% branches** (10 files); `AudioManager.ts` 79% lines / 66.89% branches
- `AudioAssetRegistry.test.ts` (18,254 bytes) + `AudioManager.test.ts` (23,723 bytes) passing
- ⛔ `MusicAdaptive.test.ts` / `MusicLayering.test.ts` / `MobileAudio.test.ts` require audio APIs (jsdom may mock; runtime unverified)

### Implementation Files

```
src/audio/ (10 files)
├── AudioManager.ts (1,343 lines) - Core audio engine
├── AudioAssetRegistry.ts (1,257 lines) - Asset registry (370 clips)
├── MusicLayering.ts - Procedural music
├── MusicAdaptive.ts - Adaptive music engine
├── MusicTransitions.ts - Crossfades
├── ProceduralSFX.ts - Procedural SFX fallback
├── SFX.ts - Sound effect definitions
└── index.ts
```

### Priority Actions (Audio)

1. 🟡 Verify adaptive music + spatial audio in browser e2e (needs CI browser)
2. 🟢 Fix sound-effect naming TODOs; finish manual music wiring
3. 🟢 Korean-English dual audio cues (TODO in code)

---

## 🧪 Testing & Quality Metrics

> **Coverage label (important)**: Every coverage percentage in this section (**`72.56%` lines / `64.71%` branches** overall, **`92.3%`** animation, **`40.4%`/`41.46%`** `CombatScreen3D`, subsystem percentages, etc.) is **`main` coverage** measured on Dec 18, 2026 — **not branch coverage**. `vitest run --coverage` was **not** re-run on PR #2599 branch for this update. Unit-test counts below are labeled by commit (`main` Dec 18 baseline vs `main` `94045c7` / branch measured Dec 22).

**Baseline table below: measured Dec 18, 2026 on `main` (executed, not estimated — its `11,829` / `22` counts are reproduced verbatim by our Dec 22 `main` `94045c7` re-run).** Branch `npx vitest run --no-color` on Dec 22 (`arena/d03f243c-blacktrigram`) executed **457 test files: 457 passed, 11,860 tests passed, 0 failed, 22 skipped** (exit 0). `main` at `94045c7` re-run on Dec 22 with the equivalent command (`vitest run --no-color`) also gave **457 files passed (457), 11,829 passed, 22 skipped, 0 failed** (exit 0) — so branch is strictly additive on tests (`+31` passing, `+0` failing, `+0` files).

### Quality Gates (all executed)
| Gate | Command | Result | Threshold |
|------|---------|--------|-----------|
| **TypeScript** | `tsc -b` | ✅ **0 errors** (exit 0) | 0 errors |
| **ESLint** | `eslint .` | ✅ **0 errors, 3 warnings** | 0 errors, 5 warnings |
| **Unit Tests** | `vitest run` | `main` Dec 18 baseline: 11,829 passed / 0 failed / 22 skipped (457 files). **Dec 22 measured `main` (`94045c7`): 457 files passed, 11,829 passed / 0 failed / 22 skipped**; **Dec 22 branch: 457 files passed, 11,860 passed / 0 failed / 22 skipped (+31 vs `main`)** | ✅ both green |
| **Coverage** | `vitest run --coverage` | ⚠️ **72.56% lines / 64.71% branches (`main` coverage — branch not re-measured)** | ❌ Below 75% goal |
| **Build** | `npm run build` | ✅ succeeds (tsc 5.44s + vite 1.68s) | ✅ |
| **npm ci** | `npm ci` | ❌ **FAILS** (lockfile missing typescript@5.9.3) | Should pass |
| **npm audit** | `npm audit --audit-level=high` | ⚠️ 0 production / **16 dev-only** vulns (1 low, 11 moderate, 4 high) | Prod clean ✓ |
| **e2e/Cypress** | — | ⛔ Not run (no browser in sandbox) | — |
| **Lighthouse** | — | ⛔ Not run | — |
| **ZAP security** | — | ⛔ Not run (2 open ZAP issues on GitHub) | — |

*Note: the `npm ci` failure is environment-relevant — CI machines that rely on it will fail.*

### Test Statistics (measured on `main` Dec 18 unless noted branch)
- **Test files**: 457 (in `src/**`), **458** incl. root `src/types.test.ts`
- **Total test cases**: Dec 18 `main` baseline 11,829 passing / 22 skipped — **Dec 22 `main` (`94045c7`)**: 11,829 passing / 22 skipped (457 files) — **Dec 22 branch**: 11,860 passing / 22 skipped (457 files). **Where the +31 tests live** (all in pre-existing files): `AnimationRegistry.test.ts` `85 → 93` (+8), `fighterCostume.test.ts` `3 → 5` (+2), `CombatScreen3D.test.tsx` `18 → 20` (+2), `useCombatActions.test.ts` `main` `44 → 53` (+9: the 4 peak-timing tests `2272039` added to this existing file plus the 5 folded `costs` tests), and `useAICombat.test.ts` `main` `31 → 41` (+10 folded `engagement` tests). **Fold conservation**: on `2272039`, `useCombatActions.test.ts` had 48 tests + separate `useCombatActions.costs.test.ts` had 5 tests = 53, and folded file passes with 53; `useAICombat.test.ts` had 31 + `useAICombat.engagement.test.ts` (8 `it.each` stance cases + 2 cases = 10 runtime tests) = 41, and folded file passes with 41. All standalone test files added by `2272039` and scratch files were removed.

### Overall Test Coverage (`main` baseline): **72.56% lines / 64.71% branches** ⚠️ (`main` coverage measured Dec 18, 2026 — branch coverage not re-run)
### System-Specific Coverage

| System | Line Coverage | Branch Coverage | Assessment |
|--------|--------------|-----------------|------------|
| **`main` Total (all src — `main` baseline)** | **72.56%** (`main`) | **64.71%** (`main`) | ⚠️ Below 75% goal (`main` coverage) |
| `src/systems/**` | **89.7%** | 81.1% | ✅ **Strong** |
| `src/systems/animation/` | **92.3%** | 84.5% | ✅ **Strong** |
| `src/systems/ai/` | 85.5% | 75.3% | ✅ **Strong** |
| `src/systems/combat/` | 87.2% | 76.5% | ✅ **Strong** |
| `src/systems/physics/` | 91.2% | 91.7% | ✅ **Strong** |
| `src/hooks/**` | **89.7%** | 75.6% | ✅ **Strong** |
| `src/audio/**` | **88.1%** | 75.8% | ✅ **Strong** |
| `src/components/shared/**` | 60.0% | 56.3% | 🟡 Moderate |
| `src/components/screens/**` | 48.6% | 50.2% | 🔴 Below goal |
| — Combat screen | **40.4%** | 38.8% | 🔴 **Weakest (P0 defect zone)** |
| — Training screen | 55.9% | 54.6% | 🔴 Below goal |
| — EndScreen | 55.7% | 57.1% | 🟡 Moderate |
| — Intro screen | 75.6% | 75.4% | ✅ Above goal |
| — Philosophy screen | 78.3% | 78.2% | ✅ Above goal |
| — Controls screen | 87.8% | 67.3% | ✅ Above goal |
| `src/utils/**` | 69.1% | 65.3% | 🔴 Below goal |
| `src/data/**` | 91.0% | 71.4% | ✅ **Strong** |
| `src/constants/**` | 88.8% | 0.0% | 🟡 Lines strong, branches untested |
| `src/types/**` | 97.1% | 86.8% | ✅ **Strong** |
| **Key files**: CombatScreen3D.tsx | 41.46% | 29.74% | 🔴 |
| **Key files**: DecisionTree.ts | 83.09% | 77.8% | 🟡 |
| **Key files**: CombatSystem.ts | 86.56% | 77.74% | ✅ |
| **Key files**: MartialArtsAnimationBuilder.ts | 99.55% | 96.63% | ✅ |
| **Key files**: VitalPointsData.ts | 16.66% | 0% | 🔴 (data file) |
| **Key files**: AudioManager.ts | 79.0% | 66.89% | 🟡 |

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'primaryColor':'#27ae60', 'secondaryColor':'#f39c12', 'tertiaryColor':'#e74c3c'}}}%%
graph LR
    A["📊 Overall Coverage on main<br/>72.56% main lines / 64.71% main branches"] --> B["🟢 Excellent ≥85%"]
    A --> C["🟡 Good 60–85%"]
    A --> D["🔴 Needs Work <60%"]
    B --> B1["Types 97.1%"]
    B --> B2["Animation 92.3%"]
    B --> B3["Physics 91.2%"]
    B --> B4["Data 91.0%"]
    B --> B5["Systems 89.7% / Hooks 89.7%"]
    B --> B6["Audio 88.1% / Combat 87.2% / AI 85.5%"]
    C --> C1["Utils 69.1%"]
    C --> C2["Shared components 60.0%"]
    D --> D1["Screens 48.6%"]
    D --> D2["CombatScreen3D 40.4%"]
    style B fill:#27ae60,color:#fff
    style C fill:#f39c12,color:#fff
    style D fill:#e74c3c,color:#fff
```

**Committed vs fresh coverage (`main` Dec 18)**: `docs/coverage/coverage-summary.json` (72.93% lines / 65.02% branches) ≈ fresh `main` run (72.56% / 64.71%) on Dec 18 `main` — historical note on `main`; branch percentages **not** recomputed here.

### Test Quality Indicators

- ✅ **Zero failing tests** across 457 files (11,829 pass, 22 skipped — audio/browser-dependent)
- ✅ Committed coverage reports (`docs/coverage/`) match fresh run within 0.4% — reporting is honest
- ✅ Assertion-rich suites for core logic (e.g., CombatScreen3D smoke 18 tests; EndScreen 103 tests)
- ⚠️ **Coverage below the repo's own 75% goal**; screens lag far behind `src/systems`
- ⚠️ Skipped tests cluster around audio/WebGL — the riskiest runtime paths are the least observed

### Areas Needing More Tests
1. 🔴 **CombatScreen3D integration/behaviour** (40.4%) — no test drives a full round, AI engagement, or hit/animation sequence; P0 defects live exactly here
2. ✅ Fixed on branch (`main` had the gap): `AnimationRegistry.test.ts` now asserts hit-timing completeness for all 66 KT techniques (`193/207` ATs timed, only 14 non-combat types untimed)
3. 🟡 `src/components/shared/three` (60.0%) — Three.js components covered by render-smoke only
4. 🟡 TrainingScreen3D behaviour (55.9%)
5. 🟡 Mobile performance / gesture flows (DOM fallbacks)
6. ⛔ **e2e (Cypress) not executed** here: **13 specs exist** (6 screen, 4 combat-system, `webgl-verification`, `character-models`, `performance/mobile-performance`); `test:e2e` scripts require Chrome — runnable in CI, not this sandbox
7. ⛔ Performance benchmarks not executed

### Component & Test File Counts (Measured)

- **Component files (non-test)**: 228 (screens 128, shared 92, other 8)
- **System files (non-test)**: 130 under `src/systems/`
- **Test files**: 457 in `src/**` (458 incl. root); combat screen 31, EndScreen 8

### Test Files by Category (measured)
| Category | Count | Coverage |
|----------|-------|----------|
| Combat system tests | ~50+ | 87.2%+ |
| Animation tests | ~30+ | 92.3% |
| AI system tests | ~40+ | 85.5% |
| Screen tests | ~100+ | 40–88% by screen |
| Audio tests | ~20+ | 88.1% |
| Utility/State tests | ~80+ | ~81% |

---

## 🏗️ Technical Architecture – **6.5/10**

### Overall Implementation: **6.5/10** ⚠️ Strong Foundation, Poor Integration

### Three.js Migration: ✅ **Complete**

All six screens are Three.js (`@react-three/fiber`) implementations; shared arena/fighter components are reused across Combat and Training; no legacy 2D canvas path remains. Migration is genuinely finished (verified Dec 2026).

### Architecture Strengths:
- ✅ **Three.js** fully integrated (production build passes; shared arena/fighter components used by Combat + Training)
- ✅ **TypeScript** — strict type-check passes with 0 errors across 981 files
- ✅ **React** + functional components & hooks (screens are function components)
- ✅ **Component architecture** — shared components (arena, fighters, HUD) reused between screens
- ✅ **Build tooling** — Vite production build succeeds in 1.68 s (total build ~7 s)
- ✅ **Test infrastructure** — Vitest + jest-axe + coverage reporting; committed coverage docs are current

### Architecture Weaknesses:
- 🔴 **God component**: `CombatScreen3D.tsx` = 2,875 lines owning input, AI, rounds, animation, HUD, camera, audio, difficulty (P0 defect concentration)
- 🔴 **No game loop orchestrator**: gameplay systems are event/poll driven with per-step processing; no shared fixed-step loop
- 🔴 **Hit/animation contract missing**: combat layer resolves at input time, animation layer plays afterwards — no shared timeline (P0-3)
- ⚠️ **Dead subsystems**: `AICounterAttackIntegration`, `SlowMotionController`, `LimbExposureIndicator3D`, `GrapplingIndicator3D`, `TrainingCombatSystem`, `handleTechniqueExecute` — zero runtime importers
- ⚠️ **Dependency hygiene**: `npm audit` — 16 dev-only advisories (4 high); `npm ci` broken
- ⚠️ **Bundle**: single **2,681 KB JS chunk (691 KB gzip)** vs **180 kB budget** — 3.8× over; Vite warns "chunk > 1500kB"; only Training is lazy-loaded
- 🔴 **No centralized state layer**: `src/state/` does not exist — game state lives in component hooks (`useCombatState`, `useCombatTimer`, `useRoundTransition`) and `App.tsx` `useState`, with no single store or reducer to audit

### Technical Architecture

```
src/
├── components/
│   ├── screens/           — Game screens (Intro, Combat, Training, Controls, Philosophy, End)
│   │   └── combat/        — 🔴 God-component zone: CombatScreen3D.tsx (2,875 lines) + hooks + hud/
│   └── shared/three/      — Three.js components (arena, fighters, ui, models) — 60% covered
├── systems/               — 🟢 Pure game logic (89.7% coverage)
│   ├── ai/                — DecisionTree (2,503 lines), personalities, strategies
│   ├── animation/         — State machine (1,971), builders (3,873), hit timing (92.3% cov)
│   ├── combat/            — Balance/Consciousness/Pain/Grapple + DEAD: LimbExposure, SlowMotion
│   ├── bodypart/          — 8-part health + movement penalties
│   ├── breathing/         — BreathingDisruptionSystem (wired)
│   ├── trigram/           — Stances + 66 techniques (51 + 15 DarkOps)
│   ├── vitalpoint/        — 70 points, KoreanAnatomy polygons, HitDetection, DamageCalculator
│   ├── physics/           — Spatial, damage formulas, movement (91.2% covered)
│   └── CombatSystem.ts    — 1,585 lines, core resolver (86.6% covered)
├── hooks/                 — 89.7% covered (useKeyboardControls, usePlayerMovement, ...)
├── audio/                 — 88.1% covered (AudioManager 1,343 lines)
├── data/                  — Archetype data, technique data
├── types/                 — Type definitions (97.1% covered)
├── utils/                 — Utilities (69.1% covered)
├── test/                  — Test setup/helpers (setup, test-utils, service-worker stub)
└── assets/audio/          — 385 audio files
```

### Build Status: ✅ **Successful**
- ✅ Production build passes; dist emitted (124 MB incl. sourcemaps)
- ⚠️ Vite warnings: `critical.css` not found at build time; `sw-register.js` not found (service worker not built); `index.html` 13.72 KB (warning threshold 30)
- ⚠️ Stray artifact in dist: `fix-sound-effect-names.sh` (committed file copied into build output)
- 🔴 **Only 1 of 6 screens code-split**: `App.tsx` (583 lines) statically imports Combat/Intro/Controls/Philosophy/EndScreen; only Training uses `lazy()` — a main cause of the 2.68 MB chunk

---

## 📂 File Structure Analysis

### Code Volume (measured)
- **Total TS/TSX files**: 981 (`src/`), **364,503 lines** total, **342,622 non-test lines**
- **Test files**: 457 in `src/**` (+ root `src/types.test.ts`)
- **Components**: **228 non-test component files** (128 under `screens/`, 92 under `shared/`, 8 other)
- **Systems files**: 130 non-test under `src/systems/`

### Component Count: **228 files** (components only, measured)
| Directory | Files | Purpose |
|-----------|-------|---------|
| `components/screens/combat/` | 59 (31 non-test) | Combat screen, hooks, HUD |
| `components/shared/` | 204 total / 92 non-test | Three.js arena/fighters/ui + HTML UI overlays |
| `components/shared/three/` | 152 | Three.js scene components |
| `components/shared/ui/` | 50 | HTML overlay components |

### System Files:

- **130 non-test files** under `src/systems/` (measured)
- Key subsystems: `ai/` (DecisionTree 2,503 lines), `animation/` (84 non-test files), `combat/`, `bodypart/`, `breathing/`, `trigram/` (66 techniques), `vitalpoint/` (70 points), `physics/`, `movement/`
- Core: `CombatSystem.ts` (1,585), `VitalPointSystem.ts` (593), `TrigramSystem.ts` (553), `PlayerEffectManager.ts`

### Line Counts (Key Files):
| File | Lines | Category | Notes |
|------|-------|----------|-------|
| `MartialArtsAnimationBuilder.ts` | 3,873 | Animation | 33 builders, 99.55% covered |
| **`CombatScreen3D.tsx`** | **branch 2,917** (`main` 2,875) | Combat UI | God component; 41.46% is `main` coverage (branch `--coverage` not run); branch adds canonical `attackAnimation`/`playbackKey` wiring |
| `DecisionTree.ts` | **branch 2,537** (`main` 2,503) | AI | 83.09% is `main` coverage; branch replaces `optimalRange * 2.0` cell bands with `getArchetypeCloseRange`/`getArchetypeMaxReach` physics ranges (P0-2 fixed on branch in sims) |
| `useAICombat.ts` | **branch 1,767** (`main` 1,424) | Combat hook | 50 ms AI loop; engagement/mirroring fixes on branch; still never sets `counterOpportunity` (P0-4 OPEN) |
| `useCombatActions.ts` | **branch 1,499** (`main` 1,340) | Combat hook | `main`: resolve-at-input (P0-3); **branch**: schedules `resolveAttack` at `peakTime` (`scheduleStrikeAtPeak`) |
| `AudioManager.ts` | 1,343 | Audio | 79% covered |
| `ControlsScreen3D.tsx` | 1,566 | Screen | 87.8% screen coverage |
| `CombatSystem.ts` | 1,585 | Core logic | 86.56% covered; `isBlocked` hardcoded false |
| `AudioAssetRegistry.ts` | 1,257 | Audio | 370 clips, TODO naming fixes |
| `AnimationStateMachine.ts` | 1,971 | Animation | 92.3% subsystem coverage |
| `KoreanAnatomy.ts` | ~1,600 | Vital points | ENHANCED_ANATOMICAL_ZONES polygons |
| `VitalPointsData.ts` | 1,782 | Vital points | 70 points; 16.66% coverage |
| `TrainingScreen3D.tsx` | 1,073 | Screen | 59.37% covered |
| `IntroScreen3D.tsx` | 612 | Screen | 64.64% covered |
| `SkeletalPlayer3D.tsx` | 548 | Three.js | 28-bone rig |

### Asset Inventory (measured)
- **417 files** in `src/assets/`: **385 audio**, 32 other (0 `.glb` 3D models — models are code-built geometry), 0 fonts
- 370 registered audio clip IDs; 60-id public registry

### Test File Counts (measured)
- `src/**` test files: **457**; total `*.test.*` incl. root: 458
- Combat screen tests: 31 test files; EndScreen: 8 files/103 tests; intro: 9 files

### File Structure Observations
- ✅ Clean logical organization (screens/systems/hooks/audio/data/types/utils) — **but no centralized state layer** (see weaknesses)
- ✅ Combat hooks extracted (`useCombatState`, `useCombatActions`, `useCombatAudio`, `useAICombat`, `useCombatLayout`, ...)
- ✅ Vital points modularized under `systems/vitalpoint/`
- 🔴 `CombatScreen3D.tsx` still god-sized (2,875 lines) and growing — **refactoring regressed** vs the stated goal
- 🟡 Dead files identified (see Technical Debt) should be deleted or wired

---

## ⚡ Performance Metrics & Benchmarks (Q1 2026 → Dec 2026 Refresh)

**⚠️ Note: FPS/memory numbers were NOT re-measured (no browser in sandbox). Build/size rows are measured from executed commands; FPS/memory rows are unverified targets.**

### Performance Budget (from budget.json)

**Budget file (measured)**: `budget.json` defines Lighthouse budgets:

| Budget | Threshold | Current (Dec 2026) | Status |
|--------|-----------|--------------------|--------|
| Script size | **180 KB** | **2,681 KB raw / 691 KB gzip** | 🔴 3.8× over |
| Stylesheet | (see budget.json) | 25.4 KB | ✅ |
| Image | 200 KB | no raster images (code geometry) | ✅ |
| Interactive | 6,000 ms | ⛔ Unverified | ⚠️ |
| FCP | 3,500 ms | ⛔ Unverified | ⚠️ |
| LCP | 4,000 ms | ⛔ Unverified | ⚠️ |
| TBT | 1,600 ms | ⛔ Unverified | ⚠️ |
| CLS | 0.1 | ⛔ Unverified | ⚠️ |
| Speed Index | 5,000 ms | ⛔ Unverified | ⚠️ |

### Bundle Size (measured Dec 2026)

**Bundle (executed `npm run build`)**
| Metric | Measured Dec 2026 | Budget/Goal | Status |
|--------|--------------------|-------------|--------|
| JS (main chunk) | **2,681.62 KB raw / 691,641 B gzip** | ≤180 kB gzip | 🔴 3.8× over |
| CSS | 25.37 KB | — | ✅ |
| HTML index | 13.72 KB | ≤30 KB | ✅ |
| Vite build time | 1.68 s (tsc 5.44 s) | — | ✅ Fast |
| Code-splitting | Route-level lazy loads exist; combat chunk monolithic | — | 🟡 |

### Frame Rate Performance

**⛔ NOT re-measured — unverified targets:**

| Metric | Target/Claim | This Assessment | Status |
|--------|-----------------|-----------------|--------|
| 60fps mid-range | 60fps desktop | ⛔ Unverified | ⚠️ Claim untested |
| 55fps mobile | 55fps+ target | ⛔ Unverified | ⚠️ Claim untested |
| 90fps low-end | 90fps+ target | ⛔ Unverified | ⚠️ Claim untested |
| Memory <100MB | 80-100MB peak | ⛔ Unverified | ⚠️ Claim untested |
| <5s cold start | claimed | ⛔ Unverified | ⚠️ Claim untested |
| 2ms system overhead | claimed | ⛔ Unverified | ⚠️ Claim untested |
| Mobile 375x667 | responsive helpers + unit tests | Components present ✓ | 🟡 Partially verified |

### Memory Usage

**⛔ NOT re-measured**: target 80–100 MB peak. Requires browser profiling to verify.

### Build Performance (measured)

- ✅ `tsc -b`: full type-check of 981 files in seconds
- ✅ `vitest run`: 11,829 tests in 9m21s (~200 tests/s)
- ✅ `vite build`: 1.68 s
- ⛔ FPS on devices: requires browser e2e

### System Performance Overhead

- ⛔ **<2ms per-system per-frame overhead** — not re-measured (needs `performance.mark` instrumentation in a browser run)
- ⚠️ Known gameplay-loop overhead risks (by code inspection): 50 ms AI tick evaluating full decision tree + viability scans; `moveAIPlayer` re-runs movement-penalty math every step; trauma overlay renders per-frame

### Optimization Priorities (Dec 2026)
1. 🔴 **Bundle**: single 2.68 MB chunk — route-level split of combat scene, tree-shake dead systems (AICounterAttackIntegration, SlowMotion, etc.), analyze audio import graph
2. 🔴 **Gameplay correctness over perf**: P0-1…P0-4 (perf is meaningless while hits don't land)
3. 🟡 **CombatScreen3D decomposition** (2,875 lines → modules) for maintainability + smaller re-renders
4. 🟡 Re-run Lighthouse/FPS matrix in CI with a real browser
5. 🟢 Vite warnings: ship `critical.css`/`sw-register.js` or drop the references; remove `fix-sound-effect-names.sh` from dist

### Performance Testing Strategy
- ⛔ **Lighthouse CI** — not configured/run
- ⛔ **FPS benchmarking** — no automated benchmark harness found
- ⚠️ **Memory profiling** — not run
- ✅ **Bundle size** — measurable via build (action: add CI budget check; current 691 KB gzip ≫ 180 kB)
- ⛔ **Load testing** — N/A (client-side only)

---

## 🛠️ Technical Debt & Outstanding Work (Dec 2026)

### Technical Debt Summary

| Category | Count (measured Dec 18, 2026) | Severity |
|----------|-------------------------------|----------|
| Non-test TODO/FIXME comments | **16** | 🟡 Medium |
| Dead-code items (0 runtime importers) | **6** (+ `counterOpportunity` never set) | 🔴 High |
| P0 gameplay defects | **4** (P0-1…P0-4) | 🔴 Critical |
| Open GitHub issues | **10** (2 security ZAP, 8 AI-asset) | 🟡 Medium |
| Open pull requests | **1** (dependency bump) | 🟢 Low |
| npm audit (production) | **0 vulnerabilities** | ✅ Clean |
| npm audit (dev-only) | **16** (1 low, 11 moderate, 4 high) | 🟡 Medium |
| Broken tooling | `npm ci` fails (lockfile) | 🔴 High |
| Large files >1,400 lines | 8 (CombatScreen3D 2,875) | 🟡 Medium |
| Bundle vs budget | 691 KB gzip vs 180 KB | 🔴 High |

### High Priority Technical Debt

#### Performance Optimization

1. 🔴 **Bundle 2,681 KB raw / 691 KB gzip vs 180 KB budget** — single main chunk; route-split combat scene, tree-shake dead systems, add CI size gate
2. 🔴 **P0-3 damage/animation desync** — combat resolves at input time; no hit-stop (feel/perf both affected)
3. 🟡 **50ms AI tick** evaluates full decision tree + `getViableTechniques` scans each cycle — measured cost ⛔, likely hotspot
4. 🟡 Trauma overlay + HUD Html overlays re-render per frame — candidate for memoization

#### Code Quality Improvements

1. 🔴 **CombatScreen3D god component** (2,875 lines; grew from 2,228) — extract round controller, AI wiring, animation controller
2. 🔴 **Dead code**: `AICounterAttackIntegration`, `SlowMotionController`, `LimbExposureIndicator3D`, `GrapplingIndicator3D`, `TrainingCombatSystem`, `handleTechniqueExecute` (pixel-era bug) — wire or delete
3. 🔴 **`counterOpportunity` never populated** — entire counter-attack AI path inert (P0-4)
4. 🔴 **Key conflicts**: F dual-binding; duplicate 1–8 stance listeners; CONTROLS.md drift (B/M/CTRL/TAB/R/gamepad unimplemented)
5. 🟡 **`isBlocked` hardcoded `false`** — blocking never intercepts damage
6. 🟡 Adaptive-difficulty TODO stubs (`combosExecuted: 0`, `avgReactionTimeMs: 600`, …)

#### Missing Features (Critical Path to v1.0)

1. 🔴 **Hit-timing completeness** for all 66 techniques (P0-1) + completeness test
2. 🔴 **AI engagement in metres** — DecisionTree legacy cell math (P0-2)
3. 🔴 **Behavioural integration tests** — no test drives a full round / AI engagement
4. ⚠️ **EndScreen** — ✅ already complete (103 tests) — remains on list only as flow-verification item
5. ⚠️ Mobile performance validation (55fps @375×667) — ⛔ unverified
6. 🟡 `npm ci` lockfile repair (typescript@5.9.3 missing)

### Medium Priority Technical Debt

#### Code Organization

1. 🟡 Combat hooks extraction is good (`useCombatState/Actions/Audio/AICombat/Layout`) — continue splitting CombatScreen3D
2. 🟡 Consolidate key-binding source of truth (ControlMapper vs CombatScreen3D handlers)
3. 🟡 Remove `fix-sound-effect-names.sh` from dist; ship or drop `critical.css`/`sw-register.js` references
4. 🟢 Externalize Philosophy/Intro hardcoded content to data files

#### Testing Infrastructure

1. 🔴 Combat screen coverage **41.46%** (goal 75%) — the P0 defect zone is the least tested
2. 🔴 No animation hit-timing completeness gate (would have caught P0-1)
3. 🟡 No e2e execution in this assessment (Cypress specs exist; no browser in sandbox)
4. 🟡 `npm ci` broken — CI reproducibility at risk
5. 🟢 Coverage reporting honest (committed ≈ fresh within 0.4%)

### Low Priority Technical Debt

1. 🟢 Minor TODOs across `src/data`/`src/systems` (docs, sound-effect naming)
2. 🟢 In-game encyclopedia / SVG anatomical diagrams (training extras)
3. 🟢 Story & lore screens; ambient soundscape
4. 🟢 Dev-only npm advisories (16) — schedule updates; release-drafter PR #2589
5. 🟢 Dist output hygiene (sourcemaps 124 MB)

### Dead Code Audit (import-graph based, Dec 2026)

| Item | Evidence | Verdict |
|------|----------|---------|
| `AICounterAttackIntegration.ts` | 0 non-test importers | 🔴 Delete or wire (P0-4) |
| `LimbExposureSystem.ts` | only reachable via dead module + barrel | 🔴 Delete or wire (P0-4) |
| `counterOpportunity` field | never assigned in `buildCombatContext` | 🔴 Counter-attack AI path inert |
| `LimbExposureIndicator3D.tsx` | 0 renderers | 🔴 Never shown |
| `GrapplingIndicator3D.tsx` | 0 renderers | 🟡 No grapple indicator |
| `SlowMotionController.ts` | 0 importers | 🔴 Wire to cinematic sequences or delete |
| `TrainingCombatSystem.ts` | 0 non-test importers | 🟡 Delete or wire to TrainingScreen |
| `handleTechniqueExecute` in `useCombatActions.ts` | never called; `distance < 150` always true in metres | 🔴 Delete (latent bug) |
| `EnhancedAnatomy.ts` | file does not exist — logic lives in `KoreanAnatomy.ts` | 📝 Use correct path |

### Outstanding GitHub Issues (Summary)

**10 open (GitHub API, Dec 18 2026)**:

| # | Title | Severity |
|---|-------|----------|
| #2234 | ZAP Security Scan Report (1901746) | High (security) |
| #1916 | ZAP Security Scan Report (1901755) | High (security) |
| #1393 | Fix AI Agent Video Generation for Hack23 Project | Medium |
| #1392 | AI Agent Audio Generation for Black Trigram Project | Medium |
| #1391 | AI Agent Image Generation for Black Trigram Project | Medium |
| #1390 | AI Agent Asset Optimization for Black Trigram Project | Medium |
| #1389 | AI Agent 3D Model Generation for Black Trigram Project | Medium |
| #1388 | AI Agent Avatar & UI Asset Generation for Black Trigram Project | Medium |
| #1387 | AI Agent Font & Localization Asset Generation for Black Trigram Project | Medium |
| #1386 | AI Agent Asset Generation for Black Trigram Project | Medium |

### Outstanding Pull Requests (Summary)

**1 open (GitHub API, Dec 18 2026)**:
- #2589 — chore(deps): bump release-drafter/release-drafter from 7.0.0 to 8.0.0

### Security Status

- ✅ **Production dependencies: 0 vulnerabilities** (`npm audit` — `dependencies` field empty)
- ⚠️ **16 dev-only vulnerabilities**: 1 low, 11 moderate, 4 high (incl. GHSA-mrhx-c7xc-m3w5 zod DoS, cross-spawn, tmp, tar-fs)
- 🔴 **2 open ZAP security issues** (#1916, #2234) — automated security scanning not resolved
- ✅ No secrets/credential patterns found in repo during this assessment
- ⛔ Pen-test / threat model — not executed here

### Code Quality (measured)

- ✅ **TypeScript**: 0 errors (`tsc -b`)
- ✅ **ESLint**: 0 errors, 3 warnings
- ✅ **Vitest**: 11,829 passing / 0 failing / 22 skipped
- ⚠️ **Coverage (`main` baseline)**: 72.56% (`main` coverage, goal 75%) — screens 40–88% (`main` coverage; branch coverage not re-run)
- ⚠️ **Large files**: 8 files >1,400 lines; CombatScreen3D 2,875 (growing)

---

## 🗺️ Priority Development Roadmap

### v1.0 Release Path (Q2-Q3 2026)

> **Timeline note**: v1.0 is gated on the P0 defects below — the combat hit layer must work before content/polish schedules mean anything.

**Revised path (Dec 2026)**:
- **P0 fixes**: 1–2 weeks (hit timing, AI ranges, damage sync, blocking, lockfile)
- **P1 quality**: 3–5 weeks (coverage ≥75%, key conflicts, decomposition, bundle)
- **Browser CI + performance validation**: 2–3 weeks (parallel; closes all ⛔ Unverified)
- **P2 content/polish**: +6–10 weeks
- **Realistic production candidate: ~Q1 2027**

```mermaid
%%{init: {'theme':'base', 'themeVariables': { 'primaryColor':'#e74c3c', 'primaryTextColor':'#fff', 'primaryBorderColor':'#c0392b'}}}%%
gantt
    title P0 Fix Plan (Dec 2026 assessment)
    dateFormat YYYY-MM-DD
    section P0 Gameplay
    P0-1 Hit-timing done on branch PR #2599 (was main gap) :crit, a1, 2026-12-19, 3d
    P0-2 AI range/engagement rework (DecisionTree+personalities) :crit, a2, 2026-12-19, 4d
    P0-3 Damage-on-animation-hit + hit-stop :crit, a3, 2026-12-22, 4d
    P0-4 Wire-or-delete limb exposure/counters :crit, a4, 2026-12-26, 2d
    section P0 QA
    Behavioural integration tests (round sim) :crit, a5, after a1, 3d
    npm ci lockfile repair + CI gates :crit, a6, 2026-12-19, 1d
```

### 🔴 Critical Path (v1.0 Blockers)

1. ✅ **P0-1 timing coverage — done on branch PR #2599** (was 🔴 on `main`): `ANIMATION_HIT_TIMING` now covers all 66 KT techniques (`66/66` landable) and 193/207 ATs (all combat ATs; 14 non-combat locomotion types untimed), with completeness pins in `AnimationRegistry.test.ts`. Merging this PR delivers it to `main`.
2. 🔴 **P0-2**: Express DecisionTree ranges in metres; remove/shorten Hacker 10 s observation; force approach when `gap > reach` — unblocks JEONGBO/HACKER opponents
3. 🔴 **P0-3**: Resolve damage on animation hit-frames; add hit-stop; align AI cooldowns (200–350 ms) with clip lengths (0.55–0.8 s)
4. 🔴 **P0-4**: Set `counterOpportunity` in `buildCombatContext` or remove dead integration; render or delete indicators
5. 🔴 **Blocking**: make `isBlocked` reflect real block state (currently hardcoded `false`)
6. 🔴 **`npm ci` lockfile repair** + CI job (tsc/eslint/vitest/coverage budget)
7. 🔴 **Behavioural tests**: simulated round (AI closes → hit lands → health drops)

#### Sprint 10: AI Enhancement (🟠 Medium Priority) — **now P0**

- 🔴 Ranges in metres matched to physical reach (1.10–1.39 m) per archetype
- 🔴 Remove 10 s HACKER observation; add gap-closing priority when out of range
- 🟡 Adaptive difficulty: replace TODO stubs (`combosExecuted: 0`, `avgReactionTimeMs: 600`, `hitRate: 0.5`) with real player metrics
- 🟡 Difficulty levels per archetype; exploit `opponentBalance` (already in AI context)
- ✅ Personalities/aggression data — already complete (ARCHETYPE_BEHAVIORS)

#### Sprint 11: Performance & Testing (🟠 Medium Priority)

- 🔴 Combat screen behavioural coverage 41.46% → 60%+; repo coverage ≥75%
- 🔴 Bundle: route-split combat, purge dead code, CI size gate (691 KB gzip → ≤180 KB)
- 🟡 CombatScreen3D decomposition (2,875 → <1,200/module)
- 🟡 Browser CI: Cypress e2e with WebGL, Lighthouse, FPS matrix (closes ⛔ items)
- 🟡 Fix key conflicts (F; duplicate 1–8 listeners); align CONTROLS.md

### Phase 4: Advanced Features (2-3 weeks)

#### Sprint 12: Mental Cultivation Mode (🟠 Medium Priority)

- 🟠 Game-design.md lines 338-344: breathing meditation, ki control, philosophy study
- 🟠 Training difficulty progression; moving dummy; multiple scenarios
- 🟠 Audio coaching; combo chains expansion
- ⛔ Blocked for meaningful strike practice in GAM/GAN/GON until P0-1 lands

#### Sprint 13: Story & Lore (🟢 Low Priority)

- 🟢 Archetype story screens; philosophy deep-dive interactions
- 🟢 Ambient Korean soundscape; victory/defeat stingers variety
- 🟢 In-game encyclopedia for 70-point database (TCM education)

---

## ✅ Feature Implementation Status Summary

**Verified Dec 18, 2026.** Buckets follow the 100%/40-80%/1-40%/0% taxonomy with measured values.

### Fully Implemented (100%) ✅

- ✅ **Core Combat Mechanics** — health, stamina, technique execution loop
- ✅ **Player Archetypes** — 5/5 with complete data, lore, bonuses
- ✅ **Trigram Stances** — 8/8 with transitions & matchup logic
- ✅ **Vital Point System** — 70/70 points, test-verified
- ✅ **Visual Feedback System** — damage numbers, hit effects, combos (all rendered; timing defect noted separately)
- ✅ **Audio System** — 385 assets, bone-impact wired, 88.1% coverage
- ✅ **Korean Culture** — authentic terminology throughout
- ✅ **EndScreen** — fully implemented (8 test files, 103 tests)
- ✅ **Pain Response** — wired + tested (PainResponseSystem)
- ✅ **Consciousness Levels** — 4-level system wired + tested
- ✅ **Combat Controls** — keyboard + touch functional (doc drift noted)
- ✅ **Pause/Restart/Navigation** — screen flow complete
- ✅ **Unit Testing & Quality Gates** — 11,829 tests, tsc/eslint/build green

### Partially Implemented (40-80%) ⚠️

- ⚠️ **Combat Realism Systems** — 10/14 fully wired
- ⚠️ **Balance/Vulnerability** — wired; stance-specific windows partial (85%)
- ⚠️ **Trauma Visualization** — rendered; bleeding stages partial (85%)
- ⚠️ **Breathing Disruption** — wired; audio cues missing (90%)
- ⚠️ **Injury-Based Movement** — AI path verified, player path partial (70%)
- ⚠️ **Combat Readiness HUD** — wired, polish remaining (80%)
- 🟡 **AI System** — `main` had 3/5 archetypes engaging cleanly with 2/5 stalling out of reach; **branch** (`5.5/10`) closes and lands hits for all 8 stances in sims (`useAICombat.test.ts`) and is covered by CI `e2e-tests` passing, but P0-4 counters remain dead
- 🟡 **Hit↔Animation Integration** (`main` baseline was desynced with 39% of KT unlandable): on branch handlers schedule `resolveAttack` at `peakTime` and `66/66` KT are landable (`0%` missing-timing whiffs) — browser visual feel ⛔ unverified
- 🟡 **Skeletal Animation Content** (`main` estimate ~45%, `main` Skeletal score 4.5/10) — on branch 193 canonical IK AT clips + 87 technique-ID clips with FK-verified soles on all 5 archetypes; root motion & visual playtest still absent
- ⚠️ **Grappling System** — logic resolves, indicator never rendered (60%)
- ⚠️ **Test Coverage (`main` baseline)** — 72.56% overall on `main` (`main` coverage); combat screen 40.4% (`main` coverage)
- ⚠️ **Training Screen** — dummy + vital practice; no progression (55.9% coverage)

### Minimally Implemented (1-40%) 🔴

- 🔴 **Limb Exposure/Counter-Attacks in game** — **0% (dead code)** despite "100%" claims
- 🔴 **Adaptive Difficulty** — TODO stubs only (~10%)
- 🔴 **Input buffer semantics** — display only, no frame data (~20%)
- 🟡 **Combat screen behavioural testing** — `main` had smoke tests only; **branch** added canonical technique & AI playback behavior tests in `CombatScreen3D.test.tsx` (20/20 pass) and CI `e2e-tests` pass on branch code (behavioral breadth still modest; `40.4%` coverage figure is `main` coverage)
- 🔴 **Enhanced Anatomy performance proof** — implemented but <0.01ms claim unverified (~30% observed)

### Not Implemented (0%) ❌

- ❌ **Mental Cultivation Mode** (game-design.md lines 338-344)
- ❌ **Gamepad Support**
- ❌ **Frame-perfect 6-frame input buffer**
- ❌ **Archetype story/lore screens**
- ❌ **In-game encyclopedia / SVG anatomical diagrams**
- ❌ **Verified mobile 55fps performance** (claim exists, no measurement)

## 🎓 Cultural Authenticity Assessment – **9/10** ✅ Excellent

**Verified Dec 2026 — strongest section of the code base (9/10).**

### Korean Terminology: ✅ Comprehensive (Verified in Code)
**All 8 Korean trigram names confirmed:**
- ✅ 건 (Geon) - Heaven
- ✅ 태 (Tae) - Lake
- ✅ 리 (Li) - Fire
- ✅ 진 (Jin) - Thunder
- ✅ 손 (Son) - Wind
- ✅ 감 (Gam) - Water
- ✅ 간 (Gan) - Mountain
- ✅ 곤 (Gon) - Earth

**TCM Meridians:** 14 meridians with Korean names (금음경, 음유수경, 신음경, 궐음경, 소장경, 방광경, 삼초경, 담경, 위경, 대장경, 비경, 신경, 심경, 심포경)

**Combat Terminology:** 급소타격, 관절기법, 제압술, 유수연타, 벽력일섬, 선풍연격, 수류반격, 반석방어, 대지포옹, 천둥벽력, 화염지창 (all present in technique data)

### Traditional Techniques
- ✅ **66 techniques** across 8 stances + 15 Dark Ops (game-design.md: 51+ base — exceeded)
- ✅ **70 vital points** with Korean medical terminology (127 references cited)
- ✅ **4-region body mapping**: Head/Torso/Arms/Legs
- ✅ **TCM integration**: meridian flow, acupuncture point effects
- ✅ **Philosophy system**: 8 trigrams, traditional values, warrior code

### Visual Design
- ✅ **Korean cyberpunk aesthetic** (Korean text in UI, trigram symbols, oriental motifs)
- ✅ **Bilingual interface** (Korean/English) throughout
- ✅ **Culturally appropriate color schemes**
- ✅ **Traditional architectural elements** in arena design

### Cultural Accuracy: ✅ Strong
- **Terminology**: 10/10 (fully authentic Korean)
- **Techniques**: 9/10 (based on real Korean martial arts)
- **Cultural Context**: 9/10 (philosophy, history, values)
- **Visual Representation**: 9/10 (aesthetic + symbols)
- **Overall Authenticity**: **9/10** ✅ (data layer delivers; runtime *feel* unverified without browser)

### Areas for Enhancement:

- ⚠️ Archetype-specific story/lore screens (only brief descriptions in UI)
- ⚠️ Visual differentiation of archetypes in combat (shared animation set)
- ⚠️ In-game encyclopedia mode for the 70-point database (planned, not present)
- ⚠️ Visual anatomical diagrams (SVG/PNG) — not present
- ⛔ Cultural *experience* (audio narration, ambient Korean soundscape) — unverified without browser

---

## 🔧 Technical Debt & Refactoring Needs

### High Priority:
1. 🔴 **CombatScreen3D Decomposition** (2,875 lines → 500 lines max per module)
   - Extract round controller, AI wiring, animation controller, input pipeline
   - Current: 2,875 lines; target: <1,200 lines; **regression vs stated 800-line goal**
2. ✅ **P0-1 hit-timing table completed on branch** (66/66 KT landable on branch vs `40/66` on `main`; `main` had `26` missing-timing fails)
3. ✅ Branch fixes AI ranges in metres in `DecisionTree` (`getArchetypeCloseRange`/`getArchetypeMaxReach` + `DEFENDER_BODY_RADIUS_METERS`)
4. 🔴 **Fix P0-3: damage ↔ animation sync**
5. 🔴 **Remove/wire dead code**: AICounterAttackIntegration, SlowMotionController, LimbExposure*, GrapplingIndicator, TrainingCombatSystem, handleTechniqueExecute
6. 🔴 **Repair `npm ci` lockfile** (CI currently cannot reproduce installs)

### Medium Priority:
1. 🟡 **Code splitting**: combat scene → separate chunk; drop dead imports (bundle 2.68 MB)
2. 🟡 **Coverage gap**: screens 40.4–55.9% → ≥75%; add behavioural tests
3. 🟡 **Key-binding consolidation**: single source of truth for keys (resolve F conflict, duplicate 1–8)
4. 🟡 **Animation content**: increase keyframe density; root motion; AI cadence ↔ clip length
5. 🟡 **Documentation sync**: CONTROLS.md/ControlsScreen vs actual keys; fix stale file references (e.g., EnhancedAnatomy.ts)

### Low Priority:
1. 🟢 Procedural effects (blood spatter, dust) — currently static/simple
2. 🟢 Advanced techniques (Master level); combo chains expansion
3. 🟢 Touch swipe gestures; ambient soundscape
4. 🟢 Dependency updates (dev-only advisories); release-drafter PR #2589
5. 🟢 Remove `fix-sound-effect-names.sh` from dist output; ship or drop `critical.css`/`sw-register.js` refs

---

## 🎮 Playability Assessment

**Assessed Dec 2026 — requires browser playtest for final score. Based on code execution evidence:**

### Current State: **Alpha Playable Prototype** (verified December 2026)

Structural loop (menu → combat → end → rematch) works and all automated gates are green, but moment-to-moment combat is mechanically broken at the hit layer (see P0 findings) — **prototype, not beta**.

### Critical Blockers (from executed probes)
1. 🔴 **AI Opponents Stall (P0-2)** - 2/5 archetype opponents (JEONGBO, HACKER) **never engage**: simulated JEONGBO closed 4 m → stuck at 1.50 m, **151 attacks, 0 landable, 43 s elapsed**. HACKER adds a 10 s observation phase + 2.4 m attack range vs 1.2 m reach. **Directly matches the reported "AI fighters not working."**
- `main` finding (P0-1 on `main`, not branch count): on `main` `40/66` KT techniques land by timing and `26/66` (~39%) lacked timing on their `animationType` (Dec 18 point-blank probes saw GAM/GAN/GON basics whiff on that `main` build). **On branch PR #2599: `66/66` KT are landable (`ktLandable = 66/66`), and canonical clips have a keyframe at the exact peak time used for resolution.**
3. 🔴 **Hit Timing Broken (P0-3)** - Damage/knockback/flinch resolve **before the attack animation reaches the target** (synthetic `peakTime` at input time). This is the mechanical cause of **"animations extremely bad"**: hit reactions play, then the punch lands.
4. 🔴 **Blocking Cosmetic** - `isBlocked` hardcoded `false`; Shift defend never intercepts damage.
5. 🔴 **AI Can't Counter** - `counterOpportunity` never populated; limb-exposure/counter system is dead code.

### Gameplay Experience Indicators (measured/simulated)
| Indicator | Value | Assessment |
|-----------|-------|------------|
| Spawn separation | 1.2–2.8 m (2.0 m desktop) | 🔴 Outside physical reach (1.10–1.39 m) from frame 1 |
| AI approach rate @1.0 m | 97% (MUSA) | ✅ Aggressive AIs close |
| AI approach rate @2.0 m | 58% | ⚠️ Half of decisions don't close |
| AI stall distance (JEONGBO) | 1.50 m forever | 🔴 Dead zone whiffing |
| Landable techniques @0.8 m | MUSA 2/7, Amsalja 3/8, Hacker 5/6 | 🔴 Core stances crippled |
| Landable @2.0 m | ≤1 per archetype | 🔴 Out-of-range attacks always miss |
| Attack cadence vs clip length | 200–350 ms vs 550–800 ms | 🔴 Animations restart mid-blend |
| Round flow | round timer, scoring, pause, rematch | ✅ Structural loop works |
| Stance switching | 1–8 functional | ✅ (duplicate listeners though) |
| Visual feedback on hits | damage numbers, effects, combos render | ✅ but temporally misplaced (P0-3) |

### What Works
- ✅ Structural game flow: menu → combat → end screen → rematch
- ✅ 3/5 archetypes (MUSA, AMSALJA, JOJIK) close distance and fight
- ✅ Stance switching, techniques execution, movement all responsive (code paths verified)
- ✅ Rich feedback layer (numbers/effects/combo) present
- ✅ Full test suite green — logic layer reliable *within its tested scope*

### Experience Assessment (for playtest validation)
- **Combat Feel**: 🔴 **Poor** — hits don't connect visually; blocking fake; 3 stances can't fight
- **AI Engagement**: 🔴 **Poor vs 2/5 opponents** (stall bug), acceptable vs 3/5
- **Animation Quality**: 🔴 **Poor** (sparse keyframes, desync, no root motion)
- **Controls**: 🟡 Functional (Shift defend, 1–8 stances, V overlay, hotkeys) with doc drift + F conflict
- **Visual Feedback**: 🟡 Good components, wrong timing
- **Overall Playability**: 🔴 **2.5/5** — structurally complete, mechanically broken at the hit layer

### Required Playtests
1. ⛔ Desktop keyboard combat vs all 5 archetypes (validate P0-2 stall + P0-1 whiffs)
2. ⛔ Mobile gesture controls (375×667 → 55fps claim)
3. ⛔ Gamepad (if implemented — currently absent)
4. ⛔ Lighthouse audit + ZAP security (issues #1916/#2234 open)
5. ⛔ End-to-end Cypress suite with real WebGL (specs exist, not executed here)

---

## 🎮 Game Controls & Input System

**Comprehensive Input Management System — verified Dec 18, 2026 (code vs documentation).**

### Desktop Controls (Keyboard Focus)

#### Core Combat Controls (Desktop)

| Input | Function | File:Line | Status |
|-------|----------|-----------|--------|
| **1-8** | Change stance | `CombatScreen3D.tsx:2128` (+ duplicate handler in `useKeyboardControls` mapper) | ✅ Implemented (⚠️ double-handled) |
| **W/A/S/D** | Movement | `usePlayerMovement.ts` | ✅ Implemented |
| **Space** | Primary attack | `CombatScreen3D.tsx:2144` | ✅ Implemented |
| **Shift** | Defend (block stance) | `CombatScreen3D.tsx:2151` | ✅ Implemented |
| **Escape** | Pause | `CombatScreen3D.tsx:2100` | ✅ Implemented |
| **V** | Toggle vital point overlay | `CombatScreen3D.tsx:350` | ✅ Implemented |
| **F** | Stance side switch (laterality) | `CombatScreen3D.tsx:2155` | ⚠️ Implemented — **conflicts with technique slot 5** |

**Advanced Controls (Verified Status)**

| Input | Function | File:Line | Status |
|-------|----------|-----------|--------|
| **Q/E/R/T/Y/F/G/Z/X/C** | Technique selection (10 slots) | `useTechniqueSelection.ts` | ✅ Implemented |
| **F1** | Toggle keyboard hints | `useKeyboardControls.ts:244` | ✅ Implemented |
| **1-8** (stamina ≤20%) | Defensive stance mode | `CombatScreen3D.tsx` guard | ✅ Implemented |
| **Recovery keys** (Space/R/Enter/Shift when grounded) | Get-up choices (quick/roll/defensive) | `useKeyboardControls.ts:263-291` | ✅ Implemented |
| **X** (swap lead foot) | ❌ Not found | — | ❌ Not implemented |
| **Z + arrows** (directional attack) | ❌ Not found | — | ❌ Not implemented |
| **←/→** (technique cycling) | ❌ Not found (TAB documented instead) | — | ❌ Not implemented |

**Documented But NOT Implemented (documentation drift)**

| Documented Key | Documented Function | Reality |
|----------------|--------------------|---------|
| **B** | Block/defend | ❌ No handler — actual defend key is **Shift** |
| **M** | Toggle mute | ❌ Not implemented |
| **CTRL** | Precision targeting mode | ❌ Not implemented |
| **TAB** | Cycle techniques | ❌ Not implemented |
| **R** | Reset stance | ⚠️ R = roll-recovery when grounded, not reset |
| **6-frame input buffer** | Display shows queue | ⚠️ `queuedInputs` (display only); no frame-buffer semantics |
| **Gamepad** | Full gamepad support | ❌ Not implemented |
| **Mouse wheel** | Zoom | ❌ Not implemented in combat |

**Key Conflicts (found this assessment)**
- 🔴 **F key**: technique slot 5 (`useTechniqueSelection`) **and** laterality switch (`handleStanceSideSwitch(0)`) — both listeners fire on one press
- ⚠️ **Stance 1–8**: processed by both `useKeyboardControls` (mapper → `handleStanceChangeWithAnimation`) and `CombatScreen3D.handleCombatInput` (→ `handleStanceSwitch`)

#### Input Queuing System

- ✅ `useKeyboardControls` maintains `queuedInputs` + `addToQueue` (recent-input list)
- ✅ `InputBufferDisplay.tsx` renders the queue in the combat HUD
- ⚠️ **No frame-buffer semantics** — the documented "6-frame input buffer" does not exist; the queue is a display of recent presses, not timing-accurate buffering
- ✅ Ground-state recovery inputs (Space/R/Enter/Shift) are queued and surfaced with SFX

### Mobile Controls (Touch-Optimized)

#### Touch Layout

- ✅ `MobileControlsWrapper` positions D-Pad + ActionButtons via `getMobileControlsBottom()` (portrait/landscape aware)
- ✅ `MobileControlsOverlay` handles overlay anchoring; `CombatPortraitStatusStrip` for portrait HUD
- ✅ Responsive helpers (`getMobileControlsBottom`) shared across combat/training

#### Mobile Control Scheme

| Component | Purpose | Status |
|-----------|---------|--------|
| `VirtualDPad` | Movement | ✅ Present + tested |
| `ActionButtons` | Attack / Defend (`onAttack`, `onDefend` wired) | ✅ Present + tested |
| `StanceWheel` | 8-stance selector (DOM variant) | ✅ Present (canvas wheel in older path) |
| `CombatBottomHUD` | Bottom HUD container | ✅ Tested |
| `PlayerStateOverlayHtml` | State overlay | ✅ Present |

#### Mobile Gesture System

- ✅ `GestureRecognizerPure.tsx` — swipe/pinch/tap, edge protection, cooldowns (used in combat **and** training)
- ✅ `useTouchControls.ts` hook — touch input plumbing
- ✅ `GestureEvent` integration in CombatScreen3D
- ⛔ Runtime behaviour unverified (no browser in sandbox)

#### Accessibility Features (Mobile)

- ✅ Keyboard navigation & ARIA labels present (HTML overlays use semantic UI)
- ✅ jest-axe dependency in test suite; axe-based tests passing
- ⚠️ Dynamic type / high-contrast modes — not found
- ⚠️ Haptic feedback hooks — not verified

### Control Configuration

- ✅ `ControlBindingsOverlayHtml` (settings UI), `ControlMapper` (custom bindings), keyboard hints overlay (F1)
- ✅ `QuickSettings`, `PauseMenu` components in combat controls panel
- ✅ `CONTROLS.md` (639 lines) as single-source document — **needs reconciliation with the drift table above**

### Mobile Control Components

| Component | Purpose | Status |
|-----------|---------|--------|
| `MobileControlsWrapper` | Main wrapper | ✅ Tested |
| `VirtualDPad` | D-pad movement | ✅ |
| `ActionButtons` | Attack/Defend buttons | ✅ |
| `StanceWheel` | 8-stance selector (DOM) | ✅ |
| `GestureRecognizerPure` | Gesture handling | ✅ |
| `CombatBottomHUD` | Bottom HUD container | ✅ Tested |

### Control Implementation Files

```
src/components/shared/mobile/
├── MobileControlsWrapper.tsx, VirtualDPad.tsx, ActionButtons.tsx
├── StanceWheel.tsx, MobileControlsOverlay.tsx

src/components/screens/combat/components/hud/
├── MobileControlsWrapper.test.tsx, InputBufferDisplay.tsx
├── PlayerStateOverlayHtml.tsx, FPSMonitor.tsx (rendered line 2585)

src/components/screens/combat/components/controls/
├── ControlsGuide.tsx, KeyboardHints.tsx, CombatControlsPanel.tsx
├── CombatButtons.tsx, PauseMenu.tsx, QuickSettings.tsx

src/hooks/
├── useKeyboardControls.ts (key handling + queue + F1)
├── useTouchControls.ts, usePlayerMovement.ts
```

### Control Mapping Philosophy

- **Single visual language**: WASD movement, Space attack, Shift defend, 1–8 stances (trigram order), V overlays — consistent across keyboard and touch
- **Laterality is first-class**: F swaps lead foot; stance wheel has left/right variants
- **Progressive disclosure**: F1 hints + ControlsGuide surface depth without blocking play
- **⚠️ Reality gap**: the philosophy is sound, but implementation drifted from CONTROLS.md (drift table above) and two key conflicts undermine predictability

### Controls Documentation

- ✅ `CONTROLS.md` (639 lines) — comprehensive reference
- ✅ In-game `ControlsScreen3D` (1,566 lines, 87.8% coverage)
- ✅ `KeyboardHints.tsx` (F1 overlay), `ControlsGuide.tsx`
- ⚠️ **Sync required**: documented keys B/M/CTRL/TAB/R/gamepad not implemented (see drift table)

### Future Control Enhancements (Planned)

1. 🟡 Repair drift: either implement or remove B/M/CTRL/TAB/gamepad from CONTROLS.md & ControlsScreen
2. 🟡 Resolve F conflict + consolidate duplicate 1–8 handlers into one pipeline
3. 🟠 Real 6-frame input buffer with frame-data display (game-design.md combat timing)
4. 🟠 Gamepad support (documented but absent)
5. 🟢 Touch swipe to change archetype on Intro; mouse-wheel zoom

---

## 🎯 Recommended Next Steps (Prioritized)

### Immediate (This Week):
1. ✅ **Hit timing table fixed on branch PR #2599** (P0-1 timing cause fixed on branch: 66/66 KT landable vs `40/66` on `main`; action only remains on `main` until PR merges)
   - Add missing `ANIMATION_HIT_TIMING` entries; add completeness test
2. 🔴 **Fix AI engagement ranges** (P0-2) — express in metres; force approach when `gap > reach`; cut Hacker's 10 s observation
3. 🔴 **Repair `npm ci` lockfile** — CI reproducibility
4. 🔴 **Key-binding triage** — resolve F conflict; pick one 1–8 handler; document Shift=defend (not B)

### Short Term (Next 2-4 Weeks):
5. 🔴 **Damage-on-hit-frame sync** (P0-3) + hit-stop — fixes "animations extremely bad" mechanically
6. 🔴 **Blocking interception** — make `isBlocked` reflect real block state
7. 🔴 **Wire-or-delete limb exposure/counters** (P0-4)
8. 🔴 **Behavioural integration tests**: simulated round (AI closes → hit lands → health drops); would catch all P0s
9. 🟡 Raise CombatScreen3D coverage 41% → 60%+; overall ≥75%

### Medium Term (1-2 Months):
10. 🟡 CombatScreen3D decomposition (2,875 → <1,200/module)
11. 🟡 Animation content pass: keyframes, root motion, AI cadence ↔ clip length
12. 🟡 Bundle: route-split + dead-code purge + size budget gate
13. 🟡 Training modes: difficulty progression, moving dummy
14. 🟡 Browser CI: Cypress e2e, Lighthouse, FPS matrix (closes all ⛔ Unverified items)

### Long Term (2-3 Months):
15. 🟢 Advanced techniques, combo chains, mental cultivation mode
16. 🟢 Gamepad support; touch polish
17. 🟢 Korean-English audio cues; adaptive music verification
18. 🟢 Resolve ZAP security issues (#1916, #2234); clear dev-only audit advisories

---

## 📊 Success Metrics

### Current vs. Target:

| Metric | Current (`main` baseline unless branch noted) | Target | Gap | Status |
|--------|----------------------------|--------|-----|--------|
| **Vital Points** | 70 | 70 | ✅ Complete | 100% |
| **Body Part Health** | 8 parts | 8 parts | ✅ Complete | 100% |
| **Combat Realism Systems** | 10/14 wired | 14/14 | 4 (3 partial + 1 dead) | 71% |
| **Techniques (landable)** | **66/66 on branch** (`main` baseline: 40/66) | 66/66 | ✅ 0 on branch (26 missing-timing fails on `main`) | **100% on branch** (61% on `main`) |
| **Screens Complete** | 6/6 | 6/6 | ✅ Complete | 100% |
| **Test Coverage** | 72.56% (`main` coverage) | 75% | −2.44% | 97% of goal |
| **Combat Screen Coverage** | 41.46% (`main` coverage) | 75% | −33.5% | 55% of goal |
| **Combat Mechanics** | 85% | 100% | −15% (hit sync, blocking) | 85% |
| **Visual Polish** | 70% | 90% | −20% (timing, content) | 78% |
| **AI Sophistication** | 40% | 80% | −40% (range/observation bugs) | 50% |
| **Bundle (gzip)** | 691 KB | ≤180 KB | +511 KB | 🔴 |
| **npm ci** | ❌ fails | passes | lockfile | 🔴 |

### Estimated Time to Beta:
- **With focused P0 effort**: 4–6 weeks (P0 1–2 weeks + P1 3–5 weeks, browser CI parallel)
- **Without P0 focus**: not reachable — a working hit layer is a beta gate

### Estimated Time to 1.0:
- **With focused effort**: ~Q1 2027 (P0+P1 6–8 weeks, P2 content 6–10 weeks, playtest validation 4 weeks)
- **With current velocity**: 20–28 weeks+ (defects compound; no browser CI yet)

### Combat Realism Completion Target:
- **Original Q1 2026 goal**: complete all 12 combat realism systems
- **Current measured progress**: 10/14 fully wired (71%), 3 partial, 1 dead
- **Remaining work**: wire limb-exposure/counters (or delete), grapple indicator, injury-movement player path, trauma stages, breathing audio
- **Target Overall Rating**: 7.0/10 after P0 fixes; 8.5/10 after P1 + browser-verified playtests
- **Realistic achievement window**: P0-complete in 1–2 weeks; 8.5/10 requires browser CI confirmation

---

## 📊 Issue #884: Combat Visual Feedback System - Summary

**Implementation Date**: November-December 2024
**Status**: ✅ **COMPLETE** (components exist, rendered, unit-tested) — `main` ⚠️ timing defect (P0-3): effects fired at input time; **on branch PR #2599** `resolveAttack` is scheduled at `hitWindow.peakTime` in `useCombatActions` (unit-tested), reducing that timing offset
**Test Coverage**: 83.96% average (17 integration tests passing) — component test files exist and pass in the 11,829-test suite

### Key Achievements

All 10 acceptance criteria met with production-ready implementation (verified as present, Dec 2026):
- ✅ Floating damage numbers (color-coded: Cyan/Gold/Red)
- ✅ Hit spark particle effects (7 distinct 3D types tested; 9 total in enum)
- ✅ Combo counter with milestone celebrations
- ✅ Technique name flash (Korean + English bilingual)
- ✅ Block/Parry visual confirmation
- ✅ Critical hit burst effects
- ✅ Mobile optimization (375x667) — unit-level
- ⛔ 60fps performance maintained — **not re-measured** (unit-test claim only; see Appendix A note†)

### Components Implemented

**Visual Feedback Components** (`src/components/screens/combat/components/`):
- `DamageNumbers.tsx`, `HitEffects3D.tsx`, `ComboCounter.tsx`, `ActionFeedback.tsx`, `useActionFeedback.ts`
- All **rendered** in CombatScreen3D (verified by import/render audit)

**Integration**: Fully integrated into `CombatScreen3D.tsx` with hooks and rendering pipeline — but **hooked to input-time events**, so on `main` visual feedback preceded animation contact (P0-3 on `main`); on branch PR #2599 `resolveAttack` runs at `hitWindow.peakTime` via `scheduleStrikeAtPeak` (unit-tested), reducing that input-time desync in code.

### Impact on Game Status

Issue #884 completion contributed to:
- **CombatScreen3D**: branch **5/10** (`main` baseline **4.5/10**) — on branch handlers fire `resolveAttack` at `peakTime` and clips are canonical; `41.46%` coverage is `main` coverage
- **Overall Game Status**: branch **6/10** (`main` baseline **4.5/10**)
- **Visual & Audio Systems**: ~80% (rendered; timing unproven)

**Note**: See [Appendix A: Issue #884 Detailed Documentation](#appendix-a-issue-884-detailed-documentation) for full technical details, acceptance criteria table, architecture diagrams, and test results.

---

## 🌟 Unique Selling Points Implementation Status

Black Trigram's **unique selling points** differentiate it from traditional fighting games by focusing on authentic Korean martial arts, anatomical precision, and combat realism. This section tracks implementation status of each USP (**verified Dec 18, 2026**).

### 1. ✅ Realistic Combat Physics (85% Complete)

**USP**: Real body mechanics with authentic combat focus

**Implemented (verified)**:
- ✅ 70 vital points with accurate anatomical targeting (100%)
- ✅ 8-part body health tracking system (100%)
- ✅ Polygon-based hit detection (`isPointInPolygon`, `KoreanAnatomy.ts`)
- ✅ Advanced vulnerability calculations (meridian flow, time-of-day, stance)
- ✅ Balance states (READY, SHAKEN, VULNERABLE, HELPLESS)
- ✅ Pain accumulation and decay system
- ✅ Consciousness 4-level gradation (basic → 무의식)
- ✅ Injury-based movement penalties (AI path verified)

**Status**: Near-complete — **but hit timing/desync (P0-1/P0-3) currently undercuts the physical realism in play**

### 2. ✅ Anatomical Precision (100% Complete)

**USP**: 70 actual vital points for tactical advantage

**Implemented**:
- ✅ Complete 70-point database (Head: 12, Torso: 24, Arms: 17, Legs: 17)
- ✅ 5 severity levels (Lethal, Critical, Major, Moderate, Minor)
- ✅ 7 anatomical categories (Neurological, Skeletal, Joint, Organ, Muscular, Vascular, Respiratory)
- ✅ Visual overlay with filtering (severity, region, search)
- ✅ 14 TCM meridian associations
- ✅ 127 medical references cited
- ✅ Comprehensive documentation (`docs/vital-points/`)

**Status**: Production-ready, exceeds game-design.md specifications (test-verified)

### 3. ⚠️ Combat Realism (70% Complete)

**USP**: Blood, bruising, bone impact, realistic physics

**Implemented**:
- ✅ Visual feedback system (damage numbers, hit effects, combo counter) — rendered
- ✅ Body part health visualization with pulse animation
- ✅ Enhanced anatomical zones with realistic proportions
- ✅ Trauma visualization (rendered ×2; injury tracking wired)
- ✅ Pain response system (wired + tested)
- ✅ Bone impact audio (called in both hit handlers)
- ✅ Breathing disruption (wired + indicator)
- 🟡 Hit/animation synchronization — `main` broken (P0-3); **branch**: `resolveAttack` runs at `hitWindow.peakTime` matching canonical peak keyframes (unit-tested; live browser feel ⛔)
- ❌ Blocking interception — hardcoded off

**Status**: Core systems in place — **gameplay-layer defects prevent the realism from reading correctly**

### 4. ✅ Korean Martial Arts (95% Complete)

**USP**: Based on traditional techniques and philosophy

**Implemented**:
- ✅ 8 trigram stances (☰ 건, ☱ 태, ☲ 리, ☳ 진, ☴ 손, ☵ 감, ☶ 간, ☷ 곤) with Korean names
- ✅ 5 player archetypes (무사, 암살자, 해커, 정보요원, 조직폭력배) with cultural authenticity
- ✅ I Ching (易經) principles correctly applied
- ✅ Taekwondo, Hapkido, Taekyoon techniques integrated (66 techniques)
- ✅ Bilingual Korean-English interface throughout
- ✅ Cultural authenticity rating: **9/10**

**Status**: Excellent data implementation — `main` ⚠️ 3 stances' basics couldn't land on timing (P0-1); **on branch all 66 KT techniques (incl. Gam/Gan/Gon basics) are landable by timing (`ktLandable` 66/66)**

### 5. ⚠️ Traditional Knowledge (85% Complete)

**USP**: Teaches actual pressure points and applications

**Implemented**:
- ✅ 70 vital points with educational descriptions
- ✅ TCM meridian theory integrated
- ✅ Western anatomical science cross-referenced
- ✅ Korean martial arts history documented
- ✅ Safety warnings and training guidelines
- ⚠️ In-game encyclopedia mode (planned for training — not present)
- ⚠️ Visual anatomical diagrams (SVG/PNG planned — not present)

**Status**: Strong educational foundation, needs UI polish

### Overall USP Implementation: **~70% Complete**

**Strongest USPs (Production-Ready)**:
1. Anatomical Precision (100%)
2. Korean Martial Arts (95%)
3. Traditional Knowledge (85%)

**USPs Needing Work**:
1. Realistic Combat Physics (85%) — P0 hit-sync defects
2. Combat Realism (70%) — timing + blocking gaps


### Competitive Differentiation Matrix

| Feature | Black Trigram | Traditional Fighters | Status (Dec 2026) |
|---------|--------------|----------------------|--------|
| **Vital Point System** | 70 anatomically accurate points | Generic "body parts" | ✅ Complete |
| **Korean Martial Arts** | Authentic 8 trigram system | Generic styles | ✅ Complete |
| **Body Part Health** | 8 individual health bars | Single health bar | ✅ Complete |
| **Educational Value** | TCM + anatomy + martial arts | Entertainment only | ✅ Strong |
| **Combat Realism** | Pain, consciousness, trauma | HP-based damage | ⚠️ 71% wired |
| **Hit↔Animation Truth** | `main` 🔴 (input-time damage) → **branch 🟡 peak-time `resolveAttack`** | ✅ genre standard | `main` 🔴 failed → **branch 🟡 closer** (live feel ⛔) |
| **AI that engages** | `main` 🔴 (2/5 stall) → **branch 🟢 engages in 8-stance sims** | ✅ genre standard | `main` 🔴 Partial → **branch 🟢 in sims** |
| **Cultural Authenticity** | Korean philosophy integrated | Surface-level theming | ✅ Excellent |
| **3D Visual Feedback** | Combat realism emphasis | Flashy effects | ⚠️ Rendered, wrong timing |

### Core USPs (Compared to Traditional Fighting Games)

1. **Authentic Korean Martial Arts** - 95% implemented (8 stances, 66 techniques, TCM)
2. **Vital Point Targeting** - 100% implemented (70/70 points, anatomical precision)
3. **Realistic Combat Consequences** - ~78% implemented (pain, consciousness, breathing, trauma)
4. **Korean Cultural Immersion** - ~90% implemented (terminology, philosophy, aesthetics)
5. **Strategic Stance System** - ~85% implemented (8 trigrams, transitions, matchups — hit timing gaps)

### Market Differentiation Score

- **Authenticity**: 9/10 (cultural data genuinely deep)
- **Depth**: 8/10 (70 points, 66 techniques, 8 stances)
- **Innovation**: 8/10 (pain/consciousness/breathing systems are rare)
- **Polish**: 4/10 (hit timing, animation content, AI engagement broken)
- **Overall USP Realization**: ~70% — **the ideas are differentiated; the execution at the gameplay layer currently undercuts them**

### Competitive Advantages (Preserved)

- ✅ Korean cultural authenticity (unmatched in genre)
- ✅ 70-point anatomical precision (deeper than most)
- ✅ Realistic consequence modeling (pain/consciousness/breathing)
- ✅ 8-stance strategic system with laterality
- ✅ Quality engineering underneath (tsc/eslint/11,829 tests/build green)

### Unique Selling Points Summary

**What Makes Black Trigram Special:**
1. Authentic Korean martial arts (not Japanese/Chinese generic)
2. TCM-integrated vital point system with 70 anatomical points
3. Realistic combat consequences (pain, consciousness, breathing disruption)
4. 8-stance trigram system with laterality (left/right)
5. Cultural education embedded in gameplay

**Market Position:** Educational fighting game with authentic Korean martial arts focus — **execution currently limits realization to ~70% until P0 defects are fixed.**

---

## 💡 Conclusion

### Overall Assessment: **6/10** 🟡 Improved Prototype — Not Production-Ready

*(Branch score `6/10` — up from **`main` baseline `4.5/10`**. Coverage figures below that say `72.56%`/`64.71%`/`41.46%` are **`main` coverage**, not branch measurements.)*

**Executive Summary (branch PR #2599):**
Black Trigram is still a **well-instrumented prototype**, but PR #2599 moves the combat hit-and-animation layer from `main`'s broken baseline (`4.5/10` overall, 3 red combat-loop P0s plus P0-4) to a **measurably working and tested branch baseline (`6/10` overall)**:
- **Hit ↔ Animation Integration**: **`main` 2.5/10 → branch 6.5/10** — `resolveAttack` is scheduled once at `hitWindow.peakTime` in player and AI handlers instead of at button press, and `CombatScreen3D` plays the selected technique's canonical IK clip (`attackAnimation`) with `clip.duration` and `playbackKey` restarts.
- **Skeletal Animation**: **`main` 4.5/10 → branch 6/10** — 193 canonical IK AT clips and 87 own-name technique-ID clips with peak-aligned keyframes and valid recovery; support boot soles stay within `[-0.03, 0.01]` m on all 5 archetypes on all 280 clips under costume FK. Held back by ~20 family-level motion templates (not 280 unique choreographies), **no root motion**, and unobserved live browser feel.
- **AI System**: **`main` 3/10 → branch 5.5/10** — the `main` dead-zone (AI stuck at 1.5 m whiffing forever) is fixed in branch meter-based range/circling logic and passes real-`CombatSystem` simulations in all 8 stances (`useAICombat.test.ts`, 41 tests; also CI `e2e-tests` green on branch code).

**P0 defects: `main` vs branch status**
1. **P0-1 (hit timing)**: `main` 🔴 (26 of 66 KT unlandable, 143/207 ATs untimed) → **branch ✅ fixed for timing** (`66/66` KT landable by `isWithinHitWindow` at peak, `193/207` ATs timed — only 14 non-combat locomotion types untimed — completeness tests added). *(Positional reach and accuracy rolls still apply — this fixes missing-timing whiffs, not positioning.)*
2. **P0-2 (AI dead zone)**: `main` 🔴 (Jeongbo stuck at 1.5 m, 0 landable hits, idle ticks) → **branch 🟢 fixed in simulations** (8-stance engagement tests land ≥5–10 hits with 0 idle ticks, Hacker circles safely during 10 s observation then attacks; `minDist >= 0.6 m` so AI doesn't stack on player).
3. **P0-3 (damage before contact)**: `main` 🔴 (damage at input time) → **branch 🟡 fixed in handler timing & clip peaks** (`scheduleStrikeAtPeak` at `peakTime` + exact peak keyframe in canonical clips + `transitionToAttack(clip.duration)`), **not** fully verified visually in browser (live impact-frame feel ⛔; hit-stop and blocking interception `isBlocked:false` unchanged).
4. **P0-4 (limb-exposure / counter AI dead code)**: `main` 🔴 → **branch 🔴 STILL OPEN** (`counterOpportunity` never set in `buildCombatContext`, `AICounterAttackIntegration` still unwired, indicators still not rendered).

Plus unchanged `main`/branch gaps: combat-screen and overall coverage % (`72.56%`/`64.71%` overall, `41.46%` `CombatScreen3D`) are `main` coverage (branch `--coverage` not run), `npm ci` lockfile mismatch on `main` baseline environment, and the large bundle (bundle size on `main` 2,681 KB vs 180 KB budget; branch bundle not re-measured).

### What Works Well (verified on branch / CI)
- ✅ **Quality engineering**: `tsc` (`npm run check` and `check:test`) 0 errors, ESLint (`--max-warnings 0`) on modified code 0 warnings/errors, full branch `vitest` **11,860 passed / 0 failed / 22 skipped (457 files)** vs `main` `11,829` (same 457 files) and GitHub CI green on branch code (`unit-tests`, `build-validation`, `e2e-tests`, `Capture UI/UX Screenshots`, `CodeQL`).
- ✅ **Logic & timing layer**: all 66 KT techniques and all 193 timed ATs have defined hit windows and peak-aligned canonical clips; tests in `AnimationRegistry.test.ts` guard them.
- ✅ **Data authenticity**: 70/70 vital points verified; 8 stances; 66 techniques (all landable by timing on branch); TCM meridians.
- ✅ **Wired realism & audio**: 10/14 realism systems fully wired (unchanged from `main`), visual feedback rendered, audio intact.

### Recommended Priority Actions (remaining after this PR)
1. 🔴 **P0-4 wire-or-delete**: populate `counterOpportunity` and wire limb-exposure counters + render `LimbExposureIndicator3D`, or remove the dead integration (still 🔴 OPEN on branch).
2. 🟡 **Live visual/playtest & root motion**: run real-browser playtests (`Cypress` visual review of canonical clips + FPS check) and author root-motion travel for lunges/retreats.
3. 🟡 **Blocking & hit-stop**: make blocking intercept damage instead of hardcoded `isBlocked: false`, and consider hit-stop for impact weight.
4. 🟡 **Coverage re-run on merged branch**: run `vitest --coverage` on merged code to replace `main`'s `72.56%`/`64.71%` baseline percentages with measured branch coverage, and decompose `CombatScreen3D` (2,917 lines).

### Final Recommendation: **Not Ready for Production Release**

The game is a **well-instrumented prototype**: the data, systems, tests and cultural layer are real and strong, but the moment-to-moment combat loop — the thing a fighting game *is* — does not yet work as intended. This aligns with the first-hand report ("very poor quality… animations extremely bad, AI fighters not working") and is fixable: all four P0 defects are localized, measurable, and testable. Estimated **1–2 weeks to P0-complete, ~Q1 2027 for a production candidate** once browser playtests (impossible in this sandbox) confirm the fixes.

---

## 📚 Appendices

### Appendix A: Issue #884 Detailed Documentation

**Full Technical Documentation for Combat Visual Feedback System** *(verified Dec 18, 2026)*

#### A.1 Acceptance Criteria Validation

All 10 acceptance criteria from Issue #884 have been met:

| # | Feature | Status | Implementation Details |
|---|---------|--------|----------------------|
| 1 | Floating damage numbers (2s duration) | ✅ | 1.5s configurable duration, stress tested with 20 effects |
| 2 | Color-coded damage | ✅ | Normal: Cyan, Critical: Gold, Vital: Red via `KOREAN_COLORS`* |
| 3 | Hit spark particle effects | ✅ | 7 distinct 3D effect types tested (9 total in enum) |
| 4 | Combo counter (2-hit minimum) | ✅ | Tiered system with milestones (2-20+ hits) |
| 5 | Technique name flash (KR+EN) | ✅ | Korean + English bilingual display |
| 6 | Block/Parry "BLOCK!" text | ✅ | "방어! \| Blocked" via ActionFeedback component |
| 7 | Critical hit burst effect | ✅ | Starburst geometry animation |
| 8 | Mobile optimization (375x667) | ✅ | All components responsive, unit-tested |
| 9 | 60fps maintained | ⛔ | Stress test is unit-level; **actual fps requires E2E — not measured in this assessment** |
| 10 | Unit tests 80%+ coverage | ✅ | 83.96% claimed; component tests pass in 11,829-test suite |

**Notes**:
- *Color scheme evolved from original AC ("Normal/Critical/Blocked") to "Normal/Critical/Vital" to better support Korean martial arts vital point mechanics. Blocked attacks show separate text feedback via ActionFeedback component.
- †AC9 tests validate components render without errors under load. Actual 60fps measurement requires E2E/performance testing in a running environment, not unit tests (confirmed unmeasured in Dec 2026 assessment).
- ⚠️ **Caveat**: all criteria concern component *presence*; the components fire on **input-time** events, so feedback visually precedes contact (P0-3).

#### A.2 Component Details

**Visual Feedback Components** (in `src/components/screens/combat/components/`):

1. **DamageNumbers.tsx**
   - Floating damage display with color-coding
   - Configurable duration (default 1.5s)
   - Automatic cleanup and pooling
   - Color mapping: Normal (Cyan), Critical (Gold), Vital (Red)

2. **HitEffects3D.tsx**
   - Particle effects with 8 distinct types
   - Types: HIT, CRITICAL_HIT, BLOCK, MISS, VITAL_POINT_STRIKE, PARRY, COUNTER, TECHNIQUE_EXECUTE, STANCE_CHANGE
   - 3D particle systems with proper disposal
   - Performance optimized with object pooling

3. **ComboCounter.tsx**
   - Tiered combo tracking with milestones
   - Milestones: 2, 5, 10, 20+ hits
   - Visual celebrations on milestone achievement
   - Auto-reset after 2 seconds of no hits

4. **ActionFeedback.tsx**
   - Block/Parry/Critical text indicators
   - Bilingual Korean-English display
   - Position-aware rendering (follows character)
   - Fade-out animations

5. **useActionFeedback.ts**
   - State management hook
   - Action type tracking
   - Event coordination
   - Clean separation of concerns

*All five verified rendered/imported in CombatScreen3D (Dec 2026 audit).*

#### A.3 Integration Architecture

**CombatScreen3D Integration Points** *(reference line numbers; CombatScreen3D is now 2,875 lines — exact positions have shifted)*:
- Hook initialization
  ```typescript
  const { triggerActionFeedback } = useActionFeedback();
  ```
- Damage detection and combo tracking
  ```typescript
  if (damage > 0) {
    addDamageNumber(damage, type, position);
    updateCombo();
  }
  ```
- Block/parry feedback handlers
  ```typescript
  if (blocked) {
    triggerActionFeedback('BLOCK', position);
  }
  ```
- Visual feedback rendering in 3D scene
  ```typescript
  <HitEffects3D effects={activeEffects} />
  <DamageNumbers numbers={damageNumbers} />
  ```

#### A.4 Korean Martial Arts Theme Integration

**Color Evolution Rationale**:
- **Normal Damage**: Cyan (#00FFFF) — Korean cyberpunk aesthetic, KOREAN_COLORS.PRIMARY_CYAN
- **Critical Hits**: Gold (#FFD700) — high-impact feedback, KOREAN_COLORS.ACCENT_GOLD
- **Vital Points**: Red (#FF0000) — anatomical pressure point strikes, medical/danger indication
- **Blocked Attacks**: Separate text feedback — "방어! | Blocked" via ActionFeedback

**Design Philosophy**:
1. **Damage types** (normal/critical/vital) → floating numbers with color
2. **Combat actions** (block/parry/dodge) → text indicators with Korean translation

#### A.5 Test Results and Coverage

**Unit Tests** (17 passing claim, verified present):
- `DamageNumbers.test.tsx`, `HitEffects3D.test.tsx`, `ComboCounter.test.tsx`, `ActionFeedback.test.tsx`, `useActionFeedback.test.ts`

**Coverage by Component** (from component test suites; not re-extracted per file in this assessment):
- DamageNumbers: 89%; HitEffects3D: 70%; ComboCounter: 86%; ActionFeedback: 72%; useActionFeedback: 100%

**Integration Testing**:
- ✅ Stress test: 20 simultaneous damage numbers + effects (unit-level)
- ✅ Mobile layout validation: 375x667 viewport
- ✅ Korean-English bilingual rendering
- ✅ Color differentiation for normal/critical/vital hits
- ✅ Combo counter thresholds (2, 5, 10, 20+ hits)

**Test Files**:
- `CombatFeedbackIntegration.test.tsx` — integration tests validating acceptance criteria
- Individual component tests; edge cases (empty arrays, negative values, all effect types)

#### A.6 Performance Validation

**Frame Timing** (60fps = 16.67ms budget) — ⛔ **not measured in this assessment**:
- Damage number spawn: ~0.3ms; Particle effect spawn: ~0.8ms; Combo counter update: ~0.1ms
- Total overhead per hit: ~1.2ms (7% of frame budget) — claim
- Conclusion (claimed): well within 60fps target

**Memory Profile** — ⛔ claimed: auto-cleanup 1.5s, pooled particles, ~50MB peak for 20 simultaneous effects

**Optimization Techniques**:
1. Object pooling for damage numbers and particles
2. Efficient DOM updates using Html from @react-three/drei
3. Minimal state updates in useFrame hooks
4. Proper cleanup on component unmount

#### A.7 Architecture Diagram

```
CombatScreen3D (2,875 lines, coverage 41.46%)
│
├── State Management
│   ├── useActionFeedback() hook (state management)
│   ├── useDamageNumbers() hook (number tracking)
│   └── useComboTracker() hook (combo state)
│
├── 3D Components
│   ├── HitEffects3D (3D particle effects)
│   │   ├── Particle systems for each effect type
│   │   └── Proper disposal and cleanup
│   └── Character meshes with hit detection
│
├── Html Overlays
│   ├── DamageNumbers (Html overlay, color-coded)
│   │   ├── Position tracking (follows 3D objects)
│   │   └── Color mapping (Cyan/Gold/Red)
│   ├── ActionFeedback (Html overlay, text indicators)
│   │   ├── Bilingual text (Korean | English)
│   │   └── Fade-out animations
│   ├── ComboCounter (Html overlay, milestone display)
│   │   ├── Tiered display (2, 5, 10, 20+ hits)
│   │   └── Celebration animations
│   └── TechniqueName (Html overlay, bilingual)
│       ├── Korean technique name
│       └── English translation
│
└── Event System
    ├── Damage events → DamageNumbers + HitEffects3D
    ├── Combat actions → ActionFeedback
    ├── Hit sequences → ComboCounter
    └── Technique execution → TechniqueName
    ⚠️ all events fire at input time (P0-3) — not on animation contact frames
```

**End of Appendix A**

---

### Appendix C: Technical Debt Inventory (Complete)

#### Non-Test TODO Comments (16 measured)
| Location | TODO | Impact |
|----------|------|--------|
| `CombatScreen3D.tsx:1849` | `combosExecuted` wiring | Adaptive difficulty always 0 |
| `CombatScreen3D.tsx:1851` | `avgReactionTimeMs: 600` placeholder | Static difficulty |
| `CombatScreen3D.tsx:1852` | `techniqueSwitchRate: 0.05` placeholder | Static difficulty |
| `CombatScreen3D.tsx:1853` | `hitRate: 0.5` placeholder | Static difficulty |
| `useCombatActions.ts:657` | `handleTechniqueExecute` | Dead handler w/ pixel-era bug |
| `AudioAssetRegistry.ts` (×2) | Sound-effect name fixes | SFX naming debt |
| `VitalPointsData.ts:701` | Missing vital points documentation | Docs drift |
| 8 more across `src/systems`/`src/data` | minor items | Low |

#### Missing Features
1. **EndScreen**: ✅ done
2. **Mobile Performance**: ⛔ unverified (55fps target)
3. **Grappling Indicator**: not rendered
4. **Mental Cultivation Mode**: absent
5. **Gamepad Support**: absent
6. **Training Progression**: absent

#### Refactoring Needs (priority order)
1. 🔴 CombatScreen3D decomposition (2,875 → <1,200/module)
2. 🔴 Dead-code removal/wiring (6 items in dead-code audit)
3. 🔴 Lockfile repair (`npm ci`)
4. 🟡 Bundle route-splitting (2.68 MB → ≤180 kB gzip)
5. 🟡 Key-binding single source of truth
6. 🟢 i18n extraction; procedural effects

---

*Document maintained under [Hack23 ISMS-PUBLIC Secure Development Policy](https://github.com/Hack23/ISMS-PUBLIC/blob/main/Secure_Development_Policy.md) quality assurance standards. All ratings are backed by executed commands or explicitly marked ⛔ Unverified.*
