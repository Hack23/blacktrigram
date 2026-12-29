/**
 * Animation Type Categories
 * 애니메이션 타입 분류
 *
 * Represents CATEGORIES of animations, not unique instances.
 * Multiple techniques can share the same AnimationType.
 * Each technique has a unique AnimationId for 1-1 mapping.
 *
 * PROPER ARCHITECTURE:
 * - AnimationType: Category (shared) - "What kind of animation?"
 * - AnimationId: Unique ID (1-1 with TechniqueId) - "Which specific animation?"
 *
 * @module systems/animation/AnimationCategory
 * @korean 애니메이션분류
 */

/**
 * Animation Type Categories
 * 
 * These represent broad categories of animations that can be
 * shared across multiple techniques. The animation system uses
 * these for categorization, fallbacks, and animation blending.
 */
export enum AnimationCategory {
  // ═══ STRIKING (타격) ═══
  /** Straight punches - jabs, crosses, straights */
  PUNCH = "punch",
  
  /** General strikes - palm, nerve, pressure point strikes */
  STRIKE = "strike",

  // ═══ KICKING (발차기) ═══
  /** General kicks - consolidated category for all kick types */
  KICK = "kick",
  
  /** Jumping/flying kicks - aerial kicks */
  JUMPING_KICK = "jumping_kick",

  // ═══ ELBOW/KNEE (팔꿈치/무릎) ═══
  /** Elbow strikes */
  ELBOW_STRIKE = "elbow_strike",
  
  /** Knee strikes */
  KNEE_STRIKE = "knee_strike",

  // ═══ GRAPPLING (잡기) ═══
  /** Throwing techniques - hip throws, shoulder throws */
  THROW = "throw",
  
  /** Joint locks - arm bars, wrist locks, shoulder locks */
  JOINT_LOCK = "joint_lock",
  
  /** Takedowns - single/double leg, body locks */
  TAKEDOWN = "takedown",
  
  /** Sweeps - leg sweeps, ankle picks */
  SWEEP = "sweep",
  
  /** General grappling control */
  GRAPPLE = "grapple",

  // ═══ DEFENSIVE (방어) ═══
  /** Defensive techniques - blocks, parries, guards */
  DEFENSIVE = "defensive",
  
  /** Counter techniques - defensive counters */
  COUNTER = "counter",

  // ═══ MOVEMENT (이동) ═══
  /** Footwork and repositioning */
  FOOTWORK = "footwork",

  // ═══ STANCE (자세) ═══
  /** Idle/ready stance */
  STANCE = "stance",
}

