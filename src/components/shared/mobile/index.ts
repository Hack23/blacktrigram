/**
 * Mobile Touch Controls
 *
 * The pure-DOM control surface used by the combat and training screens.
 * Only components and types actually consumed by those screens are
 * exported here; the building blocks (`dpadDirection`, `useSlidingPad`,
 * `usePressControls`) are imported by path from within the folder.
 * (Former drei `<Html>` variants and the unused haptic/performance/
 * touch-optimizer library modules were deleted as dead code — see
 * `MOBILE_UX_REVIEW.md`.)
 *
 * @module components/mobile
 * @category Mobile Controls
 * @korean 모바일 컨트롤
 */

export {
  MobileActionButtons,
  MobileControlsOverlay,
  MobileMovementPad,
} from "./MobileControlsPure";
export type {
  MobileActionButtonsProps,
  MobileClusterLayoutProps,
  MobileControlVariant,
  MobileControlsOverlayProps,
  MobileMovementPadProps,
} from "./MobileControlsPure";

export { StanceWheelPure } from "./StanceWheelPure";
export type { StanceWheelPureProps } from "./StanceWheelPure";

export { GestureRecognizerPure } from "./GestureRecognizerPure";
export type { GestureRecognizerPureProps } from "./GestureRecognizerPure";

export type { Direction, DPadEventType } from "./dpadDirection";
export type { ButtonEventType } from "./usePressControls";
