import type { SelectableTechnique } from "@/hooks/techniqueSelection";
/**
 * Integration tests: HUD primitives scale their fixed dimensions with the
 * HUDScaleProvider context so high-DPI desktop (4K) HUDs stay readable,
 * while rendering identical sizes when no provider is present (scale = 1).
 */

import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HUDScaleProvider } from "../../ui/HUDScaleContext";
import { HealthBar } from "./HealthBar";
import { StaminaBar } from "./StaminaBar";
import { CombatReadinessBar } from "./CombatReadinessBar";
import { TechniqueCard } from "./TechniqueCard";
import { PlayerHUD } from "./PlayerHUD";
import { SpeedIndicatorHUD } from "./SpeedIndicatorHUD";
import { BodyPartHealthDisplay } from "./BodyPartHealthDisplay";
import { createMockPlayerState } from "../../../../test/test-utils";
import {
  AttackAnimationType,
  DamageType,
  Technique,
} from "../../../../types";
import { BodyPart, BodyPartHealth } from "../../../../systems/bodypart/types";

const SCALE = 1.5;

const createMockTechnique = (overrides: Partial<Technique> = {}): Technique => ({
  id: "test-technique",
  name: { korean: "테스트 기술", english: "Test Technique" },
  description: {
    korean: "테스트용 기술 설명입니다",
    english: "This is a test technique description",
  },
  staminaCost: 20,
  kiCost: 10,
  damage: { min: 15, max: 25 },
  damageType: DamageType.BLUNT,
  cooldown: 2000,
  keyboardShortcut: "Q",
  animation: { type: AttackAnimationType.PUNCH_HIGH },
  ...overrides,
});

const mockBodyPartHealth: BodyPartHealth = {
  [BodyPart.HEAD]: 100,
  [BodyPart.NECK]: 90,
  [BodyPart.TORSO_UPPER]: 80,
  [BodyPart.TORSO_LOWER]: 70,
  [BodyPart.ARM_LEFT]: 60,
  [BodyPart.ARM_RIGHT]: 50,
  [BodyPart.LEG_LEFT]: 40,
  [BodyPart.LEG_RIGHT]: 30,
};

describe("HUD scaling via HUDScaleProvider", () => {
  describe("HealthBar", () => {
    it("keeps base width without a provider", () => {
      render(
        <HealthBar current={85} max={100} playerId="p1" isMobile={false} />,
      );
      expect(screen.getByTestId("health-bar-p1").style.width).toBe("250px");
    });

    it("scales width with the provider", () => {
      render(
        <HUDScaleProvider scale={SCALE}>
          <HealthBar current={85} max={100} playerId="p1" isMobile={false} />
        </HUDScaleProvider>,
      );
      expect(screen.getByTestId("health-bar-p1").style.width).toBe("375px");
    });

    it("scales mobile width with the provider", () => {
      render(
        <HUDScaleProvider scale={SCALE}>
          <HealthBar current={85} max={100} playerId="p1" isMobile />
        </HUDScaleProvider>,
      );
      expect(screen.getByTestId("health-bar-p1").style.width).toBe("270px");
    });
  });

  describe("StaminaBar", () => {
    it("scales width with the provider", () => {
      render(
        <HUDScaleProvider scale={SCALE}>
          <StaminaBar current={50} max={100} playerId="p1" isMobile={false} />
        </HUDScaleProvider>,
      );
      expect(screen.getByTestId("stamina-bar-p1").style.width).toBe("375px");
    });
  });

  describe("CombatReadinessBar", () => {
    it("scales width with the provider", () => {
      const player = createMockPlayerState();
      render(
        <HUDScaleProvider scale={SCALE}>
          <CombatReadinessBar
            player={player}
            playerId={player.id}
            isMobile={false}
          />
        </HUDScaleProvider>,
      );
      expect(
        screen.getByTestId(`combat-readiness-bar-${player.id}`).style.width,
      ).toBe("375px");
    });
  });

  describe("TechniqueCard", () => {
    it("scales card size with the provider", () => {
      const technique = createMockTechnique() as SelectableTechnique;
      render(
        <HUDScaleProvider scale={SCALE}>
          <TechniqueCard
            technique={technique}
            isSelected={false}
            isAvailable
            staminaCost={20}
            kiCost={15}
            keyboardShortcut="Q"
            onClick={() => {}}
            onHover={() => {}}
            isMobile={false}
          />
        </HUDScaleProvider>,
      );
      const card = screen.getByTestId(`technique-card-${technique.id}`);
      expect(card.style.width).toBe("135px");
      expect(card.style.height).toBe("150px");
    });
  });

  describe("PlayerHUD", () => {
    it("scales the archetype icon with the provider", () => {
      const player = createMockPlayerState();
      render(
        <HUDScaleProvider scale={SCALE}>
          <PlayerHUD player={player} position="left" isMobile={false} />
        </HUDScaleProvider>,
      );
      const icon = screen.getByTestId(`archetype-icon-${player.id}`);
      expect(icon.style.width).toBe("75px");
      expect(icon.style.height).toBe("75px");
    });
  });

  describe("SpeedIndicatorHUD", () => {
    it("scales the percentage font with the provider", () => {
      render(
        <HUDScaleProvider scale={SCALE}>
          <SpeedIndicatorHUD
            finalSpeed={2}
            baseSpeed={2}
            position="left"
            isMobile={false}
          />
        </HUDScaleProvider>,
      );
      const indicator = screen.getByTestId("speed-indicator-left");
      const percent = indicator.querySelector(
        "[role='status'] > div",
      ) as HTMLElement;
      expect(percent.style.fontSize).toBe("33px"); // 22 * 1.5
    });
  });

  describe("BodyPartHealthDisplay", () => {
    it("renders bars at full container width and scales typography", () => {
      render(
        <HUDScaleProvider scale={SCALE}>
          <BodyPartHealthDisplay
            bodyPartHealth={mockBodyPartHealth}
            playerId="player-1"
            position="left"
            isMobile={false}
          />
        </HUDScaleProvider>,
      );
      const display = screen.getByTestId("body-part-health-player-1");
      expect(display.style.width).toBe("100%");
      const bars = display.querySelectorAll<HTMLElement>(
        "[data-testid^='body-part-bar-']",
      );
      expect(bars.length).toBe(8);
      for (const bar of bars) {
        expect(bar.style.width).toBe("100%");
      }
    });
  });
});
