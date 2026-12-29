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
  ELBOW_PHASES,
  HAND_POSES,
  KICK_PHASES,
  KNEE_PHASES,
  MARTIAL_POSES,
  PUNCH_PHASES,
  calculateStanceWidth,
} from "./MartialArtsConstants";

// Import keyframe configuration helper
import { KeyframeConfig } from "./KeyframeConfig";

// Import guard position types
import type { GuardPositionType } from "./KoreanGuardPositions";

// Import hand pose utilities
import {
  applyHandPoseToConfig,
  applyHandPoseToKeyframe,
} from "./HandPoseApplicator";

// Import kick phase utilities (one applicator for all kick/knee phases)
import { applyKickPhaseToConfig } from "./KickPhaseApplicator";

// Import martial pose utilities
import { applyMartialPoseToKeyframe } from "./MartialPoseApplicator";

// Import punch phase utilities
import { applyPunchPhaseToConfig } from "./PunchPhaseApplicator";

// Import trigram guard applicator for full-body stance poses
import { TrigramStance } from "@/types/common";
import {
  applyTrigramGuardToConfig,
  getGuardArmBase,
  type TrigramGuardOptions,
} from "./TrigramGuardApplicator";

// Re-export constants for backward compatibility
export { AnimationType, HAND_POSES, KICK_PHASES, MARTIAL_POSES, PUNCH_PHASES };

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

  /**
   * Chamber - Knee lifted tight for a front kick (준비자세)
   *
   * Rig-true front-kick chamber (KICK_PHASES.CHAMBER): hip flexed past
   * horizontal (hip X-negative), shin folded tight (knee X-positive),
   * support knee soft, hands in high guard. Rotation-only — the old
   * chamber also set limb position offsets, which stretched segments.
   *
   * @korean 준비자세
   */
  chamber(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.CHAMBER, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.SPINE_LOWER, -0.05, 0, 0); // Slight back lean
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Extend - Shin snaps out to the target (차기 - 확장)
   *
   * Front-kick extension (KICK_PHASES.EXTENSION): hip stays flexed,
   * knee snaps to near-straight, ankle dorsiflexed so the ball of the
   * foot leads. Impact frame of the front kick.
   *
   * @korean 차기확장
   */
  extend(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.SPINE_LOWER, 0.05, 0, 0); // Hip thrust into the strike
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Retract - Return to chamber (회수)
   *
   * The leg returns THROUGH the chamber position (proper kicking
   * mechanics): the knee re-folds before the foot sets down, so the
   * kick stays protected and reachable for a follow-up.
   *
   * @korean 회수자세
   */
  retract(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.CHAMBER, {
        highlightKickingFoot: true,
      });
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Set down - Foot returns to the floor (착지)
   * @korean 착지
   */
  setDown(timeOffset: number = 0.1, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Land into the soft ready crouch (matches recover()/stance())
      kf.rotate(BoneName.HIP_R, -0.2, 0, 0.06);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0, 0, 0);
      kf.rotate(BoneName.HIP_L, -0.2, 0, -0.06);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.03, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Roundhouse chamber - 돌려차기 준비
   *
   * Hip opened across the body with the knee cocked tight; the pelvis
   * begins the turn that whips the shin through. Support foot pivots
   * on the ball to start opening the hips (축발 회전).
   *
   * @korean 돌려차기준비
   */
  roundhouseChamber(
    timeOffset: number = 0.1,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.ROUNDHOUSE_CHAMBER, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 0.79, 0); // Support-foot pivot begins
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Roundhouse extension - 돌려차기 실행
   *
   * Pelvis fully opened (~72°), instep whipping through on a straight
   * leg with only a small relative spine contribution (stacking
   * near-full turns on pelvis + spine corkscrewed the torso — the
   * pelvis carries the turn, the spine rides).
   *
   * @korean 돌려차기
   */
  roundhouseExtend(
    timeOffset: number = 0.15,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.ROUNDHOUSE_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 1.57, 0); // Support foot pivots 90°
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Side kick chamber - 옆차기 준비
   *
   * Body bladed sideways, heel cocked at the hip, head turned back
   * toward the opponent (counter-rotation against the pelvis turn).
   *
   * @korean 옆차기준비
   */
  sideKickChamber(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.SIDE_CHAMBER, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 0.45, 0); // Eyes stay on the opponent
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Side kick extension - 옆차기 실행
   *
   * Bladed hips drive the heel straight through the target line;
   * torso leans away from the kick for counterbalance (carried by
   * the phase's spineLean).
   *
   * @korean 옆차기
   */
  sideKickExtend(timeOffset: number = 0.1, easing: string = "linear"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.SIDE_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 0.45, 0); // Eyes stay on the opponent
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Axe kick rise - Leg rises overhead for 내려차기
   *
   * Straight leg presented at full height (hip flexed past horizontal),
   * torso leaned back to counterbalance the raised leg.
   *
   * @korean 내려차기올리기
   */
  axeKickRise(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.HIGH_PEAK, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.SPINE_LOWER, -0.12, 0, 0); // Lean back against the leg
      kf.rotate(BoneName.FOOT_L, 0, 0.5, 0); // Support foot slight pivot
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Axe kick chop - Heel chops down the centre line (내려차기)
   * @korean 내려차기
   */
  axeKickChop(timeOffset: number = 0.1, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.AXE_CHOP, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 0.5, 0); // Support foot stays pivoted
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Back kick spin - Half-turn into the chamber for 뒤차기
   *
   * The pelvis carries ~86° of the turn; the spine adds only a small
   * relative lead and the HEAD counter-rotates so the fighter keeps
   * eyes on the opponent (looking over the shoulder is critical for
   * an accurate back kick). Support foot pivots on the ball.
   *
   * @korean 뒤차기회전
   */
  backKickSpin(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.BACK_SPIN, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 1.0, 0); // Look over the shoulder at target
      kf.rotate(BoneName.FOOT_L, 0, 1.4, 0); // Support foot pivots with turn
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Back kick thrust - Heel drives backward for 뒤차기
   *
   * Body completes the ~180° turn at the pelvis; spine rides with
   * near-zero relative rotation (stacking -3.0 on each spine bone
   * corkscrewed the chest ~1.4 extra turns). The straight leg drives
   * the heel back along the facing line, ankle dorsiflexed to present
   * the heel (뒤꿈치).
   *
   * @korean 뒤차기
   */
  backKickThrust(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.BACK_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 1.4, 0); // Eyes stay on the opponent
      kf.rotate(BoneName.FOOT_L, 0, 1.2, 0); // Support foot pivoted through
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Low kick chamber - Small knee lift for low kick (하단차기준비)
   * @korean 하단차기준비
   */
  lowKickChamber(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.LOW_CHAMBER, {
        highlightKickingFoot: true,
      });
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Low kick sweep - Shin wrapped across the thigh (하단차기)
   *
   * Low roundhouse contact shape: the shin lands across the thigh
   * with a partially flexed knee and the pelvis opened part-way.
   *
   * @korean 하단차기
   */
  lowKickSweep(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.LOW_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 0.7, 0); // Support foot pivot
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Crescent kick chamber - Leg cocked across the body (반달차기준비)
   * @korean 반달차기준비
   */
  crescentKickChamber(
    timeOffset: number = 0.1,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.CRESCENT_CHAMBER, {
        highlightKickingFoot: true,
      });
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Crescent kick arc - Blade of the foot sweeps across (반달차기)
   * @korean 반달차기
   */
  crescentKickArc(
    timeOffset: number = 0.12,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.CRESCENT_EXTENSION, {
        highlightKickingFoot: true,
      });
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Push kick chamber - Knee up, sole presented (밀어차기준비)
   * @korean 밀어차기준비
   */
  pushKickChamber(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.PUSH_CHAMBER, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 0.4, 0); // Support foot pivot
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Push kick thrust - Flat sole drives through (밀어차기)
   * @korean 밀어차기
   */
  pushKickThrust(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.PUSH_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 0.8, 0); // Support foot pivot for power
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Spinning heel kick - 뒤돌려차기
   *
   * Emitted as TWO keys (turn-in at 45%, heel contact) so quaternion
   * interpolation turns the short way through each half instead of
   * reversing mid-spin. The pelvis carries the ~252° of turn; the
   * spine stays near-neutral relative to it (the old pelvis+spine
   * stack corkscrewed ~12.8 rad). Support foot counter-yaws against
   * the pelvis so it reads as planted while the body spins.
   *
   * @korean 뒤돌려차기
   */
  spinningHeelKick(
    timeOffset: number = 0.3,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset * 0.45, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.SPINNING_HEEL_TURN, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 2.0, 0); // Planted pivot (counter pelvis yaw)
      this.applyHighGuardArms(kf);
    });
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.SPINNING_HEEL_CONTACT, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 4.2, 0); // Planted pivot (counter pelvis yaw)
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Hook kick extension - Leg extends past target (후려차기 연장)
   *
   * First phase of the hook kick: the leg whips past the target like
   * an over-rotated roundhouse so the heel can hook back into it.
   * Distinct from the crescent kick, which sweeps across the body.
   *
   * @korean 후려차기연장
   */
  hookKickExtend(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.HOOK_KICK_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 0.9, 0); // Track the target through the turn
      kf.rotate(BoneName.FOOT_L, 0, 1.6, 0); // Support foot pivot
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Hook kick hook-back - Heel hooks into the target (후려차기 후림)
   *
   * Second phase: the knee snaps and the heel hooks back toward the
   * target, striking with 뒤꿈치 from an unexpected angle.
   *
   * @korean 후려차기후림
   */
  hookKickHook(timeOffset: number = 0.12, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.HOOK_KICK_HOOK, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.HEAD, 0, 0.7, 0); // Keep eyes on the target
      kf.rotate(BoneName.FOOT_L, 0, 1.2, 0); // Support foot pivot
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Tornado kick - Jump with 360° turn into a roundhouse (회전차기)
   *
   * Two keys (tucked turn-in at 40%, roundhouse whipped out near the
   * full turn at the apex). The pelvis carries the spin; the spine
   * adds only a small relative lean (the old pelvis+spine stack
   * corkscrewed ~18 rad). Pelvis lift is root motion, held through
   * the apex until recover() lands the fighter.
   *
   * @korean 회전차기도약
   */
  tornadoJump(timeOffset: number = 0.45): this {
    this.addKeyframe(this.currentTime + timeOffset * 0.4, "ease-out", (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.TORNADO_TURN, {
        highlightKickingFoot: true,
      });
      kf.position(BoneName.PELVIS, 0, 0.3, 0); // Rising off the floor
      kf.rotate(BoneName.SHOULDER_L, 0.5, 0.6, 0.4); // Arms swing for momentum
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.6);
      kf.rotate(BoneName.SHOULDER_R, 0.5, -0.6, -0.4);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.6);
    });
    this.addKeyframe(this.currentTime + timeOffset, "ease-in", (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.TORNADO_APEX, {
        highlightKickingFoot: true,
      });
      kf.position(BoneName.PELVIS, 0, 0.5, 0); // Apex height
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PUNCH TECHNIQUES (주먹 기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Punch chamber - Fist at hip with vertical palm (주먹준비자세)
   * Korean martial arts chamber position with fist vertical (세로주먹)
   * @param timeOffset Time offset in seconds
   * @param hand Which hand to chamber ("left" | "right")
   * @param easing Easing function
   * @korean 주먹준비자세
   */
  punchChamber(
    timeOffset: number = 0.1,
    hand: "left" | "right" = "right",
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.CHAMBER, hand, {
        includeWrist: true,
        includeOppositeArm: true,
        includeSpineMiddle: false,
      });
      // Form fist during chamber
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Punch wind-up - Arm coils back (주먹준비)
   * @param timeOffset Time offset in seconds
   * @param hand Which hand to wind up ("left" | "right")
   * @param easing Easing function
   * @korean 주먹준비
   */
  punchWindup(
    timeOffset: number = 0.08,
    hand: "left" | "right" = "right",
    easing: string = "linear",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.WINDUP, hand, {
        includeOppositeArm: true,
      });
      // Form fist during windup
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Punch extension - Arm extends with hip unwind (지르기)
   *
   * Straight-punch mechanics live in PUNCH_PHASES.EXTENSION (arm snap,
   * pronation, hikite opposite arm, ~30° total chest yaw). The former
   * applyPunchTorsoRotation helper stacked an extra 20° counter-rotation
   * on top (77° total measured) and is deleted.
   *
   * @param timeOffset Time offset in seconds
   * @param hand Which hand to extend ("left" | "right")
   * @param easing Easing function
   * @korean 지르기
   */
  punchExtend(
    timeOffset: number = 0.07,
    hand: "left" | "right" = "right",
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.EXTENSION, hand, {
        includeWrist: true,
        includeSpineMiddle: true,
        includeOppositeArm: true,
      });
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Punch peak - Maximum extension, impact frame (정점)
   * @param timeOffset Time offset in seconds
   * @param hand Which hand is extended ("left" | "right")
   * @param easing Easing function
   * @korean 정점
   */
  punchPeak(
    timeOffset: number = 0.05,
    hand: "left" | "right" = "right",
    easing: string = "linear",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.PEAK, hand, {
        includeWrist: true,
        includeSpineMiddle: true,
        includeOppositeArm: true,
      });
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Cross punch - Rear-hand straight punch (크로스)
   *
   * Uses the shared PEAK straight-punch phase on the LEFT hand
   * (sagittally mirrored by the applicator) for full hip unwind.
   *
   * @korean 크로스
   */
  crossPunch(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.PEAK, "left", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Palm strike - Palm-heel extension (장권)
   *
   * Straight extension without pronation-driven fist roll; the open
   * palm presents the heel of the hand at impact.
   *
   * @korean 장권
   */
  palmStrike(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.EXTENSION, "right", {
        includeWrist: false,
        includeSpineMiddle: true,
      });
      kf.rotate(BoneName.WRIST_R, -0.55, 0, 0.1); // Heel of palm presented
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Hook punch - Circular punch targeting temple (후크)
   *
   * The forearm sweeps horizontal via elbow Y-rotation (HOOK_PEAK
   * phase), keeping the fist at chin height through the arc; rear
   * foot pivots inward as the hips swing through.
   *
   * @param timeOffset Time offset in seconds
   * @param hand Which hand is hooking ("left" | "right")
   * @param easing Easing function
   * @korean 후크
   */
  hookPunch(
    timeOffset: number = 0.1,
    hand: "left" | "right" = "right",
    easing: string = "ease-out",
  ): this {
    const isRight = hand === "right";
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.HOOK_PEAK, hand, {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      // Rear-foot pivot as the hip swings through (축발회전)
      const rearFoot = isRight ? BoneName.FOOT_R : BoneName.FOOT_L;
      const rearHip = isRight ? BoneName.HIP_R : BoneName.HIP_L;
      const pivot = isRight ? 0.4 : -0.4;
      kf.rotate(rearFoot, 0, pivot, 0);
      kf.rotate(rearHip, 0, pivot * 0.6, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Hook wind-up - Fist cocked wide, hips wound away (후크준비)
   * @param timeOffset Time offset in seconds
   * @param hand Which hand is hooking ("left" | "right")
   * @param easing Easing function
   * @korean 후크준비
   */
  hookWindup(
    timeOffset: number = 0.08,
    hand: "left" | "right" = "right",
    easing: string = "linear",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.HOOK_WINDUP, hand, {
        includeOppositeArm: true,
      });
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Uppercut punch - Rising punch to the chin (어퍼컷)
   *
   * Fist climbs from the hip on the leg drive (UPPERCUT_PEAK phase):
   * knees extend from the crouch, pelvis rises, elbow stays bent so
   * the fist arrives under the chin — not a straight push.
   *
   * @param timeOffset Time offset in seconds
   * @param hand Which hand is uppercutting ("left" | "right")
   * @param easing Easing function
   * @korean 어퍼컷
   */
  uppercutPunch(
    timeOffset: number = 0.1,
    hand: "left" | "right" = "right",
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.UPPERCUT_PEAK, hand, {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      // Leg drive: extend out of the crouch, pelvis rises a few cm
      kf.rotate(BoneName.KNEE_L, 0.18, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.18, 0, 0);
      kf.rotate(BoneName.HIP_L, -0.06, 0, 0);
      kf.rotate(BoneName.HIP_R, -0.06, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0.06, 0.03);
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Uppercut crouch - Dip to load the legs (어퍼컷준비)
   * @param timeOffset Time offset in seconds
   * @param hand Which hand is uppercutting ("left" | "right")
   * @param easing Easing function
   * @korean 어퍼컷준비
   */
  uppercutCrouch(
    timeOffset: number = 0.08,
    hand: "left" | "right" = "right",
    easing: string = "linear",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.UPPERCUT_LOAD, hand, {
        includeOppositeArm: true,
      });
      // Drop the level to load the legs (knee flexion is X-positive)
      kf.rotate(BoneName.KNEE_L, 0.5, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.5, 0, 0);
      kf.rotate(BoneName.HIP_L, -0.3, 0, 0);
      kf.rotate(BoneName.HIP_R, -0.3, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.08, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, hand);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Overhand punch - Looping hammer fist (오버핸드)
   * @korean 오버핸드
   */
  overhandPunch(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.OVERHAND_PEAK, "right", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.18, 0, 0); // Fall into the shot
      this.applyHandPose(kf, HAND_POSES.HAMMER_FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ELBOW & KNEE TECHNIQUES (팔꿈치/무릎 기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Elbow strike chamber - Elbow loaded across the body (팔꿈치준비)
   * @korean 팔꿈치준비
   */
  elbowChamber(timeOffset: number = 0.05, easing: string = "linear"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.CHAMBER, "right", {
        includeOppositeArm: false,
      });
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Elbow strike - Elbow point drives through (팔꿈치치기)
   *
   * The elbow POINT leads: forearm folded back toward the chest,
   * never past the elbow joint. Rotation-only — the old version also
   * offset the elbow position, stretching the upper arm (FK segErr).
   *
   * @korean 팔꿈치치기
   */
  elbowStrike(timeOffset: number = 0.07, easing: string = "linear"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.HORIZONTAL, "right", {
        includeOppositeArm: false,
      });
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Elbow uppercut - Elbow rises under the chin (팔꿈치올려치기)
   * @korean 팔꿈치올려치기
   */
  elbowUppercut(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.UPPERCUT, "right", {
        includeOppositeArm: false,
      });
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      // Slight leg drive into the rise (knee flexion is X-positive)
      kf.rotate(BoneName.KNEE_L, 0.15, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.15, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0.05, 0.04);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Knee strike from the clinch (무릎차기)
   *
   * Clinch hands pull the opponent onto the knee; the knee POINT
   * leads (hip flexed past horizontal, shin folded under it) —
   * rotation-only, no knee position offset stretching the thigh.
   *
   * @korean 무릎차기
   */
  kneeStrike(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...clinch.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...clinch.rightElbow);
      applyKickPhaseToConfig(kf, KNEE_PHASES.DRIVE, { highlightKickingFoot: true });
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Brachial elbow - Horizontal elbow to the neck (상박치기)
   *
   * Same horizontal-elbow mechanics as elbowStrike, pitched slightly
   * forward so the point lands at neck height.
   *
   * @korean 상박치기
   */
  brachialElbow(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.HORIZONTAL, "right", {
        includeOppositeArm: false,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.1, 0, 0); // Pitch into neck height
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Slashing elbow - Diagonal cutting elbow (베기팔꿈치)
   * @korean 베기팔꿈치
   */
  slashingElbow(timeOffset: number = 0.09, easing: string = "linear"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.HORIZONTAL, "right", {
        includeOppositeArm: false,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.16, 0, 0); // Cut down-forward
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Spinal elbow - Elbow driven down the spine (척추팔꿈치)
   * @korean 척추팔꿈치
   */
  spinalElbow(timeOffset: number = 0.1, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.HORIZONTAL, "right", {
        includeOppositeArm: false,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.34, 0, 0); // Drive down-forward
      kf.rotate(BoneName.SPINE_MIDDLE, 0.2, 0, 0);
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Side knee - Angled knee to the ribs (옆무릎)
   * Clinch knee targeting the opponent's side.
   * @korean 옆무릎
   */
  sideKneeStrike(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...clinch.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...clinch.rightElbow);
      applyKickPhaseToConfig(kf, KNEE_PHASES.SIDE_DRIVE, { highlightKickingFoot: true });
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Flying knee - Jumping knee strike (뛰어무릎)
   *
   * Deep hip flex launched off both feet; pelvis lift is root motion
   * held until recover() lands the fighter.
   *
   * @korean 뛰어무릎
   */
  flyingKnee(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      this.applyHighGuardArms(kf);
      applyKickPhaseToConfig(kf, KNEE_PHASES.FLYING, {
        highlightKickingFoot: true,
      });
      kf.position(BoneName.PELVIS, 0, 0.35, 0.15); // Airborne
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Kidney knee - Knee to the kidney from the side clinch (신장무릎)
   * @korean 신장무릎
   */
  kidneyKnee(timeOffset: number = 0.11, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...clinch.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...clinch.rightElbow);
      applyKickPhaseToConfig(kf, KNEE_PHASES.SIDE_DRIVE, { highlightKickingFoot: true });
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Femoral knee - Low knee to the thigh (대퇴부무릎)
   *
   * Chamber-height knee driven low into the femoral nerve; the
   * torso pitches in over it.
   *
   * @korean 대퇴부무릎
   */
  femoralKnee(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...clinch.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...clinch.rightElbow);
      applyKickPhaseToConfig(kf, KNEE_PHASES.CHAMBER, { highlightKickingFoot: true });
      kf.rotate(BoneName.SPINE_UPPER, 0.18, 0, 0); // Pitch in over the low knee
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // VITAL POINT STRIKES - DARKOPS (급소격 - 암살기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Throat strike - Precise strike to the trachea (기도격)
   *
   * Short dart to throat level: right arm reaches forward (shoulder
   * Y-negative on this rig) near-straight, subtle torso drive.
   *
   * @korean 기도격
   */
  throatStrike(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.3, -1.15, 0.15);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.3);
      kf.rotate(BoneName.WRIST_R, -0.4, 0, 0);
      const pose = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.12, 0);
      kf.rotate(BoneName.PELVIS, 0, -0.08, 0);
      this.applyHandPose(kf, HAND_POSES.KNIFE_HAND, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Temple strike - Horizontal elbow to the temple (관자놀이격)
   *
   * Shared horizontal-elbow mechanics; the left hand takes a clinch
   * grip to control the head.
   *
   * @korean 관자놀이격
   */
  templeElbow(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, ELBOW_PHASES.HORIZONTAL, "right", {
        includeOppositeArm: false,
      });
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Nerve strike - Short strike to the brachial plexus (신경격)
   * Compact chambered strike with minimal body telegraph.
   * @korean 신경격
   */
  nerveStrike(timeOffset: number = 0.06, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.85, 0.25);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.7);
      kf.rotate(BoneName.WRIST_R, -0.3, -0.2, 0);
      const pose = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.1, 0);
      kf.rotate(BoneName.PELVIS, 0, -0.06, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Jugular strike - Knife hand to the jugular vein (경정맥격)
   * Slicing motion across the neck.
   * @korean 경정맥격
   */
  jugularStrike(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.95, 0.4);
      kf.rotate(BoneName.ELBOW_R, 0, -0.55, 0.55);
      kf.rotate(BoneName.WRIST_R, -0.35, 0.25, 0);
      const pose = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0.06, -0.2, 0.05);
      kf.rotate(BoneName.PELVIS, 0, -0.14, 0);
      this.applyHandPose(kf, HAND_POSES.KNIFE_HAND, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Occipital strike - Palm heel up to the base of the skull (후두부격)
   * @korean 후두부격
   */
  occipitalStrike(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.5, -0.75, -0.25);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.85);
      kf.rotate(BoneName.WRIST_R, -0.7, 0, 0);
      const pose = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, -0.18, -0.14, 0); // Drive upward
      kf.rotate(BoneName.PELVIS, -0.06, -0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.2, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Jaw attack - Upward palm to the jaw (턱격)
   * @korean 턱격
   */
  jawStrike(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.55, -0.7, -0.2);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.75);
      kf.rotate(BoneName.WRIST_R, -0.6, 0, 0.1);
      const pose = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, -0.12, -0.18, 0);
      kf.rotate(BoneName.SPINE_MIDDLE, -0.08, -0.12, 0);
      kf.rotate(BoneName.PELVIS, -0.05, -0.22, 0);
      kf.rotate(BoneName.KNEE_L, 0.15, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.15, 0, 0);
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Eye gouge - Two-finger strike to the eyes (안격)
   * Quick dart with minimal body telegraph.
   * @korean 안격
   */
  eyeGouge(timeOffset: number = 0.06, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.35, -1.05, 0.2);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.25);
      kf.rotate(BoneName.WRIST_R, -0.2, 0, 0);
      const pose = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.08, 0);
      kf.rotate(BoneName.NECK, -0.1, 0.05, 0);
      this.applyHandPose(kf, HAND_POSES.TWO_FINGER, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Solar plexus strike - Deep straight shot (명치격)
   *
   * Shared straight-punch extension, pitched slightly in at
   * solar-plexus height.
   *
   * @korean 명치격
   */
  solarPlexusStrike(
    timeOffset: number = 0.1,
    easing: string = "ease-out",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.EXTENSION, "right", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.1, 0, 0); // Pitch into the body shot
      kf.position(BoneName.PELVIS, 0, 0, 0.08);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Liver shot - Hook to the liver (간격)
   *
   * Shared hook mechanics (HOOK_PEAK), pitched down to body height.
   *
   * @korean 간격
   */
  liverShot(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.HOOK_PEAK, "right", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      kf.rotate(BoneName.SPINE_UPPER, 0.12, 0, 0); // Drop to liver height
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Kidney strike - Hook to the kidney (신장격)
   *
   * Shared hook mechanics; the left hand controls the opponent.
   *
   * @korean 신장격
   */
  kidneyStrike(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.HOOK_PEAK, "right", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
      const clinch = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Spine strike - Downward elbow to the spine (척추격)
   * 12-to-6 elbow driven down-forward.
   * @korean 척추격
   */
  spineStrike(timeOffset: number = 0.12, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Arm cocked high, elbow point chopping down (forearm folds back)
      kf.rotate(BoneName.SHOULDER_R, 0.25, -0.55, 1.15);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.15);
      kf.rotate(BoneName.WRIST_R, 0.3, 0, 0);
      const pose = MARTIAL_POSES.CLINCH;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0.32, -0.08, 0); // Drive downward
      kf.rotate(BoneName.SPINE_MIDDLE, 0.2, -0.05, 0);
      kf.rotate(BoneName.PELVIS, 0.18, -0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Groin strike - Low rising palm (낭심격)
   * @korean 낭심격
   */
  groinStrike(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.35, -0.7, -0.45);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.85);
      kf.rotate(BoneName.WRIST_R, -0.5, 0, 0.2);
      const pose = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...pose.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...pose.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0.15, -0.1, 0);
      kf.rotate(BoneName.PELVIS, 0.18, -0.12, 0); // Body lowers to the target
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.4, 0, 0);
      this.applyHandPose(kf, HAND_POSES.OPEN_PALM, "right");
      this.applyHandPose(kf, HAND_POSES.FIST, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // GRAPPLING TECHNIQUES (잡기 기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Throw entry - Step in and take the grip (던지기진입)
   * @korean 던지기진입
   */
  throwEntry(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Reaching grips: right arm forward (Y-), left across (Y+)
      kf.rotate(BoneName.SHOULDER_L, 0.5, 0.85, 0.45);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.0);
      kf.rotate(BoneName.SHOULDER_R, 0.5, -0.85, -0.45);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.0);
      kf.rotate(BoneName.PELVIS, 0.1, 0.7, 0); // Turn in to load the hip
      kf.rotate(BoneName.SPINE_UPPER, 0.08, 0.3, 0);
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.3, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.05, 0.2);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Throw execution - Hip under, opponent projected (던지기)
   *
   * The pelvis carries the turn (~86°); the spine adds only a small
   * relative pitch/yaw (the old pelvis+spine stack corkscrewed ~4.5 rad).
   *
   * @korean 던지기
   */
  throwExecute(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Pulling arms drive down-forward through the throw
      kf.rotate(BoneName.SHOULDER_L, 0.35, 0.8, -0.5);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.9);
      kf.rotate(BoneName.SHOULDER_R, 0.35, -0.8, 0.5);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.9);
      kf.rotate(BoneName.PELVIS, 0.45, 1.5, 0);
      kf.rotate(BoneName.SPINE_LOWER, 0.5, 0.3, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.6, 0.15, -0.15);
      kf.rotate(BoneName.KNEE_L, 0.3, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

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

  /**
   * Wrist lock grab - Two-hand wrist control (손목잡기)
   * @korean 손목잡기
   */
  wristGrab(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.7, 0.3);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.0);
      kf.rotate(BoneName.WRIST_R, 0.3, -0.4, 0.2);
      kf.rotate(BoneName.SHOULDER_L, 0.45, 0.7, -0.3);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.2);
      kf.rotate(BoneName.WRIST_L, -0.3, 0.4, 0);
      kf.rotate(BoneName.PELVIS, 0, 0.15, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Wrist lock twist - Rotational pressure on the wrist (손목꺾기)
   * @korean 손목꺾기
   */
  wristTwist(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.75, 0.5);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.3);
      kf.rotate(BoneName.WRIST_R, 0.5, -0.5, 0.4);
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.75, -0.4);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.4);
      kf.rotate(BoneName.WRIST_L, -0.3, 0.4, -0.2);
      kf.rotate(BoneName.PELVIS, 0, 0.3, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.1, 0.15, 0);
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Arm bar entry - Wrap the arm across the body (팔꺾기진입)
   * @korean 팔꺾기진입
   */
  armBarEntry(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.8, 0.4);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.4);
      kf.rotate(BoneName.SHOULDER_L, 0.45, 0.8, -0.4);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.3);
      kf.rotate(BoneName.PELVIS, 0.2, 0.3, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.1, 0.2, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Arm bar drop - Sit through for the submission (팔꺾기)
   * @korean 팔꺾기
   */
  armBarDrop(timeOffset: number = 0.2, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.9, 0.7);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.6);
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.9, -0.6);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.6);
      kf.rotate(BoneName.PELVIS, 1.0, 0.2, 0); // Fall back to the mat
      kf.rotate(BoneName.SPINE_UPPER, 0.45, 0.1, 0);
      // Legs swing over: hips flexed forward, knees folded (X- / X+)
      kf.rotate(BoneName.HIP_R, -1.3, 0, 0.4);
      kf.rotate(BoneName.KNEE_R, 1.6, 0, 0);
      kf.rotate(BoneName.HIP_L, -1.2, 0, -0.3);
      kf.rotate(BoneName.KNEE_L, 1.4, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.4, -0.1);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Slam lift - Squat under the load and hoist (슬램올리기)
   * @korean 슬램올리기
   */
  slamLift(timeOffset: number = 0.2, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_L, 0.55, 0.5, -0.35);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.8);
      kf.rotate(BoneName.SHOULDER_R, 0.55, -0.5, 0.35);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.8);
      kf.rotate(BoneName.KNEE_L, 0.55, 0, 0); // Deep squat under the load
      kf.rotate(BoneName.KNEE_R, 0.55, 0, 0);
      kf.rotate(BoneName.PELVIS, -0.3, 0, 0); // Chest up, hips loaded
      kf.rotate(BoneName.SPINE_UPPER, -0.2, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0.1, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Slam down - Drive the opponent to the ground (슬램)
   * @korean 슬램
   */
  slamDown(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.7, -0.5);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.4);
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.7, 0.5);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.4);
      kf.rotate(BoneName.KNEE_L, 0.6, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.6, 0, 0);
      kf.rotate(BoneName.PELVIS, 0.4, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.3, 0, 0);
      kf.rotate(BoneName.SPINE_MIDDLE, 0.2, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.15, 0.2);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SPECIALIZED GRAPPLING (특수 잡기 기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Hip throw - Rotating hip projection (배대되치기)
   *
   * Pelvis carries the turn-in; spine adds a small relative pitch/yaw
   * (the old stack summed ~4.9 rad of twist).
   *
   * @korean 배대되치기
   */
  hipThrow(timeOffset: number = 0.18, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0.3, 1.6, 0); // Hip turned under opponent
      kf.rotate(BoneName.SPINE_LOWER, 0.35, 0.3, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.45, 0.15, -0.1);
      // Arms pull the opponent over the hip
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.85, -0.5);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.8);
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.85, 0.5);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.1);
      // Legs provide the base (knee flexion is X-positive)
      kf.rotate(BoneName.KNEE_L, 0.5, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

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
   * Elbow lock application - Two-on-one arm pressure (팔꿈치꺾기)
   * @korean 팔꿈치꺾기
   */
  elbowLockApply(timeOffset: number = 0.18, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.75, 0.5);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.5);
      kf.rotate(BoneName.WRIST_R, 0.2, -0.3, 0.1);
      kf.rotate(BoneName.SHOULDER_L, 0.45, 0.75, -0.45);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.6);
      kf.rotate(BoneName.WRIST_L, -0.2, 0.3, -0.1);
      // Torso leans back for leverage
      kf.rotate(BoneName.PELVIS, -0.15, 0.25, 0);
      kf.rotate(BoneName.SPINE_UPPER, -0.2, 0.15, 0);
      kf.rotate(BoneName.KNEE_L, 0.3, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Shoulder lock twist - Rotational shoulder attack (어깨꺾기)
   * @korean 어깨꺾기
   */
  shoulderLockTwist(
    timeOffset: number = 0.2,
    easing: string = "ease-in",
  ): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.85, 0.65);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.2);
      kf.rotate(BoneName.WRIST_R, 0.4, -0.5, 0.3);
      kf.rotate(BoneName.SHOULDER_L, 0.45, 0.7, -0.35);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.0);
      // Body rotation for torque (relative spine, pelvis carries)
      kf.rotate(BoneName.PELVIS, 0, 0.4, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.1, 0.3, 0);
      kf.rotate(BoneName.SPINE_MIDDLE, 0.05, 0.2, 0);
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Finger manipulation - Small joint control (손가락비틀기)
   * @korean 손가락비틀기
   */
  fingerLockTwist(timeOffset: number = 0.12, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.4, -0.65, 0.3);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.9);
      kf.rotate(BoneName.WRIST_R, 0.5, -0.6, 0.4);
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.65, -0.28);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.0);
      kf.rotate(BoneName.WRIST_L, -0.3, 0.5, -0.2);
      kf.rotate(BoneName.PELVIS, 0, 0.15, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.08, 0.12, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Choke grip - Rear choke set-up (교살잡기)
   * Arm across the throat, hand behind the head.
   * @korean 교살잡기
   */
  chokeGrip(timeOffset: number = 0.15, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.8, 0.6);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 1.8);
      kf.rotate(BoneName.WRIST_R, 0.2, 0.3, 0);
      kf.rotate(BoneName.SHOULDER_L, 0.5, 0.8, -0.45);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -1.9);
      kf.rotate(BoneName.WRIST_L, 0, 0.2, -0.1);
      // Chest against the back
      kf.rotate(BoneName.SPINE_UPPER, 0.18, 0.12, 0);
      kf.rotate(BoneName.PELVIS, 0.12, 0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.3, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "right");
      this.applyHandPose(kf, HAND_POSES.GRAB, "left");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Ground control - Mounted position (마운트)
   *
   * Hips flexed, knees folded wide for the base (hip flexion X-,
   * knee flexion X+ — the old inverted signs folded the legs the
   * wrong way through the torso).
   *
   * @korean 마운트
   */
  groundMount(timeOffset: number = 0.2, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0.4, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.15, 0, 0);
      // Hands controlling (R: Y-, L: Y+)
      kf.rotate(BoneName.SHOULDER_L, 0.45, 0.5, -0.35);
      kf.rotate(BoneName.ELBOW_L, 0, 0, -0.8);
      kf.rotate(BoneName.SHOULDER_R, 0.45, -0.5, 0.35);
      kf.rotate(BoneName.ELBOW_R, 0, 0, 0.8);
      // Knees wide for base
      kf.rotate(BoneName.HIP_L, -0.9, 0, -0.55);
      kf.rotate(BoneName.KNEE_L, 1.9, 0, 0);
      kf.rotate(BoneName.HIP_R, -0.9, 0, 0.55);
      kf.rotate(BoneName.KNEE_R, 1.9, 0, 0);
      kf.position(BoneName.PELVIS, 0, -0.4, 0);
      this.applyHandPose(kf, HAND_POSES.GRAB, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Clinch grab - Arms wrap the opponent (클린치잡기)
   * @korean 클린치잡기
   */
  clinchGrab(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    const clinch = MARTIAL_POSES.CLINCH;
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.SHOULDER_L, ...clinch.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...clinch.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...clinch.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...clinch.rightElbow);
      kf.rotate(BoneName.KNEE_L, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.4, 0, 0);
      kf.rotate(BoneName.PELVIS, 0.2, 0, 0);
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
   * Right-hand straight strike off the parry: shared EXTENSION-phase
   * arm line with the hips unwound into it (right side forward =
   * pelvis/spine Y-negative on this rig).
   *
   * @korean 반격치기
   */
  counterStrike(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyPunchPhaseToConfig(kf, PUNCH_PHASES.EXTENSION, "right", {
        includeWrist: true,
        includeSpineMiddle: true,
      });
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

  /**
   * Mid-section block - Forearm across the torso (중단막기)
   * @korean 중단막기
   */
  blockMiddle(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Right forearm lies horizontally across the midsection
      // (elbow Y- swings the forearm across the body)
      kf.rotate(BoneName.SHOULDER_R, 0.5, -0.55, -0.45);
      kf.rotate(BoneName.ELBOW_R, 0, -0.95, 1.25);
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.15, 0);
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      this.applyHandPose(kf, HAND_POSES.FIST, "both");
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Knife-hand block - Open-hand deflection (수도막기)
   * @korean 수도막기
   */
  blockKnifeHand(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      // Left knife-hand extended forward (left forward = Y+), edge out
      kf.rotate(BoneName.SHOULDER_L, 0.4, 0.95, 0.5);
      kf.rotate(BoneName.ELBOW_L, 0, 0.25, -0.45);
      kf.rotate(BoneName.WRIST_L, -0.3, 0, 0);
      const guard = MARTIAL_POSES.GUARD;
      kf.rotate(BoneName.SHOULDER_R, ...guard.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...guard.rightElbow);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.1, 0);
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.25, 0, 0);
      this.applyHandPose(kf, HAND_POSES.KNIFE_HAND, "left");
      this.applyHandPose(kf, HAND_POSES.KNIFE_HAND, "right");
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // MOVEMENT TECHNIQUES (이동 기술)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Step forward or backward (스텝)
   * @korean 스텝
   */
  step(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.HIP_R, -0.3, 0, 0); // Lead leg reaches forward
      kf.rotate(BoneName.KNEE_R, 0.4, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.2, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0, 0.1);
    });
    this.currentTime += timeOffset;
    return this;
  }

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
   * Full 360° spin (회전)
   *
   * Pelvis turns a full revolution in the kick-spin direction; the
   * spine rides near-neutral and the head counter-rotates to keep
   * orientation (the old spine stack added ~8.4 rad of extra twist).
   *
   * @korean 전체회전
   */
  spin(timeOffset: number = 0.2, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0, -6.28, 0); // Full turn
      kf.rotate(BoneName.SPINE_LOWER, 0, -0.12, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0, -0.08, 0);
      kf.rotate(BoneName.HEAD, 0, 0.55, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Spinning kick finish - Leg lashed out after the turn (회전차기)
   * @korean 회전차기
   */
  spinKick(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0, -1.4, 0);
      kf.rotate(BoneName.HIP_R, -0.6, 0, 1.25); // Leg whipped out to the side
      kf.rotate(BoneName.KNEE_R, 0.2, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0.3, 0, 0.2);
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Jump/hop movement (점프)
   *
   * Takeoff tuck: pelvis rises and both knees fold (hip flexion X-,
   * knee flexion X+) so the feet clear the floor. Pelvis position is
   * track-sampled, so the lift HOLDS through following strike keys
   * that don't set pelvis position until recover() lands the fighter.
   *
   * @korean 점프
   */
  jump(timeOffset: number = 0.15, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.HIP_L, -0.35, 0, -0.1);
      kf.rotate(BoneName.HIP_R, -0.35, 0, 0.1);
      kf.rotate(BoneName.KNEE_L, 0.85, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.85, 0, 0);
      kf.rotate(BoneName.FOOT_L, 0.5, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0.5, 0, 0);
      kf.position(BoneName.PELVIS, 0, 0.35, 0);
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

  /**
   * Bob head movement (헤드밥)
   * @korean 헤드밥
   */
  bob(timeOffset: number = 0.08, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.15, 0.2, 0);
      kf.rotate(BoneName.HEAD, 0.1, 0.1, 0);
      kf.position(BoneName.PELVIS, 0.05, -0.08, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Weave movement (위브)
   * @korean 위브
   */
  weave(timeOffset: number = 0.1, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.KNEE_L, 0.25, 0, 0);
      kf.rotate(BoneName.KNEE_R, 0.4, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0.1, -0.25, 0);
      kf.rotate(BoneName.HEAD, 0.05, -0.15, 0);
      kf.position(BoneName.PELVIS, -0.05, -0.05, 0);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Roundhouse kick extension (돌려차기)
   *
   * Shares the roundhouseExtend phase (pelvis-carried turn).
   *
   * @korean 돌려차기
   */
  roundhouse(timeOffset: number = 0.12, easing: string = "ease-out"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.ROUNDHOUSE_EXTENSION, {
        highlightKickingFoot: true,
      });
      kf.rotate(BoneName.FOOT_L, 0, 1.57, 0); // Support foot pivots 90°
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  /**
   * Axe kick downward motion (내려차기)
   *
   * Shares the axeKickChop phase (heel chops down the centre line).
   *
   * @korean 내려차기
   */
  axeKick(timeOffset: number = 0.1, easing: string = "ease-in"): this {
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      applyKickPhaseToConfig(kf, KICK_PHASES.AXE_CHOP, {
        highlightKickingFoot: true,
      });
      this.applyHighGuardArms(kf);
    });
    this.currentTime += timeOffset;
    return this;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // GUARD POSITIONS (방어 자세)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Apply fighting guard - Hands protect face (경계자세)
   * @korean 경계자세
   */
  withGuard(): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      applyMartialPoseToKeyframe(lastKf, MARTIAL_POSES.GUARD);
      // Fists up for guard
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.FIST, "both");
    }
    return this;
  }

  /**
   * Apply high guard - Hands at temple (상단방어)
   * @korean 상단방어
   */
  withHighGuard(): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      applyMartialPoseToKeyframe(lastKf, MARTIAL_POSES.HIGH_GUARD);
    }
    return this;
  }

  /**
   * Apply Korean guard position helper
   *
   * Private helper method to reduce code duplication across guard methods.
   * Applies guard positions to the last keyframe in the animation.
   *
   * @param guardType - Type of guard to apply
   * @param side - Which side to apply ("left" | "right" | "both")
   * @returns this for chaining
   * @korean 한국방어자세적용헬퍼
   * @private
   */
  private applyKoreanGuard(
    guardType: GuardPositionType,
    side: "left" | "right" | "both" = "both",
  ): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      const kf = new KeyframeConfig();
      kf.withGuard(guardType, side);

      // Merge rotations into last keyframe
      for (const [bone, rotation] of kf.rotations.entries()) {
        lastKf.boneRotations.set(bone, rotation);
      }

      // Apply fist pose to hands in guard
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.FIST, side);
    }
    return this;
  }

  /**
   * Apply Korean high guard position (상단막기)
   *
   * Traditional Korean martial arts high guard with hands at temple level
   * protecting head and face. Uses authentic 막기자세 positioning.
   *
   * @param side - Which side to apply ("left" | "right" | "both")
   * @returns this for chaining
   * @korean 상단막기자세
   */
  withKoreanHighGuard(side: "left" | "right" | "both" = "both"): this {
    return this.applyKoreanGuard("HIGH_GUARD", side);
  }

  /**
   * Apply Korean middle guard position (중단막기)
   *
   * Standard Korean martial arts guard at chest/solar plexus level.
   * Most versatile guard position, used in most fighting stances.
   *
   * @param side - Which side to apply ("left" | "right" | "both")
   * @returns this for chaining
   * @korean 중단막기자세
   */
  withKoreanMiddleGuard(side: "left" | "right" | "both" = "both"): this {
    return this.applyKoreanGuard("MIDDLE_GUARD", side);
  }

  /**
   * Apply Korean low guard position (하단막기)
   *
   * Low guard position protecting lower body and groin.
   * Used in grappling and ground-fighting scenarios.
   *
   * @param side - Which side to apply ("left" | "right" | "both")
   * @returns this for chaining
   * @korean 하단막기자세
   */
  withKoreanLowGuard(side: "left" | "right" | "both" = "both"): this {
    return this.applyKoreanGuard("LOW_GUARD", side);
  }

  /**
   * Apply trigram-specific guard pose (팔괘자세)
   *
   * Sets the complete body position for the specified trigram stance,
   * including arms, legs, torso, and pelvis. Unlike generic guards,
   * this applies the authentic Korean martial arts posture for each
   * of the eight trigram stances.
   *
   * Use this for:
   * - Idle stance animations
   * - Returning to guard after techniques
   * - Walk/run animations (arms only mode)
   *
   * @param stance - Trigram stance (e.g., TrigramStance.GEON)
   * @param options - Application options (what body parts to apply)
   * @returns this for chaining
   *
   * @example
   * ```typescript
   * // Full guard pose in idle stance
   * builder.at(0).withTrigramGuard(TrigramStance.GEON);
   *
   * // Arms only for walk animation (legs handled separately)
   * builder.at(0).withTrigramGuard(TrigramStance.TAE, {
   *   includeLegs: false,
   *   includePelvis: false
   * });
   * ```
   *
   * @korean 팔괘방어자세
   */
  withTrigramGuard(stance: TrigramStance, options?: TrigramGuardOptions): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      const kf = new KeyframeConfig();
      applyTrigramGuardToConfig(kf, stance, options);

      // Merge rotations into last keyframe
      for (const [bone, rotation] of kf.rotations.entries()) {
        lastKf.boneRotations.set(bone, rotation);
      }

      // Apply fist pose to hands in guard
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.FIST, "both");
    }
    return this;
  }

  /**
   * Get trigram guard arm positions for locomotion animations
   *
   * Returns the base arm positions for the specified trigram's guard pose.
   * Use this when building walk/run animations that need to maintain
   * the trigram's arm guard while adding swing motion.
   *
   * @param stance - Trigram stance
   * @returns Left and right arm base rotations (shoulder, elbow)
   *
   * @example
   * ```typescript
   * const arms = builder.getTrigramArmGuard(TrigramStance.GEON);
   * // Add swing to left shoulder while keeping guard shape
   * kf.rotate(BoneName.SHOULDER_L,
   *   arms.left.shoulder[0] + swingOffset,
   *   arms.left.shoulder[1],
   *   arms.left.shoulder[2]
   * );
   * ```
   *
   * @korean 팔괘팔자세가져오기
   */
  static getTrigramArmGuard(stance: TrigramStance): {
    left: {
      shoulder: [number, number, number];
      elbow: [number, number, number];
    };
    right: {
      shoulder: [number, number, number];
      elbow: [number, number, number];
    };
  } {
    return getGuardArmBase(stance);
  }

  /**
   * Apply clinch position (클린치)
   * @korean 클린치
   */
  withClinch(): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      applyMartialPoseToKeyframe(lastKf, MARTIAL_POSES.CLINCH);
    }
    return this;
  }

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
   * Apply open palm pose - Palm strikes and blocks (장권)
   * @param hand Which hand(s) to apply the pose to
   * @korean 손바닥펴기
   */
  withOpenPalm(hand: "left" | "right" | "both" = "both"): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.OPEN_PALM, hand);
    }
    return this;
  }

  /**
   * Apply spear hand pose - Finger strikes to throat/eyes (관수)
   * @param hand Which hand(s) to apply the pose to
   * @korean 관수펴기
   */
  withSpearHand(hand: "left" | "right" | "both" = "both"): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.SPEAR_HAND, hand);
    }
    return this;
  }

  /**
   * Apply backfist pose - Knuckle strikes (등주먹)
   * @param hand Which hand(s) to apply the pose to
   * @korean 등주먹
   */
  withBackfist(hand: "left" | "right" | "both" = "both"): this {
    const lastKf = this.keyframes[this.keyframes.length - 1];
    if (lastKf) {
      this.applyHandPoseToKeyframe(lastKf, HAND_POSES.BACKFIST, hand);
    }
    return this;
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

  /**
   * Apply hand pose during a keyframe (inline version for addKeyframe)
   * @param pose The hand pose to apply
   * @param hand Which hand(s) to apply the pose to
   * @korean 손모양적용
   */
  applyHandPoseDuring(
    kf: KeyframeConfig,
    pose: keyof typeof HAND_POSES,
    hand: "left" | "right" | "both" = "both",
  ): void {
    this.applyHandPose(kf, HAND_POSES[pose], hand);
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

  /**
   * Apply foot positions to current keyframe during addKeyframe
   * Inline version for use within keyframe callback
   *
   * @param kf - KeyframeConfig to modify
   * @param stanceWidthMultiplier - Multiplier from KOREAN_STANCE_BIOMECHANICS
   * @param shoulderWidth - Fighter's shoulder width in centimeters
   * @korean 발너비설정
   */
  applyFootPositionsDuring(
    kf: KeyframeConfig,
    stanceWidthMultiplier: number,
    shoulderWidth: number,
  ): void {
    const totalWidth = calculateStanceWidth(
      stanceWidthMultiplier,
      shoulderWidth,
    );
    const halfWidth = totalWidth / 2;

    kf.position(BoneName.FOOT_L, -halfWidth, 0, 0);
    kf.position(BoneName.FOOT_R, halfWidth, 0, 0);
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

  /**
   * Full 360° spin recovery (회전복귀)
   *
   * The pelvis continues to -6.28 (same facing as 0, reached by
   * continuing in the spin direction so interpolation never
   * reverses); the spine rides at near-zero relative rotation.
   *
   * @korean 회전복귀
   */
  spinRecover(timeOffset: number = 0.2, easing: string = "ease-in"): this {
    const guard = MARTIAL_POSES.GUARD;
    this.addKeyframe(this.currentTime + timeOffset, easing, (kf) => {
      kf.rotate(BoneName.PELVIS, 0.08, -6.06, 0); // Full turn + bladed guard yaw
      kf.rotate(BoneName.SPINE_LOWER, 0, 0, 0);
      kf.rotate(BoneName.SPINE_UPPER, 0, 0, 0);
      kf.rotate(BoneName.HEAD, 0, 0, 0);
      // Reset legs to the soft ready crouch (knee flexion is X-positive)
      kf.rotate(BoneName.HIP_R, -0.2, 0, 0.06);
      kf.rotate(BoneName.HIP_L, -0.2, 0, -0.06);
      kf.rotate(BoneName.KNEE_R, 0.35, 0, 0);
      kf.rotate(BoneName.KNEE_L, 0.35, 0, 0);
      kf.rotate(BoneName.FOOT_L, 0, 0, 0);
      kf.rotate(BoneName.FOOT_R, 0, 0, 0);
      // Guard
      kf.rotate(BoneName.SHOULDER_L, ...guard.leftShoulder);
      kf.rotate(BoneName.ELBOW_L, ...guard.leftElbow);
      kf.rotate(BoneName.SHOULDER_R, ...guard.rightShoulder);
      kf.rotate(BoneName.ELBOW_R, ...guard.rightElbow);
      kf.position(BoneName.PELVIS, 0, -0.05, 0);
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
