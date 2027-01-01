import { afterEach, describe, expect, it, vi } from "vitest";
import { PLAYER_ARCHETYPES_DATA } from "../systems";
import { CombatState, PlayerArchetype, TrigramStance } from "../types";
import { ARCHETYPE_ASSETS } from "../types/constants";
import { getArchetypePhysicalAttributes } from "../data/archetypePhysicalAttributes";
import { createPlayerFromArchetype, getArchetypeAssets } from "./playerUtils";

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

describe("createPlayerFromArchetype hardening", () => {
  it("creates a valid player for every archetype", () => {
    for (const archetype of Object.values(PlayerArchetype)) {
      const data = PLAYER_ARCHETYPES_DATA[archetype];
      const player = createPlayerFromArchetype(archetype, 0);
      expect(player.archetype).toBe(archetype);
      expect(player.name).toBe(data.name);
      expect(player.health).toBe(data.baseHealth);
      expect(player.maxHealth).toBe(data.baseHealth);
      expect(player.ki).toBe(data.baseKi);
      expect(player.stamina).toBe(data.baseStamina);
      expect(player.currentStance).toBe(data.coreStance);
      expect(player.physicalAttributes).toEqual(
        getArchetypePhysicalAttributes(archetype),
      );
    }
  });

  it("gives each player an independent physicalAttributes copy", () => {
    const first = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const second = createPlayerFromArchetype(PlayerArchetype.MUSA, 1);

    expect(first.physicalAttributes).not.toBe(second.physicalAttributes);
    expect(first.physicalAttributes).not.toBe(
      getArchetypePhysicalAttributes(PlayerArchetype.MUSA),
    );

    // Mutating one player must not corrupt the shared archetype profile
    // or any player created afterwards. (PlayerState types these fields
    // readonly, so cast to simulate a system that mutates in place.)
    const mutableFirst = first.physicalAttributes as
      | { weight: number }
      | undefined;
    expect(mutableFirst).toBeDefined();
    if (!mutableFirst) return;
    mutableFirst.weight = 9999;
    expect(second.physicalAttributes?.weight).not.toBe(9999);
    expect(
      getArchetypePhysicalAttributes(PlayerArchetype.MUSA).weight,
    ).not.toBe(9999);
    expect(
      createPlayerFromArchetype(PlayerArchetype.MUSA, 0).physicalAttributes
        ?.weight,
    ).not.toBe(9999);
  });

  it("gives each player independent body-part health maps", () => {
    const first = createPlayerFromArchetype(PlayerArchetype.MUSA, 0);
    const second = createPlayerFromArchetype(PlayerArchetype.MUSA, 1);
    expect(first.bodyPartHealth).not.toBe(second.bodyPartHealth);
    const mutableFirst = first as unknown as {
      bodyPartHealth: Record<string, number>;
    };
    mutableFirst.bodyPartHealth = {
      ...mutableFirst.bodyPartHealth,
      head: 1,
    };
    expect(second.bodyPartHealth?.head).toBe(100);
  });

  it("assigns orthodox to player 0 and southpaw to later players", () => {
    expect(createPlayerFromArchetype(PlayerArchetype.MUSA, 0).stanceSide).toBe(
      "orthodox",
    );
    expect(createPlayerFromArchetype(PlayerArchetype.MUSA, 1).stanceSide).toBe(
      "southpaw",
    );
    expect(createPlayerFromArchetype(PlayerArchetype.MUSA, 2).stanceSide).toBe(
      "southpaw",
    );
    expect(createPlayerFromArchetype(PlayerArchetype.MUSA, 2).id).toBe(
      "player_3",
    );
  });

  it("throws a descriptive error for an unknown archetype", () => {
    expect(() =>
      createPlayerFromArchetype("wizard" as PlayerArchetype, 0),
    ).toThrow(/unknown archetype "wizard"/);
  });

  it.each([-1, 1.5, Number.NaN])(
    "throws a RangeError for invalid playerIndex %s",
    (playerIndex) => {
      expect(() =>
        createPlayerFromArchetype(PlayerArchetype.MUSA, playerIndex),
      ).toThrow(RangeError);
    },
  );
});

describe("getArchetypeAssets", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the registered assets for every known archetype", () => {
    for (const archetype of Object.values(PlayerArchetype)) {
      const assets = getArchetypeAssets(archetype);
      expect(assets).toBe(
        ARCHETYPE_ASSETS[archetype as keyof typeof ARCHETYPE_ASSETS],
      );
      expect(assets.themeId).toBeTruthy();
      expect(assets.image).toContain(archetype);
    }
  });

  it("falls back to the unknown-archetype asset set (with a warning) for unknown ids", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const assets = getArchetypeAssets("wizard" as PlayerArchetype);
    expect(assets.id).toBe("unknown");
    expect(assets.name_english).toBe("Unknown");
    expect(assets.name_korean).toBe("알 수 없음");
    expect(assets.themeId).toBe("intro_theme");
    expect(assets.textureKey).toBe("wizard");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("wizard"),
    );
  });

  it("falls back instead of throwing for non-string input from untyped callers", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of [undefined, null, 42] as unknown[]) {
      const assets = getArchetypeAssets(bad as PlayerArchetype);
      expect(assets.id).toBe("unknown");
      expect(assets.textureKey).toBe("unknown");
    }
  });
});
