import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConsciousnessBlur } from "./ConsciousnessBlur";

function blurAt(consciousness: number, isMobile = false): number {
  const { unmount } = render(<ConsciousnessBlur consciousness={consciousness} isMobile={isMobile} />);
  const filter = screen.queryByTestId("consciousness-blur")?.style.backdropFilter;
  unmount();
  return Number(filter?.match(/blur\((\d+)px\)/)?.[1] ?? 0);
}

describe("ConsciousnessBlur", () => {
  it("renders nothing while the fighter is alert", () => {
    render(<ConsciousnessBlur consciousness={91} isMobile={false} />);
    expect(screen.queryByTestId("consciousness-blur")).not.toBeInTheDocument();
  });

  it.each([[90, 1], [50, 6], [0, 12], [-10, 12]])("at consciousness %i blurs by %i px", (consciousness, pixels) => {
    expect(blurAt(consciousness)).toBe(pixels);
  });

  it("is weaker on mobile", () => {
    expect(blurAt(0, true)).toBe(8);
  });

  it("stays behind the HUD and is hidden from assistive technology", () => {
    render(<ConsciousnessBlur consciousness={20} isMobile={false} />);
    const blur = screen.getByTestId("consciousness-blur");
    expect(Number(blur.style.zIndex)).toBeLessThan(0);
    expect(blur).toHaveAttribute("aria-hidden", "true");
    expect(blur.style.pointerEvents).toBe("none");
  });
});
