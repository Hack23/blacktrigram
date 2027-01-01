/**
 * Display labels shared by the mobile training HUD components.
 *
 * Kept out of the components so React Fast Refresh keeps working (a module that
 * exports both components and helper constants cannot be hot-reloaded cleanly).
 *
 * @module components/screens/training/trainingMobileLabels
 * @category Training UI
 * @korean 훈련모바일라벨
 */

import type { TrainingMode } from "./components/TrainingModeSelectorOverlayHtml";

/** Short bilingual labels for the seven training modes. */
export const TRAINING_MODE_LABELS: Readonly<
  Record<TrainingMode, { readonly korean: string; readonly english: string }>
> = {
  basics: { korean: "기본", english: "Basics" },
  advanced: { korean: "고급", english: "Advanced" },
  free: { korean: "자유", english: "Free" },
  stance_training: { korean: "팔괘", english: "Stance" },
  vital_point: { korean: "급소", english: "Vital" },
  combo_practice: { korean: "연속", english: "Combo" },
  footwork: { korean: "보법", english: "Footwork" },
};

/** Format a session duration in seconds as `mm:ss`. */
export const formatSessionDuration = (seconds: number): string => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
};
