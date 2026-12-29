import { Euler, Vector3 } from "three";
import { BoneName, type SkeletalAnimation } from "../../../types/skeletal";
import { MartialArtsAnimationBuilder } from "../builders/MartialArtsAnimationBuilder";
import {
  FALL_BACKWARD_ANIMATION,
  FALL_FORWARD_ANIMATION,
  FALL_SIDE_LEFT_ANIMATION,
  FALL_SIDE_RIGHT_ANIMATION,
  IDLE_ANIMATION,
} from "./BasicAnimations";
import {
  RECOVERY_DEFENSIVE_KEYFRAMES,
  RECOVERY_PRONE_KEYFRAMES,
  RECOVERY_ROLL_KEYFRAMES,
  RECOVERY_SUPINE_KEYFRAMES,
  type RecoveryKeyframe,
} from "./RecoveryAnimations";

const REACTION_DURATION = 4 / 60;
const RECOVERY_FPS = 60;
// Visual offset from pelvis rest height, in rig-space meters.
const GROUNDED_PELVIS_OFFSET = -0.75;

const ready = IDLE_ANIMATION.keyframes[0];
const hitReaction: SkeletalAnimation = {
  name: "hit",
  koreanName: "피격",
  duration: REACTION_DURATION,
  loop: false,
  type: "idle",
  keyframes: [
    { ...ready, time: 0 },
    {
      ...ready,
      time: REACTION_DURATION / 2,
      easing: "ease-out",
      boneRotations: new Map([
        ...ready.boneRotations,
        [BoneName.PELVIS, new Euler(-0.15, 0, 0.06)],
        [BoneName.SPINE_UPPER, new Euler(-0.23, -0.1, 0.12)],
        [BoneName.HEAD, new Euler(0.13, 0.12, -0.1)],
      ]),
      bonePositions: new Map([[BoneName.PELVIS, new Vector3(0, -0.05, 0)]]),
    },
    { ...ready, time: REACTION_DURATION, easing: "ease-out" },
  ],
};

function groundHold(
  name: string,
  koreanName: string,
  fall: SkeletalAnimation,
): SkeletalAnimation {
  const end = fall.keyframes[fall.keyframes.length - 1];
  return {
    name,
    koreanName,
    duration: 1,
    type: "idle",
    loop: true,
    keyframes: [{ ...end, time: 0 }],
  };
}

/** Adapt authored recovery poses to renderable rig tracks without changing gameplay data. */
function recoveryClip(
  name: string,
  koreanName: string,
  frames: readonly RecoveryKeyframe[],
): SkeletalAnimation {
  return {
    name,
    koreanName,
    duration: ((frames.at(-1)?.frame ?? 0) + 1) / RECOVERY_FPS,
    type: "movement",
    loop: false,
    keyframes: frames.map(({ frame, torsoRotation, centerOfMassHeight }, index) => {
      const { x, y, z } = torsoRotation;
      const lift = index === frames.length - 1 ? 1 : centerOfMassHeight;
      return {
        time: frame / RECOVERY_FPS,
        easing: "ease-in-out",
        boneRotations: new Map([
          ...ready.boneRotations,
          [BoneName.PELVIS, new Euler(x, y, z, "YXZ")],
        ]),
        bonePositions: new Map([
          [BoneName.PELVIS, new Vector3(0, GROUNDED_PELVIS_OFFSET * (1 - lift), 0)],
        ]),
      };
    }),
  };
}

const death: SkeletalAnimation = {
  ...FALL_BACKWARD_ANIMATION,
  name: "death",
  koreanName: "기절",
};

/**
 * Gon Ground Control Transition Animation - OVERHAULED
 *
 * **Korean**: 땅 장악 (Ttang Jangak)
 * **Technique**: Rapid transition from throw to CRUSHING ground dominance
 * **Target**: Establish superior position with HEAVY weight distribution
 *
 * Ssireum ground control technique that follows successful throw.
 * Fighter transitions AGGRESSIVELY from standing to ground position,
 * using HEAVY weight pressure and strategic grip placement for dominance.
 *
 * **IMPROVED Biomechanics:**
 * - **Faster Transition**: 1200ms (was 2000ms) for explosive dominance
 * - **Weight Pressure**: Exaggerated chest/hip pressure creating crushing feel
 * - **Strategic Positioning**: Side control with crossface and underhook
 * - **Ground Connection**: Constant downward pressure maintaining control
 *
 * Animation Phases (1200ms duration, 6 keyframes):
 * - Takedown Phase (0-350ms): Drive opponent to ground with force
 * - Transition Phase (350-700ms): Explosively move to side control
 * - Dominance Phase (700-1200ms): Establish CRUSHING pressure and control
 *
 * @korean 땅장악
 * @duration 1200ms (faster, more aggressive)
 * @category Ground Control Animation
 */
export const GON_GROUND_CONTROL_TRANSITION: SkeletalAnimation =
  MartialArtsAnimationBuilder.create(
    "gon_ground_control_transition",
    "땅 장악"
  )
    .asAttack(1.2) // FASTER: 1200ms (was 2000ms)

    // ═════════════════════════════════════════════════════════════════════
    // TAKEDOWN PHASE (0-350ms): Drive Opponent Down with FORCE
    // ═════════════════════════════════════════════════════════════════════

    // Keyframe 0ms: Start from throw completion (transition from Earth Embrace)
    .at(0)
    .rotate(BoneName.PELVIS, 0.09, 1.13, 0) // 5°, 65° (rotated from throw)
    .rotate(BoneName.SPINE_LOWER, 0.17, 1.22, 0) // 10°, 70°
    .rotate(BoneName.SPINE_UPPER, 0.26, 1.22, 0) // 15°, 70°
    .rotate(BoneName.KNEE_L, -0.87, 0, 0) // -50°
    .rotate(BoneName.KNEE_R, -0.96, 0, 0) // -55°
    .rotate(BoneName.SHOULDER_L, 0.52, 0.79, -0.35) // 30°, 45°, -20°
    .rotate(BoneName.SHOULDER_R, 0.61, -0.70, 0.35) // 35°, -40°, 20°
    .rotate(BoneName.ELBOW_L, 0, 0, -1.31) // -75°
    .rotate(BoneName.ELBOW_R, 0, 0, 1.31)
    .position(BoneName.PELVIS, 0, -0.18, 0.28)
    .done<MartialArtsAnimationBuilder>()
    .withGrab("both")

    // Keyframe 200ms: DRIVE down with heavy pressure
    .at(0.2)
    .rotate(BoneName.PELVIS, 0.26, 0.87, 0) // 15°, 50° (press down)
    .rotate(BoneName.SPINE_LOWER, 0.35, 0.96, 0) // 20°, 55° (forward pressure)
    .rotate(BoneName.SPINE_UPPER, 0.52, 0.87, 0) // 30°, 50° (HEAVY chest)
    .rotate(BoneName.KNEE_L, -1.05, 0, 0) // -60° (lower base)
    .rotate(BoneName.KNEE_R, -1.13, 0, 0) // -65° (drive down)
    .rotate(BoneName.SHOULDER_L, 0.70, 0.61, -0.26) // 40°, 35°, -15° (push down)
    .rotate(BoneName.SHOULDER_R, 0.79, -0.52, 0.26) // 45°, -30°, 15°
    .position(BoneName.PELVIS, 0, -0.22, 0.32) // HEAVY down pressure
    .done<MartialArtsAnimationBuilder>()

    // Keyframe 350ms: Opponent FLATTENED on ground
    .at(0.35)
    .rotate(BoneName.PELVIS, 0.35, 0.70, 0) // 20°, 40° (over opponent)
    .rotate(BoneName.SPINE_LOWER, 0.44, 0.79, 0) // 25°, 45° (weight forward)
    .rotate(BoneName.SPINE_UPPER, 0.61, 0.70, 0) // 35°, 40° (chest HEAVY)
    .rotate(BoneName.KNEE_L, -1.13, 0, 0) // -65° (very low)
    .rotate(BoneName.KNEE_R, -1.22, 0, 0) // -70° (crushing)
    .rotate(BoneName.SHOULDER_L, 0.87, 0.52, -0.17) // 50°, 30°, -10° (control)
    .rotate(BoneName.SHOULDER_R, 0.96, -0.44, 0.17) // 55°, -25°, 10°
    .position(BoneName.PELVIS, 0, -0.24, 0.35) // Ground level crushing
    .done<MartialArtsAnimationBuilder>()

    // ═════════════════════════════════════════════════════════════════════
    // TRANSITION PHASE (350-700ms): EXPLOSIVE Move to Side Control
    // ═════════════════════════════════════════════════════════════════════

    // Keyframe 520ms: Rapid position transition - slide to side
    .at(0.52)
    .rotate(BoneName.PELVIS, 0.44, 0.44, 0) // 25°, 25° (shift side)
    .rotate(BoneName.SPINE_LOWER, 0.52, 0.52, 0) // 30°, 30°
    .rotate(BoneName.SPINE_UPPER, 0.70, 0.44, 0) // 40°, 25° (chest over)
    .rotate(BoneName.KNEE_L, -0.96, 0.17, 0) // -55°, 10° (adjust base)
    .rotate(BoneName.KNEE_R, -0.87, 0.26, 0) // -50°, 15° (side position)
    .rotate(BoneName.SHOULDER_L, 0.96, 0.35, -0.09) // 55°, 20°, -5° (underhook)
    .rotate(BoneName.SHOULDER_R, 1.05, -0.26, 0.09) // 60°, -15°, 5° (crossface setup)
    .position(BoneName.PELVIS, -0.08, -0.22, 0.36) // Shift lateral
    .done<MartialArtsAnimationBuilder>()

    // Keyframe 700ms: Side control LOCKED - strategic grips
    .at(0.7)
    .rotate(BoneName.PELVIS, 0.52, 0.26, 0) // 30°, 15° (side position stable)
    .rotate(BoneName.SPINE_LOWER, 0.61, 0.35, 0) // 35°, 20°
    .rotate(BoneName.SPINE_UPPER, 0.79, 0.26, 0) // 45°, 15° (chest across)
    .rotate(BoneName.KNEE_L, -0.79, 0.17, 0) // -45°, 10° (base leg)
    .rotate(BoneName.KNEE_R, -0.70, 0.26, 0) // -40°, 15° (control leg)
    .rotate(BoneName.SHOULDER_L, 1.05, 0.26, -0.09) // 60°, 15°, -5° (underhook DEEP)
    .rotate(BoneName.SHOULDER_R, 1.13, -0.17, 0.17) // 65°, -10°, 10° (crossface)
    .rotate(BoneName.ELBOW_L, 0, 0, -1.05) // -60° (tight control)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.96) // 55° (head control)
    .position(BoneName.PELVIS, -0.14, -0.20, 0.36) // Side control position
    .done<MartialArtsAnimationBuilder>()

    // ═════════════════════════════════════════════════════════════════════
    // DOMINANCE PHASE (700-1200ms): CRUSHING Pressure and Control
    // ═════════════════════════════════════════════════════════════════════

    // Keyframe 1200ms: Complete CRUSHING dominance - heavy settle
    .at(1.2)
    .rotate(BoneName.PELVIS, 0.61, 0.17, 0) // 35°, 10° (HEAVY weight settled)
    .rotate(BoneName.SPINE_LOWER, 0.70, 0.26, 0) // 40°, 15° (chest pressure)
    .rotate(BoneName.SPINE_UPPER, 0.87, 0.17, 0) // 50°, 10° (MAXIMUM pressure)
    .rotate(BoneName.KNEE_L, -0.70, 0.17, 0) // -40°, 10° (stable base)
    .rotate(BoneName.KNEE_R, -0.61, 0.26, 0) // -35°, 15° (pressure leg)
    .rotate(BoneName.SHOULDER_L, 1.13, 0.17, -0.09) // 65°, 10°, -5° (locked deep)
    .rotate(BoneName.SHOULDER_R, 1.22, -0.09, 0.17) // 70°, -5°, 10° (dominant)
    .rotate(BoneName.ELBOW_L, 0, 0, -0.96) // -55° (control grip)
    .rotate(BoneName.ELBOW_R, 0, 0, 0.87) // 50° (head control)
    .rotate(BoneName.HEAD, 0.26, 0.17, 0) // 15°, 10° (looking at opponent)
    .position(BoneName.PELVIS, -0.16, -0.18, 0.36) // Ground control HEAVY
    .done<MartialArtsAnimationBuilder>()
    .withGrab("both") // Maintain dominant grips

    .build();

export const PLAYER_PLAYBACK_CLIPS: ReadonlyMap<string, SkeletalAnimation> = new Map([
  ["hit", hitReaction],
  ["death", death],
  ["ground_prone", groundHold("ground_prone", "엎드림", FALL_FORWARD_ANIMATION)],
  ["ground_supine", groundHold("ground_supine", "누움", FALL_BACKWARD_ANIMATION)],
  ["ground_side_left", groundHold("ground_side_left", "좌측와", FALL_SIDE_LEFT_ANIMATION)],
  ["ground_side_right", groundHold("ground_side_right", "우측와", FALL_SIDE_RIGHT_ANIMATION)],
  ["recovery_prone_standup", recoveryClip("recovery_prone_standup", "엎드린 기상", RECOVERY_PRONE_KEYFRAMES)],
  ["recovery_supine_standup", recoveryClip("recovery_supine_standup", "누운 기상", RECOVERY_SUPINE_KEYFRAMES)],
  ["recovery_roll", recoveryClip("recovery_roll", "회전기상", RECOVERY_ROLL_KEYFRAMES)],
  ["recovery_defensive", recoveryClip("recovery_defensive", "방어기상", RECOVERY_DEFENSIVE_KEYFRAMES)],
  ["gon_ground_control_transition", GON_GROUND_CONTROL_TRANSITION],
]);
