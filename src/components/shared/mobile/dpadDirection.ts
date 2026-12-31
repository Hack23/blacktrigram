/**
 * Shared 8-way direction geometry for every mobile movement pad.
 *
 * `MobileControlsPure` (combat HUD / training) and the legacy drei
 * `VirtualDPad` previously duplicated their own direction tables, angle
 * maths and button layouts — and drifted apart (different glyphs, different
 * overlap bugs). This module is the single source of truth for:
 *
 * - the `Direction` / `DPadEventType` types,
 * - the clockwise-from-up direction table (angle, glyphs, labels),
 * - converting a thumb offset from the pad centre into a direction, with a
 *   deadzone and angular hysteresis so a sliding thumb does not flicker
 *   between adjacent sectors at a boundary,
 * - clamping a thumb offset to the pad radius and positioning sector
 *   indicators on the pad circle.
 *
 * All of it is pure and DOM-free so it can be unit-tested exhaustively.
 *
 * @module components/shared/mobile/dpadDirection
 * @category Mobile Controls
 * @korean 방향패드방향계산
 */

/** 8 directions for movement control, clockwise starting from up. */
export type Direction =
  | "up"
  | "up-right"
  | "right"
  | "down-right"
  | "down"
  | "down-left"
  | "left"
  | "up-left";

/** Event type for D-Pad interactions. */
export type DPadEventType = "start" | "end";

export interface DirectionConfig {
  readonly direction: Direction;
  /** Degrees clockwise from straight up (up = 0, right = 90, down = 180). */
  readonly angleDeg: number;
  /** Compact sector glyph used by the pure-DOM pad. */
  readonly symbol: string;
  /** Arrow glyph used by the legacy drei pad. */
  readonly arrow: string;
  /** Korean word for the direction (for bilingual labels). */
  readonly korean: string;
  /** English label for ARIA / screen readers. */
  readonly englishLabel: string;
}

/**
 * Direction table, clockwise from up. `angleDeg` is the bearing used by
 * {@link directionFromOffset} and {@link offsetForDirection}.
 */
export const DIRECTIONS: readonly DirectionConfig[] = [
  { direction: "up", angleDeg: 0, symbol: "▲", arrow: "↑", korean: "위", englishLabel: "Up" },
  { direction: "up-right", angleDeg: 45, symbol: "◥", arrow: "↗", korean: "오른쪽 위", englishLabel: "Up Right" },
  { direction: "right", angleDeg: 90, symbol: "▶", arrow: "→", korean: "오른쪽", englishLabel: "Right" },
  { direction: "down-right", angleDeg: 135, symbol: "◢", arrow: "↘", korean: "오른쪽 아래", englishLabel: "Down Right" },
  { direction: "down", angleDeg: 180, symbol: "▼", arrow: "↓", korean: "아래", englishLabel: "Down" },
  { direction: "down-left", angleDeg: 225, symbol: "◣", arrow: "↙", korean: "왼쪽 아래", englishLabel: "Down Left" },
  { direction: "left", angleDeg: 270, symbol: "◀", arrow: "←", korean: "왼쪽", englishLabel: "Left" },
  { direction: "up-left", angleDeg: 315, symbol: "◤", arrow: "↖", korean: "왼쪽 위", englishLabel: "Up Left" },
] as const;

const CONFIG_BY_DIRECTION: ReadonlyMap<Direction, DirectionConfig> = new Map(
  DIRECTIONS.map((config) => [config.direction, config]),
);

export function getDirectionConfig(direction: Direction): DirectionConfig {
  // DIRECTIONS is exhaustive over Direction, so the lookup cannot miss.
  return CONFIG_BY_DIRECTION.get(direction) as DirectionConfig;
}

/** Keyboard keys that drive the pad, mapped to a compass part. */
const KEY_TO_PART: Readonly<Record<string, "up" | "down" | "left" | "right">> =
  {
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down",
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right",
  };

/**
 * Resolve a keyboard key (`ArrowUp`, `w`, …) to a pad direction, combining
 * nothing itself — callers track the held-key set (see `useSlidingPad`) so
 * `W`+`D` together yield `up-right`. Returns `null` for non-pad keys and
 * for opposing keys held together (`W`+`S` cancels out).
 */
export function directionFromKeys(
  heldKeys: Iterable<string>,
): Direction | null {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  for (const key of heldKeys) {
    const part = KEY_TO_PART[key.toLowerCase()];
    if (part === "up") up = true;
    else if (part === "down") down = true;
    else if (part === "left") left = true;
    else if (part === "right") right = true;
  }
  if (up && down) {
    up = false;
    down = false;
  }
  if (left && right) {
    left = false;
    right = false;
  }
  if (up && right) return "up-right";
  if (up && left) return "up-left";
  if (down && right) return "down-right";
  if (down && left) return "down-left";
  if (up) return "up";
  if (down) return "down";
  if (left) return "left";
  if (right) return "right";
  return null;
}

/** True when `key` is one of the pad's keyboard controls. */
export function isPadKey(key: string): boolean {
  return key.toLowerCase() in KEY_TO_PART;
}

export interface DirectionFromOffsetOptions {
  /** Ignore offsets shorter than this many CSS px (default: 0). */
  readonly deadzonePx?: number;
  /**
   * Currently active direction. When the thumb is still within this
   * sector widened by `hysteresisDeg` on both sides, it is kept instead of
   * flickering to the neighbour — the thumb slides *through* boundaries
   * constantly while steering, so an exact 22.5° split feels sticky-noisy.
   */
  readonly previous?: Direction | null;
  /** Extra degrees of sector width granted to `previous` (default: 0). */
  readonly hysteresisDeg?: number;
}

const FULL_CIRCLE_DEG = 360;
const SECTOR_DEG = FULL_CIRCLE_DEG / DIRECTIONS.length; // 45

function normalizeDeg(deg: number): number {
  return ((deg % FULL_CIRCLE_DEG) + FULL_CIRCLE_DEG) % FULL_CIRCLE_DEG;
}

function angularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return Math.min(diff, FULL_CIRCLE_DEG - diff);
}

/**
 * Bearing of an offset from the pad centre, degrees clockwise from up:
 * `(0, -1)` → 0 (up), `(1, 0)` → 90 (right), `(0, 1)` → 180 (down).
 */
export function bearingDeg(dx: number, dy: number): number {
  return normalizeDeg((Math.atan2(dx, -dy) * 180) / Math.PI);
}

/**
 * Convert a thumb offset (CSS px from pad centre, y growing downwards)
 * into one of the 8 directions, or `null` inside the deadzone.
 *
 * Non-finite offsets resolve to `null` rather than a garbage direction —
 * jsdom and some synthetic events report `NaN` coordinates.
 */
export function directionFromOffset(
  dx: number,
  dy: number,
  options: DirectionFromOffsetOptions = {},
): Direction | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;

  const deadzonePx = Math.max(0, options.deadzonePx ?? 0);
  if (Math.hypot(dx, dy) < deadzonePx) return null;
  if (dx === 0 && dy === 0) return null;

  const bearing = bearingDeg(dx, dy);

  const hysteresisDeg = Math.min(
    SECTOR_DEG / 2,
    Math.max(0, options.hysteresisDeg ?? 0),
  );
  const previous = options.previous ?? null;
  if (hysteresisDeg > 0 && previous) {
    const previousBearing = getDirectionConfig(previous).angleDeg;
    if (
      angularDistanceDeg(bearing, previousBearing) <=
      SECTOR_DEG / 2 + hysteresisDeg
    ) {
      return previous;
    }
  }

  const index =
    Math.round(bearing / SECTOR_DEG) % DIRECTIONS.length;
  return (DIRECTIONS[index] as DirectionConfig).direction;
}

/**
 * Clamp an offset to a maximum radius (the thumb nub stops at the pad
 * edge even when the finger slides beyond it under pointer capture).
 */
export function clampOffsetToRadius(
  dx: number,
  dy: number,
  maxRadiusPx: number,
): { readonly x: number; readonly y: number } {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || maxRadiusPx <= 0) {
    return { x: 0, y: 0 };
  }
  const distance = Math.hypot(dx, dy);
  if (distance <= maxRadiusPx || distance === 0) return { x: dx, y: dy };
  const scale = maxRadiusPx / distance;
  return { x: dx * scale, y: dy * scale };
}

/** Offset from pad centre for a direction at `radiusPx` (sector visuals). */
export function offsetForDirection(
  direction: Direction,
  radiusPx: number,
): { readonly x: number; readonly y: number } {
  const { angleDeg } = getDirectionConfig(direction);
  const radian = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Math.cos(radian) * radiusPx,
    y: Math.sin(radian) * radiusPx,
  };
}
