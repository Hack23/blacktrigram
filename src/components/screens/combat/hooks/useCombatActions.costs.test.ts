import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnimationType, getAnimationHitTiming } from "@/systems/animation";
import { CombatSystem } from "@/systems/CombatSystem";
import type { PlayerState } from "@/systems/player";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";
import type { KoreanTechnique } from "@/systems/vitalpoint/types";
import { PlayerArchetype, TrigramStance, type Technique } from "@/types";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import { useCombatActions } from "./useCombatActions";
import { useCombatState } from "./useCombatState";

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
});
