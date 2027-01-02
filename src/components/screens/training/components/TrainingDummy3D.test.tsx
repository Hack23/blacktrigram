/**
 * Unit tests for TrainingDummy3D component.
 *
 * The pure getVitalPointPosition placement tests are retained. The
 * component tests previously rendered inside a real <Canvas> (children
 * never reconcile in jsdom) with a no-op useFrame, so the dummy's own
 * logic — vital-point slicing, difficulty sizing, stun/defeat
 * transitions, facing — never executed. They now run against captured
 * SkeletalPlayer3D/VitalPointMarker3D props.
 *
 * @module screens/training/components/TrainingDummy3D.test
 * @category Tests
 * @korean 훈련인형테스트
 */

import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrainingDummy3D, {
  getVitalPointPosition,
  type TrainingDummy3DProps,
} from "./TrainingDummy3D";
import {
  KOREAN_VITAL_POINTS,
  getVitalPointById,
} from "../../../../systems/vitalpoint/KoreanVitalPoints";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  MUSA_PHYSICAL,
} from "../../../../data/archetypePhysicalAttributes";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import { BoneName } from "../../../../types/skeletal";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "../../../../utils/characterScaling";
import { HEAD_SKIN_TOP } from "../../../shared/three/models/fighterHead";
import {
  createScaledHumanoidRig,
  getBoneWorldPosition,
} from "../../../../systems/animation/builders/SkeletonRig";
import { getVitalPointBindGroundOffset } from "../../../../systems/vitalpoint/VitalPointBodyMapping";

/** Expected crown height from the actual rig and sculpted head, in metres. */
const expectedCrownHeight = (
  attributes: typeof MUSA_PHYSICAL,
): number => {
  const rig = createScaledHumanoidRig(attributes);
  return (
    getBoneWorldPosition(rig.bones.get(BoneName.HEAD)!).y +
    HEAD_SKIN_TOP +
    getVitalPointBindGroundOffset(rig)
  );
};

const captured = vi.hoisted(() => ({
  playerProps: null as Record<string, unknown> | null,
  markers: [] as Array<{
    id: string;
    isSelected: boolean;
    isTraining: boolean;
    sizeMultiplier: number;
    position3D: readonly number[];
    onHit: (id: string) => void;
  }>,
}));

vi.mock("../../../shared/three/models/SkeletalPlayer3D", () => ({
  default: (props: Record<string, unknown> & { children?: React.ReactNode }) => {
    captured.playerProps = { ...props, children: undefined };
    return <div data-testid="skeletal-player">{props.children}</div>;
  },
}));

vi.mock("./VitalPointMarker3D", () => ({
  default: (props: {
    vitalPoint: { id: string };
    isSelected: boolean;
    isTraining: boolean;
    sizeMultiplier: number;
    position3D: readonly number[];
    onHit: (id: string) => void;
  }) => {
    captured.markers.push({
      id: props.vitalPoint.id,
      isSelected: props.isSelected,
      isTraining: props.isTraining,
      sizeMultiplier: props.sizeMultiplier,
      position3D: props.position3D,
      onHit: props.onHit,
    });
    return null;
  },
}));

const defaultProps = {
  position: [0, 0, 0] as [number, number, number],
  selectedVitalPoint: null,
  isTraining: false,
};

function renderDummy(overrides: Partial<TrainingDummy3DProps> = {}) {
  captured.playerProps = null;
  captured.markers = [];
  return render(<TrainingDummy3D {...defaultProps} {...overrides} />);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TrainingDummy3D component behavior", () => {
  it("renders the skeletal dummy with default idle animation", () => {
    renderDummy();
    expect(screen.getByTestId("skeletal-player")).toBeInTheDocument();
    expect(captured.playerProps?.currentAnimation).toBe("idle");
    expect(captured.playerProps?.playerId).toBe("training-dummy");
    expect(captured.playerProps?.health).toBe(100);
  });

  it("slices vital point markers to the requested count, capped at the catalog size", () => {
    const three = renderDummy({ vitalPointCount: 3 });
    expect(captured.markers).toHaveLength(3);
    expect(captured.markers[0].id).toBe(KOREAN_VITAL_POINTS[0].id);
    three.unmount();

    renderDummy({ vitalPointCount: 10_000 });
    expect(captured.markers).toHaveLength(KOREAN_VITAL_POINTS.length);
  });

  it("marks only the selected vital point and forwards training state", () => {
    const selectedId = KOREAN_VITAL_POINTS[1].id;
    renderDummy({ selectedVitalPoint: selectedId, isTraining: true, vitalPointCount: 5 });
    const selected = captured.markers.filter((m) => m.isSelected);
    expect(selected).toHaveLength(1);
    expect(selected[0].id).toBe(selectedId);
    expect(captured.markers.every((m) => m.isTraining)).toBe(true);
  });

  it("scales marker size by difficulty, defaulting unknown modes to normal", () => {
    const easy = renderDummy({ difficulty: "easy", vitalPointCount: 1 });
    expect(captured.markers[0].sizeMultiplier).toBe(1.5);
    easy.unmount();

    const hard = renderDummy({ difficulty: "hard", vitalPointCount: 1 });
    expect(captured.markers[0].sizeMultiplier).toBe(0.7);
    hard.unmount();

    const unknown = renderDummy({
      difficulty: "nightmare" as TrainingDummy3DProps["difficulty"],
      vitalPointCount: 1,
    });
    expect(captured.markers[0].sizeMultiplier).toBe(1.0);
    unknown.unmount();
  });

  it("forwards a vital-point hit from a marker to onVitalPointHit", () => {
    const onVitalPointHit = vi.fn();
    renderDummy({ onVitalPointHit, vitalPointCount: 2 });
    act(() => captured.markers[1].onHit(captured.markers[1].id));
    expect(onVitalPointHit).toHaveBeenCalledWith(captured.markers[1].id);
  });

  it("faces the opponent when positioned, and defaults to -PI/2 otherwise", () => {
    const facing = renderDummy({ opponentPosition: [3, 0, 4] });
    expect(captured.playerProps?.rotation).toBeCloseTo(Math.atan2(3, 4), 10);
    facing.unmount();

    renderDummy();
    expect(captured.playerProps?.rotation).toBeCloseTo(-Math.PI / 2, 10);
  });

  it("forwards stance, anatomy, archetype, and mobile flags to the player model", () => {
    renderDummy({
      archetype: PlayerArchetype.AMSALJA,
      anatomyActive: true,
      anatomyOpacity: 0.25,
      stance: TrigramStance.LI,
      isMobile: true,
    });
    expect(captured.playerProps?.archetype).toBe(PlayerArchetype.AMSALJA);
    expect(captured.playerProps?.anatomyActive).toBe(true);
    expect(captured.playerProps?.anatomyOpacity).toBe(0.25);
    expect(captured.playerProps?.stance).toBe(TrigramStance.LI);
    expect(captured.playerProps?.isMobile).toBe(true);
  });

  it("renders children overlays inside the player model", () => {
    renderDummy({ children: <div>anatomy-overlay</div> });
    expect(screen.getByText("anatomy-overlay")).toBeInTheDocument();
  });

  it("shows the health bar only while training", () => {
    const idle = renderDummy({ isTraining: false });
    expect(idle.container.querySelectorAll("group").length).toBeLessThanOrEqual(1);
    idle.unmount();

    const active = renderDummy({ isTraining: true, health: 50, maxHealth: 100 });
    const names = [...active.container.querySelectorAll("group")].map((g) =>
      g.getAttribute("name"),
    );
    expect(names).toContain("dummy-health-bar");
  });

  it("enters the hit reaction and bumps playbackKey on damage, then recovers", () => {
    vi.useFakeTimers();
    const { rerender } = renderDummy({ health: 100 });
    expect(captured.playerProps?.currentAnimation).toBe("idle");
    const baseKey = captured.playerProps?.playbackKey;

    captured.markers = [];
    rerender(<TrainingDummy3D {...defaultProps} health={80} />);
    expect(captured.playerProps?.currentAnimation).toBe("hit");
    expect(captured.playerProps?.isStunned).toBe(true);
    expect(captured.playerProps?.playbackKey).toBe((baseKey as number) + 1);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(captured.playerProps?.currentAnimation).toBe("idle");
    expect(captured.playerProps?.isStunned).toBe(false);
  });

  it("fires onDefeated exactly once when health crosses to zero", () => {
    const onDefeated = vi.fn();
    const { rerender } = renderDummy({ health: 30, onDefeated });

    rerender(<TrainingDummy3D {...defaultProps} health={0} onDefeated={onDefeated} />);
    expect(onDefeated).toHaveBeenCalledTimes(1);
    expect(captured.playerProps?.currentAnimation).toBe("ground_supine");

    rerender(<TrainingDummy3D {...defaultProps} health={0} onDefeated={onDefeated} />);
    rerender(<TrainingDummy3D {...defaultProps} health={-5} onDefeated={onDefeated} />);
    expect(onDefeated).toHaveBeenCalledTimes(1);
  });

  it("does not fire onDefeated when mounted already defeated or when health rises", () => {
    const onDefeated = vi.fn();
    const { rerender } = renderDummy({ health: 0, onDefeated });
    expect(onDefeated).not.toHaveBeenCalled();
    expect(captured.playerProps?.currentAnimation).toBe("ground_supine");

    rerender(<TrainingDummy3D {...defaultProps} health={50} onDefeated={onDefeated} />);
    expect(onDefeated).not.toHaveBeenCalled();
    expect(captured.playerProps?.currentAnimation).toBe("idle");
  });
});

describe("getVitalPointPosition", () => {
  it("should place the crown at the fighter's head top", () => {
    const crown = getVitalPointById("head_crown");
    expect(crown).toBeDefined();
    const [, y] = getVitalPointPosition(crown!, PlayerArchetype.MUSA);
    expect(y).toBeCloseTo(expectedCrownHeight(MUSA_PHYSICAL), 5);
  });

  it("should place the foot marker on the boot above its sole", () => {
    const foot = getVitalPointById("leg_left_foot");
    expect(foot).toBeDefined();
    const [, y] = getVitalPointPosition(foot!, PlayerArchetype.MUSA);
    const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
    const sole =
      getBoneWorldPosition(rig.bones.get(BoneName.FOOT_L)!).y -
      FIGHTER_FOOT_SOLE_OFFSET_Y +
      getVitalPointBindGroundOffset(rig);
    expect(sole).toBeCloseTo(0, 5);
    expect(y).toBeGreaterThan(sole + 0.05);
    expect(y).toBeLessThan(sole + 0.2);
  });

  it("should keep every vital point above ground", () => {
    for (const point of KOREAN_VITAL_POINTS) {
      const [, y] = getVitalPointPosition(point, PlayerArchetype.MUSA);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it("should align with the archetype's physical build (height)", () => {
    const crown = getVitalPointById("head_crown")!;
    const tall = getVitalPointPosition(crown, PlayerArchetype.AMSALJA);
    const short = getVitalPointPosition(crown, PlayerArchetype.HACKER);
    expect(tall[1]).toBeGreaterThan(short[1]);
    expect(tall[1]).toBeCloseTo(expectedCrownHeight(AMSALJA_PHYSICAL), 5);
    expect(short[1]).toBeCloseTo(expectedCrownHeight(HACKER_PHYSICAL), 5);
  });

  it("should align with the archetype's shoulder width (lateral spread)", () => {
    const hand = getVitalPointById("arm_right_hand")!;
    const wide = getVitalPointPosition(hand, PlayerArchetype.JOJIK_POKRYEOKBAE);
    const narrow = getVitalPointPosition(hand, PlayerArchetype.HACKER);
    expect(wide[0]).toBeGreaterThan(narrow[0]);
  });

  it("should place back points behind the body center", () => {
    const spine = getVitalPointById("torso_spine_mid")!;
    const [x, , z] = getVitalPointPosition(spine, PlayerArchetype.MUSA);
    expect(z).toBeLessThan(0);
    // Anatomical mapping: the spine is a centerline point (x ≈ 0), placed
    // behind the body center (z < 0) by the back-surface depth offset.
    expect(Math.abs(x)).toBeLessThan(0.02);
  });
});
