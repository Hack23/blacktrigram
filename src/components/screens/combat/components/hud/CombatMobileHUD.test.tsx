import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createMockPlayerState } from "../../../../../test/test-utils";
import { getCombatMobileLayoutMetrics } from "../../../../../utils/combatMobileLayout";
import { CombatMobileHUD } from "./CombatMobileHUD";

vi.mock("../../../../shared/three/ui/TechniqueBar", () => ({
  TechniqueBar: () => <div data-testid="mock-technique-bar" />,
}));
vi.mock("../../../../shared/ui/VolumeControl", () => ({
  VolumeControl: () => <button data-testid="mock-volume-control">audio</button>,
}));
vi.mock("../controls/CombatButtons", () => ({
  CombatReturnToMenuButton: () => (
    <button data-testid="mock-return-to-menu">menu</button>
  ),
}));
vi.mock("../../../../shared/mobile", () => ({
  MobileMovementPad: (props: { embedded?: boolean }) => (
    <div
      data-testid="mobile-controls-movement"
      data-embedded={String(props.embedded)}
    />
  ),
  MobileActionButtons: (props: { embedded?: boolean }) => (
    <div
      data-testid="mobile-controls-actions"
      data-embedded={String(props.embedded)}
    />
  ),
  StanceWheelPure: (props: { expanded?: boolean }) => (
    <div
      data-testid="mock-stance-wheel"
      data-expanded={String(props.expanded)}
    />
  ),
  GestureRecognizerPure: (props: { showInstructions?: boolean }) => (
    <div
      data-testid="mock-gesture-recognizer"
      data-show-instructions={String(props.showInstructions)}
    />
  ),
}));

const player1 = createMockPlayerState({ id: "p1" });
const player2 = createMockPlayerState({ id: "p2" });
const noop = () => {};

function renderMobileHUD(
  width: number,
  height: number,
  stanceWheelExpanded = false,
) {
  return render(
    <CombatMobileHUD
      width={width}
      height={height}
      positionScale={1}
      player1={player1}
      player2={player2}
      currentRound={1}
      totalRounds={3}
      timerState={
        {
          formattedTime: "03:00",
          warningLevel: "none",
          isTimeUp: false,
        } as never
      }
      showTimer
      onReturnToMenu={noop}
      techniques={[]}
      player={player1}
      selectedIndex={0}
      cooldowns={new Map()}
      onTechniqueSelect={noop}
      mobile={{
        onMove: noop,
        onAttack: noop,
        onBlock: noop,
        onSwitchSide: noop,
        onStanceChange: noop,
        onToggleStanceWheel: noop,
        onGesture: noop,
        currentStance: 0,
        stanceWheelExpanded,
        disabled: false,
      }}
    />,
  );
}

describe("CombatMobileHUD", () => {
  it("keeps both players visible and uses separate portrait technique/control rows", () => {
    renderMobileHUD(375, 667);

    const hud = screen.getByTestId("combat-mobile-hud");
    expect(hud).toHaveAttribute("data-orientation", "portrait");
    expect(hud.style.gridTemplateAreas).toContain("techniques");
    expect(hud.style.gridTemplateAreas).toContain("controls");
    expect(screen.getByTestId("combat-portrait-p1")).toBeInTheDocument();
    expect(screen.getByTestId("combat-portrait-p2")).toBeInTheDocument();
    expect(screen.getByTestId("mock-technique-bar")).toBeInTheDocument();
  });

  it("uses landscape movement/technique/action columns without portrait controls", () => {
    renderMobileHUD(667, 375);

    const hud = screen.getByTestId("combat-mobile-hud");
    expect(hud).toHaveAttribute("data-orientation", "landscape");
    expect(screen.getByTestId("combat-mobile-movement")).toBeInTheDocument();
    expect(screen.getByTestId("combat-mobile-actions")).toBeInTheDocument();
    expect(screen.queryByTestId("combat-mobile-controls")).toBeNull();
    expect(screen.getByTestId("combat-portrait-p1")).toBeInTheDocument();
    expect(screen.getByTestId("combat-portrait-p2")).toBeInTheDocument();
  });

  it("reserves the expanded selector row without disabling movement or actions", () => {
    renderMobileHUD(375, 667, true);

    const layout = getCombatMobileLayoutMetrics(375, 667, true);
    expect(screen.getByTestId("combat-mobile-hud").style.gridTemplateRows).toContain(
      `${layout.techniqueRowHeight}px`,
    );
    expect(screen.getByTestId("mock-stance-wheel")).toHaveAttribute(
      "data-expanded",
      "true",
    );
    expect(screen.queryByTestId("mock-technique-bar")).toBeNull();
    expect(screen.getByTestId("mobile-controls-movement")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-controls-actions")).toBeInTheDocument();
  });

  it("keeps the timer in flow and hides the gesture hint over menu controls", () => {
    renderMobileHUD(667, 375);

    expect(screen.getByTestId("combat-timer")).toHaveStyle({
      position: "relative",
      left: "auto",
      transform: "none",
    });
    expect(screen.getByTestId("mock-gesture-recognizer")).toHaveAttribute(
      "data-show-instructions",
      "false",
    );
    expect(screen.getByTestId("mock-return-to-menu")).toBeInTheDocument();
    expect(screen.getByTestId("mock-volume-control")).toBeInTheDocument();
  });
});
