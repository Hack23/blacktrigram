/**
 * VitalPointOverlayControlsPure - Pure DOM controls for vital point visualization
 *
 * Pure DOM version (no Three.js Html wrapper) for use in HUD overlays.
 * Identical functionality to VitalPointOverlayControlsHtml but renders as pure React DOM.
 *
 * Provides comprehensive controls for the 70-point vital point overlay system:
 * - Toggle overlay visibility
 * - Filter by severity level
 * - Filter by body region
 * - Search vital points
 * - Adjust marker scale
 * - Toggle labels
 * - Toggle animations
 *
 * @module components/shared/ui/VitalPointOverlayControlsPure
 */

import React, { useCallback, useMemo, useState } from "react";
import {
  KOREAN_VITAL_POINTS,
  getVitalPointsStats,
} from "../../../systems/vitalpoint/KoreanVitalPoints";
import { VitalPointSeverity } from "../../../types/common";
import { Z_INDEX } from "../../../types/LayoutTypes";
import { FONT_FAMILY, KOREAN_COLORS } from "@/types/constants";
import { hexColorToCSS, hexToRgbaString } from "@/utils/colorUtils";
import type { BodyRegionFilter } from "../three/effects/VitalPointMarkers3D";
import { getVitalPointSeverityColor } from "@/systems/vitalpoint/VitalPointBodyMapping";
import {
  formatBilingual,
  getMessage,
  SEVERITY_LABELS,
  t,
} from "../../../localization";

export type { BodyRegionFilter } from "../three/effects/VitalPointMarkers3D";

/** Map a region catalog key to its BodyRegionFilter value. */
const REGION_KEY_TO_VALUE: Record<string, BodyRegionFilter> = {
  "vitalPoint.regionAll": "all",
  "vitalPoint.regionHead": "head",
  "vitalPoint.regionTorso": "torso",
  "vitalPoint.regionArms": "arms",
  "vitalPoint.regionLegs": "legs",
};

/**
 * Build a region option { value, label, korean } from a catalog key.
 * The catalog stores { korean, english }; the option uses `label` for English.
 */
function labelFromMessage(
  key: string,
): { value: BodyRegionFilter; label: string; korean: string } {
  const msg = getMessage(key);
  return {
    value: REGION_KEY_TO_VALUE[key],
    label: msg.english,
    korean: msg.korean,
  };
}



/**
 * Props for VitalPointOverlayControlsPure component
 */
export interface VitalPointOverlayControlsPureProps {
  /** Whether overlay is currently visible */
  readonly visible: boolean;
  /** Callback when visibility changes */
  readonly onVisibleChange: (visible: boolean) => void;
  /** Current severity filters */
  readonly severityFilters: VitalPointSeverity[];
  /** Callback when severity filters change */
  readonly onSeverityFiltersChange: (filters: VitalPointSeverity[]) => void;
  /** Current region filter */
  readonly regionFilter: BodyRegionFilter;
  /** Callback when region filter changes */
  readonly onRegionFilterChange: (filter: BodyRegionFilter) => void;
  /** Current search query */
  readonly searchQuery?: string;
  /** Callback when search query changes */
  readonly onSearchQueryChange?: (query: string) => void;
  /** Whether labels are shown */
  readonly showLabels: boolean;
  /** Callback when label visibility changes */
  readonly onShowLabelsChange: (show: boolean) => void;
  /** Whether animations are enabled */
  readonly animated: boolean;
  /** Callback when animation state changes */
  readonly onAnimatedChange: (animated: boolean) => void;
  /** Marker scale multiplier */
  readonly scale: number;
  /** Callback when scale changes */
  readonly onScaleChange: (scale: number) => void;
  /** Whether on mobile device */
  readonly isMobile?: boolean;
  /**
   * Screen position for the control panel.
   *
   * All values must be valid CSS position values, such as `"20px"`, `"10%"`, `"1rem"`, or `"auto"`.
   * These are applied directly to the `style` of the container.
   */
  readonly screenPosition?: {
    /** CSS `top` position (e.g., "20px", "10%", "1rem", "auto") */
    top?: string;
    /** CSS `left` position (e.g., "20px", "10%", "1rem", "auto") */
    left?: string;
    /** CSS `right` position (e.g., "20px", "10%", "1rem", "auto") */
    right?: string;
    /** CSS `bottom` position (e.g., "20px", "10%", "1rem", "auto") */
    bottom?: string;
  };
}
/**
 * Get color for severity level
 */
// Canonical severity palette (single source in VitalPointBodyMapping);
// previously this component hard-coded a divergent color map.
const getSeverityColor = (severity: VitalPointSeverity): string =>
  hexColorToCSS(getVitalPointSeverityColor(severity));

/**
 * VitalPointOverlayControlsPure Component
 * Pure DOM version - renders directly without Three.js Html wrapper
 */
export const VitalPointOverlayControlsPure: React.FC<
  VitalPointOverlayControlsPureProps
> = ({
  visible,
  onVisibleChange,
  severityFilters,
  onSeverityFiltersChange,
  regionFilter,
  onRegionFilterChange,
  searchQuery: externalSearchQuery,
  onSearchQueryChange,
  showLabels,
  onShowLabelsChange,
  animated,
  onAnimatedChange,
  scale,
  onScaleChange,
  isMobile = false,
  screenPosition,
}) => {
  const [expanded, setExpanded] = useState(false);

  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const searchQuery = externalSearchQuery ?? internalSearchQuery;
  const setSearchQuery = onSearchQueryChange ?? setInternalSearchQuery;

  const stats = useMemo(() => getVitalPointsStats(), []);

  const defaultPosition: {
    top?: string;
    left?: string;
    right?: string;
    bottom?: string;
  } = useMemo(
    () => ({
      top: isMobile ? "180px" : "220px",
      left: isMobile ? "10px" : "20px",
    }),
    [isMobile],
  );

  const finalPosition = screenPosition ?? defaultPosition;

  const filteredCount = useMemo(() => {
    let points = [...KOREAN_VITAL_POINTS];

    if (severityFilters.length > 0) {
      points = points.filter((vp) => severityFilters.includes(vp.severity));
    }

    if (regionFilter !== "all") {
      if (regionFilter === "arms") {
        points = points.filter(
          (vp) =>
            vp.id.startsWith("arm_left_") || vp.id.startsWith("arm_right_"),
        );
      } else if (regionFilter === "legs") {
        points = points.filter(
          (vp) =>
            vp.id.startsWith("leg_left_") || vp.id.startsWith("leg_right_"),
        );
      } else {
        const prefix = `${regionFilter}_`;
        points = points.filter((vp) => vp.id.startsWith(prefix));
      }
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      points = points.filter(
        (vp) =>
          vp.names.korean.toLowerCase().includes(query) ||
          vp.names.english.toLowerCase().includes(query) ||
          vp.names.romanized.toLowerCase().includes(query) ||
          vp.id.toLowerCase().includes(query),
      );
    }

    return points.length;
  }, [severityFilters, regionFilter, searchQuery]);

  const toggleSeverityFilter = useCallback(
    (severity: VitalPointSeverity) => {
      const newFilters = severityFilters.includes(severity)
        ? severityFilters.filter((s) => s !== severity)
        : [...severityFilters, severity];
      onSeverityFiltersChange(newFilters);
    },
    [severityFilters, onSeverityFiltersChange],
  );

  const severityOptions: VitalPointSeverity[] = [
    VitalPointSeverity.LETHAL,
    VitalPointSeverity.CRITICAL,
    VitalPointSeverity.MAJOR,
    VitalPointSeverity.MODERATE,
    VitalPointSeverity.MINOR,
  ];

  const regionOptions: {
    value: BodyRegionFilter;
    label: string;
    korean: string;
  }[] = [
    labelFromMessage("vitalPoint.regionAll"),
    labelFromMessage("vitalPoint.regionHead"),
    labelFromMessage("vitalPoint.regionTorso"),
    labelFromMessage("vitalPoint.regionArms"),
    labelFromMessage("vitalPoint.regionLegs"),
  ];

  // Mobile panels must fit between the HUD bands and scroll internally: a
  // 280 px panel anchored 180 px from the top overflowed a short landscape
  // viewport and hid its own filters behind the bottom controls.
  const panelWidth = isMobile ? 280 : 350;
  const buttonHeight = isMobile ? 32 : 36;
  const fontSize = isMobile ? 11 : 13;
  const smallFontSize = isMobile ? 9 : 10;

  return (
    <div
      style={{
        position: "absolute",
        top: finalPosition.top,
        left: finalPosition.left,
        right: finalPosition.right,
        bottom: finalPosition.bottom,
        width: panelWidth,
        maxWidth: isMobile ? "calc(100% - 16px)" : undefined,
        maxHeight: isMobile ? "100%" : undefined,
        overflowY: isMobile ? "auto" : undefined,
        overflowX: isMobile ? "hidden" : undefined,
        overscrollBehavior: isMobile ? "contain" : undefined,
        boxSizing: isMobile ? "border-box" : undefined,
        background: `${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK)}f0`,
        border: `2px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
        borderRadius: "12px",
        padding: isMobile ? "12px" : "16px",
        fontFamily: FONT_FAMILY.KOREAN,
        color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
        boxShadow: `0 0 30px ${hexColorToCSS(
          KOREAN_COLORS.PRIMARY_CYAN,
        )}40, inset 0 0 20px ${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK)}80`,
        transition: "all 0.3s ease",
        pointerEvents: "all",
        zIndex: Z_INDEX.MODAL,
      }}
      data-testid="vital-point-overlay-controls"
    >
      {/* Header with toggle */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          paddingBottom: "12px",
          borderBottom: `1px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}40`,
          background: `linear-gradient(90deg, ${hexColorToCSS(
            KOREAN_COLORS.UI_BACKGROUND_DARK,
          )}00 0%, ${hexColorToCSS(
            KOREAN_COLORS.PRIMARY_CYAN,
          )}10 50%, ${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK)}00 100%)`,
        }}
      >
        <div>
          <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: "bold" }}>
            급소 오버레이 | Vital Points
          </div>
          <div
            style={{
              fontSize: smallFontSize,
              color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY),
              marginTop: "2px",
            }}
          >
            {filteredCount} / {stats.total} 표시 | Showing
          </div>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: `linear-gradient(135deg, ${hexColorToCSS(
              KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
            )} 0%, ${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK)} 100%)`,
            border: `2px solid ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}`,
            borderRadius: "6px",
            padding: "8px 14px",
            color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
            fontSize,
            cursor: "pointer",
            transition: "all 0.2s ease",
            boxShadow: `0 2px 8px ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}30`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.05)";
            e.currentTarget.style.boxShadow = `0 4px 12px ${hexColorToCSS(
              KOREAN_COLORS.PRIMARY_CYAN,
            )}50`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = `0 2px 8px ${hexColorToCSS(
              KOREAN_COLORS.PRIMARY_CYAN,
            )}30`;
          }}
          data-testid="toggle-expand-button"
        >
          {expanded ? "▼" : "▶"}
        </button>
      </div>

      {/* Main toggle */}
      <div style={{ marginBottom: "14px" }}>
        <button
          onClick={() => onVisibleChange(!visible)}
          style={{
            width: "100%",
            height: buttonHeight,
            background: visible
              ? `linear-gradient(135deg, ${hexColorToCSS(
                  KOREAN_COLORS.ACCENT_GOLD,
                )} 0%, ${hexColorToCSS(KOREAN_COLORS.SECONDARY_YELLOW)} 100%)`
              : `linear-gradient(135deg, ${hexColorToCSS(
                  KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                )} 0%, ${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_DARK)} 100%)`,
            border: `2px solid ${
              visible
                ? hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD)
                : hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)
            }`,
            borderRadius: "8px",
            color: visible ? hexColorToCSS(KOREAN_COLORS.KOREAN_BLACK) : hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
            fontSize: isMobile ? 13 : 15,
            fontWeight: "bold",
            cursor: "pointer",
            transition: "all 0.3s ease",
            boxShadow: visible
              ? `0 4px 16px ${hexColorToCSS(
                  KOREAN_COLORS.ACCENT_GOLD,
                )}60, inset 0 2px 4px ${hexToRgbaString(KOREAN_COLORS.TEXT_PRIMARY, 0.2)}`
              : `0 2px 8px ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}30`,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow = visible
              ? `0 6px 20px ${hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD)}80`
              : `0 4px 12px ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}50`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = visible
              ? `0 4px 16px ${hexColorToCSS(KOREAN_COLORS.ACCENT_GOLD)}60`
              : `0 2px 8px ${hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN)}30`;
          }}
          data-testid="toggle-visibility-button"
        >
          {visible ? "✓ 활성화 | Enabled" : "비활성화 | Disabled"}
        </button>
      </div>

      {/* Expanded controls */}
      {expanded && visible && (
        <>
          {/* Severity filters */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize,
                marginBottom: "8px",
                color: hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN),
                fontWeight: "600",
                textTransform: "uppercase",
                letterSpacing: "1px",
              }}
            >
              심각도 필터 | Severity Filter
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              {severityOptions.map((severity) => {
                const isActive = severityFilters.includes(severity);
                const severityColor = getSeverityColor(severity);
                return (
                  <button
                    key={severity}
                    onClick={() => toggleSeverityFilter(severity)}
                    style={{
                      background: isActive
                        ? `linear-gradient(135deg, ${severityColor} 0%, ${severityColor}cc 100%)`
                        : `${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_MEDIUM)}`,
                      border: `2px solid ${severityColor}`,
                      borderRadius: "6px",
                      padding: "6px 12px",
                      color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
                      fontSize: smallFontSize,
                      cursor: "pointer",
                      opacity: isActive ? 1 : 0.6,
                      transition: "all 0.2s ease",
                      fontWeight: isActive ? "bold" : "normal",
                      boxShadow: isActive
                        ? `0 2px 8px ${severityColor}50`
                        : "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = "1";
                      e.currentTarget.style.transform = "scale(1.05)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = isActive ? "1" : "0.6";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                    data-testid={`severity-filter-${severity}`}
                  >
                    {SEVERITY_LABELS[severity]
                      ? formatBilingual(SEVERITY_LABELS[severity])
                      : severity}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region filter */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize,
                marginBottom: "8px",
                color: hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN),
                fontWeight: "600",
                textTransform: "uppercase",
                letterSpacing: "1px",
              }}
            >
              부위 필터 | Region Filter
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              {regionOptions.map((option) => {
                const isActive = regionFilter === option.value;
                return (
                  <button
                    key={option.value}
                    onClick={() => onRegionFilterChange(option.value)}
                    style={{
                      background: isActive
                        ? `linear-gradient(135deg, ${hexColorToCSS(
                            KOREAN_COLORS.PRIMARY_CYAN,
                          )} 0%, ${hexColorToCSS(KOREAN_COLORS.ACCENT_BLUE)} 100%)`
                        : `${hexColorToCSS(KOREAN_COLORS.UI_BACKGROUND_MEDIUM)}`,
                      border: `2px solid ${hexColorToCSS(
                        KOREAN_COLORS.PRIMARY_CYAN,
                      )}`,
                      borderRadius: "6px",
                      padding: "6px 12px",
                      color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
                      fontSize: smallFontSize,
                      cursor: "pointer",
                      opacity: isActive ? 1 : 0.6,
                      transition: "all 0.2s ease",
                      fontWeight: isActive ? "bold" : "normal",
                      boxShadow: isActive
                        ? `0 2px 8px ${hexColorToCSS(
                            KOREAN_COLORS.PRIMARY_CYAN,
                          )}50`
                        : "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = "1";
                      e.currentTarget.style.transform = "scale(1.05)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = isActive ? "1" : "0.6";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                    data-testid={`region-filter-${option.value}`}
                  >
                    {option.korean} | {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search box with clear button */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize,
                marginBottom: "8px",
                color: hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN),
                fontWeight: "600",
                textTransform: "uppercase",
                letterSpacing: "1px",
              }}
            >
              {t("vitalPoint.search")}
            </div>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="급소 이름... | Point name..."
                style={{
                  width: "100%",
                  height: buttonHeight,
                  background: `${hexColorToCSS(
                    KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                  )}`,
                  border: `2px solid ${hexColorToCSS(
                    KOREAN_COLORS.PRIMARY_CYAN,
                  )}40`,
                  borderRadius: "8px",
                  padding: "0 40px 0 14px", // Add right padding for clear button
                  color: hexColorToCSS(KOREAN_COLORS.TEXT_PRIMARY),
                  fontSize,
                  fontFamily: FONT_FAMILY.KOREAN,
                  transition: "all 0.2s ease",
                  outline: "none",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = hexColorToCSS(
                    KOREAN_COLORS.PRIMARY_CYAN,
                  );
                  e.currentTarget.style.boxShadow = `0 0 12px ${hexColorToCSS(
                    KOREAN_COLORS.PRIMARY_CYAN,
                  )}40`;
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = `${hexColorToCSS(
                    KOREAN_COLORS.PRIMARY_CYAN,
                  )}40`;
                  e.currentTarget.style.boxShadow = "none";
                }}
                data-testid="search-input"
              />
              {/* Clear button */}
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  style={{
                    position: "absolute",
                    right: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY),
                    cursor: "pointer",
                    fontSize: "16px",
                    padding: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "4px",
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = hexColorToCSS(
                      KOREAN_COLORS.ACCENT_RED,
                    );
                    e.currentTarget.style.background = `${hexColorToCSS(
                      KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                    )}`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = hexColorToCSS(
                      KOREAN_COLORS.TEXT_SECONDARY,
                    );
                    e.currentTarget.style.background = "transparent";
                  }}
                  data-testid="search-clear-button"
                  title={t("search.clear")}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Display options */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize,
                marginBottom: "8px",
                color: hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN),
                fontWeight: "600",
                textTransform: "uppercase",
                letterSpacing: "1px",
              }}
            >
              {t("vitalPoint.displayOptions")}
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => onShowLabelsChange(e.target.checked)}
                  style={{
                    width: "16px",
                    height: "16px",
                    accentColor: hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN),
                  }}
                  data-testid="show-labels-checkbox"
                />
                <span style={{ fontSize }}>{t("vitalPoint.showLabels")}</span>
              </label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={animated}
                  onChange={(e) => onAnimatedChange(e.target.checked)}
                  style={{
                    width: "16px",
                    height: "16px",
                    accentColor: hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN),
                  }}
                  data-testid="animated-checkbox"
                />
                <span style={{ fontSize }}>{t("vitalPoint.animations")}</span>
              </label>
            </div>
          </div>

          {/* Reset filters button */}
          {(severityFilters.length > 0 ||
            regionFilter !== "all" ||
            searchQuery !== "") && (
            <div style={{ marginBottom: "14px" }}>
              <button
                onClick={() => {
                  onSeverityFiltersChange([]);
                  onRegionFilterChange("all");
                  setSearchQuery("");
                }}
                style={{
                  width: "100%",
                  height: buttonHeight - 4,
                  background: `${hexColorToCSS(
                    KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                  )}`,
                  border: `2px solid ${hexColorToCSS(
                    KOREAN_COLORS.ACCENT_ORANGE,
                  )}`,
                  borderRadius: "6px",
                  color: hexColorToCSS(KOREAN_COLORS.ACCENT_ORANGE),
                  fontSize: smallFontSize,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  fontWeight: "bold",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = `${hexColorToCSS(
                    KOREAN_COLORS.ACCENT_ORANGE,
                  )}20`;
                  e.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = `${hexColorToCSS(
                    KOREAN_COLORS.UI_BACKGROUND_MEDIUM,
                  )}`;
                  e.currentTarget.style.transform = "translateY(0)";
                }}
                data-testid="reset-filters-button"
              >
                🔄 {t("vitalPoint.resetFilters")}
              </button>
            </div>
          )}

          {/* Scale slider */}
          <div>
            <div
              style={{
                fontSize,
                marginBottom: "6px",
                color: hexColorToCSS(KOREAN_COLORS.ACCENT_CYAN),
              }}
            >
              {t("vitalPoint.scale")}: {scale.toFixed(1)}x
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={scale}
              onChange={(e) => onScaleChange(parseFloat(e.target.value))}
              style={{
                width: "100%",
                accentColor: hexColorToCSS(KOREAN_COLORS.PRIMARY_CYAN),
              }}
              data-testid="scale-slider"
            />
          </div>

          {/* Statistics */}
          <div
            style={{
              marginTop: "12px",
              paddingTop: "12px",
              borderTop: `1px solid ${hexColorToCSS(
                KOREAN_COLORS.PRIMARY_CYAN,
              )}40`,
              fontSize: smallFontSize,
              color: hexColorToCSS(KOREAN_COLORS.TEXT_SECONDARY),
            }}
          >
            <div>
              {getMessage("vitalPoint.regionHead").korean}: {stats.byRegion.head} | {getMessage("vitalPoint.regionTorso").korean}: {stats.byRegion.torso}
            </div>
            <div>
              {getMessage("vitalPoint.regionArms").korean}: {stats.byRegion.arms} | {getMessage("vitalPoint.regionLegs").korean}: {stats.byRegion.legs}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VitalPointOverlayControlsPure;
