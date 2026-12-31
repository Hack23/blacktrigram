/**
 * GestureRecognizerPure Component - Pure DOM version (no Three.js/drei dependency)
 *
 * Visual overlay for gesture detection feedback
 * Displays swipe trails and multi-touch indicators
 *
 * This is a pure DOM version that renders OUTSIDE the Three.js Canvas.
 * It does NOT use Html from @react-three/drei, making it compatible with
 * rendering outside Canvas contexts.
 *
 * @module components/mobile/GestureRecognizerPure
 * @category Mobile Controls
 * @korean 제스처 인식기 (순수 DOM)
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { KOREAN_COLORS } from "@/types/constants";
import {
  GestureEvent,
  useTouchControls,
} from "../../../hooks/useTouchControls";
import { getColorRGB } from "../../../utils/colorHelpers";
import { Z_INDEX } from "../../../types/LayoutTypes";

/**
 * Props for GestureRecognizerPure component
 */
export interface GestureRecognizerPureProps {
  /** Callback when gesture is detected */
  readonly onGesture: (gesture: GestureEvent) => void;
  /** Whether gesture recognition is enabled */
  readonly enabled?: boolean;
  /** Whether to show visual feedback */
  readonly showFeedback?: boolean;
  /** Minimum swipe distance in pixels (default: 50) */
  readonly minSwipeDistance?: number;
  /** Show the persistent gesture hint panel. Feedback still works when false. */
  readonly showInstructions?: boolean;
  /** Use the HUD stacking context instead of the legacy floating-overlay level. */
  readonly embedded?: boolean;
}

/**
 * Visual feedback state for gestures
 */
interface GestureFeedback {
  readonly id: number;
  readonly type: string;
  readonly timestamp: number;
  readonly x: number;
  readonly y: number;
  readonly age?: number; // Cached age to avoid impure function calls during render
}

/**
 * GestureRecognizerPure Component
 *
 * Pure DOM gesture detection and visual feedback for mobile controls
 * Features:
 * - Swipe detection (4 directions)
 * - Two-finger tap detection
 * - Visual trail feedback
 * - Gesture type indicators
 * - Auto-fading feedback
 *
 * Gesture Mappings:
 * - Swipe Right: Advance toward opponent
 * - Swipe Left: Retreat from opponent
 * - Swipe Up: High attack mode
 * - Swipe Down: Low attack mode
 * - Two-Finger Tap: Vital point targeting mode
 *
 * @example
 * ```tsx
 * <GestureRecognizerPure
 *   onGesture={(gesture) => {
 *     console.log('Detected:', gesture.type);
 *     handleGesture(gesture);
 *   }}
 *   enabled={!isPaused}
 *   showFeedback={true}
 * />
 * ```
 *
 * @korean 제스처인식기순수
 */
export const GestureRecognizerPure: React.FC<GestureRecognizerPureProps> = ({
  onGesture,
  enabled = true,
  showFeedback = true,
  minSwipeDistance = 50,
  showInstructions = true,
  embedded = false,
}) => {
  const [feedbacks, setFeedbacks] = useState<GestureFeedback[]>([]);
  // Ref, not state: gesture bursts within one render tick previously
  // reused the same id (duplicate React keys) because the state update
  // had not landed yet when the next gesture arrived.
  const nextIdRef = useRef(0);

  /**
   * Handle detected gesture
   */
  const handleGesture = useCallback(
    (gesture: GestureEvent) => {
      onGesture(gesture);

      if (
        showFeedback &&
        gesture.endX !== undefined &&
        gesture.endY !== undefined
      ) {
        const feedback: GestureFeedback = {
          id: nextIdRef.current,
          type: gesture.type,
          timestamp: Date.now(),
          x: gesture.endX,
          y: gesture.endY,
        };
        nextIdRef.current += 1;

        setFeedbacks((prev) => [...prev.slice(-7), feedback]);
      }
    },
    [onGesture, showFeedback],
  );

  /**
   * Use touch controls hook for gesture detection
   */
  useTouchControls({
    onGesture: handleGesture,
    enabled,
    minSwipeDistance,
  });

  /**
   * Clean up old feedback indicators and update ages
   */
  // The ageing interval only runs while feedback is on screen. Previously
  // it ran for the whole session, re-rendering this (full-HUD) subtree
  // 10×/s forever, even with no gestures.
  useEffect(() => {
    if (!showFeedback || feedbacks.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setFeedbacks((prev) => {
        const alive = prev.filter((fb) => now - fb.timestamp < 1000);
        return alive.length === prev.length
          ? prev.map((fb) => ({ ...fb, age: now - fb.timestamp }))
          : alive.map((fb) => ({ ...fb, age: now - fb.timestamp }));
      });
    }, 100);

    return () => clearInterval(interval);
  }, [showFeedback, feedbacks.length]);

  if (!showFeedback) {
    return null;
  }

  const primaryColor = getColorRGB(KOREAN_COLORS.PRIMARY_CYAN);
  const goldColor = getColorRGB(KOREAN_COLORS.ACCENT_GOLD);

  /**
   * Get display info for gesture type
   */
  const getGestureDisplay = (
    type: string,
  ): { korean: string; english: string; icon: string } => {
    const displays: Record<
      string,
      { korean: string; english: string; icon: string }
    > = {
      "swipe-right": { korean: "전진", english: "Advance", icon: "→" },
      "swipe-left": { korean: "후퇴", english: "Retreat", icon: "←" },
      "swipe-up": { korean: "상단", english: "High", icon: "↑" },
      "swipe-down": { korean: "하단", english: "Low", icon: "↓" },
      "two-finger-tap": { korean: "급소", english: "Vital Point", icon: "🎯" },
      tap: { korean: "터치", english: "Tap", icon: "👆" },
    };
    return (
      displays[type] ?? { korean: "제스처", english: "Gesture", icon: "✋" }
    );
  };

  return (
    <div
      style={{
        position: "absolute", // Changed from fixed to position relative to container
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: embedded ? Z_INDEX.MOBILE_CONTROLS : 1000,
      }}
      data-testid="gesture-recognizer-pure"
    >
      {/* Gesture feedback indicators */}
      {feedbacks.map((feedback) => {
        const age = feedback.age ?? 0;
        const opacity = Math.max(0, 1 - age / 1000);
        const scale = 1 + age / 500;
        const display = getGestureDisplay(feedback.type);

        return (
          <div
            key={feedback.id}
            style={{
              position: "absolute",
              left: `${feedback.x}px`,
              top: `${feedback.y}px`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity,
              transition: "all 0.1s ease-out",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
            }}
            data-testid={`gesture-feedback-pure-${feedback.id}`}
          >
            {/* Icon */}
            <div
              style={{
                fontSize: "32px",
                color: `rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, ${opacity})`,
                textShadow: `0 0 10px rgba(${goldColor.r}, ${goldColor.g}, ${goldColor.b}, ${opacity * 0.8})`,
              }}
            >
              {display.icon}
            </div>

            {/* Label */}
            <div
              style={{
                background: `rgba(0, 0, 0, ${opacity * 0.8})`,
                border: `2px solid rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, ${opacity})`,
                borderRadius: "8px",
                padding: "4px 8px",
                fontSize: "12px",
                fontWeight: "bold",
                color: `rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, ${opacity})`,
                textAlign: "center",
                whiteSpace: "nowrap",
                textShadow: "0 1px 3px rgba(0, 0, 0, 0.8)",
              }}
            >
              {display.korean} | {display.english}
            </div>
          </div>
        );
      })}

      {/* Gesture instructions overlay (optional) */}
      {enabled && showInstructions && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "rgba(0, 0, 0, 0.7)",
            border: `2px solid rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.6)`,
            borderRadius: "8px",
            padding: "8px 12px",
            fontSize: "10px",
            color: `rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.9)`,
            maxWidth: "150px",
            opacity: 0.7,
          }}
          data-testid="gesture-instructions-pure"
        >
          <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
            제스처 | Gestures
          </div>
          <div>← → 이동 | Move</div>
          <div>↑ ↓ 공격 | Attack</div>
          <div>🤞 급소 | Vital</div>
        </div>
      )}
    </div>
  );
};
