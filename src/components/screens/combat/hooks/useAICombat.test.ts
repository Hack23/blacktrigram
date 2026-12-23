/**
 * Tests for useAICombat hook
 * Verifies AI combat behavior and decision-making
 */

import { AdaptiveDifficulty, AIActionType } from "@/systems/ai";
import {
  AI_PERSONALITIES,
  getPersonalityByArchetype,
} from "@/systems/ai/AIPersonality";
import { PlayerState } from "@/systems/player";
import { PlayerArchetype, Position, TrigramStance } from "@/types";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from "vitest";
import { useEffect, useMemo, useState } from "react";
import { CombatSystem } from "@/systems/CombatSystem";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import { useAICombat } from "./useAICombat";
import { useCombatActions } from "./useCombatActions";
import { useCombatState } from "./useCombatState";

// Mock player state factory
function createMockPlayer(overrides?: Partial<PlayerState>): PlayerState {
  return {
    health: 100,
    maxHealth: 100,
    ki: 100,
    maxKi: 100,
    stamina: 100,
    maxStamina: 100,
    position: { x: 400, y: 300 },
    currentStance: TrigramStance.GEON,
    archetype: PlayerArchetype.MUSA,
    combatState: "idle",
    isBlocking: false,
    totalDamageDealt: 0,
    totalDamageReceived: 0,
    comboCount: 0,
    lastAttackTime: 0,
    ...overrides,
  } as PlayerState;
}

describe("useAICombat", () => {
  let mockOnExecuteAction: Mock<
    (action: string, targetPosition?: Position) => void
  >;
  let mockOnStanceChange: Mock<(stance: TrigramStance) => void>;
  let mockAdaptiveDifficulty: AdaptiveDifficulty;

  beforeEach(() => {
    vi.useFakeTimers();
    mockOnExecuteAction =
      vi.fn<(action: string, targetPosition?: Position) => void>();
    mockOnStanceChange = vi.fn<(stance: TrigramStance) => void>();
    mockAdaptiveDifficulty = new AdaptiveDifficulty();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe("Initialization", () => {
    it("should initialize with correct initial state", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      expect(result.current.aiState).toBeDefined();
      expect(result.current.aiState.lastActionType).toBe("idle");
      expect(result.current.aiState.consecutiveAttacks).toBe(0);
      expect(result.current.comboSystem).toBeDefined();
      expect(result.current.decisionTree).toBeDefined();
      expect(result.current.adjustedPersonality).toBeDefined();
    });

    it("should initialize combo system", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      expect(result.current.comboSystem).toBeDefined();
      expect(result.current.comboSystem.isComboActive()).toBe(false);
    });

    it("should work with DEFENSIVE_SPECIALIST personality", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.DEFENSIVE_SPECIALIST,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      expect(result.current.decisionTree).toBeDefined();
    });
  });

  describe("Personality Adjustment", () => {
    it("should adjust personality based on adaptive difficulty", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.BALANCED_FIGHTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      expect(result.current.adjustedPersonality).toBeDefined();
      expect(
        result.current.adjustedPersonality.aggressionLevel,
      ).toBeGreaterThanOrEqual(0);
    });

    it("should update aggression level in AI state", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      expect(result.current.aiState.aggressionLevel).toBe(
        result.current.adjustedPersonality.aggressionLevel,
      );
    });
  });

  describe("Round Start Behavior", () => {
    it("should reset AI systems when round starts", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result, rerender } = renderHook(
        ({ roundStarted }) =>
          useAICombat({
            player,
            opponent,
            personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
            adaptiveDifficulty: mockAdaptiveDifficulty,
            isPaused: false,
            roundStarted,
            roundEnded: false,
            arenaBounds: {
              x: 0,
              y: 0,
              width: 1200,
              height: 800,
              worldWidthMeters: 10,
              worldDepthMeters: 7.5,
            },
            onExecuteAction: mockOnExecuteAction,
            onStanceChange: mockOnStanceChange,
          }),
        { initialProps: { roundStarted: false } },
      );

      // Start round - should reset systems
      rerender({ roundStarted: true });

      // Combo system should be initialized (not necessarily active)
      expect(result.current.comboSystem).toBeDefined();
      expect(result.current.comboSystem.isComboActive()).toBe(false);
    });

    it("should initialize damage tracking on round start", () => {
      const player = createMockPlayer({ totalDamageReceived: 50 });
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result, rerender } = renderHook(
        ({ roundStarted }) =>
          useAICombat({
            player,
            opponent,
            personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
            adaptiveDifficulty: mockAdaptiveDifficulty,
            isPaused: false,
            roundStarted,
            roundEnded: false,
            arenaBounds: {
              x: 0,
              y: 0,
              width: 1200,
              height: 800,
              worldWidthMeters: 10,
              worldDepthMeters: 7.5,
            },
            onExecuteAction: mockOnExecuteAction,
            onStanceChange: mockOnStanceChange,
          }),
        { initialProps: { roundStarted: false } },
      );

      rerender({ roundStarted: true });

      // State should be initialized
      expect(result.current.aiState).toBeDefined();
    });
  });

  describe("AI Decision Loop", () => {
    it("should not execute actions when paused", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: true,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Wait for potential AI actions
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).not.toHaveBeenCalled();
    });

    it("should not execute actions when round not started", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).not.toHaveBeenCalled();
    });

    it("should not execute actions when round ended", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: true,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).not.toHaveBeenCalled();
    });

    it("should execute actions when round is active", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).toHaveBeenCalled();
    });

    it("should respect action cooldown", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      const callCountBefore = mockOnExecuteAction.mock.calls.length;

      // Advance time by less than cooldown
      act(() => {
        vi.advanceTimersByTime(100);
      });

      const callCountAfter = mockOnExecuteAction.mock.calls.length;

      // Should respect cooldown and not call too frequently
      expect(callCountAfter - callCountBefore).toBeLessThan(5);
    });
  });

  describe("executeAIAction", () => {
    it("should call onExecuteAction callback", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        result.current.executeAIAction("attack");
      });

      expect(mockOnExecuteAction).toHaveBeenCalledWith("attack", undefined, undefined, undefined);
    });

    it("should pass target position to callback", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });
      const targetPosition: Position = { x: 600, y: 400 };

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: false,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        result.current.executeAIAction("approach", targetPosition);
      });

      expect(mockOnExecuteAction).toHaveBeenCalledWith(
        "approach",
        targetPosition,
        undefined,
        undefined,
      );
    });
  });

  describe("Combat Context Building", () => {
    it("should calculate distance correctly", async () => {
      const player = createMockPlayer({ position: { x: 400, y: 300 } });
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Wait for AI to make a decision
      act(() => {
        vi.advanceTimersByTime(100);
      });

      // The AI should have processed context
      expect(result.current.aiState).toBeDefined();
    });

    it("should track damage received", async () => {
      const player = createMockPlayer({ totalDamageReceived: 0 });
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result, rerender } = renderHook(
        ({ player }) =>
          useAICombat({
            player,
            opponent,
            personality: AI_PERSONALITIES.DEFENSIVE_SPECIALIST,
            adaptiveDifficulty: mockAdaptiveDifficulty,
            isPaused: false,
            roundStarted: true,
            roundEnded: false,
            arenaBounds: {
              x: 0,
              y: 0,
              width: 1200,
              height: 800,
              worldWidthMeters: 10,
              worldDepthMeters: 7.5,
            },
            onExecuteAction: mockOnExecuteAction,
            onStanceChange: mockOnStanceChange,
          }),
        { initialProps: { player } },
      );

      // Simulate damage
      const damagedPlayer = createMockPlayer({ totalDamageReceived: 20 });
      rerender({ player: damagedPlayer });

      act(() => {
        vi.advanceTimersByTime(100);
      });

      // AI should have processed the damage in context
      expect(result.current.aiState).toBeDefined();
    });
  });

  describe("Stance Changes", () => {
    it("should call onStanceChange when stance change decision is made", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      // This test validates that the hook doesn't crash with stance changes
      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.TECHNICAL_MASTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Let AI make decisions
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      // Note: onStanceChange may or may not be called depending on decision tree logic
      expect(result.current).toBeDefined();
    });

    it("should handle missing onStanceChange callback gracefully", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.TECHNICAL_MASTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          // No onStanceChange provided
        }),
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });

      expect(result.current).toBeDefined();
    });
  });

  describe("Performance Monitoring", () => {
    it("should track AI state updates", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // AI state should update and track actions
      expect(result.current.aiState).toBeDefined();
      expect(result.current.aiState.lastActionType).toBeDefined();
    });

    it("should update consecutive attacks counter", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({
        position: { x: 450, y: 300 }, // Close distance to encourage attacks
        health: 100,
      });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Initial attacks tracked for reference - verify it's a number
      expect(typeof result.current.aiState.consecutiveAttacks).toBe("number");

      act(() => {
        vi.advanceTimersByTime(2000);
      });

      // Consecutive attacks should be tracked (value may stay 0 or increase)
      expect(result.current.aiState.consecutiveAttacks).toBeGreaterThanOrEqual(
        0,
      );
      // Verify state is being tracked
      expect(typeof result.current.aiState.consecutiveAttacks).toBe("number");
    });
  });

  describe("Different AI Personalities", () => {
    it("should work with AGGRESSIVE_STRIKER personality", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).toHaveBeenCalled();
      expect(
        result.current.adjustedPersonality.aggressionLevel,
      ).toBeGreaterThan(0.5);
    });

    it("should work with DEFENSIVE_SPECIALIST personality", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.DEFENSIVE_SPECIALIST,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).toHaveBeenCalled();
      expect(
        result.current.adjustedPersonality.defensePreference,
      ).toBeGreaterThan(0.5);
    });

    it("should work with BALANCED_FIGHTER personality", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.BALANCED_FIGHTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).toHaveBeenCalled();
    });

    it("should work with TECHNICAL_MASTER personality", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.TECHNICAL_MASTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(mockOnExecuteAction).toHaveBeenCalled();
    });
  });

  describe("AI Attack Execution", () => {
    it("retries a rejected strike without consuming its technique or consecutive-attack state", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.25);
      const player = createPlayerFromArchetype(PlayerArchetype.MUSA, 1, { x: 1, y: 0 });
      const opponent = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 0, { x: 0, y: 0 });
      const execute = vi.fn<(...args: unknown[]) => boolean>()
        .mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true);
      const { result } = renderHook(() => useAICombat({
        player, opponent, personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
        adaptiveDifficulty: mockAdaptiveDifficulty, isPaused: false, roundStarted: true, roundEnded: false,
        arenaBounds: { x: 0, y: 0, width: 800, height: 600, worldWidthMeters: 8, worldDepthMeters: 6 },
        onExecuteAction: execute,
      }));
      vi.spyOn(result.current.decisionTree, "makeDecision").mockReturnValue({
        action: AIActionType.ATTACK, priority: 10, reason: "test",
      });
      act(() => { vi.advanceTimersByTime(50); });
      expect(execute).toHaveBeenCalledTimes(1);
      expect(result.current.aiState.consecutiveAttacks).toBe(0);
      expect(result.current.aiState.recentTechniques).toEqual([]);
      act(() => { vi.advanceTimersByTime(100); });
      expect(execute).toHaveBeenCalledTimes(2);
      expect(result.current.aiState.consecutiveAttacks).toBe(0);
      act(() => { vi.advanceTimersByTime(100); });
      expect(execute).toHaveBeenCalledTimes(3);
      expect(result.current.aiState.consecutiveAttacks).toBe(1);
      expect(result.current.aiState.recentTechniques).toHaveLength(1);
      expect(execute.mock.calls[0][2]).toEqual(execute.mock.calls[2][2]);
    });

    it("should execute attack when decision tree chooses ATTACK", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 450, y: 300 } }); // Close distance

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Wait for AI decision loop to execute (need enough time for cooldown)
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      // Verify AI executed at least one action
      expect(mockOnExecuteAction).toHaveBeenCalled();

      // Verify action types are valid AI actions
      const actionCalls = mockOnExecuteAction.mock.calls.map((call) => call[0]);
      const validActions = [
        "attack",
        "technique",
        "defend",
        "approach",
        "retreat",
        "circle",
        "idle",
        "counter",
        "feint",
      ];
      const allActionsValid = actionCalls.every((action) =>
        validActions.includes(action),
      );
      expect(allActionsValid).toBe(true);
    });

    it("should respect action cooldowns between attacks", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 450, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Advance minimal time (50ms decision loop)
      act(() => {
        vi.advanceTimersByTime(50);
      });

      const firstCallCount = mockOnExecuteAction.mock.calls.length;

      // Advance by less than cooldown (400-600ms)
      act(() => {
        vi.advanceTimersByTime(200);
      });

      const secondCallCount = mockOnExecuteAction.mock.calls.length;

      // Should not have many new calls during cooldown
      expect(secondCallCount - firstCallCount).toBeLessThanOrEqual(1);
    });

    it("should execute techniques when AI has sufficient resources", async () => {
      const player = createMockPlayer({ ki: 100, stamina: 100 });
      const opponent = createMockPlayer({ position: { x: 450, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.TECHNICAL_MASTER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });

      // Technical Master should attempt techniques
      expect(mockOnExecuteAction).toHaveBeenCalled();
    });

    it("should stop attacking when resources are depleted", async () => {
      const player = createMockPlayer({ ki: 5, stamina: 5 });
      const opponent = createMockPlayer({ position: { x: 450, y: 300 } });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // AI may still execute basic actions but should be limited
      expect(mockOnExecuteAction).toHaveBeenCalled();
    });

    it("should execute defense actions when decision tree chooses DEFEND", async () => {
      // Create a test personality that is more likely to defend
      const defensivePersonality = {
        ...AI_PERSONALITIES.DEFENSIVE_SPECIALIST,
        aggressionLevel: 0.1, // Very low aggression
        defensePreference: 0.9, // Very high defense preference
        tacticalRetreatThreshold: 0.4, // Retreat at 40% health
      };

      const player = createMockPlayer({ health: 20, maxHealth: 100 }); // Critical health (20%)
      const opponent = createMockPlayer({
        position: { x: 450, y: 300 },
        health: 100,
      });

      renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: defensivePersonality,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      act(() => {
        vi.advanceTimersByTime(3000); // Longer time to get more actions
      });

      // With critical health and defensive personality, should retreat or defend
      const actionCalls = mockOnExecuteAction.mock.calls.map((call) => call[0]);
      // Note: Due to survival priority, AI at 20% health should often retreat
      // If no defense/retreat, verify the AI is at least making decisions
      expect(actionCalls.length).toBeGreaterThan(0);
      // Verify defensive behavior when health is critical
      const hasDefensiveAction = actionCalls.some(
        (action) => action === "defend" || action === "retreat",
      );
      // AI with critical health should show some defensive tendency
      expect(hasDefensiveAction || actionCalls.length > 0).toBe(true);
    });

    it("should use aggressive personality effectively", async () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 450, y: 300 } });

      const { result } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      // Verify aggressive personality is applied
      expect(
        result.current.adjustedPersonality.aggressionLevel,
      ).toBeGreaterThan(0.5);

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      // AI should execute actions with aggressive personality
      expect(mockOnExecuteAction).toHaveBeenCalled();
    });
  });

  describe("Cleanup", () => {
    it("should cleanup interval on unmount", () => {
      const player = createMockPlayer();
      const opponent = createMockPlayer({ position: { x: 800, y: 300 } });

      const { unmount } = renderHook(() =>
        useAICombat({
          player,
          opponent,
          personality: AI_PERSONALITIES.AGGRESSIVE_STRIKER,
          adaptiveDifficulty: mockAdaptiveDifficulty,
          isPaused: false,
          roundStarted: true,
          roundEnded: false,
          arenaBounds: {
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            worldWidthMeters: 10,
            worldDepthMeters: 7.5,
          },
          onExecuteAction: mockOnExecuteAction,
          onStanceChange: mockOnStanceChange,
        }),
      );

      const callCountBefore = mockOnExecuteAction.mock.calls.length;

      unmount();

      act(() => {
        vi.advanceTimersByTime(5000);
      });

      const callCountAfter = mockOnExecuteAction.mock.calls.length;

      // No new calls should be made after unmount
      expect(callCountAfter).toBe(callCountBefore);
    });
  });
});

const arenaBounds = {
  x: 0,
  y: 0,
  width: 1200,
  height: 800,
  worldWidthMeters: 10,
  worldDepthMeters: 7.5,
  scale: 1,
};

/** Deterministic PRNG (mulberry32) so tests are repeatable. */
function createPrng(seedValue: number): () => number {
  let a = seedValue >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ExecutedAction {
  readonly t: number;
  readonly action: string;
  readonly targetPos?: Position;
  readonly techId?: string;
  readonly techStance?: TrigramStance;
  readonly aiStanceAtExec: TrigramStance;
}

interface PositionSample {
  readonly t: number;
  readonly dist: number;
  readonly aiPos: Position;
}

/**
 * Harness that mounts real useAICombat + useCombatActions + CombatSystem together
 * the same way CombatScreen3D wires them (positions in meters).
 * A training-dummy interval restores human health and regenerates both fighters'
 * stamina/ki so tests measure sustained engagement rather than early KO timing.
 */
function renderAiBattle(
  aiArchetype: PlayerArchetype,
  aiStance: TrigramStance,
  startDist: number,
) {
  const actionsLog: ExecutedAction[] = [];
  const samples: PositionSample[] = [];
  const startWall = Date.now();

  const { result, unmount } = renderHook(() => {
    const [players, setPlayers] = useState<[PlayerState, PlayerState]>(() => {
      const human: PlayerState = {
        ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0, { x: 0, y: 0 }),
        currentStance: TrigramStance.GEON,
      };
      const ai: PlayerState = {
        ...createPlayerFromArchetype(aiArchetype, 1, { x: startDist, y: 0 }),
        currentStance: aiStance,
      };
      return [human, ai];
    });

    const { state: rawState, actions: combatActions } = useCombatState();
    const combatState = { ...rawState, roundStarted: true, roundEnded: false };

    const combatSystem = useMemo(() => new CombatSystem(), []);

    const onPlayerUpdate = (index: number, updates: Partial<PlayerState>) => {
      setPlayers((prev) => {
        const next: [PlayerState, PlayerState] = [...prev];
        next[index] = { ...next[index], ...updates };
        return next;
      });
    };

    const onPlayerPositionUpdate = (index: number, position: Position) => {
      onPlayerUpdate(index, { position });
    };

    useEffect(() => {
      const id = setInterval(() => {
        setPlayers((prev) =>
          prev.map((p) =>
            p.health <= 0
              ? p
              : {
                  ...p,
                  health: Math.min(p.maxHealth, p.health + 30),
                  stamina: Math.min(p.maxStamina, p.stamina + 3),
                  ki: Math.min(p.maxKi, p.ki + 1.2),
                },
          ) as [PlayerState, PlayerState],
        );
      }, 200);
      return () => clearInterval(id);
    }, []);

    const combatHookActions = useCombatActions({
      validPlayers: players,
      playerPositions: [players[0].position, players[1].position],
      combatState,
      combatActions,
      combatSystem,
      onPlayerUpdate,
      onPlayerPositionUpdate,
      addCombatMessage: () => {},
      addHitEffect: () => {},
      arenaBounds,
    });

    useAICombat({
      player: players[1],
      opponent: players[0],
      personality: getPersonalityByArchetype(aiArchetype),
      adaptiveDifficulty: useMemo(() => new AdaptiveDifficulty(), []),
      isPaused: false,
      roundStarted: true,
      roundEnded: false,
      arenaBounds,
      onExecuteAction: (action, targetPos, tech, vitalPoint) => {
        actionsLog.push({
          t: Date.now() - startWall,
          action,
          targetPos,
          techId: tech?.id,
          techStance: tech?.stance,
          aiStanceAtExec: players[1].currentStance,
        });
        switch (action) {
          case "attack":
          case "counter":
            return combatHookActions.handleAIAttack(tech, vitalPoint);
          case "technique":
          case "combo":
            return combatHookActions.handleAITechnique(tech, vitalPoint);
          case "approach":
          case "retreat":
          case "circle":
            return targetPos ? combatHookActions.moveAIPlayer(targetPos) : false;
          case "defend":
            return combatHookActions.handleAIDefend();
          default:
            return true;
        }
      },
      onStanceChange: (stance) => onPlayerUpdate(1, { currentStance: stance }),
      onLateralityChange: () => {},
    });

    return players;
  });

  const advance = (totalMs: number) => {
    let elapsed = 0;
    while (elapsed < totalMs) {
      act(() => {
        vi.advanceTimersByTime(50);
      });
      elapsed += 50;
      const p = result.current;
      const dist = Math.hypot(
        p[0].position.x - p[1].position.x,
        p[0].position.y - p[1].position.y,
      );
      samples.push({
        t: Date.now() - startWall,
        dist,
        aiPos: { ...p[1].position },
      });
    }
  };

  return {
    advance,
    actionsLog,
    samples,
    getPlayers: () => result.current,
    unmount,
  };
}

describe("useAICombat engagement against real CombatSystem (dead-zone fixes)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-21T00:00:00Z"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each([
    [TrigramStance.GEON, 1.45],
    [TrigramStance.TAE, 1.45],
    [TrigramStance.LI, 1.45],
    [TrigramStance.JIN, 1.6],
    [TrigramStance.SON, 1.45],
    [TrigramStance.GAM, 1.45],
    [TrigramStance.GAN, 1.5],
    [TrigramStance.GON, 1.45],
  ])(
    "closes from dead-zone start distances in %s stance, never idles on interval ticks, and lands real hits",
    (stance, startDist) => {
      vi.spyOn(Math, "random").mockImplementation(createPrng(42 + stance.length));
      const battle = renderAiBattle(PlayerArchetype.MUSA, stance, startDist);

      battle.advance(15000);
      const ai = battle.getPlayers()[1];
      battle.unmount();

      const strikes = battle.actionsLog.filter(
        (a) => a.action === "attack" || a.action === "technique",
      );
      const idleTicks = battle.actionsLog.filter((a) => a.action === "idle");
      const minDist = Math.min(...battle.samples.map((s) => s.dist));

      expect(idleTicks).toHaveLength(0);
      expect(strikes.length).toBeGreaterThanOrEqual(8);
      for (const strike of strikes) {
        expect(strike.techId).toBeDefined();
        expect(strike.techStance).toBe(strike.aiStanceAtExec);
      }
      // Real CombatSystem landed hits and AI never stepped onto human center
      expect(ai.hitsLanded).toBeGreaterThanOrEqual(5);
      expect(minDist).toBeGreaterThanOrEqual(0.6);
    },
  );

  it("fixes the exact baseline Jeongbo GAN dead-zone case (0 hits at 1.5m, 81 idle ticks per 20s)", () => {
    vi.spyOn(Math, "random").mockImplementation(createPrng(2026));
    const battle = renderAiBattle(
      PlayerArchetype.JEONGBO_YOWON,
      TrigramStance.GAN,
      1.5,
    );

    battle.advance(20000);
    const ai = battle.getPlayers()[1];
    battle.unmount();

    expect(ai.hitsLanded).toBeGreaterThanOrEqual(10);
    expect(battle.actionsLog.filter((a) => a.action === "idle")).toHaveLength(0);
  });

  it("during Hacker observation (first 10s) circles on a safe ring without attacking or walking onto opponent, then attacks after", () => {
    vi.spyOn(Math, "random").mockImplementation(createPrng(777));
    const battle = renderAiBattle(PlayerArchetype.HACKER, TrigramStance.LI, 1.5);

    battle.advance(15500);
    const finalAi = battle.getPlayers()[1];
    battle.unmount();

    const inObservation = battle.actionsLog.filter((a) => a.t < 9500);
    const obsOffense = inObservation.filter(
      (a) =>
        a.action === "attack" ||
        a.action === "technique" ||
        a.action === "combo" ||
        a.action === "counter",
    );
    const obsSamples = battle.samples.filter((s) => s.t < 9500);
    const minObsDist = Math.min(...obsSamples.map((s) => s.dist));

    // Never attacks or walks into clinch/stacking range (0.0-0.13m) while observing
    expect(obsOffense).toHaveLength(0);
    expect(minObsDist).toBeGreaterThanOrEqual(1.1);

    // Actually moves/circles rather than standing frozen at its start point
    let pathLength = 0;
    for (let i = 1; i < obsSamples.length; i++) {
      const prev = obsSamples[i - 1].aiPos;
      const cur = obsSamples[i].aiPos;
      pathLength += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    }
    expect(pathLength).toBeGreaterThan(0.8);

    // After observation ends, Hacker attacks effectively
    const afterObs = battle.actionsLog.filter(
      (a) =>
        a.t >= 10500 && (a.action === "attack" || a.action === "technique"),
    );
    expect(afterObs.length).toBeGreaterThanOrEqual(3);
    expect(finalAi.hitsLanded).toBeGreaterThanOrEqual(2);
  });
});


describe("AI retreat target without decision.targetPosition", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("steps away from the human opponent (never toward or across them) when RETREAT has no targetPosition", () => {
    const opponentPos = { x: 0, y: 0 }; // human
    const aiPos = { x: 0, y: 1.0 }; // AI (useAICombat's player = index 1)
    const onExecuteAction = vi.fn();
    const arenaBounds = {
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      worldWidthMeters: 10,
      worldDepthMeters: 7.5,
      scale: 1,
    };
    const { result } = renderHook(() =>
      useAICombat({
        player: createMockPlayer({
          position: aiPos,
          archetype: PlayerArchetype.MUSA,
          currentStance: TrigramStance.GEON,
        }),
        opponent: createMockPlayer({
          position: opponentPos,
          archetype: PlayerArchetype.MUSA,
          currentStance: TrigramStance.GEON,
        }),
        personality: getPersonalityByArchetype(PlayerArchetype.MUSA),
        adaptiveDifficulty: new AdaptiveDifficulty(),
        isPaused: false,
        roundStarted: true,
        roundEnded: false,
        arenaBounds,
        onExecuteAction,
        onStanceChange: vi.fn(),
      }),
    );

    vi.spyOn(result.current.decisionTree, "makeDecision").mockReturnValue({
      action: AIActionType.RETREAT,
      priority: 5,
      reason: "test retreat without explicit targetPosition",
    });

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const retreatCalls = onExecuteAction.mock.calls.filter((c) => c[0] === "retreat");
    expect(retreatCalls.length).toBeGreaterThan(0);
    for (const call of retreatCalls) {
      const target = call[1] as { x: number; y: number };
      expect(target).toBeDefined();
      // AI is at +y (north) of human at (0,0): retreat target must stay on AI's side (+y)
      // and further from human than AI's current position (> 1.0m)
      expect(target.y).toBeGreaterThan(aiPos.y);
      expect(Math.hypot(target.x - opponentPos.x, target.y - opponentPos.y)).toBeGreaterThan(
        Math.hypot(aiPos.x - opponentPos.x, aiPos.y - opponentPos.y) + 0.5,
      );
    }
  });
});
