/**
 * TrainingScreen3D - Three.js-based training screen
 *
 * Refactored to use consolidated hooks matching CombatScreen architecture.
 * Provides 3D training dummy with vital point targeting and UI overlays.
 *
 * UI Rendering: All HUD elements are rendered in an absolute-positioned div
 * OUTSIDE the Canvas, matching CombatScreen's reliable rendering pattern.
 * This eliminates the need for Html overlays inside Three.js and ensures
 * HUDs appear immediately without waiting for Canvas initialization.
 *
 * Architecture (Consolidated in PR #1394 + Issue #1398):
 * - TrainingLeftHUD: Anatomy controls, guard indicator
 * - TrainingRightHUD: Training stats, mode selector, vital point selection
 * - TrainingTopHUD: Training controls, archetype selector, return button
 * - TrainingBottomHUD: Technique bar, feedback messages, mobile controls
 * - VitalPointOverlayControlsPure: Vital point overlay controls (pure DOM)
 *
 * All UI components render as pure DOM in the HUD overlay div (lines 1230+).
 * NO Html components from @react-three/drei are used inside the Canvas.
 * This ensures clean separation of 3D rendering and UI layers.
 *
 * @korean 훈련화면3D - 훈련 상태 훅을 사용한 리팩토링된 3D 훈련 화면
 */

import { Canvas } from "@react-three/fiber";
import type { Technique } from "../../../types";
import { AccelerationUpdater } from "../../../systems/movement/helpers/AccelerationUpdater";
import {
  isRunningSpeed,
} from "../../../systems/movement/helpers/accelerationUtils";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAudio } from "../../../audio/AudioProvider";
import { useCombatAudio } from "../../screens/combat/hooks/useCombatAudio";
import { usePlayerAnimation } from "../../../hooks/usePlayerAnimation";
import { useDPadKeys } from "../../../hooks/useDPadKeys";
import {
  getFacing,
  getKeyHeading,
  isCommitted,
  useFighterFootwork,
} from "../../../hooks/useFighterFootwork";
import { getStepSpec } from "../../../systems/movement/StepMotion";
import { useCombatInputRouter } from "../../../hooks/useCombatInputRouter";
import { useTechniqueSelection } from "../../../hooks/useTechniqueSelection";
import { GestureEvent } from "../../../hooks/useTouchControls";
import { useWebGLContextLossHandler } from "../../../hooks/useWebGLContextLossHandler";
import { PlayerState } from "../../../systems";
import {
  AnimationEvents,
  AnimationState,
  TARGET_ANIMATION_FPS,
} from "../../../systems/animation";
import {
  MovementType,
  SpeedModifierSystem,
} from "../../../systems/physics/SpeedModifierSystem";
import { TRIGRAM_STANCES_ORDER } from "../../../systems/trigram/types";
import {
  CombatState,
  PlayerArchetype,
  Position,
} from "../../../types";
import { getPerformanceSettings, getPerformanceTier } from "../../../types/constants";
import { getMobileControlsBottom } from "../../../types/constants/layout";
import { Z_INDEX } from "../../../types/LayoutTypes";
import {
  BASE_RUN_SPEED_MPS,
  BASE_WALK_SPEED_MPS,
  DEFAULT_BODY_RADIUS_METERS,
} from "../../../types/physicsConstants";
import { usePlayerMovement } from "../../../utils/inputSystem";
import { calculateDistance3D } from "../../../utils/math";
import { getHUDPositionScale } from "../../../utils/responsiveLayoutHelpers";
import { createCameraConfig } from "../../../utils/sharedPhysicsConfig";
import {
  animationStateToPlayerAnimation,
  convertPlayerStateToProps,
} from "../../../utils/player3DHelpers";
import { useKoreanTheme } from "../../shared/base/useKoreanTheme";
import {
  GestureRecognizerPure,
  MobileControlsOverlay,
  StanceWheelPure,
} from "../../shared/mobile";
import type { ButtonEventType } from "../../shared/mobile/usePressControls";
import { getMobileControlMetrics } from "../../../utils/mobileControlLayout";
import {
  Player3DWithTransitions,
  VitalPointMarkers3D,
  type BodyRegionFilter,
} from "../../shared/three";
import { getArchetypePhysicalAttributes } from "../../../data/archetypePhysicalAttributes";
import { StanceChangeIndicator } from "../../shared/three/indicators/StanceChangeIndicator";
import { ArenaPostProcessing } from "../../shared/three/scene/ArenaPostProcessing";
import { CombatArena3D } from "../../shared/three/scene/CombatArena3D";
import { VitalPointOverlayControlsPure } from "../../shared/ui/VitalPointOverlayControlsPure";
import { HUDScaleProvider } from "../../shared/ui/HUDScaleContext";
import AnatomyOverlay3D from "./components/AnatomyOverlay3D";
import { ANATOMY_LAYER_ORDER, type AnatomyLayer } from "./components/anatomyLayers";
import AnatomyControlsOverlayHtml from "./components/AnatomyControlsOverlayHtml";
import FootPlacementMarkers3D from "./components/FootPlacementMarkers3D";
import { getFootworkMarkers } from "./footworkMarkers";
import HitFeedbackEffect3D from "./components/HitFeedbackEffect3D";
import TrainingDummy3D from "./components/TrainingDummy3D";
import {
  TrainingBottomHUD,
  TrainingLeftHUD,
  TrainingRightHUD,
  TrainingTopHUD,
} from "./components/hud";
import { getTrainingTechnique, useTrainingActions, type TrainingAttack } from "./hooks/useTrainingActions";
import { useTrainingLayout } from "./hooks/useTrainingLayout";
import useTrainingState from "./hooks/useTrainingState";
import { AnimationUpdater } from "../combat/helpers/AnimationUpdater";
import { CombatFighterCamera } from "../combat/helpers/CombatFighterCamera";
import { KeyboardHints } from "../combat/components/controls/KeyboardHints";
import { InputBufferDisplay } from "../combat/components/indicators/InputBufferDisplay";

/**
 * Props for the TrainingScreen3D component
 */
export interface TrainingScreen3DProps {
  /** Callback to update player state */
  readonly onPlayerUpdate: (updates: Partial<PlayerState>) => void;
  /** Callback when returning to menu */
  readonly onReturnToMenu: () => void;
  /** Canvas width in pixels. Defaults to 1200 */
  readonly width?: number;
  /** Canvas height in pixels. Defaults to 800 */
  readonly height?: number;
  /** Initial archetype from IntroScreen selection. Defaults to MUSA */
  readonly initialArchetype?: PlayerArchetype;
}

/**
 * TrainingScreen3D Component
 * Three.js-based training screen with 3D dummy and Html UI
 *
 * Uses consolidated hooks for state management matching CombatScreen architecture.
 */
export const TrainingScreen3D: React.FC<TrainingScreen3DProps> = ({
  onPlayerUpdate,
  onReturnToMenu,
  width = 1200,
  height = 800,
  initialArchetype = PlayerArchetype.MUSA,
}) => {


  const { state: trainingState, actions: trainingActions } = useTrainingState();

  const audio = useAudio();
  
  const sounds = useCombatAudio();

  const { trainingAreaBounds, isMobile, isPortrait, screenSize } =
    useTrainingLayout(width, height);

  const theme = useKoreanTheme({
    variant: "primary",
    size: "md",
    isMobile,
  });

  const positionScale = React.useMemo(
    () => getHUDPositionScale(screenSize, isMobile),
    [screenSize, isMobile],
  );

  // Floating mobile controls share one baseline. The stance toggle sits
  // centred *above* the pad: its previous default (bottom 34, centred)
  // placed it inside the bottom HUD band, on top of the technique bar.
  const mobileControlsBottom = getMobileControlsBottom(height);
  const stanceWheelBottom =
    mobileControlsBottom +
    getMobileControlMetrics(width, height, false).dpadSize +
    12;

  const [selectedArchetype, setSelectedArchetype] =
    React.useState<PlayerArchetype>(initialArchetype);

  const [overlayVisible, setOverlayVisible] = React.useState(false);
  const [anatomyPanelOpen, setAnatomyPanelOpen] = React.useState(false);
  const [severityFilters, setSeverityFilters] = React.useState<
    import("../../../types/common").VitalPointSeverity[]
  >([]);
  const [regionFilter, setRegionFilter] =
    React.useState<BodyRegionFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showLabels, setShowLabels] = React.useState(false);
  const [animated, setAnimated] = React.useState(false);
  const [scale, setScale] = React.useState(1.2);


  const [attack, setAttack] = useState<TrainingAttack | null>(null);
  const [blocking, setBlocking] = useState(false);

  useWebGLContextLossHandler({
    onContextLost: () => {
      console.warn("⚠️ WebGL context lost in TrainingScreen");
    },
    onContextRestored: () => {
      console.log("✓ WebGL context restored in TrainingScreen");
    },
    autoRestore: true,
  });


  const speedModifierSystem = useMemo(() => new SpeedModifierSystem(), []);

  const [speedModifiers, setSpeedModifiers] = useState({
    finalSpeed: BASE_WALK_SPEED_MPS, // Canonical walk speed
    baseSpeed: 6.0,
    finalAcceleration: 12.0, // BASE_ACCELERATION (12.0 m/s² for quick response)
  });

  const [walkRunSpeeds, setWalkRunSpeeds] = useState({
    walkSpeed: BASE_WALK_SPEED_MPS,
    runSpeed: BASE_RUN_SPEED_MPS,
  });


  const initialPositionMeters = useMemo<Position>(
    () => ({
      x: -0.5,
      y: 0,
    }),
    [],
  );

  const handlePositionChange = useCallback(
    (newPosition: Position) => {
      onPlayerUpdate({ position: newPosition });
    },
    [onPlayerUpdate],
  );

  const movementBounds = useMemo(
    () => ({
      worldWidthMeters: trainingAreaBounds.worldWidthMeters,
      worldDepthMeters: trainingAreaBounds.worldDepthMeters,
    }),
    [trainingAreaBounds.worldWidthMeters, trainingAreaBounds.worldDepthMeters],
  );

  
  const movementTimeRef = useRef(0);
  const lastDirectionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  
  const [accelerationBasedSpeed, setAccelerationBasedSpeed] = useState(
    walkRunSpeeds.walkSpeed
  );
  
  const isRunning = isRunningSpeed(accelerationBasedSpeed, walkRunSpeeds.runSpeed);

  const attackEvents = useRef<{ frame: (frame: number) => void; clear: () => void } | null>(null);

  const playerAnimationEvents = useMemo<AnimationEvents>(() => {
    const endAttack = (state: AnimationState): void => {
      if (state !== AnimationState.ATTACK) return;
      attackEvents.current?.clear();
      setAttack(null);
    };
    return {
      onFrame: (frame, state) => {
        if (state === AnimationState.ATTACK) attackEvents.current?.frame(frame);
      },
      onAnimationComplete: endAttack,
      onAnimationInterrupted: endAttack,
    };
  }, []);

  const playerAnimation = usePlayerAnimation({
    events: playerAnimationEvents,
  });

  const {
    playerPosition,
    isMoving,
    velocity,
    movementState,
    moveBy,
    setMovementDirection,
    releaseMovementKeys,
  } = usePlayerMovement({
    enabled: true,
    bounds: movementBounds, // Use memoized bounds object
    onPositionChange: handlePositionChange, // Use memoized callback
    initialPositionMeters,
    currentStance: TRIGRAM_STANCES_ORDER[trainingState.currentStanceIndex],
    legInjuryFactor: 0, // No injury in training mode
    isRunning, // Use computed acceleration-based running state
    maxSpeedOverride: accelerationBasedSpeed,
    accelerationOverride: speedModifiers.finalAcceleration,
    locked: isCommitted(playerAnimation.currentState),
    // The unified input router owns the window listeners and honours custom
    // bindings; usePlayerMovement only provides physics and moveBy.
    listenToKeyboard: false,
  });

  const player3DPosition = useMemo<[number, number, number]>(() => {
    return [playerPosition.x, 0, playerPosition.y];
  }, [playerPosition]);

  const drillOrigin = useMemo<[number, number, number]>(() => [initialPositionMeters.x, 0, initialPositionMeters.y], [initialPositionMeters]);
  const drillPattern = trainingState.footworkDrillType === "free_practice" ? "none" : trainingState.footworkDrillType;
  const drillMarkers = useMemo(() => getFootworkMarkers(drillPattern, drillOrigin), [drillOrigin, drillPattern]);
  const reachedDrillStep = useRef<number | null>(null);
  useEffect(() => {
    if (!trainingState.isTraining || !trainingState.footworkDrillActive || trainingState.trainingMode !== "footwork") {
      reachedDrillStep.current = null;
      return;
    }
    const step = trainingState.footworkDrillStep;
    const marker = drillMarkers[step];
    if (!marker || reachedDrillStep.current === step || calculateDistance3D(player3DPosition, marker.position) > 0.19) return;
    reachedDrillStep.current = step;
    if (step + 1 >= drillMarkers.length) {
      trainingActions.stopFootworkDrill();
      trainingActions.setFeedback("보법 훈련 완료 | Footwork drill complete");
    } else {
      trainingActions.advanceFootworkStep();
    }
  }, [trainingState.isTraining, trainingState.footworkDrillActive, trainingState.trainingMode,
    trainingState.footworkDrillStep, drillMarkers, player3DPosition, trainingActions]);

  const dummyPosition = useMemo<[number, number, number]>(
    () => [0.5, 0, 0],
    [],
  );

  const centerToCenterDistance = useMemo(
    () => calculateDistance3D(player3DPosition, dummyPosition),
    [player3DPosition, dummyPosition],
  );

  const distanceToDummy = useMemo(
    () => Math.max(0, centerToCenterDistance - DEFAULT_BODY_RADIUS_METERS),
    [centerToCenterDistance],
  );

  const playerRotation = getFacing(playerPosition, { x: dummyPosition[0], y: dummyPosition[2] });
  const [currentLaterality, setCurrentLaterality] = useState<"left" | "right">("right");

  const currentStance = useMemo(
    () => TRIGRAM_STANCES_ORDER[trainingState.currentStanceIndex],
    [trainingState.currentStanceIndex],
  );

  const [previousStanceIndex, setPreviousStanceIndex] = useState<number>(0);

  const trainingPlayerState = useMemo<PlayerState>(() => {
    return {
      id: "training-player",
      name: { korean: "훈련생", english: "Trainee" },
      archetype: selectedArchetype,
      health: 100,
      maxHealth: 100,
      ki: 100,
      maxKi: 100,
      stamina: 100,
      maxStamina: 100,
      energy: 100,
      maxEnergy: 100,
      attackPower: 10,
      defense: 10,
      speed: 10,
      technique: 10,
      pain: 0,
      consciousness: 100,
      balance: 100,
      momentum: 0,
      currentStance: TRIGRAM_STANCES_ORDER[trainingState.currentStanceIndex],
      combatState: CombatState.IDLE,
      position: playerPosition,
      isBlocking: blocking,
      isStunned: false,
      isCountering: false,
      lastActionTime: 0,
      recoveryTime: 0,
      lastStanceChangeTime: 0,
      statusEffects: [],
      activeEffects: [],
      vitalPoints: [],
      totalDamageReceived: 0,
      totalDamageDealt: 0,
      hitsTaken: 0,
      hitsLanded: trainingState.stats.hits,
      perfectStrikes: trainingState.perfectStrikes,
      vitalPointHits: 0,
      misses: trainingState.stats.misses,
      accuracy: trainingState.stats.accuracy,
      comboCount: trainingState.stats.combo,
    };
  }, [playerPosition, trainingState, selectedArchetype, blocking]);

  useEffect(() => {
      const walkModifiers = speedModifierSystem.calculateSpeedModifiers(
        trainingPlayerState,
        MovementType.WALKING,
        false, // isCrouching
      );

      const runModifiers = speedModifierSystem.calculateSpeedModifiers(
        trainingPlayerState,
        MovementType.RUNNING,
        false, // isCrouching
      );

      setSpeedModifiers({
        finalSpeed: walkModifiers.finalSpeed,
        baseSpeed: walkModifiers.baseSpeed,
        finalAcceleration: walkModifiers.finalAcceleration,
      });

      setWalkRunSpeeds({
        walkSpeed: walkModifiers.finalSpeed,
        runSpeed: runModifiers.finalSpeed,
      });
  }, [trainingPlayerState, speedModifierSystem]);

  const {
    handleStartTraining,
    handleStopTraining,
    handleDummyDefeated,
    handleStanceChange,
    handleAttack, handleAttackFrame, clearAttack,
  } = useTrainingActions({
    state: trainingState,
    actions: trainingActions,
    player: player3DPosition,
    dummy: dummyPosition,
    archetype: selectedArchetype,
    stance: currentStance,
    audio,
    sounds,
    onPlayerUpdate,
    animation: playerAnimation,
    onStartAttack: setAttack,
  });

  useEffect(() => {
    attackEvents.current = { frame: handleAttackFrame, clear: clearAttack };
  }, [handleAttackFrame, clearAttack]);

  const techniqueDistance = calculateDistance3D(player3DPosition, dummyPosition);
  const techniqueRange = useMemo(() => ({
    distance: techniqueDistance,
    defenderArchetype: selectedArchetype,
  }), [techniqueDistance, selectedArchetype]);

  const techniqueSelection = useTechniqueSelection({
    range: techniqueRange,
    player: trainingPlayerState,
    enabled: trainingState.isTraining,
    // A single unified router owns technique hotkeys in every screen.
    onTechniqueExecute: (technique: Technique & { readonly inRange?: boolean }) => {
      if (!blocking) return handleAttack(technique);
      return false;
    },
  });
  const { executeTechnique } = techniqueSelection;

  const handleStanceChangeWithVisualFeedback = useCallback(
    (stanceIndex: number) => {
      setPreviousStanceIndex(trainingState.currentStanceIndex);
      handleStanceChange(stanceIndex);
    },
    [handleStanceChange, trainingState.currentStanceIndex],
  );


  const footwork = useFighterFootwork({
    animation: playerAnimation,
    stance: currentStance,
    heading: getKeyHeading(movementState),
    isRunning,
    facing: playerRotation,
    moveBy,
  });

  const { transitionTo } = playerAnimation;
  const canAct = !isCommitted(playerAnimation.currentState);
  /** 발바꿈: hop to the opposite lead foot (keyboard H and mobile button). */
  const handleSideSwitch = useCallback(() => {
    if (!canAct || !transitionTo(AnimationState.STANCE_SIDE_SWITCH)) return;
    setCurrentLaterality((side) => side === "right" ? "left" : "right");
  }, [canAct, transitionTo]);
  const handleKeyboardAction = useCallback((action: string) => {
    if (action === "block") setBlocking(true);
    else if (action === "stance_side_switch") handleSideSwitch();
    // Planned steps (Shift/Ctrl/Alt + direction) reach the footwork; plain
    // walking (move_*) is driven by onMovementKey and ignored here.
    else if (getStepSpec(action)) footwork.step(action);
  }, [handleSideSwitch, footwork]);

  const toggleOverlay = useCallback(() => {
    setOverlayVisible((visible) => !visible);
    void audio.playSFX("menu_select");
  }, [audio]);

  const { queuedInputs, showHints } = useCombatInputRouter({
    // Block, overlays, system keys and walking remain available while guarding;
    // only attack/technique/step execution is gated behind !blocking && !attack.
    enabled: trainingState.isTraining && !attack,
    currentStance: trainingState.currentStanceIndex,
    currentAnimationState: playerAnimation.currentState,
    techniqueCount: techniqueSelection.availableTechniques.length,
    onStanceChange: handleStanceChangeWithVisualFeedback,
    onTechnique: (index) => techniqueSelection.executeTechnique(index),
    onAttack: executeTechnique,
    onAction: handleKeyboardAction,
    onPauseToggle: onReturnToMenu,
    onOverlayToggle: toggleOverlay,
    onMovementKey: setMovementDirection,
    onReleaseMovementKeys: releaseMovementKeys,
    playSFX: audio.playSFX,
  });

  const cooldownsMap = useMemo(() => {
    const map = new Map<string, number>();
    techniqueSelection.activeCooldowns.forEach((cd) => {
      map.set(cd.techniqueId, cd.remaining);
    });
    return map;
  }, [techniqueSelection.activeCooldowns]);

  const selectedTechnique = techniqueSelection.availableTechniques[techniqueSelection.selectedIndex];
  const currentTechniqueReach = useMemo(() => selectedTechnique
    ? getTrainingTechnique(selectedTechnique, selectedArchetype, currentStance).reach
    : 0, [selectedTechnique, selectedArchetype, currentStance]);


  const handleMobileMove = useDPadKeys();

  const handleMobileAttack = useCallback(() => {
    executeTechnique();
  }, [executeTechnique]);

  const handleMobileBlock = useCallback(
    (eventType: ButtonEventType) => {
      setBlocking(eventType === "start" && !attack);
      if (eventType === "start" && !attack) void audio.playSFX("block");
    },
    [audio, attack],
  );

  const handleMobileGesture = useCallback(
    (gesture: GestureEvent) => {
      switch (gesture.type) {
        case "swipe-left":
          footwork.step("step_left");
          break;
        case "swipe-right":
          footwork.step("step_right");
          break;
        case "swipe-up":
          executeTechnique();
          break;
        case "swipe-down":
          trainingActions.resetDummy();
          break;
        case "two-finger-tap":
          trainingActions.setTrainingMode(
            trainingState.trainingMode === "vital_point"
              ? "basics"
              : "vital_point",
          );
          audio.playSFX("menu_select");
          break;
      }
    },
    [trainingState.trainingMode, trainingActions, audio, executeTechnique, footwork],
  );

  const handleMobileStanceChange = useCallback(
    (stanceIndex: number) => {
      handleStanceChangeWithVisualFeedback(stanceIndex);
    },
    [handleStanceChangeWithVisualFeedback],
  );


  const stopTraining = useCallback(() => {
    setAttack(null);
    setBlocking(false);
    handleStopTraining();
  }, [handleStopTraining]);

  // Block is a held action: the unified router presses it on keydown, and this
  // listener releases it on keyup (or on window blur).
  useEffect(() => {
    const releaseGuard = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "b") setBlocking(false);
    };
    const releaseControls = () => {
      setBlocking(false);
      handleMobileMove(null, "end");
    };
    window.addEventListener("keyup", releaseGuard);
    window.addEventListener("blur", releaseControls);
    return () => {
      window.removeEventListener("keyup", releaseGuard);
      window.removeEventListener("blur", releaseControls);
    };
  }, [handleMobileMove]);


  const hasMountedRef = useRef(false);

  useEffect(() => {
    let audioStarted = false;

    const startMusic = async () => {
      try {
        await audio.fadeIn("cyberpunk_fusion", 2000);
        audioStarted = true;
      } catch (err) {
        console.warn("Failed to start training music:", err);
        trainingActions.setFeedback(
          "오디오 초기화 실패 | Audio initialization failed",
        );
      }
    };

    void startMusic();

    return () => {
      if (audioStarted) {
        void audio
          .fadeOut(2000)
          .then(() => audio.stopMusic())
          .catch((err) => console.warn("Failed to stop training music:", err));
      }
    };
  }, [audio, trainingActions]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      handleStartTraining();
    }
  }, [handleStartTraining]);


  useEffect(() => {
    if (trainingState.showFeedback) {
      const timer = setTimeout(() => trainingActions.hideFeedback(), 1500);
      return () => clearTimeout(timer);
    }
  }, [trainingState.showFeedback, trainingState.feedback, trainingActions]);

  useEffect(() => {
    if (!trainingState.isTraining || !trainingState.sessionStartTime) return;

    const interval = setInterval(() => {
      trainingActions.updateSessionDuration(
        Math.floor((Date.now() - (trainingState.sessionStartTime ?? 0)) / 1000),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [
    trainingState.isTraining,
    trainingState.sessionStartTime,
    trainingActions,
  ]);

  const handleEffectComplete = useCallback(
    (effectId: number) => {
      trainingActions.removeHitEffect(effectId);
    },
    [trainingActions],
  );


  const handleAnatomyLayerToggle = useCallback(
    (layer: AnatomyLayer) => {
      trainingActions.toggleAnatomyLayer(layer);
      audio.playSFX("menu_click");
    },
    [trainingActions, audio],
  );

  const handleAnatomyOpacityChange = useCallback(
    (opacity: number) => {
      trainingActions.setAnatomyOpacity(opacity);
    },
    [trainingActions],
  );

  const handleAnatomyShowAll = useCallback(() => {
    trainingActions.setAnatomyLayers([...ANATOMY_LAYER_ORDER]);
    audio.playSFX("menu_click");
  }, [trainingActions, audio]);

  const handleAnatomyHideAll = useCallback(() => {
    trainingActions.setAnatomyLayers([]);
    audio.playSFX("menu_click");
  }, [trainingActions, audio]);

  const handleVitalPointClick = useCallback(
    (pointId: string) => {
      trainingActions.setSelectedVitalPoint(pointId);
      audio.playSFX("menu_select");
    },
    [trainingActions, audio],
  );

  const handleModeChange: typeof trainingActions.setTrainingMode = useCallback((mode) => {
    trainingActions.setTrainingMode(mode);
    if (mode === "vital_point" || mode === "advanced") setOverlayVisible(true);
    else setOverlayVisible(false);
  }, [trainingActions]);


  const cameraConfig = useMemo(() => {
    const base = createCameraConfig(isMobile);
    return { ...base, fov: isPortrait ? 54 : 42 };
  }, [isMobile, isPortrait]);


  const performanceSettings = useMemo(() => {
    return getPerformanceSettings(width, isMobile);
  }, [width, isMobile]);


  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        position: "relative",
        overflow: "hidden", // Prevent content from extending beyond container
      }}
      data-testid="training-screen-3d"
    >
      <Canvas
        style={{ width: `${width}px`, height: `${height}px` }}
        gl={{
          antialias: performanceSettings.antialias,
          alpha: false,
          powerPreference: "high-performance",
          failIfMajorPerformanceCaveat: false, // Don't fail in software renderer
          preserveDrawingBuffer: false,
        }}
        dpr={performanceSettings.dpr}
        shadows={false} // Temporarily disable shadows
        onCreated={({ gl }) => {
          gl.setClearColor(theme.colors.UI_BACKGROUND_DARK, 1);
        }}
        camera={cameraConfig}
      >
        <CombatFighterCamera
          first={player3DPosition}
          second={dummyPosition}
          fov={cameraConfig.fov}
          worldWidth={trainingAreaBounds.worldWidthMeters}
          worldDepth={trainingAreaBounds.worldDepthMeters}
        />

        {/* Combat Arena 3D Environment - dynamically themed to selected archetype */}
        <CombatArena3D
          worldWidthMeters={trainingAreaBounds.worldWidthMeters}
          worldDepthMeters={trainingAreaBounds.worldDepthMeters}
          performanceTier={getPerformanceTier(width, isMobile)}
          discipline="training"
          activeStance={currentStance}
          opponentArchetype={selectedArchetype}
        />

        {/* Animation updater - 60fps updates */}
        <AnimationUpdater player1Animation={footwork.animation} />

        {/* Unified-router visual feedback (F1 hints + input buffer) */}
        <KeyboardHints
          visible={showHints}
          currentStance={trainingState.currentStanceIndex}
          isMobile={isMobile}
        />
        <InputBufferDisplay queuedInputs={queuedInputs} isMobile={isMobile} />

        {/* Acceleration updater - tracks movement time and updates speed */}
        <AccelerationUpdater
          isMoving={isMoving}
          velocity={velocity}
          movementTimeRef={movementTimeRef}
          lastDirectionRef={lastDirectionRef}
          onSpeedUpdate={setAccelerationBasedSpeed}
          walkSpeed={walkRunSpeeds.walkSpeed}
          runSpeed={walkRunSpeeds.runSpeed}
        />

        {/* Training dummy at fixed position. The vital-point overlay is
            rendered inside the dummy's fighter so markers bone-track. */}
        <TrainingDummy3D
          position={dummyPosition}
          selectedVitalPoint={trainingState.selectedVitalPoint}
          isTraining={trainingState.isTraining}
          health={trainingState.dummyHealth}
          onDefeated={handleDummyDefeated}
          vitalPointCount={0}
          isMobile={isMobile}
          archetype={selectedArchetype}
          anatomyActive={trainingState.visibleAnatomyLayers.length > 0}
          anatomyOpacity={trainingState.anatomyOpacity}
          opponentPosition={player3DPosition}
        >
          {overlayVisible && (
            <VitalPointMarkers3D
              visible={overlayVisible}
              severityFilter={severityFilters}
              regionFilter={regionFilter}
              searchQuery={searchQuery}
              showLabels={showLabels}
              scale={scale}
              animated={animated}
              physicalAttributes={getArchetypePhysicalAttributes(
                selectedArchetype,
              )}
              selectedPoint={trainingState.selectedVitalPoint}
              onPointClick={handleVitalPointClick}
            />
          )}
          {/* Anatomy and vital points share the dummy's live fighter context. */}
          {trainingState.visibleAnatomyLayers.length > 0 && (
            <AnatomyOverlay3D
              visibleLayers={trainingState.visibleAnatomyLayers}
              opacity={trainingState.anatomyOpacity}
              isMobile={isMobile}
            />
          )}
        </TrainingDummy3D>

        {/* Player model */}
        <Player3DWithTransitions
          {...convertPlayerStateToProps(
            trainingPlayerState,
            player3DPosition,
            playerRotation,
            {
              isMobile,
              facing: "right",
              showDetails: false,
              opponentPosition: dummyPosition,
            },
          )}
          currentAnimation={animationStateToPlayerAnimation(playerAnimation.currentState)}
          attackAnimation={attack?.animation}
          clipTimeSeconds={attack ? playerAnimation.currentFrame / TARGET_ANIMATION_FPS : undefined}
          playbackKey={attack?.key}
          laterality={currentLaterality}
          moveDirection={footwork.moveDirection}
          movementSpeed={velocity ? Math.hypot(velocity.x, velocity.y) : 0}
          enableTransitionEffects={!isMobile}
          enableStanceSymbol={false}
          enableStanceAudio={true}
        />

        {/* Foot Placement Markers for Footwork Drills */}
        {trainingState.trainingMode === "footwork" &&
          trainingState.footworkDrillActive && (
            <FootPlacementMarkers3D
              centerPosition={drillOrigin}
              pattern={drillPattern}
              currentStep={trainingState.footworkDrillStep}
              visible={true}
              scale={1.0}
              animated={true}
            />
          )}

        {/* Hit effects */}
        {trainingState.hitEffects.map((effect) => (
          <HitFeedbackEffect3D
            key={effect.id}
            position={effect.position}
            type={effect.type}
            damage={effect.damage}
            visible={effect.visible}
            onComplete={() => handleEffectComplete(effect.id)}
            isMobile={isMobile}
          />
        ))}

        {/* Stance Change Visual Indicator */}
        <StanceChangeIndicator
          currentStance={trainingState.currentStanceIndex}
          previousStance={previousStanceIndex}
          isMobile={isMobile}
        />

        {/* NOTE: Mobile controls moved OUTSIDE Canvas for reliable touch events */}
        {/* See MobileControlsPure component rendered after HUDs */}

        {/* Post-processing Effects - desktop high tier only for Android WebGL stability */}
        {performanceSettings.postProcessing && <ArenaPostProcessing />}
      </Canvas>

      {/* Html UI Overlays (positioned absolutely over Canvas) - matches CombatScreen pattern */}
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
          data-testid="training-hud-overlay"
        >
          {/* Left HUD - Anatomy Controls, Guard Indicator.
              Hidden on mobile because the side HUD occludes the compressed
              arena in both portrait and landscape. Anatomy layer toggles remain
              available on larger viewports where there is room for side panels. */}
          {!isMobile && (
            <TrainingLeftHUD
              width={width}
              height={height}
              isMobile={isMobile}
              positionScale={positionScale}
              visibleAnatomyLayers={trainingState.visibleAnatomyLayers}
              onAnatomyLayerToggle={handleAnatomyLayerToggle}
              anatomyOpacity={trainingState.anatomyOpacity}
              onAnatomyOpacityChange={handleAnatomyOpacityChange}
              onAnatomyShowAll={handleAnatomyShowAll}
              onAnatomyHideAll={handleAnatomyHideAll}
              currentStanceIndex={trainingState.currentStanceIndex}
              isInGuard={playerAnimation.isInStanceGuard()}
            />
          )}

          {/* The desktop side panel is intentionally hidden on mobile. Keep
              the same anatomy controls available in a compact, scrollable
              drawer instead of removing the x-ray workflow on small screens. */}
          {isMobile && (
            <div
              style={{
                position: "absolute",
                top: "72px",
                left: "8px",
                width: "min(260px, calc(100% - 16px))",
                pointerEvents: "none",
              }}
              data-testid="training-mobile-anatomy-controls"
            >
              <button
                type="button"
                onClick={() => setAnatomyPanelOpen((open) => !open)}
                aria-label="Toggle anatomy controls"
                aria-expanded={anatomyPanelOpen}
                data-testid="training-toggle-anatomy"
                style={{
                  pointerEvents: "all",
                  padding: "6px 10px",
                  border: "1px solid rgba(0, 229, 255, 0.5)",
                  borderRadius: "6px",
                  background: "rgba(8, 18, 28, 0.9)",
                  color: "#00e5ff",
                  cursor: "pointer",
                  fontSize: "11px",
                }}
              >
                해부학 | Anatomy
              </button>
              {anatomyPanelOpen && (
                <div
                  style={{
                    pointerEvents: "all",
                    marginTop: "8px",
                    maxHeight: "calc(100vh - 170px)",
                    overflowY: "auto",
                  }}
                >
                  <AnatomyControlsOverlayHtml
                    visibleLayers={trainingState.visibleAnatomyLayers}
                    onLayerToggle={handleAnatomyLayerToggle}
                    opacity={trainingState.anatomyOpacity}
                    onOpacityChange={handleAnatomyOpacityChange}
                    onShowAll={handleAnatomyShowAll}
                    onHideAll={handleAnatomyHideAll}
                    isMobile
                    width={260}
                  />
                </div>
              )}
            </div>
          )}

          {/* Top HUD - Training Controls, Archetype Selector, Return Button. */}
          <TrainingTopHUD
            width={width}
            height={height}
            isMobile={isMobile}
            positionScale={positionScale}
            isTraining={trainingState.isTraining}
            onStartTraining={handleStartTraining}
            onStopTraining={stopTraining}
            selectedArchetype={selectedArchetype}
            onArchetypeSelect={setSelectedArchetype}
            overlayVisible={overlayVisible}
            onToggleOverlay={toggleOverlay}
            onReturnToMenu={onReturnToMenu}
            onPlaySFX={(sound) => audio.playSFX(sound)}
            currentStance={currentStance}
          />

          {/* Right HUD - Mode Selector, Stats, Vital Point Selection.
              Hidden on mobile to keep the training dojang visible and usable.
              The core start/stop, archetype, vital-point toggle, technique bar,
              stance wheel, gestures, and touch controls remain available. */}
          {!isMobile && (
            <TrainingRightHUD
              width={width}
              height={height}
              isMobile={isMobile}
              positionScale={positionScale}
              trainingMode={trainingState.trainingMode}
              onModeChange={handleModeChange}
              stats={{
                ...trainingState.stats,
                sessionDuration: trainingState.sessionDuration,
                bestCombo: trainingState.bestCombo,
                perfectStrikes: trainingState.perfectStrikes,
              }}
              distanceToDummy={distanceToDummy}
              effectiveReach={currentTechniqueReach}
              selectedVitalPoint={trainingState.selectedVitalPoint}
              onVitalPointSelect={(pointId) => {
                trainingActions.setSelectedVitalPoint(pointId);
                if (pointId) setOverlayVisible(true);
              }}
              footworkDrillType={trainingState.footworkDrillType}
              footworkDrillStep={trainingState.footworkDrillStep}
              footworkDrillActive={trainingState.footworkDrillActive}
              onStartFootworkDrill={trainingActions.startFootworkDrill}
              onStopFootworkDrill={trainingActions.stopFootworkDrill}
              onAdvanceFootworkStep={trainingActions.advanceFootworkStep}
            />
          )}
          {/* Bottom HUD - Technique Bar, Feedback Messages, Mobile Controls */}
          <TrainingBottomHUD
            width={width}
            height={height}
            isMobile={isMobile}
            positionScale={positionScale}
            techniques={techniqueSelection.availableTechniques}
            player={trainingPlayerState}
            selectedIndex={techniqueSelection.selectedIndex}
            cooldowns={cooldownsMap}
            onTechniqueSelect={techniqueSelection.selectTechnique}
            showFeedback={trainingState.showFeedback}
            feedbackMessage={trainingState.feedback}
            selectedArchetype={selectedArchetype}
            onArchetypeSelect={setSelectedArchetype}
            onPlaySFX={(sound) => audio.playSFX(sound)}
          />

          {/* Vital Point Overlay Controls - Pure DOM overlay (outside Canvas) */}
          {overlayVisible && (
            <VitalPointOverlayControlsPure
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
              screenPosition={{ top: "180px", left: "20px" }}
              isMobile={isMobile}
            />
          )}

          {/* Mobile Controls - Pure DOM overlay (outside Canvas for reliable touch) */}
          {isMobile && (
            <>
              <MobileControlsOverlay
                onMove={handleMobileMove}
                onAttack={handleMobileAttack}
                onBlock={handleMobileBlock}
                onSwitchSide={handleSideSwitch}
                disabled={false}
                bottom={mobileControlsBottom}
                opacity={0.85}
                viewportWidth={width}
                viewportHeight={height}
              />

              <StanceWheelPure
                currentStance={trainingState.currentStanceIndex}
                onStanceChange={handleMobileStanceChange}
                expanded={trainingState.stanceWheelExpanded}
                onToggle={trainingActions.toggleStanceWheel}
                disabled={false}
                opacity={0.8}
                bottom={stanceWheelBottom}
                viewportWidth={width}
                viewportHeight={height}
              />

              <GestureRecognizerPure
                onGesture={handleMobileGesture}
                enabled
                showFeedback={true}
                showInstructions={false}
                minSwipeDistance={50}
              />
            </>
          )}
        </div>
      </HUDScaleProvider>
    </div>
  );
};

export default TrainingScreen3D;
