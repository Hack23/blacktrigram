/**
 * ControlsGuide Component - In-game controls reference
 * 
 * Features:
 * - Complete combat controls listing
 * - Korean/English bilingual labels
 * - Cyberpunk Korean theming via useKoreanTheme
 * - Organized by action type
 * 
 * Refactored to use useKoreanTheme for consistent theming.
 */

import React from "react";
import { useAudio } from "../../../../../audio/AudioProvider";
import { useKoreanTheme } from "../../../../shared/base/useKoreanTheme";
import { hexToRgbaString } from "../../../../../utils/colorUtils";

export interface ControlsGuideProps {
  readonly onClose: () => void;
  readonly isMobile: boolean;
}

interface ControlMapping {
  readonly key: string;
  readonly actionKorean: string;
  readonly actionEnglish: string;
}

const CONTROL_MAPPINGS: ControlMapping[] = [
  { key: "WASD / ←↑↓→", actionKorean: "이동", actionEnglish: "Movement" },
  { key: "1-8", actionKorean: "팔괘 자세", actionEnglish: "Trigram Stances" },
  { key: "Q E R T Y F G Z X C", actionKorean: "기술 실행", actionEnglish: "Techniques" },
  { key: "Space", actionKorean: "공격", actionEnglish: "Attack" },
  { key: "B", actionKorean: "방어", actionEnglish: "Defend" },
  { key: "V", actionKorean: "급소 표시", actionEnglish: "Vital Points Overlay" },
  { key: "H", actionKorean: "발 바꿈", actionEnglish: "Switch Lead Foot" },
  { key: "Shift + WASD", actionKorean: "전술보법", actionEnglish: "Tactical Step" },
  { key: "Ctrl + WASD", actionKorean: "보법", actionEnglish: "Circle / Slide" },
  { key: "Alt + WASD", actionKorean: "미끄럼보", actionEnglish: "Slide" },
  { key: "Shift + Ctrl + WASD", actionKorean: "축족회전·섞음보", actionEnglish: "Pivot / Shuffle" },
  { key: "ESC / M", actionKorean: "일시정지", actionEnglish: "Pause" },
];

/**
 * ControlsGuide - In-game controls reference overlay
 * Uses useKoreanTheme for consistent styling.
 */
export const ControlsGuide: React.FC<ControlsGuideProps> = ({
  onClose,
  isMobile,
}) => {
  const audio = useAudio();
  const theme = useKoreanTheme({ variant: "primary", size: "md", isMobile });

  return (
    <div
      data-testid="controls-guide"
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        padding: isMobile ? "24px" : "32px",
        backgroundColor: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 0.95),
        border: `2px solid ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 0.8)}`,
        borderRadius: "12px",
        minWidth: isMobile ? "280px" : "400px",
        maxHeight: isMobile ? "70vh" : "80vh",
        overflow: "auto",
        boxShadow: `0 0 30px ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 0.3)}`,
        zIndex: 1000,
      }}
    >
      {/* Title */}
      <h2
        data-testid="controls-title"
        style={{
          fontSize: isMobile ? "20px" : "24px",
          color: hexToRgbaString(theme.colors.ACCENT_GOLD, 1),
          fontFamily: theme.fontFamily.KOREAN,
          fontWeight: "bold",
          margin: "0 0 24px 0",
          textAlign: "center",
          textShadow: `0 0 10px ${hexToRgbaString(theme.colors.ACCENT_GOLD, 0.4)}`,
        }}
      >
        조작법 | Controls
      </h2>

      {/* Controls List */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: isMobile ? "12px" : "16px",
        }}
      >
        {CONTROL_MAPPINGS.map((control, index) => (
          <div
            key={index}
            data-testid={`control-item-${index}`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: isMobile ? "10px" : "12px",
              backgroundColor: hexToRgbaString(theme.colors.UI_BACKGROUND_MEDIUM, 0.5),
              border: `1px solid ${hexToRgbaString(theme.colors.PRIMARY_CYAN, 0.3)}`,
              borderRadius: "6px",
            }}
          >
            <div
              style={{
                flex: 1,
                fontSize: isMobile ? "12px" : "14px",
                color: hexToRgbaString(theme.colors.PRIMARY_CYAN, 1),
                fontFamily: theme.fontFamily.KOREAN,
                fontWeight: "bold",
              }}
            >
              {control.actionKorean}
              <br />
              <span
                style={{
                  fontSize: isMobile ? "11px" : "13px",
                  color: hexToRgbaString(theme.colors.TEXT_SECONDARY, 1),
                  fontWeight: "normal",
                }}
              >
                {control.actionEnglish}
              </span>
            </div>
            <div
              style={{
                padding: isMobile ? "6px 12px" : "8px 16px",
                fontSize: isMobile ? "12px" : "14px",
                color: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 1),
                backgroundColor: hexToRgbaString(theme.colors.ACCENT_GOLD, 1),
                fontFamily: theme.fontFamily.MONO,
                fontWeight: "bold",
                borderRadius: "4px",
                textAlign: "center",
                minWidth: isMobile ? "80px" : "100px",
              }}
            >
              {control.key}
            </div>
          </div>
        ))}
      </div>

      {/* Additional Tips */}
      <div
        data-testid="controls-tips"
        style={{
          marginTop: isMobile ? "20px" : "24px",
          padding: isMobile ? "12px" : "16px",
          backgroundColor: hexToRgbaString(theme.colors.UI_BACKGROUND_MEDIUM, 0.3),
          border: `1px solid ${hexToRgbaString(theme.colors.ACCENT_GOLD, 0.3)}`,
          borderRadius: "6px",
        }}
      >
        <h3
          style={{
            fontSize: isMobile ? "14px" : "16px",
            color: hexToRgbaString(theme.colors.ACCENT_GOLD, 1),
            fontFamily: theme.fontFamily.KOREAN,
            fontWeight: "bold",
            margin: "0 0 8px 0",
          }}
        >
          💡 팁 | Tips
        </h3>
        <p
          style={{
            fontSize: isMobile ? "12px" : "14px",
            color: hexToRgbaString(theme.colors.TEXT_SECONDARY, 1),
            fontFamily: theme.fontFamily.KOREAN,
            margin: 0,
            lineHeight: "1.6",
          }}
        >
          • 각 팔괘 자세는 고유한 기술과 장점이 있습니다
          <br />
          • Each trigram stance has unique techniques and advantages
          <br />
          <br />
          • 적절한 타이밍에 방어하면 반격 기회를 얻습니다
          <br />
          • Perfect timing on defense creates counter opportunities
        </p>
      </div>

      {/* Close Button */}
      <button
        onClick={() => {
          audio.playSFX("menu_back");
          onClose();
        }}
        onMouseEnter={() => audio.playSFX("menu_hover")}
        data-testid="controls-close-button"
        style={{
          marginTop: isMobile ? "20px" : "24px",
          width: "100%",
          padding: isMobile ? "10px" : "12px",
          fontSize: isMobile ? "14px" : "16px",
          backgroundColor: hexToRgbaString(theme.colors.PRIMARY_CYAN, 1),
          color: hexToRgbaString(theme.colors.UI_BACKGROUND_DARK, 1),
          border: "none",
          borderRadius: "6px",
          fontFamily: theme.fontFamily.KOREAN,
          fontWeight: "bold",
          cursor: "pointer",
          transition: "all 0.2s ease",
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.backgroundColor = hexToRgbaString(
            theme.colors.ACCENT_GOLD,
            1
          );
          e.currentTarget.style.transform = "scale(1.05)";
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.backgroundColor = hexToRgbaString(
            theme.colors.PRIMARY_CYAN,
            1
          );
          e.currentTarget.style.transform = "scale(1)";
        }}
      >
        닫기 | Close
      </button>
    </div>
  );
};

export default ControlsGuide;
