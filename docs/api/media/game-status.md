# 🎮 Black Trigram (흑괘) – Comprehensive Game Status Report

**🔐 ISMS Alignment:** This document follows Hack23 ISMS Secure Development Policy quality assurance and reporting requirements.

**Analysis Date**: December 22, 2026 (all ratings, metrics, coverage percentages, biomechanics measurements, line counts, and test counts in this report describe the **current codebase state** and were measured locally on December 22, 2026 unless explicitly marked ⛔ unverified).

**How to read this report**:
- Every ratings table has **one `Rating` column**. Scores are stated on a `0–10` scale and reflect the code as it exists today — scores are not split into before/after side-by-side columns.
- Coverage percentages are **real measured V8 coverage** from `vitest run --coverage` executed on this codebase (`build/coverage/coverage-summary.json`), not historical estimates.
- Browser-dependent qualities (live WebGL frame rate, motion feel during real play, sound mix in a browser audio device) are explicitly labelled **⛔ Unverified locally** rather than scored on assumption; where a `Performance` score is given, it is justified from measurable build/bundle evidence and explained in the text.

---

## 🧭 Table of Contents

- [📋 Quick Reference Dashboard](#-quick-reference-dashboard)
- [📊 Executive Summary](#-executive-summary)
- [🩸 Combat Realism Systems Status](#-combat-realism-systems-status)
- [🎯 Game-Design Compliance Matrix](#-game-design-compliance-matrix)
- [🔬 Detailed System Analysis](#-detailed-system-analysis)
- [🦴 Skeletal Animation System – 6/10](#-skeletal-animation-system--610)
- [🤖 AI System – 5.5/10](#-ai-system--5510)
- [🎵 Audio System – 7.5/10](#-audio-system--7510)
- [🎮 Control System – 6/10](#-control-system--610)
- [🧪 Testing & Quality Metrics](#-testing--quality-metrics)
- [🏗 Technical Architecture – 6.5/10](#-technical-architecture--6510)
- [📂 File Structure Analysis](#-file-structure-analysis)
- [⚡ Performance Metrics & Benchmarks](#-performance-metrics--benchmarks)
- [🔧 Technical Debt & Outstanding Work (Q1 2026)](#-technical-debt--outstanding-work-q1-2026)
- [📐 Measurement Methodology & Verification Boundaries](#-measurement-methodology--verification-boundaries)
- [✅ Conclusion](#-conclusion)

---

## 📋 Quick Reference Dashboard

> **Reading this dashboard**: the single `Rating` column is the current quality score for each category (explained in the linked detail sections below). Key metrics were measured December 22, 2026 on the current source tree.

| Category | Rating | Status | Key Metrics (measured Dec 22, 2026) |
|----------|--------|--------|--------------------------------------|
| **Overall Implementation** | 6/10 | 🟡 Improved prototype — not production-ready | Three major combat-loop barriers resolved in code and unit-tested: hit-timing coverage (`193` combat `AnimationType` clips timed — all except the `14` non-combat locomotion/stance types among `207` registered `AnimationType`s — and `66/66` KT techniques landable by timing), AI engagement dead-zone eliminated in 8-stance sims against real `CombatSystem`, and peak-time strike resolution in player/AI handlers. Held below production-ready by cosmetic blocking (`isBlocked: false` at all non-grapple return sites in `CombatSystem.ts`), limb-exposure counter context never populated (`counterOpportunity` absent from `useAICombat` `buildCombatContext`), no hit-stop, in-place clips with no authored root-motion travel, low-FPS clock drift risks, fragmented keyboard handlers, screen test coverage well below target, and ⛔ unverified live browser feel/FPS |
| **Combat System (Backend)** | 7/10 | 🟢 Solid math/anatomy core; blocking still cosmetic | `CombatSystem.ts` (1,585 lines): `resolveAttack` applies pain (`painSystem.applyPain` `:798`), consciousness damage (`:821`), balance disruption (`:853`), and breathing disruption (`:866, :880`) on hit; routes `type === CombatAttackType.GRAPPLE` techniques into `handleGrappleTechnique` (`:388` → `GrappleSystem.attemptGrapple`); returns `isBlocked: false` on strike paths; `src/systems` line coverage 90.42% (measured) |
| **Hit ↔ Animation Integration** | 6.5/10 | 🟡 Wired & unit-tested (browser feel ⛔ unverified) | `resolveAttack` + `addHitEffect` + bone-impact sound scheduled once per handler call via `scheduleStrikeAtPeak` at `hitWindow.peakTime` in `handleAttack` (`JAB` default), `handleAIAttack` (`JAB` default), and `handleAITechnique` (`SPINNING_HOOK` default); `66/66` KT and `82/82` UI technique IDs play own `name === id` clips (`CANONICAL_TECHNIQUE_ID_ANIMATIONS`, 87 clips) whose impact keyframe (`keyframes[2]`) equals the handler `peakTime`; `playbackKey` incremented on every player and AI strike so repeated attacks restart cleanly |
| **CombatScreen3D (UI)** | 5/10 | 🟠 Monolithic container, canonical attack playback wired | 2,917 lines (`CombatScreen3D.tsx`); passes canonical `attackAnimation` (`techClip.name`) + `playbackKey` to `Player3DWithTransitions` for player Q/technique/Space strikes and AI `attack`/`counter`/`technique`/`combo`; file coverage **54.27%** / branches **42.82%** on `CombatScreen3D.tsx` (measured Dec 22) |
| **Control System** | 6/10 | 🟡 Functional, but fragmented across parallel listeners | 3–4 simultaneous `window` `keydown` paths in `CombatScreen3D` (`usePlayerMovement`, `useKeyboardControls`/`ControlMapper`, `useTechniqueSelection`, plus screen-local listeners); `WASD` position movement works via `usePlayerMovement` and mobile D-pad synthetic `w/a/s/d` events; real conflicts verified in code (Space double-handling can schedule two strikes before React state commits `isExecutingTechnique`, `F` is both technique slot 6 and stance-side-switch, `1–8` emits duplicate stance-change messages/VFX, `M` pause binding has no `onAction` case) |
| **Vital Points** | 9/10 | ✅ Verified data & strike-targeting path | 70/70 vital points (`getTotalVitalPointsCount()` = 70, `VitalPointsData.ts` 1,782 lines, meridian mapping (`MeridianVitalPointMapping.ts`)); AI handlers pass `targetVitalPoint` into `CombatSystem.resolveAttack`; `V` toggles vital-point markers on both fighters (`CombatScreen3D.tsx:382`, `VitalPointMarkers3D` rendered at `:2496+`); now `66/66` KT techniques have hit windows so techniques can reach `peakTime` resolution |
| **Body Part Health** | 8/10 | 🟢 Wired into injuries & limping | 8 independent body regions (`BodyPart` enum: head, neck, upper/lower torso, left/right arm, left/right leg — `src/systems/bodypart/types.ts:47`); `bodyPartHealth` feeds `injuryMovementModifier.calculateMovementSpeed` in `CombatScreen3D` (`:2221`) driving `isLimping`/`isSevereLimp` movement UI and injury-based speed reduction |
| **Enhanced Anatomy** | 7/10 | 🟡 Implemented, live perf claim unverified | Polygon/zone vital-point geometry (`VitalPointSystem`), meridian data, and hit-position targeting exist; claims such as `<0.01ms` zone lookup remain ⛔ unverified |
| **Skeletal Animation** | 6/10 | 🟡 Canonical IK combat base & timed peaks, not complete | `482` `ALL_ANIMATIONS` entries, `207` `ANIMATION_REGISTRY` entries (`193` combat AT clips + `14` non-combat `NON_COMBAT_ANIMATION_TYPES`), `99` `ANIMATION_ID_REGISTRY` entries; 28-bone humanoid rig (`createHumanoidRig().bones.size = 28`), 7 hand poses, two-bone arm/leg IK in `SkeletonRig.ts`; all 280 canonical combat clips (`193` AT + `87` tech-ID) grounded in FK with costume soles (`[-0.03, 0.01]` m range on 5 archetypes — measured max/min below); stance walks fixed to half-strides stitching smoothly under `loopWalk`; still limited by 10 family templates (not 280 bespoke choreographies), no authored root motion, zero-Euler recovery final keyframes, cosmetic block |
| **Visual Feedback** | 7.5/10 | 🟢 Rendered; now fires at hit peak | `DamageNumbers`, `HitEffects3D`, `CombatParticleEffects3D`, `ComboCounter`, and action feedback rendered in `CombatScreen3D`; `addHitEffect` and `resolveAttack` now run together inside the `peakTime` timer instead of on input press; impact audio uses defender hit position (`calculateHitPosition`) and latest health. Held at `7.5` by `addHitEffect` spawning bursts at the striker's ground position (`positions[0]` for P1, `positions[1]` for AI) rather than contact offset on defender, plus, `handleAITechnique` emitting `CRITICAL_HIT` effect on non-critical hits, and ⛔ unverified live feel |
| **Audio System** | 7.5/10 | 🟢 Mature audio layer | `src/audio` line coverage **88.09%** / branches **75.83%** (measured today; `AudioManager.ts` **79%** lines); bone-impact sound wired on landed hits in all three combat handlers (`handleAttack`, `handleAIAttack`, `handleAITechnique`), AI sound calls fixed to pass `latestTargetPlayer.health - result.damage` instead of `validPlayers[0].health` (which also had stale closure health before peak timers) |
| **Player Archetypes** | 8/10 | 🟢 Complete archetype data; AI archetype fixes | 5/5 archetypes with lore, physical dimensions (`getArchetypePhysicalAttributes` driving `createScaledHumanoidRig`), stats and special abilities (`PLAYER_ARCHETYPES_DATA`); 21 archetype-specific `TechniqueId`s have their own canonical tech-ID clips (part of the 87); AI archetype reach/dead-zone behaviour improved (see AI section); Hacker still has a scripted 10s observation phase that limits early pressure |
| **Trigram Stances** | 8.5/10 | 🟢 Complete data; all basics timed & landable | 8/8 stances (`GEON, TAE, LI, JIN, SON, GAM, GAN, GON`); stance guard idles loop (`stance_<stance>.loop === true` pinned in tests); 8 stance walks (`walk_<stance>`, `type: "movement"`) now authored as single half-strides for smooth mirror stitching; `66/66` KT techniques have timing and exact peak keyframes |
| **AI System** | 5.5/10 | 🟡 Engagement fixed in sims; limb-exposure counters unwired in live context | `useAICombat` (1,801 lines) + `DecisionTree` (2,537 lines) + `PhysicalReachCalculator` (540 lines): AI closes from dead-zone starts (`1.45–1.6m`) in all 8 stances, lands ≥5 real `CombatSystem` hits and ≥8 strikes in 15s with **0 `idle` ticks** and **min separation ≥0.6m** (sim assertions); Jeongbo in GAN at 1.5m lands ≥10 hits in 20s (was 0 hits / 81 idle ticks on the pre-fix code); `moveAIPlayer` now keeps ≥0.65m separation against walls/corners via 32-point ring search; `computeRetreatTarget` gives a safe away-point fallback; `isHackerObserving` checks `adjustedPersonality.archetype`. Still held back by never-set `counterOpportunity`, Hacker 10s observation window, and no browser-verified tactics feel |
| **Test Coverage** | 7/10 | 🟡 Strong logic coverage, weak screen coverage | `vitest run --coverage` today: **457** test files executed (457 passed, 0 failed), **11,879 passed / 0 failed / 22 skipped** (exit 0); overall line coverage **74.65%** / branch coverage **67.68%** (`src/systems` **90.42%** lines vs `CombatScreen3D.tsx` **54.27%** lines — screen container coverage lags far below the ISMS policy target of 80% overall lines / 70% branches) |
| **Performance** | 3/10 | ⚠️ Bundle heavily over budget; live FPS ⛔ unverified | Production build (`npm run build`) succeeds with **one un-split JS chunk** (`2,719.42` kB raw / `701.37` KB gzip) vs `budget.json` `script` budget of `180` KB (**3.90×** gzip budget, **15.11×** raw) and `total` budget `500` KB; Vite/rolldown prints the `chunks larger than 1500 kB` warning; stylesheet (`25,377` bytes ≈ `24.78` KiB) is inside its 50 KB budget; live 60 FPS / mobile FPS **⛔ not measured in a real browser** |

### Combat Realism Systems Progress

13 combat realism subsystems exist in `src/systems` and `src/components`. "Implemented" here means implemented **and wired into the live combat loop** — not just unit-tested classes. Measured line coverage values are from today's `vitest run --coverage`.

| Subsystem | Live-Wired? | Integration Level | Verified Evidence / Live Gap |
|-------------|:------------:|-------------------|------------------------------|
| Body Part Health (신천부위) | ✅ Yes | Wired into movement & HUD | 8 `BodyPart` enum regions; `bodyPartHealth` affects movement speed & limping indicators in `CombatScreen3D` |
| Vital Point Targeting (혈도/경혈) | ✅ Yes | Data 100%, targeting & overlay wired | 70/70 vital points; AI passes `targetVitalPoint` into `resolveAttack`; `V` vital-point overlay rendered on both fighters |
| Enhanced Anatomical Zones | ✅ Yes | Wired into targeting math | `VitalPointSystem` polygon/zone geometry in `src/systems` — latency claim (`<0.01ms`) unverified |
| Visual Feedback (`DamageNumbers` / `HitEffects3D` / `ActionFeedback`) | ✅ Yes | Wired & timed at peak | Components rendered in `CombatScreen3D`; `addHitEffect` now fires inside `peakTime` timer with `resolveAttack` |
| Pain Response (통증 반응) | ✅ Yes | Wired into `resolveAttack` & recovery | `CombatSystem` instantiates `PainResponseSystem` (`:85`) and calls `painSystem.applyPain` (`:798`), `shouldTriggerStun` (`:812`), `applyEffects` (`:844`) inside `resolveAttack`, and `applyDissipation` (`:1015`) |
| Consciousness Levels (의식) | ✅ Yes | Wired into KO/incapacitation | `ConsciousnessSystem` instantiated (`:86`); `applyDamage` (`:821`), `isAtIncapacitationThreshold` (`:832`), `applyEffects` (`:848`), `applyRecovery` (`:1019`) in `CombatSystem` |
| Balance & Vulnerability (균형) | ✅ Yes | Wired into hits & recovery | `BalanceSystem` (`:87`); `disruptBalance` on hit (`:853`) and `applyRecovery` (`:1026`); recovery/roll UI buttons use `balanceSystem` |
| Trauma Visualization | 🟡 Partially | Partial — `bloodLoss` hardcoded | Injury visuals and HUD components exist, **but** `CombatScreen3D.tsx:2759` passes `bloodLoss={0}` with a `FIXME` (blood loss not on `PlayerState`), so the blood-loss bar does not track live damage |
| Combat Readiness HUD | 🟡 Mostly | Core HUD wired; stats placeholders | Stamina/ki/pain/consciousness HUDs present; several match stat fields passed to EndScreen (`combosExecuted`, `perfectBlockCount`, `vitalPointsHit`, `effectiveStanceChanges` = `0`, `avgReactionTimeMs` = `600` at `CombatScreen3D.tsx:1914–1918`) are hardcoded Phase-2 placeholders |
| Breathing Disruption (호흡 장애) | ✅ Yes | Wired into `resolveAttack` | `applyBreathingDisruptionFromVitalPoint` (`CombatSystem.ts:866`), `applyBreathingDisruptionFromTorsoDamage` (`:880`), `updateBreathingDisruption` (`:1308`) inside `CombatSystem` |
| Injury-Based Movement (부상 이동) | ✅ Yes | Wired into speed & limping UI | `injuryMovementModifier.calculateMovementSpeed` called with `bodyPartHealth` and `pain` (`CombatScreen3D.tsx:2218+`) and `legInjuryFactor` passed to `usePlayerMovement` |
| Bone Impact Audio (골절/타격음) | ✅ Yes | Wired on landed hits at peak | `combatAudio?.playBoneImpactSound(...)` on landed hits in `handleAttack`, `handleAIAttack`, `handleAITechnique` (fires inside `peakTime` timer — synced with actual damage) |
| Grappling (잡기/레슬링) | 🟡 Partially wired | Backend wired; limited UI entry | `CombatSystem.resolveAttack` branches on `technique.type === CombatAttackType.GRAPPLE` (`CombatSystem.ts:387–388`) into `handleGrappleTechnique` → `grappleSystem.attemptGrapple` (`:565`, deals `0.3×damage` initial impact on success and sets grapple control); UI has `GrapplingIndicator3D` (`maxGripStrength` hardcoded `100` TODO at `:367`); few KT techniques use `type: GRAPPLE` |
| Limb Exposure / Counters (노출 부위 반격) | ❌ No (unwired in live game) | Library only (0% live wiring) | `DecisionTree` reads `context.counterOpportunity` (`DecisionTree.ts:773`) and `AICounterAttackIntegration.ts` imports `LimbExposureSystem`, but **`useAICombat` never sets `counterOpportunity`** in `buildCombatContext` and **`AICounterAttackIntegration.ts` is imported only by its test (`LimbExposureIntegration.test.ts`)** — so the counter branch never fires in play |
| Slow-motion Impact (`SlowMotionController`) | ❌ No (not referenced in runtime) | Library only (0% wired) | `SlowMotionController.ts` (292 lines) is referenced by **zero** non-test files outside itself (not even barrel-re-exported in `src/systems/combat/index.ts`) — so hit-stop/slow-mo is completely absent |

### Performance & Budget Snapshot

| Metric | Target (source) | Measured (Dec 22, 2026) | Status |
|--------|-----------------|----------------|--------|
| Overall line coverage | 80% (`vitest.config.ts` ISMS comment; 75% cited for new/changed files) | 74.65% lines | 🟡 Below 80% target (`74.65%` measured) |
| Overall branch coverage | 70% (`vitest.config.ts` ISMS comment) | 67.68% branches | 🟡 Below 70% target (`67.68%` measured) |
| Passing unit tests | 100% pass rate | 11,879 passed, 0 failed (22 skipped) | ✅ Pass (100% pass rate) |
| Script size budget | `180` KB (`budget.json`) | 2,719.42 kB raw (`701.37` KB gzip, single chunk) | 🔴 Over budget (no code-splitting) |
| Stylesheet budget | `50` KB (`budget.json`) | ≈24.78 KiB (25,377 bytes) | ✅ Within budget |
| Desktop / mobile frame rate | 60 FPS target | ⛔ Not measured in real WebGL browser session | ⛔ Unverified locally (unit tests run in jsdom) |

---

## 📊 Executive Summary

### Overall Status: 6/10 Improved Prototype — Not Production-Ready

Black Trigram is a Korean martial arts (Trigram/팔괘 기반) 3D fighting game built with **Three.js + `@react-three/fiber` + React + TypeScript**. All six game screens are 3D (`Three.js` migration complete — no legacy 2D canvas screen left in `CombatScreen`/`TrainingScreen`/`IntroScreen`/`PhilosophyScreen`/`EndScreen` flows). Its deepest strengths are **authentic martial arts data** (70 vital points, 8 Trigram stances, 66 Korean martial arts techniques, 5 archetypes, 7 Korean hand poses on a 28-bone rig), **mature combat realism math** (`CombatSystem` integrating pain, consciousness, balance, and breathing disruption in `resolveAttack`), and a **large animation asset/IK engine**.

This December 22, 2026 assessment scores the code **6/10 overall**: a genuinely functional prototype whose strike/animation timing and AI engagement contracts now work in simulation and unit tests, but which is **not yet a production-quality fighting game** because defensive blocking does not intercept damage, limb-exposure counter-attacks are not wired to live game context, hit VFX positions/critical labels have legacy glitches, hit-stop is absent, combat screens have low test coverage, control handling is split across overlapping keyboard listeners with real conflicts, and real-browser frame rate and combat feel have not been playtested and measured in this environment.

### What Is Verified Working Right Now (measured & tested today)

1. **Hit timing covers every combat animation type (`193/207`)**
   - `getAnimationHitTiming(at)` is defined for **193** `AnimationType` values.
   - The only **14** untimed `AnimationType`s are intentionally non-combat locomotion/stance types in `NON_COMBAT_ANIMATION_TYPES` (`walk`, `idle`, `stance`, `step_forward`, `step_back`, `sidestep`, `pivot`, `duck`, `lean`, `forward_dash`, `backward_retreat`, `side_step`, `recovery`, `idle_stance` — see `AnimationRegistry.test.ts` for the pinned exact set).
   - All `193` canonical combat AT clips in `ANIMATION_REGISTRY` (queried via `getAnimationByType(at)`) have `name === String(at)`, `loop === false`, 5 keyframes, `duration === lastKeyframe.time`, pass `validateRecoveryPhase`, and have impact keyframe `keyframes[2].time === hitWindow.peakTime` (measured `193/193` today).
2. **`66/66` KT techniques and `82/82` UI techniques land on peak**
   - Every one of the 66 Korean martial arts techniques (`KoreanTechniquesSystem.getAllTechniques()`) maps to an `animationType` with a defined hit window (`ktLandable` = `66/66`).
   - All **87** entries in `CANONICAL_TECHNIQUE_ID_ANIMATIONS` (66 KT technique IDs + 21 archetype `TechniqueId`s such as `musa_dragon_fist`) are dedicated 5-keyframe IK clips (`loop: false`, `name === id`) that are **distinct from the generic AT clip** (`getAnimationByType`) and resolve via `getAnimation(techClip.name)` to that very clip (verified `badReg: 0` for all 87).
   - Measured Dec 22 runtime alignment check: **82/82** distinct UI technique IDs (union of `getTechniquesForStanceAndArchetype` across all 8 stances and 5 archetypes) resolve to a tech-ID clip whose `keyframes[2].time` equals the `handleAttack` timer peak (`getAnimationHitTiming(mappedAnimationType).hitWindow.peakTime`), and **66/66** KT techniques' `getAnimation(t.id)` clip `keyframes[2].time` equals `getAnimationHitTiming(t.animationType).hitWindow.peakTime`.
   - Blend-in alignment: `useSkeletalAnimation` blends in over `blendDuration = min(0.09, duration * 0.3)` seconds (`MAX_BLEND_SECONDS = 0.09`). For **86 of 87** tech-ID clips, `peakTime` occurs after blend-in finishes (`alpha = 1.0` — full peak pose at damage time). Only `gam_flowing_block` (`block` AT, `peakTime` `0.05s`, window `0.03–0.08s`) blends at partial alpha (`~0.81`) at peak — still well inside its hit window.
3. **Damage resolves once per handler call at `peakTime`, never on button press**
   - `useCombatActions.ts`: `handleAttack`, `handleAIAttack`, and `handleAITechnique` use `scheduleStrikeAtPeak(peakTime, cb)` (`setTimeout` at `round(peakTime * 1000)` ms, tracked in `pendingStrikeTimeoutsRef`) and pass `{ animationType, currentTime: peakTime }` to `combatSystem.resolveAttack` — so `AnimationHitTiming.isWithinHitWindow`/`maxReachMultiplier` see exact peak time.
   - On hit, `addHitEffect`, bone-impact audio, `applyCombatResult`, injury creation, knockback, and ki/stamina deduction run inside that same peak callback — keeping VFX, audio, and damage on the same frame.
   - `useCombatActions.handleAttack` returns `boolean`: returns `false` (and does not deduct resources or schedule a strike) when already executing, round not started/ended, or `!canExecuteTechnique` (insufficient ki/stamina or stance mismatch via `KoreanTechniquesSystem.canExecuteTechnique`); `CombatScreen3D.onTechniqueExecute` only plays the visual/starts cooldown if `handleAttack(technique)` returns `true` (prevents fake animations on rejected techniques).
4. **AI closes the distance and lands real hits in all 8 stances**
   - Simulated against real `CombatSystem` in `useAICombat.test.ts` (all assertions passing today):
     - From 8 stance-specific dead-zone starting distances (`1.45m` in Geon/Tae/Li/Son/Gam/Gon, `1.6m` in Jin, `1.5m` in Gan), over 15s simulated time: **0 `idle` actions on AI decision ticks**, **≥8 `attack`/`technique` actions**, **≥5 real `CombatSystem` hits landed**, and **minimum distance between AI and human ≥0.6m** (never walks onto opponent center). Every strike's `techStance` equals `aiStanceAtExec` (`selectedTechnique` validated against current stance).
     - Exact former Jeongbo Yowon `GAN` dead-zone scenario (start `1.5m`, 20s): `hitsLanded ≥ 10` and `0` idle ticks (passing regression test for the previously stuck `GAN` opening).
     - Hacker `HACKER_OBSERVATION_DURATION_MS = 10000` (10s) observation phase: circles on a safe ring (`minObsDist ≥ 1.1m`, path length `> 0.8m`), does not walk onto opponent, then engages after observation (`≥3` post-window offensive actions, `≥2` hits landed in test horizon).
5. **Wired & verified by today's added review regression tests**
   - `StanceLocomotionAnimations.ts` walks rewritten from overlapping full-stride cycles (which teleported feet **14.23 cm** in 10 ms at the `loopWalk` mirror seam in `walk_geon` before the fix) to clean **single half-strides** (`loop: false`, `type: "movement"`, 7 keyframes, durations `0.44–0.68s` per stance: li `0.44`, jin `0.47`, geon `0.50`, tae `0.54`, son `0.56`, gam `0.58`, gan `0.62`, gon `0.68` s — satisfying `li` shortest, `son > geon`, `gon > gan`, `gon` longest pins). New tests verify start/end opposite-foot positions mirror-match within `<2 cm` for the `loopWalk` stitch, stitched-cycle foot motion is `<3.5 cm/10 ms` across the entire cycle for all 8 walks, and the planted boot sole stays in `[-0.03, 0.02]` m on all 5 archetypes (checked via real `createFighterCostume` + `getBootSupportHeight` FK).
   - `moveAIPlayer` (`useCombatActions.ts`) now maintains `≥0.65m` separation from the human even when the human is pressed into a wall or corner: if direct movement comes closer than `0.65m`, it tests 32 ring points at `0.65m` inside arena bounds (`±worldWidthMeters/2`, `±worldDepthMeters/2`) and picks the candidate closest to the intended `targetPos`. New test verifies `5` wall/corner configurations keep `hypot >= 0.649` and stay inside arena bounds.
   - `useAICombat.ts`: RETREAT decisions lacking `decision.targetPosition` now compute a clean away-point (`computeRetreatTarget` — unit vector away from opponent scaled by `1.5m`, clamped `0.5m` inside arena edges, safe non-zero fallback direction if positions coincide). `DecisionTree.calculateRetreatPosition` normally supplies `targetPosition`, so this fixes a defensive fallback path; regression test verifies AI retreats away from human (`+y` when AI is at `y=1` above human at `y=0`) and increases distance by `>0.5m`.
   - Bone-impact sound HP correctness: `handleAIAttack` and `handleAITechnique` inside the delayed `peakTime` callback now pass `remainingHealth: latestTargetPlayer.health - result.damage` from `latestActionStateRef` (`latestTargetPlayer`) instead of stale `validPlayers[0].health` (closure captured before the delayed strike, which could misreport health or read wrong reference timing).
   - `isHackerObserving` checks `adjustedPersonality.archetype === PlayerArchetype.HACKER` (consistent with the personality object passed into the hook rather than a mismatched field).

### What Is Still Broken, Unwired, or Limited (honest remaining gaps)

1. **🔴 Blocking does not block damage (`isBlocked: false`)**: `CombatSystem.ts` hardcodes `isBlocked: false` in every normal strike return object (`:267, :284, :304, :353, :382, :413, :465, :1470, :1500`, and `partialResult.isBlocked ?? false` at `:1571` where `partialResult` never sets it). Pressing `Shift` or `B` plays the defend animation/HUD feedback, but strikes still resolve with full damage. Blocking is **cosmetic**.
2. **🔴 Limb-exposure counter-attacks (`P0-4`) are not wired into live games**: `DecisionTree` (`:773–882`) can evaluate `context.counterOpportunity` and produce `evaluateLimbExposureCounter` decisions, but `useAICombat`'s `buildCombatContext` never sets `counterOpportunity` (zero references to `counterOpportunity` in `useAICombat.ts`). `AICounterAttackIntegration.ts` (`LimbExposureSystem` consumer) is imported **only** by `LimbExposureIntegration.test.ts`, not by any runtime hook or screen.
3. **⏱️ Wall-clock timers vs frame-clamped visual clocks (low-FPS drift risk)**:
   - Damage timing uses `setTimeout(..., peakTime * 1000)` — real wall-clock time — and timers in `pendingStrikeTimeoutsRef` are cleaned on **unmount only**, not when `isPaused` becomes `true` or `roundEnded` fires. Pausing mid-windup (a `50–650 ms` window for the 87 tech clips, where `minPeak` is `50 ms` on `block` and most strike peaks are `150–650 ms`) does not cancel an already-scheduled strike timer.
   - Visual playback in `useSkeletalAnimation` advances `animTimeRef += min(delta, 1/30)` per frame and starts after React commits `session` (`useLayoutEffect` resetting `animTimeRef.current = 0`), whereas `setTimeout` starts synchronously on click/keydown. Below `30` FPS the visual clock advances slower than wall-clock time.
   - `AnimationStateMachine.update` (`AnimationStateMachine.ts:946–963`) increments `frameIndex` by **at most 1 per call (`if`, not `while`)**, driven by `AnimationUpdater` (`useFrame`, `safeDelta = min(delta, 1/30)`). `transitionToAttack(duration)` sets `ATTACK` frames to `round(duration * 60)` at `fps = 60`. At `60` FPS, `isExecutingTechnique` clears (via `player1AnimationEvents.onAnimationComplete`) after roughly `techClip.duration` seconds; at `30` FPS (`frameIndex` advancing at most 30 times/s), the `ATTACK` state and `isExecutingTechnique` input lock can last up to **~2×** `techClip.duration`, well past when the `loop: false` skeletal clip has already reached its end pose.
4. **🦴 Skeletal limitations**: 280 canonical combat clips (`193` AT + `87` tech-ID) are generated from **10 combat families** (`punch`, `elbow`, `kick`, `low_kick`, `knee`, `parry`, `block`, `grapple`, `throw`, `pressure` — `getCanonicalCombatFamily`), parameterized by style rather than 280 unique hand-crafted choreographies. Bones are **in-place** (no authored root-motion translation of body forward travel — movement/lunges come from gameplay code `useCombatAttackMovement` / `usePlayerMovement`). `validateRecoveryPhase` requires final keyframe rotations `<0.01` rad (zero Euler = bind/neutral pose), so canonical clips finish by blending from the zero-Euler recovery keyframe back to stance guard, which can look briefly stiff between strikes. Hit-stop / impact slow-motion is absent (`SlowMotionController` completely unused).
5. **🎮 Keyboard input conflicts (pre-existing on the input architecture, still present today)**:
   - Three overlapping `window` `keydown` listeners act on combat keys simultaneously and mostly ignore `e.defaultPrevented` (`useTechniqueSelection` checks it and is registered first; `useKeyboardControls` and `CombatScreen3D`'s `handleCombatInput` do **not**):
     - **`Space`** maps to `attack` in `ControlMapper` (`DEFAULT_BINDINGS.attack = " "`), handled by `useKeyboardControls` → `onAction("attack")` → `techniqueSelection.executeTechnique()` → `onTechniqueExecute` → `handleAttack(tech)`; **and** in `CombatScreen3D`'s own `handleCombatInput` (`:2184`), `Space` also calls `handleAttackWithFeedback()` → `handleAttack()` (no-arg default KT technique). Because `setExecutingTechnique(true)` is batched by React until after the native event finishes, both calls in the same tick can see `combatState.isExecutingTechnique === false` and schedule **two peak-timed `resolveAttack` strikes** (with different technique sets — `useTechniqueSelection` uses UI `getTechniquesForStanceAndArchetype`, `handleAttack` default uses `KoreanTechniquesSystem.getAllAvailableTechniques`). The direct `handleAttack` path also bypasses `useTechniqueSelection` cooldowns (`cooldown` tracked only in `useTechniqueSelection.validateTechnique`).
     - **`F` conflict**: `useTechniqueSelection`'s hardcoded hotkeys `["Q","E","R","T","Y","F","G","Z","X","C"]` put `F` at technique index **5**, while `CombatScreen3D` (`:2195`) maps `F` to `handleStanceSideSwitch(0)` (and `ControlMapper` maps `H` to stance side switch). Pressing `F` while standing can execute technique 6 **and** switch stance side on the same press.
     - **`1–8` duplicate stance effects**: `useKeyboardControls` handles stance keys via `onStanceChange` (`handleStanceChangeWithAnimation`, which calls `handleStanceSwitch` + stance change audio + `transitionToStanceChange` and itself plays SFX), and then `CS3D` `handleCombatInput` calls `handleStanceSwitch` a second time — duplicating the `자세 변경` combat message, `STATUS_EFFECT` VFX, and stance change sounds.
     - **`Shift` vs `B` and `M`**: `Shift` blocks only via `CS3D`'s direct listener while `ControlMapper` `block` is `"b"` (`B` via `useKeyboardControls`); `M` is in `DEFAULT_BINDINGS.pause` (`["escape", "m"]`), so `useKeyboardControls` emits `onAction("pause")`, **but** CS3D's `onAction` `switch` (`CS3D:1605`–`1657`) has no `case "pause"` — so `M` does not pause (only `Escape` pauses, via CS3D's `handleCombatInput`).
     - **`useTechniqueSelection.enabled`** (`CS3D:1346`) omits `!combatState.isExecutingTechnique` and `!showPauseMenu` (it checks `!isPaused`), unlike `useKeyboardControls.enabled` which includes all three; it also ignores grounded state (`isGrounded`), so technique hotkeys like `R` can overlap grounded recovery inputs when `handleAttack` allows them (rejected later by `isExecutingTechnique` or stance check only after some side effects).
6. **📊 Coverage & packaging gaps**: `CombatScreen3D.tsx` line coverage is **54.27%** (`Combat screen` directory **50.14%** lines) — far below the 75–80% ISMS policy figures, so large parts of the UI container (including keyboard handlers and end-of-match integration) are only smoke-tested; many smoke tests trigger React warnings (e.g. non-boolean attribute `transparent` warning visible in test logs). Production bundle is a single `>2.7 MB` minified JS chunk (`~701.37` KB gzip) exceeding `budget.json`'s `180` KB script budget by `~3.90×` gzipped.
7. **🌐 Documentation drift in other repo docs**: several root documents (`README.md`, `SWOT.md`, `ROADMAP.md`) still advertise `9.4/10 Production-Ready`, `51` techniques, or `518` tests — inconsistent with current measured values in this report (`6/10` overall rating, `66` KT techniques / `82` distinct UI technique IDs / `87` own-name tech-ID clips, `11,879` passing unit tests). Those README/SWOT figures were left untouched by this review and remain stale — tracked as documentation drift in [Technical Debt](#-technical-debt--outstanding-work-q1-2026).

---

## 🩸 Combat Realism Systems Status

### Overview

Black Trigram's **combat realism systems** model martial arts consequences — anatomical injury, pain/shock, consciousness loss, balance disruption, breathing difficulty, and bone-impact sound — rather than simple hit-point depletion. Their logic in `src/systems` is generally strong and well covered by unit tests (`src/systems` line coverage today: **90.42%**, branch coverage **83.57%**). The real differentiator between a "complete" realism system and a game feature is **wiring**: whether the live loop (`useCombatActions` → `CombatSystem.resolveAttack` → `onPlayerUpdate`) feeds player states and UI.

The wiring audit below was done directly against current imports and call sites (not just file existence).

### System Implementation Matrix

| Realism System | Runtime Wired? | Live Integration Point | Rating | Notes |
|----------------|---------------:|------------------------|--------:|-------|
| Body Part Health | ✅ Yes | `bodyPartHealth` → `injuryMovementModifier.calculateMovementSpeed` (`CombatScreen3D.tsx:2221`), `legInjuryFactor` in `usePlayerMovement` | 8/10 | 8 `BodyPart` keys (`HEAD, NECK, TORSO_UPPER, TORSO_LOWER, ARM_LEFT, ARM_RIGHT, LEG_LEFT, LEG_RIGHT` in `src/systems/bodypart/types.ts:47–64`), each 0–100 HP |
| Vital Point Targeting | ✅ Yes | `targetVitalPoint` param on `resolveAttack` (`useCombatActions` AI handlers + technique metadata) | 9/10 | 70 vital points, meridian mapping (`VITAL_POINT_MERIDIAN_MAP` in `MeridianVitalPointMapping.ts`); `V` overlay works |
| Enhanced Anatomical Zones | ✅ Yes | `VitalPointSystem` geometry/zone math | 7/10 | Solid data geometry; latency benchmark unmeasured |
| Pain Response | ✅ Yes | `this.painSystem.applyPain` (`CombatSystem.ts:798`) + `shouldTriggerStun` + `applyEffects` | 9/10 | `PainResponseSystem.ts` (549 lines), fresh subsystem coverage 100% lines |
| Consciousness Levels | ✅ Yes | `this.consciousnessSystem.applyDamage` (`:821`), `isAtIncapacitationThreshold` (`:832`), `applyEffects` (`:848`) | 9/10 | Integrated into combat KO/incapacitation logic |
| Balance & Vulnerability | ✅ Yes | `this.balanceSystem.disruptBalance` (`:853`) and recovery (`:1026`); `combatSystem.getBalanceSystem()` consumed by `CombatScreen3D` for roll/quick recovery options | 8/10 | Supports `recovery_roll`, `recovery_quick`, `recovery_defensive` actions in `useKeyboardControls` |
| Breathing Disruption | ✅ Yes | `applyBreathingDisruptionFromVitalPoint` (`:866`), `applyBreathingDisruptionFromTorsoDamage` (`:880`), `updateBreathingDisruption` (`:1308`) | 8/10 | Triggered by thoracic/neck vital point and torso damage |
| Bone Impact Audio | ✅ Yes | `playBoneImpactSound` inside `peakTime` callbacks in all 3 strike handlers | 8/10 | Audio triggered only on `result.hit === true`; `remainingHealth` bug fixed on AI handlers; note `AudioContext` needs browser interaction in live play |
| Visual Feedback (3D) | ✅ Yes | `<HitEffects3D>` (`CS3D:2478`), `<DamageNumbers>` (`:2548`), `<CombatParticleEffects3D>` (`:2485`) | 7.5/10 | Now timed at `peakTime`; position/critical-VFX quirks detailed below |
| Injury-Based Movement | ✅ Yes | `injuryMovementModifier` + `usePlayerMovement` `legInjuryFactor` | 8/10 | Limping UI badge (`isLimping`, `isSevereLimp` Korean/English labels) rendered in HUD |
| Grappling | 🟡 Partially | `CombatSystem.resolveAttack` `GRAPPLE` branch (`:387–388`) → `handleGrappleTechnique` (`:551`) → `attemptGrapple` (`:565`); `getBalanceSystem` exposed | 6.5/10 | Backend path works from `resolveAttack` when `technique.type === GRAPPLE`, but hook action APIs (`useCombatActions`/`useTrainingActions` calls to `combatSystem`) use `resolveAttack`/`applyCombatResult`/`processDefensiveAction` — no dedicated UI grapple/clinch control flow (`onAction` has no grapple action, only strikes on `Space`/`Q–C`), and `GrapplingIndicator3D` hardcodes `maxGripStrength = 100` |
| Trauma / Blood-Loss HUD | ⚠️ Partially | `<PlayerStateOverlayHtml>` rendered with live `pain`/`balanceState`/`consciousness`/`stamina` (`CS3D:2754`–`2761`) **but** `bloodLoss=0` (`CS3D:2759`) | 5/10 | Hardcoded `bloodLoss={0}` FIXME — blood loss never updates from damage |
| Limb Exposure / Counter Attacks | ❌ Unwired in live loop | `DecisionTree` has `evaluateLimbExposureCounter`, but `context.counterOpportunity` is never populated by `useAICombat` | 2/10 | Unit-tested library functions (`LimbExposureSystem`, `AICounterAttackIntegration`) with 0 live game callers |
| Hit-Stop / Slow-Mo Impact | ❌ None | None — `SlowMotionController` imported by no runtime file | 1/10 | Impact feedback relies on VFX, sound, and knockback only |

### Combat Realism Highlights (verified in source today)

- **Damage context at peak (`useCombatActions.ts`)**: `handleAttack` calls `combatSystem.resolveAttack(latestPlayers[0], latestPlayers[1], attackTechnique, undefined, { animationType, currentTime: peakTime })` inside `scheduleStrikeAtPeak` and uses `latestActionStateRef.current` positions and `validPlayers` so it reads current positions at strike time, not positions at key-press time. Then `applyCombatResult` updates players via `onPlayerUpdate`.
- **Defensive action hook**: `processDefensiveAction` is called on `CombatSystem` (1 call site in non-test source, from player defend handling — verified `git grep` today). It feeds defensive animations/messages, but strike resolution itself still reports `isBlocked: false`.
- **Injury body-region default & enums**: `createInjuryFromDamage` (`useCombatActions.ts:170`, called at `:625, :1105, :1308` inside `if (result.hit)`) sets `bodyRegion = BodyRegion.TORSO` at `:176` (`getBodyRegionPosition` at `:188`) for local `Injury` records passed to fighter overlays (`injuries={player1Injuries}`/`player2Injuries` at `CS3D:2461,2471`), while `CombatSystem.applyCombatResult` (`:1055–1063`) derives `bodyRegion` for `applyDamageToBodyParts` via `getBodyRegionFromTechnique` (`:1126–1210`) keyword heuristics. Note `BodyPart` (8 keys incl. `TORSO_UPPER`/`TORSO_LOWER`, `src/systems/bodypart/types.ts:47`) and `BodyRegion` (8 values incl. `TORSO`/`CORE`, `src/types/common.ts:1203`) are distinct enums.

### Combat Realism Roadmap (Remaining Work)

| Priority | Item | What Needs to Change | Files Involved |
|----------|------|----------------------|----------------|
| P0 | Make blocking real | Compute block/parry outcome inside `resolveAttack` when defender is in `DEFEND`/`BLOCK` state (or guard stamina angle), return `isBlocked: true` with reduced/zero HP damage and guard stamina cost | `src/systems/CombatSystem.ts`, `useCombatActions.ts`, `handleDefend` flow |
| P0 | Wire limb exposure → `counterOpportunity` | Track limb exposure from blocking/attacking states (integrate `LimbExposureSystem` into live combat state or `buildCombatContext`) and populate `context.counterOpportunity` in `useAICombat` so `DecisionTree.evaluateLimbExposureCounter` executes in real matches | `src/components/screens/combat/hooks/useAICombat.ts`, `src/systems/combat/LimbExposureSystem.ts`, `src/systems/combat/AICounterAttackIntegration.ts` |
| P1 | Remove `bloodLoss={0}` placeholder | Add `bloodLoss` to `PlayerState` (or derive from active hemorrhage injuries/body part health) and pass real value to trauma overlay; remove hardcoded match stats (`combosExecuted`, `perfectBlockCount`, etc.) | `CombatScreen3D.tsx` (`:1914–1918`, `:2759`), `types` |
| P1 | Add hit-stop / impact freeze & wire `SlowMotionController` | Brief `50–80 ms` frame-time freeze on heavy/vital hits, scaled on critical hits; integrate `SlowMotionController` with `useFrame` delta or state clock | `SlowMotionController.ts`, `CombatScreen3D.tsx`, `useSkeletalAnimation.ts` |
| P1 | Author a real grappling UI action path | Expose grapple/throw initiation from inputs (`useCombatActions`/`onAction` switch) so `GrappleSystem` control chains and escapes can be played deliberately | `useCombatActions.ts`, `CombatScreen3D.tsx`, `GrappleSystem.ts` |
## 🎯 Game-Design Compliance Matrix

How current screens and combat features match the game's martial-arts design goals (`game-design.md` / in-code systems). Line counts below are measured `wc -l` equivalents on current files (December 22, 2026); screen line coverage values are freshly measured from today's `vitest run --coverage`.

| Area | Design Intent | Current Implementation (measured) | Rating | Gap / Caveat |
|------|---------------|-----------------------------------|-------:|--------------|
| Combat Backend (`CombatSystem.ts`) | Anatomical combat with vital points, pain, consciousness, balance, injuries | 1,585 lines; `resolveAttack`, `applyCombatResult`, `processDefensiveAction`, `getBalanceSystem`, `getConsciousnessSystem` called from game code; `src/systems` coverage 90.42% lines | 7/10 | Blocking `isBlocked: false`; limb-exposure counter context unwired |
| Hit ↔ Animation Contract | Strike lands when the body part hits at maximum extension | Damage/VFX/audio scheduled at `hitWindow.peakTime`; `193` AT clips peak at `peakTime` in `getAnimationByType`, `87` tech-ID clips peak at their technique's mapped `animationType` peak (66/66 KT & 82/82 UI exact match) | 6.5/10 | `setTimeout` wall-clock vs frame-clamped visual clock drift below 30–60 FPS; no hit-stop; input-layer double-press paths |
| Intro Screen | Atmospheric 3D Korean temple intro & menu flow | `IntroScreen3D.tsx` 612 lines (`src/components/screens/intro/`), Three.js scene, menu transitions; screen dir line coverage 75.58% | 7.5/10 | Full flow verified mostly by render/interaction tests, not browser timing measurements |
| Combat Screen | Primary real-time 3D fight (`useCombatActions`, `useAICombat`, skeletal fighters) | `CombatScreen3D.tsx` 2,917 lines + hooks `useAICombat.ts` (1,801), `useCombatActions.ts` (1,511), `useCombatState.ts`, helpers (`AnimationUpdater` inside `<Canvas>`); `CombatScreen3D.tsx` line coverage 54.27% | 5/10 | Monolithic component, 3–4 overlapping `keydown` listeners (see Control section), low direct coverage of container branches |
| Training Screen | Practice techniques, combos, vital point targeting | `TrainingScreen3D.tsx` 1,073 lines (`src/components/screens/training/`); uses separate `src/components/screens/training/hooks/useTrainingActions.ts` and `TechniqueAnimationMapping`; screen line coverage 55.87% | 6.5/10 | Separate timing system from `CombatSystem.resolveAttack`: training timing uses `impactFrame = Math.round(Math.max(1, Math.round(duration * TARGET_ANIMATION_FPS)) * 0.4)` in `src/utils/attackPresentation.ts:8–10` with impact gated on `frame >= attack.impactFrame` (`useTrainingActions.ts:151`) rather than sharing `useCombatActions`'s `peakTime` `resolveAttack` path — verify techniques behave identically in Training vs Combat |
| Controls Screen | Interactive 3D tutorial teaching stances and moves | `ControlsScreen3D.tsx` 1,566 lines (`src/components/screens/controls/`); highest screen branch coverage (87.76% lines / 67.28% branches) | 8/10 | Displays control mappings — risk of drift given fragmented live combat bindings (`DEFAULT_BINDINGS` vs CS3D local shortcuts such as `Shift` vs `B`) |
| Philosophy Screen | Korean philosophy, Trigram meaning, martial arts culture | `PhilosophyScreen3D.tsx` 702 lines (`src/components/screens/philosophy/`); line coverage 78.32% | 8.5/10 | Content screen, well tested for rendering |
| End Screen | Match result, stats, rematch flow | `EndScreen3D.tsx` 448 lines (`src/components/screens/endscreen/`); 8 test files in the `endscreen` directory; line coverage 55.69% | 7/10 | Component itself fully implemented and tested, **but** `CombatScreen3D` passes hardcoded Phase-2 placeholder stats (`combosExecuted: 0`, `perfectBlockCount: 0`, `vitalPointsHit: 0`, `effectiveStanceChanges: 0`, `avgReactionTimeMs: 600` at `CS3D:1914–1918`) so several displayed end-of-match statistics do not reflect real play |
| Korean Martial Arts Authenticity | Authentic stances, Korean names, techniques, hand poses, philosophy | 8 stances with Hanja/Korean names, 66 KT techniques with `koreanName`/`name.korean`/`name.romanized`, 7 hand poses (`FIST`, `KNIFE_HAND`, `SPEAR_HAND`, `PALM_HEEL`, `GRAPPLING`, `OPEN`, `RELAXED`), 70 vital points with Korean names | 9/10 | Strong authenticity in data layer |
| Mental Cultivation Mode | Meditation / internal energy training mode | Not found as a playable mode in `CombatScreen3D` / screens | 0/10 | Not implemented (`ROADMAP.md` future phase) |
| Story / Lore Campaign Mode | Story campaign with narrative progression | Lore and philosophy data exist per archetype/stance; no story campaign progression mode screen | 1/10 | Not implemented |

---

## 🔬 Detailed System Analysis

### 1. Combat System Deep Dive – 7/10 — Strong Logic, Incomplete Defensive Contract

- **Files**: `src/systems/CombatSystem.ts` (1,585 lines), `src/components/screens/combat/hooks/useCombatActions.ts` (1,511 lines).
- **Measured coverage**: `CombatSystem.ts` **91.41%** lines / **87.37%** branches; `useCombatActions.ts` **88.97%** lines / **73.31%** branches.

**How a strike flows end to end (verified by reading code + fake-timer tests)**:

1. Player press (via `techniqueSelection.executeTechnique()` from `useTechniqueSelection` or `handleAttackWithFeedback` from `handleCombatInput`) calls `handleAttack(technique?)` in `useCombatActions`.
2. `handleAttack` guards `isExecutingTechnique || !roundStarted || roundEnded` and resolves a `KoreanTechnique` (`convertTechniqueToKorean` for UI `Technique` objects — resolves `mappedAnimationType` from explicit `animationType` → `koreanMatch.animationType` → `getAnimationTypeForTechnique(id)` → `ATTACK_ANIMATION_TO_MOVEMENT_TYPE` fallback, and `stance` from `koreanMatch?.stance ?? techExtras.stance ?? technique.requiredStance ?? currentStance`; or first available `KoreanTechnique` for current stance/archetype when no argument).
3. `KoreanTechniquesSystem.canExecuteTechnique(player, attackTechnique)` checks ki, stamina, and `currentStance === tech.stance`; on failure it posts `addCombatMessage("기력/체력 부족", "Insufficient Ki/Stamina")` (`useCombatActions.ts:543` and `:793`) and `handleAttack` returns `false`.
4. On accept: `setExecutingTechnique(true)`, `playAttackSound(intensity)`, compute `peakTime = getAnimationHitTiming(animationType ?? JAB).hitWindow.peakTime` (fallback `0.15`s), and `scheduleStrikeAtPeak(peakTime, cb)`.
5. Inside the `peakTime` callback: `combatSystem.resolveAttack(attacker, defender, attackTechnique, targetVitalPoint, { animationType, currentTime: peakTime })` runs once, producing one `resolveAttack` result. Hit effects, bone-impact sound, combo counter update (`2s` combo window), `applyCombatResult` state update (`onPlayerUpdate`), `onInjuryCreated`, and knockback displacement (`onPlayerPositionUpdate` with `arenaBounds` clamping + `isStunned` knockback timer) run inside this single callback.
6. AI handlers follow the same peak-time contract:
   - `handleAIAttack(technique?, targetVitalPoint?)`: `attackTechnique = technique ?? createAITechnique("basic", aiPlayer)` (`ai_basic_attack`, damage `15`, ki `5`, stamina `8`, `JAB` animationType, arm/punch `0.95` base extension). It does **not** reject for ki/stamina on its own (resource gating for basic AI attacks is driven by AI decision layer / `handleAITechnique` fallback); it schedules once at `attackTechnique.animationType ?? JAB` peak and on hit deducts `attackTechnique.kiCost` / `staminaCost` once from `latestAiPlayer` (`Math.max(0, ...)`).
   - `handleAITechnique(technique?, targetVitalPoint?)`: uses `technique ?? createAITechnique("special", aiPlayer)` (`ai_special_technique`, damage `25`, ki `10`, stamina `15`, `SPINNING_HOOK` animationType, leg/kick `1.1` base extension); if `aiPlayer.ki < kiCost || aiPlayer.stamina < staminaCost`, delegates to `handleAIAttack(undefined, targetVitalPoint)` (JAB basic strike — and `CombatScreen3D.executeAIActionCallback` mirrors this exact cost check to choose the JAB visual in that case!). Peak comes from `specialTechnique.animationType ?? SPINNING_HOOK` (`0.25s` fallback if untimed, though all used types are timed).

**Key strengths**:
- Separation of concerns in `CombatSystem` (`resolveAttack` pure result calculation, `applyCombatResult` applying state transitions and resources) is clean and consistent across player and AI.
- `latestActionStateRef.current` used inside `peakTime` timers so hits test current positions and current health at impact time rather than key-press time.
- Resource deduction happens **once** on resolution (verified by test `"AI handleAIAttack and handleAITechnique deduct exact technique ki/stamina once on hit and on miss"` in `useCombatActions.test.ts`), and `applyCombatResult` does not double-deduct costs.

**Remaining backend/integration issues**:
- `isBlocked: false` in every normal hit/miss return object — blocking never reduces/intercepts damage in `resolveAttack`.
- `handleTechniqueExecute` (`useCombatActions.ts:785`, returned at `:1503`) is **dead in gameplay** (`git grep` shows zero callers in non-test code outside `useCombatActions.ts`; only `useCombatActions.test.ts` calls it). It uses a legacy `distance < 150` pixel-style threshold (`:829`), triggers immediate effect at press with hardcoded `HitEffectType.CRITICAL_HIT` (pinned by old test `should add critical hit effect` at `useCombatActions.test.ts:406`), and an `800ms` `setTimeout` to clear `isExecutingTechnique`. It should be removed or clearly isolated from live code once its unit tests are retired/repointed.
- `handleAITechnique` emits `HitEffectType.CRITICAL_HIT` on any non-miss (`result.hit ? HitEffectType.CRITICAL_HIT : HitEffectType.MISS` at `useCombatActions.ts:1278`), unlike `handleAIAttack` which uses `getHitEffectType` (`result.isCritical ? CRITICAL_HIT : HIT`). Also `handleAITechnique` has `addHitEffect(..., result.hit ? 1.5 : 0.5)` intensity. Pre-existing behaviour from before this round's timing work, not corrected here — noted honestly.

---

### 2. Vital Point System – 9/10 — Verified Data & Wiring

- **File**: `src/systems/vitalpoint/VitalPointsData.ts` (1,782 lines) plus `KoreanAnatomy.ts`, `MeridianVitalPointMapping.ts`, `KoreanVitalPoints.ts` in `src/systems/vitalpoint/`.
- **Verified count**: `getTotalVitalPointsCount()` returns **70**.
- **Measured file coverage today**: `VitalPointsData.ts` line coverage **16.66%** (`1` of only `6` V8-tracked executable lines!). Why so few tracked lines? The entire 70-record `VITAL_POINTS_DATA` array spans lines `38–1744` as one declaration (counted as 1 V8 line unit, which *is* covered because `VitalPointSystem.ts`/`KoreanVitalPoints.ts` import it). The remaining tracked lines/functions belong to `getVitalPointsByRegion` and `getTotalVitalPointsCount` (`VitalPointsData.ts:1746–1780`), which Vitest suites do not call directly from this module (`0/4` functions, `0/2` branches). Vital-point targeting itself is tested through `VitalPointSystem.ts` and `CombatSystem`.
- **Integration**:
  - `useCombatActions` AI handlers (`handleAIAttack`, `handleAITechnique`) accept `targetVitalPoint` (`targetVitalPointId` selected by `useAICombat` technique/vital point selection) and pass it as the 4th argument to `combatSystem.resolveAttack(attacker, defender, technique, targetVitalPoint, animationContext)`.
  - Bone-impact audio receives `vitalPoint: result.isCritical` (player & basic AI) or `result.isCritical === true || !!targetVitalPoint` (`handleAITechnique`), marking vital-targeted hits.
  - In-game vital point overlay (`V` key, `CS3D:382` toggles `overlayVisible`) renders `<VitalPointMarkers3D>` on both Player 1 and Player 2 (`CS3D:2496+`) with region filter, severity filter, Korean search query, labels, and scale controls.

---

### 3. Trigram System – 8.5/10 — Strong Foundation, All KT Techniques Timed

- **8 Trigram stances** (`TrigramStance`): 건 (Geon), 태 (Tae), 리 (Li), 진 (Jin), 손 (Son), 감 (Gam), 간 (Gan), 곤 (Gon) — `Object.keys(TrigramStance).length === 8`.
- **Technique availability**: `KoreanTechniquesSystem.getAllTechniques()` returns **66** techniques across the stances. Each technique has Korean `koreanName` / `name.korean`, romanization, stance, type, reach configuration, damage/cost values, and `animationType`.
- **Measured technique timing readiness** (all measured with live registry on December 22):
  - `66/66` techniques have `getAnimationHitTiming(t.animationType)` defined and `isWithinHitWindow` true at `hitWindow.peakTime` (trivially true since `peakTime` is inside its own `[startTime, endTime]` window).
  - `66/66` techniques have a dedicated own-ID clip `CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(t.id)` (`name === t.id`, `loop: false`, 5 keyframes, duration `0.23–0.65` range typical) and `getAnimation(t.id)` resolves to that clip (`audit-v2.ts`: `techOk 87/87`, `distinctFromAT 87/87`).
  - `66/66` technique clips have `keyframes[2].time === getAnimationHitTiming(t.animationType).hitWindow.peakTime` (runtime probe measured `ktExact: 66`, `0` misses).
- **Stance idle & walk**:
  - `getAnimation("stance_<stance>")` loops (`stance_geon.loop === true` pinned in `StanceLocomotionAnimations.test.ts`).
  - `getAnimation("walk_<stance>")` returns stance walk (`walk_geon === GEON_WALK_ANIMATION`, `type: "movement"`), `loop: false` half-stride clips that `useSkeletalAnimation` wraps via `loopWalk(clip)` into a mirrored left/right full cycle (`cycle.loop === true`, pinned in `useSkeletalAnimation.test.ts`).
  - Stance-specific stance flavor: knee/leg/pressure stances have canonical variants grounded on all 5 archetypes; Korean walk names preserved (geometric walk names and Korean labels verified in `StanceLocomotionAnimations.test.ts`).

---

### 4. Player Archetypes – 8/10 — Complete Data & Physical Scaling

- **5 playable archetypes** (`PlayerArchetype` from `@/types/common` — 5 values measured):
  1. **무사 (Musa) – Traditional Warrior**: high defense (90), solid HP (120), balanced physical stats; favors orthodox strikes.
  2. **암살자 (Amsalja) – Shadow Assassin**: high speed (95), attack power (95), technique (90), lowest HP (80) and defense (60); long legs (`102 cm`) relative to 186 cm height.
  3. **해커 (Hacker) – Cyber Warrior**: highest Ki (130) and technique stat (95), lowest stamina (80) and arm reach (`73 cm`); AI has a 10-second observation phase at fight start (see AI section for why this both expresses its archetype and weakens opening pressure).
  4. **정보요원 (Jeongbo Yowon) – Intelligence Operative**: balanced HP (100), Ki (110), defense (85); former `GAN` stance engagement dead-zone fixed in AI sims (lands `≥10` hits in 20s from `1.5m` in `GAN`).
  5. **조직폭력배 (Jojik Pokryeokbae) – Organized Crime**: heaviest (`105 kg`) and tallest (`188 cm`), highest stamina (120), strong reach (`84 cm` arms, `100 cm` legs), lower technique stat (70).

### Archetype Balance Metrics

All values below are measured directly from `PLAYER_ARCHETYPES_DATA` (`src/systems/types.ts:484`) and `getArchetypePhysicalAttributes(archetype)` (`src/data/archetypePhysicalAttributes.ts`) — these are design constants, not simulated win rates (head-to-head win-rate matrix is **⛔ not measured**).

| Archetype (Korean / Code ID) | Base HP | Base Ki | Base Stamina | Attack Power | Defense | Speed | Technique | Height (cm) | Weight (kg) | Arm Length (cm) | Leg Length (cm) |
|------------------------------|--------:|--------:|-------------:|-------------:|--------:|------:|----------:|------------:|------------:|----------------:|----------------:|
| 무사 Musa (`musa`) | 120 | 100 | 110 | 85 | 90 | 70 | 80 | 180 | 82 | 77 | 96 |
| 암살자 Amsalja (`amsalja`) | 80 | 120 | 100 | 95 | 60 | 95 | 90 | 186 | 75 | 82 | 102 |
| 해커 Hacker (`hacker`) | 90 | 130 | 80 | 75 | 70 | 85 | 95 | 175 | 72 | 73 | 92 |
| 정보요원 Jeongbo Yowon (`jeongbo_yowon`) | 100 | 110 | 100 | 80 | 85 | 80 | 85 | 179 | 78 | 76 | 95 |
| 조직폭력배 Jojik Pokryeokbae (`jojik_pokryeokbae`) | 110 | 90 | 120 | 90 | 75 | 75 | 70 | 188 | 105 | 84 | 100 |

**Balance observations**:
- Clear archetype trade-offs: glass-cannon Assassin (`80 HP` / `60 defense`, highest speed & attack power) vs tanky Brawler (`110 HP` / `120 stamina`, slowest stats at `75 speed`, longest reach).
- Physical rig attributes (`totalHeight` `175–188 cm`, `weight` `72–105 kg`, `armLength` `73–84 cm`, `legLength` `92–102 cm`) are consumed by `createScaledHumanoidRig` so fighters have visibly distinct body proportions and bone lengths (and why FK grounding was verified per archetype, not just on one reference rig).
- AI archetype behaviour uses `getArchetypeBehavior` / `getPersonalityByArchetype` and `adjustedPersonality` (`AIPersonality` derived from base personality plus adaptive difficulty adjustments).
- `stamina` values on `PLAYER_ARCHETYPES_DATA` are `baseStamina` (`80–120`); physical attribute `walkSpeed`/`runSpeed` fields exist on `getArchetypePhysicalAttributes` (`5.0–6.5` walk, `8.0–11.0` run design units), while actual in-match velocity uses `usePlayerMovement` (`maxSpeedOverride: player1AccelerationBasedSpeed`, acceleration modifiers from stance/injury/pain).
### 5. Screen-by-Screen Analysis

All six screens are Three.js (`@react-three/fiber`) 3D implementations. Shared arena, fighter (`Player3DWithTransitions` → `SkeletalPlayer3D`), hand-pose, muscle, and stance-symbol components are shared where applicable.

#### IntroScreen – 7.5/10 Polished 3D Entry Flow

- **File**: `src/components/screens/intro/IntroScreen3D.tsx` (612 lines).
- **Coverage today**: intro screen directory line coverage **75.58%** (`IntroScreen3D.tsx` file itself is **64.64%** lines).
- **Strengths**: Full 3D Three.js intro and menu flow wired into app navigation; mature transition hooks; multi-language Korean aesthetic.
- **Weaknesses**: Heavy reliance on render-level tests for the 3D scene graph; visual polish/animation timing in a real browser is not measured by unit tests.

#### CombatScreen3D – 5/10 Powerful But Monolithic Integration Layer

- **File**: `src/components/screens/combat/CombatScreen3D.tsx` (2,917 lines) plus hook directory `src/components/screens/combat/hooks/` (`useAICombat.ts` 1,801 lines, `useCombatActions.ts` 1,511 lines, `useCombatState.ts`, etc.).
- **Coverage today**: `CombatScreen3D.tsx` **54.27% lines / 42.82% branches**; combat screen directory (including hooks/components) **50.14% lines / 50.62% branches**.
- **What works well (tested today in `CombatScreen3D.test.tsx` — 20 tests, see Test Statistics)**:
  - Player `Space`/technique strikes set `attackAnimation` to the canonical tech clip name (`techClip.name`, resolved via `CANONICAL_TECHNIQUE_ID_ANIMATIONS` when `technique.id` is in the 87, falling back to `getAnimation(String(fallbackType))` for generic strikes such as JAB), bump `player1PlaybackKey`, and call `transitionToAttack` with the clip's registered `duration` (`getAttackPresentation` looks up `getAnimation(visual.animationName)?.duration`, which is `techClip.duration` — verified `presMismatch: 0` across all 87 tech-ID clips).
  - AI `executeAIActionCallback` handles `attack`/`counter` (`JAB` fallback type), `technique`/`combo` (`SPINNING_HOOK` fallback, mirrored fallback to `JAB` visual when AI ki/stamina falls below special cost `kiCost ?? 10` / `staminaCost ?? 15`), `defend`, `approach`/`retreat`/`circle` (calls `moveAIPlayer(targetPos)` when `targetPos` given), and `feint` (moves AI laterally/away around `1.15m` ring point).
  - `<AnimationUpdater>` is mounted inside `<Canvas>` (`CS3D:2325`) and ticks `player1Animation.update(safeDelta)` and `player2Animation.update(safeDelta)` on every `useFrame` (`safeDelta = min(delta, 1/30)`), which drives `isExecutingTechnique` cleanup via `player1AnimationEvents.onAnimationComplete` (returns fighter to current Trigram stance guard rather than generic idle).
  - Limping/injury movement speed factor from `injuryMovementModifier` and `legInjuryFactor` passed into `usePlayerMovement`; knockback position callbacks clamped to arena bounds (`handlePlayerPositionUpdate`).
- **Why it only rates 5/10**:
  - **Size and single-responsibility overload**: ~2,917 lines containing round lifecycle, adaptive difficulty, input handling (multiple parallel listeners), HUD, overlays, arena logic, AI callback wiring, knockback, and effects in one component.
  - **Input fragmentation** (detailed in Control section above and below): separate `window` `keydown` listeners coexist without `e.defaultPrevented` arbitration or ref-based `isExecutingTechnique` locking.
  - **Low direct unit coverage of container branches**: `CombatScreen3D.tsx` coverage is **54.27% lines**, well under the repo's own 75–80% ISMS policy guidance.
  - **Placeholder outputs**: `combosExecuted`/`perfectBlockCount`/`vitalPointsHit`/`effectiveStanceChanges` hardcoded `0` and `avgReactionTimeMs` `600` at `:1914–1918`; `bloodLoss={0}` at `:2759`.
  - `handleAttackWithFeedback` (`Space` in CS3D direct listener) does not check `isPaused` itself (the `handleCombatInput` wrapper checks `isPaused || showPauseMenu` and `matchCountdownComplete`, so keyboard `Space` is gated — direct callers without that wrapper should also respect pause).

#### TrainingScreen3D – 6.5/10 Functional Practice Screen with Separate Timing Model

- **File**: `src/components/screens/training/TrainingScreen3D.tsx` (1,073 lines); dedicated hooks in `src/components/screens/training/hooks/` (`useTrainingActions.ts`).
- **Coverage today**: training screen directory **55.87% lines / 54.64% branches**; `TrainingScreen3D.tsx` file **59.37%** lines. Tests still emit some smoke-level warnings (`transparent` non-boolean attribute warning logged in `TrainingScreen3D.test.tsx`), and `TechniqueAnimationMapping` is imported directly in training (`useTrainingActions.ts`).
- **Caveat for users comparing Training vs Combat**: Training uses its own `useTrainingActions` strike logic and `getAttackPresentation` `impactFrame` (`round(round(duration * TARGET_ANIMATION_FPS) * 0.4)`, i.e. **~40% of clip frames**) rather than the shared `useCombatActions.handleAttack` `hitWindow.peakTime` timer path against `CombatSystem.resolveAttack` with `isWithinHitWindow`. `getCombatAttackVisual` comment promises timing matching `hitWindow.peakTime` for CombatScreen3D — Training does **not** share that exact handler contract. Players practicing in Training may see hit impacts/cadence that differ from Combat. Unifying Training to call shared `resolveAttack` peak logic is a recommended next step.

#### ControlsScreen – 8/10 Well-Covered 3D Controls Tutorial (Mind Live Binding Drift)

- **File**: `src/components/screens/controls/ControlsScreen3D.tsx` (1,566 lines).
- **Coverage today**: controls screen directory **87.76% lines / 67.28% branches** — highest coverage among the game screens.
- **Strengths**: Comprehensive Three.js interactive tutorial content, good render coverage, `controlMapping.ts` unit tests verify `ControlMapper` binding persistence/validation logic (`src/utils/controlMapping.test.ts` tests local binding updates such as custom WASD/VIJK maps and `validateBindings`).
- **Caveat**: Static/tutorial text in `ControlsScreen3D` and `CONTROLS.md` should be reconciled with the actual live handlers in `CombatScreen3D` (where `B` vs `Shift` block, `H` vs `F` stance side switch, and `M` non-functional pause action come from the dual-listener split — documented in `game-status.md` under Controls).

#### PhilosophyScreen – 8.5/10 Excellent Cultural Content Screen

- **File**: `src/components/screens/philosophy/PhilosophyScreen3D.tsx` (702 lines).
- **Coverage today**: philosophy screen directory **78.32% lines / 78.18% branches** (`PhilosophyScreen3D.test.tsx` 5 tests pass in coverage run logs).
- Strong Korean cultural presentation; low risk; not a gameplay-loop defect area.

#### EndScreen – 7/10 Component Implemented, Fed Placeholder Stats from CombatScreen3D

- **File**: `src/components/screens/endscreen/EndScreen3D.tsx` (448 lines), plus components under `src/components/screens/endscreen/` (including `MatchStatisticsDisplayOverlayHtml.tsx` and match stats overlays with dedicated test files — **8 test files** in `src/components/screens/endscreen/`).
- **Coverage today**: endscreen directory **55.69% lines / 57.1% branches**.
- **What works**: Complete 3D end-of-match presentation, winner/loser stats overlays, victory/defeat presentation components, and 8 dedicated test files exercising those components. `checkGameEnd` in `CombatScreen3D` tracks `updateMatchScore(winner)` and triggers screen transition (`startTransition`) after a `1.5s` timeout on round end.
- **What keeps it at 7/10**: When reached from `CombatScreen3D`, match statistic props `combosExecuted`, `perfectBlockCount`, `vitalPointsHit`, `effectiveStanceChanges` are hardcoded `0` and `avgReactionTimeMs` hardcoded `600` (`CombatScreen3D.tsx:1914–1918`, marked `TODO (Phase 2)` in code). So end-screen statistics in a real match do not reflect how the player actually fought, even though the UI itself renders them beautifully.

---

## 🦴 Skeletal Animation System – 6/10

### Executive Summary

The Black Trigram skeletal animation system provides a **28-bone humanoid rig** (`createHumanoidRig().bones.size === 28`, measured today; full `BoneName` type map is larger to cover finger sub-bones — the humanoid combat rig uses 28 bones), **7 martial arts hand poses** (`HandPoseType`: `FIST`, `KNIFE_HAND`, `SPEAR_HAND`, `PALM_HEEL`, `GRAPPLING`, `OPEN`, `RELAXED` — counted in `src/types/hand-animation.ts`), two-bone arm/leg IK helpers in `src/systems/animation/builders/SkeletonRig.ts` (1,737 lines), an animation state machine (`PlayerAnimationStateMachine`), and hit-timing tables (`AnimationHitTiming.ts`, 1,747 lines).

**Measured registries today** (live script imports of `@/systems/animation`):
- `ALL_ANIMATIONS.size` = **482** (general name lookup `getAnimation(name)` checks `ALL_ANIMATIONS.get(name)` first, then `ANIMATION_ID_REGISTRY.get(name)`).
- `ANIMATION_REGISTRY.size` = **207** (`getAnimationByType(at)` reads `ANIMATION_REGISTRY.get(at)` — the 207 `AnimationType` values).
- `ANIMATION_ID_REGISTRY.size` = **99**.
- `NON_COMBAT_ANIMATION_TYPES` size = **14**: `STEP_FORWARD`, `STEP_BACK`, `SIDESTEP`, `PIVOT`, `DUCK`, `LEAN`, `WALK`, `IDLE_STANCE`, `FORWARD_DASH`, `BACKWARD_RETREAT`, `SIDE_STEP`, `RECOVERY`, `IDLE`, `STANCE` (`AnimationType` string values: `walk`, `idle`, `stance`, `idle_stance`, `step_forward`, `step_back`, `sidestep`, `side_step`, `pivot`, `duck`, `lean`, `forward_dash`, `backward_retreat`, `recovery` — 14 values). These 14 stay in `ANIMATION_REGISTRY` and have **no** `AnimationHitTiming` entry on purpose (they are movement/idle clips, not strikes).
- `CANONICAL_COMBAT_ANIMATIONS` (`ANIMATION_REGISTRY` timed AT clips) = **193** clips (`name === String(at)`, `loop: false`, **5** keyframes, `duration === lastKeyframe.time`, impact keyframe `keyframes[2].time === getAnimationHitTiming(at).hitWindow.peakTime` — measured `193/193` via `getAnimationByType` today, `validateRecoveryPhase` passes `193/193`).
- `CANONICAL_TECHNIQUE_ID_ANIMATIONS` = **87** technique-specific clips: **66** KT technique IDs + **21** archetype `TechniqueId`s (verified via set intersection with `KoreanTechniquesSystem` technique IDs — e.g. `musa_thunder_strike`, `musa_dragon_fist`, `amsalja_shadow_strike`). Each is its own object (`a !== getAnimationByType(at)` for all 87 — `distinctFromAT 87/87`), has `name === id`, `loop: false`, and an impact keyframe at its mapped `animationType`'s `peakTime` (`techOk 87/87` in Dec 22 FK audit).

**Overall Skeletal rating**: **`6/10`** — a composite judgment weighting live gameplay impact alongside engine quality: timing, IK grounding, and animation unit coverage are strong (`8/10`, `8/10`, `9/10`) and stance idles are solid (`7/10`), while live defensive impact is cosmetic (`3/10`), locomotion has no root motion (`5/10`), and combo/hit-reaction feel lacks polish (`5/10` each), keeping overall skeletal animation quality at `6/10`.

### Sub-Score Breakdown

| Skeletal Area | Rating | Evidence / Why This Score |
|---------------|-------:|---------------------------|
| Hit Timing & Peak Alignment | 8/10 | `193/207` `AnimationType`s timed (`66/66` KT and `82/82` UI mapped peaks exact on played tech clips); `193/193` `getAnimationByType` clips peak at `peakTime`; handler damage uses `peakTime`; only `gam_flowing_block` is in early blend at peak (`alpha≈0.81`, still inside `0.03–0.08s` window); minor `setTimeout` vs frame-clock drift on low FPS |
| IK & Foot Grounding | 8/10 | `SkeletonRig.ts` two-bone `solveArm`/`solveLeg` IK; costume FK across **280 canonical clips (`CANONICAL_COMBAT_ANIMATIONS` + `CANONICAL_TECHNIQUE_ID_ANIMATIONS`) × 5 archetypes** (measured today with `createScaledHumanoidRig` + `createFighterCostume` + `updateFighterCostume` + `getBootSupportHeight`): guard `kf0` both soles in **`[-0.0072, 0.0048]` m** and peak support sole in **`[-0.0167, 0.0082]` m**, **0** values outside target `[-0.03, 0.01]` m (and 0 outside across all intermediate keyframes `kf0..kf3` per Dec 22 audit checks) |
| Stance Idles & Guard Poses | 7/10 | 8 stance-specific idle loops (`stance_<stance>.loop === true`); `19/19` sampled kicks (`front_kick`…`double_kick`, `spinning_back_kick`) keep active guard arm positions (verified Dec 22 in kick guard check `19/19`); attack pose family templates vary in guard quality |
| Walk / Root Motion | 5/10 | **Half-stride walk architecture**: 8 stance walks are authored as single half-strides that mirror-stitch cleanly (old overlapping full-cycle seam caused up to `14.23 cm/10 ms` foot jumps; new tests require `<3.5 cm/10 ms` across the whole mirrored cycle for all 8 walks and pass). Walk soles on all 5 archetypes stay in `[-0.03, 0.02]` m for planted foot. Still `5` (not higher) because movement travel comes from code (`usePlayerMovement`/`useCombatAttackMovement`), **no root-motion translation** is authored on bones, and visual walk feel in live camera is ⛔ unverified |
| Defend / Block Animations | 3/10 | Block animations exist (`gam_flowing_block` etc., `CANONICAL_FAMILY_NAMES_KR.block = "막기"`), but `CombatSystem` returns `isBlocked: false` everywhere on strikes — blocking animations have **zero** effect on incoming damage |
| Combo Chaining & Recovery | 5/10 | `playbackKey` increments on every strike (P1 and P2) so repeat attacks restart (`useSkeletalAnimation` resets `animTimeRef` on `session` change); per-clip duration (`techClip.duration`) used for `transitionToAttack`; recovery duration check passes `elbow (160ms) < jab (200ms) < cross (220ms)` (measured `159.99ms < 199.99ms < 219.99ms` float representation); pulled down by `validateRecoveryPhase` forcing final `<0.01` rad zero-Euler rotations and unverified in-browser cadence |
| Hit Reactions & Impact Feel | 5/10 | `resolveAttack` (and flinch/knockback state effects from combat result) now fire at `peakTime` instead of input press; knockback physics and `isStunned` timers applied on knockback hits; **no hit-stop/slow-mo** (`SlowMotionController` dead), VFX positions have pre-existing placement quirks |
| Test Coverage of Animation System | 9/10 | `src/systems/animation/**` measured today: **92.57% lines / 86.1% branches**; targeted catalog/registry/timing/walk tests run green (`AnimationRegistry.test.ts`, `StanceLocomotionAnimations.test.ts` 54 tests, `animation-catalog-validation.test.ts` 190 tests, `BasicAnimations.test.ts` 58 tests, `useSkeletalAnimation.test.ts` 42 tests) |



### Biomechanics & Keyframe Shape (Measured (Dec 22, 2026))

Dec 22 FK audit run on current code finished with **`TOTAL ERRS: 0`** errors across all checks. Measured facts:
- **Sole support on `createScaledHumanoidRig` + real `fighterCostume`** (280 canonical clips — `193` AT + `87` tech-ID — on each of the 5 archetypes = 1,400 clip/archetype combinations per measurement point):
  - At `kf0` (guard), both boot soles (`getBootSupportHeight` = `min(heel.y, toe.y)` after `updateFighterCostume` and `mesh.updateMatrixWorld(true)`): range **`[-0.0072, 0.0048]` m** — 0 outside `[-0.03, 0.01]` m.
  - At `peak` (`kf2.time`), supporting foot sole: range **`[-0.0167, 0.0082]` m** — 0 outside `[-0.03, 0.01]` m.
  - Across `kf0..kf3` support sole range stays inside `[-0.03, 0.01]` m (measured violations list empty).
- **Kick hip rotation**: 26 non-linear kick clips (`"kick"` or `"chagi"` name filter excluding linear kicks) all reach `max |PELVIS.y| >= 0.5 rad` (`~28.6°` or more hip turn) in the audit's `0.5 rad` criterion — `26/26` pass, 0 failures.
- **4 roundhouse/spinning pivot clips**: `roundhouse_kick`, `geon_roundhouse`, `spinning_heel_kick`, `spinning_back_kick` all reach `|FOOT_L.y| >= 1.0` on supporting foot/foot pivot (`roundhouse 4 pivot ok`).
- **Elbows forward and level at strike peak**: elbow-family canonical clips (`CANONICAL_COMBAT_ANIMATIONS` + `CANONICAL_TECHNIQUE_ID_ANIMATIONS` with `getCanonicalCombatFamily(...) === "elbow"`, 10 elbow clips measured): **`10/10`** on all 5 archetypes have right elbow ahead of right hand (`eR.z - hR.z > 0.03m`) and elbow `eR.z > 0.2m` at peak.
- **Guard arm presence on kick names**: `19/19` canonical kick family names (`front_kick`, `roundhouse_kick`, `side_kick`, ..., `spinning_back_kick`) have arm/elbow guard rotation on at least one keyframe per the kick-guard heuristic. Among `ALL_ANIMATIONS` entries whose names include `"punch"`, `"jab"`, `"cross"`, or `"strike"` (76 name entries including technique-named strikes and variants, not only the 193 canonical AT clips), **61/76** have `|shoulder.x| > 0.3` guard-like raise on an interior keyframe — so guard-arm shape is strong on many clips but not universal across every aliased/legacy name.

### Canonical 10 Combat Families (Not 280 Bespoke Choreographies)

`getCanonicalCombatFamily` classifies canonical clips into **10** combat families, each with its own Korean label (`CANONICAL_FAMILY_NAMES_KR` in `StanceAttackAnimations.ts`) and its own procedural 5-keyframe template (`kf[0]` stance guard, `kf[1]` wind-up, `kf[2]` peak at `peakTime`, `kf[3]` deceleration/recovery, `kf[4]` recovery end):

| Family (`getCanonicalCombatFamily` return) | Korean Label | Timing / Style Notes |
|------------------------------------------|--------------|----------------------|
| `punch` | 권격 | Punching mechanics — forward body/hand extension |
| `pressure` | 급소 타격 | Pressure-point/vital targeting strikes (fast, focused strikes) |
| `elbow` | 팔꿈치 타격 | Close-range elbow strikes (recovery `160ms` — fastest of tested strikes) |
| `kick` | 발차기 | Linear/standing kicks (high knee line, support leg IK) |
| `low_kick` | 하단 발차기 | Low leg kicks / sweep-style low attacks |
| `knee` | 무릎 타격 | Clinch/knee strikes (recovery `190ms`) |
| `throw` | 던지기 | Throwing motions (e.g. ssireum throw family style) |
| `grapple` | 관절기 | Joint/grappling control motions |
| `block` | 막기 | Defensive block motions (defensive clips — hit window peak can be short, e.g. `block` `peakTime = 0.05s`) |
| `parry` | 받아넘기기 | Deflection/parry motions |

Because the 280 clips derive from these 10 parametric templates (with `styleKey`/parameters affecting stance flavor, reach lean, hip turn, guard, and duration rather than 280 individually hand-keyed martial arts forms), combinations within the same family share recognizable motion DNA. That's an honest limitation to understand when rating content variety (`~10` choreographic templates, not `280` distinct forms).

### The `25` Shared-Key Overlap (`getAnimationByType` vs `getAnimation(name)`)

A subtle registry property worth knowing (measured today, not a live-combat defect for KT/UI techniques):
- **25** `AnimationType` string values also equal a technique ID (e.g. `AnimationType.GEON_HEAVEN_STRIKE` has string value `"geon_heaven_strike"`, which is also a KT technique ID). There are **25 duplicate-name groups** (38 extra clips sharing names across registry entries — `trueDuplicates(extra clips) = 38`, `groups = 25` measured).
- `getAnimationByType(at)` reads `ANIMATION_REGISTRY.get(at)` directly — so for all **193** combat ATs it returns the AT clip with `keyframes[2].time === peakTime`.
- `getAnimation(String(at))` reads `ALL_ANIMATIONS.get(name)` — for those 25 overlapping strings, `ALL_ANIMATIONS` returns the **tech-ID clip** (`name` is the tech ID). For 21 of those 25, that tech clip's peak already equals `at`'s peak. For **4** of them (`geon_heaven_strike`, `gon_ankle_pick`, `gon_body_lock_takedown`, `gon_ssireum_throw`), the tech ID's own gameplay `animationType` is `heaven_strike`, `grapple`, `grapple`, and `throw` respectively (both `t.animationType` and `getAnimationTypeForTechnique(id)` agree on `heaven_strike`/`grapple`/`throw`!), so the played clip peaks at **0.25s / 0.30s / 0.30s / 0.35s** matching the **handler's actual `animationType` peak** — and even relative to the eponymous `at`'s hit window (`[0.11,0.34]`, `[0.175,0.47]`, `[0.21,0.54]`, `[0.205,0.53]`s), `keyframes[2].time` is **inside `isWithinHitWindow`** for all 4.
- In live play (`CombatScreen3D` + `useSkeletalAnimation` `selectClip("attack", name, stance)` → `getAnimation(attackAnimation)`), `attackAnimation` is `techClip.name` (= technique ID) and `handleAttack`/`handleAITechnique` schedules damage at the technique's `animationType` (`heaven_strike`, `grapple`, `throw`, etc.) `peakTime` — so **all 66 KT and all 82 UI techniques are exact-aligned**. Cleaning up `ALL_ANIMATIONS` key collisions between AT strings and tech IDs is a nice registry hygiene item (would break assumptions like `getAnimation("gam_flowing_block")` name expectations pinned in `AnimationRegistry.test.ts` — so must be done carefully with tests).

### Locomotion Half-Stride Implementation

- Hook `loopWalk` (`src/hooks/useSkeletalAnimation.ts:127–140`, `WALK_SEAM_SECONDS = 0.05`): when `state === "walk"` and clip is `walk_geon` (stance variant `getAnimation("walk_" + stance)`), `loopWalk` builds `cycle` with `loop: true`, duration `2 * (clip.duration + 0.05)` containing clip A, then `applyLaterality(clip, "left")` offset by `clip.duration + seam`, then first keyframe of clip A at end. For mirror stitching not to teleport, `clip` must be a **half-stride** ending on opposite-foot positions matching the mirrored clip's start — on old two-half-stride walks, the mirror caused a `14.23 cm` foot snap.
- Today `buildStanceWalkClip` in `StanceLocomotionAnimations.ts` (file 990 lines including runs/exports) authors **one half-stride** (`strideAngle = π * f`, left/right local Z alternating by `cos`, swing foot lifted by `liftHeight * sin`, `pelvis` bob/roll/yaw phase-phased to half-stride, `leftHandPose: "fist"` and `rightHandPose: "fist"` with small arm bob/forward motion, `loop: false`, `type: "movement"`, 7 keyframes at `0, 0.15, 0.3, 0.5, 0.7, 0.85, 1` fraction of duration).
- Runs exported from `StanceLocomotionAnimations.ts` stay `loop: true` (8 runs). Basic `WALK_ANIMATION` (`"walk"`, `"걷기"`, `0.8s`, `loop: true`, ≥4 keyframes) in `BasicAnimations.ts` is unchanged (pinned in `BasicAnimations.test.ts`).
- 17 new runtime test cases added in `StanceLocomotionAnimations.test.ts` (all passing today) assert `loop === false`, start/end foot positions mirror-paired (`<2 cm` after `applyLaterality`), full stitched-cycle max foot displacement per `10 ms` `<3.5 cm`, and support sole in `[-0.03, 0.02]` m on all 5 archetypes via costume FK.

### Animation Implementation Files (measured line counts)

| File | Lines (today) | Role |
|------|--------------:|------|
| `src/systems/animation/catalogs/StanceAttackAnimations.ts` | 3,532 | Canonical IK combat AT clips (`CANONICAL_COMBAT_ANIMATIONS` 193), tech-ID clips (`CANONICAL_TECHNIQUE_ID_ANIMATIONS` 87), `getCanonicalCombatFamily`, `canonicalIsOneLegged`, `NON_COMBAT_ANIMATION_TYPES` |
| `src/systems/animation/builders/SkeletonRig.ts` | 1,737 | `createHumanoidRig` (28 bones), `createScaledHumanoidRig` (archetype physical scaling), two-bone IK helpers |
| `src/systems/animation/core/AnimationHitTiming.ts` | 1,747 | `ANIMATION_HIT_TIMING` / `HIT_WINDOW_OVERRIDES`, `getAnimationHitTiming`, `isWithinHitWindow` |
| `src/systems/animation/core/AnimationRegistry.ts` | 1,204 | `ANIMATION_REGISTRY` (207), `ALL_ANIMATIONS` (482), `ANIMATION_ID_REGISTRY` (99), `getAnimation`, `getAnimationByType`, `getAnimationDurationOrFallback` |
| `src/systems/animation/catalogs/StanceLocomotionAnimations.ts` | 990 | 8 half-stride stance walks (`walk_geon`…`walk_gon`) and stance runs |
| `src/systems/animation/catalogs/BasicAnimations.ts` | 565 | Core `idle`, `walk`, `run`, fall, basic movement clips |
| `src/hooks/useSkeletalAnimation.ts` | 250 | Runtime skeletal playback hook: `selectClip`, `mirror`, `loopWalk`, cross-fade `alpha` (`MAX_BLEND_SECONDS = 0.09`, `MAX_VISUAL_DELTA = 1/30`), pose playback and completion events |
| `src/components/shared/three/models/SkeletalPlayer3D.tsx` | 548 | Fighter model binding `useSkeletalAnimation` to `SkinnedMesh` skeleton + costume + hand poses + muscle activation (`updateRigAnimation(rig, safeDelta, clipTimeSeconds)` in `useFrame` — `clipTimeSeconds` is not supplied by `CombatScreen3D`, so visual clock is `useSkeletalAnimation`'s internal `animTimeRef`) |
| `src/systems/animation/core/RecoveryPhaseEnhancer.ts` | 421 | `validateRecoveryPhase` (enforces final rotation `<0.01` rad and minimum recovery windows — measured elbow 160ms, jab 200ms, knee 190ms, cross 220ms) |

### What Works Well vs What Needs Improvement (Skeletal)

**Strengths**:
- All quality gates and `193` canonical AT peak/recovery/grounding invariants verified automatically (`AnimationRegistry.test.ts` tests cover registry invariants, peak timing alignment, recovery bounds).
- Technique identity preserved: `66/66` KT and `82/82` UI techniques get distinct tech-ID clips via `name` rather than collapsing everything to `"jab"` — `getAnimation("jab")` itself is now a canonical 5-keyframe `0.35s` AT clip (`name: "jab"`, `loop: false`, `kf[2]` at `0.15s` matching JAB `peakTime = 0.15`) — not a generic 4kf/0.55s legacy clip.
- IK grounding is objectively measured with the real `fighterCostume` skinning path (`getBootSupportHeight`), not just Euler estimates.

**Needs improvement (prioritized)**:
1. Root-motion support (or clearly separated root bone `pelvis` Z curves + `useSkeletalAnimation` root-motion extraction) so footsteps and lunges are driven by the animation rather than parallel code translation.
2. True blocking interception (`isBlocked` in `CombatSystem`) and dedicated block/parry reaction clips that match blocking states.
3. Non-zero, guard-matching final recovery keyframe option (or blend target parameter in `useSkeletalAnimation`) so strikes return smoothly to stance guard instead of routing through all-zero-Euler bind pose on final keyframe. *(Note: `validateRecoveryPhase` and `EnhancedAttackAnimations.test.ts` intentionally pin `<0.01` rad final keyframes today, so changing this is a deliberate design change requiring updated tests.)*
4. Frame-rate-independent timing coupling: drive `peakTime` event from `useSkeletalAnimation` `currentTime` crossing `peakTime` (or pass `clipTimeSeconds` from a single shared combat clock into `SkeletalPlayer3D` and schedule `resolveAttack` on clock cross rather than `setTimeout`), so <30 FPS frame drops or pause cannot desync damage from bone poses.
5. Clean up `TechniqueAnimationMapper.ts` (1,119 lines) — verified today via `git grep` to be **imported only by `src/systems/animation/core/index.ts` (barrel export)** with zero non-test import-path callers of that module. Also keep `ALL_ANIMATIONS` key-collision semantics documented or namespaced.

---

## 🤖 AI System – 5.5/10

### Overview

- **Primary files**: `src/components/screens/combat/hooks/useAICombat.ts` (1,801 lines), `src/systems/ai/DecisionTree.ts` (2,537 lines), `src/systems/physics/PhysicalReachCalculator.ts` (540 lines), `src/data/techniqueMappings.ts` (275 lines).
- **Measured coverage today**:
  - `useAICombat.ts` **81.95% lines / 60% branches**
  - `DecisionTree.ts` **86.97% lines / 81.96% branches**
  - `src/systems/ai/` directory **88.7% lines / 80.94% branches**
  - `useAICombat.test.ts` has **42 tests** in today's run (including the 8-stance engagement simulation suite against real `CombatSystem`, Hacker observation phase test, cost/attack cooldown tests, personality tests, stance change tests, cleanup tests, and today's new retreat-fallback test).

### Engagement Policy & Combat Loop (Verified)

- **Tick structure**: `useAICombat` runs a `setInterval` loop (`:1354`) gated by `if (isPaused || !roundStarted || roundEnded) return;` (so AI stops while paused, between rounds, and after round end — verified at `useAICombat.ts:1350`). Inside the interval it checks `nextActionRef.current` (`now < nextActionRef.current` skip) so AI actions execute on personality/difficulty-driven cooldown intervals rather than raw 60 FPS jitter, while movement/engagement policy keeps pressure continuous.
- **Context**: `buildCombatContext` puts AI (`validPlayers[1]`) into `context.playerPosition` and human (`validPlayers[0]`) into `context.opponentPosition`; body radius constant `DEFENDER_BODY_RADIUS_METERS` (`0.23m`) accounts for body geometry in reach checks.
- **Action mapping in `useAICombat`**:
  - `AIActionType.ATTACK` / `TECHNIQUE` → `actionType` `"attack"` / `"technique"` via `selectTechniqueForAction` (sets `actionType` from technique/action type — wrong-stance techniques are filtered so AI only executes techniques for its current stance in sims, where tests assert `strike.techStance === strike.aiStanceAtExec`).
  - `COMBO` → `"technique"` / `"attack"` / `"idle"` depending on `selectedTechnique` availability.
  - `DEFEND` → `"defend"`, `COUNTER` → `"counter"` (handled in `executeAIActionCallback` via `handleAIAttack` + `"AI 반격!"` message), `RETREAT` → `"retreat"`, and `approach`/`retreat`/`circle` movement targets handled by `moveAIPlayer(targetPos)` in `CombatScreen3D`.
- **Stun and states**: `useAICombat` references `player.isStunned` (`:1654`, `:1667`, `:1683` — gates viable technique choices / attack validity when stunned).
- **Unified engagement policy**: Runs after the switch unless `isHackerObserving`, steering approach/circle targets (`computeObservationOrbitTarget` ~`1.3m` ring during observation, close-engagement distance targets inside punch/kick range, and `PhysicalReachCalculator` reach estimates) so `DecisionTree` approach decisions are not overridden into standing out of range.
- **Separation (`moveAIPlayer` in `useCombatActions.ts`)**:
  - Keeps minimum `MIN_OPPONENT_SEPARATION = 0.65m` from human (`playerPositions[0]`) using 32-point angular ring search inside arena bounds (`halfWidth`, `halfDepth` from `arenaBounds`).
  - Steps AI toward target position by clamped movement step (up to `~0.35m` per movement action, arena-clamped), with `onPlayerUpdate(1, { position: newPos })`.
  - Regression test added today covers human pinned at 5 wall/corner positions (`±hw`, `±hd`) — verified AI stays in bounds and `hypot` distance `>= 0.649m`.

### AI Simulations Passing Today (real `CombatSystem`)

| Scenario | Setup | Asserted Outcome (measured green in coverage run today) |
|----------|-------|----------------------------------------------------------|
| 8-stance engagement (`it.each` across GEON, TAE, LI, JIN, SON, GAM, GAN, GON) | Musa archetype, start distances `1.45m` (GEON/TAE/LI/SON/GAM/GON), `1.6m` (JIN), `1.5m` (GAN), 15s simulated time (`battle.advance(15000)`), deterministic seeded PRNG | `0` idle actions on interval decisions; `>=8` strike actions (`attack`/`technique`); `>=5` hits landed in `CombatSystem` (`ai.hitsLanded`); `minDist >= 0.6m`; every strike executed in current stance (`techStance === aiStanceAtExec`) |
| Regression scenario: Jeongbo Yowon in `GAN` at 1.5 m | `JEONGBO_YOWON` archetype, `GAN` stance, start `1.5m`, `20s` simulated time | `hitsLanded >= 10` passing regression test for the former `GAN` 1.5 m stuck-opening scenario and `0` idle actions |
| Hacker observation window | `HACKER` archetype, `LI` stance, `1.5m` start, observation `10s` | During observation: circles safely (`minObsDist >= 1.1m`, path length `>0.8m`, no walking onto human); after observation: attacks (`>=3` offensive actions in test tail, `>=2` hits landed) |
| NEW: Retreat fallback with no `targetPosition` | Hook AI positioned at `{x: 0, y: 1}` vs human `{x: 0, y: 0}`; `decisionTree.makeDecision` mocked to return `AIActionType.RETREAT` without `targetPosition` | Emits `"retreat"` targets with `y > 1` (away from human) and `distance > initialDistance + 0.5m` |

### AI Weaknesses Keeping Rating at 5.5/10

1. **`counterOpportunity` logic unreachable in live context**: `DecisionTree.analyzeCounterOpportunity` (`:768–780`) reads `context.counterOpportunity`, which is never populated by `useAICombat`. Only `vulnerabilityMultiplier` default `1.0` applies. So `evaluateLimbExposureCounter` (`DecisionTree.ts:1324`, which has detailed Korean reasons like exposed-limb/breaking notes) is **dead code in actual matches**. `counterOpportunity` also requires `PlayerState` exposure data — `AICounterAttackIntegration.ts:75` itself carries a `TODO: PlayerState needs to be extended with: ...` note.
2. **Hacker 10s non-offensive opening**: `HACKER_OBSERVATION_DURATION_MS = 10000` means Hacker spends the first 10 seconds circling without attacking (by design, verified safe ring `>=1.1m`), so a passive player can stand or farm positioning for 10s before Hacker pressures. Good flavor if brief, but long for a 60–99s round.
3. **Decision tree size & technique lookup hardcoding**: `DecisionTree.ts` is 2,537 lines; carries TODOs at `:73` (`Consider implementing technique-specific lookup...`) and `:346` (`Extract to shared utility function with PhysicalReachCalculator.ts`).
4. **Movement speed realism vs cadence**: AI movement (`moveAIPlayer` clamped step per movement action) is code-driven position interpolation per action decision rather than continuous velocity steering like `usePlayerMovement` — can look stepwise at low decision cadence in live 3D view (not observable in unit sims).
5. **No live-browser fight verification**: AI sims run in jsdom with mocked or no real WebGL renderer and deterministic PRNG (`Math.random` mocked via seeded PRNG); real human fighting rhythm, feints readability, and visual spacing against player lunge (`useCombatAttackMovement`) are ⛔ unverified.
## 🎵 Audio System – 7.5/10

- **Core file**: `src/audio/AudioManager.ts` (801 lines).
- **Audio source files in `src/audio/`** (10 non-test `.ts` files measured in coverage summary): `AudioAssetLoader.ts`, `AudioAssetRegistry.ts`, `AudioCache.ts`, `AudioManager.ts`, `AudioMonitor.ts`, `AudioPool.ts`, `AudioUtils.ts`, `BoneImpactAudioMap.ts`, `VariantSelector.ts`, and barrel `index.ts` — alongside `AudioProvider.tsx` context/provider and dedicated tests (`AudioCache.test.ts` + `AudioCache.integration.test.ts`, audio manager, monitor, pool, loader, and `BoneImpactAudioMap.test.ts`).
- **Measured coverage today (`vitest run --coverage`)**:
  - `src/audio/` (10 instrumented `.ts` files): **88.09% lines / 75.83% branches** (and 83.49% functions — 843 of 957 executable lines covered).
  - `AudioManager.ts` itself: **79% lines** (per summary `pct`; `207` of `262` executable lines) and **66.89% branches** (`97` of `145` branches, truncated `pct`), with `75.92%` function coverage (`41/54`).
- **Live wiring in combat**:
  - `combatAudio` (combat audio object passed via `useCombatAudio` into `useCombatActions`, backed by bone-impact audio mapping in `src/systems/audio/BoneImpactAudioSystem.ts`) plays:
    - `playAttackSound(intensity)` on attack start (intensity scaled by technique damage tier).
    - `playBoneImpactSound({ damage, remainingHealth, vitalPoint, hitPosition })` **only inside `if (result.hit)`** in the peak-timed callback of all three strike handlers (`handleAttack` `:593`, `handleAIAttack` `:1084`, `handleAITechnique` `:1287`) — impact sounds play at strike peak and only on a landed hit.
    - `playStanceChangeSound()` in `handleStanceSwitch` (`useCombatActions.ts:871`).
    - `playBlockSound(false)` in `handleDefend` (`:766`) and `handleAIDefend` (`:1218`).
  - **Audio HP bug fixed in current code**: in `handleAIAttack` and `handleAITechnique` peak callbacks, `playBoneImpactSound` now receives `remainingHealth: latestTargetPlayer.health - result.damage` from `latestActionStateRef.current` (`:1063`, `:1263`) instead of stale render-closure `validPlayers[0].health` (captured before the 0.15–0.65 s delay, which could report health from before earlier landed hits).
  - **Sound `hitPosition` vs VFX position**: all three strike handlers compute audio `hitPosition` via `calculateHitPosition` on the **defender's** latest ground position (`latestPositions[1]` in `handleAttack`, `latestPositions[0]` in AI handlers — `:591`, `:1082`, `:1285`). Contrast with `addHitEffect` which passes the **attacker's** ground position (`latestPositions[0]` in `handleAttack` `:588`, `latestPositions[1]` in AI handlers `:1079, :1282`) — so hit particles spawn at the striker's ground coordinates rather than offset to the victim's contact point, while impact sound is positioned from the victim.
- **Why not higher**: `AudioManager` branch coverage is 66.89% (untested fallback/error branches); unit-test logs print expected preload failure warnings (`Failed to preload combat audio...` in jsdom where network/decode is mocked — benign in unit tests, not a browser failure); Korean-English audio cues carry a `TODO` at `src/systems/audio/BoneImpactAudioSystem.ts:397`; real speaker mix in browser play is ⛔ not manually assessed here.

---

## 🎮 Control System – 6/10

### How Input Works in Live `CombatScreen3D`

There are **four independent input mechanisms** active during a fight (each registering its own `window` listeners), plus mobile touch controls that synthesize keyboard events:

| Input Mechanism | Files / Hook Location | Responsibility | `enabled` Condition in `CombatScreen3D` |
|-----------------|-----------------------|----------------|------------------------------------------|
| `usePlayerMovement` | `src/utils/inputSystem.ts`, used at `CS3D:835` | Physical player 1 position movement (`w/a/s/d` key state) via `onPositionChange` → `setPlayer1Position` + `onPlayerUpdate(0, { position })`; uses `arenaBounds` (`worldWidthMeters`/`worldDepthMeters`), `maxSpeedOverride`/acceleration modifiers, and `legInjuryFactor` | `!isPaused && roundStarted && !roundEnded && matchCountdownComplete && !showRoundStart` |
| `useKeyboardControls` | `src/hooks/useKeyboardControls.ts` (uses `ControlMapper` with `DEFAULT_BINDINGS` from `src/utils/controlMapping.ts`, localStorage-persisted), mounted at `CS3D:1592` | Stance keys (`1–8`, 133 ms throttle, rejects switching to current stance with `menu_error` SFX), action dispatch to `onAction(action)` (attack, block, footwork with modifiers, stance side switch, recovery actions when grounded `ground_*` animation state), input queue for hints display, `playSFX` sound effects (`attack_light`, `block`, `stance_change`, `footstep`) | `!isPaused && !showPauseMenu && roundStarted && !roundEnded && matchCountdownComplete && !showRoundStart && !isExecutingTechnique` |
| `useTechniqueSelection` internal listener | `src/hooks/useTechniqueSelection.ts:285–325` | Hardcoded `Q, E, R, T, Y, F, G, Z, X, C` → technique index `0–9` from `getTechniquesForStanceAndArchetype(currentStance, archetype)`. Checks `e.repeat` and `e.defaultPrevented` (and itself calls `e.preventDefault()` for those letters). Validates `stamina`, `ki`, technique `cooldown` (ms), and `requiredStance` (`validateTechnique`); calls `onTechniqueExecute(tech)` and starts cooldown when accepted | `enabled` prop at `CS3D:1346`: `!isPaused && roundStarted && !roundEnded && matchCountdownComplete && !showRoundStart` (omits `!showPauseMenu`, `!isExecutingTechnique`, and grounded state) |
| `CombatScreen3D` own `keydown` listener | `CS3D:2139–2195` (`handleCombatInput`) | `Escape` (pause/resume, works while paused too), `1–8` (`handleStanceSwitch`), `Space` (`handleAttackWithFeedback`), `Shift` (`handleDefendWithFeedback`), `F` (`handleStanceSideSwitch(0)`) | Handler returns early when `isPaused \|\| showPauseMenu`, `!matchCountdownComplete \|\| showRoundStart`, `!roundStarted \|\| roundEnded \|\| isExecutingTechnique` |
| Vital Point Overlay / Dev listener | `CS3D:380–390` | `V` toggles `overlayVisible` (vital-point markers on both fighters) and plays `menu_select` SFX; `F9` in dev builds toggles performance monitor | Always attached (not gated on pause state) |

### Default Bindings (`DEFAULT_BINDINGS` in `src/utils/controlMapping.ts`)

`ControlMapper` loads and saves user bindings in `localStorage` (merging with `DEFAULT_BINDINGS` and running `validateBindings`, tested in `src/utils/controlMapping.test.ts`). Defaults:

- **Stances**: `1, 2, 3, 4, 5, 6, 7, 8` (`stances` array — maps index `0–7` to Geon, Tae, Li, Jin, Son, Gam, Gan, Gon in order).
- **Technique slots**: `Q, E, R, T, Y, F, G, Z, X, C` — `DEFAULT_BINDINGS.techniques` also lists these lowercase strings, **but** `getActionForKey` (`controlMapping.ts:256`) does **not** map them to an action name (it returns actions only for stances, attack, block, movement, vital-points overlay, stance-side-switch, and pause). Technique hotkeys therefore fire **solely** through `useTechniqueSelection`'s hardcoded `window` listener — meaning custom `ControlMapper` rebinding of `techniques` does not change which letters trigger techniques!
- **Attack**: `Space` (`" "`) in `ControlMapper` and in `handleCombatInput` — both fire on `Space` (see conflicts below).
- **Block**: `b` (`B` key) in `ControlMapper` (`useKeyboardControls` → `onAction("block")`), while `Shift` is also handled directly by CS3D's `handleCombatInput` — so both `B` and `Shift` trigger defend animation/sound (`playBlockSound(false)` + `isBlocking: true` for 1 s), **neither** stops `isBlocked: false` damage in `resolveAttack`.
- **Movement & footwork modifiers**: `w/s/a/d` map to `move_up`/`move_down`/`move_left`/`move_right` in `ControlMapper` and physically move P1 via `usePlayerMovement`. Inside `useKeyboardControls`'s `move_*` handler (`useKeyboardControls.ts:350–370`), modifier combinations branch to footwork strings instead of plain `move_*`: `Alt+A` → `footwork_slide_left` and `Alt+D` → `footwork_slide_right` (`:361–362` — verified explicitly), with `Shift`/`Shift+Ctrl` modifiers handled in following branches.
  - In CS3D's `onAction` switch (`CS3D:1605–1652`), the handled cases are **only**: `"attack"`, `"block"`, `"recovery_quick"`, `"recovery_roll"`, `"recovery_defensive"`, 7 `footwork_*` cases (`footwork_circular_left`, `footwork_circular_right`, `footwork_slide_forward`, `footwork_slide_back`, `footwork_pivot_left`, `footwork_pivot_right`, `footwork_shuffle` at `:1642–1648` — those set `player1Animation.transitionTo(...)`), and `"stance_side_switch"` (`:1652`).
  - Therefore `onAction` has **no** `case` for `move_*` (physical movement still works via `usePlayerMovement`), `pause`, `vital_points_overlay`, or `footwork_slide_left`/`footwork_slide_right` (`Alt+A`/`Alt+D` emit those strings and add queue/footstep-SFX entries, but `onAction` does not run a matching slide transition case).
- **Stance side switch**: `h` in `ControlMapper` (`useKeyboardControls` → `onAction("stance_side_switch")` → CS3D `onAction` case `"stance_side_switch"`). `F` in CS3D's local listener calls `handleStanceSideSwitch(0)` (`:2192`) **and** also triggers `useTechniqueSelection` slot index `5` (`F` = 6th key in `QERTYFGZXC`). `h` is not in `QERTYFGZXC`, so `H` cleanly triggers only stance side switch (via `useKeyboardControls`, which checks `!isExecutingTechnique`).
- **Vital points overlay**: `v` in `ControlMapper` and `V` in CS3D's overlay listener (`CS3D:382`) — `V` works via CS3D's direct listener (`overlayVisible` toggle + `menu_select` sound); `ControlMapper`'s `vital_points_overlay` action emitted by `useKeyboardControls` has no `case` in `onAction`.
- **Pause**: `["escape", "m"]` in `ControlMapper` — **`Escape` works** (`CS3D:2140` calls `handlePause`/`handleResume` and runs even while paused); **`M` does not pause** because `useKeyboardControls` emits `onAction("pause")` and CS3D's `onAction` switch lacks `case "pause"`.
- **Recovery when grounded** (`useKeyboardControls:258–288`): `Space` = `recovery_quick`, `R` or `Enter` = `recovery_roll` (costs stamina via `balanceSystem.applyRecoveryCost`, falling back to `recovery_quick` and `menu_error` SFX if stamina insufficient), `Shift` = `recovery_defensive`; all other `useKeyboardControls` inputs return early while `ground_*` state is active (`if grounded... return` at `:288–290`). Note `useTechniqueSelection`'s listener does **not** check grounded state (only `enabled` prop which omits `isGrounded`), so grounded `R` or `Space` can also attempt a technique via `useTechniqueSelection` in the same keypress unless rejected by `handleAttack` guards.
- **Mobile Touch**: virtual D-pad dispatches real `new KeyboardEvent("keydown" \| "keyup", ...)` on `window` (`CS3D:1708+`, keys `w/a/s/d` with `code` `KeyW` etc., `bubbles: true, cancelable: true`) so `usePlayerMovement` moves the fighter identically to physical keys (touch gestures `swipe-right`…`two-finger-tap` are also handled at `CS3D:1788`–`1806`).

### Verified Control Conflicts (Why Rating Is 6/10)

1. **`Space` can schedule two strikes on one press**: `useKeyboardControls` maps `Space` → `attack` → CS3D `onAction("attack")` (`CS3D:1605–1607` → `techniqueSelection.executeTechnique()` → `onTechniqueExecute(tech)` → `handleAttack(tech)`) **and** CS3D's own `handleCombatInput` (`CS3D:2184`) runs `handleAttackWithFeedback()` → `handleAttack()` (default stance KT technique). `handleAttack` guards `isExecutingTechnique`, but both paths run inside the same native `keydown` dispatch before React commits `setExecutingTechnique(true)` — so both can pass the closure guard and register two peak-time `resolveAttack` timers. Also, CS3D's direct `handleAttack` path bypasses `useTechniqueSelection` cooldowns. Neither `CS3D` `handleCombatInput` nor `useKeyboardControls` checks `e.defaultPrevented` (`useTechniqueSelection` checks it but ignores `Space` anyway).
2. **`F` overlap**: executes technique index `5` (6th technique in `QERTYFGZXC`) via `useTechniqueSelection` **and** calls `handleStanceSideSwitch(0)` via CS3D `handleCombatInput` — both on one `F` press (CS3D `handleCombatInput` ignores `defaultPrevented` which `useTechniqueSelection` sets on `F`).
3. **`1–8` stance keys double-fire effects**: `useKeyboardControls` handles stance key via `onStanceChange` → `handleStanceChangeWithAnimation` (`CS3D:1418`, which calls `handleStanceSwitch` + stance transition animation and `playSFX("stance_change")` from `useKeyboardControls` itself at `:325`), then CS3D's `handleCombatInput` (`CS3D:2180`) calls `handleStanceSwitch` again (duplicate `자세 변경` message, duplicate `STATUS_EFFECT` VFX, extra `playStanceChangeSound()`). Pressing the key of the **already active** stance still runs CS3D's `handleStanceSwitch` even when `useKeyboardControls` deliberately skipped it with `menu_error` (`:301–309`).
4. **Tutorial doc drift**: `ControlsScreen3D` and `CONTROLS.md` should be reconciled with these exact live bindings (`B` vs `Shift`, `H` vs `F`, `M` non-pause, `V` via direct listener).

These keyboard listener overlaps belong to the existing input architecture rather than the animation-timing code — they are documented here with exact code locations so they can be consolidated into one unified input router in a focused follow-up.

---

## 🧪 Testing & Quality Metrics

> **Freshness statement (December 22, 2026)**: Every coverage percentage and test count in this section comes from **`vitest run --coverage`** (`npm run coverage`) executed on this exact source and test tree on December 22, 2026. Exit code **`0`**, zero failed test files, zero failed test cases. Raw artifacts are in `build/coverage/coverage-summary.json` and `build/coverage/` HTML/lcov reports (`build/` is gitignored and not committed). Zero `.ts`/`.tsx` source or test files were modified after coverage started (all subsequent writes were Markdown drafts and this report).

### Quality Gates (all executed locally on current code — December 22, 2026)

| Gate | Command | Result (measured Dec 22, 2026) | Status |
|------|---------|-------------------------------|--------|
| Source type check (TypeScript 7) | `npm run check` (`tsc7 -b`) | Exit `0` (clean, zero errors) | ✅ Pass |
| Test type check | `npm run check:test` (`tsc7 -p tsconfig.test.json --noEmit`) | Exit `0` (clean, zero errors) | ✅ Pass |
| ESLint strict warnings | `npx eslint --max-warnings 0` on all **19** modified `.ts`/`.tsx` files in `src/` | Exit `0` (`0` errors, `0` warnings) | ✅ Pass |
| Unit & component tests (with coverage) | `npm run coverage` (`vitest run --coverage`) | **457 / 457** test files passed; **11,879 passed, 0 failed, 22 skipped** (11,901 total); exit code `0` | ✅ Pass |
| Production build | `npm run build` | Exit `0` (`✓ built in 2.58s`, `1,011` modules transformed); one JS chunk (`2,719.41` kB printed by Vite) and one CSS file (`25.37` kB); prints `chunks larger than 1500 kB` warning | ✅ Pass (with bundle size warning) |

**CI workflows on pull requests**: GitHub Actions runs `unit-tests`, `e2e-tests` (Cypress), `build-validation`, CodeQL (`Analyze (javascript-typescript)`), `Capture UI/UX Screenshots`, `Run Accessibility Tests with axe-core`, `Validate WCAG AA Color Contrast`, `dependency-review`, `audit-assets`, and `Detect unused files, exports & dependencies`. On December 22, 2026 all 14 of those checks passed on the pushed PR commit `6bd7cdb` (`gh pr checks` output verified: `e2e-tests` passed in `7m43s` confirming browser-driven E2E flows run successfully in Chromium CI, `unit-tests` passed in `3m29s`). Live CI status for every pushed commit is on the PR Checks tab.

### Test Statistics (measured December 22, 2026)

- **Test files**: **457** passed out of **457** test files (`457` files under `src/` have `.test.` in their filename — matching Vitest's count). An additional `2` non-test helper/fixture files live inside `__tests__` directories, bringing total `__tests__` or `.test.` `.ts`/`.tsx` files in `src/` to `459`.
- **Test cases**: **11,879 passed**, **0 failed**, **22 skipped**, **11,901 total**. Duration of full coverage run: **`693.33s`** (`~11m 33s`). Vitest's reported time breakdown: `environment` **47%** (`jsdom` created `457` times — `277.49s` total environment creation), `tests` **20%**, `import` **18%**, `setup` **9%**, `worker` **3%**, `transform` **2%**.
- **Selected test suites (exact counts from Vitest lines in coverage run)**:
  - `animation-catalog-validation.test.ts`: **190 tests**
  - `AnimationRegistry.test.ts`: **93 tests**
  - `BasicAnimations.test.ts`: **58 tests**
  - `StanceLocomotionAnimations.test.ts`: **54 tests** (includes 17 half-stride/sole-grounding cases from this review)
  - `useCombatActions.test.ts`: **54 tests** (includes new wall/corner separation test)
  - `useAICombat.test.ts`: **42 tests** (includes 8-stance engagement sims, Hacker observation test, and new retreat-fallback test)
  - `useSkeletalAnimation.test.ts`: **42 tests**
  - `CombatScreen3D.test.tsx`: **20 tests**
  - `fighterCostume.test.ts`: **5 tests**
  - `PhilosophyScreen3D.test.tsx`: **5 tests**

### New Regression Tests Added in This Review (folded into existing test files — 0 net new files in repository)

| Existing Test File | New Test Cases Added | What They Assert |
|--------------------|---------------------:|------------------|
| `src/systems/animation/catalogs/StanceLocomotionAnimations.test.ts` | +17 runtime tests (`it.each` 8 half-stride mirror-pair checks + 8 stitched-cycle seam checks + 1 five-archetype FK sole check) | Each walk clip has `loop === false` and ends on opposite-foot positions mirror-matching its mirrored start (`<2cm` foot-position match); stitched full cycle under the hook's mirror seam pattern has max foot displacement `<3.5 cm/10ms` (eliminating old `14.23 cm/10 ms` foot snap on `walk_geon`); support boot sole stays in `[-0.03, 0.02]` m on all 5 archetypes measured via `createScaledHumanoidRig` + `createFighterCostume` + `getBootSupportHeight` |
| `src/components/screens/combat/hooks/useCombatActions.test.ts` | +1 test | `moveAIPlayer` with human pinned at 5 wall/corner coordinates (`±worldWidthMeters/2`, `±worldDepthMeters/2`) keeps AI inside arena bounds and ≥`0.649m` (`hypot`) from human |
| `src/components/screens/combat/hooks/useAICombat.test.ts` | +1 test | `RETREAT` decision with `targetPosition` omitted returns away-side `retreat` targets (`y > 1` when AI starts at `y=1` north of human at `y=0`) and increases AI–human distance by `>0.5m` |

All other test edits in this review strengthened existing suites (additions to `AnimationRegistry.test.ts` → 93 tests, `fighterCostume.test.ts` → 5 tests, `CombatScreen3D.test.tsx` → 20 tests, and engagement/cost/playback cases in `useAICombat.test.ts` and `useCombatActions.test.ts`) without adding any new standalone test files. Repository working diff relative to starting commit is **modified files only (`20` modified files: `19` source/test files under `src/` + this `game-status.md`; `0` added files, `0` deleted files — verified by `git diff` name-status summary)**.

### Overall Test Coverage (measured V8, December 22, 2026)

Both the Vitest CLI `All files` summary table (`statements 73.84`, `branches 67.68`, `functions 73.28`, `lines 74.65`) and `build/coverage/coverage-summary.json` `total` agree exactly:

| Coverage Metric | Covered / Tracked Units | Percentage | Target Context |
|-----------------|-------------------------|-----------:|----------------|
| **Lines** | 18,327 / 24,548 | **74.65%** | ISMS long-term target `80%` cited in `vitest.config.ts` comment (`5.35` percentage points short); `75%` minimum cited for new/changed files |
| **Branches** | 10,451 / 15,441 | **67.68%** | Target `70%` in `vitest.config.ts` comment (`2.32` percentage points short) |
| **Functions** | 3,498 / 4,773 | **73.28%** | — |
| **Statements** | 18,849 / 25,525 | **73.84%** | — |

**How to read the denominators (`wc -l` physical lines vs V8 tracked lines)**:
- V8 coverage counts **executable instrumented line entries**, not physical source lines. Example: `CombatScreen3D.tsx` is `2,917` physical lines on disk, while V8 tracks **`737`** executable line units in it (`400` covered → **`54.27%`** line coverage). `CombatSystem.ts` is `1,585` physical lines with **`268`** V8-tracked executable lines (`245` covered → **`91.41%`** per summary `pct`).
- Big constant arrays explain tiny line denominators: `VitalPointsData.ts` is `1,782` physical lines, but the exported `VITAL_POINTS_DATA` array spans lines `38` to `1744`. V8 maps that single declaration to a small number of executable line entries (only **`6`** tracked executable lines in the file!). `VitalPointsData.ts` measures **`16.66%` lines (`1/6` lines covered, Istanbul `pct` truncates at two decimals)** because runtime code (`VitalPointSystem.ts`, `KoreanVitalPoints.ts`) imports `VITAL_POINTS_DATA` (covering the array declaration), whereas Vitest tests never invoke `getVitalPointsByRegion` or `getTotalVitalPointsCount` directly from `VitalPointsData.ts` (`0/4` functions called → `0/2` tracked branch outcomes). So `16.67%` on that one constant file is an artifact of declaration-array mapping plus uncalled filter helpers — not missing vital-point records.
- `coverage-summary.json` contains **`494`** instrumented source files: `src/systems/` has `174` of ~`175` non-test `.ts`/`.tsx` files instrumented (pure type/barrel files with no executable statements are omitted or contribute 0 lines), `src/systems/ai/` has all `8` non-test files instrumented, and `src/systems/animation/` has all `84` non-test files instrumented.
- Of those `494` instrumented files, **`334`** have ≥80% line coverage, **`36`** have `60–79.99%`, and **`124`** have `<60%`.
- In `vitest.config.ts`, global coverage `thresholds` are **commented out** — coverage is reported, not enforced by failing Vitest on threshold breaches (exit code `0` reflects zero test failures, not a threshold gate).

**Coverage on modified non-test source files**: the **13 non-test `.ts` application files modified in this work** (excluding the 6 modified `.test` files and excluding this `.md` report) have combined measured coverage of **77.99% lines** (`2,275 / 2,917` executable lines) and **69.36% branches** (`1,569 / 2,262` branch paths) — above the `75%` changed-file lines guideline and `0.64` percentage points under `70%` branches. Per-file line coverage among those 13 files ranges from `27.27%` on data-heavy `src/data/techniqueMappings.ts` (`6/22` executable lines covered) up to `100%` on `BasicAnimations.ts` and `StanceLocomotionAnimations.ts` (`catalogs/index.ts` is a pure re-export barrel with `0` tracked executable lines, excluded from weighted totals which sum `covered`/`total` directly).

### System-Specific Coverage (computed from `coverage-summary.json`)

Directory aggregates sum `covered` and `total` counters across all instrumented files under each prefix (`round(100 × sumCovered / sumTotal, 2)`); small `0%` branch cells on tiny constant sets have tiny denominators as noted. Single-file rows in the following table read `pct` verbatim from `coverage-summary.json` (which truncates at two decimals — explained directly below that table).

| Area / File Prefix | Tracked Executable Lines | Lines % | Branches % | Assessment |
|-------------------|-------------------------:|--------:|-----------:|------------|
| **Overall (`total`)** | **24,548** | **74.65%** | **67.68%** | 🟡 Near 75% lines (`74.65%`); branches `67.68%` |
| `src/systems/` | 9,740 | **90.42%** | **83.57%** | ✅ Strong |
| `src/systems/animation/` | 5,596 | **92.57%** | **86.1%** | ✅ Very strong |
| `src/systems/ai/` | 832 | **88.7%** | **80.94%** | ✅ Strong |
| `src/systems/combat/` (subfolder combat systems) | 869 | **87.8%** | **79.47%** | ✅ Strong |
| `src/systems/physics/` | 453 | **90.07%** | **90.37%** | ✅ Very strong |
| `src/hooks/` (global hooks) | 1,029 | **90.48%** | **76.44%** | ✅ Strong lines |
| `src/audio/` | 957 | **88.09%** | **75.83%** | ✅ Strong |
| `src/components/shared/` (incl. shared 3D models) | 3,843 | **60.08%** | **56.37%** | 🟡 Moderate |
| `src/components/screens/` (all screens) | 6,003 | **54.97%** | **56.24%** | 🟠 ~55% lines |
| — `combat` screen directory (screen + hooks + subcomponents) | 3,991 | **50.14%** | **50.62%** | 🟠 Weakest area; screen container brings average down |
| — `training` screen directory | 963 | **55.87%** | **54.64%** | 🟠 Below 60% |
| — `endscreen` directory | 325 | **55.69%** | **57.1%** | 🟠 Moderate (~56%) |
| — `intro` screen directory | 344 | **75.58%** | **75.35%** | ✅ Above 75% |
| — `philosophy` screen directory | 143 | **78.32%** | **78.18%** | ✅ Strong |
| — `controls` screen directory | 237 | **87.76%** | **67.28%** | 🟢 High lines (~88%), moderate branches (~67%) |
| `src/utils/` | 1,979 | **69.38%** | **65.44%** | 🟡 Below 75% |
| `src/data/` (4 non-barrel `.ts` data modules instrumented) | 83 | **78.31%** | **46.15%** | 🟡 `techniqueMappings.ts` `27.27%` pulls lines/branches down; `archetypeClothing.ts` & `archetypePhysicalAttributes.ts` `100%`, `techniques.ts` `92.85%` |
| `src/constants/` (2 files, `89` tracked lines) | 89 | **88.76%** | **0%** | Lines strong; `0%` branch is `0/5` branch slots (`tB = 5`) on 2 small constant files |

### Key Files Coverage (exact `pct` from `coverage-summary.json`)

| File | Lines % | Branches % | Functions % | Physical Lines |
|------|--------:|-----------:|------------:|---------------:|
| `CombatScreen3D.tsx` | **54.27%** | **42.82%** | 60.41% | 2,917 |
| `DecisionTree.ts` | **86.97%** | **81.96%** | 96.36% | 2,537 |
| `useAICombat.ts` | **81.95%** | **60%** | 90.47% | 1,801 |
| `useCombatActions.ts` | **88.97%** | **73.31%** | 94.87% | 1,511 |
| `CombatSystem.ts` | **91.41%** | **87.37%** | 90.9% | 1,585 |
| `src/systems/combat/PainResponseSystem.ts` | **100%** | **95.83%** | 100% | 549 |
| `StanceAttackAnimations.ts` | **97.89%** | **98.82%** | 100% | 3,532 |
| `StanceLocomotionAnimations.ts` | **100%** | **100%** | 100% | 990 |
| `BasicAnimations.ts` | **100%** | **100%** | 100% | 565 |
| `AnimationRegistry.ts` | **83.09%** | **79.1%** | 100% | 1,204 |
| `AnimationHitTiming.ts` | **95%** | **92.85%** | 100% | 1,747 |
| `SkeletonRig.ts` | **80.35%** | **50.76%** | 89.18% | 1,737 |
| `PhysicalReachCalculator.ts` | **86.27%** | **90.47%** | 100% | 540 |
| `src/systems/vitalpoint/VitalPointsData.ts` | **16.66%** (`1/6` tracked lines) | **0%** (`0/2` branches) | **0%** (`0/4` funcs) | 1,782 |
| `AudioManager.ts` | **79%** | **66.89%** | 75.92% | 801 |
| `TrainingScreen3D.tsx` | **59.37%** | **29.22%** | 50.72% | 1,073 |
| `IntroScreen3D.tsx` | **64.64%** | **62.16%** | 61.53% | 612 |

*Note on `pct` precision*: single-file percentages above read `lines.pct`, `branches.pct`, and `functions.pct` verbatim from `coverage-summary.json`, which uses Istanbul's truncation-to-two-decimals convention (e.g., `AudioManager.ts` `207/262` = `79.0076%` reported as `pct: 79`, and `CS3D` `224/523` = `42.8298%` reported as `42.82`). Directory aggregates in the table above sum `covered`/`total` and round to 2 decimals, as stated in their caption.

*(`SkeletonRig.ts` branches `50.76%` reflects optional/fallback bone-chain branch paths not taken by standard humanoid rig fixtures, while function coverage is `89.18%`.)*

### Test Quality Indicators & Areas Needing More Tests

**Strengths**:
- `AnimationRegistry.test.ts` (93 tests) asserts real structural and timing invariants (`193` canonical AT timing completeness, peak keyframe positions, `loop` flags, recovery bounds, stance walks and Korean names).
- Engagement tests run real `CombatSystem` instances (not mocked damage numbers) with deterministic seeded PRNG, asserting measured `hitsLanded`, action logs, and minimum body distances across simulated 15–20 s fights.
- Grounding tests use real `SkinnedMesh` fighter costume geometry and `getBootSupportHeight` rather than inspecting keyframe arrays in isolation.
- Timing tests use Vitest fake timers to prove **no damage before `peakTime`** and **exactly one `resolveAttack` at `peakTime`**.

**Gaps to close next (prioritized)**:
1. Raise `CombatScreen3D.tsx` coverage from **54.27% lines / 42.82% branches** toward 75%+ with behavioral tests for keyboard `keydown` branches, pause/resume flows, round transitions, and AI `executeAIActionCallback` branches (`defend`, `retreat`, `circle`, `feint`, low-resource fallbacks).
2. Raise Training screen branch coverage (`TrainingScreen3D.tsx` branches currently `29.22%`) and clean up React console warnings seen in test logs (non-boolean `transparent` attribute warning in `TrainingScreen3D` tests, `act(...)` warnings in some suites).
3. Add unit calls for `getVitalPointsByRegion` and `getTotalVitalPointsCount` in existing vital-point tests — and note `getVitalPointsByRegion` (`VitalPointsData.ts:1746–1767`) uses simplified string-prefix matching over `VITAL_POINTS_DATA` (`// This is a simplified implementation - in production you'd map IDs to regions properly` comment at `:1750`).

---

## 🏗 Technical Architecture – 6.5/10

- **Stack**: React + TypeScript, Three.js via `@react-three/fiber` (`useFrame` loop, `<Canvas>`), `SkinnedMesh`/`Skeleton` with procedural fighter costume (`src/components/shared/three/models/fighterCostume.ts`), built by **Vite 8.4.5** (rolldown bundling — build log prints `vite v8.4.5`, `build.rolldownOptions.output.codeSplitting` hint, `[plugin builtin:vite-reporter]`); unit tests via Vitest (`jsdom` environment), E2E via Cypress (`e2e-tests` workflow in CI).
- **Architecture strengths**:
  - Domain logic separated under `src/systems/`: `CombatSystem.ts` (`resolveAttack`, `applyCombatResult`) and `src/systems/combat/` (`PainResponseSystem`, `ConsciousnessSystem`, `BalanceSystem`, `GrappleSystem`, `LimbExposureSystem` [unwired live]), `src/systems/vitalpoint/`, `src/systems/trigram/` (technique catalogs for the 8 stances), `src/systems/animation/` (`catalogs/`, `builders/`, `core/`), `src/systems/ai/`, `src/systems/physics/` (`PhysicalReachCalculator.ts`, `CollisionDetection.ts`, knockback physics). Technique data lives in trigram/archetype modules and `src/data/techniques.ts` (`src/data/` has 5 non-test `.ts` files including barrel `index.ts`, 4 of which are instrumented in coverage summary).
  - Hook boundaries isolate animation state (`usePlayerAnimation`, `useSkeletalAnimation`), combat mutation (`useCombatActions`), AI decisions (`useAICombat`), and technique hotkeys (`useTechniqueSelection`).
  - Shared fighter components (`Player3DWithTransitions` → `SkeletalPlayer3D`, 548 lines) encapsulate `SkinnedMesh` + `fighterCostume` + hand poses + `useSkeletalAnimation`.
- **Architecture weaknesses**:
  - Monolithic files (`StanceAttackAnimations.ts` `3,532` lines — parametric clip builders; `DecisionTree.ts` `2,537`; `CombatScreen3D.tsx` `2,917`; `useAICombat.ts` `1,801`; `AnimationHitTiming.ts` `1,747`; `SkeletonRig.ts` `1,737`).
  - Overlapping technique-to-animation mapping modules:
    - `src/data/techniqueMappings.ts` (275 lines — `getAnimationTypeForTechnique` and animation-to-type maps — `27.27%` line coverage in coverage run).
    - `src/systems/animation/core/TechniqueAnimationMapping.ts` (1,188 lines — actively imported by `AnimationRegistry.ts`, `useTrainingActions.ts`, `GamTechniques.ts`, `GanTechniques.ts`).
    - `src/systems/animation/core/TechniqueAnimationMapper.ts` (1,119 lines — only referenced outside itself via barrel `src/systems/animation/core/index.ts`; 0 direct non-test importers).
  - Two separate combat timing pipelines: `useCombatActions` (`hitWindow.peakTime` ms timer + `CombatSystem.resolveAttack`) vs Training's `useTrainingActions` (`frame >= attack.impactFrame` at `useTrainingActions.ts:151` from `src/utils/attackPresentation.ts` — `impactFrame = Math.round(frames * 0.4)` on `Math.max(1, Math.round(duration * TARGET_ANIMATION_FPS))` frame grid).
  - Four input listener mechanisms in `CombatScreen3D` (see Control section).

### Build Status (Measured December 22, 2026)

- `npm run build` exited `0` on current code: `vite v8.4.5` — `1,011 modules transformed`, `✓ built in 2.58s`, service worker version updated (`0.7.148`).
- Output in `dist/` (measured via Python `os.path.getsize` and `gzip.compress(..., compresslevel=9)` on the generated files):
  - JavaScript: **1** `.js` chunk in `dist/assets/` (`index-CQoRvj.js`) — **2,719,418** bytes raw (`2655.68` KiB; Vite CLI prints `2,719.41 kB`) and **701,367** bytes gzipped (`≈701.37` kB decimal).
  - Stylesheet: **1** `.css` file in `dist/assets/` (`game-ByQFGM.css`) — **25,377** bytes (`≈24.78` KiB = `25.38` kB decimal; gzip `5,429` bytes).
  - `dist/index.html` — **`13,724`** bytes (`13.72` kB decimal). *(Bundler printed an informational note about `./sw-register.js` script tag without `type="module"` and `./critical.css` resolved at runtime — both intentional non-bundled public assets, build still exits `0`.)*

---

## 📂 File Structure Analysis

### Code Volume (computed from `src/` on December 22, 2026)

- **All `.ts`/`.tsx` files in `src/`**: **981** files totaling **368,887** physical lines.
  - Production non-test files (excluding `.test.`, `.spec.`, and `__tests__/`): **522** files, **195,003** lines.
  - Test files and `__tests__` files: **459** files, **173,884** lines (`457` files have `.test.` in their filename — matching the exact `457` test files Vitest ran).
- **Components source** (`src/components/` production non-test files): **228** files totaling **62,595** physical lines.
- **Systems source** (`src/systems/` production non-test `.ts` files): **175** files totaling **96,805** physical lines.
- **Screens**: 6 primary 3D screens (`src/components/screens/intro`, `combat`, `training`, `controls`, `philosophy`, `endscreen`) plus shared Three.js fighters/effects/UI under `src/components/shared/three/`.
- **Note on old line-count claims in other docs**: references in `game-design.md` or older docs to historical lengths of `game-status.md` describe earlier report versions. Use `wc -l game-status.md` for the live length of this report.

### Line Counts — Key Files (measured December 22, 2026)

| File | Physical Lines |
|------|---------------:|
| `src/systems/animation/catalogs/StanceAttackAnimations.ts` | 3,532 |
| `src/components/screens/combat/CombatScreen3D.tsx` | 2,917 |
| `src/systems/ai/DecisionTree.ts` | 2,537 |
| `src/components/screens/combat/hooks/useAICombat.ts` | 1,801 |
| `src/systems/vitalpoint/VitalPointsData.ts` | 1,782 |
| `src/systems/animation/core/AnimationHitTiming.ts` | 1,747 |
| `src/systems/animation/builders/SkeletonRig.ts` | 1,737 |
| `src/systems/CombatSystem.ts` | 1,585 |
| `src/components/screens/controls/ControlsScreen3D.tsx` | 1,566 |
| `src/components/screens/combat/hooks/useCombatActions.ts` | 1,511 |
| `src/systems/animation/core/AnimationRegistry.ts` | 1,204 |
| `src/systems/animation/core/TechniqueAnimationMapping.ts` | 1,188 |
| `src/systems/animation/core/TechniqueAnimationMapper.ts` | 1,119 |
| `src/components/screens/training/TrainingScreen3D.tsx` | 1,073 |
| `src/systems/animation/catalogs/StanceLocomotionAnimations.ts` | 990 |
| `src/audio/AudioManager.ts` | 801 |
| `src/components/screens/philosophy/PhilosophyScreen3D.tsx` | 702 |
| `src/components/screens/intro/IntroScreen3D.tsx` | 612 |
| `src/systems/animation/catalogs/BasicAnimations.ts` | 565 |
| `src/systems/combat/PainResponseSystem.ts` | 549 |
| `src/components/shared/three/models/SkeletalPlayer3D.tsx` | 548 |
| `src/systems/physics/PhysicalReachCalculator.ts` | 540 |
| `src/components/screens/endscreen/EndScreen3D.tsx` | 448 |
| `src/systems/animation/core/RecoveryPhaseEnhancer.ts` | 421 |
| `src/hooks/useTechniqueSelection.ts` | 340 |
| `src/systems/combat/SlowMotionController.ts` (not wired at runtime) | 292 |
| `src/data/techniqueMappings.ts` | 275 |
| `src/hooks/useSkeletalAnimation.ts` | 250 |

---

## ⚡ Performance Metrics & Benchmarks

**Category Rating: 3/10** (bundle budgets missed severely; live browser FPS is ⛔ unverified — details below).

**Rating rationale**: live WebGL FPS and frame-time percentiles in a browser GPU session are **⛔ Unverified locally** (unit tests use jsdom with mocked `WebGLRenderer`; CI `e2e-tests` verifies flows run without crashing, not sustained 60 FPS frame budgets). This category receives an explicit numeric `3/10` rating based on **measured bundle-size engineering** — a single un-split JS chunk far exceeding the repository's own performance budget — rather than on invented FPS numbers.

### Performance Budget (`budget.json`, path `"/*"`)

Exact entries read from repository `budget.json` (Lighthouse budget format — `timings` in ms except CLS unitless; `resourceSizes` budgets in KB units per Lighthouse convention):

| Metric / Resource | Budget Value | Measured Result Here | Status |
|-------------------|-------------:|----------------------|:------:|
| Interactive (`interactive`) | `6,000` ms | ⛔ Lighthouse not run locally | ⛔ Unverified |
| First Contentful Paint (`first-contentful-paint`) | `3,500` ms | ⛔ Lighthouse not run locally | ⛔ Unverified |
| Largest Contentful Paint (`largest-contentful-paint`) | `4,000` ms | ⛔ Lighthouse not run locally | ⛔ Unverified |
| Total Blocking Time (`total-blocking-time`) | `1,600` ms | ⛔ Lighthouse not run locally | ⛔ Unverified |
| Cumulative Layout Shift (`cumulative-layout-shift`) | `0.1` | ⛔ Lighthouse not run locally | ⛔ Unverified |
| Speed Index (`speed-index`) | `5,000` ms | ⛔ Lighthouse not run locally | ⛔ Unverified |
| Script size (`resourceSizes.script`) | `180` KB | JS bundle = 2,719,418 bytes raw / 701,367 bytes gzip (`701.37` kB decimal) | 🔴 Over by **15.11×** raw and **3.90×** gzipped |
| Image size (`resourceSizes.image`) | `200` KB | Images are external `public/` `.png`/`.webp` files, not inlined into JS — runtime transfer sum ⛔ not measured by Lighthouse here | ⛔ Runtime load unmeasured |
| Stylesheet size (`resourceSizes.stylesheet`) | `50` KB | CSS = 25,377 bytes (`≈24.78` KiB = `25.38` kB decimal) | ✅ Within budget |
| Document size (`resourceSizes.document`) | `20` KB | `dist/index.html` = `13,724` bytes (`13.72` kB decimal) | ✅ Within budget on raw bytes |
| Font size (`resourceSizes.font`) | `50` KB | Fonts loaded at runtime from `public/` — not bundled into the JS chunk | ⛔ Runtime font transfer not measured |
| Total resource size (`resourceSizes.total`) | `500` KB | JS alone is `≈701.37` kB gzipped (and ~2.72 MB raw), exceeding `500` kB before any CSS, HTML, font, or image | 🔴 Over budget from JS alone |
| Third-party count (`resourceCounts`) | `59` | ⛔ Lighthouse runtime count not run locally | ⛔ Unverified |

*Comparison note*: Lighthouse `resourceSizes` budgets evaluate over-the-wire transfer bytes. Showing both raw and gzipped JS sizes side by side avoids ambiguity: comparing raw minified bytes against `180,000` gives `15.11×`, and comparing gzip-compressed bytes (`701,367` B) against `180,000` gives `3.90×`. Either way the single chunk is far above budget.

### Frame Rate & Runtime Performance Indicators

- **Live FPS**: ⛔ **Not measured** on desktop or mobile GPU in this environment. (CI `e2e-tests` passing confirms browser-driven gameplay flows function end-to-end, not a frame-budget measurement.)
- **Animation loop safeguards** (present in code): `MAX_VISUAL_DELTA = 1/30` in `useSkeletalAnimation.ts` clamps per-frame visual `delta`; `CS3D` `AnimationUpdater` also clamps `safeDelta = min(delta, 1/30)`; `performanceMonitor.recordFrame(...)` measures pose update cost (`PerformanceMonitor.ts` line coverage `86.3%`).
- **Frame-rate side effects of code design**: `AnimationStateMachine.update` (`src/systems/animation/core/AnimationStateMachine.ts:957–963`) uses `if (this.timeAccumulator >= frameDuration) { this.frameIndex++ ... }` (single `if`, not `while`) — advances at most 1 animation frame per update call, so low-FPS clients stretch `ATTACK` state duration. AI movement (`moveAIPlayer`) updates position in steps per AI movement action decision rather than continuous per-frame velocity integration.
- **Test-suite performance**: coverage run spent **47%** (`277.49s` of `693.33s`) creating 457 fresh `jsdom` environments; Vitest log itself suggests evaluating `pool: 'vmThreads'` (test carefully with full suite comparison before adopting).

### Optimization Priorities

1. **Code-split `dist/assets/index-*.js`** via route-level `React.lazy(() => import(...))` for non-initial screens (Training, Philosophy, Controls, EndScreen) and splitting large vendor/application chunks with `build.rolldownOptions.output.codeSplitting` in `vite.config.ts`. Goal: initial route JS transfer close to `180` KB script budget and `500` KB total budget.
2. Run Lighthouse against `budget.json` on a production preview server and record real desktop/mobile FPS with `PerformanceOverlay3D` (toggled via `F9` in dev) and `PerformanceMonitor`.
## 🔧 Technical Debt & Outstanding Work (Q1 2026)

**Posture summary**: core combat math, canonical timed strikes, peak-synchronized damage/VFX/audio, AI engagement and spacing, and two-bone IK grounding work in code and tests (`11,879` passing test cases). What separates this from a polished fighting game is a specific list of **unwired subsystems, input listener collisions, defensive placeholders, and bundle bloat** — itemized below with exact locations and fix paths.

### Priority Debt Table (Ratings in this report reflect these gaps)

| Priority | Debt Item | Verified Code Evidence (file:line) | Player / Engineering Impact | Recommended Fix |
|----------|-----------|------------------------------------|-----------------------------|-----------------|
| **P0 – Critical for combat realism** | Blocking is cosmetic (`isBlocked: false`) | `src/systems/CombatSystem.ts` hardcodes `isBlocked: false` at `:267, :284, :304, :353, :382, :413, :465, :1470, :1500` (and `:1571` `partialResult.isBlocked ?? false` where partial result does not set it) | Pressing `B` or `Shift` plays block pose, HUD text, `playBlockSound`, and `isBlocking` for 1 s, but hits still deal full damage (`Defend / Block Animations` = `3/10`) | Resolve block/parry outcome from defender's `isBlocking` / defensive state inside `resolveAttack`, return `isBlocked: true`, reduce/negate HP damage and apply guard stamina cost |
| **P0 – Dead live counter loop** | Limb-exposure `counterOpportunity` never populated in AI context | `DecisionTree.ts` reads `context.counterOpportunity` (`:768–780`, `evaluateLimbExposureCounter` at `:1324`, referenced `:776, :880`); `useAICombat.ts` has `0` occurrences of `counterOpportunity` in `buildCombatContext`. `AICounterAttackIntegration.ts` (consumer of `LimbExposureSystem`) is imported by 0 runtime hooks/screens (only barrel export in `src/systems/combat/index.ts` and `LimbExposureIntegration.test.ts`), and has TODOs at `:75, :98` for missing `PlayerState` fields | Entire limb-exposure counter feature (`2/10` in realism matrix, `0%` live integration) only exists in isolated unit tests; AI never counter-attacks exposed limbs via this path | Extend live combat/`PlayerState` context with limb exposure state (or compute from `PlayerState` `isBlocking`/attack state), wire `LimbExposureSystem` in the combat loop, populate `context.counterOpportunity` in `useAICombat` |
| **P1 – Input integrity** | Multiple overlapping `window` `keydown` listeners with real conflicts | `useKeyboardControls` (`src/hooks/useKeyboardControls.ts:237–486`), `useTechniqueSelection` (`src/hooks/useTechniqueSelection.ts:285–325`), CS3D `handleCombatInput` (`CS3D:2139–2195`), `usePlayerMovement` (`src/utils/inputSystem.ts`). Space can schedule two strikes before React commits `isExecutingTechnique`; `F` fires technique 6 and side-switch; `1–8` double-fires stance switch effects (and runs even on current stance); `M` and `vital_points_overlay` and `footwork_slide_left/right` and `move_*` have no `onAction` case | Double hits, unintended stance-side flips, duplicate messages/SFX, documented controls not working (`M`, rebinding technique letters) | Route all combat keys through one single `keydown` handler (or `ControlMapper` dispatch layer with a ref-based `executingRef` lock set synchronously), remove CS3D local duplicates for keys handled by hooks, keep only `Escape` global, align `ControlsScreen3D` docs |
| **P1 – Timing & pause integrity** | Wall-clock `setTimeout` strike timers vs frame-clamped animation clocks; timers not cancelled on pause | `useCombatActions.ts`: `scheduleStrikeAtPeak` uses `setTimeout(..., round(peakTime*1000))` (peak `hitTiming?.hitWindow.peakTime ?? 0.15` at `:562` and `:1058`, `?? 0.25` at `:1258`); timers stored in `pendingStrikeTimeoutsRef` and cleared on **unmount only**. Visual `delta` clamped to `1/30` in `useSkeletalAnimation` (`MAX_VISUAL_DELTA`) and `CS3D` `AnimationUpdater`; `AnimationStateMachine.update` (`src/systems/animation/core/AnimationStateMachine.ts:957–960`) advances `frameIndex` by at most 1 per call (`if`) | Pausing mid-windup (e.g. `Escape` during the 0.05–0.65 s window to peak) does **not** cancel the scheduled strike timer — damage can land behind the pause menu. Below 30 FPS visual strikes lag damage timing; below 60 FPS `isExecutingTechnique` lock can last up to ~2× clip duration at 30 FPS | Drive peak callbacks from animation clock crossing `peakTime` (`clipTimeSeconds` or `useSkeletalAnimation` time), or pause/cancel `pendingStrikeTimeoutsRef` when `isPaused` becomes true; change `AnimationStateMachine` frame step from `if` to `while` accumulator catch-up |
| **P1 – Unwired impact feel** | Hit-stop / slow-motion (`SlowMotionController`) never imported at runtime | `src/systems/combat/SlowMotionController.ts` (292 lines): `0` non-test importers outside its own file (not even re-exported by `src/systems/combat/index.ts`) | Heavy hits lack freeze-frame punch (`Hit-Stop / Slow-Mo Impact` = `1/10` in realism matrix) | Integrate `SlowMotionController` into combat hit resolution and scale `delta` in `AnimationUpdater` / `useSkeletalAnimation` (brief 50–80 ms hit-stop on heavy/vital hits) |
| **P1 – Misleading end-of-match & trauma UI values** | Hardcoded end-screen stats and `bloodLoss={0}` | `CombatScreen3D.tsx:1914–1918`: `combosExecuted: 0`, `perfectBlockCount: 0`, `avgReactionTimeMs: 600`, `vitalPointsHit: 0`, `effectiveStanceChanges: 0` (`TODO (Phase 2)`). `:2759`: `bloodLoss={0}` (`FIXME` — `bloodLoss` not on `PlayerState`) | `EndScreen3D` (component itself works well and has 8 test files) shows fabricated fixed statistics for how the player fought; `<PlayerStateOverlayHtml>`'s blood-loss display never updates (`bloodLoss={0}`; comment on `:2759` says `overlay will not display until implemented`) (`Trauma / Blood-Loss HUD` = `5/10`). Round/match score itself *does* work (`updateMatchScore`, `checkGameEnd` with `1.5s` transition timer). | Track real match counters in `PlayerState`/combat state (note `comboCount` already updates in a 2 s window at `useCombatActions.ts:601–604` — wire that real value instead of literal `0`), derive `bloodLoss` from existing bleeding injuries/body damage, remove dummy defaults |
| **P1 – Stale active VFX labels/positions** | `handleAITechnique` always uses `CRITICAL_HIT` on hit; all `addHitEffect` calls use striker ground position | `useCombatActions.ts:1278–1282`: `const effectType = result.hit ? HitEffectType.CRITICAL_HIT : HitEffectType.MISS; addHitEffect(effectType, latestPositions[1], result.hit ? 1.5 : 0.5);` (vs `handleAttack` `:583–588` and `handleAIAttack` `:1078–1079` using `getHitEffectType(result)`). `addHitEffect` positions use `latestPositions[0]` in player strike (`:588`, P1 is attacker) and `latestPositions[1]` in AI strikes (`:1079, :1282`, AI is attacker) | Every landed AI special technique renders a gold/critical burst even when `result.isCritical === false`; particles render at striker ground position rather than victim contact offset | Use `getHitEffectType(result)` consistently in `handleAITechnique`; pass defender position + technique hit offset (`calculateHitPosition(latestPositions[defIdx])` converted to 3D) to `addHitEffect` |
| **P2 – Data/anatomy mapping heuristics** | `Injury` records default to `TORSO` position; `BodyPart` HP uses keyword + `Math.random()` heuristic | `createInjuryFromDamage` (`useCombatActions.ts:170`, called on hits at `:625, :1105, :1308`) hardcodes `const bodyRegion = BodyRegion.TORSO;` (`:176` TODO `Extract from result when available`) → `getBodyRegionPosition(bodyRegion)` (`:188`), feeding local `player1Injuries`/`player2Injuries` rendered in CS3D (`CS3D:1337`, `:2461, :2471`). In `CombatSystem.ts` `applyCombatResult` (`:1055–1063`), `getBodyRegionFromTechnique` (`:1126–1210`) maps by English name/ID keyword (punch/strike/jab/cross/hook → `70% TORSO / 30% HEAD` via `Math.random()`, kick/leg/knee → random left/right leg, arm/shoulder/elbow → random left/right arm, default `TORSO`) | Wounds/trauma positions cluster on torso; body-part HP drains to random side (`legLeft` vs `legRight`) rather than the specific limb animated/targeted; `VitalPoint` interface lacks explicit `bodyRegion` (`CombatSystem.ts:947–950` comment notes string-matching heuristic for balance disruption too) | Add explicit `bodyRegion` (or target `BodyPart`) to `VitalPoint` metadata and pass `targetVitalPoint` body region through `resolveAttack` and `createInjuryFromDamage` |
| **P2 – Dead legacy action function** | `handleTechniqueExecute` exported but unused by live game | Defined at `useCombatActions.ts:785` (returned in hook object at `:1503`); 0 non-test callers. Contains `if (distance < 150)` (`:829`, pixel threshold against meter-scale positions where separation is `~0.65–2` m), immediate `HitEffectType.CRITICAL_HIT` at press (`:801`), and `800ms` timeout. Tested only by legacy block in `useCombatActions.test.ts` (`~:390–415`) | Dead code with misleading logic; tests pin obsolete behavior | Delete `handleTechniqueExecute` and retire/update its 2–3 dedicated tests once verified no external callers remain |
| **P2 – Dead / redundant mapping module** | `TechniqueAnimationMapper.ts` unused directly at runtime; 3 mapping files overlap | `src/systems/animation/core/TechniqueAnimationMapper.ts` (1,119 lines) imported by 0 non-test files except barrel `core/index.ts` (meanwhile `TechniqueAnimationMapping.ts` and `src/data/techniqueMappings.ts` are used) | ~2,900 lines across three technique→animation mapping files with different schemas (`impactFrame` vs `peakTime` vs mapping tables) | Consolidate on one canonical mapping source (or migrate `TechniqueAnimationMapper` consumers and delete/re-export narrow facade) |
| **P2 – Training vs Combat timing mismatch** | Training practice uses a different impact trigger than Combat | `src/utils/attackPresentation.ts:8–10` computes `impactFrame = Math.round(Math.max(1, Math.round(duration * TARGET_ANIMATION_FPS)) * 0.4)`; `useTrainingActions.ts:40,151` triggers impact when `frame >= attack.impactFrame` (40% of clip frames). Combat uses `hitWindow.peakTime` ms timer → `CombatSystem.resolveAttack` | Muscle-memory timing and impact cadence practiced in Training (`6.5/10`) do not exactly match Combat's `hitWindow.peakTime` (for example `JAB` peak is `0.15s` of `0.35s` duration ≈ 43%, others vary between 30–60%) | Unify `impactFrame` computation from `hitWindow.peakTime / duration` (or drive Training off the same `hitWindow.peakTime` seconds clock and shared `resolveAttack` helper) |
| **P2 – Animation content variety & root motion** | 280 canonical clips come from 10 parametric family templates; in-place bones | `CANONICAL_FAMILY_NAMES_KR` and `getCanonicalCombatFamily` in `StanceAttackAnimations.ts`: 10 families (`punch`, `pressure`, `elbow`, `kick`, `low_kick`, `knee`, `throw`, `grapple`, `block`, `parry`). Locomotion (`moveAIPlayer`/`usePlayerMovement`/`useCombatAttackMovement`) translates positions in code. Final keyframes must be `<0.01` rad zero-Euler to pass `validateRecoveryPhase` (`RecoveryPhaseEnhancer.ts`, 421 lines) | Moves in same family share motion DNA rather than unique forms; fighters snap position via code translation while feet animate in place; slight bind-pose dip before returning to guard | Expand distinct family variants with parameterized root offset curves and authored stance-return final keyframes (requires deliberate update to recovery validator/tests) |
| **P2 – Screen test coverage & coverage gate** | Screen code below coverage policy; global thresholds commented out | `CombatScreen3D.tsx` `54.27%` lines / `42.82%` branches; screens overall `54.97%` lines; `vitest.config.ts` thresholds commented out | UI integration regressions (like double `Space` strike) pass unit tests undetected | Add behavioral keyboard/round tests for CS3D and turn on staged coverage thresholds once coverage targets are reached |
| **P2 – Bundle size & code-splitting** | 1 un-split JS chunk `~2.72 MB` raw / `~701 kB` gzip | `npm run build` outputs single `dist/assets/index-CQoRvj.js` (`2,719,418` bytes raw, `701,367` bytes gzip) vs `budget.json` `180` KB script and `500` KB total budget | Slow initial download and JS parse/compile on mobile networks (Performance = `3/10`) | Route-level `React.lazy` code-splitting and `build.rolldownOptions.output.codeSplitting` vendor chunk separation |
| **P3 – Repo-wide documentation drift** | Other Markdown docs still quote superseded metrics | Verified by grep today (December 22, 2026): `FUTURE_ARCHITECTURE.md:38,62,66,141` and `docs/api/media/FUTURE_ARCHITECTURE.md` cite `9.4/10`, `73.17%`, `~27 TODO/FIXME` (stale numbers in *those* files). Other root docs (`README.md`, `SWOT.md`, `ROADMAP.md`, `development.md`, `VISION_2026_2034.md`, `game-design.md` and `docs/api/**` copies) cite values such as `~75%`/`72.34%`/`73.17%` coverage, `13/13 (100%)`, `51` techniques, `518` tests, or historical line counts for this file | Contributors or AI agents reading `README.md` / `FUTURE_ARCHITECTURE.md` see inconsistent figures (`51` techniques vs `66` KT / `82` UI IDs; `518` tests vs `11,879`; `9.4/10` vs `6/10` overall here) | Update the key summary numbers in root docs from this report's verified values in a dedicated docs-sync change (out of scope of freezing source for coverage measurement) |

### Non-Test `TODO` / `FIXME` Comments Audit (Exact Count Measured)

Searching all non-test `.ts`/`.tsx` files in `src/` (excluding `.test.`, `.spec.`, `__tests__`) for whole-word `TODO` or `FIXME` yields **exactly 16 hits in 9 files** on December 22, 2026:

| File | Line(s) | Count | Summary |
|------|---------|------:|---------|
| `src/components/screens/combat/CombatScreen3D.tsx` | `:1914, :1915, :1916, :1917, :1918` (5 `TODO`), `:2759` (1 `FIXME`) | 6 | Phase-2 placeholders for `combosExecuted`, `perfectBlockCount`, `avgReactionTimeMs`, `vitalPointsHit`, `effectiveStanceChanges`; `FIXME` for `bloodLoss` missing from `PlayerState` |
| `src/systems/combat/AICounterAttackIntegration.ts` | `:75, :98` | 2 | `PlayerState` needs additional exposure/state fields before integration fields can be replaced with real properties |
| `src/systems/ai/DecisionTree.ts` | `:73, :346` | 2 | JSDoc improvement notes: technique-specific lookup based on actual reach/type (`:73`) and extracting shared utility function with `PhysicalReachCalculator.ts` (`:346`) |
| `src/components/screens/combat/hooks/useCombatActions.ts` | `:176` | 1 | `createInjuryFromDamage` hardcodes `BodyRegion.TORSO` (`Extract from result when available`) |
| `src/components/shared/three/effects/GrapplingIndicator3D.tsx` | `:367` | 1 | `const maxGripStrength = 100; // TODO: Get from config` (grip HUD maximum hardcoded) |
| `src/systems/animation/core/AnimationRegistry.ts` | `:196` | 1 | `Register Tae stance animations when trigram-specific idle/movement system is implemented` — sits above a **commented-out** legacy import block (`// import { TAE_IDLE_FLOWING, ... }`), while active `stance_tae` (`src/systems/animation/catalogs/StanceAnimations.ts:1234`) and `walk_tae` (`StanceLocomotionAnimations.ts`) are registered |
| `src/systems/audio/BoneImpactAudioSystem.ts` | `:397` | 1 | `Implement Korean-English audio cues` |
| `src/systems/physics/CollisionDetection.ts` | `:656` | 1 | `After implementing 2D→3D coordinate mapping, update this method...` |
| `src/utils/koreanThemeHelpers.ts` | `:621` | 1 | Label constant text note (`TRIGRAM_GEON_PRIMARY` label says White vs Gold in comment — `colors.ts` source constants note) |
| **Total** | **9 files** | **16** | Verified via Python regex whole-word `TODO` or `FIXME` over non-test source |

*Note on `AnimationRegistry.ts:196`*: this TODO is a **stale comment above dead commented-out imports** — Tae's active `stance_tae` (`src/systems/animation/catalogs/StanceAnimations.ts:1234`) and `walk_tae` (`StanceLocomotionAnimations.ts`, duration `0.54s`) clips are registered. Deleting or updating that commented-out block and its TODO is low-risk cleanup.

### Dead / Unreferenced Code Audit (Import-Graph Verified)

| Code / File | Size | Non-Test Importers Outside Own File | Status |
|-------------|-----:|--------------------------------------|--------|
| `src/systems/combat/SlowMotionController.ts` | 292 lines | **0** (not even barrel-exported in `src/systems/combat/index.ts`) | ❌ Completely unwired at runtime; unit-tested library only |
| `src/systems/combat/AICounterAttackIntegration.ts` | (in `src/systems/combat/`, 15 non-test files in that dir measured) | Re-exported in barrel `src/systems/combat/index.ts`; direct runtime hook/component callers: **0** | ❌ Unwired in gameplay (`LimbExposureSystem` consumer only exercised by `LimbExposureIntegration.test.ts`) |
| `TechniqueAnimationMapper.ts` (`src/systems/animation/core/`) | 1,119 lines | Only barrel `src/systems/animation/core/index.ts` (0 non-test files import and call its exports directly) | ⚠️ Legacy/orphaned mapper alongside active `TechniqueAnimationMapping.ts` and `src/data/techniqueMappings.ts` |
| `handleTechniqueExecute` in `useCombatActions.ts` | Returned from hook (`:1503`) | **0** non-test callers of returned callback (only `useCombatActions.test.ts` legacy tests) | ❌ Dead in live combat |
| `context.counterOpportunity` branch in `DecisionTree.ts` | Logic inside `DecisionTree` (`:768–780`, `:1324`) | `useAICombat` references `counterOpportunity` **0 times** (never sets field) | ❌ Unreachable via live `buildCombatContext` |
| `footwork_slide_left` / `footwork_slide_right` (`useKeyboardControls.ts:361–362`) | Two action strings | `onAction` switch in `CombatScreen3D` (`CS3D:1605`–`1652`) has **0** cases for them | ❌ Dispatched on `Alt+A`/`Alt+D` with queue/SFX feedback only |
| `pause` and `vital_points_overlay` actions in `DEFAULT_BINDINGS` (`m`, `v`) | Bindings entries | `onAction` switch in CS3D has **0** cases (`Escape` and `V` work only through CS3D's separate direct listeners) | ❌ `M` does not pause via binding layer |

*Why CI's `Detect unused files, exports & dependencies` check passes even while `SlowMotionController.ts` has 0 runtime callers: automated unused-code checks evaluate configured entry patterns and test/glob reachability, whereas the audit above checks **non-test runtime callers in live gameplay hooks/screens** via `git grep`.*

---

### Outstanding GitHub Issues (Snapshot on December 22, 2026)

Live `gh issue list --state open` returned **11 open issues** on December 22, 2026:

| Issue # | Exact Title | Category |
|---------|-------------|----------|
| `#2595`, `#2234`, `#1916` (3 issues) | `ZAP Scan Baseline Report` | Security scanning baseline findings (3 open ZAP reports) |
| `#1386` | `AI-Generated Trigram Stance Visual Effects (8 Unique Particle Systems)` | AI asset pipeline |
| `#1387` | `AI-Generated Archetype Battle Music Variations (3-Phase Adaptive System)` | AI asset pipeline (audio) |
| `#1388` | `AI-Generated Combat Impact SFX for 70 Vital Points (경혈)` | AI asset pipeline (impact SFX) |
| `#1389` | `AI-Generated Environment Background Art (3 Locations × 3 Layers)` | AI asset pipeline (art) |
| `#1390` | `AI-Generated Korean UI Enhancement Images (Icons, Buttons, Panels)` | AI asset pipeline (UI art) |
| `#1391` | `AI-Generated Ambient SFX for Training/Menu Screens (Atmospheric Loops)` | AI asset pipeline (ambient audio) |
| `#1392` | `AI-Generated Victory/Defeat Cinematics (Short Video Clips per Archetype)` | AI asset pipeline (video) |
| `#1393` | `Complete AI Asset Generation Pipeline Integration & Documentation` | AI asset pipeline (integration) |

No open GitHub issues specifically track the high-impact live gameplay gaps in this report (`isBlocked: false`, unwired `counterOpportunity`, `Space` double-strike keybinding overlap, or `SlowMotionController` integration) — filing focused tracking issues for those P0/P1 items would make progress easier to coordinate. (The 8 AI asset issues above are aspirational asset-generation enhancements rather than blockers for core combat correctness.)

---

### Outstanding Pull Requests (Snapshot on December 22, 2026)

Live `gh pr list --state open` returned **6 open pull requests** (none marked draft) on December 22, 2026:

| PR # | Exact Title | Scope |
|------|-------------|-------|
| `#2599` | `feat(animation): canonical IK combat & technique clips wired into gameplay (66/66 landable, 0 net new files)` | This combat animation, hit-timing, IK grounding, and AI engagement pull request (includes this rewritten `game-status.md` and all changes summarized here) |
| `#2600` | `chore(deps): bump @vitejs/plugin-react from 6.3.1 to 6.4.0 in the vite group` | Dependabot build tooling |
| `#2601` | `chore(deps): bump typescript-eslint from 8.76.0 to 8.77.0 in the eslint group` | Dependabot lint tooling |
| `#2602` | `chore(deps): bump @types/three from 0.187.0 to 0.188.0 in the typescript group` | Dependabot Three.js type definitions (check against runtime `three` version when merging) |
| `#2603` | `chore(deps): bump @aws-sdk/client-bedrock-runtime from 3.1194.0 to 3.1195.0 in the aws-sdk group` | Dependabot AWS Bedrock SDK |
| `#2604` | `chore(deps): bump globals from 17.15.0 to 17.15.1 in the testing-utils group` | Dependabot test utilities |

---

## 📐 Measurement Methodology & Verification Boundaries

### What Was Actually Executed to Produce This Report

All measurements below were executed locally in the repository checkout on **December 22, 2026** and are reproducible with the stated commands or modules:

| Measurement Area | Exact Method Used |
|------------------|-------------------|
| Unit/component tests & V8 coverage | `npm run coverage` (`vitest run --coverage`, Node heap `8192 MB` via script config — started `15:13:48`, duration `693.33s`). Parsed stripped-ANSI log (`Test Files 457 passed (457)`, `Tests 11879 passed \| 22 skipped (11901)`, `All files` table) and `build/coverage/coverage-summary.json` directly in Python for every `pct` and aggregate. `src/` `.ts`/`.tsx` files were not modified during or after the coverage run. |
| Type checks, lint, build | `npm run check` (`tsc7 -b`), `npm run check:test` (`tsc7 -p tsconfig.test.json --noEmit`), `npx eslint --max-warnings 0 <19 modified src files>`, and `npm run build` (`vite v8.4.5`) — all run after the code edits were complete and all exited `0`. Bundle and CSS byte counts measured from `dist/` output files (`os.path.getsize` and Python `gzip.compress(..., compresslevel=9)`). |
| Registries, counts, timing windows, and family classification | Live TypeScript imports via temporary `tsx` scripts (outside `src/` and not committed) importing `@/systems/animation`, `src/systems/trigram/KoreanTechniques.ts` (`KoreanTechniquesSystem`), `src/data/techniques.ts` (`getTechniquesForStanceAndArchetype`), `PLAYER_ARCHETYPES_DATA`, `getArchetypePhysicalAttributes`, `getTotalVitalPointsCount`, `createHumanoidRig` — so counts like `482`, `207`, `99`, `87`, `193`, `14`, `66`, `82`, `70`, `28`, `5`, `7`, `8`, `10` are direct runtime object/set sizes, not estimated by counting lines. |
| FK grounding, biomechanics, and recovery checks | Temporary `tsx` audit scripts run outside `src/` (`TOTAL ERRS: 0` on final FK audit) using using `createScaledHumanoidRig` + `createFighterCostume` + `updateFighterCostume` + `getBootSupportHeight` (`min(heel.y, toe.y)` after `updateMatrixWorld(true)`), `getAnimationByType` (193 clips), `getAnimation` (`ALL_ANIMATIONS`), `CANONICAL_TECHNIQUE_ID_ANIMATIONS` (87 clips), and `validateRecoveryPhase`. All 280 canonical clips (`193` AT + `87` tech-ID) evaluated on all 5 `PlayerArchetype` values (1,400 clip×archetype pairs per sampled keyframe point). |
| Live-wiring / dead-code checks | `git grep` and Python import/call-site scans across non-test `src/**` for `resolveAttack`, `applyCombatResult`, `processDefensiveAction`, `SlowMotionController`, `AICounterAttackIntegration`, `LimbExposureSystem`, `counterOpportunity`, `handleTechniqueExecute`, `TechniqueAnimationMapper`, `TechniqueAnimationMapping`, plus reading the exact listener functions in `CS3D`, `useKeyboardControls`, `useTechniqueSelection`, and `controlMapping.ts`. |
| Line counts & file counts | Python line counts over `src/**/*.ts`, `src/**/*.tsx` (`981` total `.ts`/`.tsx` files = `368,887` physical lines; `522` production non-test files = `195,003` lines; `228` production `src/components` files = `62,595` lines; `175` production `src/systems` files = `96,805` lines; `5` non-test `.ts` directly in `src/data/`, `4` non-barrel `.ts` modules instrumented there in coverage). |
| GitHub open issues / PRs / prior CI | `gh issue list --state open --limit 20 --json number,title`, `gh pr list --state open --limit 20 --json number,title,isDraft`, and `gh pr checks` run on December 22, 2026. |
| Internal document anchor integrity | All section slugs verified using GitHub's slug algorithm (`github-slugger`) on exact heading text; the 4 external `game-status.md#...` links in `FUTURE_ARCHITECTURE.md` (`#-executive-summary`, `#-testing--quality-metrics`, `#-technical-debt--outstanding-work-q1-2026`) and `game-design.md` (`#archetype-balance-metrics`) are explicitly ensured to resolve (fixing the previously broken `#-technical-debt--outstanding-work-q1-2026` link). |

### Explicit Verification Boundaries — What Is Unverified Here

Nothing below was assumed or invented — each item remains **⛔ Unverified locally** until measured in the environment it requires:

1. **⛔ Interactive browser WebGL playtest**: opening the app in a real GPU-backed browser and manually playing full rounds with keyboard/mouse or touch to judge visual polish, camera framing, transition smoothness, or HUD legibility.
2. **⛔ Live frame rate (FPS) and frame-time percentiles**: no real WebGL rendering benchmark was run on desktop or mobile GPUs (unit tests run in jsdom with mocked Three.js renderer; CI `e2e-tests` runs Cypress flows without frame-rate budget assertions).
3. **⛔ Subjective hit feel, combo rhythm, and sound mix in real play**: whether peak-timed hits *feel* punchy and satisfying on a human's screen/speakers, or whether `0.09s` max blend feels too sharp or smooth in motion. Code/data alignment at `peakTime` **is** verified (`66/66` KT, `82/82` UI); subjective feel is not.
4. **⛔ Head-to-head archetype balance win rates**: `Archetype Balance Metrics` reports verified base stat and body-dimension constants from code only — it does not simulate tournament matches to claim Musa beats Assassin X% of the time.
5. **⛔ Lighthouse timings & runtime resource totals**: FCP/LCP/TTI/TBT/CLS/Speed Index and runtime network transfer totals for fonts, images, and preloaded audio in `budget.json` (bundle JS/CSS/HTML sizes are measured from `dist/` files directly).
6. **⛔ Micro-benchmark latency claims**: legacy doc figures such as `<0.01 ms` vital-point zone lookup latency are not independently benchmarked here (`Enhanced Anatomy` 7/10 notes this).
7. **⛔ Manual gameplay behavior of unused helper paths**: `SlowMotionController`, `LimbExposureSystem` integration, and `handleTechniqueExecute` were audited as unwired code paths — their behavior in real games is absent because they are not called, not because their unit tests failed.

### Summary of Scoring Philosophy (Why Scores Are What They Are)

- **Strong library tests ≠ finished game feature**: a system like Limb Exposure Counters has unit tests and 87% overall `src/systems` line coverage, yet gets `2/10` in the realism matrix because `useAICombat` never feeds `counterOpportunity` into `DecisionTree`.
- **One honest `Rating` column per table**: every score reflects what a player of this codebase gets today — combining measured code quality and test evidence with known live gaps and explicitly flagging unverified browser feel/FPS rather than hiding them behind comparisons against older versions.
- **Current overall rating `6/10` (Improved Prototype — Not Production-Ready)** matches across the Quick Reference Dashboard, Executive Summary, and Conclusion below.

---

## ✅ Conclusion

Black Trigram (`흑괘`) today is a **culturally distinctive, content-rich 3D Korean martial arts prototype rated `6/10` overall**:

- **What is genuinely solid and verified**: 70 Korean vital points (vital point system `9/10` rating); 8 Trigram stances and `66` KT techniques with authentic Korean names (`8.5/10` trigram data layer); 5 distinct archetypes with verified stats and physical scaling (`8/10`); deep combat consequence models for pain, consciousness, balance, and breathing inside `CombatSystem` (`7/10` backend rating held down only by cosmetic blocking); 193 canonical combat `AnimationType` clips and 87 technique-specific IK clips that peak at their handler `peakTime` (`193/193` AT registry checks, `66/66` KT and `82/82` UI exact handler alignment); fighters grounded on real costume geometry (`0` out-of-tolerance sole misses across 280 canonical clips × 5 archetypes); AI that closes from dead-zone starts, lands real hits in all 8 stances with `0` idle decision ticks in sims, and never crowds within `0.65m` even at walls/corners; mature audio (`7.5/10`); and a thoroughly measured test suite passing **`11,879` cases across `457` files with `0` failures** and **`74.65%` line coverage** (`90.42%` lines in `src/systems/`).
- **What still needs real engineering before production (`6/10`, not `9.x`)**: real block interception (`isBlocked` currently hardcoded `false`), wiring `counterOpportunity` and limb-exposure integration into live fights, consolidating the four input listeners so `Space`/`F`/`1–8` never double-fire, making peak strike timers pause-safe and frame-clock-aligned, wiring `SlowMotionController` hit-stop, replacing `bloodLoss={0}` and Phase-2 placeholder match stats with real counters, fixing `addHitEffect` striker-position and `CRITICAL_HIT` labeling, raising `CombatScreen3D.tsx` coverage (`54.27%` lines) toward policy targets, code-splitting the `2,719,418`-byte single JS bundle, syncing stale numbers in `README.md`/`FUTURE_ARCHITECTURE.md`/other docs, and playtesting on real browser WebGL hardware to measure FPS and feel.
