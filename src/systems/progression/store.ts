/**
 * Persistent career progression store.
 *
 * **Korean**: 영구 경력 진행 저장소
 *
 * Holds the player's career record (fights, wins, streaks, experience,
 * level, per-archetype usage, and recent match history) and persists it to
 * `localStorage` after every match.
 *
 * Design notes:
 *  - All reads/writes are guarded: storage can be unavailable (SSR, privacy
 *    mode, quota exceeded) and must never break combat or navigation.
 *  - Stored payloads are validated and migrated defensively so corrupted or
 *    older data cannot crash the app.
 *  - State updates are pure functions of the previous profile, making the
 *    store trivially testable without a DOM.
 *
 * @module systems/progression/store
 * @category Progression
 * @korean 진행저장소
 */

import type { PlayerArchetype } from "@/types/common";
import {
  calculateMatchExperience,
  getLevelProgress,
  levelForExperience,
} from "./xp";
import type {
  ArchetypeRecord,
  CareerStats,
  MatchHistoryEntry,
  MatchProgressionInput,
  MatchProgressionResult,
  ProgressionProfile,
} from "./types";

/** `localStorage` key holding the career profile JSON. */
export const PROGRESSION_STORAGE_KEY = "blacktrigram_progression";

/** Current schema version of the persisted profile. */
export const PROGRESSION_PROFILE_VERSION = 1;

/** Maximum number of history entries retained (newest first). */
export const MAX_HISTORY_ENTRIES = 50;

/**
 * Empty career profile (level 1, no fights).
 */
export function createEmptyProfile(): ProgressionProfile {
  return {
    version: PROGRESSION_PROFILE_VERSION,
    stats: {
      totalFights: 0,
      totalWins: 0,
      totalLosses: 0,
      currentWinStreak: 0,
      bestWinStreak: 0,
      totalExperience: 0,
      totalRoundsWon: 0,
      totalRoundsLost: 0,
      bestCombatScore: 0,
    },
    history: [],
    archetypes: {},
  };
}

/**
 * Record a completed match into a profile, returning the new profile and
 * the derived progression summary.
 *
 * Pure function: does not read or write storage.
 */
export function applyMatchToProfile(
  profile: ProgressionProfile,
  input: MatchProgressionInput,
  timestamp: number = Date.now(),
): MatchProgressionResult {
  const previousLevel = levelForExperience(profile.stats.totalExperience);
  const xpEarned = calculateMatchExperience(input);
  const totalExperience = profile.stats.totalExperience + xpEarned;

  const playerRounds = Math.max(0, input.playerRounds);
  const opponentRounds = Math.max(0, input.opponentRounds);

  const currentWinStreak = input.playerWon
    ? profile.stats.currentWinStreak + 1
    : 0;

  const stats: CareerStats = {
    totalFights: profile.stats.totalFights + 1,
    totalWins: profile.stats.totalWins + (input.playerWon ? 1 : 0),
    totalLosses: profile.stats.totalLosses + (input.playerWon ? 0 : 1),
    currentWinStreak,
    bestWinStreak: Math.max(profile.stats.bestWinStreak, currentWinStreak),
    totalExperience,
    totalRoundsWon: profile.stats.totalRoundsWon + playerRounds,
    totalRoundsLost: profile.stats.totalRoundsLost + opponentRounds,
    bestCombatScore: Math.max(profile.stats.bestCombatScore, input.score),
  };

  const entry: MatchHistoryEntry = {
    id: `match_${timestamp}_${profile.stats.totalFights + 1}`,
    timestamp,
    outcome: input.playerWon ? "win" : "loss",
    playerArchetype: input.playerArchetype,
    opponentArchetype: input.opponentArchetype,
    playerRounds,
    opponentRounds,
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    rating: input.rating,
    score: Math.max(0, Math.min(100, Math.round(input.score))),
    damageDealt: Math.max(0, Math.round(input.damageDealt)),
    damageTaken: Math.max(0, Math.round(input.damageTaken)),
    xpEarned,
  };

  const history = [entry, ...profile.history].slice(0, MAX_HISTORY_ENTRIES);
  const archetypes = {
    ...profile.archetypes,
    [input.playerArchetype]: updateArchetypeRecord(
      profile.archetypes[input.playerArchetype],
      input,
      xpEarned,
      playerRounds,
      opponentRounds,
    ),
  };

  const nextProfile: ProgressionProfile = {
    version: PROGRESSION_PROFILE_VERSION,
    stats,
    history,
    archetypes,
  };

  const level = levelForExperience(totalExperience);

  return {
    profile: nextProfile,
    entry,
    xpEarned,
    totalExperience,
    leveledUp: level > previousLevel,
    previousLevel,
    level,
  };
}

function updateArchetypeRecord(
  existing: ArchetypeRecord | undefined,
  input: MatchProgressionInput,
  xpEarned: number,
  playerRounds: number,
  opponentRounds: number,
): ArchetypeRecord {
  const record: ArchetypeRecord = existing ?? {
    archetype: input.playerArchetype,
    fights: 0,
    wins: 0,
    losses: 0,
    experience: 0,
    roundsWon: 0,
    roundsLost: 0,
    bestScore: 0,
  };

  return {
    ...record,
    fights: record.fights + 1,
    wins: record.wins + (input.playerWon ? 1 : 0),
    losses: record.losses + (input.playerWon ? 0 : 1),
    experience: record.experience + xpEarned,
    roundsWon: record.roundsWon + playerRounds,
    roundsLost: record.roundsLost + opponentRounds,
    bestScore: Math.max(record.bestScore, input.score),
  };
}

/**
 * Derived, read-only view of a profile for UI consumption.
 */
export interface ProgressionSummary {
  readonly profile: ProgressionProfile;
  readonly level: number;
  readonly experienceInLevel: number;
  readonly experienceForNextLevel: number;
  readonly percentToNextLevel: number;
  readonly isMaxLevel: boolean;
  readonly winRate: number;
  readonly mostUsedArchetype: PlayerArchetype | null;
  readonly archetypeRecords: readonly ArchetypeRecord[];
}

/**
 * Derive the presentation summary of a profile.
 */
export function summarizeProfile(profile: ProgressionProfile): ProgressionSummary {
  const levelProgress = getLevelProgress(profile.stats.totalExperience);
  const archetypeRecords = Object.values(profile.archetypes).filter(
    (record): record is ArchetypeRecord => record !== undefined,
  );

  const mostUsedArchetype =
    archetypeRecords.length > 0
      ? archetypeRecords.reduce((best, record) =>
          record.fights > best.fights ||
          (record.fights === best.fights && record.wins > best.wins)
            ? record
            : best,
        ).archetype
      : null;

  return {
    profile,
    level: levelProgress.level,
    experienceInLevel: levelProgress.experienceInLevel,
    experienceForNextLevel: levelProgress.experienceForNextLevel,
    percentToNextLevel: levelProgress.percentToNextLevel,
    isMaxLevel: levelProgress.isMaxLevel,
    winRate:
      profile.stats.totalFights > 0
        ? profile.stats.totalWins / profile.stats.totalFights
        : 0,
    mostUsedArchetype,
    archetypeRecords: [...archetypeRecords].sort(
      (a, b) => b.fights - a.fights || b.wins - a.wins,
    ),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function sanitizeCareerStats(value: unknown): CareerStats {
  const raw = isRecord(value) ? value : {};
  return {
    totalFights: Math.max(0, toFiniteNumber(raw.totalFights, 0)),
    totalWins: Math.max(0, toFiniteNumber(raw.totalWins, 0)),
    totalLosses: Math.max(0, toFiniteNumber(raw.totalLosses, 0)),
    currentWinStreak: Math.max(0, toFiniteNumber(raw.currentWinStreak, 0)),
    bestWinStreak: Math.max(0, toFiniteNumber(raw.bestWinStreak, 0)),
    totalExperience: Math.max(0, toFiniteNumber(raw.totalExperience, 0)),
    totalRoundsWon: Math.max(0, toFiniteNumber(raw.totalRoundsWon, 0)),
    totalRoundsLost: Math.max(0, toFiniteNumber(raw.totalRoundsLost, 0)),
    bestCombatScore: Math.max(0, toFiniteNumber(raw.bestCombatScore, 0)),
  };
}

function isArchetype(value: unknown): value is PlayerArchetype {
  return (
    typeof value === "string" &&
    ["musa", "amsalja", "hacker", "jeongbo_yowon", "jojik_pokryeokbae"].includes(
      value,
    )
  );
}

function sanitizeHistoryEntry(value: unknown): MatchHistoryEntry | null {
  if (!isRecord(value)) return null;
  if (!isArchetype(value.playerArchetype) || !isArchetype(value.opponentArchetype)) {
    return null;
  }
  const outcome = value.outcome === "win" ? "win" : "loss";
  const rating =
    value.rating === "S" || value.rating === "A" || value.rating === "B"
      ? value.rating
      : "C";

  return {
    id: typeof value.id === "string" ? value.id : `match_${toFiniteNumber(value.timestamp, 0)}`,
    timestamp: toFiniteNumber(value.timestamp, 0),
    outcome,
    playerArchetype: value.playerArchetype,
    opponentArchetype: value.opponentArchetype,
    playerRounds: Math.max(0, toFiniteNumber(value.playerRounds, 0)),
    opponentRounds: Math.max(0, toFiniteNumber(value.opponentRounds, 0)),
    durationSeconds: Math.max(0, toFiniteNumber(value.durationSeconds, 0)),
    rating,
    score: Math.max(0, Math.min(100, toFiniteNumber(value.score, 0))),
    damageDealt: Math.max(0, toFiniteNumber(value.damageDealt, 0)),
    damageTaken: Math.max(0, toFiniteNumber(value.damageTaken, 0)),
    xpEarned: Math.max(0, toFiniteNumber(value.xpEarned, 0)),
  };
}

function sanitizeArchetypeRecord(
  archetype: PlayerArchetype,
  value: unknown,
): ArchetypeRecord | null {
  if (!isRecord(value)) return null;
  return {
    archetype,
    fights: Math.max(0, toFiniteNumber(value.fights, 0)),
    wins: Math.max(0, toFiniteNumber(value.wins, 0)),
    losses: Math.max(0, toFiniteNumber(value.losses, 0)),
    experience: Math.max(0, toFiniteNumber(value.experience, 0)),
    roundsWon: Math.max(0, toFiniteNumber(value.roundsWon, 0)),
    roundsLost: Math.max(0, toFiniteNumber(value.roundsLost, 0)),
    bestScore: Math.max(0, toFiniteNumber(value.bestScore, 0)),
  };
}

/**
 * Parse and validate a raw profile payload. Anything malformed degrades to
 * a clean, empty profile rather than throwing.
 */
export function sanitizeProfile(raw: unknown): ProgressionProfile {
  if (!isRecord(raw)) {
    return createEmptyProfile();
  }

  const stats = sanitizeCareerStats(raw.stats);
  const history = Array.isArray(raw.history)
    ? raw.history
        .map(sanitizeHistoryEntry)
        .filter((entry): entry is MatchHistoryEntry => entry !== null)
        .slice(0, MAX_HISTORY_ENTRIES)
    : [];

  const archetypes: Partial<Record<PlayerArchetype, ArchetypeRecord>> = {};
  if (isRecord(raw.archetypes)) {
    for (const [key, value] of Object.entries(raw.archetypes)) {
      if (!isArchetype(key)) continue;
      const record = sanitizeArchetypeRecord(key, value);
      if (record) archetypes[key] = record;
    }
  }

  return {
    version: PROGRESSION_PROFILE_VERSION,
    stats,
    history,
    archetypes,
  };
}

/**
 * Minimal storage interface so the store works with any storage (or none
 * in tests / SSR).
 */
export interface ProgressionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveDefaultStorage(): ProgressionStorage | null {
  try {
    if (typeof globalThis === "undefined" || !("localStorage" in globalThis)) {
      return null;
    }
    const storage = (globalThis as { localStorage?: ProgressionStorage })
      .localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

/**
 * Load the persisted profile, returning an empty profile when no data
 * exists or storage is unavailable/corrupted.
 */
export function loadProgressionProfile(
  storage: ProgressionStorage | null = resolveDefaultStorage(),
): ProgressionProfile {
  if (!storage) return createEmptyProfile();
  try {
    const raw = storage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return createEmptyProfile();
    return sanitizeProfile(JSON.parse(raw));
  } catch {
    return createEmptyProfile();
  }
}

/**
 * Persist a profile. Returns whether the write succeeded.
 */
export function saveProgressionProfile(
  profile: ProgressionProfile,
  storage: ProgressionStorage | null = resolveDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clear the persisted profile (used by tests / "reset career").
 */
export function clearProgressionProfile(
  storage: ProgressionStorage | null = resolveDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(createEmptyProfile()));
  } catch {
    // Storage unavailable — nothing to clear.
  }
}

// ---------------------------------------------------------------------------
// Reactive store (framework-agnostic, consumed via useSyncExternalStore)
// ---------------------------------------------------------------------------

type Listener = () => void;

let cachedProfile: ProgressionProfile | null = null;
const listeners = new Set<Listener>();
let customStorage: ProgressionStorage | null | undefined = undefined;

function activeStorage(): ProgressionStorage | null {
  return customStorage === undefined ? resolveDefaultStorage() : customStorage;
}

/**
 * Snapshot of the current profile. Stable reference between updates so it
 * can be used directly with React's `useSyncExternalStore`.
 */
export function getProgressionSnapshot(): ProgressionProfile {
  cachedProfile ??= loadProgressionProfile(activeStorage());
  return cachedProfile;
}

/**
 * Subscribe to profile changes.
 */
export function subscribeProgression(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setProfile(next: ProgressionProfile): ProgressionProfile {
  cachedProfile = next;
  saveProgressionProfile(next, activeStorage());
  listeners.forEach((listener) => listener());
  return next;
}

/**
 * Record a match in the active profile, persist it, and notify subscribers.
 */
export function recordMatchInStore(
  input: MatchProgressionInput,
  timestamp?: number,
): MatchProgressionResult {
  // Re-read the persisted profile each time so multiple tabs / sessions
  // stay consistent (cheap JSON parse, only written once per match).
  const current = loadProgressionProfile(activeStorage());
  const result = applyMatchToProfile(current, input, timestamp);
  setProfile(result.profile);
  return result;
}

/**
 * Reset the in-memory cache (test hook / career reset).
 */
export function resetProgressionCache(): void {
  cachedProfile = null;
}

/**
 * Override the storage used by the reactive store (tests / SSR).
 * Pass `null` to disable persistence, or `undefined` to restore default.
 */
export function setProgressionStorage(
  storage: ProgressionStorage | null | undefined,
): void {
  customStorage = storage;
  cachedProfile = null;
  listeners.forEach((listener) => listener());
}
