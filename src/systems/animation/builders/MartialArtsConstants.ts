/**
 * Martial Arts Animation Constants
 *
 * Constants for Korean martial arts animations including hand poses,
 * martial arts stances, kick phases, and punch phases.
 *
 * 한국 무술 애니메이션 상수 모듈
 *
 * @module systems/animation/MartialArtsConstants
 * @category Animation System
 * @korean 무술애니메이션상수
 */

// ═══════════════════════════════════════════════════════════════════════════
// HAND POSES FOR MARTIAL ARTS (무술 손 자세)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Hand poses for different strike types
 * 타격 유형별 손 자세
 *
 * Each pose defines rotations for all 19 finger joints (per hand):
 * - thumb_meta, thumb_prox, thumb_dist (3 joints)
 * - index_meta, index_prox, index_inter, index_dist (4 joints)
 * - middle_meta, middle_prox, middle_inter, middle_dist (4 joints)
 * - ring_meta, ring_prox, ring_inter, ring_dist (4 joints)
 * - pinky_meta, pinky_prox, pinky_inter, pinky_dist (4 joints)
 *
 * @korean 손자세
 */
export const HAND_POSES = {
  /**
   * Closed Fist - Standard punch (주먹)
   * Fingers curled tight, thumb wrapped outside over index/middle PIPs.
   *
   * Korean martial arts (Taekwondo / Tang Soo Do / Hapkido) fist:
   * - MCP (prox) flexed ~90° (1.57 rad)
   * - PIP (inter) flexed ~90° (1.57 rad)
   * - DIP (dist) flexed ~63° (1.1 rad) — fingertips pressed firmly into the
   *   distal palmar crease so the striking surface is the front of the
   *   second-row knuckles (정권). Previous value of 0.8 rad (~46°) left
   *   the fingertips visibly slack and reduced impact-surface integrity.
   */
  FIST: {
    thumb_meta: [0.3, 0.5, 0.2] as const,
    thumb_prox: [0.4, 0, 0] as const,
    thumb_dist: [0.3, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [1.57, 0, 0] as const, // 90° curl (MCP)
    index_inter: [1.57, 0, 0] as const, // 90° curl (PIP)
    index_dist: [1.1, 0, 0] as const, // ~63° curl (DIP) — tip into palm
    middle_meta: [0, 0, 0] as const,
    middle_prox: [1.57, 0, 0] as const,
    middle_inter: [1.57, 0, 0] as const,
    middle_dist: [1.1, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [1.57, 0, 0] as const,
    ring_inter: [1.57, 0, 0] as const,
    ring_dist: [1.1, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [1.57, 0, 0] as const,
    pinky_inter: [1.57, 0, 0] as const,
    pinky_dist: [1.1, 0, 0] as const,
  },

  /**
   * Open Palm - Palm strikes, blocks (장권)
   * Fingers extended, slight spread
   */
  OPEN_PALM: {
    thumb_meta: [0, 0.4, -0.3] as const,
    thumb_prox: [0.1, 0, 0] as const,
    thumb_dist: [0, 0, 0] as const,
    index_meta: [0, 0, -0.1] as const,
    index_prox: [0, 0, 0] as const,
    index_inter: [0, 0, 0] as const,
    index_dist: [0, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [0, 0, 0] as const,
    middle_inter: [0, 0, 0] as const,
    middle_dist: [0, 0, 0] as const,
    ring_meta: [0, 0, 0.1] as const,
    ring_prox: [0, 0, 0] as const,
    ring_inter: [0, 0, 0] as const,
    ring_dist: [0, 0, 0] as const,
    pinky_meta: [0, 0, 0.2] as const,
    pinky_prox: [0, 0, 0] as const,
    pinky_inter: [0, 0, 0] as const,
    pinky_dist: [0, 0, 0] as const,
  },

  /**
   * Spear Hand - Finger strikes (관수)
   * Fingers together, extended straight
   */
  SPEAR_HAND: {
    thumb_meta: [0.4, 0.6, 0.3] as const,
    thumb_prox: [0.2, 0, 0] as const,
    thumb_dist: [0.1, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [0, 0, 0] as const,
    index_inter: [0, 0, 0] as const,
    index_dist: [0, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [0, 0, 0] as const,
    middle_inter: [0, 0, 0] as const,
    middle_dist: [0, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [0, 0, 0] as const,
    ring_inter: [0, 0, 0] as const,
    ring_dist: [0, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [0, 0, 0] as const,
    pinky_inter: [0, 0, 0] as const,
    pinky_dist: [0, 0, 0] as const,
  },

  /**
   * Knife Hand - Ridge hand strikes (수도, Sudo)
   *
   * Korean 수도치기 (Sudo Chigi): all four fingers fully extended and
   * pressed tightly together so the medial edge of the hand (pinky-side
   * fascia overlying the fifth metacarpal) forms a rigid striking ridge.
   * The thumb is firmly adducted and flexed across the palm so it cannot
   * be hooked or broken by the target.
   *
   * Previous values held the fingers at a slight 0.1 rad bend, which
   * softens the ridge and is anatomically incorrect for 수도. Fingers are
   * now strictly 0 rad (fully straight); thumb wrap is unchanged.
   */
  KNIFE_HAND: {
    thumb_meta: [0.5, 0.8, 0.4] as const,
    thumb_prox: [0.4, 0, 0] as const,
    thumb_dist: [0.2, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [0, 0, 0] as const, // Fully extended (rigid ridge)
    index_inter: [0, 0, 0] as const,
    index_dist: [0, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [0, 0, 0] as const,
    middle_inter: [0, 0, 0] as const,
    middle_dist: [0, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [0, 0, 0] as const,
    ring_inter: [0, 0, 0] as const,
    ring_dist: [0, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [0, 0, 0] as const,
    pinky_inter: [0, 0, 0] as const,
    pinky_dist: [0, 0, 0] as const,
  },

  /**
   * Hammer Fist - Bottom fist strikes (철퇴, Cheoltoe)
   *
   * Korean martial arts hammer-fist (망치주먹): the fist is clenched
   * tighter than a standard punching fist because the striking surface is
   * the bottom (ulnar-side) of the rolled fingers, which must be a hard,
   * compact mass with no give. PIP/MCP are at the upper end of voluntary
   * flexion (~97° / 1.7 rad) and DIP is now ~69° (1.2 rad) so the
   * fingertips bury deep into the palmar crease and present a single,
   * rounded striking ridge along the pinky side.
   */
  HAMMER_FIST: {
    thumb_meta: [0.4, 0.6, 0.3] as const,
    thumb_prox: [0.5, 0, 0] as const,
    thumb_dist: [0.4, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [1.7, 0, 0] as const,
    index_inter: [1.7, 0, 0] as const,
    index_dist: [1.2, 0, 0] as const, // Tip pressed firmly into palm
    middle_meta: [0, 0, 0] as const,
    middle_prox: [1.7, 0, 0] as const,
    middle_inter: [1.7, 0, 0] as const,
    middle_dist: [1.2, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [1.7, 0, 0] as const,
    ring_inter: [1.7, 0, 0] as const,
    ring_dist: [1.2, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [1.7, 0, 0] as const,
    pinky_inter: [1.7, 0, 0] as const,
    pinky_dist: [1.2, 0, 0] as const,
  },

  /**
   * Backfist - Knuckle strikes (등주먹, Deungjumeok)
   *
   * Korean 등주먹치기 (Deungjumeok Chigi): the fist is closed exactly as
   * for a forward punch — only the wrist orientation changes so that the
   * dorsal surface of the second-row knuckles is the impact face. The
   * previous values left the fist noticeably loose (1.4 / 1.4 / 0.7),
   * which is biomechanically inconsistent with a 등주먹 strike where the
   * fist must be a single rigid mass on impact. Now matches FIST tightness.
   */
  BACKFIST: {
    thumb_meta: [0.3, 0.5, 0.2] as const,
    thumb_prox: [0.3, 0, 0] as const,
    thumb_dist: [0.2, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [1.55, 0, 0] as const,
    index_inter: [1.55, 0, 0] as const,
    index_dist: [1.05, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [1.55, 0, 0] as const,
    middle_inter: [1.55, 0, 0] as const,
    middle_dist: [1.05, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [1.55, 0, 0] as const,
    ring_inter: [1.55, 0, 0] as const,
    ring_dist: [1.05, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [1.55, 0, 0] as const,
    pinky_inter: [1.55, 0, 0] as const,
    pinky_dist: [1.05, 0, 0] as const,
  },

  /**
   * Grab - Grappling and holds (잡기)
   * Fingers curled for grabbing
   */
  GRAB: {
    thumb_meta: [0.2, 0.3, 0.1] as const,
    thumb_prox: [0.3, 0, 0] as const,
    thumb_dist: [0.2, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [1.2, 0, 0] as const,
    index_inter: [1.0, 0, 0] as const,
    index_dist: [0.6, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [1.3, 0, 0] as const,
    middle_inter: [1.1, 0, 0] as const,
    middle_dist: [0.7, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [1.3, 0, 0] as const,
    ring_inter: [1.1, 0, 0] as const,
    ring_dist: [0.7, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [1.2, 0, 0] as const,
    pinky_inter: [1.0, 0, 0] as const,
    pinky_dist: [0.6, 0, 0] as const,
  },

  /**
   * Two Finger - Eye strikes (이지권)
   * Index and middle extended, others curled
   */
  TWO_FINGER: {
    thumb_meta: [0.4, 0.6, 0.3] as const,
    thumb_prox: [0.3, 0, 0] as const,
    thumb_dist: [0.2, 0, 0] as const,
    index_meta: [0, 0, -0.1] as const,
    index_prox: [0, 0, 0] as const,
    index_inter: [0, 0, 0] as const,
    index_dist: [0, 0, 0] as const,
    middle_meta: [0, 0, 0.1] as const,
    middle_prox: [0, 0, 0] as const,
    middle_inter: [0, 0, 0] as const,
    middle_dist: [0, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [1.57, 0, 0] as const,
    ring_inter: [1.57, 0, 0] as const,
    ring_dist: [0.8, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [1.57, 0, 0] as const,
    pinky_inter: [1.57, 0, 0] as const,
    pinky_dist: [0.8, 0, 0] as const,
  },

  /**
   * Relaxed - Natural/idle hands (자연)
   * Fingers in natural slight curl
   */
  RELAXED: {
    thumb_meta: [0.1, 0.2, 0.1] as const,
    thumb_prox: [0.1, 0, 0] as const,
    thumb_dist: [0.05, 0, 0] as const,
    index_meta: [0, 0, 0] as const,
    index_prox: [0.3, 0, 0] as const,
    index_inter: [0.2, 0, 0] as const,
    index_dist: [0.1, 0, 0] as const,
    middle_meta: [0, 0, 0] as const,
    middle_prox: [0.35, 0, 0] as const,
    middle_inter: [0.25, 0, 0] as const,
    middle_dist: [0.15, 0, 0] as const,
    ring_meta: [0, 0, 0] as const,
    ring_prox: [0.35, 0, 0] as const,
    ring_inter: [0.25, 0, 0] as const,
    ring_dist: [0.15, 0, 0] as const,
    pinky_meta: [0, 0, 0] as const,
    pinky_prox: [0.3, 0, 0] as const,
    pinky_inter: [0.2, 0, 0] as const,
    pinky_dist: [0.1, 0, 0] as const,
  },
} as const;

/** Type for a single hand pose */
export type HandPoseType = (typeof HAND_POSES)[keyof typeof HAND_POSES];

/** Available hand pose names */
export type HandPoseName = keyof typeof HAND_POSES;

// ═══════════════════════════════════════════════════════════════════════════
// KOREAN MARTIAL ARTS POSES (한국 무술 자세)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Standard martial arts poses used across Korean martial arts
 * 한국 무술의 기본 자세들
 *
 * @korean 기본자세
 */
export const MARTIAL_POSES = {
  /**
   * Fighting Guard - Hands protecting face (경계자세)
   *
   * Rig-true values for the T-pose SkeletonRig (arms along ±X at rest):
   * shoulder Y-negative swings the RIGHT arm forward (+Z), Z-negative
   * lowers it; the left arm mirrors with Y/Z negated and the same X roll.
   * Elbow flexion is Z-positive for the right arm, Z-negative for the
   * left. FK-measured on the reference rig: hands at chin height in
   * front of the shoulders, elbows tucked at the ribs.
   */
  GUARD: {
    leftShoulder: [0.5, 0.45, 0.8] as const,
    leftElbow: [0, 0, -1.7] as const,
    rightShoulder: [0.5, -0.45, -0.8] as const,
    rightElbow: [0, 0, 1.7] as const,
  },

  /**
   * High Guard - Hands at temple level (상단방어)
   * Used during kicks for head protection
   */
  HIGH_GUARD: {
    leftShoulder: [0.5, 0.6, 0.55] as const,
    leftElbow: [0, 0, -1.85] as const,
    rightShoulder: [0.5, -0.6, -0.55] as const,
    rightElbow: [0, 0, 1.85] as const,
  },

  /**
   * Clinch Position - Arms controlling opponent (클린치)
   * Used for knee strikes and throws: hands forward at neck height.
   */
  CLINCH: {
    leftShoulder: [0.5, 0.85, 0.5] as const,
    leftElbow: [0, 0.6, -1.35] as const,
    rightShoulder: [0.5, -0.85, -0.5] as const,
    rightElbow: [0, -0.6, 1.35] as const,
  },

  /**
   * Grappling Entry - Reaching for opponent (잡기진입)
   */
  GRAPPLE_ENTRY: {
    leftShoulder: [0.3, 0.8, 0.45] as const,
    leftElbow: [0, 0.3, -0.95] as const,
    rightShoulder: [0.3, -0.8, -0.45] as const,
    rightElbow: [0, -0.3, 0.95] as const,
  },

  /**
   * Neutral Standing - Arms hanging relaxed (기본선자세)
   */
  NEUTRAL: {
    leftShoulder: [0, 0, 1.45] as const,
    leftElbow: [0, 0, -0.25] as const,
    rightShoulder: [0, 0, -1.45] as const,
    rightElbow: [0, 0, 0.25] as const,
  },
} as const;

/** Type for martial poses */
export type MartialPoseType =
  (typeof MARTIAL_POSES)[keyof typeof MARTIAL_POSES];

/** Available martial pose names */
export type MartialPoseName = keyof typeof MARTIAL_POSES;

// ═══════════════════════════════════════════════════════════════════════════
// KICK PHASES (발차기 단계)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Kick phases for proper martial arts execution
 * 발차기 단계별 자세
 *
 * @korean 발차기단계
 */
export const KICK_PHASES = {
  /**
   * Chamber (준비) - Knee lifted tight for a front kick (앞차기).
   *
   * Rig-true signs for the T-pose SkeletonRig (legs along -Y at rest):
   * hip flexion is X-negative (thigh swings forward +Z), knee flexion
   * is X-positive (heel folds toward the buttock). The previous phase
   * table inverted both, so builder front kicks extended BACKWARD
   * through the support leg (FK: foot at z=-1.16 m at "extension").
   * Authored for the RIGHT leg; applicators mirror (x, -y, -z) for left.
   */
  CHAMBER: {
    hip: [-1.45, 0, 0.15] as const,
    knee: [2.0, 0, 0] as const,
    ankle: [0.45, 0, 0] as const, // Plantarflexed toes ready to snap
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0.04, -0.12, -0.03] as const,
  },

  /**
   * Front-kick extension (앞차기) - Hips square, shin snapped straight,
   * ball of foot leading (dorsiflexed ankle).
   */
  EXTENSION: {
    hip: [-1.72, 0, 0.02] as const,
    knee: [0.16, 0, 0] as const,
    ankle: [-0.4, 0, 0] as const,
    supportKnee: [0.4, 0, 0] as const,
    pelvis: [0.1, -0.05, 0] as const,
    pelvisY: -0.05,
  },

  /**
   * Axe-kick rise (내려차기 올리기) - Straight leg overhead, torso
   * leaned back to counterbalance, heel presented for the chop.
   */
  HIGH_PEAK: {
    hip: [-1.95, 0, 0] as const,
    knee: [0.12, 0, 0] as const,
    ankle: [-0.35, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [-0.16, -0.1, 0] as const,
  },

  /** Axe-kick chop (내려차기) - Heel drives down the centre line. */
  AXE_CHOP: {
    hip: [-1.3, 0, 0] as const,
    knee: [0.18, 0, 0] as const,
    ankle: [-0.3, 0, 0] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0.08, -0.12, 0] as const,
  },

  /**
   * Roundhouse chamber (돌려차기 준비) - Hip opened across the body,
   * knee cocked tight; the pelvis begins the turn that whips the shin.
   */
  ROUNDHOUSE_CHAMBER: {
    hip: [-1.15, 0, 0.75] as const,
    knee: [1.9, 0, 0] as const,
    ankle: [0.45, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0, -0.65, 0] as const,
    spineY: -0.12,
  },

  /**
   * Roundhouse extension (돌려차기) - Pelvis fully opened (~72°),
   * instep whipping through on a straight leg; spine follows the
   * pelvis by a small relative amount only (stacking near-full turns
   * on pelvis + spine corkscrewed the torso in the old builder).
   */
  ROUNDHOUSE_EXTENSION: {
    hip: [-1.25, 0, 1.35] as const,
    knee: [0.15, 0, 0] as const,
    ankle: [0.45, 0, 0] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0, -1.25, 0] as const,
    spineY: -0.18,
    spineLean: 0.16,
  },

  /** Side-kick chamber (옆차기 준비) - Heel cocked at the hip, body bladed. */
  SIDE_CHAMBER: {
    hip: [-1.25, 0, 0.55] as const,
    knee: [1.85, 0, 0] as const,
    ankle: [0.3, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0.02, -1.05, -0.06] as const,
    spineY: -0.15,
    spineLean: 0.12,
  },

  /**
   * Side-kick extension (옆차기) - Bladed hips drive the heel straight
   * through the target; torso leans away for counterbalance.
   */
  SIDE_EXTENSION: {
    hip: [-1.3, 0, 0.8] as const,
    knee: [0.15, 0, 0] as const,
    ankle: [-0.15, 0, 0] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0.02, -1.2, -0.08] as const,
    spineY: -0.1,
    spineLean: 0.22,
  },

  /** Back-kick spin (뒤차기 회전) - Half-turn with the leg chambered. */
  BACK_SPIN: {
    hip: [-0.9, 0, 0.1] as const,
    knee: [1.5, 0, 0] as const,
    ankle: [0.3, 0, 0] as const,
    supportKnee: [0.32, 0, 0] as const,
    pelvis: [0, -1.5, 0] as const,
    spineY: -0.1,
  },

  /**
   * Back-kick thrust (뒤차기) - Body turned 180°, heel driven back
   * along the facing line (hip X-positive = extension in pelvis frame,
   * which points at the opponent after the turn).
   */
  BACK_EXTENSION: {
    hip: [1.4, 0, 0] as const,
    knee: [0.18, 0, 0] as const,
    ankle: [-0.4, 0, 0] as const,
    supportKnee: [0.45, 0, 0] as const,
    pelvis: [0.04, -3.0, 0] as const,
    spineY: -0.06,
    spineLean: 0.1,
  },

  /** Low roundhouse chamber (하단돌려차기 준비) - Knee cocked below the waist. */
  LOW_CHAMBER: {
    hip: [-0.8, 0, 0.35] as const,
    knee: [1.2, 0, 0] as const,
    ankle: [0.3, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0.03, -0.3, 0] as const,
  },

  /** Low roundhouse sweep (하단돌려차기) - Shin wrapped across the thigh. */
  LOW_EXTENSION: {
    hip: [-0.95, 0, 0.5] as const,
    knee: [0.35, 0, 0] as const,
    ankle: [0.35, 0, 0] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0.04, -0.55, 0] as const,
    spineY: -0.12,
  },

  /** Push-kick chamber (밀어차기 준비) - Knee up, sole presented. */
  PUSH_CHAMBER: {
    hip: [-1.35, 0, 0] as const,
    knee: [1.9, 0, 0] as const,
    ankle: [-0.3, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0.02, -0.08, 0] as const,
  },

  /** Push-kick thrust (밀어차기) - Flat sole drives through the target. */
  PUSH_EXTENSION: {
    hip: [-1.5, 0, 0] as const,
    knee: [0.2, 0, 0] as const,
    ankle: [-0.5, 0, 0] as const,
    supportKnee: [0.4, 0, 0] as const,
    pelvis: [0.08, -0.14, 0] as const,
  },

  /** Crescent chamber (반달차기 준비) - Leg cocked across the body. */
  CRESCENT_CHAMBER: {
    hip: [-1.1, 0, -0.55] as const,
    knee: [0.95, 0, 0] as const,
    ankle: [0.2, 0, 0.2] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0, 0.25, 0] as const,
  },

  /** Crescent arc (반달차기) - Blade of the foot sweeps across the front. */
  CRESCENT_EXTENSION: {
    hip: [-1.3, 0, 0.8] as const,
    knee: [0.25, 0, 0] as const,
    ankle: [0.25, 0, 0.3] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0, -0.85, 0] as const,
    spineY: -0.14,
  },

  /** Hook-kick extension past the target (후려차기 연장). */
  HOOK_KICK_EXTENSION: {
    hip: [-1.2, 0, 1.15] as const,
    knee: [0.12, 0, 0] as const,
    ankle: [0.3, 0, 0.2] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0, -1.75, 0] as const,
    spineY: -0.1,
  },

  /** Hook-kick snap-back (후려차기 후림) - Heel hooks into the target. */
  HOOK_KICK_HOOK: {
    hip: [-1.15, 0, 0.35] as const,
    knee: [0.85, 0, 0] as const,
    ankle: [-0.35, 0, 0] as const,
    supportKnee: [0.4, 0, 0] as const,
    pelvis: [0, -1.3, 0] as const,
    spineY: -0.12,
  },

  /**
   * Spinning-heel turn-in (뒤돌려차기 회전) - First half-turn with the
   * leg chambered. Emitted as its own key so quaternion interpolation
   * turns the short way through each half instead of reversing.
   */
  SPINNING_HEEL_TURN: {
    hip: [-1.0, 0, 0.6] as const,
    knee: [1.7, 0, 0] as const,
    ankle: [0.4, 0, 0] as const,
    supportKnee: [0.35, 0, 0] as const,
    pelvis: [0, -2.2, 0] as const,
    spineY: -0.08,
  },

  /** Spinning-heel contact (뒤돌려차기) - Heel lashed across at head height. */
  SPINNING_HEEL_CONTACT: {
    hip: [-1.1, 0, 1.3] as const,
    knee: [0.2, 0, 0] as const,
    ankle: [0.3, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0, -4.4, 0] as const,
    spineY: -0.05,
  },

  /** Tornado rising turn (회전차기 상승) - Legs tucked through the first half-turn. */
  TORNADO_TURN: {
    hip: [-0.9, 0, 0.4] as const,
    knee: [1.6, 0, 0] as const,
    ankle: [0.4, 0, 0] as const,
    supportKnee: [0.5, 0, 0] as const,
    pelvis: [0, -1.7, 0] as const,
  },

  /** Tornado apex (회전차기 정점) - Roundhouse whipped out near the full turn. */
  TORNADO_APEX: {
    hip: [-1.35, 0, 0.6] as const,
    knee: [0.2, 0, 0] as const,
    ankle: [0.3, 0, 0] as const,
    supportKnee: [0.4, 0, 0] as const,
    pelvis: [0, -5.6, 0.05] as const,
    spineY: -0.05,
    spineLean: 0.12,
  },
} as const;

/** Type for kick phases */
export type KickPhaseType = (typeof KICK_PHASES)[keyof typeof KICK_PHASES];

/** Available kick phase names */
export type KickPhaseName = keyof typeof KICK_PHASES;

// ═══════════════════════════════════════════════════════════════════════════
// KNEE PHASES (무릎 단계)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Clinch-knee phases (right leg authored; mirrored by the kick applicator).
 * The knee point leads: hip flexed past horizontal with the shin folded
 * back under it, so contact is the knee — not the trailing foot.
 */
export const KNEE_PHASES = {
  /** Chamber (준비) - Thigh lifting with the shin tucked. */
  CHAMBER: {
    hip: [-1.5, 0, 0.1] as const,
    knee: [1.85, 0, 0] as const,
    ankle: [0.55, 0, 0] as const,
    supportKnee: [0.3, 0, 0] as const,
    pelvis: [0.06, -0.18, 0] as const,
  },
  /** Drive (차기) - Knee speared up-forward into the clinch. */
  DRIVE: {
    hip: [-1.85, 0, 0.08] as const,
    knee: [1.55, 0, 0] as const,
    ankle: [0.6, 0, 0] as const,
    supportKnee: [0.38, 0, 0] as const,
    pelvis: [0.14, -0.38, 0] as const,
    spineY: -0.08,
  },
  /** Side drive (옆무릎) - Knee angled into the ribs from the side clinch. */
  SIDE_DRIVE: {
    hip: [-1.7, 0, 0.4] as const,
    knee: [1.5, 0, 0] as const,
    ankle: [0.55, 0, 0] as const,
    supportKnee: [0.32, 0, 0] as const,
    pelvis: [0.1, -0.3, -0.08] as const,
    spineY: -0.06,
  },
  /** Flying knee (뛰어무릎) - Deep hip flex launched off both feet. */
  FLYING: {
    hip: [-1.95, 0, 0.05] as const,
    knee: [1.35, 0, 0] as const,
    ankle: [0.55, 0, 0] as const,
    supportKnee: [0.15, 0, 0] as const,
    pelvis: [0.2, -0.3, 0] as const,
    spineY: -0.06,
  },
} as const;

/** Available knee phase names */
export type KneePhaseName = keyof typeof KNEE_PHASES;

// ═══════════════════════════════════════════════════════════════════════════
// PUNCH PHASES (주먹 단계)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Punch phases for proper striking mechanics with Korean martial arts biomechanics
 * 주먹 단계별 자세 - 한국 무술 생체역학 기반
 *
 * Based on traditional Korean martial arts principles:
 * - 정권지르기 (Jeongkwon Jireugi) - Straight punch with fist rotation
 * - 역권지르기 (Yeokkwon Jireugi) - Reverse punch with full hip drive
 * - 당기기 (Dangigi) - Pulling hand (hikite) for power generation
 * - 엉덩이회전 (Eongdeongi Hoejeon) - Hip rotation for maximum power
 * - 어깨비틀기 (Eokkae Biteulgi) - Shoulder torque coordination
 *
 * @korean 주먹단계
 */
export const PUNCH_PHASES = {
  /**
   * Chamber (준비) - Fist cocked at the ribs, elbow tucked, hips
   * counter-coiled (right side back) ready to unwind.
   *
   * Rig-true signs (T-pose rig, arms along ±X): RIGHT-arm forward
   * swing is shoulder Y-negative; elbow flexion is Z-positive. The
   * previous table used the opposite conventions, so builder punches
   * extended backward (FK: striking hand at z=-0.96 m at "peak") and
   * torso helpers stacked extra twist on top of the phase twist.
   * Authored for the RIGHT hand; the applicator mirrors (x, -y, -z)
   * for the left. `opposite*` fields are LEFT-arm values (hikite arm).
   */
  CHAMBER: {
    shoulder: [0.5, -0.25, -0.7] as const,
    elbow: [0, -0.3, 1.55] as const,
    wrist: [0.2, 0, 0] as const,
    oppositeShoulder: [0.5, 0.45, 0.8] as const,
    oppositeElbow: [0, 0, -1.7] as const,
    spineY: 0.12, // Right side wound back (counter-coil)
    pelvisY: 0.16,
  },

  /**
   * Wind-up (준비강화) - Deeper coil before a power punch (cross).
   * Fists stay at the ribs; the extra rotation is load, not telegraph.
   */
  WINDUP: {
    shoulder: [0.5, -0.12, -0.78] as const,
    elbow: [0, -0.25, 1.68] as const,
    wrist: [0.2, 0, 0] as const,
    oppositeShoulder: [0.5, 0.5, 0.78] as const,
    oppositeElbow: [0, 0, -1.62] as const,
    spineY: 0.16,
    pelvisY: 0.22,
  },

  /**
   * Extension (지르기) - Arm snapped straight along the shoulder line,
   * hips unwound into the punch (~30° total chest yaw including the
   * pelvis), opposite fist hikite-pinned at the ribs.
   */
  EXTENSION: {
    shoulder: [0.35, -1.32, 0.12] as const,
    elbow: [0, 0, 0.16] as const,
    wrist: [0.55, 0, 0] as const, // Pronation roll at impact
    oppositeShoulder: [0.5, 0.3, 0.35] as const,
    oppositeElbow: [0, 0, -1.55] as const,
    spineY: -0.14,
    pelvisY: -0.3,
  },

  /** Peak (정점) - Impact frame: full extension, peak hip unwind. */
  PEAK: {
    shoulder: [0.35, -1.34, 0.14] as const,
    elbow: [0, 0, 0.1] as const,
    wrist: [0.6, 0, 0] as const,
    oppositeShoulder: [0.5, 0.3, 0.35] as const,
    oppositeElbow: [0, 0, -1.55] as const,
    spineY: -0.16,
    pelvisY: -0.34,
  },

  /** Hook wind-up (훅 준비) - Fist cocked wide, hips wound away. */
  HOOK_WINDUP: {
    shoulder: [0.3, -0.35, -0.55] as const,
    elbow: [0, -0.3, 1.55] as const,
    wrist: [0.2, 0, 0] as const,
    oppositeShoulder: [0.5, 0.45, 0.8] as const,
    oppositeElbow: [0, 0, -1.7] as const,
    spineY: 0.12,
    pelvisY: 0.3,
  },

  /**
   * Hook peak (훅) - Forearm swept horizontal by elbow Y-rotation
   * (the hinge that keeps the fist at chin height through the arc),
   * elbow flared, hips swung through the target line.
   */
  HOOK_PEAK: {
    shoulder: [0.1, -1.1, 0.25] as const,
    elbow: [0, -1.35, 0.12] as const,
    wrist: [0.3, 0, 0] as const,
    oppositeShoulder: [0.5, 0.3, 0.35] as const,
    oppositeElbow: [0, 0, -1.55] as const,
    spineY: -0.16,
    pelvisY: -0.42,
  },

  /** Uppercut load (어퍼컷 준비) - Fist sunk low, weight dropped into the legs. */
  UPPERCUT_LOAD: {
    shoulder: [0.55, -0.35, -0.55] as const,
    elbow: [0, -0.4, 1.5] as const,
    wrist: [0.2, 0, 0] as const,
    oppositeShoulder: [0.5, 0.45, 0.8] as const,
    oppositeElbow: [0, 0, -1.7] as const,
    spineY: 0.08,
    pelvisY: 0.18,
  },

  /**
   * Uppercut peak (어퍼컷) - Fist climbs from the hip to under the chin
   * on the leg drive; elbow stays bent (~110° interior) at contact.
   */
  UPPERCUT_PEAK: {
    shoulder: [0.6, -0.8, -0.35] as const,
    elbow: [0, -0.3, 1.35] as const,
    wrist: [0.25, 0, 0] as const,
    oppositeShoulder: [0.5, 0.35, 0.5] as const,
    oppositeElbow: [0, 0, -1.6] as const,
    spineY: -0.1,
    pelvisY: -0.22,
  },

  /** Overhand peak (오버핸드) - Looping hammer fist driven down-forward. */
  OVERHAND_PEAK: {
    shoulder: [0.2, -0.9, 0.55] as const,
    elbow: [0, 0, 0.85] as const,
    wrist: [0.4, 0, 0] as const,
    oppositeShoulder: [0.5, 0.45, 0.8] as const,
    oppositeElbow: [0, 0, -1.7] as const,
    spineY: -0.12,
    pelvisY: -0.3,
  },
} as const;

/** Type for punch phases */
export type PunchPhaseType = (typeof PUNCH_PHASES)[keyof typeof PUNCH_PHASES];

/** Available punch phase names */
export type PunchPhaseName = keyof typeof PUNCH_PHASES;

// ═══════════════════════════════════════════════════════════════════════════
// ELBOW PHASES (팔꿈치 단계)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Elbow-strike phases (right arm authored; punch applicator mirrors).
 * Shaped like punch phases without an opposite arm — callers key the
 * free arm from the guard pose. The elbow POINT leads in every phase:
 * the forearm folds back toward the chest/ear, never past the elbow.
 */
export const ELBOW_PHASES = {
  /** Chamber (준비) - Arm cocked across the body, elbow loaded. */
  CHAMBER: {
    shoulder: [-0.1, -0.7, -0.35] as const,
    elbow: [0, 0, 1.45] as const,
    spineY: 0.08,
    pelvisY: 0.1,
  },
  /** Horizontal strike (팔꿈치치기) - Elbow driven through the target line. */
  HORIZONTAL: {
    shoulder: [0.1, -0.95, -0.1] as const,
    elbow: [0, 0, 1.3] as const,
    spineY: -0.18,
    pelvisY: -0.32,
  },
  /** Uppercut elbow (팔꿈치올려치기) - Elbow rises under the chin. */
  UPPERCUT: {
    shoulder: [0.5, -0.6, -0.4] as const,
    elbow: [0, -0.3, 1.4] as const,
    spineY: -0.1,
    pelvisY: -0.18,
  },
} as const;

/** Available elbow phase names */
export type ElbowPhaseName = keyof typeof ELBOW_PHASES;

// ═══════════════════════════════════════════════════════════════════════════
// KOREAN STANCE BIOMECHANICS (한국 무술 자세 생체역학)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Korean Martial Arts Stance Biomechanics
 *
 * Authentic biomechanical configurations for all eight trigram stances (팔괘 자세),
 * based on traditional Korean martial arts (Taekwondo 태권도, Hapkido 합기도, Taekyon 택견).
 *
 * Each stance defines:
 * - frontKneeBend: Front leg knee flexion angle in degrees (무릎굽힘각도)
 * - backKneeBend: Back leg knee flexion angle in degrees (뒷다리무릎각도)
 * - weightDistribution: Front/back weight ratio (체중분배)
 * - stanceWidth: Distance between feet in shoulder widths (발간격)
 * - hipHeight: Hip height relative to standing (0-1 scale) (엉덩이높이)
 * - tacticalRationale: Combat purpose of stance width (전술적 근거)
 *
 * Angle conventions:
 * - 180° = Fully straight leg (완전히 펴진 다리)
 * - 90° = Right angle bend (직각 굽힘)
 * - Lower angles = Deeper bend (낮은 각도 = 더 깊은 굽힘)
 *
 * Weight distribution:
 * - front: 0.6 = 60% weight on front leg (앞발 60% 체중)
 * - back: 0.4 = 40% weight on back leg (뒷발 40% 체중)
 *
 * Stance width tactical purposes:
 * - Wide stances (1.5-2.0x): Stability, power generation, low center of gravity
 * - Medium stances (1.0-1.3x): Balance between mobility and stability
 * - Narrow stances (0.8-1.0x): High mobility, quick footwork
 * - Single leg (0.0x): Maximum mobility, continuous attack capability
 *
 * Sources:
 * - Taekwondo (태권도) - KTA/WTF standard stances
 * - Hapkido (합기도) - Traditional defensive stances
 * - Taekyon (택견) - Korean traditional martial art stances
 *
 * @korean 한국무술자세생체역학
 */
export const KOREAN_STANCE_BIOMECHANICS = {
  /**
   * ☰ GEON (건) - HEAVEN STANCE | 하늘 자세
   *
   * Forward stance (앞서기) - Taekwondo Ap Seogi
   *
   * Characteristics:
   * - Aggressive forward position for direct force techniques
   * - Deep front knee bend for power generation
   * - Extended back leg for solid base
   * - 60/40 weight distribution favoring front
   * - 1.2-1.5x shoulder width for forward power transfer
   *
   * Tactical rationale for stance width:
   * - Medium-wide base (1.2-1.5x) provides forward power generation
   * - Wide enough for stability during penetrating strikes
   * - Narrower than defensive stances for offensive mobility
   * - Optimal for weight transfer into punches and forward kicks
   *
   * Korean martial art source: Taekwondo (태권도)
   *
   * @korean 건천자세
   */
  GEON_HEAVEN: {
    frontKneeBend: 70, // Deep front knee ~70° flexion (깊은 앞무릎 굽힘)
    backKneeBend: 160, // Extended back leg ~160° (뻗은 뒷다리)
    weightDistribution: { front: 0.6, back: 0.4 }, // 60% front (앞발 60%)
    stanceWidth: 1.35, // 1.2-1.5x shoulder width avg (어깨너비의 1.35배)
    hipHeight: 0.85, // Lower hips for stability (낮은 엉덩이)
    tacticalRationale: "power_generation" as const, // Forward striking power
  },

  /**
   * ☱ TAE (태) - LAKE STANCE | 호수 자세
   *
   * Cat stance (고양이서기) - Taekwondo Beom Seogi
   *
   * Characteristics:
   * - Fluid defensive position for joint manipulation
   * - Most weight on back leg (90/10)
   * - Front leg light and mobile for kicking
   * - Back knee bent for spring-loaded movement
   * - High hip position for quick transitions
   * - 0.8-1.0x shoulder width for maximum mobility
   *
   * Tactical rationale for stance width:
   * - Narrow base (0.8-1.0x) enables rapid footwork
   * - Quick transitions between stances
   * - Mobile front leg ready for instant kicks or steps
   * - Back-weighted for defensive redirection
   *
   * Korean martial art source: Hapkido (합기도)
   *
   * @korean 태호수자세
   */
  TAE_LAKE: {
    frontKneeBend: 170, // Nearly straight front leg ~170° (거의 펴진 앞다리)
    backKneeBend: 120, // Bent back knee ~120° (굽은 뒷무릎)
    weightDistribution: { front: 0.1, back: 0.9 }, // 10% front, 90% back (앞발 10%, 뒷발 90%)
    stanceWidth: 0.9, // 0.8-1.0x shoulder width avg (좁은 자세)
    hipHeight: 0.9, // Higher hips for mobility (높은 엉덩이)
    tacticalRationale: "mobility" as const, // Quick footwork and transitions
  },

  /**
   * ☲ LI (리) - FIRE STANCE | 불 자세
   *
   * Fighting stance (전투서기) - Taekwondo Gyeorugi Junbi Seogi
   *
   * Characteristics:
   * - Balanced 50/50 stance for precision strikes
   * - Both knees moderately bent (~135°)
   * - Mobile and ready to move in any direction
   * - Medium width for stability and mobility
   * - Standard combat readiness position
   * - 1.0-1.2x shoulder width for balanced combat
   *
   * Tactical rationale for stance width:
   * - Standard width (1.0-1.2x) balances all combat attributes
   * - Quick directional changes while maintaining stability
   * - Optimal for precision vital point targeting
   * - Neutral foundation for offensive and defensive transitions
   *
   * Korean martial art source: Taekwondo (태권도)
   *
   * @korean 리화염자세
   */
  LI_FIRE: {
    frontKneeBend: 135, // Moderate front bend ~135° (중간 앞무릎 굽힘)
    backKneeBend: 135, // Equal back bend ~135° (같은 뒷무릎 굽힘)
    weightDistribution: { front: 0.5, back: 0.5 }, // 50/50 balance (균형 50/50)
    stanceWidth: 1.1, // 1.0-1.2x shoulder width avg (어깨너비 자세)
    hipHeight: 0.88, // Medium height for balance (중간 높이)
    tacticalRationale: "balance" as const, // All-around combat effectiveness
  },

  /**
   * ☳ JIN (진) - THUNDER STANCE | 천둥 자세
   *
   * Horse stance (기마서기) - Taekwondo Juchum Seogi
   *
   * Characteristics:
   * - Wide, powerful stance for explosive techniques
   * - Deep knee bend in both legs (~90°)
   * - Equal weight distribution (50/50)
   * - Very low hip position for ground stability
   * - Feet parallel, pointing forward
   * - 1.8-2.2x shoulder width for maximum stability
   *
   * Tactical rationale for stance width:
   * - Very wide base (1.8-2.2x) maximizes lateral stability
   * - Low center of gravity for explosive power generation
   * - Immovable platform for devastating techniques
   * - Trades mobility for overwhelming striking force
   *
   * Korean martial art source: Taekwondo (태권도)
   *
   * @korean 진천둥자세
   */
  JIN_THUNDER: {
    frontKneeBend: 90, // Deep right angle bend ~90° (깊은 직각 굽힘)
    backKneeBend: 90, // Equal deep bend ~90° (같은 깊은 굽힘)
    weightDistribution: { front: 0.5, back: 0.5 }, // 50/50 power base (힘의 기반 50/50)
    stanceWidth: 2.0, // 1.8-2.2x shoulder width avg (매우 넓은 자세)
    hipHeight: 0.75, // Very low for explosive power (매우 낮은 높이)
    tacticalRationale: "stability" as const, // Maximum stability and power
  },

  /**
   * ☴ SON (손) - WIND STANCE | 바람 자세
   *
   * Crane stance (학서기) - Taekwondo Hakdari Seogi
   *
   * Characteristics:
   * - One-legged balance for continuous movement
   * - Standing leg nearly straight (~170°)
   * - All weight on standing leg (100%)
   * - Raised leg ready for rapid kicks
   * - High hip position for mobility
   * - 0.0 stance width (single leg stance)
   *
   * Tactical rationale for stance width:
   * - Zero width (0.0x) - single leg stance for extreme mobility
   * - Raised leg enables instant kicks without chambering
   * - Maximum freedom of movement in all directions
   * - Continuous pressure capability through rapid strikes
   * - Highest mobility, lowest stability trade-off
   *
   * Korean martial art source: Taekyon (택견)
   *
   * @korean 손바람자세
   */
  SON_WIND: {
    frontKneeBend: 170, // Standing leg straight ~170° (선 다리 곧게)
    backKneeBend: 45, // Raised leg deeply bent ~45° (올린 다리 깊게 굽힘)
    weightDistribution: { front: 1.0, back: 0.0 }, // 100% on standing leg (선 다리 100%)
    stanceWidth: 0.0, // Single leg stance (한 다리 자세)
    hipHeight: 0.92, // High for balance and mobility (높은 균형)
    tacticalRationale: "extreme_mobility" as const, // Maximum mobility and continuous attack
  },

  /**
   * ☵ GAM (감) - WATER STANCE | 물 자세
   *
   * Back stance (뒤서기) - Taekwondo Dwit Seogi
   *
   * Characteristics:
   * - Defensive stance with weight on back leg
   * - Deep back knee bend (~100°) for absorption
   * - Front leg light for quick defense
   * - 30/70 weight distribution (back-heavy)
   * - Medium-low hip for stability
   * - 1.0-1.3x shoulder width for adaptive response
   *
   * Tactical rationale for stance width:
   * - Medium width (1.0-1.3x) enables flow and adaptation
   * - Wide enough for stable defensive absorption
   * - Narrow enough for quick counter-movements
   * - Optimal for redirecting opponent's force
   *
   * Korean martial art source: Hapkido (합기도)
   *
   * @korean 감물자세
   */
  GAM_WATER: {
    frontKneeBend: 150, // Extended front leg ~150° (뻗은 앞다리)
    backKneeBend: 100, // Deep back bend ~100° (깊은 뒷다리 굽힘)
    weightDistribution: { front: 0.3, back: 0.7 }, // 30% front, 70% back (앞발 30%, 뒷발 70%)
    stanceWidth: 1.15, // 1.0-1.3x shoulder width avg (중간 넓이 자세)
    hipHeight: 0.82, // Medium-low for absorption (중간 낮은 높이)
    tacticalRationale: "adaptability" as const, // Flow and counter techniques
  },

  /**
   * ☶ GAN (간) - MOUNTAIN STANCE | 산 자세
   *
   * Defensive stance (방어서기) - Hapkido Bangeoseogi
   *
   * Characteristics:
   * - Immovable defensive position
   * - Moderate knee bend in both legs (~120°)
   * - Slightly back-weighted (40/60)
   * - Medium width for solid base
   * - Medium-high hip for counter readiness
   * - 1.3-1.6x shoulder width for defensive strength
   *
   * Tactical rationale for stance width:
   * - Wide base (1.3-1.6x) provides immovable blocking platform
   * - Stable foundation for absorbing powerful attacks
   * - Wide enough for strong defensive counters
   * - Rooted position for reversal techniques
   *
   * Korean martial art source: Hapkido (합기도)
   *
   * @korean 간산자세
   */
  GAN_MOUNTAIN: {
    frontKneeBend: 120, // Moderate front bend ~120° (중간 앞무릎 굽힘)
    backKneeBend: 120, // Equal moderate bend ~120° (같은 중간 굽힘)
    weightDistribution: { front: 0.4, back: 0.6 }, // 40% front, 60% back (앞발 40%, 뒷발 60%)
    stanceWidth: 1.45, // 1.3-1.6x shoulder width avg (어깨너비 자세)
    hipHeight: 0.87, // Medium-high for defense (중간 높은 방어)
    tacticalRationale: "defensive_block" as const, // Immovable blocking and counters
  },

  /**
   * ☷ GON (곤) - EARTH STANCE | 땅 자세
   *
   * Low stance (낮은서기) - Korean Ssireum (씨름) wrestling stance
   *
   * Characteristics:
   * - Very low, grounded position for takedowns
   * - Deep knee bend in both legs (~80°)
   * - Equal weight distribution (50/50)
   * - Wide stance for base and grappling
   * - Very low hip position for ground control
   * - 1.6-2.0x shoulder width for grappling control
   *
   * Tactical rationale for stance width:
   * - Very wide base (1.6-2.0x) optimal for takedown defense
   * - Low center of gravity prevents being thrown
   * - Wide platform for initiating grappling techniques
   * - Grounded power for throws and slams
   *
   * Korean martial art source: Ssireum (씨름) / Hapkido ground techniques
   *
   * @korean 곤땅자세
   */
  GON_EARTH: {
    frontKneeBend: 80, // Very deep bend ~80° (매우 깊은 굽힘)
    backKneeBend: 80, // Equal deep bend ~80° (같은 깊은 굽힘)
    weightDistribution: { front: 0.5, back: 0.5 }, // 50/50 grounded (땅에 붙은 50/50)
    stanceWidth: 1.8, // 1.6-2.0x shoulder width avg (넓은 그래플링)
    hipHeight: 0.72, // Very low for takedowns (매우 낮은 넘어뜨리기)
    tacticalRationale: "grounding" as const, // Takedown and ground control
  },
} as const;

/** Type for Korean stance biomechanics */
export type KoreanStanceBiomechanicsType =
  (typeof KOREAN_STANCE_BIOMECHANICS)[keyof typeof KOREAN_STANCE_BIOMECHANICS];

/** Available Korean stance biomechanics names */
export type KoreanStanceName = keyof typeof KOREAN_STANCE_BIOMECHANICS;

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION TYPE ENUM (애니메이션 타입)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Animation type identifiers for the animation system
 * @korean 애니메이션타입
 */
export enum AnimationType {
  // Kicks (발차기)
  FRONT_KICK = "front_kick",
  ROUNDHOUSE_KICK = "roundhouse_kick",
  SIDE_KICK = "side_kick",
  AXE_KICK = "axe_kick",
  CRESCENT_KICK = "crescent_kick",
  SPINNING_HOOK = "spinning_hook",
  BACK_KICK = "back_kick",
  PUSH_KICK = "push_kick",
  LOW_KICK = "low_kick",
  KNEE_KICK = "knee_kick",
  FLYING_KICK = "flying_kick",
  TORNADO_KICK = "tornado_kick",
  JUMPING_KICK = "jumping_kick",
  SPINNING_HEEL_KICK = "spinning_heel_kick",

  // Punches (주먹)
  JAB = "jab",
  CROSS = "cross",
  HOOK = "hook",
  UPPERCUT = "uppercut",
  OVERHAND = "overhand",
  PALM_STRIKE = "palm_strike",
  BACKFIST = "backfist",
  HAMMER_FIST = "hammer_fist",

  // ═══ SPECIALIZED JAB VARIANTS (잽 변형) ═══
  SPEAR_HAND_STRIKE = "spear_hand_strike", // li_flame_spear - Finger thrust
  NERVE_STRIKE = "nerve_strike", // li_nerve_strike - Pressure point jab
  PRESSURE_POINT_STRIKE = "pressure_point_strike", // li_pressure_point - Precision strike
  LIGHTNING_STRIKE = "lightning_strike", // jin_lightning_flash - Fast explosive jab
  RAPID_BARRAGE = "rapid_barrage", // son_whirlwind_barrage - Multiple fast jabs
  RHYTHMIC_STRIKES = "rhythmic_strikes", // son_rhythmic_strikes - Patterned jabs
  NERVE_PARALYSIS = "nerve_paralysis", // darkops_nerve_paralysis - Debilitating strike
  THROAT_STRIKE = "throat_strike", // darkops_throat_strike - Airway attack
  EYE_GOUGE = "eye_gouge", // darkops_eye_gouge - Vision attack

  // ═══ SPECIALIZED CROSS VARIANTS (크로스 변형) ═══
  HEAVEN_STRIKE = "heaven_strike", // geon_heaven_strike - Powerful descending cross
  FLOWING_CROSS = "flowing_cross", // tae_flowing_strikes - Circular cross motion

  // ═══ SPECIALIZED PALM STRIKES (장권 변형) ═══
  SOLAR_PLEXUS_STRIKE = "solar_plexus_strike", // li_solar_plexus_strike - Diaphragm shock
  FLOWING_PUSH = "flowing_push", // son_flowing_push - Redirecting palm
  LIVER_DISRUPTION = "liver_disruption", // darkops_liver_disruption - Organ strike
  EAR_STRIKE = "ear_strike", // darkops_ear_strike - Concussive palm

  // Elbow/Knee (팔꿈치/무릎)
  ELBOW_STRIKE = "elbow_strike",
  KNEE_STRIKE = "knee_strike",
  ELBOW_UPPERCUT = "elbow_uppercut",
  FLYING_KNEE = "flying_knee",
  CLINCH_KNEE = "clinch_knee",
  SPINNING_ELBOW = "spinning_elbow",

  // ═══ SPECIALIZED ELBOW VARIANTS (팔꿈치 변형) ═══
  TEMPLE_ELBOW = "temple_elbow", // li_temple_strike - Lateral temple strike
  SPINNING_BACK_ELBOW = "spinning_back_elbow", // son_spinning_elbow - Rotational power
  SPINAL_ELBOW = "spinal_elbow", // darkops_spinal_strike - Vertebrae targeting
  BRACHIAL_ELBOW = "brachial_elbow", // darkops_brachial_plexus_strike - Nerve cluster

  // ═══ SPECIALIZED KNEE VARIANTS (무릎 변형) ═══
  KIDNEY_KNEE = "kidney_knee", // darkops_kidney_strike - Organ targeting
  FEMORAL_KNEE = "femoral_knee", // darkops_femoral_nerve_strike - Nerve targeting

  // Grappling (잡기)
  THROW = "throw",
  JOINT_LOCK = "joint_lock",
  TAKEDOWN = "takedown",
  SWEEP = "sweep",
  CLINCH = "clinch",
  GRAPPLE = "grapple",
  SLAM = "slam",
  WRIST_LOCK = "wrist_lock",
  ARM_BAR = "arm_bar",
  SHOULDER_LOCK = "shoulder_lock",
  HIP_THROW = "hip_throw",
  LEG_REAP = "leg_reap",

  // ═══ SPECIALIZED GRAPPLE VARIANTS (잡기 변형) ═══
  SMALL_CIRCLE_LOCK = "small_circle_lock", // tae_small_circle - Subtle joint control
  FINGER_LOCK = "finger_lock", // tae_finger_lock - Digit manipulation
  ELBOW_LOCK = "elbow_lock", // tae_elbow_lock - Arm hyperextension
  SHOULDER_MANIPULATION = "shoulder_manipulation", // tae_shoulder_lock - Rotator cuff attack
  MOUNTAIN_LOCK = "mountain_lock", // gan_mountain_stance_lock - Immobilizing hold
  EARTH_EMBRACE = "earth_embrace", // gon_earth_embrace - Ground control
  CAROTID_CHOKE = "carotid_choke", // darkops_silent_carotid - Blood choke
  REAR_NAKED_CHOKE = "rear_naked_choke", // darkops_rear_choke - Air choke

  // ═══ SPECIALIZED THROW VARIANTS (던지기 변형) ═══
  REDIRECT_THROW = "redirect_throw", // gam_redirect_throw - Using opponent's momentum
  HIP_WHEEL_THROW = "hip_wheel_throw", // gam_hip_throw - O-goshi style
  SSIREUM_THROW = "ssireum_throw", // gon_ssireum_throw - Korean wrestling throw
  SACRIFICE_THROW = "sacrifice_throw", // gon_sacrifice_throw - Tomoe nage style

  // ═══ SPECIALIZED SWEEP VARIANTS (쓸기 변형) ═══
  ANKLE_PICK = "ankle_pick", // gon_ankle_pick - Single leg takedown entry
  ACHILLES_ATTACK = "achilles_attack", // darkops_achilles_sever - Tendon targeting

  // ═══ SPECIALIZED SLAM VARIANTS (슬램 변형) ═══
  BODY_LOCK_SLAM = "body_lock_slam", // gon_body_lock_takedown - Bear hug slam

  // ═══ SPECIALIZED WRIST LOCK VARIANTS (손목꺾기 변형) ═══
  WRIST_TWIST_COUNTER = "wrist_twist_counter", // gam_wrist_twist_counter - Counter technique

  // Counters (반격)
  COUNTER_STRIKE = "counter_strike",
  PARRY_COUNTER = "parry_counter",
  COUNTER_ATTACK = "counter_attack",

  // ═══ SPECIALIZED COUNTER VARIANTS (반격 변형) ═══
  WATER_COUNTER = "water_counter", // gam_water_counter - Fluid redirection
  ROCK_COUNTER = "rock_counter", // gan_counter_strike - Immovable counter

  // Defense (방어)
  BLOCK = "block",
  BLOCK_HIGH = "block_high",
  BLOCK_LOW = "block_low",
  PARRY = "parry",

  // ═══ SPECIALIZED BLOCK VARIANTS (방어 변형) ═══
  FLOWING_BLOCK = "flowing_block", // gam_flowing_block - Soft redirection
  CIRCULAR_PARRY = "circular_parry", // gam_circular_parry - Rotational deflect
  ROCK_DEFENSE = "rock_defense", // gan_rock_defense - Immovable guard
  IRON_BLOCK = "iron_block", // gan_iron_block - Hard block
  FLOW_DEFENSE = "flow_defense", // gam_flow_defense - Water-like defense
  IMMOVABLE_BLOCK = "immovable_block", // gan_immovable_block - Mountain defense
  EXPLOSIVE_BLOCK = "explosive_block", // jin_explosive_block - Counter with block
  CONTINUOUS_DEFLECTION = "continuous_deflection", // son_continuous_deflection - Wind deflection
  PRECISION_PARRY = "precision_parry", // li_precision_parry - Fire precision
  JOINT_LOCK_DEFENSE = "joint_lock_defense", // tae_joint_lock_defense - Hapkido defense
  SWEEP_DEFENSE = "sweep_defense", // tae_sweep_defense - Low defense
  GROUNDING_DEFENSE = "grounding_defense", // gon_grounding_defense - Earth rooting

  // ═══ DARK OPS SPECIALIZED (암살 특수기) ═══
  JAW_DISLOCATION = "jaw_dislocation", // darkops_jaw_dislocation - TMJ attack
  TEMPLE_STRIKE = "temple_strike", // darkops_temple_strike - Temporal bone strike
  CERVICAL_TWIST = "cervical_twist", // darkops_cervical_twist - Neck manipulation
  ELBOW_HYPEREXTEND = "elbow_hyperextend", // darkops_elbow_hyperextend - Joint destruction
  FINGER_BREAK = "finger_break", // darkops_finger_break - Digit targeting
  GUILLOTINE_CHOKE = "guillotine_choke", // darkops_guillotine - Front choke
  JUGULAR_STRIKE = "jugular_strike", // darkops_jugular_strike - Vein targeting
  KNEECAP_STRIKE = "kneecap_strike", // darkops_kneecap_strike - Patella attack
  LARYNX_CRUSH = "larynx_crush", // darkops_larynx_crush - Throat destruction
  OCCIPITAL_STRIKE = "occipital_strike", // darkops_occipital_strike - Skull base
  SCIATIC_NERVE_STRIKE = "sciatic_nerve_strike", // darkops_sciatic_nerve - Leg nerve
  SILENT_TAKEDOWN = "silent_takedown", // darkops_silent_takedown - Stealth attack
  SLEEPER_HOLD = "sleeper_hold", // darkops_sleeper_hold - Sleep choke
  SPLEEN_RUPTURE = "spleen_rupture", // darkops_spleen_rupture - Organ destruction
  TRIANGLE_CHOKE = "triangle_choke", // darkops_triangle_choke - Leg choke
  BRACHIAL_PLEXUS = "brachial_plexus", // darkops_brachial_plexus - Nerve cluster
  FEMORAL_NERVE = "femoral_nerve", // darkops_femoral_nerve - Thigh nerve

  // ═══ ADDITIONAL GEON (건) TECHNIQUES ═══
  GEON_HEAVEN_STRIKE = "geon_heaven_strike",
  HIGH_BLOCK = "high_block", // geon_high_block - Overhead defense
  CRUSHING_ELBOW = "crushing_elbow", // geon_crushing_elbow - Downward elbow
  THUNDEROUS_UPPERCUT = "thunderous_uppercut", // geon_thunderous_uppercut - Rising power
  GEON_COUNTER = "geon_counter", // geon_counter_strike - Heaven counter
  GEON_ROUNDHOUSE = "geon_roundhouse", // geon_roundhouse - Power kick

  // ═══ ADDITIONAL TAE (태) TECHNIQUES ═══
  FLOWING_ARM_BAR = "flowing_arm_bar", // tae_flowing_arm_bar - Fluid armlock
  SPIRAL_SHOULDER_THROW = "spiral_shoulder_throw", // tae_spiral_shoulder_throw - Circular throw
  WRIST_LOCK_STRIKE = "wrist_lock_strike", // tae_wrist_lock_strike - Lock with strike

  // ═══ ADDITIONAL LI (리) TECHNIQUES ═══
  PHOENIX_EYE_STRIKE = "phoenix_eye_strike", // li_phoenix_eye_strike - Single knuckle
  NERVE_STRIKE_COUNTER = "nerve_strike_counter", // li_nerve_strike_counter - Pressure counter
  SOLAR_PLEXUS_SPEAR = "solar_plexus_spear", // li_solar_plexus_spear - Diaphragm thrust
  LI_SOLAR_PLEXUS = "li_solar_plexus", // li_solar_plexus - Precision strike

  // ═══ ADDITIONAL JIN (진) TECHNIQUES ═══
  EXPLOSIVE_KNEE = "explosive_knee", // jin_explosive_knee - Thundering knee
  LIGHTNING_STRAIGHT = "lightning_straight", // jin_lightning_straight - Fast cross
  SHOCKING_COUNTER = "shocking_counter", // jin_shocking_counter - Thunder counter
  SHOCKING_HAMMER_FIST = "shocking_hammer_fist", // jin_shocking_hammer_fist - Power hammer

  // ═══ ADDITIONAL SON (손) TECHNIQUES ═══
  PENETRATING_PALM_RUSH = "penetrating_palm_rush", // son_penetrating_palm_rush - Wind palm barrage
  PRESSURE_COUNTER = "pressure_counter", // son_pressure_counter - Continuous counter
  PRESSURE_POINT_CHAIN = "pressure_point_chain", // son_pressure_point_chain - Multiple points

  // ═══ ADDITIONAL GAM (감) TECHNIQUES ═══
  FLOWING_RIVER_STRIKE = "flowing_river_strike", // gam_flowing_river_strike - Water flow attack
  REDIRECTION_COUNTER = "redirection_counter", // gam_redirection_counter - Momentum counter
  TIDAL_WAVE_PALM = "tidal_wave_palm", // gam_tidal_wave_palm - Wave impact
  WHIRLPOOL_COUNTER = "whirlpool_counter", // gam_whirlpool_counter - Circular counter

  // ═══ ADDITIONAL GAN (간) TECHNIQUES ═══
  AVALANCHE_HAMMER = "avalanche_hammer", // gan_avalanche_hammer - Crushing force
  COUNTER_FORTRESS = "counter_fortress", // gan_counter_fortress - Immovable counter
  FORTRESS_COUNTER_STRIKE = "fortress_counter_strike", // gan_fortress_counter_strike - Defensive strike
  STONE_WALL_THRUST = "stone_wall_thrust", // gan_stone_wall_thrust - Heavy push

  // ═══ ADDITIONAL GON (곤) TECHNIQUES ═══
  EARTHQUAKE_STOMP = "earthquake_stomp", // gon_earthquake_stomp - Ground impact
  GROUND_SWEEP_STRIKE = "ground_sweep_strike", // gon_ground_sweep_strike - Low attack
  ROOTING_TAKEDOWN = "rooting_takedown", // gon_rooting_takedown - Grounding takedown
  TAKEDOWN_COUNTER = "takedown_counter", // gon_takedown_counter - Takedown defense

  // ═══ TECHNIQUE-SPECIFIC UNIQUE ANIMATIONS (기법별 고유 애니메이션) ═══
  // Ensures 1-1 mapping between technique ID and animation type

  // Heavenly Fist - distinct from regular jab
  GEON_HEAVENLY_FIST = "geon_heavenly_fist", // geon_heavenly_fist - Taekwondo power punch

  // Frontal Kick - distinct from regular front kick
  GEON_FRONTAL_KICK = "geon_frontal_kick", // geon_frontal_kick - Direct power kick

  // Palm Strike - Geon variant
  GEON_PALM_STRIKE = "geon_palm_strike", // geon_palm_strike - Heavenly palm

  // Gan Rock Defense - distinct from generic block
  GAN_ROCK_DEFENSE_BLOCK = "gan_rock_defense_block", // gan_rock_defense - Mountain guard

  // Gan Immovable Stance - distinct from generic block
  GAN_IMMOVABLE_STANCE = "gan_immovable_stance", // gan_immovable_stance - Unmoving defense

  // Gan Counter Strike - distinct from generic counter
  GAN_COUNTER_STRIKE = "gan_counter_strike", // gan_counter_strike - Mountain counter

  // Gan Reversal - distinct from generic counter
  GAN_REVERSAL_TECHNIQUE = "gan_reversal_technique", // gan_reversal_technique - Defensive reversal

  // Gan Mountain Lock - distinct from generic grapple
  GAN_MOUNTAIN_STANCE_LOCK = "gan_mountain_stance_lock", // gan_mountain_stance_lock - Immobilizing hold

  // Gam Circular Parry - distinct from generic counter
  GAM_CIRCULAR_PARRY = "gam_circular_parry", // gam_circular_parry - Circular deflection

  // Gam Redirect Throw - distinct from generic throw
  GAM_REDIRECT_THROW = "gam_redirect_throw", // gam_redirect_throw - Momentum redirection

  // Gam Hip Throw - distinct from generic throw
  GAM_HIP_THROW = "gam_hip_throw", // gam_hip_throw - Water hip wheel

  // Gon Earth Embrace - distinct from generic grapple
  GON_EARTH_EMBRACE = "gon_earth_embrace", // gon_earth_embrace - Ground control hold

  // Gon Ankle Pick - distinct from generic grapple
  GON_ANKLE_PICK = "gon_ankle_pick", // gon_ankle_pick - Single leg takedown

  // Gon Body Lock - distinct from generic grapple
  GON_BODY_LOCK_TAKEDOWN = "gon_body_lock_takedown", // gon_body_lock_takedown - Bear hug slam

  // Gon Ssireum Throw - distinct from generic throw
  GON_SSIREUM_THROW = "gon_ssireum_throw", // gon_ssireum_throw - Korean wrestling throw

  // Gon Sacrifice Throw - distinct from generic throw
  GON_SACRIFICE_THROW = "gon_sacrifice_throw", // gon_sacrifice_throw - Tomoe nage style

  // Son Rhythmic Strikes - distinct from generic jab
  SON_RHYTHMIC_STRIKES = "son_rhythmic_strikes", // son_rhythmic_strikes - Wind rhythm combo

  // Son Flowing Push - distinct from generic palm strike
  SON_FLOWING_PUSH = "son_flowing_push", // son_flowing_push - Wind wave palm

  // Son Rapid Footwork - distinct from generic front kick
  SON_RAPID_FOOTWORK = "son_rapid_footwork", // son_rapid_footwork - Wind step kick

  // Jin Jumping Front Kick - distinct from generic jumping kick
  JIN_JUMPING_FRONT_KICK = "jin_jumping_front_kick", // jin_jumping_front_kick - Thunder leap

  // Jin Flying Sidekick - distinct from generic jumping kick
  JIN_FLYING_SIDEKICK = "jin_flying_sidekick", // jin_flying_sidekick - Explosive aerial kick

  // Tae Wrist Lock - distinct from generic wrist lock
  TAE_WRIST_LOCK = "tae_wrist_lock", // tae_wrist_lock - Flowing joint manipulation

  // Gam Wrist Twist - distinct from generic wrist lock
  GAM_WRIST_TWIST_COUNTER = "gam_wrist_twist_counter", // gam_wrist_twist_counter - Water redirection lock

  // Son Sweeping Low Kick - distinct from generic low kick
  SON_SWEEPING_LOW_KICK = "son_sweeping_low_kick", // son_sweeping_low_kick - Wind sweep

  // Gon Leg Sweep - distinct from generic low kick
  GON_LEG_SWEEP = "gon_leg_sweep", // gon_leg_sweep - Earth grounding sweep

  // ═══ ARCHETYPE TECHNIQUES (원형 기술) ═══
  // Musa (무사) - Traditional Warrior
  DRAGON_FIST = "dragon_fist", // musa_dragon_fist - Traditional power punch
  IRON_DEFENSE = "iron_defense", // musa_iron_defense - Warrior block
  MOUNTAIN_BREAKER = "mountain_breaker", // musa_mountain_breaker - Devastating strike
  THUNDER_STRIKE = "thunder_strike", // musa_thunder_strike - Powerful attack

  // Amsalja (암살자) - Shadow Assassin
  DEADLY_PRECISION = "deadly_precision", // amsalja_deadly_precision - Lethal accuracy
  SHADOW_NERVE_STRIKE = "shadow_nerve_strike", // amsalja_nerve_strike - Hidden nerve attack
  SHADOW_STRIKE = "shadow_strike", // amsalja_shadow_strike - Stealth attack
  SILENT_DEATH = "silent_death", // amsalja_silent_death - Lethal finisher

  // Hacker (해커) - Cyber Warrior
  CYBER_OVERDRIVE = "cyber_overdrive", // hacker_cyber_overdrive - Enhanced attack
  DATA_STRIKE = "data_strike", // hacker_data_strike - Technical strike
  ELECTRIC_SHOCK = "electric_shock", // hacker_electric_shock - Stunning attack
  SYSTEM_CRASH = "system_crash", // hacker_system_crash - Disabling strike

  // Jeongbo Yowon (정보요원) - Intelligence Operative
  COUNTER_INTELLIGENCE = "counter_intelligence", // jeongbo_counter_intelligence - Defensive counter
  INTELLIGENCE_STRIKE = "intelligence_strike", // jeongbo_intelligence_strike - Calculated attack
  PSYCHOLOGICAL_WARFARE = "psychological_warfare", // jeongbo_psychological_warfare - Mind attack
  TACTICAL_STRIKE = "tactical_strike", // jeongbo_tactical_strike - Strategic hit

  // Jojik Pokryeokbae (조직폭력배) - Organized Crime
  BRUTAL_TAKEDOWN = "brutal_takedown", // jojik_brutal_takedown - Ruthless takedown
  IMPROVISED_WEAPON = "improvised_weapon", // jojik_improvised_weapon - Street fighting
  RUTHLESS_ASSAULT = "ruthless_assault", // jojik_ruthless_assault - Savage attack
  STREET_BRAWL = "street_brawl", // jojik_street_brawl - Dirty fighting

  // Movement (이동)
  STEP_FORWARD = "step_forward",
  STEP_BACK = "step_back",
  SIDESTEP = "sidestep",
  PIVOT = "pivot",
  DUCK = "duck",
  LEAN = "lean",
  WALK = "walk",
  IDLE_STANCE = "idle_stance",
  FORWARD_DASH = "forward_dash",
  BACKWARD_RETREAT = "backward_retreat",
  SIDE_STEP = "side_step",
  RAPID_FOOTWORK = "rapid_footwork",

  // Recovery (복귀)
  RECOVERY = "recovery",

  // Idle/Stance
  IDLE = "idle",
  STANCE = "stance",
}

// ═══════════════════════════════════════════════════════════════════════════
// STANCE WIDTH CALCULATION HELPERS (발너비 계산 헬퍼)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate lateral stance width in world units (meters)
 *
 * Converts stance width from shoulder width multipliers to actual
 * world-space distance for foot positioning in 3D space.
 *
 * Formula: stanceWidth (m) = shoulderWidth (cm) * multiplier / 100
 *
 * Example:
 * - shoulderWidth: 46 cm (Musa archetype)
 * - Jin Thunder stance: 2.0x shoulder width
 * - Result: 46 * 2.0 / 100 = 0.92m lateral distance between feet
 *
 * @param stanceWidthMultiplier - Multiplier from KOREAN_STANCE_BIOMECHANICS (e.g., 1.5 for Jin)
 * @param shoulderWidth - Fighter's shoulder width in centimeters (from physical attributes)
 * @returns Stance width in meters for 3D world positioning
 *
 * @korean 자세너비계산
 */
export function calculateStanceWidth(
  stanceWidthMultiplier: number,
  shoulderWidth: number,
): number {
  // Convert cm to meters: (shoulderWidth_cm * multiplier) / 100
  return (shoulderWidth * stanceWidthMultiplier) / 100;
}

/**
 * Calculate foot X positions for left and right feet based on stance width
 *
 * Returns X-axis offsets for positioning FOOT_L and FOOT_R bones.
 * Assumes center point (pelvis) is at X=0.
 *
 * @param stanceWidthMultiplier - Multiplier from KOREAN_STANCE_BIOMECHANICS
 * @param shoulderWidth - Fighter's shoulder width in centimeters
 * @returns Object with leftFootX (negative) and rightFootX (positive) positions
 *
 * @example
 * // Jin Thunder stance (2.0x) for Musa (46cm shoulders)
 * const footPositions = calculateFootPositions(2.0, 46);
 * // Returns: { leftFootX: -0.46, rightFootX: 0.46 }
 *
 * @korean 발위치계산
 */
export function calculateFootPositions(
  stanceWidthMultiplier: number,
  shoulderWidth: number,
): { readonly leftFootX: number; readonly rightFootX: number } {
  const totalWidth = calculateStanceWidth(stanceWidthMultiplier, shoulderWidth);
  const halfWidth = totalWidth / 2;

  return {
    leftFootX: -halfWidth, // Left foot is negative X
    rightFootX: halfWidth, // Right foot is positive X
  };
}
