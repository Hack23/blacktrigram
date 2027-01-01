/**
 * Tests for FallIntegration.
 *
 * checkForFall is production-used by the combat screen after every landed
 * technique (useCombatActions). Its contract worth pinning:
 *  - consciousness falls take priority over balance falls;
 *  - balance falls use the attack angle when supplied, else the stance bias;
 *  - the returned animation state matches FALL_TYPE_TO_ANIMATION;
 *  - getFallTypeName covers every FallType with bilingual names.
 */

import { describe, expect, it, vi } from "vitest";
import { AnimationState, type FallType } from "../animation/core/types";
import { TrigramStance } from "@/types/common";
import type { CombatSystem } from "../CombatSystem";
import type { PlayerState } from "../player";
import { checkForFall, getFallTypeName } from "./FallIntegration";

const player = { currentStance: TrigramStance.GON } as unknown as PlayerState;

interface FallMocks {
  consciousnessFall: boolean;
  balanceFall: boolean;
  consciousnessFallType: FallType;
  balanceFallType: FallType;
  stanceFallType: FallType;
}

function createCombatSystem(mocks: FallMocks): {
  system: CombatSystem;
  consciousness: {
    shouldTriggerFall: ReturnType<typeof vi.fn>;
    determineFallType: ReturnType<typeof vi.fn>;
  };
  balance: {
    shouldTriggerFall: ReturnType<typeof vi.fn>;
    determineFallType: ReturnType<typeof vi.fn>;
    determineFallTypeFromStance: ReturnType<typeof vi.fn>;
  };
} {
  const consciousness = {
    shouldTriggerFall: vi.fn(() => mocks.consciousnessFall),
    determineFallType: vi.fn(() => mocks.consciousnessFallType),
  };
  const balance = {
    shouldTriggerFall: vi.fn(() => mocks.balanceFall),
    determineFallType: vi.fn(() => mocks.balanceFallType),
    determineFallTypeFromStance: vi.fn(() => mocks.stanceFallType),
  };
  const system = {
    getConsciousnessSystem: () => consciousness,
    getBalanceSystem: () => balance,
  } as unknown as CombatSystem;
  return { system, consciousness, balance };
}

const baseMocks: FallMocks = {
  consciousnessFall: false,
  balanceFall: false,
  consciousnessFallType: "backward",
  balanceFallType: "forward",
  stanceFallType: "side_left",
};

describe("checkForFall", () => {
  it("returns no fall when neither system triggers", () => {
    const { system, balance } = createCombatSystem(baseMocks);

    expect(checkForFall(player, system, 0.5, 1.2)).toEqual({
      shouldFall: false,
    });
    expect(balance.determineFallType).not.toHaveBeenCalled();
    expect(balance.determineFallTypeFromStance).not.toHaveBeenCalled();
  });

  it("prioritizes a consciousness fall over a balance fall", () => {
    const { system, consciousness, balance } = createCombatSystem({
      ...baseMocks,
      consciousnessFall: true,
      balanceFall: true,
      consciousnessFallType: "side_right",
    });

    const result = checkForFall(player, system, 1.1, 0.2);

    expect(result).toEqual({
      shouldFall: true,
      fallType: "side_right",
      animationState: AnimationState.FALL_SIDE_RIGHT,
      reason: "consciousness",
    });
    expect(consciousness.determineFallType).toHaveBeenCalledWith(player, 1.1);
    // Balance is never consulted for the fall direction once consciousness wins.
    expect(balance.shouldTriggerFall).not.toHaveBeenCalled();
  });

  it("falls back to balance with the attack angle and a 'mid' height", () => {
    const { system, balance } = createCombatSystem({
      ...baseMocks,
      balanceFall: true,
    });

    const result = checkForFall(player, system, undefined, 2.4);

    expect(result).toEqual({
      shouldFall: true,
      fallType: "forward",
      animationState: AnimationState.FALL_FORWARD,
      reason: "balance",
    });
    expect(balance.determineFallType).toHaveBeenCalledWith(player, 2.4, "mid");
    expect(balance.determineFallTypeFromStance).not.toHaveBeenCalled();
  });

  it("uses the stance-based fall type when no attack angle is supplied", () => {
    // This is the path the combat screen takes today: it calls checkForFall
    // with both angles undefined ("not tracked yet"), so balance falls are
    // stance-biased and consciousness falls default inside ConsciousnessSystem.
    const { system, balance } = createCombatSystem({
      ...baseMocks,
      balanceFall: true,
    });

    const result = checkForFall(player, system);

    expect(result.fallType).toBe("side_left");
    expect(result.animationState).toBe(AnimationState.FALL_SIDE_LEFT);
    expect(result.reason).toBe("balance");
    expect(balance.determineFallTypeFromStance).toHaveBeenCalledWith(
      TrigramStance.GON,
    );
    expect(balance.determineFallType).not.toHaveBeenCalled();
  });

  it("passes an undefined impact angle through to the consciousness system", () => {
    const { system, consciousness } = createCombatSystem({
      ...baseMocks,
      consciousnessFall: true,
    });

    const result = checkForFall(player, system);

    expect(result.reason).toBe("consciousness");
    expect(consciousness.determineFallType).toHaveBeenCalledWith(
      player,
      undefined,
    );
  });
});

describe("getFallTypeName", () => {
  it.each([
    ["forward", "전방낙법", "Forward Fall"],
    ["backward", "후방낙법", "Backward Fall"],
    ["side_left", "좌측낙법", "Left Side Fall"],
    ["side_right", "우측낙법", "Right Side Fall"],
  ] as const)("names %s bilingually", (fallType, korean, english) => {
    expect(getFallTypeName(fallType)).toEqual({ korean, english });
  });
});
