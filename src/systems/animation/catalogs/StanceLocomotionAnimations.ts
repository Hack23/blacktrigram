/**
 * Stance-Specific Locomotion Animations Module
 *
 * Trigram-specific walk and run animations for each of the eight stances.
 * Each trigram has unique movement characteristics reflecting its philosophy:
 *
 * ☰ Geon (Heaven): Direct, powerful movements
 * ☱ Tae (Lake): Fluid, adaptive movements
 * ☲ Li (Fire): Quick, precise movements
 * ☳ Jin (Thunder): Explosive, sudden movements
 * ☴ Son (Wind): Continuous, flowing movements
 * ☵ Gam (Water): Adaptive, redirecting movements
 * ☶ Gan (Mountain): Stable, grounded movements
 * ☷ Gon (Earth): Heavy, rooted movements
 *
 * DESIGN PRINCIPLES:
 * - Fighters MAINTAIN GUARD during locomotion (no arm swing)
 * - These clips own the legs and pelvis; GuardedMotion lays the arms and
 *   spine of the current stance and lead side over them at playback
 * - Feet are placed by IK, so knees bend forward and soles stay level
 * - Each stance has distinct leg mechanics (stance width, knee bend, weight)
 *
 * @module systems/animation/StanceLocomotionAnimations
 * @korean 자세별이동애니메이션
 */

import { TrigramStance } from "@/types/common";
import type { SkeletalAnimation } from "@/types/skeletal";
import type { MoveDirection } from "../../movement/StepMotion";
import {
  GROUND_FOOT_Y,
  canonicalPoseToKeyframe,
  type CanonicalPose,
  type LegGeometry,
} from "../builders/SkeletonRig";
import { buildGaitClip, type Gait } from "./GaitClips";
import { getGaitFootPlacement } from "./GuardFootPlacement";
import { STANCE_GUARD_CONFIGS } from "./StanceGuardPoses";

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE STEP WALK DESIGN (단일 보행 설계)
// ═══════════════════════════════════════════════════════════════════════════
/**
 * WALK ANIMATION DESIGN PHILOSOPHY:
 *
 * Walk animations are SINGLE STEPS that change foot laterality.
 * Each walk animation:
 * 1. Starts with one foot forward (e.g., left foot front)
 * 2. Steps forward with the rear foot
 * 3. Ends with the other foot forward (e.g., right foot front)
 *
 * This is NOT a continuous walk cycle - it's a discrete step that
 * transitions between two stable idle poses with opposite foot laterality.
 *
 * The animation should:
 * - Duration: 0.4-0.6s for a single step (longer = more deliberate)
 * - NOT loop (loops: false)
 * - End in a stable stance ready for another action
 * - Maintain guard position throughout (no wild arm swings)
 *
 * RUN ANIMATION DESIGN PHILOSOPHY:
 *
 * Run animations are CONTINUOUS LOOPING cycles.
 * Trained fighters maintain guard pose during running:
 * - Arms stay in guard position (NO arm swing)
 * - Only legs show running motion
 * - This allows immediate combat readiness
 *
 * @korean 단일보행설계철학
 */

// ═══════════════════════════════════════════════════════════════════════════
// ☰ GEON (건) - HEAVEN: Direct, Powerful Movements
// ═══════════════════════════════════════════════════════════════════════════

// Widen these poses by rotating the leg chains, not by translating the foot
// away from the end of the shin by half the full stance width.
// ═══════════════════════════════════════════════════════════════════════════
// IK-DRIVEN STANCE WALKS (grounded single half-stride, looped via mirror stitch)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Single half-stride: left foot forward at t=0, left foot planted while sliding
 * under the body and right foot swinging to land forward at t=duration.
 * useSkeletalAnimation's loopWalk() appends applyLaterality(clip, "left") at
 * duration + 0.05s, so the last keyframe MUST mirror the first keyframe (no
 * left-forward -> left-forward double stride, which made loopWalk snap feet).
 */
interface StanceWalkParams {
  duration: number;
  pitchX: number;
  rollBase: number;
  stepLength: number;
  liftHeight: number;
  ease: "linear" | "ease-in" | "ease-out" | "ease-in-out";
}

/**
 * Per-stance stride character. Foot width, pelvis depth and weight depth are
 * NOT here: they come from the stance's guard placement
 * (`getGuardFootPlacement`), so a walk starts and ends in the guard it
 * belongs to instead of a generic wide base.
 *
 * @korean 자세별보행특성
 */
const STANCE_WALK_PARAMS: Readonly<Record<TrigramStance, StanceWalkParams>> = {
  // Ground speed (2 × stepLength / duration) ≈ BASE_WALK_SPEED_MPS (1.8) ×
  // the stance speed modifier, so stride × cadence matches the physics —
  // the feet stay planted instead of skating at a fraction of body speed.
  [TrigramStance.GEON]: { duration: 0.42, pitchX: 0.14, rollBase: 0.0, stepLength: 0.38, liftHeight: 0.11, ease: "ease-out" },
  [TrigramStance.TAE]: { duration: 0.42, pitchX: 0.08, rollBase: 0.03, stepLength: 0.42, liftHeight: 0.1, ease: "ease-in-out" },
  [TrigramStance.LI]: { duration: 0.38, pitchX: 0.12, rollBase: 0.0, stepLength: 0.41, liftHeight: 0.12, ease: "ease-out" },
  [TrigramStance.JIN]: { duration: 0.4, pitchX: 0.15, rollBase: 0.02, stepLength: 0.41, liftHeight: 0.13, ease: "ease-out" },
  [TrigramStance.SON]: { duration: 0.39, pitchX: 0.09, rollBase: 0.04, stepLength: 0.44, liftHeight: 0.1, ease: "ease-in-out" },
  [TrigramStance.GAM]: { duration: 0.44, pitchX: 0.08, rollBase: 0.14, stepLength: 0.42, liftHeight: 0.1, ease: "ease-in-out" },
  [TrigramStance.GAN]: { duration: 0.48, pitchX: 0.06, rollBase: 0.0, stepLength: 0.35, liftHeight: 0.09, ease: "ease-in-out" },
  [TrigramStance.GON]: { duration: 0.5, pitchX: 0.07, rollBase: 0.0, stepLength: 0.38, liftHeight: 0.08, ease: "ease-in-out" },
};

function buildStanceWalkClip(
  name: string,
  koreanName: string,
  stance: TrigramStance,
  legGeometry?: LegGeometry,
): SkeletalAnimation {
  const opts = STANCE_WALK_PARAMS[stance];
  const duration = opts.duration;
  const placement = getGaitFootPlacement(
    STANCE_GUARD_CONFIGS[stance].guardPose,
  );
  // Guard foot width (symmetric, so the mirror stitch in loopWalk stays
  // continuous) and guard pelvis depth/weight depth carry the walk.
  const guardWidth = Math.max(
    Math.abs(placement.leftFoot[0]),
    Math.abs(placement.rightFoot[0]),
  );
  const fractions = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
  const keyframes = fractions.map((f) => {
    const strideAngle = Math.PI * f;
    const lz = opts.stepLength * Math.cos(strideAngle); // +step -> -step (support foot)
    const rz = -opts.stepLength * Math.cos(strideAngle); // -step -> +step (swing foot lands forward)
    const lFootY = GROUND_FOOT_Y;
    const rFootY = GROUND_FOOT_Y + opts.liftHeight * Math.sin(strideAngle);
    // Vertical bob: highest at mid-stride passing, same height at both endpoints
    const bob = placement.pelvisOffset[1] + 0.016 * Math.sin(strideAngle);
    const yaw = 0.05 * Math.cos(strideAngle);
    const roll = opts.rollBase * Math.cos(strideAngle) + 0.02 * Math.sin(2 * Math.PI * f);
    const handBob = 0.018 * Math.cos(strideAngle);
    const handFwd = 0.02 * Math.cos(strideAngle);
    const w = guardWidth;
    const pose: CanonicalPose = {
      pelvisOffset: [
        0,
        Number(bob.toFixed(4)),
        Number(placement.pelvisOffset[2].toFixed(4)),
      ],
      pelvisRot: [
        opts.pitchX,
        Number(yaw.toFixed(4)),
        Number(roll.toFixed(4)),
      ],
      spineLowerRot: [0.04, Number((yaw * 0.4).toFixed(4)), 0],
      spineMiddleRot: [0.03, Number((yaw * 0.3).toFixed(4)), 0],
      spineUpperRot: [0.05, Number((yaw * 0.3).toFixed(4)), 0],
      headRot: [-0.06, Number((-yaw * 0.5).toFixed(4)), 0],
      leftHand: [
        -0.18,
        Number((1.4 + handBob).toFixed(4)),
        Number((0.33 + handFwd).toFixed(4)),
      ],
      rightHand: [
        0.18,
        Number((1.4 - handBob).toFixed(4)),
        Number((0.33 - handFwd).toFixed(4)),
      ],
      shoulderLRot: [-0.5, 0, -0.06],
      shoulderRRot: [-0.5, 0, 0.06],
      leftFoot: [-w, lFootY, Number(lz.toFixed(4))],
      rightFoot: [w, Number(rFootY.toFixed(4)), Number(rz.toFixed(4))],
      leftFootYaw: 0.1,
      rightFootYaw: -0.1,
      leftHandPose: "fist",
      rightHandPose: "fist",
    };
    const time =
      f === 0 ? 0 : f === 1 ? duration : Number((duration * f).toFixed(5));
    return canonicalPoseToKeyframe(time, pose, opts.ease, legGeometry);
  });
  return {
    name,
    koreanName,
    keyframes,
    duration,
    loop: false,
    type: "movement",
    // Mean planted-foot speed of the cosine stride: 2 × amplitude / duration.
    groundSpeed: (2 * opts.stepLength) / duration,
  };
}

/**
 * Character of each stance's run. Ground speed (4 × stride / duration)
 * ≈ BASE_RUN_SPEED_MPS (3.6) × stance modifier, matching the physics.
 *
 * @korean 자세별질주특성
 */
const RUN_GAITS: Readonly<Record<TrigramStance, Gait>> = {
  [TrigramStance.GEON]: { duration: 0.45, pitch: 0.2, stride: 0.4, lift: 0.2, width: 0.2, pelvisY: -0.01 },
  [TrigramStance.TAE]: { duration: 0.46, pitch: 0.12, stride: 0.45, lift: 0.17, width: 0.18, pelvisY: 0 },
  [TrigramStance.LI]: { duration: 0.42, pitch: 0.18, stride: 0.45, lift: 0.18, width: 0.18, pelvisY: 0 },
  [TrigramStance.JIN]: { duration: 0.44, pitch: 0.22, stride: 0.45, lift: 0.22, width: 0.2, pelvisY: -0.02 },
  [TrigramStance.SON]: { duration: 0.44, pitch: 0.14, stride: 0.49, lift: 0.17, width: 0.17, pelvisY: 0 },
  [TrigramStance.GAM]: { duration: 0.48, pitch: 0.12, stride: 0.45, lift: 0.17, width: 0.19, pelvisY: -0.01 },
  [TrigramStance.GAN]: { duration: 0.52, pitch: 0.16, stride: 0.37, lift: 0.15, width: 0.2, pelvisY: -0.03 },
  [TrigramStance.GON]: { duration: 0.54, pitch: 0.18, stride: 0.41, lift: 0.14, width: 0.25, pelvisY: -0.06 },
};

/**
 * Forward run cycle for one stance.
 *
 * @korean 자세별질주클립생성
 */
function buildStanceRunClip(
  name: string,
  koreanName: string,
  stance: TrigramStance,
  legGeometry?: LegGeometry,
): SkeletalAnimation {
  return buildGaitClip(name, koreanName, RUN_GAITS[stance], "forward", {
    pose: STANCE_GUARD_CONFIGS[stance].guardPose,
    legGeometry,
  });
}

/**
 * Geon Walk - 건보법
 * SINGLE STEP: Powerful authoritative stride, changes foot laterality
 *
 * Start: Left foot forward, right foot back
 * End: Right foot forward, left foot back (reversed laterality)
 *
 * Maintains high guard throughout the step
 */
/**
 * Geon Walk - 건보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const GEON_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_geon", "건보법", TrigramStance.GEON);


export const GEON_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_geon",
  "건질주",
  TrigramStance.GEON,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☱ TAE (태) - LAKE: Fluid, Adaptive Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Tae Walk - 태보법
 * SINGLE STEP: Light cat-like step with 90/10 weight on back foot
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 *
 * Maintains fluid guard throughout
 */
/**
 * Tae Walk - 태보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const TAE_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_tae", "태보법", TrigramStance.TAE);


export const TAE_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_tae",
  "태질주",
  TrigramStance.TAE,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☲ LI (리) - FIRE: Quick, Precise Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Li Walk - 리보법
 * SINGLE STEP: Quick precise step with minimal movement
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 *
 * Maintains peekaboo guard throughout
 */
/**
 * Li Walk - 리보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const LI_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_li", "리보법", TrigramStance.LI);


export const LI_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_li",
  "리질주",
  TrigramStance.LI,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☳ JIN (진) - THUNDER: Explosive, Sudden Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Jin Walk - 진보법
 * Explosive step-and-ready walk, prepared to strike
 *
 * Uses JIN_THUNDER_GUARD_POSE arm positions with walk swing
 */
/**
 * Jin Walk - 진보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const JIN_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_jin", "진보법", TrigramStance.JIN);


export const JIN_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_jin",
  "진질주",
  TrigramStance.JIN,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☴ SON (손) - WIND: Continuous, Flowing Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Son Walk - 손보법
 * SINGLE STEP: Gentle flowing step like wind through trees
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 */
/**
 * Son Walk - 손보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const SON_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_son", "손보법", TrigramStance.SON);


export const SON_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_son",
  "손질주",
  TrigramStance.SON,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☵ GAM (감) - WATER: Adaptive, Redirecting Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Gam Walk - 감보법
 * SINGLE STEP: Flowing adaptive step that flows around obstacles
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 */
/**
 * Gam Walk - 감보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const GAM_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_gam", "감보법", TrigramStance.GAM);


export const GAM_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_gam",
  "감질주",
  TrigramStance.GAM,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☶ GAN (간) - MOUNTAIN: Stable, Grounded Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Gan Walk - 간보법
 * SINGLE STEP: Solid immovable step with defensive posture
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 */
/**
 * Gan Walk - 간보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const GAN_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_gan", "간보법", TrigramStance.GAN);


export const GAN_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_gan",
  "간질주",
  TrigramStance.GAN,
);

// ═══════════════════════════════════════════════════════════════════════════
// ☷ GON (곤) - EARTH: Heavy, Rooted Movements
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Gon Walk - 곤보법
 * SINGLE STEP: Heavy rooted step with low center of gravity
 *
 * Start: Left foot forward
 * End: Right foot forward (reversed laterality)
 */
/**
 * Gon Walk - 곤보법 (IK-grounded half stride, loops via laterality stitch)
 */
export const GON_WALK_ANIMATION: SkeletalAnimation = buildStanceWalkClip("walk_gon", "곤보법", TrigramStance.GON);


export const GON_RUN_ANIMATION: SkeletalAnimation = buildStanceRunClip(
  "run_gon",
  "곤질주",
  TrigramStance.GON,
);

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION MAPS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Map of all stance-specific walk animations
 * @korean 자세별걷기애니메이션맵
 */
export const STANCE_WALK_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> =
  new Map([
    ["walk_geon", GEON_WALK_ANIMATION],
    ["walk_tae", TAE_WALK_ANIMATION],
    ["walk_li", LI_WALK_ANIMATION],
    ["walk_jin", JIN_WALK_ANIMATION],
    ["walk_son", SON_WALK_ANIMATION],
    ["walk_gam", GAM_WALK_ANIMATION],
    ["walk_gan", GAN_WALK_ANIMATION],
    ["walk_gon", GON_WALK_ANIMATION],
  ]);

/**
 * Map of all stance-specific run animations
 * @korean 자세별달리기애니메이션맵
 */
export const STANCE_RUN_ANIMATIONS: ReadonlyMap<string, SkeletalAnimation> =
  new Map([
    ["run_geon", GEON_RUN_ANIMATION],
    ["run_tae", TAE_RUN_ANIMATION],
    ["run_li", LI_RUN_ANIMATION],
    ["run_jin", JIN_RUN_ANIMATION],
    ["run_son", SON_RUN_ANIMATION],
    ["run_gam", GAM_RUN_ANIMATION],
    ["run_gan", GAN_RUN_ANIMATION],
    ["run_gon", GON_RUN_ANIMATION],
  ]);

/**
 * Combined map of all stance locomotion animations
 * @korean 자세별이동애니메이션통합맵
 */
export const STANCE_LOCOMOTION_ANIMATIONS: ReadonlyMap<
  string,
  SkeletalAnimation
> = new Map([...STANCE_WALK_ANIMATIONS, ...STANCE_RUN_ANIMATIONS]);

/**
 * Get stance-specific walk animation
 * @param stance - Trigram stance name (geon, tae, li, etc.)
 * @returns Walk animation for that stance
 */
export function getStanceWalkAnimation(
  stance: string,
): SkeletalAnimation | undefined {
  return STANCE_WALK_ANIMATIONS.get(`walk_${stance}`);
}

/**
 * Get stance-specific run animation
 * @param stance - Trigram stance name (geon, tae, li, etc.)
 * @returns Run animation for that stance
 */
export function getStanceRunAnimation(
  stance: string,
): SkeletalAnimation | undefined {
  return STANCE_RUN_ANIMATIONS.get(`run_${stance}`);
}

const directionalGaits = new Map<string, SkeletalAnimation>();

/**
 * Walk or run cycle toward any side while the body keeps facing the opponent.
 *
 * @param kind - Walk or run
 * @param stance - Trigram stance setting the gait's character
 * @param direction - Travel relative to the fighter
 * @korean 방향별이동클립
 */
export function getDirectionalGait(
  kind: "walk" | "run",
  stance: TrigramStance,
  direction: MoveDirection,
  legGeometry?: LegGeometry,
): SkeletalAnimation {
  const geometryId = legGeometry?.id ?? "default";
  const registered = STANCE_LOCOMOTION_ANIMATIONS.get(`${kind}_${stance}`);
  if (direction === "forward" && kind === "run" && geometryId === "default" && registered) {
    return registered;
  }
  const name = `${kind}_${stance}_${direction}`;
  const cacheKey = `${name}|${geometryId}`;
  const cached = directionalGaits.get(cacheKey);
  if (cached) return cached;

  const pose = STANCE_GUARD_CONFIGS[stance].guardPose;
  let clip: SkeletalAnimation;
  {
    // Forward walk goes through the same gait builder as every other
    // direction: the authored single-stride clip's absolute foot path is
    // compressed by guard fitting (halving its ground speed), while the
    // gait builder's guard-relative travel survives fitting intact.
    const run = RUN_GAITS[stance];
    const walk = STANCE_WALK_PARAMS[stance];
    const gait: Gait = kind === "run"
      ? run
      : {
          ...run,
          // A walk clip is one stride; a gait cycle holds two. Derive the
          // cycle from the stance's own walk stride so its ground speed
          // (4 × stride / duration = 2 × stepLength / singleDuration)
          // equals the forward walk speed in every direction.
          duration: walk.duration * 2,
          pitch: walk.pitchX,
          stride: walk.stepLength,
          lift: walk.liftHeight,
          pelvisY: 0,
        };
    clip = buildGaitClip(
      name,
      registered?.koreanName ?? (kind === "run" ? "질주" : "보법"),
      gait,
      direction,
      { pose, legGeometry },
    );
  }
  directionalGaits.set(cacheKey, clip);
  return clip;
}
