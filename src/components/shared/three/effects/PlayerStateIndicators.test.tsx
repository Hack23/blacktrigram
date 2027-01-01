/**
 * PlayerStateIndicators component tests.
 *
 * The whole overlay is plain DOM inside a drei `Html`, so mocking `Html` to a
 * div lets the bars, colours and thresholds be asserted for real instead of
 * only checking that the props object exists.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PlayerStateIndicatorsProps } from "../../../../types/player-visual";
import { PlayerStateIndicators } from "./PlayerStateIndicators";

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div data-testid="html">{children}</div>,
}));

const base: PlayerStateIndicatorsProps = {
  health: 80,
  maxHealth: 100,
  stamina: 60,
  ki: 40,
  balance: "READY",
  consciousness: 100,
  isMobile: false,
};

function renderIndicators(overrides: Partial<PlayerStateIndicatorsProps> = {}) {
  return render(<PlayerStateIndicators {...base} {...overrides} />);
}

/** Width of the fill bar inside the named track. */
function fillWidth(testId: string): string {
  const track = screen.getByTestId(testId);
  const fill = track.firstElementChild as HTMLElement;
  return fill.style.width;
}

describe("PlayerStateIndicators", () => {
  it("renders every always-on bar and the balance state", () => {
    renderIndicators();
    expect(screen.getByTestId("player-state-indicators")).toBeTruthy();
    expect(fillWidth("health-bar")).toBe("80%");
    expect(fillWidth("stamina-bar")).toBe("60%");
    expect(fillWidth("ki-bar")).toBe("40%");
    // Full health, stamina and ki read as their titles too.
    expect(screen.getByTestId("health-bar").getAttribute("title")).toBe("Health: 80/100");
    expect(screen.getByTestId("stamina-bar").getAttribute("title")).toBe("Stamina: 60%");
    expect(screen.getByTestId("ki-bar").getAttribute("title")).toBe("Ki: 40%");
    expect(screen.getByTestId("balance-indicator").textContent).toBe("준비완료");
  });

  it("clamps a stat that overflows its scale instead of drawing past the bar", () => {
    renderIndicators({ health: 160, maxHealth: 100, stamina: 140, ki: -20, consciousness: 130 });
    expect(fillWidth("health-bar")).toBe("100%");
    expect(fillWidth("stamina-bar")).toBe("100%");
    expect(fillWidth("ki-bar")).toBe("0%");
    // A consciousness above 100% is healthy, so its bar stays hidden.
    expect(screen.queryByTestId("consciousness-bar")).toBeNull();
  });

  it("colours the health bar by how much health is left", () => {
    const { unmount } = renderIndicators({ health: 90 });
    expect((screen.getByTestId("health-bar").firstElementChild as HTMLElement).style.background).toBe("rgb(0, 255, 0)");
    unmount();
    const mid = renderIndicators({ health: 30 });
    expect((screen.getByTestId("health-bar").firstElementChild as HTMLElement).style.background).toBe("rgb(255, 255, 0)");
    mid.unmount();
    renderIndicators({ health: 10 });
    expect((screen.getByTestId("health-bar").firstElementChild as HTMLElement).style.background).toBe("rgb(255, 0, 0)");
  });

  it("glows the ki bar only when ki is nearly full", () => {
    const { unmount } = renderIndicators({ ki: 90 });
    expect((screen.getByTestId("ki-bar").firstElementChild as HTMLElement).style.boxShadow).toContain("0px 0px 6px");
    unmount();
    renderIndicators({ ki: 40 });
    expect((screen.getByTestId("ki-bar").firstElementChild as HTMLElement).style.boxShadow).toBe("none");
  });

  it("shows a Korean balance word in the colour of that state", () => {
    const states = [
      ["READY", "준비완료", "rgb(0, 204, 68)"],
      ["SHAKEN", "동요상태", "rgb(255, 204, 0)"],
      ["VULNERABLE", "취약상태", "rgb(255, 136, 0)"],
      ["HELPLESS", "무력상태", "rgb(204, 0, 0)"],
    ] as const;
    for (const [balance, text, color] of states) {
      const { unmount } = renderIndicators({ balance });
      const indicator = screen.getByTestId("balance-indicator");
      expect(indicator.textContent).toBe(text);
      expect(indicator.style.color).toBe(color);
      expect(indicator.getAttribute("title")).toBe(`Balance: ${balance}`);
      unmount();
    }
  });

  it("only shows the consciousness bar once consciousness drops below full", () => {
    const { unmount } = renderIndicators({ consciousness: 100 });
    expect(screen.queryByTestId("consciousness-bar")).toBeNull();
    unmount();
    renderIndicators({ consciousness: 45 });
    expect(fillWidth("consciousness-bar")).toBe("45%");
  });

  it("only shows the pain and blood-loss readouts past their thresholds", () => {
    const { unmount } = renderIndicators({ pain: 20, bloodLoss: 10 });
    expect(screen.queryByTestId("pain-indicator")).toBeNull();
    expect(screen.queryByTestId("bloodloss-indicator")).toBeNull();
    unmount();
    renderIndicators({ pain: 21.4, bloodLoss: 10.6 });
    expect(screen.getByTestId("pain-indicator").textContent).toBe("통증 21%");
    expect(screen.getByTestId("bloodloss-indicator").textContent).toBe("출혈 11%");
    expect(screen.getByTestId("pain-indicator").getAttribute("title")).toBe("Pain: 21.4%");
  });

  it("shrinks its bars and text on mobile", () => {
    // Full ki keeps the glow on, which is also the mobile-sized glow.
    const { container } = renderIndicators({ isMobile: true, ki: 92 });
    const overlay = screen.getByTestId("player-state-indicators");
    expect(overlay.style.minWidth).toBe("60px");
    expect(overlay.style.gap).toBe("2px");
    expect((screen.getByTestId("health-bar") as HTMLElement).style.height).toBe("4px");
    expect((screen.getByTestId("stamina-bar") as HTMLElement).style.height).toBe("3px");
    expect((screen.getByTestId("balance-indicator") as HTMLElement).style.fontSize).toBe("8px");
    expect((screen.getByTestId("ki-bar").firstElementChild as HTMLElement).style.boxShadow).toContain("0px 0px 4px");
    // The Html wrapper is positioned at head height, framed for the phone camera.
    expect(container.querySelector("[data-testid='html']")).toBeTruthy();
  });

  it("uses the desktop sizing when not on mobile", () => {
    renderIndicators({ isMobile: false });
    const overlay = screen.getByTestId("player-state-indicators");
    expect(overlay.style.minWidth).toBe("80px");
    expect(overlay.style.gap).toBe("4px");
    expect((screen.getByTestId("health-bar") as HTMLElement).style.height).toBe("6px");
    expect((screen.getByTestId("balance-indicator") as HTMLElement).style.fontSize).toBe("10px");
  });
});
