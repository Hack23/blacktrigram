/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * DamageNumber3D - Floating damage number effect in 3D space
 *
 * Shows damage numbers that float up and fade out
 *
 * NOTE (integration): the combat screen renders damage numbers via the
 * shared `DamageNumbers` component and training via HitFeedbackEffect3D;
 * this component is retained as public library surface (components barrel
 * / npm `./components` export) and is fully unit-tested.
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useRef, useMemo } from "react";
import { FONT_FAMILY } from "../../../../types/constants";
import { applyHtmlOverlayStyles } from "../../../../utils/htmlOverlayHelpers";

/**
 * Props for DamageNumber3D component
 */
export interface DamageNumber3DProps {
  /** Initial 3D position */
  readonly position: [number, number, number];
  /** Damage value to display */
  readonly damage: number;
  /** Type of hit (affects color) */
  readonly type: "normal" | "perfect" | "critical";
  /** Callback when animation completes */
  readonly onComplete: () => void;
  /** Animation duration in seconds */
  readonly duration?: number;
}

export type DamageNumberType = DamageNumber3DProps["type"];

/** Visual style per hit type. */
export const getDamageNumberStyle = (
  type: DamageNumberType,
): { color: string; fontSize: string; scale: number } => {
  switch (type) {
    case "critical":
      return { color: "#ff0000", fontSize: "32px", scale: 1.2 };
    case "perfect":
      return { color: "#ffd700", fontSize: "28px", scale: 1 };
    default:
      return { color: "#ffffff", fontSize: "24px", scale: 1 };
  }
};

/** Fallback animation duration used for invalid duration props. */
export const DEFAULT_DAMAGE_NUMBER_DURATION = 1.5;

/** Sanitize the animation duration: non-finite/non-positive → default. */
export const sanitizeDamageDuration = (duration?: number): number =>
  duration !== undefined && Number.isFinite(duration) && duration > 0
    ? duration
    : DEFAULT_DAMAGE_NUMBER_DURATION;

/**
 * Compute animation state for a given elapsed time.
 * Progress is clamped to [0, 1]; invalid durations fall back to the default
 * (previously duration=0 completed on the first frame).
 */
export const computeDamageAnimation = (
  elapsedSeconds: number,
  duration?: number,
): { progress: number; yOffsetPx: number; opacity: number; completed: boolean } => {
  const safeDuration = sanitizeDamageDuration(duration);
  const safeElapsed =
    Number.isFinite(elapsedSeconds) && elapsedSeconds > 0 ? elapsedSeconds : 0;
  const progress = Math.min(safeElapsed / safeDuration, 1);
  return {
    progress,
    yOffsetPx: 1.5 * progress * 30,
    opacity: 1 - progress,
    completed: progress >= 1,
  };
};

/**
 * DamageNumber3D Component
 * Displays floating damage numbers in 3D space
 */
export const DamageNumber3D: React.FC<DamageNumber3DProps> = ({
  position,
  damage,
  type,
  onComplete,
  duration = 1.5,
}) => {
  const startTimeRef = useRef<number | null>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);

  const { color, fontSize, scale } = getDamageNumberStyle(type);
  const safeDuration = sanitizeDamageDuration(duration);

  const overlayStyle = useMemo(() => {
    return applyHtmlOverlayStyles("effects", false, 10, true, false);
  }, []);

  useFrame(() => {
    startTimeRef.current ??= performance.now();

    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const { yOffsetPx, opacity, completed } = computeDamageAnimation(
      elapsed,
      safeDuration,
    );

    if (completed && !completedRef.current) {
      completedRef.current = true;
      onComplete();
      return;
    }

    if (completedRef.current) return; // Stop processing after completion

    if (divRef.current) {
      // Preserve the per-type scale (critical pop) — previously the first
      // frame's transform assignment wiped the scale(1.2) entirely.
      divRef.current.style.transform = `translateY(-${yOffsetPx}px) scale(${scale})`;
      divRef.current.style.opacity = String(opacity);
    }
  });

  return (
    <Html
      position={position}
      center={overlayStyle.center}
      distanceFactor={overlayStyle.distanceFactor}
      style={{
        pointerEvents: overlayStyle.pointerEvents,
        transition: "none",
      }}
    >
      <div
        ref={divRef}
        data-testid="damage-number-3d"
        style={{
          fontSize,
          fontWeight: "bold",
          color,
          fontFamily: FONT_FAMILY.KOREAN,
          textShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
          opacity: 1,
          transform: `scale(${scale})`,
          zIndex: overlayStyle.zIndex,
        }}
      >
        -{Number.isFinite(damage) ? Math.round(damage) : 0}
      </div>
    </Html>
  );
};

export default DamageNumber3D;
