import { act, renderHook } from "@testing-library/react";
import { useEffect, useMemo, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerState } from "@/systems/player";
import { CombatSystem } from "@/systems/CombatSystem";
import { AdaptiveDifficulty } from "@/systems/ai";
import { getPersonalityByArchetype } from "@/systems/ai/AIPersonality";
import { PlayerArchetype, type Position, TrigramStance } from "@/types";
import { createPlayerFromArchetype } from "@/utils/playerUtils";
import { useAICombat } from "./useAICombat";
import { useCombatActions } from "./useCombatActions";
import { useCombatState } from "./useCombatState";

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
            combatHookActions.handleAIAttack(tech, vitalPoint);
            break;
          case "technique":
          case "combo":
            combatHookActions.handleAITechnique(tech, vitalPoint);
            break;
          case "approach":
          case "retreat":
          case "circle":
            if (targetPos) combatHookActions.moveAIPlayer(targetPos);
            break;
          case "defend":
            combatHookActions.handleAIDefend();
            break;
          case "counter":
            combatHookActions.handleAIAttack(tech, vitalPoint);
            break;
          default:
            break;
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
