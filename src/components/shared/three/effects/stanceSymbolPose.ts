/**
 * Floating trigram symbol motion.
 *
 * A pure function of the frame clock, kept out of the component so the rotation
 * and bob can be asserted without a React Three Fiber tree.
 *
 * @module components/shared/three/effects/stanceSymbolPose
 * @korean 자세기호동작
 */

/** Rotation speed (rad/s), bob amplitude (m) and bob frequency (rad/s). */
const ANIMATION_CONSTANTS = {
  ROTATION_SPEED: 0.5,
  BOB_AMPLITUDE: 0.1,
  BOB_FREQUENCY: 2,
} as const;

/**
 * Rotation and height of the symbol at a given clock time.
 *
 * A plain function of time: the symbol turns at half a radian per second and
 * bobs a decimetre around the height it was given, on a period of π seconds.
 * The stylesheet pulse over the symbol is independent of this, so the two do
 * not have to be kept in step.
 *
 * @korean 자세기호자세
 */
export function stanceSymbolPose(
  elapsed: number,
  heightOffset: number,
): { readonly rotationY: number; readonly y: number } {
  return {
    rotationY: elapsed * ANIMATION_CONSTANTS.ROTATION_SPEED,
    y:
      heightOffset +
      Math.sin(elapsed * ANIMATION_CONSTANTS.BOB_FREQUENCY) *
        ANIMATION_CONSTANTS.BOB_AMPLITUDE,
  };
}
