/**
 * Custom hook for managing technique selection and execution.
 *
 * **Korean**: 기술 선택 관리 (Technique Selection Management)
 *
 * Handles technique selection state, keyboard shortcuts, cooldown tracking,
 * and validation of technique execution based on player resources and stance.
 *
 * @module hooks/useTechniqueSelection
 * @category Combat Hooks
 * @korean 기술선택훅
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTechniquesForStanceAndArchetype } from "../data/techniques";
import { PlayerState } from "../systems/player";
import {
  Technique,
  TechniqueCooldown,
  TechniqueValidation,
} from "../types";
import {
  isTypingTarget,
  resolveCombatInput,
  toInputKeyEvent,
} from "../utils/combatInputResolver";
import { ControlMapper } from "../utils/controlMapping";

/**
 * Configuration for technique selection hook.
 */
export interface UseTechniqueSelectionConfig {
  /** Player state with resources and stance */
  readonly player: PlayerState;

  /** Whether technique selection is enabled */
  readonly enabled?: boolean;

  /**
   * Attach this hook's own technique hotkey listener. Default true. Set to
   * false when a unified input router dispatches technique intents via
   * `executeTechnique(index)`.
   */
  readonly keyboardEnabled?: boolean;

  /** Callback when technique is selected */
  readonly onTechniqueSelected?: (technique: Technique) => void;

  /** Return false to decline the attempt without starting a cooldown. */
  readonly onTechniqueExecute?: (technique: Technique) => void | boolean;

  /** Stance index (0–7) used when this hook owns its keyboard listener. */
  readonly currentStance?: number;
  /** Animation state used for grounded recovery when owning its keyboard listener. */
  readonly currentAnimationState?: string;
  /** Held keys used for diagonal step detection when owning its keyboard listener. */
  readonly pressedKeys?: ReadonlySet<string>;
}

/**
 * Technique selection state and actions.
 */
export interface UseTechniqueSelectionResult {
  /** Available techniques for player archetype */
  readonly availableTechniques: readonly Technique[];

  /** Currently selected technique index */
  readonly selectedIndex: number;

  /** Active cooldowns for techniques */
  readonly activeCooldowns: readonly TechniqueCooldown[];

  /** Select technique by index */
  readonly selectTechnique: (index: number) => void;

  /** Execute currently selected technique */
  readonly executeTechnique: (indexOverride?: number) => void;

  /** Check if technique can be executed */
  readonly validateTechnique: (technique: Technique) => TechniqueValidation;

  /** Check if technique is on cooldown */
  readonly isOnCooldown: (techniqueId: string) => boolean;

  /** Get remaining cooldown time in ms */
  readonly getRemainingCooldown: (techniqueId: string) => number;

  /** Check if player has sufficient resources */
  readonly hasResources: (technique: Technique) => boolean;
}

/**
 * Custom hook for managing technique selection and execution.
 *
 * @param config - Configuration options
 * @returns Technique selection state and actions
 *
 * @example
 * ```typescript
 * const techniqueSelection = useTechniqueSelection({
 *   player: playerState,
 *   enabled: !isPaused && combatActive,
 *   onTechniqueExecute: (technique) => {
 *     // Execute technique logic
 *     executeCombatTechnique(playerState, opponent, technique);
 *   }
 * });
 * ```
 *
 * @public
 */
export function useTechniqueSelection(
  config: UseTechniqueSelectionConfig
): UseTechniqueSelectionResult {
  const {
    player,
    enabled = true,
    keyboardEnabled = true,
    onTechniqueSelected,
    onTechniqueExecute,
    currentStance = 0,
    currentAnimationState,
    pressedKeys,
  } = config;
  const controlMapper = useMemo(() => new ControlMapper(), []);

  // Get available techniques based on player's current stance and archetype,
  // showing the *actual* bound keys from ControlMapper in the UI.
  const availableTechniques = useMemo(() => {
    const boundKeys = controlMapper.getBindings().techniques;
    return getTechniquesForStanceAndArchetype(
      player.currentStance,
      player.archetype
    ).map((technique, index) => ({
      ...technique,
      keyboardShortcut: (boundKeys[index] ?? technique.keyboardShortcut)
        .toUpperCase() as Technique["keyboardShortcut"],
    }));
  }, [controlMapper, player.currentStance, player.archetype]);

  // Selected technique state
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Cooldown tracking
  const [activeCooldowns, setActiveCooldowns] = useState<TechniqueCooldown[]>(
    []
  );

  // Ref for cleanup
  const cooldownUpdateIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Update cooldowns every 100ms
  useEffect(() => {
    if (activeCooldowns.length === 0) {
      // Clear any existing interval when no cooldowns
      if (cooldownUpdateIntervalRef.current) {
        clearInterval(cooldownUpdateIntervalRef.current);
        cooldownUpdateIntervalRef.current = null;
      }
      return;
    }

    let isMounted = true;
    cooldownUpdateIntervalRef.current = setInterval(() => {
      if (!isMounted) return;
      const now = Date.now();
      setActiveCooldowns((prev) => {
        return prev
          .map((cd) => ({
            ...cd,
            remaining: Math.max(0, cd.startTime + cd.duration - now),
          }))
          .filter((cd) => cd.remaining > 0);
      });
    }, 100);

    return () => {
      isMounted = false;
      if (cooldownUpdateIntervalRef.current) {
        clearInterval(cooldownUpdateIntervalRef.current);
        cooldownUpdateIntervalRef.current = null;
      }
    };
  }, [activeCooldowns.length]);

  // Check if technique is on cooldown
  const isOnCooldown = useCallback(
    (techniqueId: string): boolean => {
      return activeCooldowns.some(
        (cd) => cd.techniqueId === techniqueId && cd.remaining > 0
      );
    },
    [activeCooldowns]
  );

  // Get remaining cooldown time
  const getRemainingCooldown = useCallback(
    (techniqueId: string): number => {
      const cooldown = activeCooldowns.find(
        (cd) => cd.techniqueId === techniqueId
      );
      return cooldown?.remaining ?? 0;
    },
    [activeCooldowns]
  );

  // Check if player has sufficient resources
  const hasResources = useCallback(
    (technique: Technique): boolean => {
      return (
        player.stamina >= technique.staminaCost && player.ki >= technique.kiCost
      );
    },
    [player.stamina, player.ki]
  );

  // Validate technique execution
  const validateTechnique = useCallback(
    (technique: Technique): TechniqueValidation => {
      // Check stamina
      if (player.stamina < technique.staminaCost) {
        return {
          canExecute: false,
          reason: "Insufficient stamina",
          insufficientStamina: true,
        };
      }

      // Check Ki
      if (player.ki < technique.kiCost) {
        return {
          canExecute: false,
          reason: "Insufficient Ki",
          insufficientKi: true,
        };
      }

      // Check cooldown
      if (isOnCooldown(technique.id)) {
        return {
          canExecute: false,
          reason: "Technique on cooldown",
          onCooldown: true,
        };
      }

      // Check required stance
      if (
        technique.requiredStance &&
        player.currentStance !== technique.requiredStance
      ) {
        return {
          canExecute: false,
          reason: `Requires ${technique.requiredStance} stance`,
          wrongStance: true,
        };
      }

      return {
        canExecute: true,
      };
    },
    [player.stamina, player.ki, player.currentStance, isOnCooldown]
  );

  // Select technique by index
  const selectTechnique = useCallback(
    (index: number) => {
      if (index < 0 || index >= availableTechniques.length) return;
      if (!enabled) return;

      setSelectedIndex(index);
      const technique = availableTechniques[index];
      onTechniqueSelected?.(technique);
    },
    [availableTechniques, enabled, onTechniqueSelected]
  );

  // Execute currently selected technique
  const executeTechnique = useCallback(
    (indexOverride?: number) => {
      if (!enabled) return;

      const index = indexOverride ?? Math.min(selectedIndex, availableTechniques.length - 1);
      const technique = availableTechniques[index];
      if (!technique) return;

      if (indexOverride !== undefined) {
        setSelectedIndex(indexOverride);
        onTechniqueSelected?.(technique);
      }

      // Validate technique execution
      const validation = validateTechnique(technique);
      if (!validation.canExecute) {
        console.warn(`Cannot execute technique: ${validation.reason}`);
        return;
      }

      if (onTechniqueExecute?.(technique) === false) return;

      // Start cooldown only after the action was accepted.
      const now = Date.now();
      const cooldown: TechniqueCooldown = {
        techniqueId: technique.id,
        startTime: now,
        duration: technique.cooldown,
        remaining: technique.cooldown,
      };
      setActiveCooldowns((prev) => [...prev, cooldown]);

    },
    [
      enabled,
      availableTechniques,
      selectedIndex,
      validateTechnique,
      onTechniqueExecute,
      onTechniqueSelected,
    ]
  );

  // Standalone keyboard shortcuts resolved through ControlMapper bindings
  // (default Q-E-R-T-Y-F-G-Z-X-C). Screens that use the unified input router
  // set `keyboardEnabled: false` so one keydown produces exactly one intent.
  useEffect(() => {
    if (!enabled || !keyboardEnabled) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const intent = resolveCombatInput(
        toInputKeyEvent(e),
        controlMapper.getBindings(),
        {
          enabled,
          currentStance,
          currentAnimationState,
          pressedKeys: pressedKeys ?? new Set<string>(),
          showHints: false,
          dev: false,
          allowSystemKeys: false,
        },
      );
      if (intent?.type !== "technique") return;
      if (intent.index >= availableTechniques.length) return;
      e.preventDefault();
      executeTechnique(intent.index);
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [
    enabled,
    keyboardEnabled,
    availableTechniques.length,
    currentStance,
    currentAnimationState,
    pressedKeys,
    controlMapper,
    executeTechnique,
  ]);

  return {
    availableTechniques,
    selectedIndex: Math.max(0, Math.min(selectedIndex, availableTechniques.length - 1)),
    activeCooldowns,
    selectTechnique,
    executeTechnique,
    validateTechnique,
    isOnCooldown,
    getRemainingCooldown,
    hasResources,
  };
}

export default useTechniqueSelection;
