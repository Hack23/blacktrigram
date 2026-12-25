/**
 * Enhanced Player3D component with stance transition animations
 *
 * Shared combat and training renderer with stance change visual effects:
 * - StanceSymbol3D for floating trigram symbol
 * - StanceTransitionEffect for smooth transitions
 *
 * This wrapper can be used to enhance SkeletalPlayer3D with automatic
 * stance change detection and visual effects.
 *
 * @module components/three/Player3DWithTransitions
 * @category 3D Components
 * @korean 자세전환플레이어3D
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAudio } from "../../../../audio/AudioProvider";
import { TrigramStance } from "../../../../types/common";
import type { Player3DUnifiedProps } from "../../../../types/player-visual";
import StanceSymbol3D from "../effects/StanceSymbol3D";
import StanceTransitionEffect from "../effects/StanceTransitionEffect";
import { SkeletalPlayer3D } from "./SkeletalPlayer3D";

/**
 * Props for Player3DWithTransitions component
 */
export interface Player3DWithTransitionsProps extends Player3DUnifiedProps {
  /** Specific attack animation name (for attack state) */
  readonly attackAnimation?: string;
  /** Enable stance transition effects (default: true) */
  readonly enableTransitionEffects?: boolean;
  /** Enable floating stance symbol (default: true) */
  readonly enableStanceSymbol?: boolean;
  /** Enable stance change audio (default: true) */
  readonly enableStanceAudio?: boolean;
  /** Seconds (default: 0.5). Non-positive or non-finite durations skip the ring. */
  readonly transitionDuration?: number;
  /** Callback when stance transition starts */
  readonly onStanceTransitionStart?: (
    fromStance: TrigramStance,
    toStance: TrigramStance
  ) => void;
  /** Completes immediately without effects. Superseded transitions are cancelled. */
  readonly onStanceTransitionComplete?: (stance: TrigramStance) => void;
  /**
   * Overlays forwarded into SkeletalPlayer3D (rendered inside the fighter
   * transform with access to the live rig via SkeletalRigContext).
   */
  readonly children?: React.ReactNode;
}

/**
 * Audio asset IDs for stance transitions
 */
const AUDIO_ASSETS = {
  STANCE_CHANGE: "stance_change",
} as const;

/**
 * Player3DWithTransitions Component
 *
 * Enhanced player component with automatic stance change detection and visual effects.
 * Wraps SkeletalPlayer3D and adds:
 * - Floating trigram symbol
 * - Smooth transition effects
 * - Audio synchronization
 *
 * Performance optimized:
 * - Effects can be individually disabled for mobile
 * - Uses stance change detection to minimize updates
 * - Reuses components efficiently
 *
 * @example
 * ```tsx
 * <Player3DWithTransitions
 *   playerId="player1"
 *   archetype={PlayerArchetype.MUSA}
 *   stance={currentStance}
 *   position={[0, 0, 0]}
 *   rotation={0}
 *   health={85}
 *   maxHealth={100}
 *   stamina={60}
 *   ki={40}
 *   pain={20}
 *   balance="READY"
 *   consciousness={100}
 *   bloodLoss={0}
 *   currentAnimation="idle"
 *   isMobile={false}
 *   enableTransitionEffects={true}
 *   enableStanceSymbol={true}
 *   onStanceTransitionComplete={(stance) => console.log('Transitioned to:', stance)}
 * />
 * ```
 */
export const Player3DWithTransitions: React.FC<
  Player3DWithTransitionsProps
> = ({
  stance,
  ki,
  isMobile = false,
  attackAnimation,
  enableTransitionEffects = true,
  enableStanceSymbol = true,
  enableStanceAudio = true,
  transitionDuration = 0.5,
  onStanceTransitionStart,
  onStanceTransitionComplete,
  children,
  ...playerProps
}) => {
  const audio = useAudio();
  const { playerId, position, scale = 1 } = playerProps;
  const previous = useRef({ playerId, stance });
  const [transition, setTransition] = useState<{
    readonly from: TrigramStance;
    readonly target: typeof previous.current;
  } | null>(null);
  const animate = enableTransitionEffects && Number.isFinite(transitionDuration) && transitionDuration > 0;

  const handleTransitionComplete = useCallback(() => {
    if (previous.current !== transition?.target) return;
    // Invalidate this completion before notifying the parent, even within one frame.
    previous.current = { ...transition.target };
    setTransition(null);
    onStanceTransitionComplete?.(transition.target.stance);
  }, [transition, onStanceTransitionComplete]);

  useEffect(() => {
    const last = previous.current;
    if (last.playerId !== playerId) {
      previous.current = { playerId, stance };
      setTransition(null);
      return;
    }
    if (last.stance === stance) {
      if (!animate) handleTransitionComplete();
      return;
    }

    const target = { playerId, stance };
    previous.current = target;
    onStanceTransitionStart?.(last.stance, stance);
    if (enableStanceAudio) audio.playSFX(AUDIO_ASSETS.STANCE_CHANGE);
    setTransition(animate ? { from: last.stance, target } : null);
    if (!animate) onStanceTransitionComplete?.(stance);
  }, [playerId, stance, animate, audio, enableStanceAudio, onStanceTransitionStart,
    onStanceTransitionComplete, handleTransitionComplete]);

  return (
    <group name="player3d-with-transitions">
      {/* Base player model */}
      <SkeletalPlayer3D
        stance={stance}
        ki={ki}
        isMobile={isMobile}
        attackAnimation={attackAnimation}
        {...playerProps}
      >
        {children}
      </SkeletalPlayer3D>

      <group position={position} scale={scale}>
        {enableStanceSymbol && (
          <StanceSymbol3D
            stance={stance}
            heightOffset={2.5}
            animated={true}
            scale={isMobile ? 0.8 : 1.0}
            showName={!isMobile}
          />
        )}
        {animate && transition?.target.playerId === playerId && transition.target.stance === stance && (
          <StanceTransitionEffect
            key={stance}
            fromStance={transition.from}
            toStance={stance}
            onTransitionComplete={handleTransitionComplete}
            duration={transitionDuration}
            showNameOverlay={!isMobile}
          />
        )}
      </group>
    </group>
  );
};

export default Player3DWithTransitions;
