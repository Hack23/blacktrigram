/**
 * CombatButtons - Reusable button components for CombatScreen
 * 
 * Provides return-to-menu button with combat-specific styling.
 * Extracted from CombatScreen3D to reduce code duplication.
 * 
 * @module components/screens/combat
 * @category Combat UI
 * @korean 전투버튼
 */

import React, { useMemo } from "react";
import { hexToRgbaString } from "../../../../../utils/colorUtils";
import { useKoreanTheme } from "../../../../shared/base/useKoreanTheme";
import { BaseButtonOverlayHtml } from "../../../../shared/base/BaseButtonOverlayHtml";

export interface CombatReturnToMenuButtonProps {
  /** Callback when button is clicked */
  readonly onClick: () => void;
  /** Callback when mouse enters button */
  readonly onMouseEnter?: () => void;
  /** Whether on mobile device */
  readonly isMobile: boolean;
  /** Use a compact top-bar presentation without reducing the touch target. */
  readonly compact?: boolean;
}

/**
 * CombatReturnToMenuButton Component
 * 
 * Bilingual button to return to main menu from combat screen.
 * Uses BaseButtonOverlayHtml with custom container for combat-specific styling.
 * 
 * Refactored to use BaseButtonOverlayHtml for better consistency.
 * 
 * @example
 * ```tsx
 * <CombatReturnToMenuButton
 *   onClick={() => navigate('/menu')}
 *   onMouseEnter={() => playSound()}
 *   isMobile={false}
 * />
 * ```
 */
export const CombatReturnToMenuButton: React.FC<
  CombatReturnToMenuButtonProps
> = ({ onClick, onMouseEnter, isMobile, compact = false }) => {
  const theme = useKoreanTheme({ variant: "primary", size: "md", isMobile });

  const containerStyle = useMemo(() => ({
    background: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.85),
    border: `2px solid ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 0.8)}`,
  }), [theme.colors.UI_BACKGROUND_DARK, theme.colors.PRIMARY_CYAN]);

  return (
    <div
      style={{
        textAlign: "center",
        background: containerStyle.background,
        border: compact
          ? `1px solid ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 0.8)}`
          : containerStyle.border,
        borderRadius: compact ? "6px" : "8px",
        padding: compact ? 0 : isMobile ? "6px 10px" : "8px 12px",
      }}
    >
      <BaseButtonOverlayHtml
        korean={compact ? "메뉴" : isMobile ? "메뉴" : "메뉴로"}
        english={compact ? "" : isMobile ? "Menu" : "Return to Menu"}
        ariaLabel={compact ? "메뉴로 | Return to Menu" : undefined}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        variant="primary"
        size={compact ? "sm" : "md"}
        isMobile={isMobile}
        style={
          compact
            ? { padding: "4px 8px", minWidth: "44px", minHeight: "44px" }
            : undefined
        }
        testId="return-to-menu-button"
      />
    </div>
  );
};

export default CombatReturnToMenuButton;
