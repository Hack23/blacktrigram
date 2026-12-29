/**
 * Advanced Joint Movement System for Korean Martial Arts
 * 
 * Extends the base skeletal animation system with specialized joint movements
 * for authentic martial arts technique execution:
 * - Hip rotation for kicks (고관절 회전)
 * - Shoulder elevation/depression (어깨 들어올림)
 * - Ankle articulation (발목 관절)
 * - Wrist snap mechanics (손목 스냅)
 * - Knee drive positioning (무릎 밀어올림)
 * - Spinal flexion/extension (척추 굽힘)
 * 
 * @module systems/animation/AdvancedJointMovements
 * @category Animation System
 * @korean 고급관절동작시스템
 */

/**
 * Kick height levels for hip rotation scaling
 * 
 * Korean terminology:
 * - 0: 하단 (Hadan) - Low section
 * - 1: 중단 (Jungdan) - Middle section
 * - 2: 상단 (Sangdan) - High section
 * 
 * @korean 차기높이
 */
export type KickHeight = 0 | 1 | 2;

