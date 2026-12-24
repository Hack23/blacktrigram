# Animation Foundation Audit — Black-Belt Pass (흑띠 기반 점검)

Scope: `src/systems/animation` (builders, catalogs, constants, core, systems,
utils) reviewed from a Korean martial arts perspective
(`.github/agents/korean-martial-arts-expert.md`), with specific tracing of
lateral movement / shift-leg (옆보법) and mirroring (왼발서기/오른발서기)
through the Combat and Training screens.

## Do lateral steps and mirroring work, end to end?

**Yes — in the production screens.** The wired path is:

```
Keyboard (Shift+WASD tactical steps, Alt/Ctrl/Shift+Ctrl footwork, H side-switch)
  src/hooks/useKeyboardControls.ts
→ Combat: CombatScreen3D performStep / switchSide · Training: footwork.step / setCurrentLaterality
→ src/hooks/useFighterFootwork.ts  (planStep + StepMotionTracker)
    world displacement in src/systems/movement/StepMotion.ts
    animation state from AnimationStateMachine
→ SkeletalPlayer3D (stance + laterality + moveDirection)
→ src/hooks/useSkeletalAnimation.ts
→ catalogs/GuardedMotion.resolveGuardedClip
    steps built from catalogs/GuardFootPlacement (guard feet)
    mirroring via core/LateralityTransform.applyLaterality
```

Combat laterality lives in `useCombatState` (`playerLaterality[0/1]`, switched
by `useCombatActions` with 왼발서기/오른발서기 feedback, AI chooses strategically in
`useAICombat`). Training laterality is local state in `TrainingScreen3D`,
toggled on the side-switch animation. Both feed the same guarded-motion path,
and steps land back in the guard they left (guard-true foot placement, tested
for all 16 stance×side guards × every step state).

## Findings fixed in this pass

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| F1 | **Critical** | `GuardFootPlacement` compressed the authored pelvis drop to 35% and raised the base (+0.07 m): Jin 주춤서기 (horse) sat at ~1.07 m hip height on near-straight splayed legs, Gon 씨름 squat at ~1.0 m — deep stances looked like tall standing splits. Geon's "70° front knee" was ~fully straight. | `pelvisHeight` now applies in full on a −0.03 m ready base (Jin −0.31 m, Gon −0.51 m); reach guard sinks the pelvis rather than letting a knee lock straight. |
| F2 | **Critical** | Foot spacing was a distorted `sin()` formula (authored 0.95 m Jin width became 0.81 m; depth capped at 0.54 m regardless). | `stanceWidth`/`stanceDepth` are now used as authored total spacing (meters), half per foot. |
| F3 | **High** | Weight distribution was ignored: pelvis always centred (mass z = 0.03 constant), so Geon never committed 70% onto the front foot and Tae's 90% back-weighted 범서기 was invisible. | Pelvis commits over the weighted foot via new `weightFrontShare` per stance (Geon 0.7, Tae 0.1, Gam 0.3, square 0.5), falling back to the coarse enum. |
| F4 | **High** | Son 손 학다리서기 (Hakdari Seogi crane) was lost: both feet planted side-by-side despite the pose defining a raised leg. | Raised legs (hip ≥1.0 rad + knee ≥1.8 rad flexion in the pose) stay tucked/raised; pelvis moves over the standing leg. Mirroring swaps the raised side. |
| F5 | **High** | Hand techniques were planted on guard feet but at the *clip's* generic pelvis height/depth, so a Jin jab launched from standing height. | `plantInStance` anchors pelvis height/depth to the guard, keeping only the clip's relative bob/shift; the written pelvis position is rewritten to match the IK solve. |
| F6 | **High** | Kicks only matched the guard at the first/last keyframes; the support foot slid back to the generic base mid-technique (~0.36 m wander on roundhouse). | Grounded kicks now pin the support foot (뒷발 고정) to the guard foot via IK; airborne/stepping cases are detected and left alone. |
| F7 | **Medium** | `LateralityTransform.mirrorAnimationKeyframe` dropped hand poses/highlights and stacked `_left_left` names. | Keyframes spread-preserved with hand poses + highlights swapped; `_left` stripped before re-suffixing. |
| F8 | **Medium** | Dead duplicate mirroring in `utils/AnimationMirror` had a bone map missing UPPER_ARM, FOREARM, THIGH, SHIN and all fingers — those bones never swapped. | Rewritten as a deprecated shim delegating to the canonical `core/LateralityTransform` (single mirror implementation). |
| F9 | **Medium** | `useSkeletalAnimation`'s no-stance fallback never mirrored directional states, so left-lead previews stepped with the wrong leg. | Fallback now routes through `resolveGuardedClip` with Geon (or the stance named by a `stance_<x>` state), so steps are guard-built for either lead. |

Pelvis tilt from the guard pose (`pelvis.x/z`, previously discarded) is also
now carried into foot placement, and foot yaw is clamped to a natural range.

## Known limitations deliberately not changed here

1. **Gait width ≠ guard width.** Walk/run clips (`GaitClips`,
   `StanceLocomotionAnimations`) use their own width (~0.18–0.28 m half-width);
   `wearGuard` keeps gait legs, so idle→walk blends foot width over 0.24 s.
   Follow-up: build gaits from `getGuardFootPlacement`.
2. **Circular/pivot footwork is a straight step.** `footwork_circular_*` /
   `footwork_pivot_*` reuse the generic step builder (no arc yaw around the
   opponent). The model re-faces the opponent each frame, which sells most of
   the orbit, but a true pivot arc (축발회전) is future work.
3. **Shuffle is very fast.** `FOOTWORK_SHUFFLE` duration is 0.1 s in
   `AnimationStateMachine` — reads as a snap rather than a step.
4. **IK solver proportions are Musa-calibrated.** `SkeletonRig`'s analytic IK
   constants match the Musa scaled rig; other archetypes approximate (the
   sole-ground clamp in `SkeletalPlayer3D` absorbs most error). Per-archetype
   calibration would tighten planted-foot accuracy further.
5. **Duplicated anatomical-limit constants** remain in `JinTechniqueAnimations`,
   `SonStanceAnimations`, `TaeJointLockAnimations` alongside
   `constants/AnatomicalLimits`. Consolidation is mechanical but touches many
   catalogs; scheduled separately.
6. **Builder base stance is generic.** `MartialArtsAnimationBuilder.stance()`
   authors feet at the origin; runtime `GuardedMotion` fitting corrects this,
   so it is cosmetic debt in the catalogs, not a visual defect.
7. **Step distances are stance-uniform** (0.3 m tactical). Per-stance ranges
   (shorter for Gan 간, longer lateral for Son 손) would better match each
   trigram's mobility character.

## Evidence

- New `GuardFootPlacement.test.ts` (authored spacing, full pelvis drop, weight
  commitment, Son crane, mirrored lead).
- `GuardedMotion.test.ts`: Son crane guard test, support-foot pin test
  (Musa-scaled rig), per-stance pelvis anchoring.
- `LateralityTransform.test.ts` / `AnimationMirror.test.ts`: hand-pose swap,
  name idempotence, full-rig bone coverage.
- Full animation + movement + hook suites pass (3,794+ tests);
  `npm run check` and `check:test` clean.
