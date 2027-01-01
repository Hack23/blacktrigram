/* eslint-disable react-refresh/only-export-components -- component + pure helpers are one tested unit (cf. AudioProvider) */
/**
 * MenuList - Three.js-compatible menu list component
 *
 * Navigation menu with Korean theming and keyboard support
 *
 * NOTE (integration): game menus currently use DOM-based screens; this
 * component is retained as public library surface (shared/three/ui barrel)
 * and is fully unit-tested, including the keyboard navigation contract.
 *
 * @module components/three
 */

import { Html } from "@react-three/drei";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KOREAN_COLORS, FONT_FAMILY } from "../../../../types/constants";
import { hexToRgbaString } from "../../../../utils/colorUtils";

/**
 * Menu item interface
 */
export interface MenuItem {
  readonly id: string;
  readonly korean: string;
  readonly english: string;
  readonly disabled?: boolean;
}

/** Sanitize menu width: non-finite/non-positive widths fall back to 300. */
export const sanitizeMenuWidth = (width?: number): number =>
  width !== undefined && Number.isFinite(width) && width > 0 ? width : 300;

/**
 * Move a keyboard focus index through enabled items, wrapping at both ends
 * and skipping disabled items. Returns -1 when nothing is enabled.
 */
export const getNextEnabledIndex = (
  items: readonly MenuItem[],
  currentIndex: number,
  delta: 1 | -1,
): number => {
  const enabled = items
    .map((item, index) => (item.disabled ? -1 : index))
    .filter((index) => index >= 0);
  if (enabled.length === 0) return -1;
  const currentPos = enabled.indexOf(currentIndex);
  if (currentPos === -1) {
    return delta > 0 ? enabled[0] : enabled[enabled.length - 1];
  }
  const nextPos =
    (currentPos + delta + enabled.length) % enabled.length;
  return enabled[nextPos];
};

/** Index of the first enabled item, or -1 when none are enabled. */
export const getFirstEnabledIndex = (items: readonly MenuItem[]): number =>
  items.findIndex((item) => !item.disabled);

/**
 * Props for MenuList component
 */
export interface MenuListProps {
  readonly items: readonly MenuItem[];
  readonly onSelect: (id: string) => void;
  readonly selectedId?: string;
  readonly position?: [number, number, number];
  readonly width?: number;
  readonly testId?: string;
}

/**
 * MenuList Component
 * 
 * A navigational menu component with Korean cyberpunk styling.
 * Supports keyboard navigation and hover states.
 * 
 * @example
 * ```tsx
 * <MenuList
 *   items={[
 *     { id: "combat", korean: "대전", english: "Combat" },
 *     { id: "training", korean: "훈련", english: "Training" }
 *   ]}
 *   onSelect={(id) => console.log(id)}
 * />
 * ```
 */
export const MenuList: React.FC<MenuListProps> = ({
  items,
  onSelect,
  selectedId,
  position = [0, 0, 0],
  width = 300,
  testId,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(() => {
    const selected = items.findIndex((item) => item.id === selectedId);
    return selected >= 0 && !items[selected].disabled
      ? selected
      : getFirstEnabledIndex(items);
  });
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const safeWidth = sanitizeMenuWidth(width);

  // Keep keyboard focus aligned when the controlled selection changes.
  useEffect(() => {
    if (selectedId === undefined) return;
    const selected = items.findIndex((item) => item.id === selectedId);
    if (selected >= 0 && !items[selected].disabled) {
      setFocusedIndex(selected);
    }
  }, [selectedId, items]);

  useEffect(() => {
    if (focusedIndex >= 0) {
      itemRefs.current[focusedIndex]?.focus();
    }
  }, [focusedIndex]);

  const handleItemClick = useCallback(
    (id: string, disabled?: boolean) => {
      if (!disabled) {
        onSelect(id);
      }
    },
    [onSelect]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = getNextEnabledIndex(
          items,
          focusedIndex,
          event.key === "ArrowDown" ? 1 : -1,
        );
        if (next >= 0) setFocusedIndex(next);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const item = items[focusedIndex];
        if (item && !item.disabled) {
          onSelect(item.id);
        }
      }
    },
    [items, focusedIndex, onSelect],
  );

  const handleMouseEnter = useCallback((id: string) => {
    setHoveredId(id);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoveredId(null);
  }, []);

  const containerStyle = useMemo<React.CSSProperties>(
    () => ({
      width: `${safeWidth}px`,
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      padding: "12px",
      background: hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_DARK, 0.9),
      border: `2px solid ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.6)}`,
      borderRadius: "8px",
      boxShadow: `0 0 15px ${hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.3)}`,
    }),
    [safeWidth]
  );

  const getItemStyle = useCallback(
    (id: string, disabled?: boolean): React.CSSProperties => {
      const isSelected = selectedId === id;
      const isHovered = hoveredId === id;

      let background = hexToRgbaString(KOREAN_COLORS.UI_BACKGROUND_MEDIUM, 0.5);
      let borderColor = hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.3);

      if (isSelected) {
        background = hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.2);
        borderColor = hexToRgbaString(KOREAN_COLORS.PRIMARY_CYAN, 0.8);
      } else if (isHovered && !disabled) {
        background = hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.15);
        borderColor = hexToRgbaString(KOREAN_COLORS.ACCENT_GOLD, 0.6);
      }

      return {
        padding: "12px 16px",
        background,
        border: `2px solid ${borderColor}`,
        borderRadius: "4px",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.2s ease",
        opacity: disabled ? 0.4 : 1,
        userSelect: "none",
        WebkitUserSelect: "none",
        transform: isHovered && !disabled ? "translateX(4px)" : "translateX(0)",
      };
    },
    [selectedId, hoveredId]
  );

  const getTextStyle = useCallback(
    (isKorean: boolean, isSelected: boolean): React.CSSProperties => ({
      display: "block",
      fontFamily: FONT_FAMILY.KOREAN,
      fontSize: isKorean ? "16px" : "14px",
      fontWeight: isKorean ? "bold" : "normal",
      fontStyle: isKorean ? "normal" : "italic",
      color: hexToRgbaString(
        isSelected ? KOREAN_COLORS.ACCENT_GOLD : KOREAN_COLORS.TEXT_PRIMARY
      ),
      textShadow: `0 2px 4px ${hexToRgbaString(KOREAN_COLORS.BLACK_SOLID, 0.5)}`,
    }),
    []
  );

  return (
    <Html position={position} center>
      <div
        style={containerStyle}
        data-testid={testId ?? "menu-list"}
        role="listbox"
        aria-label="Menu"
        onKeyDown={handleKeyDown}
      >
        {items.map((item, index) => {
          const isSelected = selectedId === item.id;
          return (
            <div
              key={item.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              role="option"
              aria-selected={isSelected}
              aria-disabled={item.disabled ? true : undefined}
              tabIndex={
                !item.disabled && index === focusedIndex ? 0 : -1
              }
              onFocus={() => setFocusedIndex(index)}
              onClick={() => handleItemClick(item.id, item.disabled)}
              onMouseEnter={() => handleMouseEnter(item.id)}
              onMouseLeave={handleMouseLeave}
              style={getItemStyle(item.id, item.disabled)}
              data-testid={`menu-item-${item.id}`}
            >
              <span style={getTextStyle(true, isSelected)}>
                {item.korean}
              </span>
              <span style={getTextStyle(false, isSelected)}>
                {item.english}
              </span>
            </div>
          );
        })}
      </div>
    </Html>
  );
};

MenuList.displayName = "MenuList";
