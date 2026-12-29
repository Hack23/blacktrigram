/**
 * Martial Arts Animation Builder
 *
 * Korean martial arts specific animation builder with semantic methods
 * that make animations readable by martial arts practitioners.
 *
 * 한국 무술 애니메이션 빌더 - 무술 전문가가 이해할 수 있는 시맨틱 메서드 제공
 *
 * @module systems/animation
 * @category Animation System
 * @korean 무술애니메이션빌더
 */

import type { AnimationKeyframe, SkeletalAnimation } from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";
import * as THREE from "three";

// Import constants from dedicated constants module
import {
  AnimationType,
  HAND_POSES,
  MARTIAL_POSES,
  calculateStanceWidth,
} from "./MartialArtsConstants";

// Import keyframe configuration helper
import { KeyframeConfig } from "./KeyframeConfig";

// Import hand pose utilities
import {
  applyHandPoseToConfig,
  applyHandPoseToKeyframe,
} from "./HandPoseApplicator";


// Re-export constants for backward compatibility
export { AnimationType, HAND_POSES, MARTIAL_POSES };

// ═══════════════════════════════════════════════════════════════════════════
// TECHNIQUE TIMING CONSTANTS (기술 타이밍 상수)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Technique Timing Constants
 *
 * Defines standard timing phases for martial arts techniques to ensure
 * all movements are visible and comprehensible. Minimum total duration
 * is 0.5s to prevent "teleporting" strikes.
 *
 * Korean martial arts emphasize visible technique phases:
 * - 준비 (Preparation) - Wind-up/chamber
 * - 실행 (Execution) - Strike/extension
 * - 회수 (Recovery) - Retraction
 * - 복귀 (Return) - Return to stance
 *
 * @korean 기술타이밍상수
 */
export const TECHNIQUE_TIMING = {
  /**
   * Fast techniques (빠른 기술)
   * Examples: Jabs, quick strikes, fast kicks
   * Total: 550ms
   */
  FAST: {
    chamber: 0.1, // 100ms wind-up (준비)
    extend: 0.15, // 150ms strike (실행)
    peak: 0.05, // 50ms hold at extension (정점)
    retract: 0.1, // 100ms pull back (회수)
    recover: 0.15, // 150ms return to stance (복귀)
    total: 0.55, // 550ms total
  },
  /**
   * Fast-Medium techniques (빠른-중간 기술)
   * Examples: Low kicks, lead hooks, quick counters
   * Total: 600ms
   */
  FAST_MEDIUM: {
    chamber: 0.1, // 100ms wind-up (준비)
    extend: 0.15, // 150ms strike (실행)
    peak: 0.05, // 50ms hold at extension (정점)
    retract: 0.1, // 100ms pull back (회수)
    recover: 0.2, // 200ms return to stance (복귀)
    total: 0.6, // 600ms total
  },
  /**
   * Medium-Light techniques (중간-가벼운 기술)
   * Examples: Lead uppercuts, backfists, push kicks
   * Total: 700ms
   */
  MEDIUM_LIGHT: {
    chamber: 0.12, // 120ms wind-up (준비)
    extend: 0.18, // 180ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.1, // 100ms pull back (회수)
    recover: 0.22, // 220ms return to stance (복귀)
    total: 0.7, // 700ms total
  },
  /**
   * Medium techniques (중간 기술)
   * Examples: Crosses, roundhouse kicks, hooks
   * Total: 730ms
   */
  MEDIUM: {
    chamber: 0.15, // 150ms wind-up (준비)
    extend: 0.2, // 200ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.12, // 120ms pull back (회수)
    recover: 0.18, // 180ms return to stance (복귀)
    total: 0.73, // 730ms total
  },
  /**
   * Medium-Heavy techniques (중간-무거운 기술)
   * Examples: Body shots, side kicks, crescent kicks
   * Total: 750ms
   */
  MEDIUM_HEAVY: {
    chamber: 0.12, // 120ms wind-up (준비)
    extend: 0.2, // 200ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.2, // 200ms return to stance (복귀)
    total: 0.75, // 750ms total
  },
  /**
   * Heavy-Light techniques (무거운-가벼운 기술)
   * Examples: Hooks, uppercuts, sweep kicks
   * Total: 800ms
   */
  HEAVY_LIGHT: {
    chamber: 0.15, // 150ms wind-up (준비)
    extend: 0.2, // 200ms strike (실행)
    peak: 0.1, // 100ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.2, // 200ms return to stance (복귀)
    total: 0.8, // 800ms total
  },
  /**
   * Heavy-Medium techniques (무거운-중간 기술)
   * Examples: Question mark kicks, crescent kicks
   * Total: 850ms
   */
  HEAVY_MEDIUM: {
    chamber: 0.12, // 120ms wind-up (준비)
    extend: 0.22, // 220ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.28, // 280ms return to stance (복귀)
    total: 0.85, // 850ms total
  },
  /**
   * Heavy techniques (무거운 기술)
   * Examples: Spinning kicks, power punches, jumping techniques
   * Total: 1000ms
   */
  HEAVY: {
    chamber: 0.2, // 200ms wind-up (준비)
    extend: 0.3, // 300ms strike (실행)
    peak: 0.12, // 120ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.23, // 230ms return to stance (복귀)
    total: 1.0, // 1000ms total
  },
  /**
   * Combo techniques (연속 기술)
   * Examples: Jab-cross, double hooks, double kicks
   * Total: 700ms
   */
  COMBO_FAST: {
    chamber: 0.08, // 80ms wind-up (준비)
    extend: 0.12, // 120ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.1, // 100ms pull back (회수)
    recover: 0.32, // 320ms return to stance (복귀)
    total: 0.7, // 700ms total (sum of all phases)
  },
  /**
   * Jumping techniques (뛰어차기 기술)
   * Examples: Jumping kicks, jumping punches
   * Total: 900ms
   */
  JUMPING: {
    chamber: 0.18, // 180ms wind-up (준비)
    extend: 0.22, // 220ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.12, // 120ms pull back (회수)
    recover: 0.3, // 300ms return to stance (복귀)
    total: 0.9, // 900ms total
  },
  /**
   * Combo heavy techniques (연속 무거운 기술)
   * Examples: Double kicks with different heights
   * Total: 950ms
   */
  COMBO_HEAVY: {
    chamber: 0.12, // 120ms wind-up (준비)
    extend: 0.22, // 220ms strike (실행)
    peak: 0.08, // 80ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.38, // 380ms return to stance (복귀)
    total: 0.95, // 950ms total (sum of all phases)
  },
  /**
   * Spinning techniques (회전 기술)
   * Examples: Spinning backfist, tornado kick, spinning heel kick, spinning back kick
   * Total: 1200ms
   */
  SPINNING: {
    chamber: 0.3, // 300ms wind-up with rotation start (준비+회전)
    extend: 0.35, // 350ms strike through rotation (실행)
    peak: 0.12, // 120ms hold at extension (정점)
    retract: 0.15, // 150ms pull back (회수)
    recover: 0.28, // 280ms complete rotation recovery (복귀)
    total: 1.2, // 1200ms total
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// MARTIAL ARTS ANIMATION BUILDER (무술 애니메이션 빌더)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Martial Arts Animation Builder
 *
 * Fluent API for creating Korean martial arts animations with semantic methods.
 * Designed to be readable by martial arts practitioners.
 *
 * @example
 * ```typescript
 * // Create a front kick (앞차기)
 * const frontKick = MartialArtsAnimationBuilder
 *   .create("front_kick", "앞차기")
 *   .asAttack(0.55)
 *   .chamber()           // 준비 - Knee lifts
 *   .withHighGuard()     // 상단방어 - Protect face
 *   .extend()            // 차기 - Leg extends
 *   .retract()           // 회수 - Return to chamber
 *   .recover()           // 복귀 - Return to stance
 *   .build();
 * ```
 *
 * @korean 무술애니메이션빌더
 */
export class MartialArtsAnimationBuilder {
  private name: string;
  private koreanName: string;
  private duration: number = 0.5;
  private type: "attack" | "defense" | "movement" | "idle" | "stance" | "walk" =
    "attack";
  private loop: boolean = false;
  private keyframes: AnimationKeyframe[] = [];
  private currentTime: number = 0;

  private constructor(name: string, koreanName: string) {
    this.name = name;
    this.koreanName = koreanName;
  }

  /**
   * Create new martial arts animation
   * @param name - English animation name
   * @param koreanName - Korean animation name (한글이름)
   */
  static create(name: string, koreanName: string): MartialArtsAnimationBuilder {
    return new MartialArtsAnimationBuilder(name, koreanName);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ANIMATION TYPE SETTERS (애니메이션 타입 설정)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Configure as attack animation (공격 애니메이션)
   */
  asAttack(duration: number): this {
    this.type = "attack";
    this.duration = duration;
    return this;
  }

  /**
   * Configure as defense animation (방어 애니메이션)
   */
  asDefense(duration: number): this {
    this.type = "defense";
    this.duration = duration;
    return this;
  }

  /**
   * Configure as movement animation (이동 애니메이션)
   */
  asMovement(duration: number, shouldLoop: boolean = false): this {
    this.type = "movement";
    this.duration = duration;
    this.loop = shouldLoop;
    return this;
  }

  /**
   * Configure as idle/stance animation (대기 애니메이션)
   */
  asIdle(duration: number, shouldLoop: boolean = true): this {
    this.type = "idle";
    this.duration = duration;
    this.loop = shouldLoop;
    return this;
  }

  /**
   * Configure as stance transition animation (자세 전환 애니메이션)
   */
  asStance(duration: number, shouldLoop: boolean = false): this {
    this.type = "stance";
    this.duration = duration;
    this.loop = shouldLoop;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STANCE METHODS (자세 메서드)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Add initial fighting stance keyframe (기본 자세)
   *
   * Adds a neutral fighting stance at time 0 as the starting position
   * for attack animations. This is the ready position before techniques.
   *
   * Rig-true base: pelvis dropped 3cm with flexed knees (knee flexion
   * is X-POSITIVE on this rig — the previous negative values hyperextended
   * the knees), feet slightly turned out, torso bladed, hands in guard.
   * Runtime guard fitting replaces this frame with the stance's own
   * guard, but catalogs played raw (previews, probes) start in a real
   * ready posture.
   *
   * @korean 기본자세추가
   */
  stance(): this {
    const guard = MARTIAL_POSES.GUARD;
    this.addKeyframe(0, "linear", (kf) => {
      kf.rotate(BoneName.HIP_R, -0.2, 0, 0.06);
      kf.rotate(BoneName.HIP_L, -0.2, 0, -0.06);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0, -0.12, 0);
      kf.rotate(BoneName.FOOT_L, 0, 0.1, 0);

      // Torso: bladed ready posture (right side back), chin tucked
      kf.rotate(BoneName.PELVIS, 0.08, 0.22, 0);
      kf.rotate(BoneName.SPINE_LOWER, 0.04, 0.04, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.06, 0.08, 0);
      kf.rotate(BoneName.HEAD, -0.06, -0.08, 0);

      // Arms in guard position
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...guard.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...guard.rightElbow);

      kf.position(BoneName.PELVIS, 0, -0.03, 0);

      // Fists in guard
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    // Don't advance currentTime - stance is at time 0
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // KICK TECHNIQUES (발차기 기술)
  // ═══════════════════════════════════════════════════════════════════════









  // ═══════════════════════════════════════════════════════════════════════
  // PUNCH TECHNIQUES (주먹 기술)
  // ═══════════════════════════════════════════════════════════════════════




  // ═══════════════════════════════════════════════════════════════════════
  // ELBOW & KNEE TECHNIQUES (팔꿈치/무릎 기술)
  // ═══════════════════════════════════════════════════════════════════════







  // ═══════════════════════════════════════════════════════════════════════
  // VITAL POINT STRIKES - DARKOPS (급소격 - 암살기술)
  // ═══════════════════════════════════════════════════════════════════════


  // ═══════════════════════════════════════════════════════════════════════
  // GRAPPLING TECHNIQUES (잡기 기술)
  // ═══════════════════════════════════════════════════════════════════════



  /**
   * Joint lock application (관절기)
   * @korean 관절기
   */
  jointLock(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Two-on-one arm control, hands forward (R: Y-, L: Y+)
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.85, -0.55);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.6);
      kf.rotate(BoneName.WRIST_L, 0, 0.55, -0.35);
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.85, 0.55);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.4);
      kf.rotate(BoneName.PELVIS, 0.15, 0.35, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.2, 0.2, -0.1);
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.1, 0.05);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }



  // ═══════════════════════════════════════════════════════════════════════
  // SPECIALIZED GRAPPLING (특수 잡기 기술)
  // ═══════════════════════════════════════════════════════════════════════


  /**
   * Takedown entry - Shoot and grab the legs (태클진입)
   *
   * Low driving posture: torso pitched over, arms reaching for the
   * legs, knees deeply flexed (front knee loaded).
   *
   * @korean 태클진입
   */
  takedownShoot(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0.7, 0.1, 0);
      kf.rotate(BoneName.SPINE_LOWER, 0.45, 0.05, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.3, 0, 0);
      // Arms reach low for the legs (R: Y-, L: Y+)
      kf.rotate(BoneName.SHOULDER_L, 0.5, 0.65, -0.3);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.6);
      kf.rotate(BoneName.SHOULDER_R, 0.5, -0.65, 0.3);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.6);
      // Driving legs: lead knee loaded, hips flexed
      kf.rotate(BoneName.KNEE_L, 0.8, 0, 0);
      kf.rotate(BoneName.KNEE_R, 1.2, 0, 0);
      kf.rotate(BoneName.HIP_R, -0.6, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.25, 0.15);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Takedown finish - Lift and dump (태클완료)
   * @korean 태클완료
   */
  takedownDump(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0.2, 0.35, 0);
      kf.rotate(BoneName.SPINE_LOWER, 0.12, 0.2, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.08, 0.1, -0.08);
      // Arms secure and dump (R: Y-, L: Y+)
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.65, -0.45);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.1);
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.65, 0.45);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.1);
      // Legs drive forward (knee flexion is X-positive)
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.5, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.1, 0.25);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }



  /**
   * Counter parry - Quick deflection into the counter (반격막기)
   * @korean 반격막기
   */
  counterParry(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.55, 0.6);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.9);
      kf.rotate(BoneName.WRIST_L, 0, 0.3, 0);
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_R, ...guard.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...guard.rightElbow);
      kf.rotate(BoneName.PELVIS, 0, -0.2, 0);
      kf.rotate(BoneName.KNEE_L, 0.3, 0, 0);
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Counter strike - Fast return strike (반격치기)
   *
   * Right-hand straight strike off the parry: full extension with
   * the hips unwound into it (right side forward = pelvis/spine
   * Y-negative on this rig).
   *
   * @korean 반격치기
   */
  counterStrike(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Straight right extension (values formerly PUNCH_PHASES.EXTENSION):
      // arm snapped straight, pronated fist, hikite left arm, hips unwound
      kf.rotate(BoneName.SHOULDER_R, 0.35, -1.32, 0.12);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.16);
      kf.rotate(BoneName.WRIST_R, 0.55, 0, 0);
      kf.rotate(BoneName.SHOULDER_L, 0.5, 0.3, 0.35);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.55);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.14, 0);
      kf.rotate(BoneName.SPINE_MIDDLE, 0, -0.098, 0);
      kf.rotate(BoneName.PELVIS, 0, -0.3, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Sweep - Low sweeping leg (걸기)
   *
   * Support knee deeply bent, sweeping leg extended low out to the
   * side-back, torso pitched in over it. Rotation-only (the old
   * foot position offset stretched the leg).
   *
   * @korean 걸기
   */
  sweep(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.KNEE_L, 0.95, 0, 0); // Support leg deep bend
      kf.rotate(BoneName.HIP_R, 0.35, 0, 1.1); // Sweeping leg low, out-back
      kf.rotate(BoneName.KNEE_R, 0.15, 0, 0);
      kf.rotate(BoneName.PELVIS, 0.25, -0.7, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.45, -0.3, 0);
      kf.position(BoneName.PELVIS, 0.1, -0.28, 0);
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Parry - Deflect the incoming attack (막기)
   * @korean 막기
   */
  parry(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Left forearm deflects outward (left forward = Y+, flexion Z-)
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.55, 0.55);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.85);
      kf.rotate(BoneName.WRIST_L, 0, 0.35, 0);
      kf.rotate(BoneName.PELVIS, 0, -0.22, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.18, 0);
      kf.rotate(BoneName.KNEE_L, 0.3, 0, 0);
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "left");
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * High block defensive pose (상단막기)
   *
   * Hands at temple level (MARTIAL_POSES.HIGH_GUARD) — rising outer
   * forearms meet high attacks.
   *
   * @korean 상단막기
   */
  blockHigh(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      this.applyHighGuardArms(kf);
      kf.rotate(BoneName.KNEE_L, 0.2, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Low block defensive pose (하단막기)
   *
   * Hands dropped to abdomen level, forearms angled down-in to meet
   * low attacks (values mirror KoreanGuardPositions LOW_GUARD).
   *
   * @korean 하단막기
   */
  blockLow(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_L, 0.35, 0.55, 1.15);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.05);
      kf.rotate(BoneName.SHOULDER_R, 0.35, -0.55, -1.15);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.05);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.PELVIS, 0.1, 0, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }


  // ═══════════════════════════════════════════════════════════════════════
  // MOVEMENT TECHNIQUES (이동 기술)
  // ═══════════════════════════════════════════════════════════════════════


  /**
   * Forward step - Weight transfers forward (전진)
   * @korean 전진
   */
  forwardStep(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Lead leg steps forward (hip flexion is X-negative)
      kf.rotate(BoneName.HIP_R, -0.35, 0.1, 0);
      kf.rotate(BoneName.KNEE_R, 0.3, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0.1, 0, 0);
      // Rear leg pushes off (hip extension is X-positive)
      kf.rotate(BoneName.HIP_L, 0.15, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.15, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.05, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0, 0.15);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Backward step - Weight transfers backward (후진)
   * @korean 후진
   */
  backwardStep(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.HIP_R, 0.1, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      // Rear leg steps back (hip extension is X-positive)
      kf.rotate(BoneName.HIP_L, 0.25, 0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.FOOT_L, 0.1, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, -0.05, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0, -0.15);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Side step left - Lateral evasion (좌측이동)
   * @korean 좌측이동
   */
  sideStepLeft(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Left leg reaches out (left abduction is Z-negative)
      kf.rotate(BoneName.HIP_L, -0.1, 0, -0.3);
      kf.rotate(BoneName.KNEE_L, 0.2, 0, 0);
      kf.rotate(BoneName.HIP_R, 0.05, 0, -0.15);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      kf.rotate(BoneName.PELVIS, 0, -0.1, 0);
      kf.position(BoneName.PELVIS, -0.2, 0, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Side step right - Lateral evasion (우측이동)
   * @korean 우측이동
   */
  sideStepRight(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Right leg reaches out (right abduction is Z-positive)
      kf.rotate(BoneName.HIP_R, -0.1, 0, 0.3);
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
      kf.rotate(BoneName.HIP_L, 0.05, 0, 0.15);
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.PELVIS, 0, 0.1, 0);
      kf.position(BoneName.PELVIS, 0.2, 0, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Lateral shift movement (측면이동)
   * @korean 측면이동
   */
  shift(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      kf.rotate(BoneName.PELVIS, 0, 0.2, 0);
      kf.position(BoneName.PELVIS, 0.15, 0, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Rotation/pivot movement (회전)
   *
   * The pelvis carries the turn; the spine adds only a small relative
   * lead so the torso turns as one unit (no corkscrew).
   *
   * @korean 회전
   */
  rotate(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0, 1.1, 0);
      kf.rotate(BoneName.SPINE_LOWER, 0, 0.15, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0, 0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.2, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }



  /**
   * Duck/crouch movement (숙이기)
   * @korean 숙이기
   */
  duck(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.KNEE_L, 0.6, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.6, 0, 0);
      kf.rotate(BoneName.PELVIS, 0.15, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.2, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.15, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Lean back movement (뒤로젖히기)
   * @korean 뒤로젖히기
   */
  lean(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SPINE_LOWER, -0.2, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, -0.25, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.15, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.15, 0, 0);
      kf.rotate(BoneName.PELVIS, -0.1, 0, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }



  // ═══════════════════════════════════════════════════════════════════════
  // GUARD POSITIONS (방어 자세)
  // ═══════════════════════════════════════════════════════════════════════




  // ═══════════════════════════════════════════════════════════════════════
  // HAND POSES (손 모양)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Helper to apply finger rotations from a hand pose to a keyframe
   * @internal
   */
  private applyHandPose(
    kf: KeyframeConfig,
    pose: (typeof HAND_POSES)[keyof typeof HAND_POSES],
    hand: "left" | "right" | "both",
  ): void {
    applyHandPoseToConfig(kf, pose, hand);
  }



  /**
   * Apply grab pose - Grappling and holds (잡기)
   * @param hand Which hand(s) to apply the pose to
   * @korean 잡기손
   */
  withGrab(hand: "left" | "right" | "both" = "both"): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.GRAB, hand);
    }
    return this;
  }

  /**
   * Helper to apply finger rotations from a hand pose to an existing keyframe
   * @internal
   */
  private applyHandPoseToKeyframe(
    kf: AnimationKeyframe,
    pose: (typeof HAND_POSES)[keyof typeof HAND_POSES],
    hand: "left" | "right" | "both",
  ): void {
    applyHandPoseToKeyframe(kf, pose, hand);
  }


  // ═══════════════════════════════════════════════════════════════════════
  // FOOT POSITIONING (발 위치)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Apply foot positions based on stance width (발너비)
   * Sets left and right foot X positions symmetrically around center
   *
   * @param stanceWidthMultiplier - Multiplier from KOREAN_STANCE_BIOMECHANICS
   * @param shoulderWidth - Fighter's shoulder width in centimeters
   * @korean 발너비적용
   *
   * @example
   * ```typescript
   * // Jin Thunder stance (2.0x shoulder width)
   * .withFootWidth(2.0, 46)  // 0.92m total width
   *
   * // Son Wind stance (0.0x - crane stance)
   * .withFootWidth(0.0, 46)  // 0m - single leg
   * ```
   */
  withFootWidth(stanceWidthMultiplier: number, shoulderWidth: number): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    const bonePositions = lastKf?.bonePositions;
    if (bonePositions) {
      // Calculate symmetric foot positions using shared helper
      const totalWidth = calculateStanceWidth(
        stanceWidthMultiplier,
        shoulderWidth,
      );
      const halfWidth = totalWidth / 2;

      // Create new map with existing positions plus foot positions
      const newPositions = new Map<BoneName, THREE.Vector3>();
      bonePositions.forEach((pos, bone) => {
        newPositions.set(bone as BoneName, pos);
      });
      newPositions.set(BoneName.FOOT_L, new THREE.Vector3(-halfWidth, 0, 0));
      newPositions.set(BoneName.FOOT_R, new THREE.Vector3(halfWidth, 0, 0));

      // Replace with new map (cast to writable for assignment)
      (
        lastKf as { bonePositions: ReadonlyMap<BoneName, THREE.Vector3> }
      ).bonePositions = newPositions as ReadonlyMap<BoneName, THREE.Vector3>;
    }
    return this;
  }


  // ═══════════════════════════════════════════════════════════════════════
  // RECOVERY & COMMON (복귀 & 공통)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Recover to fighting guard (복귀)
   * Returns to neutral stance with torso reset
   * @korean 복귀
   */
  recover(timeOffset: number = 0.1, easing: string = "ease-in"): this {
    const guard = MARTIAL_POSES.GUARD;
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Reset legs to the soft ready crouch (knee flexion is X-positive)
      kf.rotate(BoneName.HIP_R, -0.2, 0, 0.06);
      kf.rotate(BoneName.HIP_L, -0.2, 0, -0.06);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0, 0, 0);
      kf.rotate(BoneName.FOOT_L, 0, 0, 0);
      // Reset spine and pelvis to neutral
      kf.rotate(BoneName.PELVIS, 0.08, 0.22, 0);
      this.resetTorsoRotation(kf);
      // Apply guard
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...guard.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...guard.rightElbow);
      // Reset positions
      kf.position(BoneName.PELVIS, 0, -0.03, 0);
      kf.position(BoneName.FOOT_R, 0, 0, 0);
      // Fists up for guard
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }


  // ═══════════════════════════════════════════════════════════════════════
  // TORSO RESET & GUARD-ARM HELPERS (허리복귀 & 방어팔 도우미)
  // ═══════════════════════════════════════════════════════════════════════



  /**
   * Reset torso to neutral position (허리중립)
   *
   * Returns all spine bones to neutral rotation (0, 0, 0).
   * Used during recovery phases to return to fighting stance.
   *
   * @param kf - KeyframeConfig to reset
   *
   * @korean 허리중립
   */
  private resetTorsoRotation(kf: KeyframeConfig): void {
    kf.rotate(BoneName.SPINE_LOWER, 0, 0, 0);
    kf.rotate(BoneName.SPINE_MIDDLE, 0, 0, 0);
    kf.rotate(BoneName.SPINE_UPPER, 0, 0, 0);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // GUARD ARM HELPERS (방어 팔 도우미)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Apply high-guard arms (상단방어 팔)
   *
   * Shared by every kick/elbow method: hands at temple level protecting
   * the head while the technique is exposed. Values come from
   * MARTIAL_POSES.HIGH_GUARD — never hand-tuned per method again.
   */
  private applyHighGuardArms(kf: KeyframeConfig): void {
    const hg = MARTIAL_POSES.HIGH_GUARD;
    kf.rotate(BoneName.SHOULDER_L, ...hg.leftShoulder);
    kf.rotate(BoneName.ELBOW_L, ...hg.leftElbow);
    kf.rotate(BoneName.SHOULDER_R, ...hg.rightShoulder);
    kf.rotate(BoneName.ELBOW_R, ...hg.rightElbow);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // LOW-LEVEL API (저수준 API)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Add custom keyframe with callback
   */
  private addKeyframe(
    time: number,
    easing: string,
    configure: (kf: KeyframeConfig) => void,
  ): void {
    const kf = new KeyframeConfig();
    configure(kf);
    this.keyframes.push({
      time,
      easing: easing as "linear" | "ease-in" | "ease-out" | "ease-in-out",
      boneRotations: kf.rotations,
      bonePositions: kf.positions,
    });
  }

  /**
   * Add raw keyframe at specific time
   */
  at(time: number, easing: string = "linear"): KeyframeConfig {
    const kf = new KeyframeConfig();
    kf.setBuilder(this, time, easing);
    return kf;
  }

  /**
   * Internal: Add keyframe from KeyframeConfig
   */
  _addKeyframe(kf: AnimationKeyframe): void {
    this.keyframes.push(kf);
  }

  /**
   * Build the complete animation
   *
   * Automatically normalizes timing to ensure animations start at time 0.
   * This is important for animation system consistency and performance.
   */
  build(): SkeletalAnimation {
    // Normalize keyframe timing to start at 0
    // This ensures all animations begin at the same reference point
    let normalizedKeyframes = this.keyframes;

    if (this.keyframes.length > 0) {
      const firstTime = this.keyframes[0].time;

      // If animation doesn't start at 0, normalize all keyframe times
      if (firstTime !== 0) {
        normalizedKeyframes = this.keyframes.map((kf) => ({
          ...kf,
          time: kf.time - firstTime,
        }));
      }
    }

    return {
      name: this.name,
      koreanName: this.koreanName,
      duration: this.duration,
      loop: this.loop,
      type: this.type,
      keyframes: normalizedKeyframes,
    };
  }
}
