/**
 * ActionFeedback - Combat action feedback display component
 *
 * Displays action indicators like "Perfect!", "Critical!", "Blocked", "Dodged",
 * and technique names with Korean-English bilingual text.
 *
 * Uses Html overlay from @react-three/drei for rendering within 3D scenes.
 *
 * @module components/shared/three/effects/ActionFeedback
 * @category Shared Effects
 * @korean 액션피드백
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useMemo, useRef, useState } from "react";
import {
  ActionFeedback as ActionFeedbackData,
  ActionFeedbackType,
} from "../../../../hooks/useActionFeedback";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";
import { DEFAULT_PHYSICS_ARENA_BOUNDS, type PhysicsArenaBounds } from "../../../../types/PhysicsTypes";
import { hexColorToCSS, hexToRgbaString } from "../../../../utils/colorUtils";

/** Fade in completes at 20% of total duration */
const FADE_IN_THRESHOLD = 0.2;
/** Fade out begins at 80% of total duration */
const FADE_OUT_THRESHOLD = 0.8;

/**
 * Animation progress in [0, 1] for an elapsed/duration pair.
 *
 * A non-positive or non-finite duration is treated as complete: the raw
 * division went negative for negative durations, leaving opacity > 1 and
 * the animation never finishing. Negative elapsed (clock skew) clamps to 0.
 */
export const computeFeedbackProgress = (
  elapsed: number,
  duration: number,
): number => {
  if (!Number.isFinite(duration) || duration <= 0) return 1;
  if (!Number.isFinite(elapsed)) return 1;
  if (elapsed <= 0) return 0;
  return Math.min(1, elapsed / duration);
};

/**
 * Opacity/scale for TechniqueName at a given progress: fade in over the
 * first 20%, hold until 80%, then fade out while scaling up slightly.
 */
export const getTechniqueAnimationState = (
  progress: number,
): { opacity: number; scale: number } => {
  const clamped = Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : 1;
  if (clamped < FADE_IN_THRESHOLD) {
    const fadeInProgress = clamped / FADE_IN_THRESHOLD;
    return { opacity: fadeInProgress, scale: 0.5 + fadeInProgress * 0.5 };
  }
  if (clamped < FADE_OUT_THRESHOLD) {
    return { opacity: 1, scale: 1 };
  }
  const fadeOutProgress =
    (clamped - FADE_OUT_THRESHOLD) / (1 - FADE_OUT_THRESHOLD);
  return { opacity: 1 - fadeOutProgress, scale: 1 + fadeOutProgress * 0.2 };
};

/**
 * Props for the ActionFeedback component
 */
export interface ActionFeedbackProps {
  /** Array of action feedbacks to display */
  readonly feedbacks: readonly ActionFeedbackData[];
  /** Whether to use mobile-optimized sizing */
  readonly isMobile?: boolean;
  /** Arena bounds for 3D positioning (physics-first with meter dimensions) */
  readonly arenaBounds?: PhysicsArenaBounds;
  /** Duration of animation in ms (default: 1200) */
  readonly animationDuration?: number;
}

/**
 * Props for technique name display
 */
export interface TechniqueNameProps {
  /** Korean technique name */
  readonly korean: string;
  /** English technique name */
  readonly english: string;
  /** Whether to use mobile-optimized sizing */
  readonly isMobile?: boolean;
  /** Animation duration in ms */
  readonly duration?: number;
  /** Callback when animation completes */
  readonly onComplete?: () => void;
}

/**
 * Get color based on feedback type
 */
export function getFeedbackColor(type: ActionFeedbackType): string {
  switch (type) {
    case "perfect":
      return hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD);
    case "critical":
      return hexColorToCSS(KOREAN_COLORS.ACCENT_RED);
    case "blocked":
      return hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN);
    case "dodged":
      return hexColorToCSS(KOREAN_COLORS.ACCENT_GREEN);
    case "technique":
      return hexColorToCSS(KOREAN_COLORS.SECONDARY_MAGENTA);
    case "combo_milestone":
      return hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD);
    default:
      return hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY);
  }
}

/**
 * Get glow color based on feedback type
 */
export function getGlowColor(type: ActionFeedbackType): string {
  switch (type) {
    case "perfect":
      return hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.8);
    case "critical":
      return hexToRgbaString(KOREAN_COLORS.ACCENT_RED, 0.8);
    case "blocked":
      return hexToRgbaString(KOREAN_COLORS.ACCENT_CYAN, 0.6);
    case "dodged":
      return hexToRgbaString(KOREAN_COLORS.ACCENT_GREEN, 0.6);
    case "technique":
      return hexToRgbaString(KOREAN_COLORS.SECONDARY_MAGENTA, 0.8);
    case "combo_milestone":
      return hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.8);
    default:
      return hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, 0.4);
  }
}

/**
 * Individual action feedback display
 */
interface SingleFeedbackProps {
  readonly feedback: ActionFeedbackData;
  readonly isMobile: boolean;
  readonly arenaBounds: PhysicsArenaBounds;
  readonly animationDuration: number;
}

const SingleFeedback: React.FC<SingleFeedbackProps> = ({
  feedback,
  isMobile,
  arenaBounds,
  animationDuration,
}) => {
  const [progress, setProgress] = useState(0);
  const startTimeRef = useRef(feedback.timestamp);
  const completedRef = useRef(false);

  const halfWidth = arenaBounds.worldWidthMeters / 2;
  const halfDepth = arenaBounds.worldDepthMeters / 2;
  
  const clampedX = Math.min(halfWidth, Math.max(-halfWidth, feedback.position.x));
  const clampedZ = Math.min(halfDepth, Math.max(-halfDepth, feedback.position.y));
  
  const x = clampedX; // Meter position X
  const y = 2.5 + progress * 1.5; // Float upward
  const z = clampedZ; // Meter position Z (depth)
  const position3D: [number, number, number] = [x, y, z];

  useFrame(() => {
    if (completedRef.current) return;
    const newProgress = computeFeedbackProgress(
      Date.now() - startTimeRef.current,
      animationDuration,
    );
    if (newProgress >= 1) completedRef.current = true;
    setProgress(newProgress);
  });

  if (progress >= 1) return null;

  const opacity = 1 - progress;
  const scale = 1 + (progress < 0.2 ? progress * 2 : (1 - progress) * 0.5);
  const fontSize = isMobile ? 18 : 24;
  const color = getFeedbackColor(feedback.type);
  const glowColor = getGlowColor(feedback.type);

  return (
    <Html
      position={position3D}
      center
      distanceFactor={10}
      style={{ pointerEvents: "none" }}
    >
      <div
        data-testid={`action-feedback-${feedback.id}`}
        style={{
          fontSize: `${fontSize}px`,
          fontWeight: "bold",
          fontFamily: FONT_FAMILY.KOREAN,
          color,
          opacity,
          transform: `scale(${scale})`,
          textShadow: `
            0 0 10px ${glowColor},
            0 0 20px ${glowColor},
            2px 2px 4px rgba(0, 0, 0, 0.9)
          `,
          whiteSpace: "nowrap",
          userSelect: "none",
          textAlign: "center",
        }}
      >
        {feedback.textKorean} | {feedback.text}
      </div>
    </Html>
  );
};

/**
 * ActionFeedback Component
 *
 * Renders multiple action feedback indicators in the 3D scene.
 * Each indicator floats upward and fades out over time.
 *
 * @example
 * ```tsx
 * <ActionFeedback
 *   feedbacks={actionFeedbacks}
 *   isMobile={isMobile}
 *   arenaBounds={arenaBounds}
 * />
 * ```
 */
export const ActionFeedback: React.FC<ActionFeedbackProps> = ({
  feedbacks,
  isMobile = false,
  arenaBounds = DEFAULT_PHYSICS_ARENA_BOUNDS,
  animationDuration = 1200,
}) => {
  const visibleFeedbacks = useMemo(() => [...feedbacks], [feedbacks]);

  return (
    <group data-testid="action-feedback-container">
      {visibleFeedbacks.map((feedback) => (
        <SingleFeedback
          key={feedback.id}
          feedback={feedback}
          isMobile={isMobile}
          arenaBounds={arenaBounds}
          animationDuration={animationDuration}
        />
      ))}
    </group>
  );
};

/**
 * TechniqueName Component
 *
 * Displays the current technique name in Korean and English.
 * Appears at the center of the screen with a dramatic animation.
 *
 * @example
 * ```tsx
 * <TechniqueName
 *   korean="천둥벽력"
 *   english="Thunder Strike"
 *   isMobile={isMobile}
 *   duration={2000}
 * />
 * ```
 */
export const TechniqueName: React.FC<TechniqueNameProps> = ({
  korean,
  english,
  isMobile = false,
  duration = 2000,
  onComplete,
}) => {
  const [opacity, setOpacity] = useState(0);
  const [scale, setScale] = useState(0.5);
  // Lazy initializer: calling Date.now() directly in useRef(...) would run
  // an impure call during render (react-hooks/purity).
  const [startTime] = useState(() => Date.now());
  const startTimeRef = useRef(startTime);
  const completedRef = useRef(false);

  useFrame(() => {
    if (completedRef.current) return;

    const progress = computeFeedbackProgress(
      Date.now() - startTimeRef.current,
      duration,
    );
    const animationState = getTechniqueAnimationState(progress);
    setOpacity(animationState.opacity);
    setScale(animationState.scale);

    if (progress >= 1) {
      // Fire exactly once: previously onComplete ran on every frame after
      // completion, spamming parent callbacks/setState at 60fps until the
      // parent happened to unmount this component.
      completedRef.current = true;
      onComplete?.();
    }
  });

  const position3D: [number, number, number] = [0, 3.5, 0];

  const mainFontSize = isMobile ? 28 : 42;
  const subFontSize = isMobile ? 16 : 24;
  const color = hexColorToCSS(KOREAN_COLORS.SECONDARY_MAGENTA);
  const glowColor = hexToRgbaString(KOREAN_COLORS.SECONDARY_MAGENTA, 0.8);

  return (
    <Html
      position={position3D}
      center
      distanceFactor={10}
      style={{ pointerEvents: "none" }}
    >
      <div
        data-testid="technique-name"
        style={{
          textAlign: "center",
          opacity,
          transform: `scale(${scale})`,
          transition: "transform 0.1s ease-out",
        }}
      >
        {/* Korean name */}
        <div
          style={{
            fontSize: `${mainFontSize}px`,
            fontWeight: "bold",
            fontFamily: FONT_FAMILY.KOREAN,
            color,
            textShadow: `
              0 0 15px ${glowColor},
              0 0 30px ${glowColor},
              3px 3px 6px rgba(0, 0, 0, 0.9)
            `,
            letterSpacing: "4px",
          }}
        >
          {korean}
        </div>

        {/* Divider */}
        <div
          style={{
            width: "60px",
            height: "2px",
            background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
            margin: "8px auto",
          }}
        />

        {/* English name */}
        <div
          style={{
            fontSize: `${subFontSize}px`,
            fontWeight: "bold",
            fontFamily: FONT_FAMILY.KOREAN,
            color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY),
            textShadow: "2px 2px 4px rgba(0, 0, 0, 0.8)",
            letterSpacing: "2px",
            textTransform: "uppercase",
          }}
        >
          {english}
        </div>
      </div>
    </Html>
  );
};

export default ActionFeedback;
