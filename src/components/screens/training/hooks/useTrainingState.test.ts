/**
 * Tests for useTrainingState hook
 */

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useTrainingState } from "./useTrainingState";

describe("useTrainingState", () => {
  it("should initialize with default state", () => {
    const { result } = renderHook(() => useTrainingState());

    expect(result.current.state.isTraining).toBe(false);
    expect(result.current.state.dummyHealth).toBe(100);
    expect(result.current.state.stats.score).toBe(0);
    expect(result.current.state.stats.combo).toBe(0);
    expect(result.current.state.trainingMode).toBe("basics");
  });

  it("should start training correctly", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    expect(result.current.state.isTraining).toBe(true);
    expect(result.current.state.dummyHealth).toBe(100);
    expect(result.current.state.sessionStartTime).not.toBeNull();
    expect(result.current.state.showFeedback).toBe(true);
  });

  it("should stop training correctly", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    act(() => {
      result.current.actions.stopTraining();
    });

    expect(result.current.state.isTraining).toBe(false);
    expect(result.current.state.sessionStartTime).toBeNull();
  });

  it("should register hits correctly", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    act(() => {
      result.current.actions.registerHit(100, 15, true);
    });

    expect(result.current.state.stats.hits).toBe(1);
    expect(result.current.state.stats.score).toBe(100);
    expect(result.current.state.stats.combo).toBe(1);
    expect(result.current.state.perfectStrikes).toBe(1);
    expect(result.current.state.dummyHealth).toBe(85);
  });

  it("should register misses and reset combo", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    // Build up a combo
    act(() => {
      result.current.actions.registerHit(50, 10, false);
      result.current.actions.registerHit(50, 10, false);
    });

    expect(result.current.state.stats.combo).toBe(2);

    // Miss resets combo
    act(() => {
      result.current.actions.registerMiss();
    });

    expect(result.current.state.stats.combo).toBe(0);
    expect(result.current.state.stats.misses).toBe(1);
    expect(result.current.state.stats.hits).toBe(2);
  });

  it("should track best combo", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    // Build a combo of 3
    act(() => {
      result.current.actions.registerHit(50, 10, false);
      result.current.actions.registerHit(50, 10, false);
      result.current.actions.registerHit(50, 10, false);
    });

    expect(result.current.state.bestCombo).toBe(3);

    // Miss and build smaller combo
    act(() => {
      result.current.actions.registerMiss();
      result.current.actions.registerHit(50, 10, false);
    });

    // Best combo should still be 3
    expect(result.current.state.bestCombo).toBe(3);
    expect(result.current.state.stats.combo).toBe(1);
  });

  it("should calculate accuracy correctly", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
    });

    // 2 hits, 1 miss = 66.67% accuracy
    act(() => {
      result.current.actions.registerHit(50, 10, false);
      result.current.actions.registerHit(50, 10, false);
      result.current.actions.registerMiss();
    });

    expect(result.current.state.stats.accuracy).toBeCloseTo(66.67, 1);
  });

  it("should reset dummy health", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.startTraining();
      result.current.actions.registerHit(100, 50, true);
    });

    expect(result.current.state.dummyHealth).toBe(50);

    act(() => {
      result.current.actions.resetDummy();
    });

    expect(result.current.state.dummyHealth).toBe(100);
  });

  it("should change training mode", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.setTrainingMode("vital_point");
    });

    expect(result.current.state.trainingMode).toBe("vital_point");
  });

  it("should manage hit effects", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.addHitEffect({
        position: [0, 0, 0],
        type: "success",
        visible: true,
        damage: 10,
      });
    });

    expect(result.current.state.hitEffects.length).toBe(1);
    expect(result.current.state.hitEffects[0].id).toBe(0);

    act(() => {
      result.current.actions.removeHitEffect(0);
    });

    expect(result.current.state.hitEffects.length).toBe(0);
  });

  it("should toggle stance wheel", () => {
    const { result } = renderHook(() => useTrainingState());

    expect(result.current.state.stanceWheelExpanded).toBe(false);

    act(() => {
      result.current.actions.toggleStanceWheel();
    });

    expect(result.current.state.stanceWheelExpanded).toBe(true);

    act(() => {
      result.current.actions.toggleStanceWheel();
    });

    expect(result.current.state.stanceWheelExpanded).toBe(false);
  });

  it("should toggle anatomy layers", () => {
    const { result } = renderHook(() => useTrainingState());

    expect(result.current.state.visibleAnatomyLayers).toEqual([]);

    act(() => {
      result.current.actions.toggleAnatomyLayer("skeleton");
    });

    expect(result.current.state.visibleAnatomyLayers).toEqual(["skeleton"]);

    act(() => {
      result.current.actions.toggleAnatomyLayer("nerves");
    });

    expect(result.current.state.visibleAnatomyLayers).toEqual([
      "skeleton",
      "nerves",
    ]);

    // Toggle off
    act(() => {
      result.current.actions.toggleAnatomyLayer("skeleton");
    });

    expect(result.current.state.visibleAnatomyLayers).toEqual(["nerves"]);
  });

  it("should set anatomy layers directly", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.setAnatomyLayers(["nerves", "vascular"]);
    });

    expect(result.current.state.visibleAnatomyLayers).toEqual([
      "nerves",
      "vascular",
    ]);
  });

  it("should clamp anatomy opacity to a readable range", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => {
      result.current.actions.setAnatomyOpacity(0.85);
    });
    expect(result.current.state.anatomyOpacity).toBe(0.85);

    act(() => {
      result.current.actions.setAnatomyOpacity(0);
    });
    expect(result.current.state.anatomyOpacity).toBe(0.15);

    act(() => {
      result.current.actions.setAnatomyOpacity(2);
    });
    expect(result.current.state.anatomyOpacity).toBe(1);
  });

describe("useTrainingState remaining actions and edge semantics", () => {
  it("selects and clears the highlighted vital point", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.setSelectedVitalPoint("baihui"); });
    expect(result.current.state.selectedVitalPoint).toBe("baihui");
    act(() => { result.current.actions.setSelectedVitalPoint(null); });
    expect(result.current.state.selectedVitalPoint).toBeNull();
  });

  it("sets and hides feedback (defaulting to shown)", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.setFeedback("잘했어 | Well done"); });
    expect(result.current.state.feedback).toBe("잘했어 | Well done");
    expect(result.current.state.showFeedback).toBe(true);

    act(() => { result.current.actions.setFeedback("숨김 | Hidden", false); });
    expect(result.current.state.feedback).toBe("숨김 | Hidden");
    expect(result.current.state.showFeedback).toBe(false);

    act(() => { result.current.actions.setFeedback("다시 표시"); });
    act(() => { result.current.actions.hideFeedback(); });
    expect(result.current.state.feedback).toBe("다시 표시");
    expect(result.current.state.showFeedback).toBe(false);
  });

  it("sets dummy health directly and via resetDummy feedback", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.setDummyHealth(42); });
    expect(result.current.state.dummyHealth).toBe(42);

    act(() => { result.current.actions.resetDummy(); });
    expect(result.current.state.dummyHealth).toBe(100);
    expect(result.current.state.feedback).toBe("더미 재설정 | Dummy Reset");
    expect(result.current.state.showFeedback).toBe(true);
  });

  it("updates session duration and stance index", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.updateSessionDuration(95); });
    expect(result.current.state.sessionDuration).toBe(95);
    act(() => { result.current.actions.setStanceIndex(5); });
    expect(result.current.state.currentStanceIndex).toBe(5);
  });

  it("stopTraining zeroes the session clock with end feedback", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.startTraining(); });
    act(() => { result.current.actions.updateSessionDuration(300); });
    act(() => { result.current.actions.stopTraining(); });
    expect(result.current.state.sessionDuration).toBe(0);
    expect(result.current.state.feedback).toBe("훈련 종료 | Training End");
    expect(result.current.state.showFeedback).toBe(true);
  });

  it("updateBestCombo only ever raises the best", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.updateBestCombo(3); });
    expect(result.current.state.bestCombo).toBe(3);
    act(() => { result.current.actions.updateBestCombo(1); });
    expect(result.current.state.bestCombo).toBe(3);
    act(() => { result.current.actions.updateBestCombo(7); });
    expect(result.current.state.bestCombo).toBe(7);
  });

  it("a miss as the very first attempt yields 0% accuracy, not NaN", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.registerMiss(); });
    expect(result.current.state.stats.misses).toBe(1);
    expect(result.current.state.stats.combo).toBe(0);
    expect(result.current.state.stats.accuracy).toBe(0);
  });

  it("clamps dummy health at zero and only counts perfect on perfect hits", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => { result.current.actions.registerHit(10, 250, false); });
    expect(result.current.state.dummyHealth).toBe(0);
    expect(result.current.state.perfectStrikes).toBe(0);
    expect(result.current.state.stats.accuracy).toBe(100);
  });

  it("assigns sequential hit-effect ids and removes by id", () => {
    const { result } = renderHook(() => useTrainingState());
    const fx = (damage: number) => ({
      position: [0, 1, 0] as [number, number, number],
      type: "success" as const,
      visible: true,
      damage,
    });
    act(() => {
      result.current.actions.addHitEffect(fx(10));
      result.current.actions.addHitEffect(fx(20));
      result.current.actions.addHitEffect(fx(30));
    });
    expect(result.current.state.hitEffects.map((e) => e.id)).toEqual([0, 1, 2]);

    act(() => { result.current.actions.removeHitEffect(1); });
    expect(result.current.state.hitEffects.map((e) => e.damage)).toEqual([10, 30]);
  });

  it("footwork drill lifecycle: start, advance, reset step, stop", () => {
    const { result } = renderHook(() => useTrainingState());

    act(() => { result.current.actions.startFootworkDrill("triangle_step"); });
    expect(result.current.state.footworkDrillActive).toBe(true);
    expect(result.current.state.footworkDrillType).toBe("triangle_step");
    expect(result.current.state.footworkDrillStep).toBe(0);
    expect(result.current.state.feedback).toBe("보법 훈련 시작! | Footwork drill started!");

    act(() => {
      result.current.actions.advanceFootworkStep();
      result.current.actions.advanceFootworkStep();
    });
    expect(result.current.state.footworkDrillStep).toBe(2);

    // Reset only rewinds the step; the drill stays active.
    act(() => { result.current.actions.resetFootworkDrill(); });
    expect(result.current.state.footworkDrillStep).toBe(0);
    expect(result.current.state.footworkDrillActive).toBe(true);

    act(() => { result.current.actions.stopFootworkDrill(); });
    expect(result.current.state.footworkDrillActive).toBe(false);
    expect(result.current.state.footworkDrillStep).toBe(0);
    expect(result.current.state.feedback).toBe("보법 훈련 종료! | Footwork drill stopped!");
  });

  it("leaving footwork mode deactivates an active drill", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => {
      result.current.actions.setTrainingMode("footwork");
      result.current.actions.startFootworkDrill("slide_drill");
    });
    expect(result.current.state.footworkDrillActive).toBe(true);

    act(() => { result.current.actions.setTrainingMode("basics"); });
    expect(result.current.state.trainingMode).toBe("basics");
    expect(result.current.state.footworkDrillActive).toBe(false);
  });

  it("starting training resets stats, health, and perfect strikes", () => {
    const { result } = renderHook(() => useTrainingState());
    act(() => {
      result.current.actions.registerHit(500, 90, true);
      result.current.actions.registerMiss();
      result.current.actions.startTraining();
    });
    const s = result.current.state;
    expect(s.stats).toEqual({ score: 0, combo: 0, hits: 0, misses: 0, accuracy: 0 });
    expect(s.dummyHealth).toBe(100);
    expect(s.perfectStrikes).toBe(0);
    expect(s.bestCombo).toBe(0);
    expect(s.feedback).toBe("훈련 시작! | Training Start!");
  });
});
});
