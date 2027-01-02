/**
 * Component-level Accessibility Tests using axe-core
 *
 * Unlike `accessibility.axe.test.tsx` (which validates generic markup
 * *patterns*), this suite renders the **actual game HUD components** used in
 * the Training and Combat screens and runs axe-core against each one. This
 * guarantees the real aria labels, roles and structure shipped in the game
 * stay WCAG 2.1 Level AA compliant — not just the synthetic examples.
 *
 * Components that render through `@react-three/drei`'s `Html` overlay are
 * mocked to render their children directly so the DOM (and therefore axe)
 * sees the same tree a screen reader would.
 *
 * @module utils/accessibility.components.axe
 * @category Accessibility
 */

import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";

import { HealthBar } from "@/components/shared/three/ui/HealthBar";
import { StaminaBar } from "@/components/shared/three/ui/StaminaBar";
import { CombatReadinessBar } from "@/components/shared/three/ui/CombatReadinessBar";
import { TechniqueCard } from "@/components/shared/three/ui/TechniqueCard";
import { DifficultySelector } from "@/components/shared/ui/DifficultySelector";
import { SplashScreen } from "@/components/shared/ui/SplashScreen";
import { VitalPointOverlayControlsPure } from "@/components/shared/ui/VitalPointOverlayControlsPure";
import { DifficultyIndicator } from "@/components/screens/combat/components/hud/DifficultyIndicator";
import { InputBufferDisplay } from "@/components/screens/combat/components/indicators/InputBufferDisplay";
import { TrainingMobileSetupSheet } from "@/components/screens/training/components/hud/TrainingMobileSetupSheet";
import { TrainingMobileHUD } from "@/components/screens/training/components/hud/TrainingMobileHUD";
import { ArchetypeCardGrid } from "@/components/screens/intro/components/ArchetypeCardGridOverlayHtml";
import { EnhancedArchetypeDisplay } from "@/components/screens/intro/components/EnhancedArchetypeDisplayOverlayHtml";
import type { ArchetypeCardData } from "@/components/screens/intro/components/ArchetypeCardOverlayHtml";
import { KOREAN_COLORS } from "@/types/constants";

import {
  AttackAnimationType,
  DamageType,
  PlayerArchetype,
  Technique,
  TrigramStance,
  VitalPointSeverity,
} from "@/types";
import type { PlayerState } from "@/systems";
import { DifficultyTier } from "@/systems/ai/AdaptiveDifficulty";
import { createMockPlayerState } from "@/test/test-utils";
import type { QueuedInput } from "@/hooks/useKeyboardControls";

// Extend Vitest's expect with axe matchers.
expect.extend(toHaveNoViolations);

// Render `@react-three/drei`'s Html overlay as a plain DOM node so axe can
// inspect the real component tree without a WebGL context.
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// The setup sheet embeds a VolumeControl, which depends on the AudioProvider's
// Web Audio context. Mock it with an equivalent accessible slider so the test
// stays focused on the sheet's dialog semantics without audio initialization.
vi.mock("@/components/shared/ui/VolumeControl", () => ({
  VolumeControl: ({ ariaLabel }: { ariaLabel?: string }) => (
    <div
      role="group"
      aria-label={ariaLabel ?? "Volume"}
      data-testid="volume-control"
    >
      <label htmlFor="volume-range">
        Volume
        <input id="volume-range" type="range" aria-label="Volume" />
      </label>
    </div>
  ),
}));

// TechniqueCard pulls in haptics, physics and archetype physical attributes.
vi.mock("@/utils/haptics", () => ({ triggerHaptic: vi.fn() }));
vi.mock("@/systems/physics", () => ({
  physicalReachCalculator: {
    calculateMaxReach: vi.fn(() => 2.5),
    getTechniqueTypeFromAnimation: vi.fn(() => "punch"),
  },
}));
vi.mock("@/data/archetypePhysicalAttributes", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/data/archetypePhysicalAttributes")
  >()),
  getArchetypePhysicalAttributes: vi.fn(() => ({
    heightCm: 175,
    armSpanCm: 180,
    legLengthCm: 90,
  })),
}));

/** Render a component and assert axe-core finds no violations. */
async function expectAccessible(ui: React.ReactElement) {
  const { container } = render(ui);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
}

const createMockTechnique = (overrides: Partial<Technique> = {}): Technique => ({
  id: "test-technique",
  name: { korean: "천둥벽력", english: "Thunder Strike" },
  description: {
    korean: "강력한 하늘의 힘으로 적을 강타합니다",
    english: "Strike with the power of heaven",
  },
  staminaCost: 15,
  kiCost: 10,
  damage: { min: 25, max: 35 },
  damageType: DamageType.BLUNT,
  cooldown: 2000,
  keyboardShortcut: "Q",
  animation: { type: AttackAnimationType.PUNCH_HIGH },
  ...overrides,
});

const trainingPlayer = (): PlayerState =>
  createMockPlayerState({
    name: { korean: "훈련생", english: "Trainee" },
    archetype: PlayerArchetype.MUSA,
    currentStance: TrigramStance.GEON,
  }) as unknown as PlayerState;

describe("Game HUD components — axe-core accessibility", () => {
  describe("Progress indicators", () => {
    it("HealthBar exposes an accessible progressbar", async () => {
      await expectAccessible(
        <HealthBar current={85} max={100} playerId="p1" isMobile={false} />,
      );
    });

    it("StaminaBar exposes an accessible progressbar", async () => {
      await expectAccessible(
        <StaminaBar current={45} max={50} playerId="p1" isMobile={false} />,
      );
    });

    it("CombatReadinessBar exposes an accessible progressbar", async () => {
      const player = createMockPlayerState({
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
        pain: 0,
        consciousness: 100,
        balance: 100,
      });
      await expectAccessible(
        <CombatReadinessBar
          player={player}
          playerId="player-1"
          isMobile={false}
        />,
      );
    });
  });

  describe("Difficulty controls", () => {
    it("DifficultySelector exposes an accessible radiogroup", async () => {
      await expectAccessible(
        <DifficultySelector
          value={DifficultyTier.INTERMEDIATE}
          onChange={vi.fn()}
        />,
      );
    });

    it("DifficultyIndicator exposes an accessible status region", async () => {
      await expectAccessible(
        <DifficultyIndicator tier={DifficultyTier.EXPERT} isMobile={false} />,
      );
    });
  });

  describe("Combat controls", () => {
    it("TechniqueCard exposes an accessible button", async () => {
      await expectAccessible(
        <TechniqueCard
          technique={createMockTechnique()}
          isSelected={false}
          isAvailable={true}
          staminaCost={15}
          kiCost={10}
          remainingCooldown={0}
          keyboardShortcut="Q"
          onClick={vi.fn()}
          onHover={vi.fn()}
          isMobile={false}
        />,
      );
    });

    it("InputBufferDisplay exposes an accessible live log region", async () => {
      const queuedInputs: QueuedInput[] = [
        { action: "Stance 3", key: "3", timestamp: Date.now() },
      ];
      await expectAccessible(
        <InputBufferDisplay queuedInputs={queuedInputs} />,
      );
    });
  });

  describe("Training overlays and HUDs", () => {
    it("VitalPointOverlayControlsPure exposes accessible filter controls", async () => {
      await expectAccessible(
        <VitalPointOverlayControlsPure
          visible={true}
          onVisibleChange={vi.fn()}
          severityFilters={[] as VitalPointSeverity[]}
          onSeverityFiltersChange={vi.fn()}
          regionFilter="all"
          onRegionFilterChange={vi.fn()}
          searchQuery=""
          onSearchQueryChange={vi.fn()}
          showLabels={true}
          onShowLabelsChange={vi.fn()}
          animated={true}
          onAnimatedChange={vi.fn()}
          scale={1.0}
          onScaleChange={vi.fn()}
          isMobile={false}
        />,
      );
    });

    it("TrainingMobileSetupSheet exposes an accessible dialog", async () => {
      await expectAccessible(
        <TrainingMobileSetupSheet
          open={true}
          tab="mode"
          onTabChange={vi.fn()}
          onClose={vi.fn()}
          width={900}
          trainingMode="basics"
          onModeChange={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          onArchetypeSelect={vi.fn()}
          visibleAnatomyLayers={[]}
          onAnatomyLayerToggle={vi.fn()}
          anatomyOpacity={0.6}
          onAnatomyOpacityChange={vi.fn()}
          onAnatomyShowAll={vi.fn()}
          onAnatomyHideAll={vi.fn()}
          footworkDrillType="circular_left"
          footworkDrillStep={0}
          footworkDrillActive={false}
          onStartFootworkDrill={vi.fn()}
          onStopFootworkDrill={vi.fn()}
          onAdvanceFootworkStep={vi.fn()}
        />,
      );
    });

    it("TrainingMobileHUD exposes an accessible mobile HUD", async () => {
      await expectAccessible(
        <TrainingMobileHUD
          width={840}
          height={260}
          isTraining={true}
          onStartTraining={vi.fn()}
          onStopTraining={vi.fn()}
          selectedArchetype={PlayerArchetype.MUSA}
          onArchetypeSelect={vi.fn()}
          currentStance={TrigramStance.GEON}
          currentStanceIndex={0}
          trainingMode="basics"
          onModeChange={vi.fn()}
          onReturnToMenu={vi.fn()}
          onPlaySFX={vi.fn()}
          dummyHealth={64}
          stats={{ hits: 12, combo: 3, accuracy: 86, bestCombo: 5 }}
          sessionDuration={83}
          distanceToDummy={0.8}
          effectiveReach={1.1}
          overlayVisible={false}
          onToggleOverlay={vi.fn()}
          techniques={[]}
          player={trainingPlayer()}
          selectedIndex={0}
          cooldowns={new Map<string, number>()}
          onTechniqueSelect={vi.fn()}
          stanceWheelExpanded={false}
          onToggleStanceWheel={vi.fn()}
          onStanceChange={vi.fn()}
          onMove={vi.fn()}
          onAttack={vi.fn()}
          onBlock={vi.fn()}
          onSwitchSide={vi.fn()}
          onGesture={vi.fn()}
          showFeedback={false}
          feedbackMessage=""
          visibleAnatomyLayers={[]}
          onAnatomyLayerToggle={vi.fn()}
          anatomyOpacity={0.6}
          onAnatomyOpacityChange={vi.fn()}
          onAnatomyShowAll={vi.fn()}
          onAnatomyHideAll={vi.fn()}
          footworkDrillType="circular_left"
          footworkDrillStep={0}
          footworkDrillActive={false}
          onStartFootworkDrill={vi.fn()}
          onStopFootworkDrill={vi.fn()}
          onAdvanceFootworkStep={vi.fn()}
        />,
      );
    });
  });

  describe("Splash screen", () => {
    it("SplashScreen exposes an accessible start control", async () => {
      await expectAccessible(
        <SplashScreen width={1200} height={800} onStart={vi.fn()} />,
      );
    });
  });

  describe("Intro / archetype selection screen", () => {
    const mockArchetypes: ArchetypeCardData[] = [
      {
        archetype: PlayerArchetype.MUSA,
        id: "musa",
        korean: "무사 (Musa)",
        english: "Traditional Warrior",
        description: "Path of the traditional warrior",
        color: KOREAN_COLORS.TRIGRAM_GEON_PRIMARY,
        textureKey: "musa",
        stats: {
          attackPower: 80,
          defense: 70,
          speed: 75,
          technique: 85,
        },
        philosophy: {
          korean: "명예와 정의의 길",
          english: "The way of honor and justice",
        },
        specialAbilities: ["Sword Mastery"],
      },
      {
        archetype: PlayerArchetype.AMSALJA,
        id: "amsalja",
        korean: "암살자 (Amsalja)",
        english: "Shadow Assassin",
        description: "Path of the shadow assassin",
        color: KOREAN_COLORS.TRIGRAM_SON_PRIMARY,
        textureKey: "amsalja",
        stats: {
          attackPower: 75,
          defense: 60,
          speed: 95,
          technique: 90,
        },
        philosophy: {
          korean: "침묵과 정확성의 도",
          english: "The way of silence and precision",
        },
        specialAbilities: ["Shadow Strike"],
      },
    ];

    it("ArchetypeCardGrid exposes an accessible archetype selection region", async () => {
      await expectAccessible(
        <ArchetypeCardGrid
          archetypes={mockArchetypes}
          selectedArchetype={PlayerArchetype.MUSA}
          onArchetypeChange={vi.fn()}
          onPlaySFX={vi.fn()}
          width={900}
          height={600}
          isMobile={false}
        />,
      );
    });

    it("EnhancedArchetypeDisplay exposes an accessible archetype display", async () => {
      await expectAccessible(
        <EnhancedArchetypeDisplay
          archetypes={mockArchetypes}
          selectedIndex={0}
          onArchetypeChange={vi.fn()}
          onPlaySFX={vi.fn()}
          width={900}
          height={600}
          isMobile={false}
        />,
      );
    });
  });
});
