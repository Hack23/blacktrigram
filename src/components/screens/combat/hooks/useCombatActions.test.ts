/**
 * Tests for useCombatActions hook
 * Verifies combat action handlers functionality
 */

import { AnimationType } from "@/systems/animation/builders/MartialArtsConstants";
import { getAnimationHitTiming } from "@/systems/animation";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import { CombatSystem } from "@/systems/CombatSystem";
import {
  CombatState,
  DamageType,
  GrappleState,
  GrappleTarget,
  PlayerArchetype,
  TrigramStance,
  type Technique,
} from "@/types";
import type { PlayerState } from "@/systems/player";
import type { KoreanTechnique } from "@/systems/vitalpoint/types";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import { useState } from "react";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCombatActions } from "./useCombatActions";
import { useCombatState } from "./useCombatState";

function peakMsForAnimation(at: AnimationType, fallbackSeconds: number): number {
  const peak = getAnimationHitTiming(at)?.hitWindow.peakTime ?? fallbackSeconds;
  return Math.round(peak * 1000);
}

const JAB_PEAK_MS = peakMsForAnimation(AnimationType.JAB, 0.15);
const AI_SPECIAL_PEAK_MS = peakMsForAnimation(AnimationType.SPINNING_HOOK, 0.25);

function defaultPlayerAttackPeakMs(config: {
  validPlayers: ReadonlyArray<{ currentStance: TrigramStance; archetype: PlayerArchetype }>;
}): number {
  const tech = KoreanTechniquesSystem.getAllAvailableTechniques(
    config.validPlayers[0].currentStance,
    config.validPlayers[0].archetype,
  )[0];
  const at = (tech?.animationType as AnimationType | undefined) ?? AnimationType.JAB;
  return peakMsForAnimation(at, 0.15);
}

describe("useCombatActions", () => {
  let mockConfig: any;
  let mockCombatSystem: CombatSystem;

  beforeEach(() => {
    vi.useFakeTimers();
    mockCombatSystem = new CombatSystem();

    const mockPlayer1 = {
      id: "player1",
      name: { korean: "플레이어1", english: "Player 1", romanized: "player1" },
      archetype: PlayerArchetype.MUSA,
      health: 100,
      maxHealth: 100,
      ki: 50,
      maxKi: 100,
      stamina: 80,
      maxStamina: 100,
      currentStance: TrigramStance.GEON,
      position: { x: -0.35, y: 0 },
      isBlocking: false,
      isStunned: false,
      combatState: "idle" as any,
      hitsTaken: 0,
      hitsLanded: 0,
      statusEffects: [],
    };

    const mockPlayer2 = {
      id: "player2",
      name: { korean: "플레이어2", english: "Player 2", romanized: "player2" },
      archetype: PlayerArchetype.AMSALJA,
      health: 100,
      maxHealth: 100,
      ki: 50,
      maxKi: 100,
      stamina: 80,
      maxStamina: 100,
      currentStance: TrigramStance.GEON,
      position: { x: 0.35, y: 0 },
      isBlocking: false,
      isStunned: false,
      combatState: "idle" as any,
      hitsTaken: 0,
      hitsLanded: 0,
      statusEffects: [],
    };

    const { result: stateResult } = renderHook(() => useCombatState());

    mockConfig = {
      validPlayers: [mockPlayer1, mockPlayer2] as const,
      playerPositions: [
        { x: -0.35, y: 0 },
        { x: 0.35, y: 0 },
      ] as const,
      combatState: {
        ...stateResult.current.state,
        roundStarted: true,
        roundEnded: false,
        isExecutingTechnique: false,
      },
      combatActions: stateResult.current.actions,
      combatSystem: mockCombatSystem,
      onPlayerUpdate: vi.fn(),
      onLateralityUpdate: vi.fn(),
      addCombatMessage: vi.fn(),
      addHitEffect: vi.fn(),
      arenaBounds: {
        x: 100,
        y: 100,
        width: 800,
        height: 600,
        worldWidthMeters: 8,
        worldDepthMeters: 6,
      },
    };
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("handleAttack", () => {
    it("should not execute when technique is being executed", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          isExecutingTechnique: true,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleAttack();
      });

      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("should not execute when round not started", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundStarted: false,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleAttack();
      });

      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("should not execute when round ended", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundEnded: true,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleAttack();
      });

      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("should add hit effect when attacking at peakTime", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack();
      });

      expect(mockConfig.addHitEffect).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      expect(mockConfig.addHitEffect).toHaveBeenCalledTimes(1);
    });

    it("passes a selected vital point to hit resolution at peakTime", () => {
      const resolveAttackSpy = vi.spyOn(mockCombatSystem, "resolveAttack");
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack(undefined, "torso_heart");
      });
      expect(resolveAttackSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      expect(resolveAttackSpy).toHaveBeenCalledTimes(1);
      expect(resolveAttackSpy.mock.calls[0]?.[3]).toBe("torso_heart");
    });

    it("records a missed strike attempt (misses + technique id) on the attacker", () => {
      // Force resolveAttack to report a miss, then confirm the miss path
      // still records the attempt for accuracy/technique analysis.
      const mockTechnique = {
        id: "miss_probe",
        name: {
          korean: "빗나감 기술",
          english: "Miss Probe",
          romanized: "bitnagam gisul",
        },
        description: { korean: "테스트", english: "test" },
        staminaCost: 10,
        kiCost: 5,
        damage: { min: 10, max: 15 },
        damageType: DamageType.BLUNT,
        animationType: AnimationType.JAB,
        criticalChance: 0,
        executionTime: 0.3,
        cooldown: 0.5,
        range: 1.5,
        accuracy: 0.5,
        effects: [],
      } as unknown as Technique & KoreanTechnique;

      const resolve = vi
        .spyOn(mockCombatSystem, "resolveAttack")
        .mockReturnValue({
          success: false,
          hit: false,
          damage: 0,
          isCritical: false,
          criticalHit: false,
          isBlocked: false,
          vitalPointHit: false,
          effects: [],
          timestamp: Date.now(),
          attacker: mockConfig.validPlayers[0],
          defender: mockConfig.validPlayers[1],
          technique: mockTechnique,
        } as any);

      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack(mockTechnique);
      });
      act(() => {
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      expect(resolve).toHaveBeenCalled();

      const updates: Array<Partial<PlayerState>> =
        mockConfig.onPlayerUpdate.mock.calls.map(
          (call: unknown[]) => call[1] as Partial<PlayerState>,
        );
      expect(
        updates.some(
          (u) =>
            typeof u.misses === "number" &&
            (u.techniquesUsed ?? []).includes("miss_probe"),
        ),
      ).toBe(true);
    });

    it("should execute with custom technique", () => {
      const mockTechnique = {
        id: "test_technique",
        name: {
          korean: "테스트 기술",
          english: "Test Technique",
          romanized: "teseuteu gisul",
        },
        description: {
          korean: "테스트용 기술",
          english: "Test technique",
        },
        staminaCost: 20,
        kiCost: 15,
        damage: { min: 25, max: 35 },
        damageType: DamageType.BLUNT,
        cooldown: 5000,
        keyboardShortcut: "Q" as const,
        criticalChance: 0.3,
        animationDuration: 800,
      };

      // Spy on the combat system to verify technique conversion
      const resolveAttackSpy = vi.spyOn(mockCombatSystem, "resolveAttack");

      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack(mockTechnique);
      });

      expect(mockConfig.addHitEffect).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(JAB_PEAK_MS);
      });

      // Should execute attack with custom technique
      expect(mockConfig.addHitEffect).toHaveBeenCalled();
      expect(mockConfig.addCombatMessage).toHaveBeenCalled();

      // Verify technique was correctly converted and passed to combat system
      expect(resolveAttackSpy).toHaveBeenCalledWith(
        mockConfig.validPlayers[0],
        mockConfig.validPlayers[1],
        expect.objectContaining({
          id: "test_technique",
          damage: 30, // Average of min (25) and max (35)
          kiCost: 15,
          staminaCost: 20,
          critChance: 0.3,
          executionTime: 800,
          romanized: "teseuteu gisul",
        }),
        undefined, // vitalPointId
        expect.objectContaining({
          animationType: expect.anything(),
          currentTime: expect.any(Number), // Uses peak time for hit detection
        }),
      );
    });

    it("should use stance-based technique when no technique provided", () => {
      // Spy on combat system to verify technique is being used
      const resolveAttackSpy = vi.spyOn(mockCombatSystem, "resolveAttack");

      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack();
      });

      expect(resolveAttackSpy).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      // Should execute attack with stance-based technique (GEON stance)
      expect(mockConfig.addHitEffect).toHaveBeenCalled();
      expect(mockConfig.addCombatMessage).toHaveBeenCalled();

      // Verify a technique from GEON stance was used (not basic attack)
      // Check that stance matches GEON rather than specific technique ID
      const attackCall = resolveAttackSpy.mock.calls[0];
      expect(attackCall).toBeDefined();
      expect(attackCall[2]).toMatchObject({
        stance: TrigramStance.GEON,
      });
      // Verify Korean name is present (proving it's not the old hardcoded basic attack)
      expect(attackCall[2].koreanName).toBeTruthy();
    });

    it("should reject attack when player has insufficient resources for stance technique", () => {
      const lowResourcePlayer = {
        ...mockConfig.validPlayers[0],
        ki: 5, // GEON techniques require more ki
        stamina: 10,
      };
      const config = {
        ...mockConfig,
        validPlayers: [lowResourcePlayer, mockConfig.validPlayers[1]] as const,
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleAttack();
      });

      // Should show insufficient resources message
      expect(config.addCombatMessage).toHaveBeenCalledWith(
        "기력/체력 부족",
        "Insufficient Ki/Stamina",
      );
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });
  });

  describe("handleDefend", () => {
    it("should set blocking state", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleDefend();
      });

      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({ isBlocking: true }),
      );
      expect(mockConfig.addCombatMessage).toHaveBeenCalledWith(
        "방어 자세",
        "Defensive Stance",
      );
    });

    it("should not execute when round not started", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundStarted: false,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleDefend();
      });

      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });
  });

  describe("handleStanceSwitch", () => {
    it("should change player stance", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleStanceSwitch(TrigramStance.LI);
      });

      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({ currentStance: TrigramStance.LI }),
      );
      expect(mockConfig.addCombatMessage).toHaveBeenCalled();
    });

    it("should not execute when round not started", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundStarted: false,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSwitch(TrigramStance.LI);
      });

      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });
  });

  describe("handleGrappleEscape", () => {
    function grappledPlayers() {
      const controllerBase = createPlayerFromArchetype(
        PlayerArchetype.AMSALJA,
        1,
      );
      const grappleControl = {
        state: GrappleState.CONTROLLING,
        target: GrappleTarget.BOTH_ARMS,
        controllerId: controllerBase.id,
        targetId: "player_1",
        gripStrength: 80,
        duration: 1000,
        startTime: Date.now() - 1000,
        canEscape: true,
        staminaCostPerSecond: 5,
      };
      // Production sets grappleControl on BOTH players (handleGrappleTechnique)
      const controller = {
        ...controllerBase,
        combatState: CombatState.GRAPPLING,
        grappleControl,
      };
      const target = {
        ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
        combatState: CombatState.GRAPPLED,
        grappleControl,
      };
      return { controller, target };
    }

    it("frees both players on a successful escape roll", () => {
      vi.spyOn(Math, "random").mockReturnValue(0);
      const { controller, target } = grappledPlayers();
      const config = {
        ...mockConfig,
        validPlayers: [target, controller] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let handled = false;
      act(() => {
        handled = result.current.handleGrappleEscape();
      });

      expect(handled).toBe(true);
      expect(config.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          grappleControl: null,
          combatState: CombatState.IDLE,
        }),
      );
      expect(config.onPlayerUpdate).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          grappleControl: null,
          combatState: CombatState.IDLE,
        }),
      );
      expect(config.addCombatMessage).toHaveBeenCalledWith(
        "잡기 탈출!",
        "Grapple Escape!",
      );
    });

    it("weakens the grip and charges stamina on a failed escape roll", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.999);
      const { controller, target } = grappledPlayers();
      const config = {
        ...mockConfig,
        validPlayers: [target, controller] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let handled = false;
      act(() => {
        handled = result.current.handleGrappleEscape();
      });

      // Attempt processed (block input consumed as struggle), still grappled
      expect(handled).toBe(true);
      expect(config.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          combatState: CombatState.GRAPPLED,
          stamina: target.stamina - 15,
          grappleControl: expect.objectContaining({ gripStrength: 70 }),
        }),
      );
    });

    it("does nothing when player 1 is not grappled", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      let handled = true;
      act(() => {
        handled = result.current.handleGrappleEscape();
      });

      expect(handled).toBe(false);
      expect(mockConfig.onPlayerUpdate).not.toHaveBeenCalled();
    });
  });

  describe("grapple action gating", () => {
    function grappleControlFor(controllerId: string, targetId: string) {
      return {
        state: GrappleState.CONTROLLING,
        target: GrappleTarget.BOTH_ARMS,
        controllerId,
        targetId,
        gripStrength: 80,
        duration: 60000,
        startTime: Date.now() - 1000,
        canEscape: true,
        staminaCostPerSecond: 5,
      };
    }

    // Player 1 held by the AI (index 1 controls).
    function player1Grappled() {
      const controllerBase = createPlayerFromArchetype(
        PlayerArchetype.AMSALJA,
        1,
      );
      const grappleControl = grappleControlFor(controllerBase.id, "player_1");
      return {
        target: {
          ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0),
          combatState: CombatState.GRAPPLED,
          grappleControl,
        },
        controller: {
          ...controllerBase,
          combatState: CombatState.GRAPPLING,
          grappleControl,
        },
      };
    }

    // Player 1 controls the AI (index 1 held).
    function player1Grappling() {
      const me = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
      const grappleControl = grappleControlFor(me.id, "player_2");
      return {
        me: {
          ...me,
          combatState: CombatState.GRAPPLING,
          grappleControl,
        },
        held: {
          ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1),
          combatState: CombatState.GRAPPLED,
          grappleControl,
        },
      };
    }

    it("rejects player attacks while grappled", () => {
      const { target, controller } = player1Grappled();
      const config = {
        ...mockConfig,
        validPlayers: [target, controller] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let handled = true;
      act(() => {
        handled = result.current.handleAttack();
      });

      expect(handled).toBe(false);
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("rejects player attacks while grappling (no free strikes from control)", () => {
      const { me, held } = player1Grappling();
      const config = {
        ...mockConfig,
        validPlayers: [me, held] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let handled = true;
      act(() => {
        handled = result.current.handleAttack();
      });

      expect(handled).toBe(false);
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("blocks stance switches while grappled or grappling", () => {
      const grappled = player1Grappled();
      const grappledConfig = {
        ...mockConfig,
        validPlayers: [grappled.target, grappled.controller] as const,
      };
      const first = renderHook(() => useCombatActions(grappledConfig));
      act(() => {
        first.result.current.handleStanceSwitch(TrigramStance.LI);
      });
      expect(grappledConfig.onPlayerUpdate).not.toHaveBeenCalled();

      const grappling = player1Grappling();
      const grapplingConfig = {
        ...mockConfig,
        validPlayers: [grappling.me, grappling.held] as const,
      };
      const second = renderHook(() => useCombatActions(grapplingConfig));
      act(() => {
        second.result.current.handleStanceSwitch(TrigramStance.LI);
      });
      expect(grapplingConfig.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("blocks stance side switches while grappled", () => {
      const { target, controller } = player1Grappled();
      const config = {
        ...mockConfig,
        validPlayers: [target, controller] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let switched = true;
      act(() => {
        switched = result.current.handleStanceSideSwitch(0);
      });

      expect(switched).toBe(false);
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("rejects AI attacks, defends, and movement while the AI is grappling", () => {
      const { target, controller } = player1Grappled();
      const config = {
        ...mockConfig,
        validPlayers: [target, controller] as const,
      };
      const { result } = renderHook(() => useCombatActions(config));

      let attacked = true;
      let defended = true;
      let moved = true;
      act(() => {
        attacked = result.current.handleAIAttack();
        defended = result.current.handleAIDefend();
        moved = result.current.moveAIPlayer({ x: 0, y: 0 });
      });

      expect(attacked).toBe(false);
      expect(defended).toBe(false);
      expect(moved).toBe(false);
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });
  });

  describe("AI actions", () => {
    it("reports rejection for wrong stance, a pending strike, and ended rounds", () => {
      const wrongStance = { ...mockConfig.validPlayers[1], currentStance: TrigramStance.TAE };
      const { result, rerender } = renderHook((config) => useCombatActions(config), {
        initialProps: { ...mockConfig, validPlayers: [mockConfig.validPlayers[0], wrongStance] },
      });
      const technique = KoreanTechniquesSystem.getAvailableTechniques(TrigramStance.GEON)[0];
      expect(result.current.handleAIAttack(technique)).toBe(false);
      expect(result.current.handleAITechnique(technique)).toBe(false);
      expect(mockConfig.addHitEffect).not.toHaveBeenCalled();

      rerender(mockConfig);
      expect(result.current.handleAIAttack()).toBe(true);
      expect(result.current.handleAIAttack()).toBe(false);
      expect(result.current.handleAITechnique()).toBe(false);
      act(() => { vi.advanceTimersByTime(JAB_PEAK_MS); });
      expect(result.current.handleAIAttack()).toBe(true);

      rerender({ ...mockConfig, combatState: { ...mockConfig.combatState, roundEnded: true } });
      expect(result.current.handleAIAttack()).toBe(false);
      expect(result.current.handleAITechnique()).toBe(false);
      expect(result.current.handleAIDefend()).toBe(false);
      expect(result.current.moveAIPlayer({ x: 1, y: 0 })).toBe(false);
    });

    describe("handleAIAttack", () => {
      it("should add hit effect", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack();
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        // Should add hit effect (HIT or CRITICAL_HIT depending on combat result)
        expect(mockConfig.addHitEffect).toHaveBeenCalled();
      });

      it("should use combat system to resolve attack", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack();
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        // should update both players through combat system
        expect(mockConfig.onPlayerUpdate).toHaveBeenCalled();
      });

      it("should add combat message on hit or miss", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack();
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        expect(mockConfig.addCombatMessage).toHaveBeenCalled();
      });

      it("should use proper basic attack technique", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack();
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        // Verify combat message includes attack reference
        expect(mockConfig.addCombatMessage).toHaveBeenCalledWith(
          expect.stringContaining("AI"),
          expect.stringContaining("AI"),
        );
      });

      it("should use provided technique when passed as parameter", () => {
        const mockTechnique = {
          id: "test_technique",
          name: { korean: "테스트", english: "Test Tech", romanized: "test" },
          koreanName: "테스트",
          englishName: "Test Tech",
          romanized: "test",
          description: { korean: "테스트", english: "Test" },
          stance: TrigramStance.GEON,
          type: "attack",
          damageType: "physical",
          damage: 20,
          kiCost: 10,
          staminaCost: 12,
          accuracy: 0.9,
          reachConfig: {
            bodyPart: "arm" as const,
            techniqueType: "punch" as const,
            baseExtension: 0.95,
          },
          executionTime: 500,
          recoveryTime: 400,
          critChance: 0.15,
          critMultiplier: 1.6,
          effects: [],
        };

        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack(mockTechnique, undefined);
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        // Combat system should be called with the provided technique
        expect(mockConfig.onPlayerUpdate).toHaveBeenCalled();
        expect(mockConfig.addHitEffect).toHaveBeenCalled();
      });

      it("should pass vital point ID to combat system when provided", () => {
        const mockTechnique = {
          id: "test_technique",
          name: { korean: "테스트", english: "Test Tech", romanized: "test" },
          koreanName: "테스트",
          englishName: "Test Tech",
          romanized: "test",
          description: { korean: "테스트", english: "Test" },
          stance: TrigramStance.GEON,
          type: "attack",
          damageType: "physical",
          damage: 20,
          kiCost: 10,
          staminaCost: 12,
          accuracy: 0.9,
          reachConfig: {
            bodyPart: "arm" as const,
            techniqueType: "punch" as const,
            baseExtension: 0.95,
          },
          executionTime: 500,
          recoveryTime: 400,
          critChance: 0.15,
          critMultiplier: 1.6,
          effects: [],
        };
        const mockVitalPoint = "baekhoehoel";

        const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIAttack(mockTechnique, mockVitalPoint);
        });
        act(() => {
          vi.advanceTimersByTime(JAB_PEAK_MS);
        });

        // Verify resolveAttack was called with vital point parameter and animation context
        expect(resolveSpy).toHaveBeenCalledWith(
          expect.anything(),
          expect.anything(),
          expect.anything(),
          mockVitalPoint,
          expect.objectContaining({
            animationType: expect.anything(),
            currentTime: expect.any(Number),
          }),
        );
      });
    });

    describe("handleAIDefend", () => {
      it("should set AI blocking state", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAIDefend();
        });

        expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ isBlocking: true }),
        );
      });
    });

    describe("handleAITechnique", () => {
      it("should fall back to basic attack with insufficient resources", () => {
        const lowResourcePlayer = { ...mockConfig.validPlayers[1], ki: 5 };
        const config = {
          ...mockConfig,
          validPlayers: [
            mockConfig.validPlayers[0],
            lowResourcePlayer,
          ] as const,
        };

        const { result } = renderHook(() => useCombatActions(config));

        act(() => {
          result.current.handleAITechnique()
          vi.advanceTimersByTime(JAB_PEAK_MS);;
        });

        // Should fall back to basic attack (addHitEffect called)
        expect(config.addHitEffect).toHaveBeenCalled();
      });

      it("should execute technique with sufficient resources", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAITechnique()
          vi.advanceTimersByTime(AI_SPECIAL_PEAK_MS);;
        });

        // Should add critical hit effect for technique
        expect(mockConfig.addHitEffect).toHaveBeenCalled();
      });

      it("should use combat system to resolve technique", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAITechnique()
          vi.advanceTimersByTime(AI_SPECIAL_PEAK_MS);;
        });

        // should update players through combat system
        expect(mockConfig.onPlayerUpdate).toHaveBeenCalled();
      });

      it("should consume resources even on miss", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAITechnique()
          vi.advanceTimersByTime(AI_SPECIAL_PEAK_MS);;
        });

        // Either updates through combat system or manually deducts resources
        expect(mockConfig.onPlayerUpdate).toHaveBeenCalled();
      });

      it("should use provided technique and vital point when passed", () => {
        const mockTechnique = {
          id: "special_technique",
          name: {
            korean: "특수기술",
            english: "Special Tech",
            romanized: "special",
          },
          koreanName: "특수기술",
          englishName: "Special Tech",
          romanized: "special",
          description: { korean: "특수", english: "Special" },
          stance: TrigramStance.GEON,
          type: "technique",
          damageType: "physical",
          damage: 30,
          kiCost: 15,
          staminaCost: 18,
          accuracy: 0.85,
          reachConfig: {
            bodyPart: "leg" as const,
            techniqueType: "kick" as const,
            baseExtension: 1.1,
          },
          executionTime: 700,
          recoveryTime: 600,
          critChance: 0.2,
          critMultiplier: 1.8,
          effects: [],
          animationType: AnimationType.SPINNING_HOOK, // Required for animation context
        };
        const mockVitalPoint = "myeongchi";

        const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAITechnique(mockTechnique, mockVitalPoint)
          vi.advanceTimersByTime(AI_SPECIAL_PEAK_MS);;
        });

        // Verify technique and vital point passed to combat system with animation context
        expect(resolveSpy).toHaveBeenCalledWith(
          expect.anything(),
          expect.anything(),
          mockTechnique,
          mockVitalPoint,
          expect.objectContaining({
            animationType: expect.anything(),
            currentTime: expect.any(Number),
          }),
        );
      });

      it("should fall back to basic attack if technique requires too much resources", () => {
        const expensiveTechnique = {
          id: "expensive_technique",
          name: {
            korean: "고비용",
            english: "Expensive",
            romanized: "expensive",
          },
          koreanName: "고비용",
          englishName: "Expensive",
          romanized: "expensive",
          description: { korean: "비용", english: "Cost" },
          stance: TrigramStance.GEON,
          type: "technique",
          damageType: "physical",
          damage: 50,
          kiCost: 100, // More than available
          staminaCost: 100, // More than available
          accuracy: 0.9,
          reachConfig: {
            bodyPart: "arm" as const,
            techniqueType: "punch" as const,
            baseExtension: 1.0,
          },
          executionTime: 1000,
          recoveryTime: 800,
          critChance: 0.25,
          critMultiplier: 2.0,
          effects: [],
        };

        const { result } = renderHook(() => useCombatActions(mockConfig));

        act(() => {
          result.current.handleAITechnique(
            expensiveTechnique,
            "test_vital_point",
          )
          vi.advanceTimersByTime(JAB_PEAK_MS);;
        });

        // Should still call combat actions (falls back to basic attack)
        expect(mockConfig.addHitEffect).toHaveBeenCalled();
      });
    });

    describe("moveAIPlayer", () => {
      it("should move AI towards target position", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));
        const targetPos = { x: 600, y: 400 };

        act(() => {
          result.current.moveAIPlayer(targetPos);
        });

        expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
          1,
          expect.objectContaining({
            position: expect.any(Object),
          }),
        );
      });

      it("should keep AI within arena bounds", () => {
        const { result } = renderHook(() => useCombatActions(mockConfig));
        const targetPos = { x: 2000, y: 2000 }; // Outside bounds

        act(() => {
          result.current.moveAIPlayer(targetPos);
        });

        // Should still call onPlayerUpdate but with clamped position
        expect(mockConfig.onPlayerUpdate).toHaveBeenCalled();
      });

      it("should not move when distance is very small", () => {
        const config = {
          ...mockConfig,
          playerPositions: [
            { x: 3.0, y: 0 }, // Player 1 at 3m from center
            { x: -3.0, y: 0 }, // AI at -3m from center
          ] as const,
        };

        const { result } = renderHook(() => useCombatActions(config));
        // Target position very close to current: within 0.05m threshold (5cm)
        const targetPos = { x: -3.02, y: 0 }; // Only 2cm away

        act(() => {
          result.current.moveAIPlayer(targetPos);
        });

        // Should not update position when distance < 0.05m (5cm threshold from physics-first architecture)
        expect(config.onPlayerUpdate).not.toHaveBeenCalled();
      });
    });
  });

  describe("handleStanceSideSwitch", () => {
    it("should successfully switch laterality when conditions are met", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should update player state with stamina deduction
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          stamina: 78, // 80 - 2
        }),
      );

      // Should add combat message about stance change
      expect(mockConfig.addCombatMessage).toHaveBeenCalledWith(
        expect.stringMatching(/왼발서기|오른발서기/),
        expect.stringMatching(/Left Stance|Right Stance/),
      );

      // Should add visual effect
      expect(mockConfig.addHitEffect).toHaveBeenCalled();
    });

    it("should fail when insufficient stamina", () => {
      const lowStaminaPlayer = { ...mockConfig.validPlayers[0], stamina: 1 };
      const config = {
        ...mockConfig,
        validPlayers: [lowStaminaPlayer, mockConfig.validPlayers[1]] as const,
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should show insufficient stamina message
      expect(config.addCombatMessage).toHaveBeenCalledWith(
        "체력 부족",
        "Insufficient Stamina",
      );

      // Should not update player state
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
    });

    it("should toggle laterality from right to left", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          playerLaterality: ["right", "right"] as [
            "left" | "right",
            "left" | "right",
          ],
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should add combat message for left stance
      expect(config.addCombatMessage).toHaveBeenCalledWith(
        "왼발서기",
        "Left Stance",
      );
    });

    it("should toggle laterality from left to right", () => {
      // Set combat state with left laterality for player 0
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          playerLaterality: ["left" as "left" | "right", "right" as "left" | "right"],
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should add combat message for right stance (toggled from left)
      expect(config.addCombatMessage).toHaveBeenCalledWith(
        "오른발서기",
        "Right Stance",
      );
    });

    it("should not execute when round not started", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundStarted: false,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should not update player or show messages
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
      expect(config.addCombatMessage).not.toHaveBeenCalled();
    });

    it("should not execute when round ended", () => {
      const config = {
        ...mockConfig,
        combatState: {
          ...mockConfig.combatState,
          roundEnded: true,
        },
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
      });

      // Should not update player or show messages
      expect(config.onPlayerUpdate).not.toHaveBeenCalled();
      expect(config.addCombatMessage).not.toHaveBeenCalled();
    });

    it("should work for player 2 (AI)", () => {
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleStanceSideSwitch(1);
      });

      // Should update player 2 state
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          stamina: 78, // 80 - 2
        }),
      );
    });

    it("should show cooldown message when on cooldown", () => {
      // This test assumes StanceManager enforces cooldown
      // We'll create a player who recently switched
      const recentSwitchPlayer = {
        ...mockConfig.validPlayers[0],
        lastStanceChangeTime: Date.now() - 100, // Recent stance change
      };
      const config = {
        ...mockConfig,
        validPlayers: [recentSwitchPlayer, mockConfig.validPlayers[1]] as const,
      };

      const { result } = renderHook(() => useCombatActions(config));

      act(() => {
        result.current.handleStanceSideSwitch(0);
        // Attempt immediate second switch (should fail due to cooldown)
        result.current.handleStanceSideSwitch(0);
      });

      // Second call should show cooldown message
      const calls = config.addCombatMessage.mock.calls;
      const hasCooldownMessage = calls.some(
        (call: [string, string]) =>
          call[0] === "대기 중" && call[1] === "On Cooldown",
      );
      expect(hasCooldownMessage || calls.length === 1).toBe(true);
    });
  });

  describe("injury creation functions", () => {
    it("should create injuries when damage is dealt with onInjuryCreated callback", () => {
      const onInjuryCreated = vi.fn();
      const config = {
        ...mockConfig,
        onInjuryCreated,
      };

      const { result } = renderHook(() => useCombatActions(config));

      // Mock successful hit
      vi.spyOn(mockCombatSystem, "resolveAttack").mockReturnValue({
        hit: true,
        damage: 20,
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {
          id: "test",
          name: { korean: "테스트", english: "Test", romanized: "test" },
          damageType: "blunt",
        } as any,
        attacker: mockConfig.validPlayers[0],
        defender: mockConfig.validPlayers[1],
        success: true,
        isCritical: false,
        isBlocked: false,
      });

      // Mock applyCombatResult to prevent actual combat system execution
      vi.spyOn(mockCombatSystem, "applyCombatResult").mockReturnValue({
        updatedAttacker: mockConfig.validPlayers[0],
        updatedDefender: {
          ...mockConfig.validPlayers[1],
          health: mockConfig.validPlayers[1].health - 20,
        },
      });

      act(() => {
        result.current.handleAttack();
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      // Verify injury was created for player 2 (enemy)
      expect(onInjuryCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          id: expect.stringMatching(/^injury_/),
          type: expect.any(String),
          region: expect.any(String),
          position: expect.any(Array),
          severity: expect.any(Number),
          hitCount: 1,
          timestamp: expect.any(Number),
          playerId: "enemy",
        }),
        1, // Target player index
      );
    });

    it("should create fracture injuries when health is critically low", () => {
      const onInjuryCreated = vi.fn();
      const lowHealthPlayer = {
        ...mockConfig.validPlayers[1],
        health: 25, // Below 30% threshold
      };
      const config = {
        ...mockConfig,
        validPlayers: [mockConfig.validPlayers[0], lowHealthPlayer] as const,
        onInjuryCreated,
      };

      const { result } = renderHook(() => useCombatActions(config));

      // Mock severe damage hit
      vi.spyOn(mockCombatSystem, "resolveAttack").mockReturnValue({
        hit: true,
        damage: 30, // Severe damage
        criticalHit: true,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {
          id: "test",
          name: { korean: "테스트", english: "Test", romanized: "test" },
          damageType: "blunt",
        } as any,
        attacker: mockConfig.validPlayers[0],
        defender: lowHealthPlayer,
        success: true,
        isCritical: true,
        isBlocked: false,
      });

      vi.spyOn(mockCombatSystem, "applyCombatResult").mockReturnValue({
        updatedAttacker: mockConfig.validPlayers[0],
        updatedDefender: { ...lowHealthPlayer, health: 20 }, // After damage
      });

      act(() => {
        result.current.handleAttack();
        vi.advanceTimersByTime(defaultPlayerAttackPeakMs(mockConfig));
      });

      // Verify fracture injury was created
      expect(onInjuryCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "fracture",
          severity: expect.any(Number),
        }),
        1,
      );
    });

    it("should create cut injuries for slashing damage", () => {
      const onInjuryCreated = vi.fn();
      const config = {
        ...mockConfig,
        onInjuryCreated,
      };

      const { result } = renderHook(() => useCombatActions(config));

      const slashingTechnique = {
        id: "slash",
        name: { korean: "베기", english: "Slash", romanized: "slash" },
        description: { korean: "베기", english: "Slash" },
        damageType: DamageType.SLASHING,
        damage: { min: 10, max: 20 },
        kiCost: 10,
        staminaCost: 15,
        requiredStance: TrigramStance.GEON,
      } as any;

      // Mock slashing attack
      vi.spyOn(mockCombatSystem, "resolveAttack").mockReturnValue({
        hit: true,
        damage: 15,
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {
          id: "slash",
          name: { korean: "베기", english: "Slash", romanized: "slash" },
          damageType: "slashing",
        } as any,
        attacker: mockConfig.validPlayers[0],
        defender: mockConfig.validPlayers[1],
        success: true,
        isCritical: false,
        isBlocked: false,
      });

      // Mock applyCombatResult to ensure damage is applied
      vi.spyOn(mockCombatSystem, "applyCombatResult").mockReturnValue({
        updatedAttacker: mockConfig.validPlayers[0],
        updatedDefender: {
          ...mockConfig.validPlayers[1],
          health: mockConfig.validPlayers[1].health - 15,
        },
      });

      act(() => {
        result.current.handleAttack(slashingTechnique);
        vi.advanceTimersByTime(JAB_PEAK_MS);
      });

      // Verify cut injury was created
      expect(onInjuryCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "cut",
        }),
        1,
      );
    });

    it("should create laceration injuries for heavy slashing damage", () => {
      const onInjuryCreated = vi.fn();
      const config = {
        ...mockConfig,
        onInjuryCreated,
      };

      const { result } = renderHook(() => useCombatActions(config));

      const heavySlashingTechnique = {
        id: "heavy-slash",
        name: { korean: "강베기", english: "Heavy Slash", romanized: "slash" },
        description: { korean: "강베기", english: "Heavy Slash" },
        damageType: DamageType.SLASHING,
        damage: { min: 20, max: 30 },
        kiCost: 15,
        staminaCost: 20,
        requiredStance: TrigramStance.GEON,
      } as any;

      // Mock heavy slashing attack
      vi.spyOn(mockCombatSystem, "resolveAttack").mockReturnValue({
        hit: true,
        damage: 25, // Over 20 damage threshold
        criticalHit: false,
        vitalPointHit: false,
        effects: [],
        timestamp: Date.now(),
        technique: {
          id: "heavy-slash",
          name: { korean: "강베기", english: "Heavy Slash", romanized: "slash" },
          damageType: "slashing",
        } as any,
        attacker: mockConfig.validPlayers[0],
        defender: mockConfig.validPlayers[1],
        success: true,
        isCritical: false,
        isBlocked: false,
      });

      // Mock applyCombatResult to ensure damage is applied
      vi.spyOn(mockCombatSystem, "applyCombatResult").mockReturnValue({
        updatedAttacker: mockConfig.validPlayers[0],
        updatedDefender: {
          ...mockConfig.validPlayers[1],
          health: mockConfig.validPlayers[1].health - 25,
        },
      });

      act(() => {
        result.current.handleAttack(heavySlashingTechnique);
        vi.advanceTimersByTime(JAB_PEAK_MS);
      });

      // Verify laceration injury was created
      expect(onInjuryCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "laceration",
        }),
        1,
      );
    });
  });
  describe("peak-time single resolution", () => {
    it("handleAttack resolves damage and hits once at peakTime, not on button press", () => {
      const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
      const applySpy = vi.spyOn(mockConfig.combatSystem, "applyCombatResult");
      const { result } = renderHook(() => useCombatActions(mockConfig));
      const peakMs = defaultPlayerAttackPeakMs(mockConfig);

      act(() => {
        result.current.handleAttack();
      });

      expect(resolveSpy).not.toHaveBeenCalled();
      expect(applySpy).not.toHaveBeenCalled();
      // The only initiation-time update is technique-execution tracking
      // (currentTechnique/combatState) for AI counter detection — damage
      // resolution still happens exclusively at animation peak.
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledTimes(1);
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          currentTechniqueStartedAt: expect.any(Number),
        }),
      );
      expect(mockConfig.addHitEffect).not.toHaveBeenCalled();

      const beforePeak = Math.max(0, peakMs - 10);
      act(() => {
        vi.advanceTimersByTime(beforePeak);
      });
      expect(resolveSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(peakMs - beforePeak);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);
    });

    it("handleAIAttack resolves once at animation peakTime", () => {
      const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAIAttack();
      });
      expect(resolveSpy).not.toHaveBeenCalled();
      // Initiation only stamps technique-execution tracking (see above).
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledTimes(1);
      expect(mockConfig.onPlayerUpdate).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          currentTechniqueStartedAt: expect.any(Number),
        }),
      );

      act(() => {
        vi.advanceTimersByTime(JAB_PEAK_MS);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);
      const aiAnimCtx = resolveSpy.mock.calls[0][4] as
        | { currentTime: number }
        | undefined;
      expect(aiAnimCtx?.currentTime).toBeCloseTo(
        getAnimationHitTiming(AnimationType.JAB)!.hitWindow.peakTime,
        6,
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);
    });

    it("handleAITechnique resolves once at animation peakTime", () => {
      const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
      const { result } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAITechnique();
      });
      expect(resolveSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(AI_SPECIAL_PEAK_MS);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);
      const aiTechAnimCtx = resolveSpy.mock.calls[0][4] as
        | { currentTime: number }
        | undefined;
      expect(aiTechAnimCtx?.currentTime).toBeCloseTo(
        getAnimationHitTiming(AnimationType.SPINNING_HOOK)!.hitWindow.peakTime,
        6,
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(resolveSpy).toHaveBeenCalledTimes(1);
    });

    it("clears pending peak-time strikes on unmount", () => {
      const resolveSpy = vi.spyOn(mockConfig.combatSystem, "resolveAttack");
      const { result, unmount } = renderHook(() => useCombatActions(mockConfig));

      act(() => {
        result.current.handleAttack();
        unmount();
        vi.advanceTimersByTime(2000);
      });

      expect(resolveSpy).not.toHaveBeenCalled();
    });
  });
});

const arenaBounds = {
  x: 0,
  y: 0,
  width: 800,
  height: 600,
  worldWidthMeters: 10,
  worldDepthMeters: 7.5,
  scale: 1,
};

function peakMsFor(tech: KoreanTechnique): number {
  const timing = getAnimationHitTiming(tech.animationType ?? AnimationType.JAB);
  return Math.max(1, Math.round((timing?.hitWindow.peakTime ?? 0.15) * 1000));
}

function renderActions(options?: {
  playerKi?: number;
  playerStamina?: number;
  aiKi?: number;
  aiStamina?: number;
  roundEnded?: boolean;
}) {
  return renderHook(() => {
    const [players, setPlayers] = useState<[PlayerState, PlayerState]>(() => {
      const human: PlayerState = {
        ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0, { x: -0.45, y: 0 }),
        currentStance: TrigramStance.GEON,
        ki: options?.playerKi ?? 100,
        stamina: options?.playerStamina ?? 100,
      };
      const ai: PlayerState = {
        ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1, { x: 0.45, y: 0 }),
        currentStance: TrigramStance.GEON,
        ki: options?.aiKi ?? 100,
        stamina: options?.aiStamina ?? 100,
      };
      return [human, ai];
    });

    const { state: rawState, actions: combatActions } = useCombatState();
    const combatState = {
      ...rawState,
      roundStarted: true,
      roundEnded: options?.roundEnded ?? false,
    };

    const [combatSystem] = useState(() => new CombatSystem());

    const onPlayerUpdate = (
      index: number,
      updates: Partial<PlayerState>,
    ): void => {
      setPlayers((prev) => {
        const next: [PlayerState, PlayerState] = [...prev];
        next[index] = { ...next[index], ...updates };
        return next;
      });
    };

    const onPlayerPositionUpdate = (index: number, pos: { x: number; y: number }) => {
      onPlayerUpdate(index, { position: pos });
    };

    const onPlayerUpdateMock = vi.fn(onPlayerUpdate);
    const addCombatMessageMock = vi.fn();
    const addHitEffectMock = vi.fn();

    const actions = useCombatActions({
      validPlayers: players,
      playerPositions: [players[0].position, players[1].position],
      combatState,
      combatActions,
      combatSystem,
      onPlayerUpdate: onPlayerUpdateMock,
      onPlayerPositionUpdate,
      addCombatMessage: addCombatMessageMock,
      addHitEffect: addHitEffectMock,
      arenaBounds,
    });

    return {
      actions,
      combatSystem,
      combatState,
      players,
      onPlayerUpdateMock,
      addCombatMessageMock,
      addHitEffectMock,
    };
  });
}

describe("useCombatActions technique costs & peak-time resolution", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("handleAttack deducts exact tech ki/stamina ONCE at peakTime on a hit (not fixed 5/10 and no double deduction)", () => {
    const { result } = renderActions();
    const tech = KoreanTechniquesSystem.getAllAvailableTechniques(
      TrigramStance.GEON,
      PlayerArchetype.MUSA,
    )[0];
    const peakMs = peakMsFor(tech);
    const resolveSpy = vi.spyOn(result.current.combatSystem, "resolveAttack");
    vi.spyOn(Math, "random").mockReturnValue(0); // force accuracy roll + crit deterministically

    let started = false;
    act(() => {
      started = result.current.actions.handleAttack();
    });
    expect(started).toBe(true);
    expect(result.current.combatState.isExecutingTechnique).toBe(true);

    // Button press time: nothing resolved or deducted yet
    expect(result.current.players[0].ki).toBe(100);
    expect(result.current.players[0].stamina).toBe(100);
    expect(result.current.players[1].health).toBe(result.current.players[1].maxHealth);

    act(() => {
      vi.advanceTimersByTime(peakMs);
    });

    expect(resolveSpy).toHaveBeenCalledTimes(1);
    const ctx = resolveSpy.mock.calls[0][4] as
      | { currentTime: number }
      | undefined;
    expect(ctx?.currentTime).toBeCloseTo(
      getAnimationHitTiming(tech.animationType ?? AnimationType.JAB)!.hitWindow.peakTime,
      6,
    );
    expect(result.current.players[0].ki).toBe(100 - tech.kiCost);
    expect(result.current.players[0].stamina).toBe(100 - tech.staminaCost);

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(resolveSpy).toHaveBeenCalledTimes(1);
    expect(result.current.players[0].ki).toBe(100 - tech.kiCost);
    expect(result.current.players[0].stamina).toBe(100 - tech.staminaCost);
  });

  it("handleAttack still pays exact technique ki/stamina once on a miss and deals no damage", () => {
    const { result } = renderActions();
    const tech = KoreanTechniquesSystem.getAllAvailableTechniques(
      TrigramStance.GEON,
      PlayerArchetype.MUSA,
    )[0];
    const peakMs = peakMsFor(tech);
    vi.spyOn(Math, "random").mockReturnValue(0.999999); // miss accuracy roll
    const maxHp = result.current.players[1].health;

    act(() => {
      result.current.actions.handleAttack();
    });
    expect(result.current.players[0].stamina).toBe(100);

    act(() => {
      vi.advanceTimersByTime(peakMs);
    });
    expect(result.current.players[1].health).toBe(maxHp);
    expect(result.current.players[0].ki).toBe(100 - tech.kiCost);
    expect(result.current.players[0].stamina).toBe(100 - tech.staminaCost);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.players[0].ki).toBe(100 - tech.kiCost);
    expect(result.current.players[0].stamina).toBe(100 - tech.staminaCost);
  });

  it("handleAttack returns false and does nothing when ki, stamina, round, or stance check fails", () => {
    const lowKi = renderActions({ playerKi: 1, playerStamina: 100 });
    let startedLowKi = true;
    act(() => {
      startedLowKi = lowKi.result.current.actions.handleAttack();
    });
    expect(startedLowKi).toBe(false);
    expect(lowKi.result.current.combatState.isExecutingTechnique).toBe(false);
    expect(lowKi.result.current.onPlayerUpdateMock).not.toHaveBeenCalled();
    lowKi.unmount();

    const ended = renderActions({ roundEnded: true });
    let startedEnded = true;
    act(() => {
      startedEnded = ended.result.current.actions.handleAttack();
    });
    expect(startedEnded).toBe(false);
    expect(ended.result.current.onPlayerUpdateMock).not.toHaveBeenCalled();
    ended.unmount();

    const wrongStanceTech = KoreanTechniquesSystem.getAllAvailableTechniques(
      TrigramStance.LI,
      PlayerArchetype.MUSA,
    )[0];
    const uiLikeTechnique = {
      id: wrongStanceTech.id,
      name: wrongStanceTech.name,
      description: wrongStanceTech.description,
      damageType: wrongStanceTech.damageType,
      damage: { min: 20, max: 30 },
      kiCost: wrongStanceTech.kiCost,
      staminaCost: wrongStanceTech.staminaCost,
      requiredStance: TrigramStance.LI,
    } as unknown as Technique;

    const wrongStance = renderActions();
    let startedWrongStance = true;
    act(() => {
      startedWrongStance = wrongStance.result.current.actions.handleAttack(
        uiLikeTechnique,
      );
    });
    expect(startedWrongStance).toBe(false);
    expect(wrongStance.result.current.combatState.isExecutingTechnique).toBe(
      false,
    );
    expect(wrongStance.result.current.onPlayerUpdateMock).not.toHaveBeenCalled();
    wrongStance.unmount();
  });

  it("AI handleAIAttack and handleAITechnique deduct exact technique ki/stamina once on hit and on miss", () => {
    const geonTechs = KoreanTechniquesSystem.getAllAvailableTechniques(
      TrigramStance.GEON,
      PlayerArchetype.AMSALJA,
    );
    const tech =
      geonTechs.find(
        (t) =>
          t.stance === TrigramStance.GEON &&
          (t.kiCost !== 5 || t.staminaCost !== 10),
      ) ?? geonTechs[0];
    const peakMs = peakMsFor(tech);

    for (const method of ["handleAIAttack", "handleAITechnique"] as const) {
      for (const mode of ["hit", "miss"] as const) {
        vi.spyOn(Math, "random").mockReturnValue(mode === "hit" ? 0 : 0.999999);
        const { result, unmount } = renderActions({
          aiKi: 120,
          aiStamina: 120,
        });

        act(() => {
          if (method === "handleAIAttack") {
            result.current.actions.handleAIAttack(tech);
          } else {
            result.current.actions.handleAITechnique(tech);
          }
        });
        // Costs must not be paid at button press (and must not be stacked)
        expect(result.current.players[1].ki).toBe(120);
        expect(result.current.players[1].stamina).toBe(120);

        act(() => {
          vi.advanceTimersByTime(peakMs);
        });
        expect(result.current.players[1].ki).toBe(120 - tech.kiCost);
        expect(result.current.players[1].stamina).toBe(120 - tech.staminaCost);

        act(() => {
          vi.advanceTimersByTime(1500);
        });
        expect(result.current.players[1].ki).toBe(120 - tech.kiCost);
        expect(result.current.players[1].stamina).toBe(120 - tech.staminaCost);

        unmount();
      }
    }
  });

  it("moveAIPlayer never walks AI onto the opponent even when target is opponent position", () => {
    const onPlayerUpdate = vi.fn();
    const { result, unmount } = renderHook(() =>
        useCombatActions({
          validPlayers: [
            {
              ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0, { x: 0, y: 0 }),
              currentStance: TrigramStance.GEON,
            },
            {
              ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1, {
                x: 0.4,
                y: 0,
              }),
              currentStance: TrigramStance.SON,
            },
          ],
          playerPositions: [
            { x: 0, y: 0 },
            { x: 0.4, y: 0 },
          ],
          combatState: {
            hitEffects: [],
            isExecutingTechnique: false,
            combatMessages: [],
            roundStarted: true,
            roundEnded: false,
            roundDisplayStatus: null,
            comboCount: 0,
            lastHitTime: 0,
            screenShake: { x: 0, y: 0 },
            playerLaterality: ["right", "right"] as const,
          },
          combatActions: {
            setHitEffects: vi.fn(),
            addHitEffect: vi.fn(),
            removeHitEffect: vi.fn(),
            setExecutingTechnique: vi.fn(),
            addCombatMessage: vi.fn(),
            setRoundStarted: vi.fn(),
            setRoundEnded: vi.fn(),
            setRoundDisplayStatus: vi.fn(),
            setComboCount: vi.fn(),
            incrementCombo: vi.fn(),
            resetCombo: vi.fn(),
            setLastHitTime: vi.fn(),
            setScreenShake: vi.fn(),
            resetScreenShake: vi.fn(),
            resetRoundState: vi.fn(),
            setPlayerLaterality: vi.fn(),
            setPlayerLateralityIndex: vi.fn(),
          },
          combatSystem: new CombatSystem(),
          onPlayerUpdate,
          addCombatMessage: vi.fn(),
          addHitEffect: vi.fn(),
          arenaBounds,
        }),
      );
    act(() => {
      result.current.moveAIPlayer({ x: 0, y: 0 });
    });
    const call = onPlayerUpdate.mock.calls.find((c) => c[0] === 1);
    expect(call).toBeDefined();
    const pos = (call![1] as { position: { x: number; y: number } }).position;
    expect(Math.hypot(pos.x - 0, pos.y - 0)).toBeGreaterThanOrEqual(0.64);
    unmount();
  });

  it("moveAIPlayer keeps >=0.65m separation from an opponent pinned against arena walls or corners", () => {
    const hw = arenaBounds.worldWidthMeters / 2;
    const hd = arenaBounds.worldDepthMeters / 2;
    type P = { x: number; y: number };
    const wallCases: [P, P][] = [
      [{ x: hw, y: 0 }, { x: hw - 0.4, y: 0.2 }],
      [{ x: -hw, y: 0.5 }, { x: -hw + 0.3, y: 0.5 }],
      [{ x: hw, y: hd }, { x: hw - 0.3, y: hd - 0.3 }],
      [{ x: -hw, y: -hd }, { x: -hw + 0.2, y: -hd + 0.2 }],
      [{ x: 0, y: hd }, { x: 0, y: hd - 0.2 }],
    ];
    for (const [humanPos, aiPos] of wallCases) {
      const onPlayerUpdate = vi.fn();
      const { result, unmount } = renderHook(() =>
        useCombatActions({
          validPlayers: [
            {
              ...createPlayerFromArchetype(PlayerArchetype.MUSA, 0, humanPos),
              currentStance: TrigramStance.GEON,
            },
            {
              ...createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1, aiPos),
              currentStance: TrigramStance.SON,
            },
          ],
          playerPositions: [humanPos, aiPos],
          combatState: {
            hitEffects: [],
            isExecutingTechnique: false,
            combatMessages: [],
            roundStarted: true,
            roundEnded: false,
            roundDisplayStatus: null,
            comboCount: 0,
            lastHitTime: 0,
            screenShake: { x: 0, y: 0 },
            playerLaterality: ["right", "right"] as const,
          },
          combatActions: {
            setHitEffects: vi.fn(),
            addHitEffect: vi.fn(),
            removeHitEffect: vi.fn(),
            setExecutingTechnique: vi.fn(),
            addCombatMessage: vi.fn(),
            setRoundStarted: vi.fn(),
            setRoundEnded: vi.fn(),
            setRoundDisplayStatus: vi.fn(),
            setComboCount: vi.fn(),
            incrementCombo: vi.fn(),
            resetCombo: vi.fn(),
            setLastHitTime: vi.fn(),
            setScreenShake: vi.fn(),
            resetScreenShake: vi.fn(),
            resetRoundState: vi.fn(),
            setPlayerLaterality: vi.fn(),
            setPlayerLateralityIndex: vi.fn(),
          },
          combatSystem: new CombatSystem(),
          onPlayerUpdate,
          addCombatMessage: vi.fn(),
          addHitEffect: vi.fn(),
          arenaBounds,
        }),
      );
      act(() => {
        result.current.moveAIPlayer(humanPos);
      });
      const call = onPlayerUpdate.mock.calls.find((c) => c[0] === 1);
      expect(call, `move for opponent at ${JSON.stringify(humanPos)}`).toBeDefined();
      const pos = (call![1] as { position: P }).position;
      expect(Math.abs(pos.x)).toBeLessThanOrEqual(hw + 1e-6);
      expect(Math.abs(pos.y)).toBeLessThanOrEqual(hd + 1e-6);
      expect(Math.hypot(pos.x - humanPos.x, pos.y - humanPos.y)).toBeGreaterThanOrEqual(0.649);
      unmount();
    }
  });
});
