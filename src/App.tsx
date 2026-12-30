import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import "./App.css";
// Main application component - manages game state and screen navigation
import { useAudio } from "./audio/AudioProvider";
import { CareerScreen3D as CareerScreen } from "./components/screens/career/CareerScreen3D";
import { CombatScreen3D as CombatScreen } from "./components/screens/combat/CombatScreen3D";
import { ControlsScreen3D as ControlsScreen } from "./components/screens/controls/ControlsScreen3D";
import { EndScreen3D } from "./components/screens/endscreen";
import { IntroScreen3D as IntroScreen } from "./components/screens/intro/IntroScreen3D";
import { PhilosophyScreen3D as PhilosophyScreen } from "./components/screens/philosophy/PhilosophyScreen3D";
import { PerformanceDebugOverlayHtml } from "./components/shared/debug/PerformanceDebugOverlayHtml";
import { ErrorModal } from "./components/shared/ui/ErrorModal";
import { LoadingState } from "./components/shared/ui/LoadingState";
import { SplashScreen } from "./components/shared/ui/SplashScreen";
import { useProgression } from "./hooks/useProgression";
import { PlayerState } from "./systems";
import { DifficultyTier } from "./systems/ai/AdaptiveDifficulty";
import { MatchStatistics } from "./systems/combat";
import {
  calculatePerformanceScore,
  getPerformanceRating,
} from "./systems/combat/matchStats";
import { GameMode, PlayerArchetype } from "./types/common";
import { clearPlatformCache, detectPlatform } from "./utils/deviceDetection";
import { createPlayerFromArchetype } from "./utils/playerUtils";

function pickRandomOpponentArchetype(): PlayerArchetype {
  const allArchetypes = Object.values(PlayerArchetype);
  return (
    allArchetypes[Math.floor(Math.random() * allArchetypes.length)] ??
    PlayerArchetype.AMSALJA
  );
}

// Lazy load heavy screens
const TrainingScreen = lazy(() =>
  import("./components/screens/training/TrainingScreen3D").then((m) => ({
    default: m.TrainingScreen3D,
  })),
);

// 150ms delay to allow WebGL context cleanup between full-screen 3D scene transitions
const SCREEN_TRANSITION_DELAY_MS = 150;
// 100ms delay for lighter menu/UI transitions where WebGL teardown/re-init cost is lower
const MENU_TRANSITION_DELAY_MS = 100;

function App() {
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyTier>(
    DifficultyTier.INTERMEDIATE,
  );
  const [selectedArchetype, setSelectedArchetype] = useState<PlayerArchetype>(
    PlayerArchetype.MUSA,
  );
  const [isGameActive, setIsGameActive] = useState(false);
  const [gameWinner, setGameWinner] = useState<PlayerState | null>(null);
  const [matchStats, setMatchStats] = useState<MatchStatistics | null>(null);
  const [lastProgressionResult, setLastProgressionResult] = useState<{
    xpEarned: number;
    leveledUp: boolean;
  } | null>(null);
  const [appReady, setAppReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showAudioError, setShowAudioError] = useState(false);
  // Performance debug overlay toggle (P key in dev mode)
  const [showPerformanceDebug, setShowPerformanceDebug] = useState(false);
  // Transition state to allow WebGL cleanup between screens
  const [isTransitioning, setIsTransitioning] = useState(false);
  const pendingModeRef = useRef<{
    mode: GameMode;
    archetype?: PlayerArchetype;
  } | null>(null);

  // Combat players state - managed here so updates persist
  const [combatPlayers, setCombatPlayers] = useState<PlayerState[]>([]);
  // Latest fighters, read at match end to identify the real winner and the
  // archetypes that actually fought (avoids stale-closure copies).
  const combatPlayersRef = useRef<PlayerState[]>([]);
  useEffect(() => {
    combatPlayersRef.current = combatPlayers;
  }, [combatPlayers]);

  const { recordMatch } = useProgression();

  const audio = useAudio();

  // Add responsive screen size detection with proper device detection
  // Uses user-agent detection first for high-res mobile devices
  const [screenSize, setScreenSize] = useState(() => {
    const platform = detectPlatform();
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      isMobile: platform.isMobile,
      isTablet: platform.isTablet,
      isDesktop: platform.isDesktop,
    };
  });

  useEffect(() => {
    if (
      !isGameActive ||
      (gameMode !== GameMode.VERSUS && gameMode !== GameMode.PRACTICE) ||
      combatPlayers.length > 0
    ) {
      return;
    }
    const player1 = createPlayerFromArchetype(selectedArchetype, 0, {
      x: -1,
      y: 0,
    });
    const player2 = createPlayerFromArchetype(pickRandomOpponentArchetype(), 1, {
      x: 1,
      y: 0,
    });
    setCombatPlayers([player1, player2]);
  }, [isGameActive, gameMode, combatPlayers.length, selectedArchetype]);

  useEffect(() => {
    // Define handlers outside async function for proper cleanup
    const handleGlobalError = (e: ErrorEvent) => {
      console.error("Global error:", e.error);
    };

    const handleUnhandledRejection = (e: PromiseRejectionEvent) => {
      console.error("Unhandled promise rejection:", e.reason);
      if (
        e.reason?.message?.includes("Failed to load") ||
        e.reason?.message?.includes("no supported source")
      ) {
        e.preventDefault();
      }
    };

    const initializeApp = async () => {
      try {
        window.focus();

        window.addEventListener("error", handleGlobalError);
        window.addEventListener("unhandledrejection", handleUnhandledRejection);

        // PHASE 2: Performance optimization initialization
        console.log("🔧 Initializing animation performance optimizations...");

        // 1. Prewarm object pools for animation optimization
        // This eliminates GC pressure from ~1,344 allocations per frame
        const { ThreeObjectPools } = await import("./utils/threeObjectPool");
        ThreeObjectPools.prewarmAll();
        const poolStatus = ThreeObjectPools.getStatus();
        console.log("  ✓ Object pools prewarmed:", poolStatus);

        // 2. Precompute all animations for 90%+ cache hit rate
        const { precomputeAnimation } =
          await import("./systems/animation/core/AnimationOptimizations");
        const { ALL_ANIMATIONS } =
          await import("./systems/animation/core/AnimationRegistry");

        let precomputedCount = 0;
        ALL_ANIMATIONS.forEach((animation) => {
          // Precompute at 60fps for smooth playback
          // Use animation.name as the unique identifier
          precomputeAnimation(animation.name, animation, 60);
          precomputedCount++;
        });
        console.log(`  ✓ Precomputed ${precomputedCount} animations at 60fps`);

        console.log(
          "✅ Animation optimizations ready (expect <5ms frame time, 90%+ cache hit)",
        );

        setAppReady(true);
        console.log("🎯 Black Trigram app initialized");
      } catch (error) {
        console.error("Failed to initialize app:", error);
        setAppReady(true);
      }
    };

    initializeApp();

    // Cleanup global event handlers to prevent memory leaks
    return () => {
      window.removeEventListener("error", handleGlobalError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
    };
  }, []);

  // Shared audio initialization logic for splash and retry
  const initializeAudioWithRetry = useCallback(async () => {
    if (!appReady) {
      console.warn("App not ready yet, please wait...");
      return false;
    }
    try {
      await audio.initializeAudio();
      console.log("🎵 Audio initialized");
      return true;
    } catch (error) {
      console.error("Failed to initialize audio:", error);
      return false;
    }
  }, [audio, appReady]);

  // Handle splash screen start - initialize audio on user gesture
  const handleSplashStart = useCallback(async () => {
    setShowAudioError(false);
    const success = await initializeAudioWithRetry();
    if (success) {
      setShowSplash(false);
    } else {
      setShowAudioError(true);
    }
  }, [initializeAudioWithRetry]);

  const handleAudioErrorRetry = useCallback(async () => {
    setShowAudioError(false);
    const success = await initializeAudioWithRetry();
    if (success) {
      setShowSplash(false);
    } else {
      setShowAudioError(true);
    }
  }, [initializeAudioWithRetry]);

  const handleAudioErrorContinue = useCallback(() => {
    // Continue without sound
    setShowAudioError(false);
    setShowSplash(false);
    console.log("Continuing without audio (silent mode)");
  }, []);

  // ✅ SIMPLIFIED: Handle game mode selection directly
  const handleGameStart = useCallback(
    (mode: GameMode, archetype?: PlayerArchetype) => {
      console.log("🎮 Starting game mode:", mode, "with archetype:", archetype);

      // Store pending mode and start transition to allow WebGL cleanup
      pendingModeRef.current = { mode, archetype };
      setIsTransitioning(true);

      // Clear current mode first (unmounts Canvas)
      setGameMode(null);
      setIsGameActive(false);

      // After brief delay, mount new screen
      // Increased delay to allow proper WebGL context cleanup
      setTimeout(() => {
        const pending = pendingModeRef.current;
        if (!pending) return;

        // ✅ NEW: Handle controls, philosophy, and career as separate modes
        if (
          pending.mode === GameMode.CONTROLS ||
          pending.mode === GameMode.PHILOSOPHY ||
          pending.mode === GameMode.HISTORY
        ) {
          setGameMode(pending.mode);
          setIsGameActive(false); // These are not game modes, just screens
        } else {
          setGameMode(pending.mode);
          setIsGameActive(true);
        }

        setGameWinner(null);
        setMatchStats(null);
        setLastProgressionResult(null);
        if (pending.archetype) {
          setSelectedArchetype(pending.archetype);
        }

        setIsTransitioning(false);
        pendingModeRef.current = null;
      }, SCREEN_TRANSITION_DELAY_MS); // Delay for WebGL cleanup
    },
    [],
  );

  const handleGameEnd = useCallback(
    (payload: {
      winner: number;
      matchStats: MatchStatistics;
      difficulty: DifficultyTier;
    }) => {
      const { matchStats: finalStats, winner } = payload;
      // Snapshot the fighters that actually fought before clearing state.
      const foughtPlayers = combatPlayersRef.current;

      setIsGameActive(false);
      // The winner object must be the real winning fighter, so the end
      // screen plays the matching side's animation and shows the actual
      // archetype stats (the previous id-based victory check always failed).
      const winnerState = foughtPlayers[winner];
      setGameWinner(
        winnerState ?? createPlayerFromArchetype(selectedArchetype, winner),
      );
      // Reset combat players for next match
      setCombatPlayers([]);
      setMatchStats(finalStats);

      // Record the finished match into the persistent career profile.
      const human = finalStats.player1;
      const score = calculatePerformanceScore(human, finalStats.matchDuration);
      const progression = recordMatch({
        playerWon: winner === 0,
        playerRounds: finalStats.roundsWon.player1,
        opponentRounds: finalStats.roundsWon.player2,
        durationSeconds: finalStats.matchDuration,
        score,
        rating: getPerformanceRating(score),
        damageDealt: human.totalDamageDealt,
        damageTaken: human.totalDamageReceived,
        playerArchetype:
          foughtPlayers[0]?.archetype ?? selectedArchetype,
        opponentArchetype:
          foughtPlayers[1]?.archetype ?? PlayerArchetype.AMSALJA,
        difficulty: payload.difficulty,
      });
      setLastProgressionResult({
        xpEarned: progression.xpEarned,
        leveledUp: progression.leveledUp,
      });
    },
    [recordMatch, selectedArchetype],
  );

  const handleReturnToMenu = useCallback(() => {
    // Use same transition logic for return to menu
    setIsTransitioning(true);
    setGameMode(null);
    setIsGameActive(false);
    setGameWinner(null);
    setMatchStats(null);
    setLastProgressionResult(null);
    // Reset combat players so they reinitialize next combat
    setCombatPlayers([]);
    setTimeout(() => setIsTransitioning(false), MENU_TRANSITION_DELAY_MS);
  }, []);

  const handleRematch = useCallback(() => {
    // Restart combat with same settings
    if (!gameMode) {
      console.error(
        "Cannot rematch: gameMode is not set. This should not happen - EndScreen only renders when gameMode is set.",
        { gameMode, isGameActive, gameWinner, matchStats }
      );
      return;
    }
    
    setIsTransitioning(true);
    setGameWinner(null);
    setMatchStats(null);
    setLastProgressionResult(null);
    // Reset combat players so they reinitialize for rematch
    setCombatPlayers([]);
    
    setTimeout(() => {
      setIsGameActive(true);
      setIsTransitioning(false);
    }, SCREEN_TRANSITION_DELAY_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isGameActive, gameWinner, matchStats only used in error logging, not function logic
  }, [gameMode]);

  const handleViewTraining = useCallback(() => {
    // Navigate to training mode
    setIsTransitioning(true);
    setGameWinner(null);
    setMatchStats(null);
    setLastProgressionResult(null);
    setCombatPlayers([]);
    
    setTimeout(() => {
      setGameMode(GameMode.TRAINING);
      setIsGameActive(true);
      setIsTransitioning(false);
    }, SCREEN_TRANSITION_DELAY_MS);
  }, []);

  const renderCurrentScreen = () => {
    // Show loading during screen transitions
    if (isTransitioning) {
      return (
        <LoadingState
          progress={undefined}
          message="전환 중... | Transitioning..."
          stage="assets"
        />
      );
    }

    if (gameWinner && matchStats) {
      // ✅ NEW: Use EndScreen3D component
      return (
        <EndScreen3D
          winner={gameWinner}
          matchStats={matchStats}
          progressionResult={lastProgressionResult ?? undefined}
          onReturnToMenu={handleReturnToMenu}
          onRematch={handleRematch}
          onViewReplay={handleViewTraining}
          width={screenSize.width}
          height={screenSize.height}
        />
      );
    }

    // ✅ NEW: Handle standalone screens first
    if (gameMode === GameMode.CONTROLS) {
      return (
        <ControlsScreen
          onReturnToMenu={handleReturnToMenu}
          width={screenSize.width}
          height={screenSize.height}
        />
      );
    }

    if (gameMode === GameMode.PHILOSOPHY) {
      return (
        <PhilosophyScreen
          onReturnToMenu={handleReturnToMenu}
          width={screenSize.width}
          height={screenSize.height}
        />
      );
    }

    if (gameMode === GameMode.HISTORY) {
      return (
        <CareerScreen
          onReturnToMenu={handleReturnToMenu}
          width={screenSize.width}
          height={screenSize.height}
        />
      );
    }

    // ✅ SIMPLIFIED: Only active game modes use isGameActive
    if (isGameActive && gameMode) {
      switch (gameMode) {
        case GameMode.TRAINING:
          return (
            <Suspense
              fallback={
                <LoadingState
                  progress={undefined}
                  message="훈련장 로딩 중... | Loading Training..."
                  stage="assets"
                />
              }
            >
              <TrainingScreen
                onPlayerUpdate={(updates) => {
                  console.log("Training player updated:", updates);
                }}
                onReturnToMenu={handleReturnToMenu}
                width={screenSize.width}
                height={screenSize.height}
                initialArchetype={selectedArchetype}
              />
            </Suspense>
          );
        case GameMode.VERSUS:
        case GameMode.PRACTICE:
          // Initialize players in useEffect (not during render) to stay StrictMode-safe
          if (combatPlayers.length === 0) {
            return (
              <LoadingState
                progress={undefined}
                message="전투 준비 중... | Preparing Combat..."
                stage="assets"
              />
            );
          }

          return (
            <CombatScreen
              players={combatPlayers}
              currentRound={1}
              timeRemaining={180}
              isPaused={false}
              initialDifficulty={selectedDifficulty}
              onPlayerUpdate={(playerIndex, updates) => {
                // Actually update the player state so damage persists!
                setCombatPlayers((prevPlayers) => {
                  const newPlayers = [...prevPlayers];
                  if (newPlayers[playerIndex]) {
                    newPlayers[playerIndex] = {
                      ...newPlayers[playerIndex],
                      ...updates,
                    };
                  }
                  return newPlayers;
                });
              }}
              onReturnToMenu={handleReturnToMenu}
              onGameEnd={handleGameEnd}
              gameMode={gameMode}
              width={screenSize.width}
              height={screenSize.height}
            />
          );
        default:
          return (
            <IntroScreen
              onMenuSelect={handleGameStart}
              onArchetypeSelect={setSelectedArchetype}
              selectedArchetype={selectedArchetype}
              selectedDifficulty={selectedDifficulty}
              onDifficultySelect={setSelectedDifficulty}
              width={screenSize.width}
              height={screenSize.height}
            />
          );
      }
    }

    // ✅ SIMPLIFIED: Default to intro screen
    return (
      <IntroScreen
        onMenuSelect={handleGameStart}
        onArchetypeSelect={setSelectedArchetype}
        selectedArchetype={selectedArchetype}
        selectedDifficulty={selectedDifficulty}
        onDifficultySelect={setSelectedDifficulty}
        width={screenSize.width}
        height={screenSize.height}
      />
    );
  };

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.focus();
  }, [appReady]);

  useEffect(() => {
    const handleResize = () => {
      // Clear cached platform info to get fresh detection on resize
      clearPlatformCache();
      const platform = detectPlatform();
      setScreenSize({
        width: platform.screenWidth,
        height: platform.screenHeight,
        isMobile: platform.isMobile,
        isTablet: platform.isTablet,
        isDesktop: platform.isDesktop,
      });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // F9 key toggle for performance debug overlay (dev mode only)
  // Note: P key is reserved for Philosophy screen
  useEffect(() => {
    if (!import.meta.env.DEV) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F9") {
        e.preventDefault();
        setShowPerformanceDebug((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!appReady) {
    return (
      <div className="app loading" data-testid="app-container">
        <LoadingState
          progress={undefined}
          message="앱 초기화 중 | Initializing app..."
          stage="initialization"
        />
      </div>
    );
  }

  // Show splash screen first to get user gesture for audio
  if (showSplash) {
    return (
      <div className="app" data-testid="app-container">
        <SplashScreen
          onStart={handleSplashStart}
          width={screenSize.width}
          height={screenSize.height}
        />
        {showAudioError && (
          <ErrorModal
            message="오디오 초기화에 실패했습니다. 재시도하거나 소리 없이 계속할 수 있습니다. | Audio initialization failed. You can retry or continue without sound."
            onRetry={handleAudioErrorRetry}
            onContinue={handleAudioErrorContinue}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="app"
      tabIndex={0}
      ref={containerRef}
      data-testid="app-container"
    >
      {/* All screens now use Three.js or pure React/HTML */}
      {renderCurrentScreen()}

      {/* Performance debug overlay (dev mode only, toggle with P key) */}
      {showPerformanceDebug && <PerformanceDebugOverlayHtml />}
    </div>
  );
}

export default App;
