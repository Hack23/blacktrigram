/**
 * CombatScreen3D - Three.js-based combat screen (Black Trigram 흑괘)
 *
 * Maintains all existing combat logic and state management
 * Uses Html overlays for UI and 3D meshes for game objects
 */

import { Canvas } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAudio } from "../../../audio/AudioProvider";
import { useActionFeedback } from "../../../hooks/useActionFeedback";
import { useCombatTimer } from "../../../hooks/useCombatTimer";
import { useCombatInputRouter } from "../../../hooks/useCombatInputRouter";
import { usePlayerAnimation } from "../../../hooks/usePlayerAnimation";
import { useDPadKeys } from "../../../hooks/useDPadKeys";
import {
  getFacing,
  getKeyHeading,
  isCommitted,
  useFighterFootwork,
} from "../../../hooks/useFighterFootwork";
import { useGlidingPosition } from "../../../hooks/useGlidingPosition";
import { useRoundTransition } from "../../../hooks/useRoundTransition";
import { useTechniqueSelection } from "../../../hooks/useTechniqueSelection";
import { useWebGLContextLossHandler } from "../../../hooks/useWebGLContextLossHandler";
import { useCombatAttackMovement } from "./hooks/useCombatAttackMovement";
import { HitEffect, PlayerState } from "../../../systems";
import {
  buildMatchStatistics,
  type MatchStatistics,
} from "../../../systems/combat";
import { CombatSystem } from "../../../systems/CombatSystem";
import { calculateDistance3D } from "../../../utils/math";
import {
  AdaptiveDifficulty,
  DifficultyTier,
  getPersonalityByArchetype,
} from "../../../systems/ai";
import {
  AnimationEvents,
  AnimationState,
  AnimationType,
  determineRecoveryType,
  getAnimation,
  getRecoveryAnimationState,
  resolveTechniqueAnimation,
} from "../../../systems/animation";
import { BalanceSystem } from "../../../systems/combat/BalanceSystem";
import type { BalancePlayerState } from "../../../systems/combat/BalanceSystem";
import { HitEffectType } from "../../../systems/effects";
import { injuryMovementModifier } from "../../../systems/movement/InjuryMovementModifier";
import { TRIGRAM_STANCES_ORDER } from "../../../systems/trigram/types";
import type { KoreanTechnique } from "../../../systems/vitalpoint/types";
import {
  CombatState,
  GameMode,
  PlayerArchetype,
  Position,
  TrigramStance,
} from "../../../types";
import {
  BASE_MOVEMENT_ACCELERATION,
  BASE_RUN_SPEED_MPS,
  BASE_WALK_SPEED_MPS,
} from "../../../types/physicsConstants";
import { Injury, InjuryType } from "../../../types/injury";
import { Z_INDEX } from "../../../types/LayoutTypes";
import {
  FONT_FAMILY,
  getPerformanceSettings,
  getPerformanceTier,
  KOREAN_COLORS,
  ROUND_ANNOUNCEMENT_TIMINGS,
} from "@/types/constants";
import {
  getAnimationTypeForTechnique,
  resolveTechniqueCombatAnimationType,
} from "../../../data/techniqueMappings";
import { toHexColor } from "../../../utils/colorHelpers";
import { usePlayerMovement } from "../../../utils/inputSystem";
import { PerformanceOverlay3D } from "../../../utils/performance";
import { getHUDPositionScale } from "../../../utils/responsiveLayoutHelpers";
import { createPlayerFromArchetype } from "../../../utils/playerUtils";
import { createCameraConfig } from "../../../utils/sharedPhysicsConfig";
import { useAdaptiveQuality } from "../../shared/three/optimization";
import { useKoreanTheme } from "../../shared/base/useKoreanTheme";
import {
  ActionFeedback,
  TechniqueName,
} from "../../shared/three/effects/ActionFeedback";
import { DamageNumbers } from "../../shared/three/effects/DamageNumbers";
import HitEffects3D from "../../shared/three/effects/HitEffects3D";
import { GrapplingIndicator3D } from "../../shared/three/effects/GrapplingIndicator3D";
import { VulnerabilityWindowHUD } from "../../shared/three/ui/VulnerabilityWindowHUD";
import { VitalPointMarkers3D } from "../../shared/three/effects/VitalPointMarkers3D";
import { StanceChangeIndicator } from "../../shared/three/indicators/StanceChangeIndicator";
import { ArenaPostProcessing } from "../../shared/three/scene/ArenaPostProcessing";
import { CombatArena3D } from "../../shared/three/scene/CombatArena3D";
import { DifficultySelector } from "../../shared/ui/DifficultySelector";
import { HUDScaleProvider } from "../../shared/ui/HUDScaleContext";
import { ComboCounter } from "../../shared/three/ui/ComboCounter";
import { VitalPointOverlayControlsHtml } from "../../shared/three/ui/VitalPointOverlayControlsHtml";
import { KeyboardHints } from "./components/controls/KeyboardHints";
import { MatchCountdown } from "./components/feedback/MatchCountdown";
import { RoundAnnouncement } from "./components/feedback/RoundAnnouncementOverlayHtml";
import { RoundDisplayStatus } from "./components/feedback/RoundDisplayStatus";
import { RoundStartAnnouncement } from "./components/feedback/RoundStartAnnouncementOverlayHtml";
import { InputBufferDisplay } from "./components/indicators/InputBufferDisplay";
import { GestureEvent } from "../../../hooks/useTouchControls";
import {
  MovementType,
  SpeedModifierSystem,
} from "../../../systems/physics/SpeedModifierSystem";
import { Technique } from "../../../types";
import {
  animationStateToPlayerAnimation,
  convertPlayerStateToProps,
  getBalanceState,
} from "../../../utils/player3DHelpers";
import type { ButtonEventType } from "../../shared/mobile/usePressControls";
import { Player3DWithTransitions } from "../../shared/three/models/Player3DWithTransitions";
import { PauseMenu } from "./components/controls/PauseMenu";
import { TraumaOverlay3D } from "./components/effects/TraumaOverlay3D";
import { CombatParticleEffects3D } from "./components/effects/CombatParticleEffects3D";
import {
  CombatBottomHUD,
  CombatLeftHUD,
  CombatMobileHUD,
  CombatRightHUD,
  CombatTopHUD,
} from "./components/hud";
import { FPSMonitor } from "./components/hud/FPSMonitor";
import { PlayerStateOverlayHtml } from "./components/hud/PlayerStateOverlayHtml";
import { BalanceIndicatorOverlayHtml } from "../../ui/combat/BalanceIndicatorOverlayHtml";
import {
  ANNOUNCEMENT_FADE_OUT_DELAY,
  calculateAccuracy,
  STANCE_INDEX_MAP,
} from "./helpers";
import { AnimationUpdater } from "./helpers/AnimationUpdater";
import { getAttackPresentation } from "../../../utils/attackPresentation";
import { CombatFighterCamera } from "./helpers/CombatFighterCamera";
import { AccelerationUpdater } from "../../../systems/movement/helpers/AccelerationUpdater";
import { isRunningSpeed } from "../../../systems/movement/helpers/accelerationUtils";
import { useAICombat } from "./hooks/useAICombat";
import { useCombatActions } from "./hooks/useCombatActions";
import { useCombatAudio } from "./hooks/useCombatAudio";
import { useCombatLayout } from "./hooks/useCombatLayout";
import { useCombatState } from "./hooks/useCombatState";

const PLAYER_ONE_INDEX = 0;

/** Total rounds in a versus match (first to 2 wins). */
const MATCH_TOTAL_ROUNDS = 3;

/**
 * Build the state update that rests a fighter for a new round.
 *
 * Uses the fighter's own maximum pools (archetypes differ: e.g. Musa has
 * 120 HP / 110 stamina) rather than fixed 100s, which previously left
 * high-capacity fighters below their own max at every round start.
 */
function createRoundResetUpdates(player: PlayerState | undefined): Partial<PlayerState> {
  return {
    health: player?.maxHealth ?? 100,
    stamina: player?.maxStamina ?? 100,
    ki: player?.maxKi ?? 100,
    consciousness: 100,
    pain: 0,
    balance: 100,
    combatState: CombatState.IDLE,
    isStunned: false,
    isBlocking: false,
    ...(player?.bodyPartMaxHealth
      ? { bodyPartHealth: { ...player.bodyPartMaxHealth } }
      : {}),
  };
}

/**
 * Payload delivered when a match ends.
 *
 * Includes the winner index and the **real** finalized match statistics
 * built from the fighters' tracked combat state, so the end screen grades
 * and displays the fight that actually happened instead of placeholders.
 */
export interface MatchEndPayload {
  /** Index of the winning player (0 = human / player 1, 1 = AI / player 2) */
  readonly winner: number;
  /** Finalized real match statistics for the match */
  readonly matchStats: MatchStatistics;
  /** AI difficulty tier the match was fought at */
  readonly difficulty: DifficultyTier;
}

/**
 * Props for the CombatScreen3D component.
 * Provides all state and callbacks required for the 3D combat screen.
 */
export interface CombatScreen3DProps {
  /**
   * Optional initial AI difficulty tier chosen on the intro menu.
   */
  readonly initialDifficulty?: DifficultyTier;
  /**
   * Array of player states (expects exactly 2 players).
   * Each PlayerState contains all combat and status information for a player.
   */
  readonly players: readonly PlayerState[];
  /**
   * Callback to update a player's state by index.
   * @param playerIndex - Index of the player to update (0 or 1).
   * @param updates - Partial PlayerState with updated fields.
   */
  readonly onPlayerUpdate: (
    playerIndex: number,
    updates: Partial<PlayerState>,
  ) => void;
  /**
   * Current round number (1-based).
   */
  readonly currentRound: number;
  /**
   * Remaining time in seconds for the current round.
   */
  readonly timeRemaining: number;
  /**
   * Whether combat is currently paused.
   */
  readonly isPaused: boolean;
  /**
   * Callback when the user exits to the menu.
   */
  readonly onReturnToMenu: () => void;
  /**
   * Callback when the match ends, with the winner's index (0 or 1) and the
   * real finalized match statistics.
   */
  readonly onGameEnd: (payload: MatchEndPayload) => void;
  /**
   * Optional game mode (affects rules/behavior).
   */
  readonly gameMode?: GameMode;
  /**
   * Canvas width in pixels. Defaults to 1200.
   */
  readonly width?: number;
  /**
   * Canvas height in pixels. Defaults to 800.
   */
  readonly height?: number;
  /**
   * Enable adaptive quality adjustment (default: true on mobile)
   */
  readonly enableAdaptiveQuality?: boolean;
  /**
   * Show performance overlay in dev mode (default: import.meta.env.DEV)
   */
  readonly showPerformanceOverlay?: boolean;
}

/**
 * CombatScreen3D Component
 * Three.js-based combat screen with 3D characters and effects
 */

/**
 * AdaptiveQualityWrapper - Internal component to use adaptive quality hook
 * Must be inside Canvas to use useFrame from @react-three/fiber
 *
 * Hoisted outside CombatScreen3D to avoid "Cannot create components during render"
 * warnings from react-hooks/component-creation. Keeps the component type stable
 * across renders of the parent.
 */
const AdaptiveQualityWrapper: React.FC<{
  readonly enabled: boolean;
  readonly isMobile: boolean;
  readonly children: React.ReactNode;
}> = ({ enabled, isMobile, children }) => {
  useAdaptiveQuality(enabled, isMobile, (newQuality) => {
    if (import.meta.env.DEV) {
      console.log(`[CombatScreen3D] Quality adjusted to: ${newQuality}`);
    }
  });

  return <>{children}</>;
};

interface CombatAttackVisual {
  readonly animationName: string;
  readonly duration: number;
}

/**
 * Resolve the skeletal attack clip for an accepted attack so its peak keyframe
 * sits at the exact moment CombatSystem.resolveAttack fires in useCombatActions
 * (hitWindow.peakTime of the attack's combat AnimationType).
 *
 * Technique IDs in CANONICAL_TECHNIQUE_ID_ANIMATIONS (all 66 Korean technique
 * IDs plus the 21 archetype TechniqueIds) resolve directly by technique ID;
 * generic AI fallbacks resolve by their combat AnimationType (JAB or SPINNING_HOOK).
 */
function getCombatAttackVisual(
  techniqueId: string | undefined,
  fallbackType: AnimationType,
): CombatAttackVisual {
  const animationName = resolveTechniqueAnimation({
    id: techniqueId,
    animationType: fallbackType,
  });
  const clip = getAnimation(animationName);
  return {
    animationName,
    duration: clip?.duration ?? 0.55,
  };
}

export const CombatScreen3D: React.FC<CombatScreen3DProps> = ({
  initialDifficulty,
  players,
  onPlayerUpdate,
  currentRound,
  timeRemaining,
  isPaused,
  onReturnToMenu,
  onGameEnd,
  width = 1200,
  height = 800,
  enableAdaptiveQuality,
  showPerformanceOverlay = import.meta.env.DEV,
}) => {
  const [contentReady, setContentReady] = useState(false);
  const [stanceWheelExpanded, setStanceWheelExpanded] = useState(false);

  // Active fight time for the match (sum of non-paused, round-start ticks).
  // Previously the end screen displayed a made-up duration; this accumulates
  // the real elapsed combat time, reset on restart.
  const matchElapsedMsRef = useRef(0);

  // Forward references populated later in the component body (the match-end
  // builder needs values defined after the round-transition callbacks).
  const emitGameEndRef = useRef<(winner: 0 | 1) => void>(() => undefined);
  const timerStateRef = useRef<{ timeRemaining: number } | null>(null);
  const currentDifficultyTierRef = useRef<DifficultyTier>(initialDifficulty ?? DifficultyTier.INTERMEDIATE);
  /** Guards against delivering the match-end payload more than once. */
  const matchEndEmittedRef = useRef(false);
  /** Keeps effect keys unique even when several hits share a timestamp. */
  const hitEffectIdRef = useRef(0);

  const contextLossCountRef = useRef(0);
  // Set once any round-end path (timer, prop time, KO) fires so duplicate
  // timers cannot double-count the round score.
  const roundEndHandledRef = useRef(false);
  // Player-1 stance transitions, counted from observed stance changes and
  // fed to adaptive difficulty (PlayerState has no stance-change counter).
  const player1StanceChangeCountRef = useRef(0);
  const player1PreviousStanceRef = useRef<TrigramStance | undefined>(undefined);

  useWebGLContextLossHandler({
    onContextLost: () => {
      console.warn("⚠️ WebGL context lost in CombatScreen");
      contextLossCountRef.current += 1;
      setContentReady(false);
    },
    onContextRestored: () => {
      setTimeout(() => setContentReady(true), 100);
    },
    autoRestore: true,
  });

  useEffect(() => {
    const timer = setTimeout(() => setContentReady(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const audio = useAudio();

  useEffect(() => {
    if (import.meta.env.DEV) {
      performance.mark("combat-3d-render-start");
      return () => {
        performance.mark("combat-3d-render-end");
        performance.measure(
          "combat-3d-render",
          "combat-3d-render-start",
          "combat-3d-render-end",
        );
      };
    }
  }, []);

  const {
    arenaBounds,
    isMobile,
    isPortrait,
    screenSize,
    layoutConstants,
    mobileLayout,
  } = useCombatLayout(width, height, stanceWheelExpanded);

  const theme = useKoreanTheme({
    variant: "primary",
    size: "md",
    isMobile,
  });

  const positionScale = useMemo(
    () => getHUDPositionScale(screenSize, isMobile),
    [screenSize, isMobile],
  );

  const cameraConfig = useMemo(() => {
    const base = createCameraConfig(isMobile);
    return {
      ...base,
      fov: isPortrait ? 54 : 42,
    };
  }, [isMobile, isPortrait]);

  const renderConfig = useMemo(() => {
    const performanceSettings = getPerformanceSettings(width, isMobile);

    return {
      shadowMapSize: performanceSettings.shadowMapSize,
      dpr: performanceSettings.dpr,
      antialias: performanceSettings.antialias,
      maxParticles: performanceSettings.maxParticles,
      postProcessing: performanceSettings.postProcessing,
    };
  }, [isMobile, width]);

  const shouldEnableAdaptiveQuality = enableAdaptiveQuality ?? isMobile;

  const { state: combatState, actions: combatActions } = useCombatState();


  const [overlayVisible, setOverlayVisible] = useState(false);
  const [selectedVitalPoint, setSelectedVitalPoint] = useState<string | null>(null);
  const [severityFilters, setSeverityFilters] = useState<
    import("../../../types/common").VitalPointSeverity[]
  >([]);
  const [regionFilter, setRegionFilter] =
    useState<
      import("../../shared/three/ui/VitalPointOverlayControlsHtml").BodyRegionFilter
    >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showLabels, setShowLabels] = useState(true);
  const [animated, setAnimated] = useState(true);
  const [scale, setScale] = useState(1.2); // Larger scale for better visibility in combat
  const [showPerformanceMonitor, setShowPerformanceMonitor] = useState(false);

  // V overlay and dev F9 are routed by useCombatInputRouter (single listener).

  const { state: feedbackState, actions: feedbackActions } = useActionFeedback({
    damageNumberDuration: 1500,
    actionFeedbackDuration: 1200,
    techniqueDuration: 2000,
    comboResetTime: 2000,
  });

  const combatAudio = useCombatAudio();

  const [matchScore, setMatchScore] = useState({ player1: 0, player2: 0 });
  const matchScoreRef = useRef(matchScore);

  const updateMatchScore = useCallback((winner: 0 | 1) => {
    const newScore = {
      player1:
        winner === 0
          ? matchScoreRef.current.player1 + 1
          : matchScoreRef.current.player1,
      player2:
        winner === 1
          ? matchScoreRef.current.player2 + 1
          : matchScoreRef.current.player2,
    };
    matchScoreRef.current = newScore;
    setTimeout(() => setMatchScore(newScore), 0);
  }, []);

  const [internalRound, setInternalRound] = useState(currentRound);

  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const [hasShownMatchCountdown, setHasShownMatchCountdown] = useState(true); // Already shown (skipped)
  const [showMatchCountdown, setShowMatchCountdown] = useState(false); // Don't show
  const [showRoundStart, setShowRoundStart] = useState(false);
  const [matchCountdownComplete, setMatchCountdownComplete] = useState(true); // Already complete (skipped)

  const [player1Position, setPlayer1Position] = useState<Position>(() => {
    const supplied = players[0]?.position;
    return supplied && Math.abs(supplied.x) <= arenaBounds.worldWidthMeters / 2 &&
      Math.abs(supplied.y) <= arenaBounds.worldDepthMeters / 2
      ? supplied
      : { x: arenaBounds.worldWidthMeters * -0.1, y: 0 };
  });
  const [player1SpawnKey, setPlayer1SpawnKey] = useState(0);

  /** Put both fighters back on their marks for a new round. */
  const resetPlayerPositions = useCallback(() => {
    const offset = arenaBounds.worldWidthMeters * 0.1;
    setPlayer1Position({ x: -offset, y: 0 });
    setPlayer1SpawnKey((key) => key + 1);
    onPlayerUpdate(1, { position: { x: offset, y: 0 } });
  }, [arenaBounds.worldWidthMeters, onPlayerUpdate]);

  const [showPauseMenu, setShowPauseMenu] = useState(false);

  const handlePause = useCallback(() => {
    setShowPauseMenu(true);
    audio.playSFX("menu_select");
  }, [audio]);

  /** Touch parity for the keyboard `V` overlay toggle. */
  const handleToggleOverlay = useCallback(() => {
    setOverlayVisible((previous) => !previous);
    audio.playSFX("menu_select");
  }, [audio]);

  const handleResume = useCallback(() => {
    setShowPauseMenu(false);
    audio.playSFX("menu_select");
  }, [audio]);

  /**
   * Reset a fighter's cumulative match statistics for a fresh match.
   */
  const createMatchStatsReset = useCallback((): Partial<PlayerState> => ({
    totalDamageDealt: 0,
    totalDamageReceived: 0,
    hitsLanded: 0,
    hitsTaken: 0,
    misses: 0,
    criticalHits: 0,
    perfectStrikes: 0,
    vitalPointHits: 0,
    perfectBlocks: 0,
    comboCount: 0,
    maxCombo: 0,
    combosExecuted: 0,
    techniquesUsed: [],
  }), []);

  const handleRestart = useCallback(() => {

    setInternalRound(1);
    setMatchScore({ player1: 0, player2: 0 });
    matchScoreRef.current = { player1: 0, player2: 0 };
    matchElapsedMsRef.current = 0;
    matchEndEmittedRef.current = false;

    combatActions.setRoundEnded(false);
    combatActions.setRoundStarted(false);
    combatActions.setRoundDisplayStatus(null);
    roundEndHandledRef.current = false;

    const currentPlayers = validPlayersRef.current;
    onPlayerUpdate(0, {
      ...createRoundResetUpdates(currentPlayers[0]),
      ...createMatchStatsReset(),
    });
    onPlayerUpdate(1, {
      ...createRoundResetUpdates(currentPlayers[1]),
      ...createMatchStatsReset(),
    });

    resetPlayerPositions();

    setShowPauseMenu(false);
    setShowRoundStart(true);

    audio.playSFX("menu_select");
  }, [
    audio,
    combatActions,
    createMatchStatsReset,
    onPlayerUpdate,
    resetPlayerPositions,
  ]);

  const handleRoundTransitionComplete = useCallback(() => {
    if (import.meta.env.DEV) {
      console.log("[DEV] Round transition complete, checking match status");
    }
    const currentScore = matchScoreRef.current;
    if (currentScore.player1 >= 2 || currentScore.player2 >= 2) {
      const matchWinner = currentScore.player1 >= 2 ? 0 : 1;
      if (import.meta.env.DEV) {
        console.log("[DEV] Match over, winner:", matchWinner);
      }
      emitGameEndRef.current(matchWinner as 0 | 1);
      return; // Don't start next round
    }

    combatActions.resetRoundState();

    setInternalRound((prev) => {
      const nextRound = prev + 1;
      if (import.meta.env.DEV) {
        console.log("[DEV] Incrementing round from", prev, "to", nextRound);
      }
      setTimeout(() => {
        if (import.meta.env.DEV) {
          console.log(
            "[DEV] Showing round start announcement for round",
            nextRound,
          );
        }
        setShowRoundStart(true);
      }, ANNOUNCEMENT_FADE_OUT_DELAY);
      return nextRound;
    });

    const currentPlayers = validPlayersRef.current;
    onPlayerUpdate(0, createRoundResetUpdates(currentPlayers[0]));
    onPlayerUpdate(1, createRoundResetUpdates(currentPlayers[1]));

    resetPlayerPositions();
  }, [
    combatActions,
    onPlayerUpdate,
    resetPlayerPositions,
  ]);

  const {
    showAnnouncement,
    roundWinner,
    currentRoundNumber: transitionRoundNumber,
    skipCountdown,
    startTransition,
  } = useRoundTransition(
    {
      announcementDuration: ROUND_ANNOUNCEMENT_TIMINGS.ANNOUNCEMENT_DURATION,
      countdownDuration: ROUND_ANNOUNCEMENT_TIMINGS.COUNTDOWN_DURATION,
      transitionDuration: ROUND_ANNOUNCEMENT_TIMINGS.TRANSITION_DURATION,
    },
    handleRoundTransitionComplete,
  );

  const player2Position = useMemo<Position>(() => {
    // PlayerState positions supplied by tests/legacy UI may use the old 300/500
    // pixel coordinate space. Use the authored physical arena marks unless a
    // caller explicitly supplies a position inside the arena bounds.
    const supplied = players.length >= 2 ? players[1].position : undefined;
    if (supplied && Math.abs(supplied.x) <= arenaBounds.worldWidthMeters / 2 && Math.abs(supplied.y) <= arenaBounds.worldDepthMeters / 2) {
      return supplied;
    }
    return {
      x: arenaBounds.worldWidthMeters * 0.1, // authored right mark
      y: 0, // Centered
    };
  }, [players, arenaBounds]);

  const playerPositions = useMemo<Position[]>(() => {
    return [player1Position, player2Position];
  }, [player1Position, player2Position]);

  const player1Position3D: [number, number, number] = useMemo(() => {
    return [playerPositions[0].x, 0, playerPositions[0].y];
  }, [playerPositions]);

  // The AI moves in jumps; show it walking there.
  const player2Glide = useGlidingPosition(player2Position);
  const player2Position3D: [number, number, number] = useMemo(
    () => [player2Glide.position.x, 0, player2Glide.position.y],
    [player2Glide.position],
  );


  // Fighters keep their guard toward each other, whichever way they move.
  const player1Rotation = getFacing(player1Position, player2Glide.position);
  const player2Rotation = getFacing(player2Glide.position, player1Position);

  const combatSystem = useMemo(() => new CombatSystem(), []);

  // Release CombatSystem GPU-side resources (collision geometry cache)
  // when the screen unmounts; the memoized instance otherwise lives for
  // the screen's lifetime.
  useEffect(() => {
    return () => combatSystem.dispose();
  }, [combatSystem]);

  const balanceSystem = useMemo(() => new BalanceSystem(), []);

  const speedModifierSystem = useMemo(() => new SpeedModifierSystem(), []);

  const [player1SpeedModifiers, setPlayer1SpeedModifiers] = useState<{
    finalSpeed: number;
    baseSpeed: number;
    finalAcceleration: number;
  }>({
    finalSpeed: BASE_WALK_SPEED_MPS, // Canonical walk speed
    baseSpeed: BASE_WALK_SPEED_MPS,
    finalAcceleration: BASE_MOVEMENT_ACCELERATION, // Reach walk speed in ~60ms
  });
  const [player2SpeedModifiers, setPlayer2SpeedModifiers] = useState<{
    finalSpeed: number;
    baseSpeed: number;
    finalAcceleration: number;
  }>({
    finalSpeed: BASE_WALK_SPEED_MPS, // Canonical walk speed
    baseSpeed: BASE_WALK_SPEED_MPS,
    finalAcceleration: BASE_MOVEMENT_ACCELERATION, // Reach walk speed in ~60ms
  });

  const [player1WalkRunSpeeds, setPlayer1WalkRunSpeeds] = useState({
    walkSpeed: BASE_WALK_SPEED_MPS,
    runSpeed: BASE_RUN_SPEED_MPS,
  });

  useEffect(() => {
    const updateSpeedModifiers = () => {
      if (players.length >= 2) {
        const player1WalkModifiers =
          speedModifierSystem.calculateSpeedModifiers(
            players[0],
            MovementType.WALKING,
            false, // isCrouching
          );
        const player1RunModifiers = speedModifierSystem.calculateSpeedModifiers(
          players[0],
          MovementType.RUNNING,
          false, // isCrouching
        );

        setPlayer1SpeedModifiers({
          finalSpeed: player1WalkModifiers.finalSpeed,
          baseSpeed: player1WalkModifiers.baseSpeed,
          finalAcceleration: player1WalkModifiers.finalAcceleration,
        });

        setPlayer1WalkRunSpeeds({
          walkSpeed: player1WalkModifiers.finalSpeed,
          runSpeed: player1RunModifiers.finalSpeed,
        });

        const player2Modifiers = speedModifierSystem.calculateSpeedModifiers(
          players[1],
          MovementType.WALKING,
          false,
        );
        setPlayer2SpeedModifiers({
          finalSpeed: player2Modifiers.finalSpeed,
          baseSpeed: player2Modifiers.baseSpeed,
          finalAcceleration: player2Modifiers.finalAcceleration,
        });
      }
    };

    updateSpeedModifiers();

    const intervalId = setInterval(updateSpeedModifiers, 200);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players]); // speedModifierSystem is memoized and never changes

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(Date.now());
    };

    const intervalId = setInterval(updateTime, 200);

    return () => clearInterval(intervalId);
  }, []);

  const validPlayers = useMemo((): [PlayerState, PlayerState] => {
    if (players.length === 0) {
      const player1 = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
      const player2 = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

      return [
        { ...player1, position: playerPositions[0] },
        { ...player2, position: playerPositions[1] },
      ];
    }

    const player1 = players[0];
    const player2 =
      players[1] ?? createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

    return [
      { ...player1, position: playerPositions[0] },
      { ...player2, position: playerPositions[1] },
    ];
  }, [players, playerPositions]);

  const validPlayersRef = useRef<[PlayerState, PlayerState]>(validPlayers);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- latest-ref sync; ref is intentionally updated from the effect, not render
    validPlayersRef.current = validPlayers;
  }, [validPlayers]);

  // Unified per-player tick for BOTH human and AI during active rounds.
  // CombatSystem.updatePlayerState owns ki/stamina regen (with effect and
  // breathing-disruption modifiers), status-effect expiry, and breathing
  // recovery; CombatSystem.applyRecovery owns pain dissipation,
  // consciousness recovery, balance recovery, and derived-stat restoration.
  // Previously this screen duplicated only ki/stamina regen inline and
  // never called the system tick at all, so pain, balance loss, and
  // status effects accumulated permanently during real gameplay.
  useEffect(() => {
    if (isPaused || !combatState.roundStarted || combatState.roundEnded) {
      return;
    }

    const TICK_MS = 200;
    const intervalId = setInterval(() => {
      matchElapsedMsRef.current += TICK_MS;
      const currentPlayers = validPlayersRef.current;
      const nextPlayers = [...currentPlayers];
      const processedIndices = new Set<number>();

      for (let index = 0; index < currentPlayers.length; index++) {
        const p = currentPlayers[index];
        if (!p || p.health <= 0) continue;
        nextPlayers[index] = combatSystem.applyRecovery(
          combatSystem.updatePlayerState(p, TICK_MS),
          TICK_MS,
        );
        processedIndices.add(index);
      }

      // Grapple pair step: tick ongoing grapple control (grip decay,
      // controller stamina drain, break conditions). Previously nothing
      // called updateGrappleState, so a secured grapple never decayed and
      // lasted until round end. The AI additionally attempts escapes here
      // because its decision loop is gated off while GRAPPLED.
      const playerA = nextPlayers[0];
      const playerB = nextPlayers[1];
      if (playerA && playerB && (playerA.grappleControl || playerB.grappleControl)) {
        // Inconsistent control state falls back to updateGrappleState's break.
        const controllerIndex =
          playerA.grappleControl?.controllerId === playerA.id
            ? 0
            : playerB.grappleControl?.controllerId === playerB.id
              ? 1
              : playerA.grappleControl
                ? 0
                : 1;
        const targetIndex = 1 - controllerIndex;
        const controller = nextPlayers[controllerIndex];
        const target = nextPlayers[targetIndex];

        if (controller.health <= 0) {
          // Controller is down: the target shakes free.
          if (processedIndices.has(targetIndex)) {
            nextPlayers[targetIndex] = {
              ...target,
              combatState:
                target.combatState === CombatState.GRAPPLED
                  ? CombatState.IDLE
                  : target.combatState,
              grappleControl: null,
            };
          }
        } else if (
          processedIndices.has(controllerIndex) &&
          processedIndices.has(targetIndex)
        ) {
          const stepped = combatSystem.updateGrappleState(
            controller,
            target,
            TICK_MS / 1000,
            Date.now(),
          );
          let updatedController = stepped.updatedController;
          let updatedTarget = stepped.updatedTarget;
          if (
            targetIndex === 1 &&
            updatedTarget.grappleControl?.canEscape &&
            Math.random() < 0.35
          ) {
            const escape = combatSystem.attemptGrappleEscape(
              updatedController,
              updatedTarget,
            );
            updatedController = escape.updatedController;
            updatedTarget = escape.updatedTarget;
          }
          nextPlayers[controllerIndex] = updatedController;
          nextPlayers[targetIndex] = updatedTarget;
        }
      }

      for (const index of processedIndices) {
        onPlayerUpdate(index, nextPlayers[index]);
      }
    }, TICK_MS);

    return () => clearInterval(intervalId);
  }, [
    isPaused,
    combatState.roundStarted,
    combatState.roundEnded,
    combatSystem,
    onPlayerUpdate,
  ]);

  const calculateLegInjuryFactor = useCallback(
    (player: PlayerState): number => {
      if (!player.bodyPartHealth) return 0;

      const leftLeg = player.bodyPartHealth.legLeft ?? player.maxHealth;
      const rightLeg = player.bodyPartHealth.legRight ?? player.maxHealth;
      const maxHealth = player.maxHealth;

      const averageLegHealth = (leftLeg + rightLeg) / (2 * maxHealth);
      return Math.max(0, Math.min(1, 1.0 - averageLegHealth)); // 0 = healthy, 1 = critical
    },
    [],
  );

  const player1 = players.length > 0 ? players[0] : undefined;
  const player1Data = useMemo(() => {
    const p1 = player1 ?? createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    return {
      currentStance: p1.currentStance,
      legInjuryFactor: calculateLegInjuryFactor(p1),
    };
  }, [player1, calculateLegInjuryFactor]);

  const [player1AttackAnimation, setPlayer1AttackAnimation] = useState<
    string | undefined
  >(undefined);
  const [player2AttackAnimation, setPlayer2AttackAnimation] = useState<
    string | undefined
  >(undefined);

  const [player1TechniqueId, setPlayer1TechniqueId] = useState<
    string | undefined
  >(undefined);
  const [player2TechniqueId, setPlayer2TechniqueId] = useState<
    string | undefined
  >(undefined);
  const [player2AttackType, setPlayer2AttackType] = useState<AnimationType | undefined>(undefined);
  const [player1AttackType, setPlayer1AttackType] = useState<AnimationType | undefined>(undefined);
  const [player1PlaybackKey, setPlayer1PlaybackKey] = useState<number>(0);
  const [player2PlaybackKey, setPlayer2PlaybackKey] = useState<number>(0);

  const [player1Injuries, setPlayer1Injuries] = useState<readonly Injury[]>([]);
  const [player2Injuries, setPlayer2Injuries] = useState<readonly Injury[]>([]);

  useEffect(() => {
    return () => {
      setPlayer1Injuries([]);
      setPlayer2Injuries([]);
    };
  }, []);

  useEffect(() => {
    if (players.length >= 2) {
      const player1 = players[0];
      const player2 = players[1];

      if (
        player1?.health === player1?.maxHealth &&
        player2?.health === player2?.maxHealth
      ) {
        setPlayer1Injuries([]);
        setPlayer2Injuries([]);
      }
    }
  }, [players]);

  const handlePlayer1PositionChange = useCallback(
    (newPosition: Position) => {
      setPlayer1Position(newPosition);
      onPlayerUpdate(0, { position: newPosition });
    },
    [onPlayerUpdate],
  );

  const movementBounds = useMemo(
    () => ({
      worldWidthMeters: arenaBounds.worldWidthMeters,
      worldDepthMeters: arenaBounds.worldDepthMeters,
    }),
    [arenaBounds.worldWidthMeters, arenaBounds.worldDepthMeters],
  );


  const player1MovementTimeRef = useRef(0);
  const player1LastDirectionRef = useRef<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const [player1AccelerationBasedSpeed, setPlayer1AccelerationBasedSpeed] =
    useState(player1WalkRunSpeeds.walkSpeed);

  const player1IsRunning = isRunningSpeed(
    player1AccelerationBasedSpeed,
    player1WalkRunSpeeds.runSpeed,
  );

  const [player1AttackDuration, setPlayer1AttackDuration] =
    useState<number>(0.55);
  const [player2AttackDuration, setPlayer2AttackDuration] =
    useState<number>(0.55);

  const clearPlayer1AttackAnimation = useRef<() => void>(() => {
    setPlayer1AttackAnimation(undefined);
    setPlayer1TechniqueId(undefined);
    setPlayer1AttackType(undefined);
  });
  const clearPlayer2AttackAnimation = useRef<() => void>(() => {
    setPlayer2AttackAnimation(undefined);
    setPlayer2TechniqueId(undefined);
    setPlayer2AttackType(undefined);
  });

  const preparePlayer1AttackTiming = useCallback((animationName: string) => {
    const { duration: attackDuration } = getAttackPresentation(animationName);
    setPlayer1AttackDuration(attackDuration);
    return attackDuration;
  }, []);

  // Which state follows an action is decided by the fighter's base posture.
  const player1AnimationEvents = useMemo<AnimationEvents>(() => {
    const endAttack = (): void => {
      combatActions.setExecutingTechnique(false);
      clearPlayer1AttackAnimation.current();
    };
    return {
      onAnimationComplete: (state) => {
        if (state === AnimationState.ATTACK) endAttack();
        else if (state === AnimationState.DEFEND) {
          combatActions.setExecutingTechnique(false);
        } else if (state === AnimationState.STANCE_CHANGE) {
          audio.playSFX("menu_select");
        }
      },
      // Being knocked down mid-technique must not leave input blocked.
      onAnimationInterrupted: (state) => {
        if (state === AnimationState.ATTACK) endAttack();
      },
    };
  }, [combatActions, audio]);

  const player1Animation = usePlayerAnimation({
    events: player1AnimationEvents,
  });

  const player2Animation = usePlayerAnimation({
    events: {
      onFrame: (frame, state) => {
        if (state === AnimationState.ATTACK && frame === 6) { /* attack frame hook */ }
      },
      onAnimationComplete: (state) => {
        if (state === AnimationState.ATTACK) clearPlayer2AttackAnimation.current();
      },
      onAnimationInterrupted: (state) => {
        if (state === AnimationState.ATTACK) clearPlayer2AttackAnimation.current();
      },
    },
  });

  const {
    isMoving: player1IsMoving,
    velocity: player1Velocity,
    movementState: player1Movement,
    moveBy: movePlayer1By,
    setMovementDirection: setPlayer1MovementDirection,
    releaseMovementKeys: releasePlayer1MovementKeys,
  } = usePlayerMovement({
    enabled:
      !isPaused &&
      combatState.roundStarted &&
      !combatState.roundEnded &&
      matchCountdownComplete &&
      !showRoundStart &&
      // Grappled or grappling fighters are rooted: no walking out of (or
      // dragging) a hold. Block-mash escape stays live via the input router.
      players[0]?.combatState !== CombatState.GRAPPLED &&
      players[0]?.combatState !== CombatState.GRAPPLING,
    bounds: movementBounds, // Use memoized bounds object
    onPositionChange: handlePlayer1PositionChange, // Use memoized callback
    initialPositionMeters: player1Position,
    currentStance: player1Data.currentStance,
    legInjuryFactor: player1Data.legInjuryFactor,
    isRunning: player1IsRunning, // Use computed acceleration-based running state
    useTacticalSteps: false,
    maxSpeedOverride: player1AccelerationBasedSpeed,
    accelerationOverride: player1SpeedModifiers.finalAcceleration,
    locked: isCommitted(player1Animation.currentState),
    avoid: player2Position,
    spawnKey: player1SpawnKey,
    listenToKeyboard: false,
  });

  const player1Footwork = useFighterFootwork({
    animation: player1Animation,
    stance: player1Data.currentStance,
    heading: getKeyHeading(player1Movement),
    isRunning: player1IsRunning,
    facing: player1Rotation,
    // Gliding comes from the footwork planner; a grappled/grappling fighter
    // is rooted and must not glide out of (or drag) the hold.
    moveBy: (delta) => {
      if (
        players[0]?.combatState === CombatState.GRAPPLED ||
        players[0]?.combatState === CombatState.GRAPPLING
      )
        return;
      movePlayer1By(delta);
    },
  });
  const player2Footwork = useFighterFootwork({
    animation: player2Animation,
    stance: players[1]?.currentStance ?? TrigramStance.GEON,
    heading: player2Glide.heading,
    facing: player2Rotation,
  });

  useEffect(() => {
    const stance = validPlayers[0]?.currentStance;
    if (!stance) return;
    const previous = player1PreviousStanceRef.current;
    if (previous && previous !== stance) {
      player1StanceChangeCountRef.current += 1;
    }
    player1PreviousStanceRef.current = stance;
  }, [validPlayers]);

  // Blood-loss visualization level (0-100) derived from missing health.
  // PlayerState has no dedicated bloodLoss field; the overlay only renders
  // at >= 50, i.e. once the player is below half health.
  const player1BloodLoss = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (1 - validPlayers[0].health / Math.max(1, validPlayers[0].maxHealth)) *
          100,
      ),
    ),
  );

  const getTechniqueAnimationType = useCallback(
    (techniqueId: string | undefined): AnimationType | undefined => {
      if (!techniqueId) return undefined;

      return getAnimationTypeForTechnique(techniqueId);
    },
    [],
  );

  const {
    player1Position: player1PositionWithAttackMovement,
    player2Position: player2PositionWithAttackMovement,
  } = useCombatAttackMovement({
    player1Attacking: player1Animation.currentState === AnimationState.ATTACK,
    player1AnimationType: player1AttackType ?? getTechniqueAnimationType(player1TechniqueId),
    player1Stance: player1Data.currentStance,
    player1BasePosition: player1Position3D,
    player1AnimationDuration: player1AttackDuration,
    player2Attacking: player2Animation.currentState === AnimationState.ATTACK,
    player2AnimationType: player2AttackType ?? getTechniqueAnimationType(player2TechniqueId),
    player2Stance: validPlayers[1].currentStance,
    player2BasePosition: player2Position3D,
    player2AnimationDuration: player2AttackDuration,
  });

  const [player1LocalStance, setPlayer1LocalStance] = useState<TrigramStance>(
    validPlayers[0].currentStance,
  );

  useEffect(() => {
    setPlayer1LocalStance(validPlayers[0].currentStance);
  }, [validPlayers]);

  const player1WithLocalStance = useMemo(
    (): PlayerState => ({
      ...validPlayers[0],
      currentStance: player1LocalStance,
    }),
    [validPlayers, player1LocalStance],
  );

  const startTransitionRef = useRef(startTransition);
  const internalRoundRef = useRef(internalRound);
  useEffect(() => {
    startTransitionRef.current = startTransition;
    internalRoundRef.current = internalRound;
  }, [startTransition, internalRound]);

  const addCombatMessage = useCallback(
    (korean: string, english: string) => {
      const message = `${korean} | ${english}`;
      combatActions.addCombatMessage(message);
    },
    [combatActions],
  );

  const handleTimeUp = useCallback(() => {
    if (!combatState.roundEnded && !roundEndHandledRef.current) {
      roundEndHandledRef.current = true;
      combatActions.setRoundEnded(true);
      addCombatMessage("시간 종료!", "Time's Up!");

      const currentPlayers = validPlayersRef.current;
      const player1Health = currentPlayers[0].health;
      const player2Health = currentPlayers[1].health;

      if (player1Health > player2Health) {
        updateMatchScore(0);
        startTransitionRef.current(currentPlayers[0], internalRoundRef.current); // Player 1 wins round
      } else if (player2Health > player1Health) {
        updateMatchScore(1);
        startTransitionRef.current(currentPlayers[1], internalRoundRef.current); // Player 2 wins round
      } else {
        startTransitionRef.current(null, internalRoundRef.current);
      }
    }
  }, [
    combatState.roundEnded,
    combatActions,
    addCombatMessage,
    updateMatchScore,
  ]);

  const handleTimeUpRef = useRef(handleTimeUp);
  useEffect(() => {
    handleTimeUpRef.current = handleTimeUp;
  }, [handleTimeUp]);

  const timerResetKey = `round-${internalRound}`;

  const timerState = useCombatTimer({
    initialTime: Math.max(0, timeRemaining),
    isPaused:
      isPaused ||
      !combatState.roundStarted ||
      combatState.roundEnded ||
      !matchCountdownComplete ||
      showRoundStart,
    onTimeUp: useCallback(() => handleTimeUpRef.current(), []),
    warningThreshold: 10,
    urgentThreshold: 5,
    resetKey: timerResetKey,
  });

  // Publish the live timer for the match-end builder.
  useEffect(() => {
    timerStateRef.current = timerState;
  }, [timerState]);

  const startRound = useCallback(() => {
    if (import.meta.env.DEV) {
      console.log("[DEV] Starting round, setting roundStarted=true");
    }
    combatActions.setRoundStarted(true);
    combatActions.setRoundEnded(false); // Ensure roundEnded is false
    roundEndHandledRef.current = false;
    addCombatMessage("라운드 시작!", "Round Start!");

    const player = validPlayers[0];
    if (player?.archetype) {
      const playerArchetype = player.archetype.toLowerCase();
      combatAudio.playArchetypeMusic(playerArchetype, 2000);
    } else {
      combatAudio.playCombatMusic(2000);
    }
  }, [combatActions, addCombatMessage, validPlayers, combatAudio]);

  const hasAutoStartedRef = useRef(false);

  useEffect(() => {
    if (matchCountdownComplete && !hasAutoStartedRef.current) {
      hasAutoStartedRef.current = true;
      combatActions.setRoundStarted(true);
      addCombatMessage("라운드 시작!", "Round Start!");

      const player = validPlayers[0];
      if (player?.archetype) {
        const playerArchetype = player.archetype.toLowerCase();
        combatAudio.playArchetypeMusic(playerArchetype, 2000);
      } else {
        combatAudio.playCombatMusic(2000);
      }
    }
  }, [
    matchCountdownComplete,
    combatActions,
    addCombatMessage,
    validPlayers,
    combatAudio,
  ]);

  const adaptiveDifficulty = useMemo(() => {
    const instance = new AdaptiveDifficulty();
    if (initialDifficulty !== undefined) {
      instance.setDifficultyTier(initialDifficulty);
    }
    return instance;
  }, [initialDifficulty]);

  useEffect(() => {
    try {
      const savedMetrics = localStorage.getItem("ai_difficulty_metrics");
      if (savedMetrics) {
        adaptiveDifficulty.importMetrics(savedMetrics);
      }
    } catch (err) {
      console.warn("Failed to load AI difficulty metrics:", err);
    }

    return () => {
      try {
        const metrics = adaptiveDifficulty.exportMetrics();
        localStorage.setItem("ai_difficulty_metrics", metrics);
      } catch (err) {
        console.warn("Failed to save AI difficulty metrics:", err);
      }
    };
  }, [adaptiveDifficulty]);

  const aiArchetype = validPlayers[1].archetype;
  const aiPersonality = useMemo(
    () => getPersonalityByArchetype(aiArchetype),
    [aiArchetype],
  );

  const handleAIStanceChange = useCallback(
    (stance: TrigramStance): boolean => {
      const aiPlayer = validPlayers[1];
      if (isPaused || !combatState.roundStarted || combatState.roundEnded || aiPlayer.health <= 0 ||
          aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
          aiPlayer.combatState === CombatState.GRAPPLED) return false;
      const currentStance = aiPlayer.currentStance;
      if (currentStance === stance) return true;
      if (!player2Animation.transitionToStanceChange(currentStance, stance)) return false;

      // Route through BalanceSystem (same vulnerability/rapid-change
      // tracking as the human stance switch in useCombatActions).
      // Also intentionally ki/stamina-free; any DecisionTree affordability
      // evaluation is advisory only and nothing is deducted here.
      const transitioned = balanceSystem.startStanceTransition(
        aiPlayer,
        stance,
        Date.now(),
      );
      onPlayerUpdate(1, transitioned);
      addCombatMessage(
        `AI 자세 변경: ${stance}`,
        `AI Stance Change: ${stance}`,
      );
      return true;
    },
    [validPlayers, player2Animation, onPlayerUpdate, addCombatMessage,
      balanceSystem, isPaused, combatState.roundStarted, combatState.roundEnded],
  );

  const handleEffectComplete = useCallback(
    (effectId: string) => {
      combatActions.removeHitEffect(effectId);
    },
    [combatActions],
  );

  const createHitEffect = useCallback(
    (
      id: string,
      type: HitEffectType,
      position: Position,
      intensity: number,
    ): HitEffect => ({
      id,
      type,
      attackerId: "player1",
      defenderId: "player2",
      timestamp: Date.now(),
      duration: 1000,
      position,
      intensity,
      startTime: Date.now(),
    }),
    [],
  );

  const addHitEffect = useCallback(
    (type: HitEffectType, position: Position, intensity: number = 1) => {
      hitEffectIdRef.current += 1;
      const effect = createHitEffect(
        `effect_${Date.now()}_${hitEffectIdRef.current}`,
        type,
        position,
        intensity,
      );
      combatActions.addHitEffect(effect);
    },
    [createHitEffect, combatActions],
  );

  const handlePlayerPositionUpdate = useCallback(
    (playerIndex: number, position: Position) => {
      if (playerIndex === 0) {
        setPlayer1Position(position);
        onPlayerUpdate(0, { position });
      } else if (playerIndex === 1) {
        onPlayerUpdate(1, { position });
      }
    },
    [onPlayerUpdate, setPlayer1Position],
  );

  const handleInjuryCreated = useCallback(
    (injury: Injury, targetPlayerIndex: number) => {
      const updateInjuries = (prev: readonly Injury[]): readonly Injury[] => {
        const recentHitTime = 5000; // 5 seconds
        const now = Date.now();

        const recentHit = prev.find(
          (existing) =>
            existing.region === injury.region &&
            now - existing.timestamp < recentHitTime &&
            existing.type === InjuryType.BRUISE &&
            injury.type === InjuryType.BRUISE,
        );

        if (recentHit) {
          const newHitCount = recentHit.hitCount + 1;
          const escalatedSeverity = Math.min(1.0, recentHit.severity + 0.15);

          return prev.map((existing) =>
            existing.id === recentHit.id
              ? {
                  ...existing,
                  hitCount: newHitCount,
                  severity: escalatedSeverity,
                  timestamp: now, // Update timestamp for progressive tracking
                }
              : existing,
          );
        }

        return [...prev, injury];
      };

      if (targetPlayerIndex === 0) {
        setPlayer1Injuries(updateInjuries);
      } else if (targetPlayerIndex === 1) {
        setPlayer2Injuries(updateInjuries);
      }
    },
    [],
  );

  const {
    handleAttack,
    handleDefend,
    handleStanceSwitch,
    handleGrappleEscape,
    handleStanceSideSwitch,
    handleAIAttack,
    handleAIDefend,
    handleAITechnique,
    moveAIPlayer,
  } = useCombatActions({
    validPlayers,
    playerPositions: [playerPositions[0], playerPositions[1]],
    combatState,
    combatActions,
    combatSystem,
    onPlayerUpdate,
    onPlayerPositionUpdate: handlePlayerPositionUpdate,
    onLateralityUpdate: (playerIndex, laterality) => {
      combatActions.setPlayerLateralityIndex(playerIndex as 0 | 1, laterality);
    },
    onInjuryCreated: handleInjuryCreated,
    addCombatMessage,
    addHitEffect,
    arenaBounds,
    combatAudio,
    playerAnimations: {
      player1: player1Animation,
      player2: player2Animation,
    },
  });

  /** Swap the lead foot, showing the hop only when the switch is accepted. */
  const switchSide = useCallback(
    (playerIndex: 0 | 1) => {
      const animation = playerIndex === 0 ? player1Animation : player2Animation;
      if (isCommitted(animation.currentState)) return;
      if (handleStanceSideSwitch(playerIndex)) {
        animation.transitionTo(AnimationState.STANCE_SIDE_SWITCH);
      }
    },
    [handleStanceSideSwitch, player1Animation, player2Animation],
  );

  const techniqueDistance = calculateDistance3D(
    player1PositionWithAttackMovement,
    player2PositionWithAttackMovement,
  );
  const techniqueRange = useMemo(() => ({
    distance: techniqueDistance,
    defenderArchetype: players[1]?.archetype ?? PlayerArchetype.AMSALJA,
    grappling: player1WithLocalStance.combatState === CombatState.GRAPPLED,
  }), [techniqueDistance, players, player1WithLocalStance.combatState]);

  const techniqueSelection = useTechniqueSelection({
    range: techniqueRange,
    player: player1WithLocalStance,
    enabled:
      !isPaused &&
      combatState.roundStarted &&
      !combatState.roundEnded &&
      matchCountdownComplete &&
      !showRoundStart,
    onTechniqueExecute: useCallback(
      (technique: Technique & { readonly inRange?: boolean }): boolean => {
        // A strike without its animation would land unseen and never end.
        if (
          combatState.isExecutingTechnique ||
          !player1Animation.canTransitionTo(AnimationState.ATTACK)
        ) {
          return false;
        }

        // A selected authored technique may belong to another stance. Enter its
        // guard before attacking so combat validation and the visual stance agree.
        // Hit resolution, technique resource costs, and effects are scheduled once
        // at the animation's hitWindow.peakTime inside handleAttack. If handleAttack
        // rejects (insufficient ki/stamina or wrong stance), do not play fake animation.
        const started = handleAttack(
          technique,
          selectedVitalPoint ?? undefined,
          technique.requiredStance,
        );
        if (!started) {
          return false;
        }

        feedbackActions.showTechnique(
          technique.name.korean,
          technique.name.english,
        );

        const animationType =
          resolveTechniqueCombatAnimationType(technique) ?? AnimationType.JAB;
        const visual = getCombatAttackVisual(technique.id, animationType);
        setPlayer1AttackAnimation(visual.animationName);
        setPlayer1TechniqueId(technique.id);
        setPlayer1AttackType(animationType);
        setPlayer1PlaybackKey((k) => k + 1);

        const attackDuration = preparePlayer1AttackTiming(visual.animationName);
        player1Animation.transitionToAttack(attackDuration);

        addCombatMessage(
          `${technique.name.korean} 사용!`,
          `Used ${technique.name.english}!`,
        );
        return true;
      },
      [
        combatState.isExecutingTechnique,
        feedbackActions,
        handleAttack,
        selectedVitalPoint,
        addCombatMessage,
        player1Animation,
        preparePlayer1AttackTiming,
      ],
    ),
  });

  const cooldownsMap = useMemo(() => {
    const map = new Map<string, number>();
    techniqueSelection.activeCooldowns.forEach((cd) => {
      map.set(cd.techniqueId, cd.remaining);
    });
    return map;
  }, [techniqueSelection.activeCooldowns]);

  const [previousStance, setPreviousStance] = useState<number>(0);

  const currentPlayerStance = validPlayers[0].currentStance;
  const currentStanceIndex = useMemo(() => {
    return STANCE_INDEX_MAP.get(currentPlayerStance) ?? 0;
  }, [currentPlayerStance]);

  const handleStanceChangeWithAnimation = useCallback(
    (newStance: TrigramStance) => {
      // The touch controls stay on screen between rounds.
      if (!combatState.roundStarted || combatState.roundEnded) return;
      const currentStance = validPlayers[0].currentStance;
      if (
        newStance === currentStance ||
        player1Animation.currentState === AnimationState.ATTACK
      ) {
        return;
      }

      // An action already playing carries on and settles into the new guard.
      player1Animation.transitionToStanceChange(currentStance, newStance);
      setPreviousStance(STANCE_INDEX_MAP.get(currentStance) ?? 0);
      setPlayer1LocalStance(newStance);

      // Also plays the stance change sound.
      handleStanceSwitch(newStance);
    },
    [
      combatState.roundStarted,
      combatState.roundEnded,
      validPlayers,
      player1Animation,
      handleStanceSwitch,
    ],
  );

  const player1Health = validPlayers[0].health;
  const player2Health = validPlayers[1].health;

  const lastPlayer2HealthRef = useRef(player2Health);
  useEffect(() => {
    const currentHealth = player2Health;
    const previousHealth = lastPlayer2HealthRef.current;
    const damageDone = previousHealth - currentHealth;

    if (damageDone > 0 && combatState.roundStarted && !combatState.roundEnded) {
      const getDamageType = (): "critical" | "vital" | "normal" => {
        if (damageDone >= 25) return "critical";
        if (damageDone >= 20) return "vital";
        return "normal";
      };
      const damageType = getDamageType();

      feedbackActions.addDamageNumber(
        Math.round(damageDone),
        playerPositions[1],
        damageType,
      );

      feedbackActions.incrementCombo();

      if (damageType === "critical") {
        feedbackActions.addActionFeedback(
          "critical",
          "Critical!",
          "치명타!",
          playerPositions[0],
        );
      }
    }

    lastPlayer2HealthRef.current = currentHealth;
  }, [
    player2Health,
    validPlayers,
    playerPositions,
    feedbackActions,
    combatState.roundStarted,
    combatState.roundEnded,
  ]);

  const lastPlayer1HealthRef = useRef(player1Health);
  useEffect(() => {
    const currentHealth = player1Health;
    const previousHealth = lastPlayer1HealthRef.current;
    const damageDone = previousHealth - currentHealth;

    if (damageDone > 0 && combatState.roundStarted && !combatState.roundEnded) {
      const damageType =
        damageDone >= 20 ? ("critical" as const) : ("normal" as const);
      feedbackActions.addDamageNumber(
        Math.round(damageDone),
        playerPositions[0],
        damageType,
      );
    }

    lastPlayer1HealthRef.current = currentHealth;
  }, [
    player1Health,
    validPlayers,
    playerPositions,
    feedbackActions,
    combatState.roundStarted,
    combatState.roundEnded,
  ]);

  const handleDefendWithFeedback = useCallback(() => {
    // While grappled, the block input (keyboard or mobile button) becomes
    // a struggle: each press attempts to break the opponent's grip. The
    // grapple indicator shows a hint in this state. Previously player 1
    // had no escape input at all and could only wait for grip decay.
    if (validPlayersRef.current[0]?.combatState === CombatState.GRAPPLED) {
      handleGrappleEscape();
      return;
    }

    const defenderPos = playerPositions[0];
    const success = player1Animation.transitionTo(AnimationState.DEFEND);
    if (success) {
      handleDefend();
      feedbackActions.addActionFeedback(
        "blocked",
        "Blocked",
        "방어!",
        defenderPos,
      );
    } else {
      console.warn(
        "Defend animation transition failed; executing defend logic directly.",
      );
      handleDefend();
      feedbackActions.addActionFeedback(
        "blocked",
        "Blocked",
        "방어!",
        defenderPos,
      );
    }
  }, [
    handleDefend,
    handleGrappleEscape,
    playerPositions,
    feedbackActions,
    player1Animation,
  ]);

  /**
   * Helper function to execute fallback recovery animation
   * when a specific recovery type cannot be performed.
   *
   * Determines the appropriate recovery type based on ground state
   * and transitions to that animation.
   *
   * @korean 대체회복실행
   */
  const executeFallbackRecovery = useCallback(() => {
    const groundState = balanceSystem.getGroundState(
      player1Animation.currentState,
    );
    if (groundState) {
      const recoveryType = determineRecoveryType(groundState);
      const animationState = getRecoveryAnimationState(recoveryType);
      player1Animation.transitionTo(animationState as AnimationState);
    }
  }, [balanceSystem, player1Animation]);

  /** Spend stamina on a step, or tell the player why it did not happen. */
  const performStep = useCallback(
    (action: string) => {
      if (
        validPlayers[0].combatState === CombatState.GRAPPLED ||
        validPlayers[0].combatState === CombatState.GRAPPLING
      )
        return;
      const { stamina } = validPlayers[0];
      const result = player1Footwork.step(action, stamina, (cost) =>
        onPlayerUpdate(0, { stamina: Math.max(0, stamina - cost) }),
      );
      if (result !== "exhausted") return;
      audio.playSFX("menu_error");
      feedbackActions.addActionFeedback(
        "blocked",
        "Not enough stamina!",
        "체력 부족!",
        playerPositions[0],
      );
    },
    [
      validPlayers,
      player1Footwork,
      onPlayerUpdate,
      audio,
      feedbackActions,
      playerPositions,
    ],
  );

  const canControlFighter =
    !isPaused &&
    !showPauseMenu &&
    combatState.roundStarted &&
    !combatState.roundEnded &&
    matchCountdownComplete &&
    !showRoundStart &&
    !combatState.isExecutingTechnique;

  const { queuedInputs, showHints } = useCombatInputRouter({
    onStanceChange: useCallback(
      (stanceIndex: number) => {
        const stance = TRIGRAM_STANCES_ORDER[stanceIndex];
        if (stance) {
          handleStanceChangeWithAnimation(stance);
        }
      },
      [handleStanceChangeWithAnimation],
    ),
    onTechnique: useCallback(
      (index: number) => {
        // Resolved through ControlMapper bindings (default Q-E-R-T-Y-F-G-Z-X-C).
        techniqueSelection.executeTechnique(index);
      },
      [techniqueSelection],
    ),
    onAttack: useCallback(() => {
      // Space (and the attack button) use the selected technique rather than
      // always repeating technique slot 0.
      techniqueSelection.executeTechnique();
    }, [techniqueSelection]),
    onPauseToggle: useCallback(() => {
      if (showPauseMenu) {
        handleResume();
      } else {
        handlePause();
      }
    }, [showPauseMenu, handlePause, handleResume]),
    onOverlayToggle: useCallback(() => {
      setOverlayVisible((prev) => !prev);
    }, []),
    onPerformanceMonitorToggle: useCallback(() => {
      setShowPerformanceMonitor((prev) => !prev);
    }, []),
    onMovementKey: setPlayer1MovementDirection,
    onReleaseMovementKeys: releasePlayer1MovementKeys,
    techniqueCount: techniqueSelection.availableTechniques.length,
    dev: import.meta.env.DEV,
    onAction: useCallback(
      (action: string) => {
        switch (action) {
          case "block":
            handleDefendWithFeedback();
            break;
          case "recovery_quick": {
            executeFallbackRecovery();
            break;
          }
          case "recovery_roll": {
            const player1 = players[0];
            if (balanceSystem.canRecoverWithType(player1, "roll_recovery")) {
              const updatedPlayer = balanceSystem.applyRecoveryCost(
                player1,
                "roll_recovery",
              );
              onPlayerUpdate(0, { stamina: updatedPlayer.stamina });
              player1Animation.transitionTo(AnimationState.RECOVERY_ROLL);
            } else {
              audio.playSFX("menu_error");
              const player1Pos = playerPositions[0];
              feedbackActions.addActionFeedback(
                "blocked",
                "Not enough stamina!",
                "체력 부족!",
                player1Pos,
              );
              executeFallbackRecovery();
            }
            break;
          }
          case "recovery_defensive": {
            player1Animation.transitionTo(AnimationState.RECOVERY_DEFENSIVE);
            break;
          }

          case "stance_side_switch":
            switchSide(PLAYER_ONE_INDEX);
            break;

          // Plain direction keys walk via the movement-keys state; they are
          // not steps and must never reach the step planner.
          case "move_up":
          case "move_down":
          case "move_left":
          case "move_right":
            break;

          default:
            performStep(action);
        }
      },
      [
        handleDefendWithFeedback,
        executeFallbackRecovery,
        balanceSystem,
        player1Animation,
        performStep,
        switchSide,
        players,
        onPlayerUpdate,
        audio,
        feedbackActions,
        playerPositions,
      ],
    ),
    enabled: canControlFighter,
    currentStance: currentStanceIndex,
    playSFX: audio.playSFX,
    currentAnimationState: player1Animation.currentState,
  });

  const handleMobileMove = useDPadKeys();

  const handleMobileAttack = useCallback(() => {
    techniqueSelection.executeTechnique();
  }, [techniqueSelection]);

  const handleMobileBlock = useCallback(
    (eventType: ButtonEventType) => {
      if (eventType === "start") {
        handleDefendWithFeedback();
      }
    },
    [handleDefendWithFeedback],
  );

  const handleMobileSideSwitch = useCallback(() => {
    if (canControlFighter) switchSide(PLAYER_ONE_INDEX);
  }, [canControlFighter, switchSide]);

  const handleMobileStanceChange = useCallback(
    (stanceIndex: number) => {
      const stance = TRIGRAM_STANCES_ORDER[stanceIndex];
      if (stance) {
        handleStanceChangeWithAnimation(stance);
      }
    },
    [handleStanceChangeWithAnimation],
  );

  const handleMobileGesture = useCallback(
    (gesture: GestureEvent) => {
      switch (gesture.type) {
        case "swipe-right":
          if (canControlFighter) performStep("step_right");
          break;
        case "swipe-left":
          if (canControlFighter) performStep("step_left");
          break;
        case "swipe-up":
          techniqueSelection.executeTechnique();
          break;
        case "swipe-down":
          techniqueSelection.executeTechnique();
          break;
        case "two-finger-tap":
          audio.playSFX("menu_select");
          break;
      }
    },
    [techniqueSelection, audio, canControlFighter, performStep],
  );

  const toggleStanceWheel = useCallback(() => {
    setStanceWheelExpanded((prev) => !prev);
  }, []);

  const mobileControlsEnabled =
    isMobile &&
    !isPaused &&
    !showPauseMenu &&
    combatState.roundStarted &&
    !combatState.roundEnded &&
    matchCountdownComplete &&
    !showRoundStart &&
    !combatState.isExecutingTechnique;


  useEffect(() => {
    if (isPaused || timeRemaining > 0 || combatState.roundEnded) return;

    // Single time-up path (handleTimeUp). This effect previously duplicated
    // the logic with different tie handling (ties awarded to player 2 here
    // vs a draw in the timer path) and could double-count the round score
    // when both timers fired in the same tick.
    combatActions.setRoundStarted(false);
    combatActions.setRoundDisplayStatus("end");
    combatAudio.stopCombatMusic(1000);
    handleTimeUpRef.current();
  }, [timeRemaining, combatState.roundEnded, isPaused, combatActions, combatAudio]);

  const executeAIActionCallbackRef = useRef<
    | ((
        action: string,
        targetPos?: Position,
        selectedTechnique?: KoreanTechnique,
        targetVitalPoint?: string,
      ) => boolean)
    | undefined
  >(undefined);

  const { updateDifficultyTarget } = useAICombat({
    player: validPlayers[1],
    opponent: validPlayers[0],
    personality: aiPersonality,
    adaptiveDifficulty,
    isPaused,
    roundStarted: combatState.roundStarted,
    roundEnded: combatState.roundEnded,
    arenaBounds,
    onExecuteAction: (action, targetPos, selectedTechnique, targetVitalPoint) =>
      executeAIActionCallbackRef.current?.(
        action,
        targetPos,
        selectedTechnique,
        targetVitalPoint,
      ) ?? false,
    onStanceChange: handleAIStanceChange,
    onLateralityChange: () => switchSide(1), // AI player (index 1)
    playerLaterality: combatState.playerLaterality[1], // AI's own laterality
    opponentLaterality: combatState.playerLaterality[0], // Opponent (human) laterality
  });

  const [selectedDifficultyTier, setSelectedDifficultyTier] =
    useState<DifficultyTier>(() => adaptiveDifficulty.getDifficultyTier());

  const currentDifficultyTier = selectedDifficultyTier;

  // Publish the current difficulty for the match-end builder.
  useEffect(() => {
    currentDifficultyTierRef.current = currentDifficultyTier;
  }, [currentDifficultyTier]);

  const handleDifficultyChange = useCallback(
    (tier: DifficultyTier) => {
      adaptiveDifficulty.setDifficultyTier(tier);
      setSelectedDifficultyTier(tier);
      updateDifficultyTarget(adaptiveDifficulty.getDifficultyParameters());
    },
    [adaptiveDifficulty, updateDifficultyTarget],
  );

  /**
   * Build and deliver the match-end payload with real tracked statistics.
   *
   * Uses the live fighter states (cumulative match counters), the round
   * tally, the real elapsed fight time, and the difficulty the match was
   * actually fought at. Guarded so the payload is delivered once per match.
   */
  const emitGameEnd = useCallback(
    (winner: 0 | 1) => {
      if (matchEndEmittedRef.current) return;
      matchEndEmittedRef.current = true;

      const [player1, player2] = validPlayersRef.current;
      const score = matchScoreRef.current;
      const roundsPlayed = Math.max(1, internalRoundRef.current);

      const matchStats = buildMatchStatistics({
        players: [player1, player2],
        roundsWon: { player1: score.player1, player2: score.player2 },
        roundsPlayed,
        maxRounds: MATCH_TOTAL_ROUNDS,
        durationSeconds: matchElapsedMsRef.current / 1000,
        winner,
        // Time left on the clock when the fight ended (timer freezes on round end).
        timeRemaining: timerStateRef.current?.timeRemaining ?? 0,
        totalMatches: 1,
        humanWinStreak: winner === 0 ? 1 : 0,
        opponentWinStreak: 0,
      });

      onGameEnd({
        winner,
        matchStats,
        difficulty: currentDifficultyTierRef.current,
      });
    },
    [onGameEnd],
  );

  // Keep the early refs in sync so call sites defined above can invoke them.
  useEffect(() => {
    emitGameEndRef.current = emitGameEnd;
  }, [emitGameEnd]);

  useEffect(() => {
    if (!combatState.roundEnded || internalRound < 1) {
      return;
    }

    const roundsCompleted = internalRound;
    if (roundsCompleted % 2 === 0) {
      const player1 = validPlayersRef.current[0];

      adaptiveDifficulty.updateSkillMetrics({
        hitsLanded: player1.hitsLanded ?? 0,
        totalAttacks: (player1.hitsLanded ?? 0) + (player1.misses ?? 0),
        combosExecuted: player1.combosExecuted ?? player1.maxCombo ?? 0,
        perfectBlockCount: player1.perfectBlocks ?? 0,
        // No reaction-time instrumentation exists on PlayerState; 0 tells
        // AdaptiveDifficulty to keep its previous estimate instead of
        // blending toward a fabricated constant every round.
        avgReactionTimeMs: 0,
        vitalPointsHit: player1.vitalPointHits ?? 0,
        effectiveStanceChanges: player1StanceChangeCountRef.current,
        damageDealt: player1.totalDamageDealt ?? 0,
        damageTaken: player1.totalDamageReceived ?? 0,
      });

      const newParams = adaptiveDifficulty.getDifficultyParameters();
      updateDifficultyTarget(newParams);

      if (import.meta.env.DEV) {
        const tier = adaptiveDifficulty.getDifficultyTier();
        console.log(
          `[DEV] Difficulty adjusted after round ${roundsCompleted}, new tier: ${tier}`,
        );
      }
    }
  }, [
    combatState.roundEnded,
    internalRound,
    adaptiveDifficulty,
    updateDifficultyTarget,
  ]);

  const executeAIActionCallback = useCallback(
    (
      action: string,
      targetPos?: Position,
      selectedTechnique?: KoreanTechnique,
      targetVitalPoint?: string,
    ): boolean => {
      const aiPlayer = validPlayers[1];
      if (isPaused || !combatState.roundStarted || combatState.roundEnded || aiPlayer.health <= 0 ||
          aiPlayer.isStunned || aiPlayer.combatState === CombatState.STUNNED ||
          aiPlayer.combatState === CombatState.GRAPPLED) return false;
      const strikes = ["attack", "counter", "technique", "combo"].includes(action);
      if (strikes && !player2Animation.canTransitionTo(AnimationState.ATTACK)) {
        return false;
      }
      switch (action) {
        case "attack":
        case "counter": {
          if (!handleAIAttack(selectedTechnique, targetVitalPoint)) return false;
          const animationType =
            resolveTechniqueCombatAnimationType(selectedTechnique) ??
            AnimationType.JAB;
          const visual = getCombatAttackVisual(selectedTechnique?.id, animationType);
          setPlayer2AttackAnimation(visual.animationName);
          setPlayer2TechniqueId(selectedTechnique?.id);
          setPlayer2AttackType(animationType);
          setPlayer2AttackDuration(visual.duration);
          setPlayer2PlaybackKey((k) => k + 1);
          player2Animation.transitionToAttack(visual.duration);
          if (action === "counter") {
            addCombatMessage("AI 반격!", "AI Counter!");
          }
          return true;
        }
        case "defend":
          if (!player2Animation.transitionTo(AnimationState.DEFEND)) return false;
          return handleAIDefend();
        case "technique":
        case "combo": {
          // Mirror handleAITechnique timing: special technique peaks at its own
          // animationType (SPINNING_HOOK peakTime when undefined); when AI lacks
          // the special's ki/stamina it delegates to handleAIAttack(undefined) (JAB).
          const specKiCost = selectedTechnique?.kiCost ?? 10;
          const specStaminaCost = selectedTechnique?.staminaCost ?? 15;
          const specialRuns =
            aiPlayer.ki >= specKiCost && aiPlayer.stamina >= specStaminaCost;
          if (!handleAITechnique(selectedTechnique, targetVitalPoint)) return false;
          const animationType = specialRuns
            ? resolveTechniqueCombatAnimationType(selectedTechnique) ??
              AnimationType.SPINNING_HOOK
            : AnimationType.JAB;
          const visual = getCombatAttackVisual(specialRuns ? selectedTechnique?.id : undefined, animationType);
          setPlayer2AttackAnimation(visual.animationName);
          setPlayer2TechniqueId(specialRuns ? selectedTechnique?.id : undefined);
          setPlayer2AttackType(animationType);
          setPlayer2AttackDuration(visual.duration);
          setPlayer2PlaybackKey((k) => k + 1);
          player2Animation.transitionToAttack(visual.duration);
          return true;
        }
        case "approach":
        case "retreat":
        case "circle":
          return targetPos ? moveAIPlayer(targetPos) : false;
        case "feint":
          {
            const playerPos = validPlayers[0].position;
            const aiPos = validPlayers[1].position;
            const fdx = aiPos.x - playerPos.x;
            const fdy = aiPos.y - playerPos.y;
            const fdist = Math.hypot(fdx, fdy) || 1;
            const feintRangeMeters = 1.15;
            const feintPos = {
              x:
                playerPos.x +
                (fdx / fdist) * feintRangeMeters +
                (Math.random() - 0.5) * 0.2,
              y:
                playerPos.y +
                (fdy / fdist) * feintRangeMeters +
                (Math.random() - 0.5) * 0.2,
            };
            if (!moveAIPlayer(feintPos)) return false;
            addCombatMessage("AI 페인트", "AI Feint");

            setTimeout(() => {
              if (
                !combatState.roundEnded &&
                combatState.roundStarted &&
                validPlayers.length >= 2
              ) {
                const currentPlayerPos = validPlayers[0].position;
                const currentAiPos = validPlayers[1].position;
                const dx = currentAiPos.x - currentPlayerPos.x;
                const dy = currentAiPos.y - currentPlayerPos.y;
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                const retreatDistanceMeters = 1.2;
                const halfWidth = arenaBounds.worldWidthMeters / 2;
                const halfDepth = arenaBounds.worldDepthMeters / 2;
                const retreatPos = {
                  x: Math.max(
                    -halfWidth + 0.5, // 0.5m from edge
                    Math.min(
                      halfWidth - 0.5,
                      currentPlayerPos.x + (dx / dist) * retreatDistanceMeters,
                    ),
                  ),
                  y: Math.max(
                    -halfDepth + 0.5, // 0.5m from edge
                    Math.min(
                      halfDepth - 0.5,
                      currentPlayerPos.y + (dy / dist) * retreatDistanceMeters,
                    ),
                  ),
                };
                moveAIPlayer(retreatPos);
              }
            }, 200);
            return true;
          }
        case "idle":
          return true;
        default:
          return false;
      }
    },
    [
      isPaused,
      handleAIAttack,
      handleAIDefend,
      handleAITechnique,
      moveAIPlayer,
      addCombatMessage,
      validPlayers,
      arenaBounds,
      combatState.roundEnded,
      combatState.roundStarted,
      player2Animation,
    ],
  );

  useLayoutEffect(() => {
    executeAIActionCallbackRef.current = executeAIActionCallback;
  }, [executeAIActionCallback]);

  useEffect(() => {
    if (combatState.roundEnded && validPlayers.length === 2) {
      const player = validPlayers[0];
      const totalAttacks = (player.hitsLanded ?? 0) + (player.misses ?? 0);

      if (totalAttacks === 0) return;

      adaptiveDifficulty.updateSkillMetrics({
        hitsLanded: player.hitsLanded ?? 0,
        totalAttacks,
        combosExecuted: player.combosExecuted ?? player.maxCombo ?? 0,
        perfectBlockCount: player.perfectBlocks ?? 0,
        avgReactionTimeMs: 0,
        vitalPointsHit: player.vitalPointHits ?? 0,
        effectiveStanceChanges: player1StanceChangeCountRef.current,
        damageDealt: player.totalDamageDealt ?? 0,
        damageTaken: player.totalDamageReceived ?? 0,
      });
    }
  }, [combatState.roundEnded, adaptiveDifficulty, validPlayers]);

  const checkGameEnd = useCallback(() => {
    if (combatState.roundEnded || roundEndHandledRef.current) return;

    const p1Defeated = validPlayers[0].health <= 0;
    const p2Defeated = validPlayers[1].health <= 0;

    if (p1Defeated || p2Defeated) {
      roundEndHandledRef.current = true;
      combatActions.setRoundEnded(true);
      combatActions.setRoundStarted(false);
      combatActions.setRoundDisplayStatus("ko");
      const winner = p1Defeated ? 1 : 0;
      const roundWinner = validPlayers[winner];

      updateMatchScore(winner);

      addCombatMessage(
        p1Defeated ? "플레이어 1 패배" : "플레이어 1 승리!",
        p1Defeated ? "Player 1 Defeated" : "Player 1 Victory!",
      );

      setTimeout(() => {
        startTransition(roundWinner, internalRound);
      }, 1500);
    }
  }, [
    validPlayers,
    addCombatMessage,
    combatState.roundEnded,
    combatActions,
    internalRound,
    startTransition,
    updateMatchScore,
  ]);

  useEffect(() => {
    checkGameEnd();
  }, [player1Health, player2Health, checkGameEnd]);

  const player1MovementState = useMemo(() => {
    if (!validPlayers[0]?.bodyPartHealth) {
      return {
        statusText: { korean: "정상", english: "Normal" },
        isLimping: false,
        isSevereLimp: false,
      };
    }

    const result = injuryMovementModifier.calculateMovementSpeed(
      1.0,
      validPlayers[0].bodyPartHealth,
      validPlayers[0].currentStance ?? TrigramStance.GEON,
      validPlayers[0].pain ?? 0,
    );

    return {
      statusText: result.statusText,
      isLimping: result.isLimping,
      isSevereLimp: result.isSevereLimp,
      speedMultiplier: result.speedMultiplier,
    };
  }, [validPlayers]);

  const player2MovementState = useMemo(() => {
    if (!validPlayers[1]?.bodyPartHealth) {
      return {
        statusText: { korean: "정상", english: "Normal" },
        isLimping: false,
        isSevereLimp: false,
      };
    }

    const result = injuryMovementModifier.calculateMovementSpeed(
      1.0,
      validPlayers[1].bodyPartHealth,
      validPlayers[1].currentStance ?? TrigramStance.GEON,
      validPlayers[1].pain ?? 0,
    );

    return {
      statusText: result.statusText,
      isLimping: result.isLimping,
      isSevereLimp: result.isSevereLimp,
      speedMultiplier: result.speedMultiplier,
    };
  }, [validPlayers]);

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        position: "relative",
        backgroundColor: toHexColor(KOREAN_COLORS.UI_BACKGROUND_DARK),
        overflow: "hidden", // Prevent content from extending beyond container
      }}
      data-testid="combat-screen"
    >
      {/* Three.js Canvas for 3D rendering */}
      <Canvas
        style={{ width: `${width}px`, height: `${height}px` }}
        camera={{
          position: cameraConfig.position,
          fov: cameraConfig.fov,
          near: cameraConfig.near,
          far: cameraConfig.far,
        }}
        gl={{
          antialias: renderConfig.antialias,
          alpha: false,
          powerPreference: "high-performance",
          failIfMajorPerformanceCaveat: false,
        }}
        dpr={renderConfig.dpr}
        shadows={false} // Soft fighter contact shadows also work on mobile.
        onCreated={({ gl }) => {
          gl.setClearColor(theme.colors.UI_BACKGROUND_DARK, 1);
        }}
      >
        <CombatFighterCamera
          first={player1Position3D}
          second={player2Position3D}
          fov={cameraConfig.fov}
          worldWidth={arenaBounds.worldWidthMeters}
          worldDepth={arenaBounds.worldDepthMeters}
        />

        {/* Adaptive Quality Wrapper monitors FPS and adjusts quality */}
        <AdaptiveQualityWrapper
          enabled={shouldEnableAdaptiveQuality}
          isMobile={isMobile}
        >
          {/* Performance overlay (dev mode) - controlled by showPerformanceOverlay prop */}
          {showPerformanceOverlay && !isMobile && !showPerformanceMonitor && (
            <PerformanceOverlay3D />
          )}

          {/* Combat Arena 3D Environment - bespoke dojang per opponent archetype */}
          <CombatArena3D
            worldWidthMeters={arenaBounds.worldWidthMeters}
            worldDepthMeters={arenaBounds.worldDepthMeters}
            performanceTier={getPerformanceTier(width, isMobile)}
            activeStance={validPlayers[0].currentStance}
            opponentArchetype={validPlayers[1].archetype}
          />

          {/* Animation updater - updates both player animations at 60fps */}
          <AnimationUpdater
            player1Animation={player1Footwork.animation}
            player2Animation={player2Footwork.animation}
            onFrame={player2Glide.advance}
          />

          {/* Acceleration updater - tracks player 1 movement time and updates speed */}
          <AccelerationUpdater
            isMoving={player1IsMoving}
            velocity={player1Velocity}
            movementTimeRef={player1MovementTimeRef}
            lastDirectionRef={player1LastDirectionRef}
            onSpeedUpdate={setPlayer1AccelerationBasedSpeed}
            walkSpeed={player1WalkRunSpeeds.walkSpeed}
            runSpeed={player1WalkRunSpeeds.runSpeed}
          />

          {/* Player 1 (Human) */}
          <Player3DWithTransitions
            {...convertPlayerStateToProps(
              validPlayers[0],
              player1PositionWithAttackMovement,
              player1Rotation,
              {
                isMobile,
                facing: "right",
                opponentPosition: player2PositionWithAttackMovement,
                showDetails: false,
              },
            )}
            currentAnimation={animationStateToPlayerAnimation(
              player1Animation.currentState,
            )}
            attackAnimation={player1AttackAnimation}
            playbackKey={player1PlaybackKey}
            laterality={combatState.playerLaterality[0]}
            moveDirection={player1Footwork.moveDirection}
            movementSpeed={
              player1Velocity
                ? Math.hypot(player1Velocity.x, player1Velocity.y)
                : 0
            }
            injuries={player1Injuries}
            enableTransitionEffects={!isMobile}
            enableStanceSymbol={false}
            enableStanceAudio={true}
          >
            {/* Vital-point overlay bone-tracks inside the fighter */}
            {overlayVisible && (
              <VitalPointMarkers3D
                visible={overlayVisible}
                severityFilter={severityFilters}
                regionFilter={regionFilter}
                searchQuery={searchQuery}
                showLabels={showLabels}
                scale={scale}
                animated={animated}
                physicalAttributes={validPlayers[0].physicalAttributes}
              />
            )}
          </Player3DWithTransitions>

          {/* Player 2 (AI) */}
          <Player3DWithTransitions
            {...convertPlayerStateToProps(
              validPlayers[1],
              player2PositionWithAttackMovement,
              player2Rotation,
              {
                isMobile,
                facing: "right",
                opponentPosition: player1PositionWithAttackMovement,
                showDetails: false,
              },
            )}
            currentAnimation={animationStateToPlayerAnimation(
              player2Animation.currentState,
            )}
            attackAnimation={player2AttackAnimation}
            playbackKey={player2PlaybackKey}
            laterality={combatState.playerLaterality[1]}
            moveDirection={player2Footwork.moveDirection}
            movementSpeed={player2Glide.speed}
            injuries={player2Injuries}
            enableTransitionEffects={!isMobile}
            enableStanceSymbol={false}
            enableStanceAudio={true}
          >
            {/* Player 2 uses the same live, bone-attached anatomy overlay. */}
            {overlayVisible && (
              <VitalPointMarkers3D
                visible={overlayVisible}
                severityFilter={severityFilters}
                regionFilter={regionFilter}
                searchQuery={searchQuery}
                showLabels={showLabels}
                scale={scale}
                animated={animated}
                physicalAttributes={validPlayers[1].physicalAttributes}
                selectedPoint={selectedVitalPoint}
                onPointClick={setSelectedVitalPoint}
              />
            )}
          </Player3DWithTransitions>

          {/* Movement Status Indicators - Korean/English Bilingual */}
          {/* Player 1 Movement Status */}
          {(player1MovementState.isLimping ||
            player1MovementState.isSevereLimp) && (
            <Html
              position={[
                player1Position3D[0],
                player1Position3D[1] + 2.5,
                player1Position3D[2],
              ]}
              center
              data-testid="player1-movement-status"
            >
              <div
                style={{
                  fontSize: isMobile ? "12px" : "14px",
                  color: player1MovementState.isSevereLimp
                    ? toHexColor(KOREAN_COLORS.TEXT_ERROR)
                    : toHexColor(KOREAN_COLORS.ACCENT_GOLD),
                  fontFamily: FONT_FAMILY.KOREAN,
                  fontWeight: "bold",
                  textShadow: "0 0 4px rgba(0,0,0,0.8)",
                  background: "rgba(0, 0, 0, 0.6)",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  whiteSpace: "nowrap",
                }}
              >
                {player1MovementState.statusText.korean} |{" "}
                {player1MovementState.statusText.english}
              </div>
            </Html>
          )}

          {/* Player 2 Movement Status */}
          {(player2MovementState.isLimping ||
            player2MovementState.isSevereLimp) && (
            <Html
              position={[
                player2Position3D[0],
                player2Position3D[1] + 2.5,
                player2Position3D[2],
              ]}
              center
              data-testid="player2-movement-status"
            >
              <div
                style={{
                  fontSize: isMobile ? "12px" : "14px",
                  color: player2MovementState.isSevereLimp
                    ? toHexColor(KOREAN_COLORS.TEXT_ERROR)
                    : toHexColor(KOREAN_COLORS.ACCENT_GOLD),
                  fontFamily: FONT_FAMILY.KOREAN,
                  fontWeight: "bold",
                  textShadow: "0 0 4px rgba(0,0,0,0.8)",
                  background: "rgba(0, 0, 0, 0.6)",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  whiteSpace: "nowrap",
                }}
              >
                {player2MovementState.statusText.korean} |{" "}
                {player2MovementState.statusText.english}
              </div>
            </Html>
          )}

          {/* Trauma Overlays - Injury Visualization (외상 오버레이 - 부상 시각화) */}
          {/* Player 1 Injuries */}
          <TraumaOverlay3D
            playerId="player"
            health={validPlayers[0].health}
            injuries={player1Injuries}
            characterPosition={player1Position3D}
            isMobile={isMobile}
            showFractures={true}
          />

          {/* Player 2 fractures */}
          <TraumaOverlay3D
            playerId="enemy"
            health={validPlayers[1].health}
            injuries={player2Injuries}
            characterPosition={player2Position3D}
            isMobile={isMobile}
            showFractures={true}
          />

          {/* Hit Effects */}
          <HitEffects3D
            effects={combatState.hitEffects}
            onEffectComplete={handleEffectComplete}
            arenaBounds={arenaBounds}
          />

          {/* Combat Particle Effects - Blood viscosity, organ damage, audio (전투 입자 효과) */}
          <CombatParticleEffects3D
            hitEffects={combatState.hitEffects}
            enabled={true}
            isMobile={isMobile}
          />

          {/* Counter-opportunity window: surfaces the opponent's limb-exposure
              window (the same window CombatSystem uses for its damage
              multiplier) so the player can time counters. Previously this
              mechanic was invisible during live play. */}
          <VulnerabilityWindowHUD
            technique={validPlayers[1].currentTechnique ?? undefined}
            techniqueStartedAt={validPlayers[1].currentTechniqueStartedAt}
            isMobile={isMobile}
          />

          {/* Grapple grip meters + struggle particles (grip state and escape
              hint were previously invisible during live grappling) */}
          {validPlayers[0].grappleControl && (
            <GrapplingIndicator3D
              grappleControl={validPlayers[0].grappleControl}
              characterPosition={{
                x: player1Position3D[0],
                y: player1Position3D[1],
                z: player1Position3D[2],
              }}
              isController={
                validPlayers[0].grappleControl.controllerId === validPlayers[0].id
              }
              isMobile={isMobile}
            />
          )}
          {validPlayers[1].grappleControl && (
            <GrapplingIndicator3D
              grappleControl={validPlayers[1].grappleControl}
              characterPosition={{
                x: player2Position3D[0],
                y: player2Position3D[1],
                z: player2Position3D[2],
              }}
              isController={
                validPlayers[1].grappleControl.controllerId === validPlayers[1].id
              }
              isMobile={isMobile}
            />
          )}

          {/* Vital Point Overlay - markers render inside each fighter (see
              Player3DWithTransitions children) so they bone-track; only the
              overlay controls remain as siblings here */}
          {overlayVisible && (
            <>
              {/* Vital Point Overlay Controls - only visible when overlay is active */}
              <VitalPointOverlayControlsHtml
                screenPosition={
                  isMobile && mobileLayout
                    ? {
                        top: `${arenaBounds.y}px`,
                        left: `${layoutConstants.padding}px`,
                        bottom: `${mobileLayout.bottomBandHeight + 8}px`,
                      }
                    : {
                        top: `${arenaBounds.y}px`,
                        left: `${layoutConstants.padding}px`,
                      }
                }
                visible={overlayVisible}
                onVisibleChange={setOverlayVisible}
                severityFilters={severityFilters}
                onSeverityFiltersChange={setSeverityFilters}
                regionFilter={regionFilter}
                onRegionFilterChange={setRegionFilter}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                showLabels={showLabels}
                onShowLabelsChange={setShowLabels}
                animated={animated}
                onAnimatedChange={setAnimated}
                scale={scale}
                onScaleChange={setScale}
                isMobile={isMobile}
              />
            </>
          )}

          {/* Action Feedback - Damage Numbers */}
          <DamageNumbers
            damages={feedbackState.damageNumbers}
            isMobile={isMobile}
            arenaBounds={arenaBounds}
          />

          {/* Action Feedback - Action Indicators */}
          <ActionFeedback
            feedbacks={feedbackState.actionFeedbacks}
            isMobile={isMobile}
            arenaBounds={arenaBounds}
          />

          {/* Combo Counter */}
          <ComboCounter combo={feedbackState.comboCount} isMobile={isMobile} />

          {/* Technique Name Display */}
          {feedbackState.currentTechnique && (
            <TechniqueName
              korean={feedbackState.currentTechnique.korean}
              english={feedbackState.currentTechnique.english}
              isMobile={isMobile}
              onComplete={() => feedbackActions.hideTechnique()}
            />
          )}

          {/* Performance Overlay (Development Only) - Toggle with P key */}
          {import.meta.env.DEV && showPerformanceMonitor && (
            <PerformanceOverlay3D visible={true} />
          )}

          {/* Visual Feedback Components for Keyboard Controls */}
          <StanceChangeIndicator
            currentStance={currentStanceIndex}
            previousStance={previousStance}
            isMobile={isMobile}
          />

          <KeyboardHints
            visible={showHints}
            currentStance={currentStanceIndex}
            isMobile={isMobile}
          />

          <InputBufferDisplay queuedInputs={queuedInputs} isMobile={isMobile} />

          {/* 3D Balance Indicators - Positioned below top HUD, to the right of side HUDs */}
          {/* Player 1 Balance Indicator - Upper left area, below top HUD */}
          {validPlayers[0] && (
            <BalanceIndicatorOverlayHtml
              player={validPlayers[0] as BalancePlayerState}
              currentTime={currentTime}
              position={[
                -2.5, // Left side of arena (to the right of left HUD in 3D space)
                2.5, // Upper area (below top HUD)
                -1.0, // Slightly forward toward camera
              ]}
              isMobile={isMobile}
            />
          )}

          {/* Player 2 Balance Indicator - Upper right area, below top HUD */}
          {validPlayers[1] && (
            <BalanceIndicatorOverlayHtml
              player={validPlayers[1] as BalancePlayerState}
              currentTime={currentTime}
              position={[
                2.5, // Right side of arena (to the left of right HUD in 3D space)
                2.5, // Upper area (below top HUD)
                -1.0, // Slightly forward toward camera
              ]}
              isMobile={isMobile}
            />
          )}

          {/* Performance Monitoring - FPS display (dev mode, toggle with P key) */}
          {process.env.NODE_ENV === "development" && showPerformanceMonitor && (
            <FPSMonitor
              enabled={true}
              warningThreshold={50}
              criticalThreshold={30}
            />
          )}
        </AdaptiveQualityWrapper>

        {/* Post-processing Effects - desktop high tier only for Android WebGL stability */}
        {renderConfig.postProcessing && <ArenaPostProcessing />}
      </Canvas>

      {/* Html UI Overlays (positioned absolutely over Canvas) */}
      <HUDScaleProvider scale={positionScale}>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: Z_INDEX.HUD,
            overflow: "clip",
          }}
        >
          {/* Desktop top HUD. Mobile uses CombatMobileHUD's compact grid. */}
          {!isMobile && (
            <CombatTopHUD
              width={width}
              height={height}
              isMobile={false}
              positionScale={positionScale}
              currentRound={internalRound}
              totalRounds={MATCH_TOTAL_ROUNDS}
              timerState={timerState}
              showTimer={
                combatState.roundStarted &&
                !combatState.roundEnded &&
                matchCountdownComplete &&
                !showRoundStart
              }
              onReturnToMenu={onReturnToMenu}
              isPaused={isPaused || showPauseMenu}
              opponentArchetype={validPlayers[1].archetype}
              activeStance={validPlayers[0].currentStance}
            />
          )}

          {/* Left HUD - Player 1 stats.
              On mobile, side HUDs occlude the 3D arena in both portrait and
              landscape; collapse them away so the arena stays fully visible.
              Player status remains available via CombatPortraitStatusStrip and
              bottom combat controls. */}
          {!isMobile && (
            <CombatLeftHUD
              width={width}
              height={height}
              isMobile={isMobile}
              positionScale={positionScale}
              player={validPlayers[0]}
              laterality={combatState.playerLaterality[0]}
              isInGuard={player1Animation.isInStanceGuard()}
              speedModifiers={player1SpeedModifiers}
            />
          )}

          {/* Right HUD - Player 2/AI stats with difficulty indicator */}
          {!isMobile && (
            <>
              <div
                style={{
                  position: "absolute",
                  top: 12,
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: 40,
                  pointerEvents: "auto",
                }}
              >
                <DifficultySelector
                  value={currentDifficultyTier}
                  onChange={handleDifficultyChange}
                  compact
                />
              </div>
              <CombatRightHUD
                width={width}
                height={height}
                isMobile={isMobile}
                positionScale={positionScale}
                player={validPlayers[1]}
                laterality={combatState.playerLaterality[1]}
                speedModifiers={player2SpeedModifiers}
                difficultyTier={currentDifficultyTier}
              />
            </>
          )}

          {/* Desktop bottom HUD - Technique bar, volume, messages. */}
          {!isMobile && (
            <CombatBottomHUD
              width={width}
              height={height}
              isMobile={false}
              positionScale={positionScale}
              visible={
                combatState.roundStarted &&
                !combatState.roundEnded &&
                matchCountdownComplete &&
                !showRoundStart
              }
              techniques={techniqueSelection.availableTechniques}
              player={validPlayers[0]}
              selectedIndex={techniqueSelection.selectedIndex}
              cooldowns={cooldownsMap}
              onTechniqueSelect={techniqueSelection.selectTechnique}
              combatMessages={combatState.combatMessages}
            />
          )}

          {/* One responsive mobile HUD owns status, techniques and controls. */}
          {isMobile && mobileLayout && (
            <CombatMobileHUD
              width={width}
              height={height}
              positionScale={positionScale}
              player1={validPlayers[0]}
              player2={validPlayers[1]}
              currentRound={internalRound}
              totalRounds={MATCH_TOTAL_ROUNDS}
              timerState={timerState}
              showTimer={
                combatState.roundStarted &&
                !combatState.roundEnded &&
                matchCountdownComplete &&
                !showRoundStart
              }
              onReturnToMenu={onReturnToMenu}
              techniques={techniqueSelection.availableTechniques}
              player={validPlayers[0]}
              selectedIndex={techniqueSelection.selectedIndex}
              cooldowns={cooldownsMap}
              onTechniqueSelect={techniqueSelection.selectTechnique}
              combatMessages={combatState.combatMessages}
              score={matchScore}
              paused={showPauseMenu}
              onPause={handlePause}
              overlayVisible={overlayVisible}
              onToggleOverlay={handleToggleOverlay}
              mobile={{
                onMove: handleMobileMove,
                onAttack: handleMobileAttack,
                onBlock: handleMobileBlock,
                onSwitchSide: handleMobileSideSwitch,
                onStanceChange: handleMobileStanceChange,
                onToggleStanceWheel: toggleStanceWheel,
                onGesture: handleMobileGesture,
                currentStance: currentStanceIndex,
                stanceWheelExpanded,
                disabled: !mobileControlsEnabled,
              }}
            />
          )}

          {/* Player State Visual Indicators */}
          {/* Player 1 State Overlay - includes consciousness blur, pain vignette, etc.
              In portrait mobile the arena is already rendered in a compressed 3:4
              aspect ratio, so halve the fullscreen vignette/blur/flash intensity
              to avoid further obscuring the scene. */}
          <PlayerStateOverlayHtml
            pain={validPlayers[0].pain}
            balanceState={getBalanceState(validPlayers[0].balance)}
            position="left"
            consciousness={validPlayers[0].consciousness}
            bloodLoss={player1BloodLoss}
            stamina={validPlayers[0].stamina}
            isMobile={isMobile}
            intensityScale={isMobile && isPortrait ? 0.5 : 1}
          />

          {/* Note: Player 2 (AI) does not get fullscreen state overlays like consciousness blur */}
          {/* as those effects would incorrectly affect the player's view */}

          {/* Breathing indicators are rendered inside each side HUD's PlayerHUD */}

          {/* Pause Menu Overlay */}
          {(isPaused || showPauseMenu) && (
            <PauseMenu
              onResume={handleResume}
              onRestart={handleRestart}
              onReturnToMenu={onReturnToMenu}
              isMobile={isMobile}
              difficulty={currentDifficultyTier}
              onDifficultyChange={handleDifficultyChange}
            />
          )}
        </div>
      </HUDScaleProvider>

      {/* Round Announcement Overlay */}
      {showAnnouncement && roundWinner && (
        <RoundAnnouncement
          roundNumber={transitionRoundNumber}
          roundWinner={roundWinner}
          currentScore={matchScore}
          roundStats={{
            damageDealt: roundWinner.totalDamageDealt ?? 0,
            hitsLanded: roundWinner.hitsLanded ?? 0,
            vitalPointsHit: roundWinner.vitalPointHits ?? 0,
            accuracy: calculateAccuracy(roundWinner),
          }}
          onCountdownComplete={() => {
            if (matchScore.player1 >= 2 || matchScore.player2 >= 2) {
              const winner = matchScore.player1 >= 2 ? 0 : 1;
              emitGameEndRef.current(winner as 0 | 1);
            } else {
              skipCountdown();
            }
          }}
          onSkip={() => {
            if (matchScore.player1 >= 2 || matchScore.player2 >= 2) {
              const winner = matchScore.player1 >= 2 ? 0 : 1;
              emitGameEndRef.current(winner as 0 | 1);
            } else {
              skipCountdown();
            }
          }}
          isMobile={isMobile}
          totalRounds={MATCH_TOTAL_ROUNDS}
        />
      )}

      {/* Match Start Countdown Overlay - only shows once at match start */}
      {showMatchCountdown && !hasShownMatchCountdown && (
        <MatchCountdown
          onComplete={() => {
            setHasShownMatchCountdown(true);
            setShowMatchCountdown(false);
            setMatchCountdownComplete(true);
            startRound();
          }}
          isMobile={isMobile}
          showSkip={false}
        />
      )}

      {/* Round Start Announcement for subsequent rounds */}
      {/* Note: showRoundStart is only set to true after round 1 ends, so no need for internalRound > 1 check */}
      {showRoundStart && (
        <RoundStartAnnouncement
          roundNumber={internalRound}
          duration={2}
          onComplete={() => {
            if (import.meta.env.DEV) {
              console.log(
                "[DEV] Round start announcement complete for round",
                internalRound,
              );
            }
            setShowRoundStart(false);
            startRound();
          }}
          isMobile={isMobile}
        />
      )}

      {/* Round Display Status - Brief status messages */}
      {contentReady && combatState.roundDisplayStatus && (
        <RoundDisplayStatus
          status={combatState.roundDisplayStatus}
          isMobile={isMobile}
        />
      )}

    </div>
  );
};

export default CombatScreen3D;
