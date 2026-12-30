/**
 * CareerScreen3D - Career record and match history screen.
 *
 * **Korean**: 경력 및 경기 기록 화면
 *
 * Dedicated screen for long-term progression: the persistent career
 * profile (level, XP, lifetime record, per-archetype stats) and the
 * recent match history. All data comes from the `useProgression` store
 * backed by `localStorage`.
 *
 * @module components/screens/career/CareerScreen3D
 * @category Career Screen
 * @korean 경력화면
 */

import { Canvas } from "@react-three/fiber";
import React, { useCallback, useLayoutEffect, useMemo } from "react";
import { useAudio } from "../../../audio/AudioProvider";
import { useProgression } from "../../../hooks/useProgression";
import { useWebGLContextLossHandler } from "../../../hooks/useWebGLContextLossHandler";
import { useWindowSize } from "../../../hooks/useWindowSize";
import { Z_INDEX } from "../../../types/LayoutTypes";
import { hexToRgbaString } from "../../../utils/colorUtils";
import { shouldUseMobileControls } from "../../../utils/deviceDetection";
import { getLayoutConstants } from "../../../utils/responsiveLayoutHelpers";
import { useKoreanTheme } from "../../shared/base/useKoreanTheme";
import { BackgroundScene3D } from "../../shared/three";
import { BackButton } from "../../shared/ui/BackButton";
import { VolumeControl } from "../../shared/ui/VolumeControl";
import { CareerSummary } from "./components/CareerSummaryOverlayHtml";
import { MatchHistory } from "./components/MatchHistoryOverlayHtml";

export interface CareerScreen3DProps {
  readonly onReturnToMenu: () => void;
  readonly width?: number;
  readonly height?: number;
}

/**
 * Three.js-based CareerScreen Component.
 */
export const CareerScreen3D: React.FC<CareerScreen3DProps> = ({
  onReturnToMenu,
  width: propWidth,
  height: propHeight,
}) => {
  useWebGLContextLossHandler({
    onContextLost: () => {
      console.warn("⚠️ WebGL context lost in CareerScreen");
    },
    onContextRestored: () => {
      console.log("✓ WebGL context restored in CareerScreen");
    },
    autoRestore: true,
  });

  const audio = useAudio();
  const { width, height } = useWindowSize();
  const { profile } = useProgression();

  const screenWidth = propWidth ?? width;
  const screenHeight = propHeight ?? height;

  const isMobile = shouldUseMobileControls();

  const layoutConstants = useMemo(
    () => getLayoutConstants(screenWidth),
    [screenWidth],
  );

  const theme = useKoreanTheme({
    variant: "primary",
    size: "md",
    isMobile,
  });

  const scrollbarStyle = useMemo(
    () => ({
      __html: `
      .career-scrollbar::-webkit-scrollbar {
        width: 12px !important;
        display: block !important;
      }
      .career-scrollbar::-webkit-scrollbar-track {
        background: ${hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.8)};
        border-radius: 6px;
      }
      .career-scrollbar::-webkit-scrollbar-thumb {
        background: ${hexToRgbaString(theme.colors.ACCENT_GOLD, 1)};
        border-radius: 6px;
        border: 2px solid ${hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.8)};
      }
      .career-scrollbar::-webkit-scrollbar-thumb:hover {
        background: ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 1)};
      }
    `,
    }),
    [theme],
  );

  const colors = useMemo(
    () => ({
      background: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.95),
      headerBg: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.9),
      borderGold: hexToRgbaString(theme.colors.ACCENT_GOLD, 0.8),
      textPrimary: `#${theme.colors.TEXT_PRIMARY.toString(16).padStart(6, "0")}`,
      textSecondary: `#${theme.colors.TEXT_SECONDARY.toString(16).padStart(6, "0")}`,
      accentGold: `#${theme.colors.ACCENT_GOLD.toString(16).padStart(6, "0")}`,
    }),
    [theme],
  );

  // The Escape shortcut must be live as soon as the screen commits.
  useLayoutEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key.toLowerCase() === "m") {
        event.preventDefault();
        try {
          audio.playSFX("menu_back");
        } catch {
          // Menu SFX is non-critical; returning must not depend on audio.
        }
        onReturnToMenu();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [audio, onReturnToMenu]);

  const handleBack = useCallback(() => {
    try {
      audio.playSFX("menu_back");
    } catch {
      // Audio is optional.
    }
    onReturnToMenu();
  }, [audio, onReturnToMenu]);

  return (
    <div
      data-testid="career-screen"
      style={{
        width: screenWidth,
        height: screenHeight,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Volume Control - outside Canvas to maintain AudioProvider context */}
      <VolumeControl position="top-right" compact={isMobile} />

      {/* Three.js Canvas for 3D background */}
      <Canvas
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: Z_INDEX.ARENA,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        camera={{ position: [0, 5, 10], fov: 75 }}
        onCreated={({ gl }) => {
          gl.setClearColor(theme.colors.UI_BACKGROUND_DARK, 1);
        }}
      >
        <BackgroundScene3D theme="philosophy" />
      </Canvas>

      {/* UI Overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: Z_INDEX.HUD,
        }}
        data-testid="career-hud-overlay"
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            color: colors.textPrimary,
            fontFamily: theme.koreanTypography.fontFamily,
            lineHeight: theme.koreanTypography.lineHeight,
            pointerEvents: "auto",
          }}
        >
          {/* Header */}
          <div
            style={{
              height: `${layoutConstants.headerHeight}px`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: colors.headerBg,
              borderBottom: `3px solid ${colors.borderGold}`,
              padding: `${layoutConstants.padding}px`,
              position: "relative",
            }}
            data-testid="career-header"
          >
            <h1
              style={{
                fontSize: isMobile ? "28px" : "36px",
                fontWeight: "bold",
                color: colors.accentGold,
                margin: 0,
                textShadow: `0 0 15px ${hexToRgbaString(
                  theme.colors.ACCENT_GOLD,
                  0.6,
                )}`,
              }}
            >
              경력 | Career
            </h1>
            <p
              style={{
                fontSize: isMobile ? "14px" : "18px",
                color: colors.textSecondary,
                margin: "8px 0 0 0",
              }}
            >
              Combat Record &amp; Progression
            </p>
          </div>

          <style dangerouslySetInnerHTML={scrollbarStyle} />

          {/* Scrollable content */}
          <div
            className="career-scrollbar"
            style={{
              flex: 1,
              overflowY: "auto",
              overflowX: "hidden",
              padding: `${layoutConstants.padding}px`,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
            data-testid="career-content"
          >
            <CareerSummary profile={profile} isMobile={isMobile} />
            <MatchHistory history={profile.history} isMobile={isMobile} />
          </div>

          {/* Footer with return button */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              padding: "12px",
              background: colors.headerBg,
              borderTop: `2px solid ${colors.borderGold}`,
            }}
          >
            <BackButton
              onClick={handleBack}
              korean="돌아가기"
              english="Back"
              isMobile={isMobile}
              testId="career-back-button"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareerScreen3D;
