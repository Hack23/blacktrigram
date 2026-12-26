import { beforeEach, describe, expect, it } from "vitest";
import { EffectIntensity, PLAYER_ARCHETYPES_DATA } from "../systems";
import type { PlayerState } from "../systems/player";
import { CombatState, PlayerArchetype, TrigramStance } from "../types";
import { createPlayerFromArchetype } from "./playerUtils";

describe("playerUtils", () => {
  describe("createPlayerFromArchetype", () => {
    it("should create player with MUSA archetype", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

      expect(player.id).toBe("player_1");
      expect(player.archetype).toBe(PlayerArchetype.MUSA);
      expect(player.name.korean).toContain("무사");
      expect(player.health).toBeGreaterThan(0);
      expect(player.maxHealth).toBe(player.health);
      expect(player.currentStance).toBe(TrigramStance.GEON);
    });

    it("should create player with AMSALJA archetype", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

      expect(player.id).toBe("player_2");
      expect(player.archetype).toBe(PlayerArchetype.AMSALJA);
      expect(player.name.korean).toContain("암살자");
      expect(player.currentStance).toBe(TrigramStance.SON);
    });

    it("should create player with HACKER archetype", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.HACKER, 0);

      expect(player.archetype).toBe(PlayerArchetype.HACKER);
      expect(player.name.korean).toContain("해커");
      expect(player.currentStance).toBe(TrigramStance.LI);
    });

    it("should create player with JEONGBO_YOWON archetype", () => {
      const player = createPlayerFromArchetype(
        PlayerArchetype.JEONGBO_YOWON,
        1,
      );

      expect(player.archetype).toBe(PlayerArchetype.JEONGBO_YOWON);
      expect(player.name.korean).toContain("정보요원");
      expect(player.currentStance).toBe(TrigramStance.TAE);
    });

    it("should create player with JOJIK_POKRYEOKBAE archetype", () => {
      const player = createPlayerFromArchetype(
        PlayerArchetype.JOJIK_POKRYEOKBAE,
        0,
      );

      expect(player.archetype).toBe(PlayerArchetype.JOJIK_POKRYEOKBAE);
      expect(player.name.korean).toContain("조직폭력배");
      expect(player.currentStance).toBe(TrigramStance.JIN);
    });

    it("should initialize player with correct position based on index", () => {
      const player1 = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
      const player2 = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1);

      expect(player1.position.x).toBe(300);
      expect(player2.position.x).toBe(500);
      expect(player1.position.y).toBe(400);
      expect(player2.position.y).toBe(400);
    });

    it("uses the supplied arena coordinates without mutating the caller's position", () => {
      const spawn = { x: 1, y: 0 };
      const opponent = createPlayerFromArchetype(PlayerArchetype.AMSALJA, 1, spawn);
      expect(opponent.position).toEqual({ x: 1, y: 0 });
      expect(opponent.position).not.toBe(spawn);
    });

    it("should initialize combat stats from archetype data", () => {
      const archetype = PlayerArchetype.MUSA;
      const player = createPlayerFromArchetype(archetype, 0);
      const archetypeData = PLAYER_ARCHETYPES_DATA[archetype];

      expect(player.attackPower).toBe(archetypeData.stats.attackPower);
      expect(player.defense).toBe(archetypeData.stats.defense);
      expect(player.speed).toBe(archetypeData.stats.speed);
      expect(player.technique).toBe(archetypeData.stats.technique);
    });

    it("should initialize with empty status effects and vital points", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

      expect(player.statusEffects).toEqual([]);
      expect(player.activeEffects).toEqual([]);
      expect(player.vitalPoints).toEqual([]);
    });

    it("should initialize match statistics to zero", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

      expect(player.totalDamageReceived).toBe(0);
      expect(player.totalDamageDealt).toBe(0);
      expect(player.hitsTaken).toBe(0);
      expect(player.hitsLanded).toBe(0);
      expect(player.perfectStrikes).toBe(0);
      expect(player.vitalPointHits).toBe(0);
    });

    it("should initialize combat state correctly", () => {
      const player = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);

      expect(player.combatState).toBe(CombatState.IDLE);
      expect(player.isBlocking).toBe(false);
      expect(player.isStunned).toBe(false);
      expect(player.isCountering).toBe(false);
      expect(player.lastActionTime).toBe(0);
      expect(player.recoveryTime).toBe(0);
    });
  });

});
