/**
 * useFitToHeight - Scales down a fixed-height container's content so it is
 * never visually clipped.
 *
 * Side HUD panels (left/right) have a fixed pixel height computed from the
 * viewport, while their content can be taller on short windows or compact
 * breakpoints. Instead of clipping content with `overflow: hidden`, this hook
 * measures content height against available height and returns a scale factor
 * (1 when content fits) that the caller applies as a CSS transform.
 *
 * Design notes:
 * - Returns scale = 1 in environments where measurement is unavailable
 *   (e.g. jsdom returns 0 for clientHeight/scrollHeight), so unit tests and
 *   SSR are unaffected.
 * - Re-measures when the content node resizes (ResizeObserver when
 *   available), on window resize, and whenever `deps` change (content
 *   updates from React).
 * - The scale only shrinks (never exceeds 1) to avoid blurry upscale.
 *
 * @module components/shared/ui/useFitToHeight
 * @korean 높이맞춤축소훅
 */

import { useCallback, useLayoutEffect, useState } from "react";

/**
 * Pure helper: compute the fit scale for the given measurements.
 *
 * @param availableHeight Content-box height available for the content
 * @param contentHeight Natural (unscaled) height of the content
 * @returns Scale factor in (0, 1]; 1 when content fits or measurement is invalid
 */
export function computeFitScale(
  availableHeight: number,
  contentHeight: number,
): number {
  if (
    !Number.isFinite(availableHeight) ||
    !Number.isFinite(contentHeight) ||
    availableHeight <= 0 ||
    contentHeight <= 0 ||
    contentHeight <= availableHeight
  ) {
    return 1;
  }
  // Round to 4 decimals to keep style strings stable and avoid churn.
  return Math.round((availableHeight / contentHeight) * 10000) / 10000;
}

/**
 * Measure `element` and return the fit scale for its content.
 * Exported for direct unit testing with mocked measurements.
 */
export function measureFitScale(element: HTMLElement | null): number {
  if (!element) return 1;
  return computeFitScale(element.clientHeight, element.scrollHeight);
}

/**
 * Hook that observes an element and returns the scale needed to fit its
 * content into its own client height.
 *
 * @param deps Re-measure trigger values (typically content identity/state)
 * @returns Scale factor in (0, 1]; 1 when content fits
 */
export function useFitToHeight(
  deps: readonly unknown[] = [],
): {
  scale: number;
  ref: (node: HTMLElement | null) => void;
  measure: () => void;
} {
  const [scale, setScale] = useState(1);
  const [node, setNode] = useState<HTMLElement | null>(null);

  const measure = useCallback(() => {
    const next = measureFitScale(node);
    setScale((prev) => (Math.abs(prev - next) > 0.0001 ? next : prev));
  }, [node]);

  // Re-measure whenever content deps change.
  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  // Observe container resizes (and content-driven size changes).
  useLayoutEffect(() => {
    if (!node) return;

    const onResize = () => measure();

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    observer?.observe(node);
    // Observe the first child too: content height changes come from children.
    const firstChild = node.firstElementChild as HTMLElement | null;
    if (observer && firstChild) observer.observe(firstChild);

    window.addEventListener("resize", onResize);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [node, measure]);

  const ref = useCallback((next: HTMLElement | null) => {
    setNode(next);
  }, []);

  return { scale, ref, measure };
}

export default useFitToHeight;
