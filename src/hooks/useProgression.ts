/**
 * useProgression - React binding for the persistent career profile.
 *
 * **Korean**: 진행 상태 훅
 *
 * Exposes the live career profile (serialized into `localStorage` after
 * every match) and a bound `recordMatch` function. State is read through
 * `useSyncExternalStore` so any component (end screen, career screen,
 * intro) reflects progression changes immediately.
 *
 * @module hooks/useProgression
 * @category Hooks
 * @korean 진행훅
 */

import { useCallback, useSyncExternalStore } from "react";
import type {
  MatchProgressionInput,
  MatchProgressionResult,
  ProgressionProfile,
} from "@/systems/progression/types";
import {
  recordMatchInStore,
  subscribeProgression,
  summarizeProfile,
  type ProgressionSummary,
} from "@/systems/progression/store";
import {
  getProgressionSnapshot,
} from "@/systems/progression/store";

export interface UseProgressionResult {
  /** Current persisted career profile */
  readonly profile: ProgressionProfile;
  /** Derived presentation summary (level, win rate, archetype records) */
  readonly summary: ProgressionSummary;
  /** Record a completed match and persist the updated profile */
  readonly recordMatch: (
    input: MatchProgressionInput,
  ) => MatchProgressionResult;
}

/**
 * Hook to read and update career progression.
 */
export function useProgression(): UseProgressionResult {
  const profile = useSyncExternalStore(
    subscribeProgression,
    getProgressionSnapshot,
    getProgressionSnapshot,
  );

  const recordMatch = useCallback(
    (input: MatchProgressionInput) => recordMatchInStore(input),
    [],
  );

  return {
    profile,
    summary: summarizeProfile(profile),
    recordMatch,
  };
}

export default useProgression;
