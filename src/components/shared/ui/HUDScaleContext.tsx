/* eslint-disable react-refresh/only-export-components -- context, provider, hook and helper are one colocated unit (cf. AudioProvider) */
/**
 * HUDScaleContext - Resolution-aware scaling for fixed-pixel HUD content.
 *
 * The side/top/bottom HUD containers already scale their *outer* geometry
 * (width, height, offsets) through `useHUDLayout` / `getHUDHeight` using the
 * `positionScale` multiplier. But many inner UI primitives (HealthBar,
 * StaminaBar, TechniqueCard, SpeedIndicatorHUD, ...) were authored with hard
 * pixel sizes (e.g. `250px`, `90px`) that never scaled with `positionScale`.
 * On high-end 4K displays the HUD frame grew but the content stayed tiny,
 * producing an inconsistent, uneven look.
 *
 * This context carries the active `scale` (the screen `positionScale`) down to
 * every HUD primitive so each can multiply its fixed pixel sizes by `scale`.
 * Components read it via `useHUDScale()` and scale with `scalePx()`.
 *
 * The default value is `1` when no provider is present, so components stay
 * fully usable in isolation and in existing unit tests (no provider => no
 * behaviour change).
 *
 * @module components/shared/ui/HUDScaleContext
 * @korean HUD크기조정컨텍스트 - 고해상도 화면을 위한 HUD 콘텐츠 스케일링
 */

import React, { createContext, useContext, useMemo } from "react";

/** Default scale used when rendered outside a HUDScaleProvider. */
export const DEFAULT_HUD_SCALE = 1;

/** Value exposed through the context. */
export interface HUDScaleContextValue {
  /** Multiplier applied to fixed-pixel HUD content sizes (>= 1). */
  readonly scale: number;
}

const HUDScaleContext = createContext<HUDScaleContextValue>({
  scale: DEFAULT_HUD_SCALE,
});

export interface HUDScaleProviderProps {
  /** Scale multiplier for fixed-pixel HUD content (typically the screen positionScale). */
  readonly scale: number;
  /** Child HUD elements that should inherit the scale. */
  readonly children: React.ReactNode;
}

/**
 * Provides a HUD scale multiplier to all descendant HUD primitives.
 *
 * Wrap the HUD overlay layer of a screen (combat, training, ...) once with this
 * provider using the screen's `positionScale`. Every nested HUD component then
 * renders its fixed-pixel content proportionally larger on large/4K displays.
 */
export const HUDScaleProvider: React.FC<HUDScaleProviderProps> = ({
  scale,
  children,
}) => {
  const value = useMemo<HUDScaleContextValue>(
    () => ({
      scale:
        Number.isFinite(scale) && scale > 0 ? scale : DEFAULT_HUD_SCALE,
    }),
    [scale],
  );

  return (
    <HUDScaleContext.Provider value={value}>
      {children}
    </HUDScaleContext.Provider>
  );
};

/**
 * Returns the active HUD scale multiplier (>= 1).
 * Returns {@link DEFAULT_HUD_SCALE} when used outside a HUDScaleProvider.
 */
export function useHUDScale(): number {
  return useContext(HUDScaleContext).scale;
}

/**
 * Scale a base pixel size by the active HUD scale, rounded to whole pixels.
 *
 * @param base - Base pixel size at scale 1 (e.g. 250 for a desktop health bar).
 * @param scale - Scale multiplier (usually from {@link useHUDScale}).
 * @returns Rounded, scaled pixel value.
 */
export function scalePx(base: number, scale: number): number {
  const safeScale =
    Number.isFinite(scale) && scale > 0 ? scale : DEFAULT_HUD_SCALE;
  return Math.round(base * safeScale);
}
