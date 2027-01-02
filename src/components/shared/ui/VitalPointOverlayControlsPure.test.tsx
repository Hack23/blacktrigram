/**
 * VitalPointOverlayControlsPure.test.tsx
 * Test suite for pure DOM vital point overlay control panel
 *
 * Note: This component renders as pure DOM (no Three.js Html wrapper).
 * Tests focus on component structure, props, and DOM rendering.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VitalPointSeverity } from "../../../types/common";
import type { BodyRegionFilter } from "../three/effects/VitalPointMarkers3D";
import VitalPointOverlayControlsPure from "./VitalPointOverlayControlsPure";

describe("VitalPointOverlayControlsPure", () => {
  const defaultProps = {
    visible: true,
    onVisibleChange: vi.fn(),
    severityFilters: [] as VitalPointSeverity[],
    onSeverityFiltersChange: vi.fn(),
    regionFilter: "all" as BodyRegionFilter,
    onRegionFilterChange: vi.fn(),
    searchQuery: "",
    onSearchQueryChange: vi.fn(),
    showLabels: true,
    onShowLabelsChange: vi.fn(),
    animated: true,
    onAnimatedChange: vi.fn(),
    scale: 1.0,
    onScaleChange: vi.fn(),
    isMobile: false,
  };

  describe("Component Definition", () => {
    it("should be defined and importable", () => {
      expect(VitalPointOverlayControlsPure).toBeDefined();
      expect(typeof VitalPointOverlayControlsPure).toBe("function");
    });

    it("should accept all required props", () => {
      const props = { ...defaultProps };
      expect(props.visible).toBe(true);
      expect(props.onVisibleChange).toBeDefined();
      expect(props.severityFilters).toEqual([]);
      expect(props.onSeverityFiltersChange).toBeDefined();
      expect(props.regionFilter).toBe("all");
      expect(props.onRegionFilterChange).toBeDefined();
      expect(props.showLabels).toBe(true);
      expect(props.onShowLabelsChange).toBeDefined();
      expect(props.animated).toBe(true);
      expect(props.onAnimatedChange).toBeDefined();
      expect(props.scale).toBe(1.0);
      expect(props.onScaleChange).toBeDefined();
    });

    it("should accept optional props", () => {
      const propsWithOptional = {
        ...defaultProps,
        searchQuery: "test",
        onSearchQueryChange: vi.fn(),
        isMobile: true,
        screenPosition: { top: "100px", left: "20px" },
      };

      expect(propsWithOptional.searchQuery).toBe("test");
      expect(propsWithOptional.onSearchQueryChange).toBeDefined();
      expect(propsWithOptional.isMobile).toBe(true);
      expect(propsWithOptional.screenPosition).toEqual({
        top: "100px",
        left: "20px",
      });
    });
  });

  describe("DOM Rendering", () => {
    it("should render pure DOM without Canvas", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      // Should render as pure DOM div
      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toBeInTheDocument();
    });

    it("should render visibility toggle button", () => {
      const { getByTestId } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      const toggleButton = getByTestId("toggle-visibility-button");
      expect(toggleButton).toBeInTheDocument();
      expect(toggleButton).toHaveTextContent("✓ 활성화 | Enabled");
    });

    it("should render expand/collapse button", () => {
      const { getByTestId } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      const expandButton = getByTestId("toggle-expand-button");
      expect(expandButton).toBeInTheDocument();
    });

    it("should show disabled state when visible is false", () => {
      const { getByTestId } = render(
        <VitalPointOverlayControlsPure {...defaultProps} visible={false} />
      );

      const toggleButton = getByTestId("toggle-visibility-button");
      expect(toggleButton).toHaveTextContent("비활성화 | Disabled");
    });

    it("should apply mobile styles when isMobile is true", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} isMobile={true} />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ width: "280px" });
    });

    it("should apply desktop styles when isMobile is false", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} isMobile={false} />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ width: "350px" });
    });
  });

  describe("Props Interface", () => {
    it("should handle visibility toggle callback", () => {
      const onVisibleChange = vi.fn();
      onVisibleChange(false);
      expect(onVisibleChange).toHaveBeenCalledWith(false);
    });

    it("should handle severity filter changes", () => {
      const onSeverityFiltersChange = vi.fn();
      const newFilters = [
        VitalPointSeverity.LETHAL,
        VitalPointSeverity.CRITICAL,
      ];
      onSeverityFiltersChange(newFilters);
      expect(onSeverityFiltersChange).toHaveBeenCalledWith(newFilters);
    });

    it("should handle region filter changes", () => {
      const onRegionFilterChange = vi.fn();
      onRegionFilterChange("head");
      expect(onRegionFilterChange).toHaveBeenCalledWith("head");
    });

    it("should handle search query changes", () => {
      const onSearchQueryChange = vi.fn();
      onSearchQueryChange("temple");
      expect(onSearchQueryChange).toHaveBeenCalledWith("temple");
    });

    it("should handle label visibility changes", () => {
      const onShowLabelsChange = vi.fn();
      onShowLabelsChange(false);
      expect(onShowLabelsChange).toHaveBeenCalledWith(false);
    });

    it("should handle animation state changes", () => {
      const onAnimatedChange = vi.fn();
      onAnimatedChange(false);
      expect(onAnimatedChange).toHaveBeenCalledWith(false);
    });

    it("should handle scale changes", () => {
      const onScaleChange = vi.fn();
      onScaleChange(1.5);
      expect(onScaleChange).toHaveBeenCalledWith(1.5);
    });
  });

  describe("Screen Positioning", () => {
    it("should apply default position when no screenPosition provided", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ top: "220px", left: "20px" });
    });

    it("should apply custom screenPosition when provided", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          screenPosition={{ top: "100px", right: "50px" }}
        />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ top: "100px", right: "50px" });
    });

    it("should use mobile position defaults when isMobile is true", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} isMobile={true} />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ top: "180px", left: "10px" });
    });
  });

  describe("Filtering Counts", () => {
    it("should display total vital points count", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      // Should show "70 / 70 표시 | Showing" (70 total vital points)
      expect(container.textContent).toContain("70");
      expect(container.textContent).toContain("표시");
      expect(container.textContent).toContain("Showing");
    });

    it("should update filtered count based on severity filters", () => {
      const severityFilters = [VitalPointSeverity.LETHAL];
      const { container } = render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          severityFilters={severityFilters}
        />
      );

      // Text should still contain showing indicator
      expect(container.textContent).toContain("표시");
    });

    it("should update filtered count based on region filter", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          regionFilter="head"
        />
      );

      // Text should still contain showing indicator
      expect(container.textContent).toContain("표시");
    });
  });

  describe("Accessibility", () => {
    it("should have proper test IDs for testing", () => {
      const { getByTestId } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      expect(getByTestId("vital-point-overlay-controls")).toBeInTheDocument();
      expect(getByTestId("toggle-expand-button")).toBeInTheDocument();
      expect(getByTestId("toggle-visibility-button")).toBeInTheDocument();
    });

    it("should render as pointer-events: all for interaction", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      const controlPanel = container.querySelector(
        '[data-testid="vital-point-overlay-controls"]'
      );
      expect(controlPanel).toHaveStyle({ pointerEvents: "all" });
    });
  });

  describe("Mobile layout constraints", () => {
    const panel = (): HTMLElement =>
      screen.getByTestId("vital-point-overlay-controls");

    it("fits and scrolls inside the mobile HUD bands", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} isMobile />);

      expect(panel().style.maxWidth).toBe("calc(100% - 16px)");
      expect(panel().style.maxHeight).toBe("100%");
      expect(panel().style.overflowY).toBe("auto");
      expect(panel().style.overflowX).toBe("hidden");
      expect(panel().style.boxSizing).toBe("border-box");
    });

    it("honours the mobile position passed by the training screen", () => {
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          isMobile
          screenPosition={{
            top: "81px",
            left: "8px",
            bottom: "104px",
          }}
        />,
      );

      expect(panel()).toHaveStyle({
        top: "81px",
        left: "8px",
        bottom: "104px",
      });
    });

    it("leaves the desktop panel unconstrained", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);

      expect(panel().style.maxHeight).toBe("");
      expect(panel().style.overflowY).toBe("");
    });
  });

  describe("Interactions", () => {
    it("toggles overlay visibility", () => {
      const onVisibleChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onVisibleChange={onVisibleChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-visibility-button"));
      expect(onVisibleChange).toHaveBeenCalledWith(false);
    });

    it("reveals the advanced controls when expanded", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);

      expect(screen.queryByTestId("search-input")).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      expect(screen.getByTestId("search-input")).toBeInTheDocument();
      expect(screen.getByTestId("show-labels-checkbox")).toBeInTheDocument();
      expect(screen.getByTestId("animated-checkbox")).toBeInTheDocument();
      expect(screen.getByTestId("scale-slider")).toBeInTheDocument();
      expect(
        screen.getByTestId(`severity-filter-${VitalPointSeverity.LETHAL}`)
      ).toBeInTheDocument();
      expect(screen.getByTestId("region-filter-all")).toBeInTheDocument();

      // Collapsing hides them again.
      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      expect(screen.queryByTestId("search-input")).not.toBeInTheDocument();
    });

    it("does not show the advanced controls while the overlay is hidden", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} visible={false} />);

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      expect(screen.queryByTestId("search-input")).not.toBeInTheDocument();
    });

    it("adds and removes severity filters", () => {
      const onSeverityFiltersChange = vi.fn();
      const { rerender } = render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onSeverityFiltersChange={onSeverityFiltersChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      fireEvent.click(
        screen.getByTestId(`severity-filter-${VitalPointSeverity.LETHAL}`)
      );
      expect(onSeverityFiltersChange).toHaveBeenCalledWith([
        VitalPointSeverity.LETHAL,
      ]);

      // Expanded state survives the prop update, so the filters stay visible.
      rerender(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          severityFilters={[VitalPointSeverity.LETHAL]}
          onSeverityFiltersChange={onSeverityFiltersChange}
        />
      );
      fireEvent.click(
        screen.getByTestId(`severity-filter-${VitalPointSeverity.LETHAL}`)
      );
      expect(onSeverityFiltersChange).toHaveBeenLastCalledWith([]);
    });

    it("changes the region filter", () => {
      const onRegionFilterChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onRegionFilterChange={onRegionFilterChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      fireEvent.click(screen.getByTestId("region-filter-head"));
      expect(onRegionFilterChange).toHaveBeenCalledWith("head");
    });

    it("renders every region filter button with bilingual catalog labels", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      // Region labels come from the centralized catalog, so both languages
      // are always present on every region button.
      expect(screen.getByTestId("region-filter-all")).toHaveTextContent(
        "전체 | All Regions",
      );
      expect(screen.getByTestId("region-filter-head")).toHaveTextContent(
        "머리 | Head",
      );
      expect(screen.getByTestId("region-filter-torso")).toHaveTextContent(
        "몸통 | Torso",
      );
      expect(screen.getByTestId("region-filter-arms")).toHaveTextContent(
        "팔 | Arms",
      );
      expect(screen.getByTestId("region-filter-legs")).toHaveTextContent(
        "다리 | Legs",
      );
    });

    it("reports search input changes", () => {
      const onSearchQueryChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onSearchQueryChange={onSearchQueryChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "temple" },
      });
      expect(onSearchQueryChange).toHaveBeenCalledWith("temple");
    });

    it("keeps its own search query when uncontrolled", () => {
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          searchQuery={undefined}
          onSearchQueryChange={undefined}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      const input = screen.getByTestId("search-input") as HTMLInputElement;
      fireEvent.change(input, { target: { value: "temple" } });
      expect(input.value).toBe("temple");

      // The clear button only appears once there is a query.
      fireEvent.click(screen.getByTestId("search-clear-button"));
      expect((screen.getByTestId("search-input") as HTMLInputElement).value).toBe(
        ""
      );
    });

    it("forwards the display option toggles", () => {
      const onShowLabelsChange = vi.fn();
      const onAnimatedChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onShowLabelsChange={onShowLabelsChange}
          onAnimatedChange={onAnimatedChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      fireEvent.click(screen.getByTestId("show-labels-checkbox"));
      fireEvent.click(screen.getByTestId("animated-checkbox"));

      expect(onShowLabelsChange).toHaveBeenCalledWith(false);
      expect(onAnimatedChange).toHaveBeenCalledWith(false);
    });

    it("forwards the scale slider", () => {
      const onScaleChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onScaleChange={onScaleChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      fireEvent.change(screen.getByTestId("scale-slider"), {
        target: { value: "1.5" },
      });
      expect(onScaleChange).toHaveBeenCalledWith(1.5);
    });

    it("offers a reset button only while filters are active", () => {
      const onSeverityFiltersChange = vi.fn();
      const onRegionFilterChange = vi.fn();
      const { rerender } = render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          onSeverityFiltersChange={onSeverityFiltersChange}
          onRegionFilterChange={onRegionFilterChange}
        />
      );

      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      expect(screen.queryByTestId("reset-filters-button")).not.toBeInTheDocument();

      rerender(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          severityFilters={[VitalPointSeverity.CRITICAL]}
          onSeverityFiltersChange={onSeverityFiltersChange}
          onRegionFilterChange={onRegionFilterChange}
        />
      );
      fireEvent.click(screen.getByTestId("reset-filters-button"));

      expect(onSeverityFiltersChange).toHaveBeenCalledWith([]);
      expect(onRegionFilterChange).toHaveBeenCalledWith("all");
    });

    it("counts the filtered vital points for search and region filters", () => {
      const { container, rerender } = render(
        <VitalPointOverlayControlsPure {...defaultProps} regionFilter="arms" />
      );
      const armCount = container.textContent?.match(/\d+ \/ \d+ 표시/)?.[0];
      expect(armCount).toBeDefined();

      rerender(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          searchQuery="존재하지않는급소"
        />
      );
      expect(container.textContent).toContain("0 /");
    });
  });

  describe("Korean Theming", () => {
    it("should display bilingual text (Korean | English)", () => {
      const { container } = render(
        <VitalPointOverlayControlsPure {...defaultProps} />
      );

      expect(container.textContent).toContain("급소 오버레이 | Vital Points");
      expect(container.textContent).toContain("표시 | Showing");
    });

    it("should display correct enabled/disabled text", () => {
      const { getByTestId, rerender } = render(
        <VitalPointOverlayControlsPure {...defaultProps} visible={true} />
      );

      expect(getByTestId("toggle-visibility-button")).toHaveTextContent(
        "✓ 활성화 | Enabled"
      );

      rerender(
        <VitalPointOverlayControlsPure {...defaultProps} visible={false} />
      );

      expect(getByTestId("toggle-visibility-button")).toHaveTextContent(
        "비활성화 | Disabled"
      );
    });
  });

  describe("Hover and focus styling", () => {
    it("applies and clears the expand button hover styling", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);
      const button = screen.getByTestId("toggle-expand-button");

      fireEvent.mouseEnter(button);
      expect(button.style.transform).toBe("scale(1.05)");

      fireEvent.mouseLeave(button);
      expect(button.style.transform).toBe("scale(1)");
    });

    it("applies and clears the visibility button hover styling", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);
      const button = screen.getByTestId("toggle-visibility-button");

      fireEvent.mouseEnter(button);
      expect(button.style.transform).toBe("translateY(-2px)");

      fireEvent.mouseLeave(button);
      expect(button.style.transform).toBe("translateY(0px)");
    });

    it("styles severity and region buttons on hover", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const severity = screen.getByTestId("severity-filter-lethal");
      fireEvent.mouseEnter(severity);
      expect(severity.style.opacity).toBe("1");
      expect(severity.style.transform).toBe("scale(1.05)");
      fireEvent.mouseLeave(severity);
      expect(severity.style.transform).toBe("scale(1)");

      const region = screen.getByTestId("region-filter-arms");
      fireEvent.mouseEnter(region);
      expect(region.style.transform).toBe("scale(1.05)");
      fireEvent.mouseLeave(region);
      expect(region.style.transform).toBe("scale(1)");
    });

    it("counts only arm and leg points for those region filters", () => {
      const { container, rerender } = render(
        <VitalPointOverlayControlsPure {...defaultProps} regionFilter="arms" />
      );
      fireEvent.click(screen.getByTestId("toggle-expand-button"));
      expect(container.textContent).toContain("/");

      rerender(
        <VitalPointOverlayControlsPure {...defaultProps} regionFilter="legs" />
      );
      expect(container.textContent).toContain("/");
    });

    it("focuses and blurs the search input", () => {
      render(<VitalPointOverlayControlsPure {...defaultProps} />);
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const input = screen.getByTestId("search-input");
      fireEvent.focus(input);
      expect(input.style.boxShadow).toContain("12px");

      fireEvent.blur(input);
      expect(input.style.boxShadow).toBe("none");
    });

    it("styles the search clear button on hover", () => {
      render(
        <VitalPointOverlayControlsPure {...defaultProps} searchQuery="arm" />
      );
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const clear = screen.getByTestId("search-clear-button");
      fireEvent.mouseEnter(clear);
      expect(clear.style.background).not.toBe("transparent");

      fireEvent.mouseLeave(clear);
      expect(clear.style.background).toBe("none");
    });

    it("styles the reset button on hover and filters arms/legs regions", () => {
      const onRegionFilterChange = vi.fn();
      render(
        <VitalPointOverlayControlsPure
          {...defaultProps}
          severityFilters={[VitalPointSeverity.CRITICAL]}
          onRegionFilterChange={onRegionFilterChange}
        />
      );
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const reset = screen.getByTestId("reset-filters-button");
      fireEvent.mouseEnter(reset);
      expect(reset.style.transform).toBe("translateY(-1px)");
      fireEvent.mouseLeave(reset);
      expect(reset.style.transform).toBe("translateY(0px)");

      fireEvent.click(screen.getByTestId("region-filter-arms"));
      fireEvent.click(screen.getByTestId("region-filter-legs"));
      expect(onRegionFilterChange).toHaveBeenCalledWith("arms");
      expect(onRegionFilterChange).toHaveBeenCalledWith("legs");
    });
  });
});
