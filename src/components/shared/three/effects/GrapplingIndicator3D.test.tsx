/**
 * Tests for GrapplingIndicator3D component
 */

import { act, render, screen } from "@testing-library/react";
import { Canvas } from "@react-three/fiber";
import { describe, expect, it, vi } from "vitest";
import {
  GrapplingIndicator3D,
  GripStrengthMeter,
  computeGripPercentage,
  getGrappleParticleCount,
  getGrappleStateColor,
  getGrappleStateText,
} from "./GrapplingIndicator3D";
import type { GrappleControl } from "../../../../types/common";
import { GrappleState, GrappleTarget } from "../../../../types/common";
import { KOREAN_COLORS } from "../../../../types/constants";
import {
  resetFrameCallbacks,
  runFrames,
} from "../../../../test/r3fTestHarness";
import React from "react";

/**
 * Helper to render Three.js components in tests
 */
function renderInCanvas(ui: React.ReactElement) {
  return render(
    <Canvas>
      {ui}
    </Canvas>
  );
}

// Shared R3F harness: a real <Canvas> never reconciles children in jsdom,
// so the indicator/particle bodies previously never executed. The harness
// Canvas is a plain div and drei's Html passes children through, which also
// makes the grip meter assertable via screen queries.
vi.mock("@react-three/fiber", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.fiberMock;
});
vi.mock("@react-three/drei", async () => {
  const h = await import("../../../../test/r3fTestHarness");
  return h.dreiMock;
});

describe("GrapplingIndicator3D", () => {
  const mockCharacterPosition = { x: 0, y: 0, z: 0 };

  const mockGrappleControl: GrappleControl = {
    state: GrappleState.CONTROLLING,
    target: GrappleTarget.ARM,
    controllerId: "player1",
    targetId: "player2",
    gripStrength: 80,
    duration: 1500,
    startTime: Date.now() - 1500,
    canEscape: true,
    staminaCostPerSecond: 5,
  };

  describe("Rendering", () => {
    it("should render nothing when grappleControl is undefined", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={undefined}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      // Should render canvas but no grappling indicator
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render grappling control component structure", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={mockGrappleControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      // Should render canvas with grappling indicator
      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Props Validation", () => {
    it("should accept all required props", () => {
      expect(() => {
        renderInCanvas(
          <GrapplingIndicator3D
            grappleControl={mockGrappleControl}
            characterPosition={mockCharacterPosition}
            isController={true}
          />
        );
      }).not.toThrow();
    });

    it("should accept optional isMobile prop", () => {
      expect(() => {
        renderInCanvas(
          <GrapplingIndicator3D
            grappleControl={mockGrappleControl}
            characterPosition={mockCharacterPosition}
            isController={true}
            isMobile={true}
          />
        );
      }).not.toThrow();
    });

    it("should accept custom data-testid", () => {
      expect(() => {
        renderInCanvas(
          <GrapplingIndicator3D
            grappleControl={mockGrappleControl}
            characterPosition={mockCharacterPosition}
            isController={true}
            data-testid="custom-grapple-indicator"
          />
        );
      }).not.toThrow();
    });

    it("should handle different character positions", () => {
      const position = { x: 5, y: 2, z: -3 };

      expect(() => {
        renderInCanvas(
          <GrapplingIndicator3D
            grappleControl={mockGrappleControl}
            characterPosition={position}
            isController={true}
          />
        );
      }).not.toThrow();
    });
  });

  describe("State-based Rendering", () => {
    it("should handle GRABBING state", () => {
      const grabbingControl: GrappleControl = {
        ...mockGrappleControl,
        state: GrappleState.GRABBING,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={grabbingControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle CONTROLLING state", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={mockGrappleControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle ESCAPING state", () => {
      const escapingControl: GrappleControl = {
        ...mockGrappleControl,
        state: GrappleState.ESCAPING,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={escapingControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle ESCAPING state with visual feedback", () => {
      const escapingControl2: GrappleControl = {
        ...mockGrappleControl,
        state: GrappleState.ESCAPING,
        gripStrength: 45, // Different grip for variety
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={escapingControl2}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Controller vs Defender Perspective", () => {
    it("should render from controller perspective", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={mockGrappleControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should render from defender perspective", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={mockGrappleControl}
          characterPosition={mockCharacterPosition}
          isController={false}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Grip Strength Values", () => {
    it("should handle low grip strength", () => {
      const lowGripControl: GrappleControl = {
        ...mockGrappleControl,
        gripStrength: 20,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={lowGripControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle max grip strength", () => {
      const maxGripControl: GrappleControl = {
        ...mockGrappleControl,
        gripStrength: 100,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={maxGripControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });

  describe("Target Types", () => {
    it("should handle ARM target", () => {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={mockGrappleControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle NECK target", () => {
      const neckControl: GrappleControl = {
        ...mockGrappleControl,
        target: GrappleTarget.NECK,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={neckControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });

    it("should handle BOTH_ARMS target", () => {
      const bothArmsControl: GrappleControl = {
        ...mockGrappleControl,
        target: GrappleTarget.BOTH_ARMS,
      };

      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={bothArmsControl}
          characterPosition={mockCharacterPosition}
          isController={true}
        />
      );

      expect(container.querySelector('[data-testid="three-canvas"]')).toBeInTheDocument();
    });
  });
});

describe("GripStrengthMeter escape hint", () => {
  const baseProps = {
    gripStrength: 60,
    maxGripStrength: 100,
    stateText: { korean: "잡기 중", english: "Grappling" },
    color: 0xff0000,
  };

  it("shows the escape hint when the grappled player can escape", () => {
    render(
      <GripStrengthMeter
        {...baseProps}
        escapeHint="방어 키 연타로 탈출! · Mash BLOCK to escape!"
      />,
    );

    expect(screen.getByTestId("grapple-escape-hint")).toBeInTheDocument();
    expect(screen.getByTestId("grapple-escape-hint").textContent).toContain(
      "Mash BLOCK to escape!",
    );
  });

  it("hides the escape hint when none is provided (controller / cannot escape)", () => {
    render(<GripStrengthMeter {...baseProps} />);

    expect(screen.queryByTestId("grapple-escape-hint")).not.toBeInTheDocument();
    // The meter itself still renders its state text.
    expect(screen.getByTestId("grip-strength-meter")).toBeInTheDocument();
  });
});


describe("grapple state presentation helpers", () => {
  it("returns bilingual text for every state from both perspectives", () => {
    expect(getGrappleStateText(GrappleState.CONTROLLING, true)).toEqual({
      korean: "잡기 유지",
      english: "Controlling",
    });
    expect(getGrappleStateText(GrappleState.ESCAPING, false)).toEqual({
      korean: "탈출 중",
      english: "Escaping",
    });
    expect(getGrappleStateText(GrappleState.THROWING, false).english).toBe("Being Thrown");
    expect(getGrappleStateText(GrappleState.LOCKING, true).korean).toBe("관절기");
  });

  it("falls back to the none presentation for unknown states instead of undefined", () => {
    const unknown = "bogus_state" as GrappleState;
    expect(getGrappleStateText(unknown, true)).toEqual({ korean: "없음", english: "None" });
    expect(getGrappleStateText(unknown, false)).toEqual({ korean: "없음", english: "None" });
    expect(getGrappleStateColor(unknown, true)).toBe(KOREAN_COLORS.UI_GRAY);
    expect(getGrappleStateColor(unknown, false)).toBe(KOREAN_COLORS.UI_GRAY);
  });

  it("maps colors per state and perspective", () => {
    expect(getGrappleStateColor(GrappleState.CONTROLLING, true)).toBe(KOREAN_COLORS.ACCENT_GOLD);
    expect(getGrappleStateColor(GrappleState.CONTROLLING, false)).toBe(KOREAN_COLORS.NEGATIVE_RED);
    expect(getGrappleStateColor(GrappleState.ESCAPING, false)).toBe(KOREAN_COLORS.ACCENT_GREEN);
  });

  it("counts particles per state, reduced on mobile, zero for unknown states", () => {
    expect(getGrappleParticleCount(GrappleState.ESCAPING)).toBe(50);
    expect(getGrappleParticleCount(GrappleState.ESCAPING, true)).toBe(30);
    expect(getGrappleParticleCount(GrappleState.NONE)).toBe(0);
    expect(getGrappleParticleCount("bogus" as GrappleState)).toBe(0);
    expect(getGrappleParticleCount("bogus" as GrappleState, true)).toBe(0);
  });
});

describe("computeGripPercentage", () => {
  it("computes the plain ratio inside [0, 100]", () => {
    expect(computeGripPercentage(50, 100)).toBe(50);
    expect(computeGripPercentage(0, 100)).toBe(0);
    expect(computeGripPercentage(100, 100)).toBe(100);
  });

  it("clamps over-full and negative grips", () => {
    expect(computeGripPercentage(150, 100)).toBe(100);
    expect(computeGripPercentage(-10, 100)).toBe(0);
  });

  it("returns 0 for unusable maxima or grips instead of Infinity/NaN%", () => {
    expect(computeGripPercentage(50, 0)).toBe(0);
    expect(computeGripPercentage(50, -100)).toBe(0);
    expect(computeGripPercentage(NaN, 100)).toBe(0);
    expect(computeGripPercentage(50, NaN)).toBe(0);
    expect(computeGripPercentage(Infinity, 100)).toBe(0);
  });
});

describe("GripStrengthMeter rendering guards", () => {
  it("clamps the bar width at 100% when grip exceeds the maximum", () => {
    render(
      <GripStrengthMeter
        gripStrength={150}
        maxGripStrength={100}
        stateText={{ korean: "잡기 유지", english: "Controlling" }}
        color={KOREAN_COLORS.ACCENT_GOLD}
      />,
    );
    expect(screen.getByTestId("grip-bar-fill").style.width).toBe("100%");
  });

  it("renders a 0% bar (not NaN%) when the maximum is zero", () => {
    render(
      <GripStrengthMeter
        gripStrength={50}
        maxGripStrength={0}
        stateText={{ korean: "없음", english: "None" }}
        color={0}
      />,
    );
    expect(screen.getByTestId("grip-bar-fill").style.width).toBe("0%");
  });
});

describe("GrapplingIndicator3D exhaustive state tables", () => {
  const controllerText: Record<string, { korean: string; english: string }> = {
    [GrappleState.NONE]: { korean: "없음", english: "None" },
    [GrappleState.GRABBING]: { korean: "잡기 중", english: "Grabbing" },
    [GrappleState.CONTROLLING]: { korean: "잡기 유지", english: "Controlling" },
    [GrappleState.ESCAPING]: { korean: "제어 상실", english: "Losing Control" },
    [GrappleState.THROWING]: { korean: "던지기", english: "Throwing" },
    [GrappleState.LOCKING]: { korean: "관절기", english: "Joint Lock" },
  };
  const controlledText: Record<string, { korean: string; english: string }> = {
    [GrappleState.NONE]: { korean: "없음", english: "None" },
    [GrappleState.GRABBING]: { korean: "잡힘", english: "Grabbed" },
    [GrappleState.CONTROLLING]: { korean: "잡힘 상태", english: "Grappled" },
    [GrappleState.ESCAPING]: { korean: "탈출 중", english: "Escaping" },
    [GrappleState.THROWING]: { korean: "던져짐", english: "Being Thrown" },
    [GrappleState.LOCKING]: { korean: "관절기당함", english: "Locked" },
  };
  const controllerColors: Record<string, number> = {
    [GrappleState.NONE]: KOREAN_COLORS.UI_GRAY,
    [GrappleState.GRABBING]: KOREAN_COLORS.ACCENT_CYAN,
    [GrappleState.CONTROLLING]: KOREAN_COLORS.ACCENT_GOLD,
    [GrappleState.ESCAPING]: KOREAN_COLORS.WARNING_ORANGE,
    [GrappleState.THROWING]: KOREAN_COLORS.ACCENT_PURPLE,
    [GrappleState.LOCKING]: KOREAN_COLORS.CRITICAL_HIT,
  };
  const controlledColors: Record<string, number> = {
    [GrappleState.NONE]: KOREAN_COLORS.UI_GRAY,
    [GrappleState.GRABBING]: KOREAN_COLORS.WARNING_ORANGE,
    [GrappleState.CONTROLLING]: KOREAN_COLORS.NEGATIVE_RED,
    [GrappleState.ESCAPING]: KOREAN_COLORS.ACCENT_GREEN,
    [GrappleState.THROWING]: KOREAN_COLORS.WARNING_YELLOW,
    [GrappleState.LOCKING]: KOREAN_COLORS.NEGATIVE_RED,
  };

  it.each(Object.entries(controllerText))(
    "controller text for %s",
    (state, expected) => {
      expect(getGrappleStateText(state as GrappleState, true)).toEqual(expected);
    },
  );
  it.each(Object.entries(controlledText))(
    "controlled text for %s",
    (state, expected) => {
      expect(getGrappleStateText(state as GrappleState, false)).toEqual(expected);
    },
  );
  it.each(Object.entries(controllerColors))(
    "controller color for %s",
    (state, expected) => {
      expect(getGrappleStateColor(state as GrappleState, true)).toBe(expected);
    },
  );
  it.each(Object.entries(controlledColors))(
    "controlled color for %s",
    (state, expected) => {
      expect(getGrappleStateColor(state as GrappleState, false)).toBe(expected);
    },
  );

  it("defaults unknown states to None text and gray for both roles", () => {
    const bogus = "bogus_state" as GrappleState;
    expect(getGrappleStateText(bogus, true)).toEqual({ korean: "없음", english: "None" });
    expect(getGrappleStateText(bogus, false)).toEqual({ korean: "없음", english: "None" });
    expect(getGrappleStateColor(bogus, true)).toBe(KOREAN_COLORS.UI_GRAY);
    expect(getGrappleStateColor(bogus, false)).toBe(KOREAN_COLORS.UI_GRAY);
  });
});

describe("GrapplingIndicator3D struggle particles and hints", () => {
  const baseControl: GrappleControl = {
    state: GrappleState.GRABBING,
    target: GrappleTarget.ARM,
    controllerId: "player1",
    targetId: "player2",
    gripStrength: 50,
    duration: 1500,
    startTime: 0,
    canEscape: true,
    staminaCostPerSecond: 5,
  };

  it("renders no particles in the NONE state but keeps the meter", () => {
    resetFrameCallbacks();
    try {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={{ ...baseControl, state: GrappleState.NONE }}
          characterPosition={{ x: 0, y: 0, z: 0 }}
          isController={true}
        />,
      );
      expect(container.querySelector("points")).toBeNull();
      expect(screen.getByTestId("grip-strength-meter")).toBeInTheDocument();
      expect(screen.getByText("None")).toBeInTheDocument();
    } finally {
      resetFrameCallbacks();
    }
  });

  it("advances particles, respawns fallen ones, and flags the buffer dirty", () => {
    resetFrameCallbacks();
    try {
      const { container } = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={baseControl}
          characterPosition={{ x: 0, y: 0, z: 0 }}
          isController={true}
        />,
      );
      const pointsEl = container.querySelector("points") as unknown as {
        geometry?: {
          attributes?: {
            position?: { array: Float32Array; needsUpdate: boolean };
          };
        };
      } | null;
      expect(pointsEl).not.toBeNull();
      if (!pointsEl) return;

      // GRABBING spawns 20 particles; oversize the stub buffer to be safe.
      const array = new Float32Array(300);
      for (let i = 0; i < array.length; i += 3) array[i + 1] = 0.1; // below respawn line
      const attr = { array, needsUpdate: false };
      pointsEl.geometry = { attributes: { position: attr } };

      act(() => runFrames(0.016, 1));

      expect(attr.needsUpdate).toBe(true);
      // Respawned particles land around chest height (1.2 +- radius).
      expect(array[1]).toBeGreaterThan(0.5);
    } finally {
      resetFrameCallbacks();
    }
  });

  it("shows the escape hint only to the controlled player who can escape", () => {
    resetFrameCallbacks();
    try {
      const controlled = renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={baseControl}
          characterPosition={{ x: 0, y: 0, z: 0 }}
          isController={false}
        />,
      );
      expect(screen.getByTestId("grapple-escape-hint")).toBeInTheDocument();
      controlled.unmount();

      renderInCanvas(
        <GrapplingIndicator3D
          grappleControl={baseControl}
          characterPosition={{ x: 0, y: 0, z: 0 }}
          isController={true}
        />,
      );
      expect(screen.queryByTestId("grapple-escape-hint")).toBeNull();
    } finally {
      resetFrameCallbacks();
    }
  });
});
