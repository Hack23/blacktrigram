import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getTechniqueById,
  getTechniquesForStanceAndArchetype,
} from "../../../../data/techniques";
import { AnimationState, AnimationType } from "../../../../systems/animation";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { getTrainingTechnique, useTrainingActions } from "./useTrainingActions";
import { useTrainingState } from "./useTrainingState";

function setup(distance: number, acceptsAttack = true) {
  const stance = TrigramStance.GEON;
  const archetype = PlayerArchetype.MUSA;
  const techniques = getTechniquesForStanceAndArchetype(stance, archetype);
  const animation = {
    currentState: AnimationState.IDLE,
    transitionToAttack: vi.fn(() => acceptsAttack),
    transitionToStanceGuard: vi.fn(() => true),
    transitionToStanceChange: vi.fn(() => true),
  };
  const onStartAttack = vi.fn();
  const sounds = {
    playAttackSound: vi.fn(async () => {}),
    playBoneImpactSound: vi.fn(async () => {}),
  };
  const audio = { playSFX: vi.fn(async () => {}) };
  const onPlayerUpdate = vi.fn();
  const { result } = renderHook(() => {
    const { state, actions } = useTrainingState();
    return {
      state,
      ...useTrainingActions({
        state, actions, player: [0, 0, 0], dummy: [distance, 0, 0], stance, archetype,
        animation, onStartAttack, audio, sounds, onPlayerUpdate,
      }),
    };
  });
  return { result, techniques, animation, onStartAttack, sounds, stance, archetype };
}

/**
 * Impact resolution rolls `Math.random()` against the vital-point quality
 * (shared with CombatSystem), so a vital-point technique can honestly whiff.
 * Pin the roll to make each branch deterministic.
 */
function stubVitalRoll(value: number): void {
  vi.spyOn(Math, "random").mockReturnValue(value);
}

describe("training technique execution", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("plays the requested authored clip and records exactly one hit even when frames are skipped", () => {
    stubVitalRoll(0); // the targeted vital point connects
    const { result, techniques, animation, onStartAttack, sounds, stance, archetype } = setup(0.35);
    const [first, second] = techniques;
    const presentation = getTrainingTechnique(second, archetype, stance);
    expect(presentation.animation).not.toBe(getTrainingTechnique(first, archetype, stance).animation);
    act(() => result.current.handleStartTraining());
    act(() => {
      expect(result.current.handleAttack(second)).toBe(true);
      expect(result.current.handleAttack(first)).toBe(false);
    });
    expect(animation.transitionToAttack).toHaveBeenCalledWith(presentation.duration);
    expect(onStartAttack).toHaveBeenCalledWith(expect.objectContaining(presentation));
    act(() => result.current.handleAttackFrame(presentation.impactFrame - 1));
    expect(result.current.state.stats.hits).toBe(0);
    act(() => {
      result.current.handleAttackFrame(presentation.impactFrame + 2);
      result.current.handleAttackFrame(presentation.impactFrame + 3);
    });
    expect(result.current.state.stats.hits).toBe(1);
    expect(sounds.playBoneImpactSound).toHaveBeenCalledTimes(1);
  });

  it("uses the combat animation type for archetype techniques", () => {
    const technique = getTechniqueById("musa_thunder_strike")!;
    const presentation = getTrainingTechnique(
      technique,
      PlayerArchetype.MUSA,
      TrigramStance.GEON,
    );
    expect(presentation.animation).toBe("musa_thunder_strike");
    expect(presentation.animationType).toBe(AnimationType.HEAVEN_STRIKE);
    expect(presentation.technique.animationType).toBe(AnimationType.HEAVEN_STRIKE);
  });

  it("reports a whiffed vital-point attempt as a single miss instead of a body hit", () => {
    stubVitalRoll(1); // the targeted vital point is missed
    const { result, techniques, sounds, archetype, stance } = setup(0.35);
    const presentation = getTrainingTechnique(techniques[1], archetype, stance);
    act(() => result.current.handleStartTraining());
    act(() => result.current.handleAttack(techniques[1]));
    act(() => {
      result.current.handleAttackFrame(presentation.impactFrame + 2);
      result.current.handleAttackFrame(presentation.impactFrame + 3);
    });
    expect(result.current.state.stats.hits).toBe(0);
    expect(result.current.state.stats.misses).toBe(1);
    expect(result.current.state.feedback).toContain("Off-target");
    expect(sounds.playBoneImpactSound).not.toHaveBeenCalled();
  });

  it("shows the change from the current stance to the requested one", () => {
    const { result, animation, stance } = setup(1);
    act(() => result.current.handleStanceChange(3));
    expect(animation.transitionToStanceChange).toHaveBeenCalledWith(stance, TrigramStance.JIN);
    expect(result.current.state.currentStanceIndex).toBe(3);
    act(() => result.current.handleStanceChange(0));
    expect(animation.transitionToStanceChange).toHaveBeenCalledTimes(1);
  });

  it("does not score while stopped or after a rejected animation transition", () => {
    const { result, techniques, onStartAttack } = setup(0.35, false);
    expect(result.current.handleAttack(techniques[0])).toBe(false);
    act(() => result.current.handleStartTraining());
    expect(result.current.handleAttack(techniques[0])).toBe(false);
    act(() => result.current.handleAttackFrame(99));
    expect(onStartAttack).not.toHaveBeenCalled();
    expect(result.current.state.stats.hits).toBe(0);
  });

  it("counts an out-of-range attempt but cancels an attempt when practice stops", () => {
    const { result, techniques, sounds } = setup(9);
    act(() => result.current.handleStartTraining());
    act(() => {
      result.current.handleAttack(techniques[0]);
      result.current.handleAttackFrame(99);
    });
    expect(result.current.state.stats.misses).toBe(1);
    act(() => {
      result.current.handleAttack(techniques[1]);
      result.current.handleStopTraining();
      result.current.handleAttackFrame(99);
    });
    expect(result.current.state.stats.misses).toBe(1);
    expect(sounds.playBoneImpactSound).not.toHaveBeenCalled();
  });
});
