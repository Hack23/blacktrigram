import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Technique, TechniqueCooldown, TechniqueValidation } from "../types";
import type { PlayerState } from "../systems/player";
import { ControlMapper } from "../utils/controlMapping";
import {
  createSelectableTechniques, validateTechniqueRules, type RangeOptions, type SelectableTechnique,
} from "./techniqueSelection";

export interface UseTechniqueSelectionConfig {
  readonly player: PlayerState;
  readonly range?: RangeOptions;
  readonly enabled?: boolean;
  readonly onTechniqueSelected?: (technique: Technique) => void;
  readonly onTechniqueExecute?: (technique: Technique) => void | boolean;
}

export interface UseTechniqueSelectionResult {
  readonly availableTechniques: readonly SelectableTechnique[];
  readonly selectedIndex: number;
  readonly activeCooldowns: readonly TechniqueCooldown[];
  readonly selectTechnique: (index: number) => void;
  readonly executeTechnique: (indexOverride?: number) => void;
  readonly validateTechnique: (technique: Technique) => TechniqueValidation;
  readonly isOnCooldown: (techniqueId: string) => boolean;
  readonly getRemainingCooldown: (techniqueId: string) => number;
  readonly hasResources: (technique: Technique) => boolean;
}

/** Selection UI owns no keyboard listener: the unified input router owns input. */
export function useTechniqueSelection(config: UseTechniqueSelectionConfig): UseTechniqueSelectionResult {
  const { player, enabled = true, onTechniqueSelected, onTechniqueExecute } = config;
  const range = useMemo<RangeOptions>(() => config.range ?? { distance: 0, defenderArchetype: player.archetype }, [config.range, player.archetype]);
  const controlMapper = useMemo(() => new ControlMapper(), []);
  const availableTechniques = useMemo(
    () => createSelectableTechniques(
      player.currentStance, player.archetype, range, controlMapper.getBindings().techniques,
    ),
    [player.currentStance, player.archetype, range, controlMapper],
  );
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const selectedIdRef = useRef<string | undefined>(undefined);
  const [activeCooldowns, setActiveCooldowns] = useState<readonly TechniqueCooldown[]>([]);
    const cooldownsRef = useRef(activeCooldowns);

  // Identity is stable across distance and stance changes. A stance switch can
  // select the nearest viable fallback without reshuffling every hotkey.
  useEffect(() => { cooldownsRef.current = activeCooldowns; }, [activeCooldowns]);

  const selectedIndex = Math.max(0, availableTechniques.findIndex(t => t.id === (selectedIdRef.current ?? selectedId)));

  const getRemainingCooldown = useCallback((id: string) => {
    const now = Date.now();
    return Math.max(0, ...(cooldownsRef.current.filter(c => c.techniqueId === id)
      .map(c => c.startTime + c.duration - now)), 0);
  }, []);
  const isOnCooldown = useCallback((id: string) => getRemainingCooldown(id) > 0, [getRemainingCooldown]);
  const validateTechnique = useCallback((technique: Technique): TechniqueValidation => {
    const selected = availableTechniques.find(t => t.id === technique.id);
    if (!selected) return { canExecute: false, reason: "Not available in this stance", wrongStance: true };
    return validateTechniqueRules(selected, player, { ...range, cooldown: getRemainingCooldown(technique.id) });
  }, [availableTechniques, player, range, getRemainingCooldown]);

  const executeTechnique = useCallback((index?: number) => {
    if (!enabled) return;
    const position = index ?? selectedIndex;
    const technique = availableTechniques[position];
    if (!technique || !Number.isInteger(position)) return;
    if (index !== undefined) {
      selectedIdRef.current = technique.id;
      // Direct slot presses select the authored move; the screen's callback remains
      // responsible for stance/range execution rules.
      setSelectedId(technique.id);
      onTechniqueSelected?.(technique);
    }
    const validation = validateTechnique(technique);
    if (!validation.canExecute) return;
    if (onTechniqueExecute?.(technique) === false) return;
    const now = Date.now();
    const cooldown: TechniqueCooldown = {
      techniqueId: technique.id, startTime: now, duration: technique.cooldown, remaining: technique.cooldown,
    };
    // Synchronous ref prevents two same-tick events from spending the same cooldown.
    cooldownsRef.current = [...cooldownsRef.current, cooldown];
    setActiveCooldowns(cooldownsRef.current);
  }, [enabled, availableTechniques, selectedIndex, onTechniqueSelected, validateTechnique, onTechniqueExecute]);

  useEffect(() => {
    if (activeCooldowns.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setActiveCooldowns(previous => {
        const next = previous.map(c => ({ ...c, remaining: Math.max(0, c.startTime + c.duration - now) }))
          .filter(c => c.remaining > 0);
        cooldownsRef.current = next;
        return next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [activeCooldowns.length]);

  // A stale selection must never cause Space to execute a different authored move.
  useEffect(() => {
    if (!availableTechniques.some(t => t.id === selectedId)) {
      const fallback = availableTechniques.find(t => validateTechniqueRules(t, player, range).canExecute);
      selectedIdRef.current = fallback?.id ?? availableTechniques[0]?.id;
      setSelectedId(selectedIdRef.current);
    }
  }, [availableTechniques, selectedId, player, range]);

  return {
    availableTechniques, selectedIndex, activeCooldowns,
    selectTechnique: (index) => {
      const technique = availableTechniques[index];
      if (!enabled || !technique) return;
      selectedIdRef.current = technique.id;
      setSelectedId(technique.id);
      onTechniqueSelected?.(technique);
    },
    executeTechnique, validateTechnique, isOnCooldown, getRemainingCooldown,
    hasResources: (technique) => player.stamina >= technique.staminaCost && player.ki >= technique.kiCost,
  };
}
export default useTechniqueSelection;
