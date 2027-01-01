import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArenaPostProcessing } from "./ArenaPostProcessing";

const motion = vi.hoisted(() => ({ reduced: false }));

vi.mock("../../../../hooks/usePrefersReducedMotion", () => ({
  usePrefersReducedMotion: () => motion.reduced,
}));

vi.mock("@react-three/postprocessing", () => ({
  EffectComposer: ({ children }: { readonly children?: ReactNode }) => (
    <div data-testid="composer">{children}</div>
  ),
  Bloom: () => <div data-testid="bloom" />,
  ChromaticAberration: () => <div data-testid="chromatic-aberration" />,
  Noise: () => <div data-testid="noise" />,
  Vignette: () => <div data-testid="vignette" />,
}));

describe("ArenaPostProcessing", () => {
  beforeEach(() => { motion.reduced = false; });

  it("combines bloom, subtle chromatic aberration, grain and vignette", () => {
    render(<ArenaPostProcessing />);
    expect(screen.getByTestId("composer")).toBeTruthy();
    expect(screen.getByTestId("bloom")).toBeTruthy();
    expect(screen.getByTestId("chromatic-aberration")).toBeTruthy();
    expect(screen.getByTestId("noise")).toBeTruthy();
    expect(screen.getByTestId("vignette")).toBeTruthy();
  });

  it("keeps static finishing effects but removes animated grain", () => {
    motion.reduced = true;
    render(<ArenaPostProcessing />);
    expect(screen.queryByTestId("noise")).toBeNull();
    expect(screen.getByTestId("bloom")).toBeTruthy();
    expect(screen.getByTestId("chromatic-aberration")).toBeTruthy();
    expect(screen.getByTestId("vignette")).toBeTruthy();
  });
});
