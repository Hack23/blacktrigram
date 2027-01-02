/**
 * DamageNumbers Component Tests
 * 
 * Tests for the floating damage number display component.
 */

import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { DamageNumbers } from "./DamageNumbers";
import type { DamageNumber } from "../../../../hooks/useActionFeedback";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";

// Shared R3F harness: the previous no-op useFrame mock meant the float-up
// progress lifecycle (including expiry to null) never executed.
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.fiberMock;
});
vi.mock("@react-three/drei", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.dreiMock;
});

describe("DamageNumbers", () => {
  const mockArenaBounds = {
    x: 0,
    y: 0,
    width: 1200,
    height: 800,
    scale: 1.0,
    worldWidthMeters: 10,
    worldDepthMeters: 7.5,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    resetFrameCallbacks();
  });

  afterEach(() => {
    resetFrameCallbacks();
    vi.restoreAllMocks();
  });

  it("should render without crashing with empty damages array", () => {
    const { container } = render(
      <DamageNumbers damages={[]} arenaBounds={mockArenaBounds} />
    );
    expect(container).toBeTruthy();
  });

  it("should render damage numbers", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-1",
        damage: 25,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers damages={damages} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should handle multiple damage numbers", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-1",
        damage: 25,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
      {
        id: "dmg-2",
        damage: 50,
        position: { x: 200, y: 300 },
        type: "critical",
        timestamp: Date.now(),
      },
      {
        id: "dmg-3",
        damage: 35,
        position: { x: 300, y: 400 },
        type: "vital",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers damages={damages} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept isMobile prop", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-1",
        damage: 25,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers damages={damages} arenaBounds={mockArenaBounds} isMobile={true} />
    );

    expect(container).toBeTruthy();
  });

  it("should accept custom animationDuration prop", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-1",
        damage: 25,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers 
        damages={damages} 
        arenaBounds={mockArenaBounds} 
        animationDuration={2000}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should handle different damage types", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-normal",
        damage: 15,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
      {
        id: "dmg-critical",
        damage: 50,
        position: { x: 200, y: 200 },
        type: "critical",
        timestamp: Date.now(),
      },
      {
        id: "dmg-vital",
        damage: 75,
        position: { x: 300, y: 200 },
        type: "vital",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers damages={damages} arenaBounds={mockArenaBounds} />
    );

    expect(container).toBeTruthy();
  });

  it("should use default arena bounds when not provided", () => {
    const damages: DamageNumber[] = [
      {
        id: "dmg-1",
        damage: 25,
        position: { x: 100, y: 200 },
        type: "normal",
        timestamp: Date.now(),
      },
    ];

    const { container } = render(
      <DamageNumbers damages={damages} />
    );

    expect(container).toBeTruthy();
  });
});

describe("DamageNumbers float-up lifecycle", () => {
  const mockArenaBounds = {
    x: 0,
    y: 0,
    width: 1200,
    height: 800,
    scale: 1.0,
    worldWidthMeters: 10,
    worldDepthMeters: 7.5,
  };
  const makeDamage = (overrides: Partial<DamageNumber> = {}): DamageNumber => ({
    id: "dmg-life",
    damage: 25,
    position: { x: 1, y: 1 },
    type: "normal",
    timestamp: 1_000_000,
    ...overrides,
  });

  it("fades out and unmounts once the animation duration elapses", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_750);
    const { rerender } = render(
      <DamageNumbers
        damages={[makeDamage()]}
        arenaBounds={mockArenaBounds}
        animationDuration={1500}
      />,
    );
    expect(screen.getByTestId("damage-dmg-life")).toBeInTheDocument();
    expect(screen.getByTestId("damage-dmg-life")).toHaveTextContent("25");

    // Half-way: still visible, opacity halved.
    act(() => runFrames(1 / 60, 1));
    expect(screen.getByTestId("damage-dmg-life")).toBeInTheDocument();
    expect(screen.getByTestId("damage-dmg-life").style.opacity).toBe("0.5");

    // Past the duration: progress reaches 1 and the number renders null.
    nowSpy.mockReturnValue(1_001_600);
    act(() => runFrames(1 / 60, 1));
    expect(screen.queryByTestId("damage-dmg-life")).toBeNull();
    rerender(
      <DamageNumbers
        damages={[makeDamage()]}
        arenaBounds={mockArenaBounds}
        animationDuration={1500}
      />,
    );
  });

  it("ignores amount-only updates for the same damage id (memo contract)", () => {
    const { rerender } = render(
      <DamageNumbers
        damages={[makeDamage({ damage: 25 })]}
        arenaBounds={mockArenaBounds}
      />,
    );
    expect(screen.getByTestId("damage-dmg-life")).toHaveTextContent("25");

    // Same id/length/bounds: both memo comparators treat props as equal,
    // so a corrected amount is intentionally not re-rendered.
    rerender(
      <DamageNumbers
        damages={[makeDamage({ damage: 99 })]}
        arenaBounds={mockArenaBounds}
      />,
    );
    expect(screen.getByTestId("damage-dmg-life")).toHaveTextContent("25");

    // A new damage id breaks the memo and renders fresh values.
    rerender(
      <DamageNumbers
        damages={[makeDamage({ id: "dmg-new", damage: 99 })]}
        arenaBounds={mockArenaBounds}
      />,
    );
    expect(screen.getByTestId("damage-dmg-new")).toHaveTextContent("99");
  });

  it("re-renders at mobile font size when isMobile flips", () => {
    const { rerender } = render(
      <DamageNumbers
        damages={[makeDamage()]}
        arenaBounds={mockArenaBounds}
        isMobile={false}
      />,
    );
    expect(screen.getByTestId("damage-dmg-life").style.fontSize).toBe("28px");

    rerender(
      <DamageNumbers
        damages={[makeDamage()]}
        arenaBounds={mockArenaBounds}
        isMobile={true}
      />,
    );
    expect(screen.getByTestId("damage-dmg-life").style.fontSize).toBe("20px");
  });

  it("renders additional damages when the array grows", () => {
    const { rerender } = render(
      <DamageNumbers
        damages={[makeDamage()]}
        arenaBounds={mockArenaBounds}
      />,
    );
    expect(screen.queryByTestId("damage-dmg-2")).toBeNull();

    rerender(
      <DamageNumbers
        damages={[makeDamage(), makeDamage({ id: "dmg-2", damage: 40, type: "critical" })]}
        arenaBounds={mockArenaBounds}
      />,
    );
    expect(screen.getByTestId("damage-dmg-2")).toHaveTextContent("40!");
  });
});
