import { act, renderHook } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";
import { useKeyboardControls } from "../useKeyboardControls";

/**
 * Tests for useKeyboardControls hook
 *
 * Verifies that keyboard event handling logic works correctly,
 * especially for modifier key combinations (Shift+Ctrl, Ctrl, Shift).
 */

describe("useKeyboardControls - Modifier Key Handling", () => {
  let mockOnAction: Mock<(action: string) => void>;
  let mockOnStanceChange: Mock<(stance: number) => void>;

  beforeEach(() => {
    mockOnAction = vi.fn<(action: string) => void>();
    mockOnStanceChange = vi.fn<(stance: number) => void>();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Shift+Ctrl modifier combinations", () => {
    it("should trigger pivot_left when Shift+Ctrl+A is pressed", () => {
      const { result, unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      // Simulate Shift+Ctrl+A keyboard event
      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "a",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      // Verify that pivot_left action is triggered
      expect(mockOnAction).toHaveBeenCalledWith("footwork_pivot_left");
      expect(mockOnAction).toHaveBeenCalledTimes(1);

      // Verify queued inputs are updated
      expect(result.current.queuedInputs).toHaveLength(1);
      expect(result.current.queuedInputs[0].action).toContain("Pivot Left");

      // Clean up event listeners
      unmount();
    });

    it("should trigger pivot_right when Shift+Ctrl+D is pressed", () => {
      const { result, unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "d",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_pivot_right");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      expect(result.current.queuedInputs[0].action).toContain("Pivot Right");
      // Clean up event listeners
      unmount();
    });

    it("should trigger shuffle when Shift+Ctrl+W is pressed", () => {
      const { result, unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "w",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_shuffle");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      expect(result.current.queuedInputs[0].action).toContain("Shuffle");
      // Clean up event listeners
      unmount();
    });

    it("should trigger shuffle when Shift+Ctrl+S is pressed", () => {
      const { result, unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "s",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_shuffle_back");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      expect(result.current.queuedInputs[0].action).toContain("Shuffle");
      // Clean up event listeners
      unmount();
    });
  });

  describe("Ctrl-only combinations should not trigger when Shift+Ctrl is pressed", () => {
    it("should NOT trigger circular_left when Shift+Ctrl+A is pressed", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "a",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      // Should trigger pivot_left, NOT circular_left
      expect(mockOnAction).toHaveBeenCalledWith("footwork_pivot_left");
      expect(mockOnAction).not.toHaveBeenCalledWith("footwork_circular_left");
      // Clean up event listeners
      unmount();
    });

    it("should NOT trigger circular_right when Shift+Ctrl+D is pressed", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "d",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_pivot_right");
      expect(mockOnAction).not.toHaveBeenCalledWith("footwork_circular_right");
      // Clean up event listeners
      unmount();
    });

    it("should NOT trigger slide_forward when Shift+Ctrl+W is pressed", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "w",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_shuffle");
      expect(mockOnAction).not.toHaveBeenCalledWith("footwork_slide_forward");
      // Clean up event listeners
      unmount();
    });
  });

  describe("Ctrl-only combinations", () => {
    it("should trigger circular_left when Ctrl+A is pressed (without Shift)", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "a",
          shiftKey: false,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_circular_left");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      // Clean up event listeners
      unmount();
    });

    it("should trigger circular_right when Ctrl+D is pressed (without Shift)", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "d",
          shiftKey: false,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_circular_right");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      // Clean up event listeners
      unmount();
    });

    it("should trigger slide_forward when Ctrl+W is pressed (without Shift)", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "w",
          shiftKey: false,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_slide_forward");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      // Clean up event listeners
      unmount();
    });

    it("should trigger slide_back when Ctrl+S is pressed (without Shift)", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "s",
          shiftKey: false,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_slide_back");
      expect(mockOnAction).toHaveBeenCalledTimes(1);
      // Clean up event listeners
      unmount();
    });
  });

  describe("Modifier check order verification", () => {
    it("should demonstrate the correct check order: Shift+Ctrl before Ctrl alone", () => {
      const { unmount } = renderHook(() =>
        useKeyboardControls({
          onAction: mockOnAction,
          onStanceChange: mockOnStanceChange,
          enabled: true,
        }),
      );

      // First, test Shift+Ctrl combination
      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "a",
          shiftKey: true,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_pivot_left");
      mockOnAction.mockClear();

      // Then test Ctrl-only
      act(() => {
        const event = new KeyboardEvent("keydown", {
          key: "a",
          shiftKey: false,
          ctrlKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      });

      expect(mockOnAction).toHaveBeenCalledWith("footwork_circular_left");

      // Verify they trigger different actions
      expect(mockOnAction).not.toHaveBeenCalledWith("footwork_pivot_left");
      // Clean up event listeners
      unmount();
    });
  });
});

describe("useKeyboardControls - Stance Side Switch", () => {
  let mockOnAction: Mock<(action: string) => void>;
  let mockOnStanceChange: Mock<(stance: number) => void>;

  beforeEach(() => {
    mockOnAction = vi.fn<(action: string) => void>();
    mockOnStanceChange = vi.fn<(stance: number) => void>();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should trigger stance_side_switch when H key is pressed", () => {
    const { result, unmount } = renderHook(() =>
      useKeyboardControls({
        onAction: mockOnAction,
        onStanceChange: mockOnStanceChange,
        enabled: true,
      }),
    );

    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "h",
        bubbles: true,
      });
      document.dispatchEvent(event);
    });

    expect(mockOnAction).toHaveBeenCalledWith("stance_side_switch");
    expect(mockOnAction).toHaveBeenCalledTimes(1);
    expect(result.current.queuedInputs[0].action).toContain("발 바꿈");
    // Clean up event listeners
    unmount();
  });

  it("should handle uppercase H key correctly", () => {
    const { unmount } = renderHook(() =>
      useKeyboardControls({
        onAction: mockOnAction,
        onStanceChange: mockOnStanceChange,
        enabled: true,
      }),
    );

    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "H",
        bubbles: true,
      });
      document.dispatchEvent(event);
    });

    // Key detection should work for uppercase
    expect(mockOnAction).toHaveBeenCalledWith("stance_side_switch");
    // Clean up event listeners
    unmount();
  });
});

describe("useKeyboardControls - Disabled State", () => {
  it("should not trigger actions when disabled", () => {
    const mockOnAction = vi.fn<(action: string) => void>();
    const mockOnStanceChange = vi.fn<(stance: number) => void>();

    const { unmount } = renderHook(() =>
      useKeyboardControls({
        onAction: mockOnAction,
        onStanceChange: mockOnStanceChange,
        enabled: false, // Hook disabled
      }),
    );

    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "a",
        shiftKey: true,
        ctrlKey: true,
        bubbles: true,
      });
      document.dispatchEvent(event);
    });

    // Should not trigger any action when disabled
    expect(mockOnAction).not.toHaveBeenCalled();
    // Clean up event listeners
    unmount();
  });
});

describe("useKeyboardControls - Hints Toggle", () => {
  it("should toggle hints with F1 key", () => {
    const mockOnAction = vi.fn<(action: string) => void>();
    const mockOnStanceChange = vi.fn<(stance: number) => void>();

    const { result, unmount } = renderHook(() =>
      useKeyboardControls({
        onAction: mockOnAction,
        onStanceChange: mockOnStanceChange,
        enabled: true,
      }),
    );

    // Initially hints should be hidden
    expect(result.current.showHints).toBe(false);

    // Press F1
    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "F1",
        bubbles: true,
      });
      document.dispatchEvent(event);
    });

    // Hints should now be visible
    expect(result.current.showHints).toBe(true);

    // Press F1 again
    act(() => {
      const event = new KeyboardEvent("keydown", {
        key: "F1",
        bubbles: true,
      });
      document.dispatchEvent(event);
    });

    // Hints should be hidden again
    expect(result.current.showHints).toBe(false);
    // Clean up event listeners
    unmount();
  });
});

describe("useKeyboardControls - steps with arrow keys", () => {
  const press = (key: string, init: KeyboardEventInit = {}): void =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key, ...init }));
    });

  it.each([
    [["ArrowUp"], { shiftKey: true }, "step_forward"],
    [["ArrowDown", "ArrowLeft"], { shiftKey: true }, "step_back_left"],
    [["w", "ArrowRight"], { shiftKey: true }, "step_forward_right"],
    [["ArrowLeft"], { ctrlKey: true }, "footwork_circular_left"],
    [["ArrowUp"], { altKey: true }, "footwork_slide_forward"],
    [["ArrowUp"], {}, "move_up"],
  ])("%j with %o means %s", (keys, modifiers, action) => {
    const onAction = vi.fn();
    const { unmount } = renderHook(() =>
      useKeyboardControls({ onAction, onStanceChange: vi.fn() }),
    );
    keys.forEach((key) => press(key, modifiers));
    expect(onAction).toHaveBeenLastCalledWith(action);
    unmount();
  });

  it("does not repeat a step while its key is held", () => {
    const onAction = vi.fn();
    const { unmount } = renderHook(() =>
      useKeyboardControls({ onAction, onStanceChange: vi.fn() }),
    );
    press("w", { shiftKey: true });
    press("w", { shiftKey: true, repeat: true });
    expect(onAction).toHaveBeenCalledTimes(1);
    unmount();
  });
});
