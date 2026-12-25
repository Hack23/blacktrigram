/**
 * CombatButtons Component Tests
 * 
 * Tests for combat return-to-menu button
 * Updated to work with BaseButtonOverlayHtml structure
 */

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CombatReturnToMenuButton } from "./CombatButtons";

describe("CombatReturnToMenuButton", () => {
  it("should render with bilingual text", () => {
    render(
      <CombatReturnToMenuButton onClick={vi.fn()} isMobile={false} />,
    );

    expect(screen.getByText("메뉴로")).toBeInTheDocument();
    expect(screen.getByText("Return to Menu")).toBeInTheDocument();
  });

  it("should render mobile text on mobile", () => {
    render(
      <CombatReturnToMenuButton onClick={vi.fn()} isMobile={true} />,
    );

    expect(screen.getByText("메뉴")).toBeInTheDocument();
    expect(screen.getByText("Menu")).toBeInTheDocument();
  });

  it("should call onClick when clicked", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <CombatReturnToMenuButton onClick={onClick} isMobile={false} />,
    );

    await user.click(screen.getByTestId("return-to-menu-button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("should call onMouseEnter when hovered", async () => {
    const user = userEvent.setup();
    const onMouseEnter = vi.fn();

    render(
      <CombatReturnToMenuButton
        onClick={vi.fn()}
        onMouseEnter={onMouseEnter}
        isMobile={false}
      />,
    );

    await user.hover(screen.getByTestId("return-to-menu-button"));
    expect(onMouseEnter).toHaveBeenCalled();
  });

  it("should render container with combat styling", () => {
    const { container } = render(
      <CombatReturnToMenuButton onClick={vi.fn()} isMobile={false} />,
    );

    const buttonContainer = container.firstChild as HTMLElement;
    expect(buttonContainer).toHaveStyle({ textAlign: "center" });
  });

  it("keeps compact menu controls at the touch-target minimum", () => {
    render(
      <CombatReturnToMenuButton
        onClick={vi.fn()}
        isMobile
        compact
      />,
    );

    expect(screen.getByTestId("return-to-menu-button")).toHaveStyle({
      minWidth: "44px",
      minHeight: "44px",
    });
  });

  it("should be a button element", () => {
    render(
      <CombatReturnToMenuButton onClick={vi.fn()} isMobile={false} />,
    );

    const button = screen.getByTestId("return-to-menu-button");
    expect(button.tagName).toBe("BUTTON");
  });

  it("should handle rapid clicks without error", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <CombatReturnToMenuButton onClick={onClick} isMobile={false} />,
    );

    const button = screen.getByTestId("return-to-menu-button");

    // Click multiple times rapidly
    await user.click(button);
    await user.click(button);
    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(3);
  });
});
