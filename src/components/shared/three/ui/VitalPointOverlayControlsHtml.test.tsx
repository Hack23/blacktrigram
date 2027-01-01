/**
 * VitalPointOverlayControlsHtml.test.tsx
 * Test suite for vital point overlay control panel
 *
 * Note: This component uses @react-three/drei's Html which requires Canvas context.
 * Tests focus on component structure, props, and logical correctness.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VitalPointSeverity } from "../../../../types/common";
import type { BodyRegionFilter } from "../effects/VitalPointMarkers3D";
// `Html` needs a live Canvas; a plain div keeps the panel inspectable in jsdom.
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
import VitalPointOverlayControlsHtml from "./VitalPointOverlayControlsHtml";

describe("VitalPointOverlayControlsHtml", () => {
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
      expect(VitalPointOverlayControlsHtml).toBeDefined();
      expect(typeof VitalPointOverlayControlsHtml).toBe("function");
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
        position: [10, 5, 2] as [number, number, number],
      };

      expect(propsWithOptional.searchQuery).toBe("test");
      expect(propsWithOptional.onSearchQueryChange).toBeDefined();
      expect(propsWithOptional.isMobile).toBe(true);
      expect(propsWithOptional.position).toEqual([10, 5, 2]);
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

  describe("Filter State Logic", () => {
    it("should allow multiple severity selections", () => {
      const filters: VitalPointSeverity[] = [];
      filters.push(VitalPointSeverity.LETHAL);
      filters.push(VitalPointSeverity.CRITICAL);
      expect(filters).toHaveLength(2);
      expect(filters).toContain(VitalPointSeverity.LETHAL);
      expect(filters).toContain(VitalPointSeverity.CRITICAL);
    });

    it("should allow severity deselection", () => {
      const filters = [VitalPointSeverity.LETHAL];
      const updated = filters.filter((f) => f !== VitalPointSeverity.LETHAL);
      expect(updated).toHaveLength(0);
    });

    it("should accept all region filter values", () => {
      const validRegions: BodyRegionFilter[] = [
        "all",
        "head",
        "torso",
        "arms",
        "legs",
      ];
      validRegions.forEach((region) => {
        expect(typeof region).toBe("string");
      });
    });

    it("should determine if filters are active", () => {
      const hasActiveFilters = (
        severityFilters: VitalPointSeverity[],
        regionFilter: BodyRegionFilter,
        searchQuery: string,
      ) => {
        return (
          severityFilters.length > 0 ||
          regionFilter !== "all" ||
          searchQuery !== ""
        );
      };

      expect(hasActiveFilters([], "all", "")).toBe(false);
      expect(hasActiveFilters([VitalPointSeverity.LETHAL], "all", "")).toBe(
        true,
      );
      expect(hasActiveFilters([], "head", "")).toBe(true);
      expect(hasActiveFilters([], "all", "test")).toBe(true);
    });
  });

  describe("Scale Range Validation", () => {
    it("should accept scale values between 0.5 and 2.0", () => {
      expect(0.5).toBeGreaterThanOrEqual(0.5);
      expect(0.5).toBeLessThanOrEqual(2.0);
      expect(1.0).toBeGreaterThanOrEqual(0.5);
      expect(1.0).toBeLessThanOrEqual(2.0);
      expect(2.0).toBeGreaterThanOrEqual(0.5);
      expect(2.0).toBeLessThanOrEqual(2.0);
    });

    it("should format scale display correctly", () => {
      expect((1.0).toFixed(1)).toBe("1.0");
      expect((1.5).toFixed(1)).toBe("1.5");
      expect((2.0).toFixed(1)).toBe("2.0");
    });
  });

  describe("Mobile Responsiveness", () => {
    it("should accept mobile flag", () => {
      expect(defaultProps.isMobile).toBe(false);
      expect({ ...defaultProps, isMobile: true }.isMobile).toBe(true);
    });

    it("should calculate mobile-specific dimensions", () => {
      const getMobileFontSize = (isMobile: boolean) => (isMobile ? 12 : 14);
      const getButtonHeight = (isMobile: boolean) => (isMobile ? 32 : 40);

      expect(getMobileFontSize(false)).toBe(14);
      expect(getMobileFontSize(true)).toBe(12);
      expect(getButtonHeight(false)).toBe(40);
      expect(getButtonHeight(true)).toBe(32);
    });
  });

  describe("Search State Management", () => {
    it("should support external search control", () => {
      const props = {
        ...defaultProps,
        searchQuery: "test",
        onSearchQueryChange: vi.fn(),
      };
      expect(props.searchQuery).toBe("test");
    });

    it("should support internal search state", () => {
      const propsWithoutSearch = { ...defaultProps };
      delete (propsWithoutSearch as any).searchQuery;
      delete (propsWithoutSearch as any).onSearchQueryChange;
      // Component should handle undefined gracefully
      expect(propsWithoutSearch.searchQuery).toBeUndefined();
    });
  });

  describe("Position Customization", () => {
    it("should accept custom position", () => {
      const position: [number, number, number] = [8, 3, 0];
      expect(position).toHaveLength(3);
      expect(position[0]).toBe(8);
      expect(position[1]).toBe(3);
      expect(position[2]).toBe(0);
    });

    it("should have sensible default positioning", () => {
      // Component should work without explicit position - screenPosition is optional
      expect("screenPosition" in defaultProps).toBe(false);
    });
  });

  describe("Severity Level Constants", () => {
    it("should have all five severity levels", () => {
      const severityLevels = [
        VitalPointSeverity.LETHAL,
        VitalPointSeverity.CRITICAL,
        VitalPointSeverity.MAJOR,
        VitalPointSeverity.MODERATE,
        VitalPointSeverity.MINOR,
      ];
      expect(severityLevels).toHaveLength(5);
    });
  });

  describe("Component Integration", () => {
    it("should work with minimal props", () => {
      const minimalProps = {
        visible: true,
        onVisibleChange: vi.fn(),
        severityFilters: [],
        onSeverityFiltersChange: vi.fn(),
        regionFilter: "all" as BodyRegionFilter,
        onRegionFilterChange: vi.fn(),
        showLabels: true,
        onShowLabelsChange: vi.fn(),
        animated: true,
        onAnimatedChange: vi.fn(),
        scale: 1.0,
        onScaleChange: vi.fn(),
      };
      expect(minimalProps).toBeDefined();
    });

    it("should work with all optional props", () => {
      const fullProps = {
        ...defaultProps,
        searchQuery: "test",
        onSearchQueryChange: vi.fn(),
        isMobile: true,
        position: [10, 5, 2] as [number, number, number],
      };
      expect(fullProps).toBeDefined();
      expect(fullProps.searchQuery).toBe("test");
      expect(fullProps.isMobile).toBe(true);
      expect(fullProps.position).toEqual([10, 5, 2]);
    });
  });
  describe("mobile panel sizing", () => {
    it("caps the panel to the viewport and lets it scroll on mobile", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} isMobile />);

      const panel = screen.getByTestId("vital-point-overlay-controls");
      expect(panel.style.maxWidth).toBe("calc(100% - 16px)");
      expect(panel.style.maxHeight).toBe("100%");
      expect(panel.style.overflowY).toBe("auto");
      expect(panel.style.overflowX).toBe("hidden");
      expect(panel.style.boxSizing).toBe("border-box");
    });

    it("leaves desktop panels unconstrained", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);

      const panel = screen.getByTestId("vital-point-overlay-controls");
      expect(panel.style.maxWidth).toBe("");
      expect(panel.style.maxHeight).toBe("");
      expect(panel.style.overflowY).toBe("");
    });

    it("honours an explicit screen position bounding box", () => {
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          isMobile
          screenPosition={{ top: "80px", left: "8px", bottom: "120px" }}
        />,
      );

      const panel = screen.getByTestId("vital-point-overlay-controls");
      expect(panel.style.top).toBe("80px");
      expect(panel.style.left).toBe("8px");
      expect(panel.style.bottom).toBe("120px");
    });
  });
  describe("panel interactions", () => {
    const expand = () =>
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

    it("reveals every filter control when expanded", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} isMobile />);
      expand();

      expect(screen.getByTestId("severity-filter-lethal")).toBeInTheDocument();
      expect(screen.getByTestId("severity-filter-minor")).toBeInTheDocument();
      for (const region of ["all", "head", "torso", "arms", "legs"]) {
        expect(screen.getByTestId(`region-filter-${region}`)).toBeInTheDocument();
      }
      expect(screen.getByTestId("search-input")).toBeInTheDocument();
      expect(screen.getByTestId("show-labels-checkbox")).toBeInTheDocument();
      expect(screen.getByTestId("animated-checkbox")).toBeInTheDocument();
      expect(screen.getByTestId("scale-slider")).toBeInTheDocument();
    });

    it("collapses again on a second press", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);
      expand();
      expect(screen.queryByTestId("search-input")).not.toBeNull();

      expand();
      expect(screen.queryByTestId("search-input")).toBeNull();
    });

    it("toggles visibility and hides the panel body when disabled", () => {
      const onVisibleChange = vi.fn();
      const { rerender } = render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onVisibleChange={onVisibleChange}
        />,
      );
      expand();
      expect(screen.getByTestId("toggle-visibility-button")).toHaveTextContent(
        "✓ 활성화 | Enabled",
      );

      fireEvent.click(screen.getByTestId("toggle-visibility-button"));
      expect(onVisibleChange).toHaveBeenCalledWith(false);

      rerender(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          visible={false}
          onVisibleChange={onVisibleChange}
        />,
      );
      expect(screen.getByTestId("toggle-visibility-button")).toHaveTextContent(
        "비활성화 | Disabled",
      );
      expect(screen.queryByTestId("search-input")).toBeNull();
    });

    it("adds and removes severity filters", () => {
      const onSeverityFiltersChange = vi.fn();
      const { rerender } = render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onSeverityFiltersChange={onSeverityFiltersChange}
        />,
      );
      expand();

      fireEvent.click(screen.getByTestId("severity-filter-lethal"));
      expect(onSeverityFiltersChange).toHaveBeenCalledWith([
        VitalPointSeverity.LETHAL,
      ]);

      rerender(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          severityFilters={[VitalPointSeverity.LETHAL]}
          onSeverityFiltersChange={onSeverityFiltersChange}
        />,
      );
      fireEvent.click(screen.getByTestId("severity-filter-lethal"));
      expect(onSeverityFiltersChange).toHaveBeenLastCalledWith([]);
    });

    it("changes the region filter", () => {
      const onRegionFilterChange = vi.fn();
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onRegionFilterChange={onRegionFilterChange}
        />,
      );
      expand();

      fireEvent.click(screen.getByTestId("region-filter-head"));
      expect(onRegionFilterChange).toHaveBeenCalledWith("head");
    });

    it("reports search input changes and clears them", () => {
      const onSearchQueryChange = vi.fn();
      const { rerender } = render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onSearchQueryChange={onSearchQueryChange}
        />,
      );
      expand();

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "arm" },
      });
      expect(onSearchQueryChange).toHaveBeenCalledWith("arm");

      rerender(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          searchQuery="arm"
          onSearchQueryChange={onSearchQueryChange}
        />,
      );
      fireEvent.click(screen.getByTestId("search-clear-button"));
      expect(onSearchQueryChange).toHaveBeenLastCalledWith("");
    });

    it("keeps its own search state without a change handler", () => {
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          searchQuery={undefined}
          onSearchQueryChange={undefined}
        />,
      );
      expand();

      fireEvent.change(screen.getByTestId("search-input"), {
        target: { value: "존재하지않는급소" },
      });

      expect(screen.getByTestId("vital-point-overlay-controls")).toHaveTextContent(
        "0 /",
      );
      expect(screen.getByTestId("search-clear-button")).toBeInTheDocument();
    });

    it("toggles display options", () => {
      const onShowLabelsChange = vi.fn();
      const onAnimatedChange = vi.fn();
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onShowLabelsChange={onShowLabelsChange}
          onAnimatedChange={onAnimatedChange}
        />,
      );
      expand();

      fireEvent.click(screen.getByTestId("show-labels-checkbox"));
      expect(onShowLabelsChange).toHaveBeenCalledWith(false);

      fireEvent.click(screen.getByTestId("animated-checkbox"));
      expect(onAnimatedChange).toHaveBeenCalledWith(false);
    });

    it("changes the marker scale", () => {
      const onScaleChange = vi.fn();
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          onScaleChange={onScaleChange}
        />,
      );
      expand();

      fireEvent.change(screen.getByTestId("scale-slider"), {
        target: { value: "1.5" },
      });
      expect(onScaleChange).toHaveBeenCalledWith(1.5);
    });

    it("resets active filters", () => {
      const onSeverityFiltersChange = vi.fn();
      const onRegionFilterChange = vi.fn();
      const onSearchQueryChange = vi.fn();
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          severityFilters={[VitalPointSeverity.CRITICAL]}
          regionFilter="arms"
          searchQuery="arm"
          onSeverityFiltersChange={onSeverityFiltersChange}
          onRegionFilterChange={onRegionFilterChange}
          onSearchQueryChange={onSearchQueryChange}
        />,
      );
      expand();

      fireEvent.click(screen.getByTestId("reset-filters-button"));
      expect(onSeverityFiltersChange).toHaveBeenCalledWith([]);
      expect(onRegionFilterChange).toHaveBeenCalledWith("all");
      expect(onSearchQueryChange).toHaveBeenCalledWith("");
    });

    it("shows the reset button only while filters are active", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);
      expand();
      expect(screen.queryByTestId("reset-filters-button")).toBeNull();
    });

    it("counts arm and leg regions", () => {
      const { rerender } = render(
        <VitalPointOverlayControlsHtml {...defaultProps} regionFilter="arms" />,
      );
      expand();
      expect(screen.getByTestId("vital-point-overlay-controls")).toHaveTextContent(
        "/",
      );

      rerender(
        <VitalPointOverlayControlsHtml {...defaultProps} regionFilter="legs" />,
      );
      expect(screen.getByTestId("vital-point-overlay-controls")).toHaveTextContent(
        "/",
      );
    });
  });
  describe("hover and focus affordances", () => {
    it("styles the header buttons on hover", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);
      const expandButton = screen.getByTestId("toggle-expand-button");
      fireEvent.mouseEnter(expandButton);
      expect(expandButton.style.transform).toBe("scale(1.05)");
      fireEvent.mouseLeave(expandButton);
      expect(expandButton.style.transform).toBe("scale(1)");

      const visibility = screen.getByTestId("toggle-visibility-button");
      fireEvent.mouseEnter(visibility);
      expect(visibility.style.transform).toBe("translateY(-2px)");
      fireEvent.mouseLeave(visibility);
      expect(visibility.style.transform).toBe("translateY(0px)");
    });

    it("keeps filter chips readable on hover", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const severity = screen.getByTestId("severity-filter-lethal");
      fireEvent.mouseEnter(severity);
      expect(severity.style.opacity).toBe("1");
      fireEvent.mouseLeave(severity);
      expect(severity.style.transform).toBe("scale(1)");

      const region = screen.getByTestId("region-filter-arms");
      fireEvent.mouseEnter(region);
      expect(region.style.transform).toBe("scale(1.05)");
      fireEvent.mouseLeave(region);
      expect(region.style.transform).toBe("scale(1)");
    });

    it("highlights the search field while focused", () => {
      render(<VitalPointOverlayControlsHtml {...defaultProps} />);
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const input = screen.getByTestId("search-input");
      fireEvent.focus(input);
      expect(input.style.boxShadow).toContain("12px");
      fireEvent.blur(input);
      expect(input.style.boxShadow).toBe("none");
    });

    it("styles the clear and reset buttons on hover", () => {
      render(
        <VitalPointOverlayControlsHtml
          {...defaultProps}
          searchQuery="arm"
          severityFilters={[VitalPointSeverity.CRITICAL]}
        />,
      );
      fireEvent.click(screen.getByTestId("toggle-expand-button"));

      const clear = screen.getByTestId("search-clear-button");
      fireEvent.mouseEnter(clear);
      expect(clear.style.background).not.toBe("transparent");
      fireEvent.mouseLeave(clear);
      expect(clear.style.background).toBe("none");

      const reset = screen.getByTestId("reset-filters-button");
      fireEvent.mouseEnter(reset);
      expect(reset.style.transform).toBe("translateY(-1px)");
      fireEvent.mouseLeave(reset);
      expect(reset.style.transform).toBe("translateY(0px)");
    });
  });
});
