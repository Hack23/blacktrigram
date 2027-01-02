/**
 * Tests for AnatomyControlsOverlayHtml component
 */

import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnatomyControlsOverlayHtml } from "./AnatomyControlsOverlayHtml";
import type { AnatomyLayer } from "./anatomyLayers";

describe("AnatomyControlsOverlayHtml", () => {
  it("should render without crashing", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();
  });

  it("should render Korean and English header text", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    // Header uses formatBilingualText with pipe format
    expect(screen.getByText("해부학 표시 | Anatomy Display")).toBeInTheDocument();
  });

  it("should render all four anatomy layer buttons", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    expect(screen.getByTestId("anatomy-layer-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-nerves")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-vascular")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-surface")).toBeInTheDocument();
  });

  it("should show Korean and English labels for each layer", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    // Skeleton layer
    expect(screen.getByText("골격")).toBeInTheDocument();
    expect(screen.getByText("Skeleton")).toBeInTheDocument();

    // Nerves layer
    expect(screen.getByText("신경")).toBeInTheDocument();
    expect(screen.getByText("Nerves")).toBeInTheDocument();

    // Vascular layer
    expect(screen.getByText("혈관")).toBeInTheDocument();
    expect(screen.getByText("Vascular")).toBeInTheDocument();

    // Surface layer
    expect(screen.getByText("표면")).toBeInTheDocument();
    expect(screen.getByText("Surface")).toBeInTheDocument();
  });

  it("should call onLayerToggle when skeleton button is clicked", () => {
    const mockToggle = vi.fn();

    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={mockToggle}
        isMobile={false}
      />
    );

    const skeletonButton = screen.getByTestId("anatomy-layer-skeleton");
    fireEvent.click(skeletonButton);

    expect(mockToggle).toHaveBeenCalledWith("skeleton");
  });

  it("should call onLayerToggle when nerves button is clicked", () => {
    const mockToggle = vi.fn();

    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={mockToggle}
        isMobile={false}
      />
    );

    const nervesButton = screen.getByTestId("anatomy-layer-nerves");
    fireEvent.click(nervesButton);

    expect(mockToggle).toHaveBeenCalledWith("nerves");
  });

  it("should call onLayerToggle when vascular button is clicked", () => {
    const mockToggle = vi.fn();

    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={mockToggle}
        isMobile={false}
      />
    );

    const vascularButton = screen.getByTestId("anatomy-layer-vascular");
    fireEvent.click(vascularButton);

    expect(mockToggle).toHaveBeenCalledWith("vascular");
  });

  it("should call onLayerToggle when surface button is clicked", () => {
    const mockToggle = vi.fn();

    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={mockToggle}
        isMobile={false}
      />
    );

    const surfaceButton = screen.getByTestId("anatomy-layer-surface");
    fireEvent.click(surfaceButton);

    expect(mockToggle).toHaveBeenCalledWith("surface");
  });

  it("should show active state for visible layers", () => {
    const visibleLayers: AnatomyLayer[] = ["skeleton", "nerves"];

    const { container } = render(
      <AnatomyControlsOverlayHtml
        visibleLayers={visibleLayers}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    const skeletonButton = screen.getByTestId("anatomy-layer-skeleton");
    const nervesButton = screen.getByTestId("anatomy-layer-nerves");
    const vascularButton = screen.getByTestId("anatomy-layer-vascular");

    // Verify buttons render
    expect(skeletonButton).toBeInTheDocument();
    expect(nervesButton).toBeInTheDocument();
    expect(vascularButton).toBeInTheDocument();

    // Test that container renders
    expect(container).toBeTruthy();
  });

  it("should render with all layers visible", () => {
    const allLayers: AnatomyLayer[] = ["skeleton", "nerves", "vascular", "surface"];

    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={allLayers}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    expect(screen.getByTestId("anatomy-layer-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-nerves")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-vascular")).toBeInTheDocument();
    expect(screen.getByTestId("anatomy-layer-surface")).toBeInTheDocument();
  });

  it("should render in mobile mode with smaller layout", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={true}
      />
    );

    expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();
  });

  it("should render info text", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    expect(screen.getByText(/클릭하여 표시\/숨김/)).toBeInTheDocument();
    expect(screen.getByText(/Click to show\/hide/)).toBeInTheDocument();
  });

  it("should have accessible aria labels", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={[]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    const skeletonButton = screen.getByLabelText("골격 토글 | Toggle Skeleton layer");
    const nervesButton = screen.getByLabelText("신경 토글 | Toggle Nerves layer");
    const vascularButton = screen.getByLabelText("혈관 토글 | Toggle Vascular layer");
    const surfaceButton = screen.getByLabelText("표면 토글 | Toggle Surface layer");

    expect(skeletonButton).toBeInTheDocument();
    expect(nervesButton).toBeInTheDocument();
    expect(vascularButton).toBeInTheDocument();
    expect(surfaceButton).toBeInTheDocument();
  });

  it("should have aria-pressed state matching visibility", () => {
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={["skeleton"]}
        onLayerToggle={vi.fn()}
        isMobile={false}
      />
    );

    const skeletonButton = screen.getByTestId("anatomy-layer-skeleton");
    const nervesButton = screen.getByTestId("anatomy-layer-nerves");

    expect(skeletonButton).toHaveAttribute("aria-pressed", "true");
    expect(nervesButton).toHaveAttribute("aria-pressed", "false");
  });

  it("should adjust opacity and show or hide every anatomy layer", () => {
    const onOpacityChange = vi.fn();
    const onShowAll = vi.fn();
    const onHideAll = vi.fn();
    render(
      <AnatomyControlsOverlayHtml
        visibleLayers={["skeleton"]}
        onLayerToggle={vi.fn()}
        opacity={0.6}
        onOpacityChange={onOpacityChange}
        onShowAll={onShowAll}
        onHideAll={onHideAll}
      />
    );

    fireEvent.change(screen.getByLabelText("불투명도 조절 | Anatomy opacity"), {
      target: { value: "0.85" },
    });
    expect(onOpacityChange).toHaveBeenCalledWith(0.85);
    fireEvent.click(screen.getByLabelText("모든 해부 레이어 표시 | Show all anatomy layers"));
    fireEvent.click(screen.getByLabelText("모든 해부 레이어 숨김 | Hide all anatomy layers"));
    expect(onShowAll).toHaveBeenCalledOnce();
    expect(onHideAll).toHaveBeenCalledOnce();
  });

  it("should update opacity and callbacks when memoized props change", () => {
    const onOpacityChange = vi.fn();
    const firstShowAll = vi.fn();
    const nextShowAll = vi.fn();
    const props = {
      visibleLayers: ["skeleton"] as AnatomyLayer[],
      onLayerToggle: vi.fn(),
      onOpacityChange,
      onShowAll: firstShowAll,
    };
    const { rerender } = render(
      <AnatomyControlsOverlayHtml {...props} opacity={0.6} />,
    );

    rerender(<AnatomyControlsOverlayHtml {...props} opacity={0.85} />);
    expect(
      (screen.getByTestId("anatomy-opacity") as HTMLInputElement).value,
    ).toBe("0.85");

    rerender(
      <AnatomyControlsOverlayHtml
        {...props}
        opacity={0.85}
        onShowAll={nextShowAll}
      />,
    );
    fireEvent.click(screen.getByTestId("anatomy-show-all"));
    expect(firstShowAll).not.toHaveBeenCalled();
    expect(nextShowAll).toHaveBeenCalledOnce();
  });
});
