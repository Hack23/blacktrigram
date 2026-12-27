/**
 * Tests for CombatLeftHUD component
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMockPlayerState } from "../../../../../test/test-utils";
import { CombatLeftHUD } from "./CombatLeftHUD";

describe("CombatLeftHUD", () => {
  const defaultProps = {
    width: 1920,
    height: 1080,
    isMobile: false,
    positionScale: 1,
    player: createMockPlayerState({
      name: { korean: "무사", english: "Warrior" },
      bodyPartHealth: {
        head: 100,
        neck: 100,
        torsoUpper: 100,
        torsoLower: 100,
        armLeft: 100,
        armRight: 100,
        legLeft: 100,
        legRight: 100,
      },
    }),
    laterality: "left" as const,
    isInGuard: false,
    speedModifiers: {
      finalSpeed: 1.0,
      baseSpeed: 1.0,
    },
  };

  it("should render with correct test id", () => {
    render(<CombatLeftHUD {...defaultProps} />);
    
    expect(screen.getByTestId("combat-left-hud")).toBeInTheDocument();
  });

  it("should render all sections", () => {
    render(<CombatLeftHUD {...defaultProps} />);
    
    expect(screen.getByTestId("combat-left-hud-player-section")).toBeInTheDocument();
    expect(screen.getByTestId("combat-left-hud-speed-section")).toBeInTheDocument();
    expect(screen.getByTestId("combat-left-hud-bodypart-section")).toBeInTheDocument();
    expect(screen.getByTestId("combat-left-hud-guard-section")).toBeInTheDocument();
  });

  it("should position correctly on the left side", () => {
    render(<CombatLeftHUD {...defaultProps} />);
    
    const leftHud = screen.getByTestId("combat-left-hud");
    expect(leftHud).toHaveStyle({ position: "absolute", left: "0" });
  });

  it("should use resolution-based width sizing (isMobile only affects theme, not sizing)", () => {
    // At 1920px width, resolution-based sizing uses desktop value (14%) regardless of isMobile flag
    render(<CombatLeftHUD {...defaultProps} isMobile={true} />);
    
    const leftHud = screen.getByTestId("combat-left-hud");
    // Resolution-based width at 1920px: 14% = 268.8px rounded to 269px
    expect(leftHud).toHaveStyle({ width: "269px" });
  });

  it("should apply desktop layout by default", () => {
    render(<CombatLeftHUD {...defaultProps} />);
    
    const leftHud = screen.getByTestId("combat-left-hud");
    // Desktop width: 14% of 1920 = 268.8px rounded to 269px
    expect(leftHud).toHaveStyle({ width: "269px" });
  });

  it("should calculate available height correctly with resolution-based sizing", () => {
    render(<CombatLeftHUD {...defaultProps} height={1080} />);
    
    const leftHud = screen.getByTestId("combat-left-hud");
    // Combat context: top 6% (64.8px), bottom 10% (108px)
    // Available height = 1080 - 64.8 - 108 = 907.2px
    const heightValue = parseFloat(leftHud.style.height || "0");
    expect(heightValue).toBeCloseTo(907.2, 1);
  });

  it("should scale layout with positionScale", () => {
    render(<CombatLeftHUD {...defaultProps} positionScale={1.5} />);
    
    const leftHud = screen.getByTestId("combat-left-hud");
    // Combat top offset: getHUDHeight(1080, 0.06) * 1.5 = 64.8 * 1.5 = 97.2px
    const topValue = parseFloat(leftHud.style.top || "0");
    expect(topValue).toBeCloseTo(97.2, 1);
  });

  it("should reserve a hidden body part slot when health is unavailable", () => {
    const playerWithoutBodyParts = createMockPlayerState({
      bodyPartHealth: undefined,
    });
    const { rerender } = render(
      <CombatLeftHUD {...defaultProps} player={playerWithoutBodyParts} />,
    );

    const section = screen.getByTestId("combat-left-hud-bodypart-section");
    expect(section).toHaveAttribute("aria-hidden", "true");
    expect(section).toHaveStyle({
      visibility: "hidden",
      flex: "1 1 0",
      minHeight: "0px",
      overflowY: "auto",
    });

    rerender(<CombatLeftHUD {...defaultProps} />);
    expect(screen.getByTestId("combat-left-hud-bodypart-section")).toBe(section);
    expect(section).toHaveAttribute("aria-hidden", "false");
    expect(section).toHaveStyle({ visibility: "visible" });
  });
});
