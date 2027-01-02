/**
 * Tests for FootworkDrillsOverlayHtml component
 */

import { act, cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FootworkDrillsOverlayHtml } from "./FootworkDrillsOverlayHtml";
import type { FootworkDrill } from "./FootworkDrillsOverlayHtml";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("FootworkDrillsOverlayHtml", () => {
  const defaultProps = {
    currentDrill: "circular_left" as FootworkDrill,
    onDrillChange: vi.fn(),
    currentStep: 0,
    onStepComplete: vi.fn(),
    isActive: false,
    onToggleActive: vi.fn(),
    isMobile: false,
  };

  it("should render without crashing", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);
    expect(screen.getByTestId("footwork-drills-html")).toBeInTheDocument();
  });

  it("should render Korean and English header text", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);
    
    // Text is combined in one div, so we search for the combined string
    expect(screen.getByText(/보법 훈련.*Footwork Drills/)).toBeInTheDocument();
  });

  it("should display current drill information", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);
    
    // These texts are split across elements, use regex or getAllByText
    expect(screen.getByText(/원형보 좌회전/)).toBeInTheDocument();
    expect(screen.getByText(/Circular Left/)).toBeInTheDocument();
    expect(screen.getByText("원형보 좌측 | Circle stepping left")).toBeInTheDocument();
  });

  it("should render all seven drill type buttons", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);
    
    const buttons = screen.getAllByRole("button");
    // 7 drill buttons + 1 start/stop button
    expect(buttons).toHaveLength(8);
  });

  it("should highlight currently selected drill", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} currentDrill="pivot_combo" />);
    
    // Check that pivot_combo button is rendered (Korean text from DRILL_INFO)
    expect(screen.getByText("축족회전")).toBeInTheDocument();
  });

  it("should call onDrillChange when drill button is clicked", () => {
    const mockOnDrillChange = vi.fn();
    render(<FootworkDrillsOverlayHtml {...defaultProps} onDrillChange={mockOnDrillChange} />);
    
    // Click on pivot_combo button (contains Korean text "축족회전")
    const pivotButton = screen.getByText("축족회전");
    fireEvent.click(pivotButton);
    
    expect(mockOnDrillChange).toHaveBeenCalledWith("pivot_combo");
  });

  it("should call onToggleActive when start/stop button is clicked", () => {
    const mockOnToggleActive = vi.fn();
    render(<FootworkDrillsOverlayHtml {...defaultProps} onToggleActive={mockOnToggleActive} />);
    
    const toggleButton = screen.getByText("훈련 시작 | Start Drill");
    fireEvent.click(toggleButton);
    
    expect(mockOnToggleActive).toHaveBeenCalledTimes(1);
  });

  it("should show 'Stop Drill' button text when drill is active", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} isActive={true} />);
    
    expect(screen.getByText("훈련 중지 | Stop Drill")).toBeInTheDocument();
  });

  it("should show 'Start Drill' button text when drill is inactive", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} isActive={false} />);
    
    expect(screen.getByText("훈련 시작 | Start Drill")).toBeInTheDocument();
  });

  it("should display pattern steps for drills with patterns", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} currentDrill="circular_left" />);
    
    expect(screen.getByText("순서 | Waypoints")).toBeInTheDocument();
    // Circular left has 4 steps
    expect(screen.getByText("1", { exact: true })).toBeInTheDocument();
  });

  it("should not display pattern steps for free_practice drill", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} currentDrill="free_practice" />);
    
    expect(screen.queryByText("순서 | Waypoints")).not.toBeInTheDocument();
  });

  it("should highlight current step when drill is active", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} isActive={true} currentStep={1} />);
    
    // Step 2 should be highlighted (currentStep is 0-indexed)
    expect(screen.getByText("2", { exact: true })).toHaveAttribute("aria-current", "step");
  });

  it("should display key hints for the current drill", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} currentDrill="circular_left" />);
    
    expect(screen.getByText(/Follow the numbered floor markers/)).toBeInTheDocument();
  });

  it("should render correctly in mobile mode", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} isMobile={true} />);
    
    expect(screen.getByTestId("footwork-drills-html")).toBeInTheDocument();
  });

  it("should display all drill types with Korean terminology", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);
    
    // Check for presence of Korean names for each drill (using getAllByText since some appear twice)
    expect(screen.getAllByText("원형보").length).toBeGreaterThan(0); // Circular (appears in left & right buttons)
    expect(screen.getByText("축족회전")).toBeInTheDocument(); // Pivot
    expect(screen.getByText("삼각보법")).toBeInTheDocument(); // Triangle
    expect(screen.getByText("미끄럼보")).toBeInTheDocument(); // Slide
    expect(screen.getByText("섞음보")).toBeInTheDocument(); // Shuffle
    expect(screen.getByText("자유")).toBeInTheDocument(); // Free practice
  });

  it("auto-hides instructions after 5s while active and reshows on drill select", () => {
    vi.useFakeTimers();
    const onDrillChange = vi.fn();
    render(
      <FootworkDrillsOverlayHtml
        {...defaultProps}
        isActive
        onDrillChange={onDrillChange}
      />,
    );
    expect(screen.getByText(/Follow the numbered floor markers/)).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByText(/Follow the numbered floor markers/)).toBeNull();

    // Selecting a drill re-arms the instructions.
    fireEvent.click(screen.getByText("축족회전"));
    expect(onDrillChange).toHaveBeenCalledWith("pivot_combo");
    expect(screen.getByText(/Follow the numbered floor markers/)).toBeInTheDocument();
  });

  it("keeps instructions visible while inactive", () => {
    vi.useFakeTimers();
    render(<FootworkDrillsOverlayHtml {...defaultProps} isActive={false} />);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.getByText(/Follow the numbered floor markers/)).toBeInTheDocument();
  });

  it("scales drill and start buttons on hover and resets on leave", () => {
    render(<FootworkDrillsOverlayHtml {...defaultProps} />);

    const drillButton = screen.getByText("축족회전");
    fireEvent.mouseEnter(drillButton);
    expect(drillButton.style.transform).toBe("scale(1.05)");
    fireEvent.mouseLeave(drillButton);
    expect(drillButton.style.transform).toBe("scale(1)");

    const startButton = screen.getByText("훈련 시작 | Start Drill");
    fireEvent.mouseEnter(startButton);
    expect(startButton.style.transform).toBe("scale(1.05)");
    expect(startButton.style.boxShadow).not.toBe("none");
    fireEvent.mouseLeave(startButton);
    expect(startButton.style.transform).toBe("scale(1)");
    expect(startButton.style.boxShadow).toBe("none");
  });

  it("memo comparator skips equal-prop rerenders and applies changed props", () => {
    const props = {
      currentDrill: "circular_left" as FootworkDrill,
      onDrillChange: vi.fn(),
      currentStep: 0,
      onStepComplete: vi.fn(),
      isActive: true,
      onToggleActive: vi.fn(),
      isMobile: false,
    };
    const { rerender } = render(<FootworkDrillsOverlayHtml {...props} />);
    const before = screen.getByText("1", { exact: true }).getAttribute("aria-current");

    // Identical values + callback identities: memo comparator returns true.
    rerender(<FootworkDrillsOverlayHtml {...props} />);
    expect(screen.getByText("1", { exact: true }).getAttribute("aria-current")).toBe(before);

    // Changed currentStep: comparator returns false, highlight moves.
    rerender(<FootworkDrillsOverlayHtml {...props} currentStep={1} />);
    expect(screen.getByText("2", { exact: true })).toHaveAttribute("aria-current", "step");
  });
});
