/**
 * Procedural surface and screen textures for the rooftop dojang props.
 *
 * Every hero prop outside the fight area (monitors, server racks, containers,
 * the heavy bag, banners, barrels, pylons…) used to be a flat vertex color.
 * These canvas painters build one shared 4x4 texture atlas — plus a matching
 * emissive atlas that only contains the glowing parts — so dozens of textured
 * props still cost a single draw call. Everything is drawn locally with the
 * fonts the UI already ships; no image is downloaded at runtime.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 경기장표면텍스처
 */

import * as THREE from "three";
import { FONT_FAMILY } from "../../../../../types/constants/typography";
import { hexToRgbaString } from "../../../../../utils/colorUtils";
import type { DojangArchitecture } from "./dojangArchitecture";

export const ATLAS_COLS = 4;
export const ATLAS_ROWS = 4;
export const ATLAS_TILE_PIXELS = 512;
export const ATLAS_PIXELS = ATLAS_COLS * ATLAS_TILE_PIXELS;

/** Atlas tiles, addressed by the prop geometry builder. */
export const ATLAS_TILES = {
  PANEL: 0,
  HAZARD: 1,
  DIAMOND: 2,
  WOOD: 3,
  LEATHER: 4,
  CONTAINER: 5,
  SCREEN_CODE: 6,
  SCREEN_MAP: 7,
  SCREEN_RADAR: 8,
  SERVER: 9,
  FAN: 10,
  BARREL: 11,
  BANNER: 12,
  KEYBOARD: 13,
  STONE: 14,
  GLASS_TOWER: 15,
} as const;

export type AtlasTile = (typeof ATLAS_TILES)[keyof typeof ATLAS_TILES];

/** UV rectangle of one tile. Canvas row 0 is the top of the image (flipY). */
export function getAtlasTileRect(index: number): {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
} {
  const col = ((index % ATLAS_COLS) + ATLAS_COLS) % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS) % ATLAS_ROWS;
  const u0 = col / ATLAS_COLS;
  const v1 = 1 - row / ATLAS_ROWS;
  return { u0, u1: u0 + 1 / ATLAS_COLS, v0: v1 - 1 / ATLAS_ROWS, v1 };
}

/** Colors and words painted into the atlas for one archetype. */
export interface ArenaAtlasTheme {
  readonly architecture: DojangArchitecture;
  readonly primaryColor: number;
  readonly accentColor: number;
  readonly mottoKorean: string;
  readonly secondaryText: string;
  readonly tertiaryText: string;
}

type Ctx = CanvasRenderingContext2D;

const css = (hex: number): string => `#${hex.toString(16).padStart(6, "0")}`;

/** Deterministic RNG so every device paints the same wear patterns. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function verticalGradient(ctx: Ctx, x: number, y: number, s: number, top: string, bottom: string): void {
  const gradient = ctx.createLinearGradient(x, y, x, y + s);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, s, s);
}

function scratches(ctx: Ctx, rng: () => number, x: number, y: number, s: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const sx = x + rng() * s;
    const sy = y + rng() * s;
    const len = 12 + rng() * 70;
    const angle = rng() * Math.PI;
    ctx.strokeStyle = rng() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.22)";
    ctx.lineWidth = 1 + rng() * 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    ctx.stroke();
  }
}

function speckle(ctx: Ctx, rng: () => number, x: number, y: number, s: number, count: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + rng() * s, y + rng() * s, 1 + rng() * 3, 1 + rng() * 3);
  }
}

/** Three horizontal bars (☰), the trigram mark used as a stencil/logo. */
function trigramBars(ctx: Ctx, cx: number, cy: number, w: number, color: string, vertical = false): void {
  ctx.fillStyle = color;
  const bar = w / 7;
  for (let i = -1; i <= 1; i++) {
    if (vertical) {
      ctx.fillRect(cx + i * bar * 2 - bar / 2, cy - w / 2, bar, w);
    } else {
      ctx.fillRect(cx - w / 2, cy + i * bar * 2 - bar / 2, w, bar);
    }
  }
}

function frame(ctx: Ctx, x: number, y: number, s: number, inset: number, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(x + inset, y + inset, s - inset * 2, s - inset * 2);
}

/* ------------------------------------------------------------------ tiles */

function paintPanel(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(101);
  verticalGradient(ctx, x, y, s, "#2b333b", "#171d23");
  // Four riveted plates with seams.
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 3, y + 3, s - 6, s - 6);
  ctx.beginPath();
  ctx.moveTo(x + s / 2, y);
  ctx.lineTo(x + s / 2, y + s);
  ctx.moveTo(x, y + s / 2);
  ctx.lineTo(x + s, y + s / 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 9, y + 9, s - 18, s - 18);
  ctx.fillStyle = "rgba(190,205,215,0.5)";
  for (const [rx, ry] of [[26, 26], [s - 26, 26], [26, s - 26], [s - 26, s - 26], [s / 2, 26], [s / 2, s - 26]]) {
    ctx.beginPath();
    ctx.arc(x + rx, y + ry, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  trigramBars(ctx, x + 64, y + 64, 56, hexToRgbaString(theme.primaryColor, 0.75));
  scratches(ctx, rng, x, y, s, 26);
  const grime = ctx.createLinearGradient(x, y + s * 0.7, x, y + s);
  grime.addColorStop(0, "rgba(0,0,0,0)");
  grime.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = grime;
  ctx.fillRect(x, y + s * 0.7, s, s * 0.3);
}

function paintHazard(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(202);
  ctx.fillStyle = "#141519";
  ctx.fillRect(x, y, s, s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, s, s);
  ctx.clip();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = css(theme.accentColor);
  for (let i = -8; i < 9; i++) {
    if (i % 2 === 0) ctx.fillRect(i * 64 - 32, -s, 64, s * 2);
  }
  ctx.restore();
  scratches(ctx, rng, x, y, s, 34);
  speckle(ctx, rng, x, y, s, 260, "rgba(0,0,0,0.28)");
}

function paintDiamond(ctx: Ctx, x: number, y: number, s: number): void {
  const rng = mulberry32(303);
  verticalGradient(ctx, x, y, s, "#323a42", "#1c2228");
  const step = 64;
  for (let row = 0; row < s / step; row++) {
    for (let col = 0; col < s / step; col++) {
      const cx = x + col * step + step / 2 + (row % 2 === 0 ? 0 : step / 2);
      const cy = y + row * step + step / 2;
      ctx.save();
      ctx.translate(cx % (x + s), cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(200,215,225,0.28)";
      ctx.fillRect(-13, -4, 26, 8);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(-13, 3, 26, 4);
      ctx.restore();
    }
  }
  scratches(ctx, rng, x, y, s, 30);
}

function paintWood(ctx: Ctx, x: number, y: number, s: number): void {
  const rng = mulberry32(404);
  verticalGradient(ctx, x, y, s, "#7a4e2a", "#4e3018");
  const planks = 4;
  for (let p = 0; p < planks; p++) {
    const py = y + (p * s) / planks;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,220,170,0.06)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(x, py, s, s / planks);
    ctx.fillStyle = "rgba(20,10,4,0.65)";
    ctx.fillRect(x, py, s, 4);
    for (let i = 0; i < 22; i++) {
      const gy = py + 10 + rng() * (s / planks - 20);
      ctx.strokeStyle = rng() > 0.5 ? "rgba(40,22,8,0.35)" : "rgba(255,210,150,0.16)";
      ctx.lineWidth = 1 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      for (let px = 0; px <= 4; px++) {
        ctx.lineTo(x + (px * s) / 4, gy + Math.sin(px * 1.7 + rng() * 2) * 3);
      }
      ctx.stroke();
    }
    if (rng() > 0.4) {
      const kx = x + rng() * s;
      const ky = py + s / planks / 2;
      ctx.strokeStyle = "rgba(30,16,6,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function paintLeather(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(505);
  verticalGradient(ctx, x, y, s, "#571d18", "#2c100e");
  for (const frac of [0.3, 0.55, 0.8]) {
    const sy = y + s * frac;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(x, sy, s, 5);
    ctx.fillStyle = "rgba(240,220,190,0.75)";
    for (let px = 16; px < s; px += 34) ctx.fillRect(x + px, sy + 12, 18, 4);
  }
  ctx.strokeStyle = hexToRgbaString(theme.accentColor, 0.9);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s * 0.42, 92, 0, Math.PI * 2);
  ctx.stroke();
  trigramBars(ctx, x + s / 2, y + s * 0.42, 110, "rgba(255,240,220,0.9)");
  scratches(ctx, rng, x, y, s, 40);
  speckle(ctx, rng, x, y, s, 200, "rgba(0,0,0,0.2)");
}

function paintContainer(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(606);
  const base = theme.architecture === "dock" ? "#6e2f22" : "#2b3540";
  verticalGradient(ctx, x, y, s, base, "#141a20");
  const rib = 36;
  for (let rx = x; rx < x + s; rx += rib) {
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(rx, y, 7, s);
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.fillRect(rx + rib - 10, y, 10, s);
  }
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(x, y, s, 22);
  ctx.fillRect(x, y + s - 24, s, 24);
  // Rust drips from the top rail.
  for (let i = 0; i < 26; i++) {
    const dx = x + rng() * s;
    const len = 40 + rng() * 190;
    const drip = ctx.createLinearGradient(x, y + 22, x, y + 22 + len);
    drip.addColorStop(0, "rgba(122,58,28,0.5)");
    drip.addColorStop(1, "rgba(122,58,28,0)");
    ctx.fillStyle = drip;
    ctx.fillRect(dx, y + 22, 3 + rng() * 6, len);
  }
  ctx.font = `900 ${Math.round(s * 0.21)}px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255,248,235,0.6)";
  ctx.fillText(theme.mottoKorean, x + 30, y + 44);
  ctx.font = `700 ${Math.round(s * 0.055)}px ${FONT_FAMILY.MONO}`;
  ctx.fillStyle = hexToRgbaString(theme.primaryColor, 0.85);
  ctx.fillText("BLACK TRIGRAM · UNIT 07", x + 32, y + s * 0.3);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x + s - 66, y + 60, 16, s * 0.55);
  ctx.fillRect(x + s - 110, y + 60, 16, s * 0.55);
  scratches(ctx, rng, x, y, s, 22);
}

function paintScreenCode(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  const rng = mulberry32(707);
  ctx.fillStyle = emissive ? "#000000" : "#02131c";
  ctx.fillRect(x, y, s, s);
  const primary = css(theme.primaryColor);
  const accent = css(theme.accentColor);
  ctx.fillStyle = hexToRgbaString(theme.primaryColor, emissive ? 0.5 : 0.18);
  ctx.fillRect(x, y, s, 54);
  ctx.font = `900 34px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = primary;
  ctx.fillText(theme.mottoKorean, x + 24, y + 30);
  ctx.font = `700 21px ${FONT_FAMILY.MONO}`;
  ctx.fillStyle = hexToRgbaString(theme.accentColor, 0.95);
  ctx.fillText("// BLACK TRIGRAM OS", x + 170, y + 31);
  const palette = [primary, "#39ff9c", "#ffd166", "rgba(220,240,255,0.85)", accent];
  for (let row = 0; row < 17; row++) {
    const ry = y + 84 + row * 24;
    ctx.fillStyle = "rgba(140,190,210,0.4)";
    ctx.fillRect(x + 18, ry, 22, 7);
    let px = x + 56 + rng() * 90;
    const segments = 2 + Math.floor(rng() * 3);
    for (let seg = 0; seg < segments; seg++) {
      const w = 30 + rng() * 130;
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.globalAlpha = emissive ? 1 : 0.55 + rng() * 0.45;
      ctx.fillRect(px, ry, w, 9);
      ctx.globalAlpha = 1;
      px += w + 16;
      if (px > x + s * 0.66) break;
    }
  }
  // Trigram analysis diagram on the right.
  const cx = x + s * 0.84;
  const cy = y + s * 0.42;
  ctx.strokeStyle = hexToRgbaString(theme.primaryColor, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    ctx.rotate(a + Math.PI / 2);
    trigramBars(ctx, 0, 0, 34, i % 2 === 0 ? primary : accent);
    ctx.restore();
  }
  ctx.fillStyle = hexToRgbaString(theme.primaryColor, 0.35);
  ctx.fillRect(x, y + s - 44, s, 44);
  ctx.fillStyle = emissive ? primary : "#bffbff";
  ctx.fillRect(x + 24, y + s - 30, 14, 18);
  ctx.font = `700 20px ${FONT_FAMILY.MONO}`;
  ctx.fillText("ACCESS · GRANTED", x + 52, y + s - 20);
}

function paintScreenMap(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  const rng = mulberry32(808);
  ctx.fillStyle = emissive ? "#000000" : "#04101d";
  ctx.fillRect(x, y, s, s);
  const primary = css(theme.primaryColor);
  const accent = css(theme.accentColor);
  ctx.strokeStyle = hexToRgbaString(theme.primaryColor, 0.16);
  ctx.lineWidth = 1;
  for (let gx = x; gx <= x + s; gx += 42) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + (gx - x));
    ctx.lineTo(x + s, y + (gx - x));
    ctx.stroke();
  }
  if (theme.architecture === "penthouse") {
    // Network topology for the hacker dojang.
    const nodes: Array<[number, number]> = [];
    for (let i = 0; i < 14; i++) nodes.push([x + 60 + rng() * (s - 120), y + 70 + rng() * (s - 140)]);
    ctx.strokeStyle = hexToRgbaString(theme.primaryColor, 0.55);
    ctx.lineWidth = 2;
    nodes.forEach(([nx, ny], i) => {
      const [tx, ty] = nodes[(i + 1) % nodes.length];
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    });
    nodes.forEach(([nx, ny], i) => {
      ctx.fillStyle = i % 3 === 0 ? accent : primary;
      ctx.beginPath();
      ctx.arc(nx, ny, i % 3 === 0 ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
    });
    trigramBars(ctx, x + s * 0.5, y + s * 0.5, 120, hexToRgbaString(theme.primaryColor, 0.8));
  } else {
    // Coastline + route for the command deck.
    ctx.beginPath();
    ctx.moveTo(x + 40, y + s * 0.3);
    ctx.bezierCurveTo(x + s * 0.35, y + s * 0.1, x + s * 0.55, y + s * 0.45, x + s * 0.7, y + s * 0.35);
    ctx.bezierCurveTo(x + s * 0.88, y + s * 0.25, x + s * 0.9, y + s * 0.6, x + s * 0.62, y + s * 0.66);
    ctx.bezierCurveTo(x + s * 0.4, y + s * 0.7, x + s * 0.18, y + s * 0.55, x + 40, y + s * 0.3);
    ctx.closePath();
    ctx.fillStyle = emissive ? "#000000" : "#0c2a3f";
    ctx.fill();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 3;
    ctx.stroke();
    const route: Array<[number, number]> = [[0.16, 0.72], [0.34, 0.58], [0.5, 0.62], [0.66, 0.44], [0.84, 0.38]];
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    route.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(x + rx * s, y + ry * s);
      else ctx.lineTo(x + rx * s, y + ry * s);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    route.forEach(([rx, ry], i) => {
      ctx.strokeStyle = i === route.length - 1 ? accent : primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + rx * s, y + ry * s, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = i === route.length - 1 ? accent : primary;
      ctx.beginPath();
      ctx.arc(x + rx * s, y + ry * s, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.font = `900 30px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = primary;
  ctx.fillText(theme.secondaryText, x + 24, y + 18);
  frame(ctx, x, y, s, 10, hexToRgbaString(theme.primaryColor, 0.5), 3);
}

function paintScreenRadar(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  const rng = mulberry32(909);
  ctx.fillStyle = emissive ? "#000000" : "#02140b";
  ctx.fillRect(x, y, s, s);
  const cx = x + s * 0.5;
  const cy = y + s * 0.54;
  const maxR = s * 0.4;
  const green = theme.architecture === "penthouse" ? theme.primaryColor : 0x2eff8f;
  ctx.strokeStyle = hexToRgbaString(green, 0.75);
  for (const frac of [0.33, 0.66, 1]) {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - maxR, cy);
  ctx.lineTo(cx + maxR, cy);
  ctx.moveTo(cx, cy - maxR);
  ctx.lineTo(cx, cy + maxR);
  ctx.stroke();
  // Sweep wedge with a fading trail.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = hexToRgbaString(green, 0.16 - i * 0.016);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, -0.9 - i * 0.09, -0.81 - i * 0.09);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = css(theme.accentColor);
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const r = (0.2 + rng() * 0.72) * maxR;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `900 28px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = css(green);
  ctx.fillText(theme.tertiaryText, x + 24, y + 18);
}

function paintServer(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  ctx.fillStyle = emissive ? "#000000" : "#151b21";
  ctx.fillRect(x, y, s, s);
  const units = 6;
  const uh = s / units;
  for (let u = 0; u < units; u++) {
    const uy = y + u * uh;
    if (!emissive) {
      ctx.fillStyle = u % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(x, uy, s, uh);
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(x, uy, s, 3);
      for (let v = 0; v < 5; v++) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        roundedRect(ctx, x + 26, uy + 14 + v * 12, 150, 6, 3);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(210,225,235,0.35)";
      ctx.fillRect(x + 26, uy + uh - 16, 90, 7);
    }
    const ledColors = [0x2eff8f, theme.primaryColor, u % 3 === 0 ? theme.accentColor : 0x223038];
    ledColors.forEach((color, i) => {
      const lx = x + s - 42 - i * 34;
      const ly = uy + uh * 0.42;
      if (emissive) {
        ctx.shadowColor = css(color);
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = css(color);
      ctx.beginPath();
      ctx.arc(lx, ly, emissive ? 8 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }
}

function paintFan(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(111);
  verticalGradient(ctx, x, y, s, "#272f36", "#141a1f");
  // Five blades behind a radial grille.
  const cx = x + s / 2;
  const cy = y + s / 2;
  ctx.fillStyle = "rgba(10,14,18,0.9)";
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(120,140,152,0.35)";
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(s * 0.24, 0, s * 0.2, s * 0.09, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(170,190,202,0.5)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * s * 0.1, cy + Math.sin(a) * s * 0.1);
    ctx.lineTo(cx + Math.cos(a) * s * 0.44, cy + Math.sin(a) * s * 0.44);
    ctx.stroke();
  }
  for (const frac of [0.22, 0.33, 0.44]) {
    ctx.beginPath();
    ctx.arc(cx, cy, s * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#39434c";
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hexToRgbaString(theme.primaryColor, 0.8);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
  ctx.stroke();
  scratches(ctx, rng, x, y, s, 14);
}

function paintBarrel(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(1212);
  const base = theme.architecture === "dock" ? "#753722" : "#2c3842";
  verticalGradient(ctx, x, y, s, base, "#13181d");
  for (const frac of [0.22, 0.5, 0.78]) {
    const ry = y + s * frac;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    ctx.fillRect(x, ry, s, 7);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(x, ry + 7, s, 9);
  }
  ctx.fillStyle = css(theme.accentColor);
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x, y + s * 0.34, s, 54);
  ctx.globalAlpha = 1;
  ctx.font = `900 40px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(10,10,12,0.85)";
  ctx.fillText(theme.mottoKorean, x + s / 2, y + s * 0.34 + 28);
  for (let i = 0; i < 20; i++) {
    const dx = x + rng() * s;
    const len = 30 + rng() * 150;
    const drip = ctx.createLinearGradient(x, y, x, y + len);
    drip.addColorStop(0, "rgba(90,45,20,0.45)");
    drip.addColorStop(1, "rgba(90,45,20,0)");
    ctx.fillStyle = drip;
    ctx.fillRect(dx, y, 3 + rng() * 5, len);
  }
  scratches(ctx, rng, x, y, s, 26);
}

function paintBanner(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme): void {
  const rng = mulberry32(1313);
  const cloth = theme.architecture === "palace" ? "#71131f" : "#131a22";
  verticalGradient(ctx, x, y, s, cloth, "#05070a");
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.16)";
    ctx.fillRect(x + (i * s) / 8, y, s / 8, s);
  }
  frame(ctx, x, y, s, 18, hexToRgbaString(theme.primaryColor, 0.9), 6);
  const glyphs = [...theme.mottoKorean].slice(0, 3);
  ctx.font = `900 ${Math.round(s * 0.23)}px ${FONT_FAMILY.KOREAN}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f5ecd7";
  const firstY = 0.46 - ((glyphs.length - 1) * 0.21) / 2;
  glyphs.forEach((glyph, i) => {
    ctx.fillText(glyph, x + s / 2, y + s * (firstY + i * 0.21));
  });
  trigramBars(ctx, x + s / 2, y + s * 0.9, 84, hexToRgbaString(theme.accentColor, 0.95));
  speckle(ctx, rng, x, y, s, 120, "rgba(0,0,0,0.25)");
}

function paintKeyboard(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  ctx.fillStyle = emissive ? "#000000" : "#0b0f13";
  ctx.fillRect(x, y, s, s);
  const rng = mulberry32(1414);
  const rows = 5;
  const cols = 14;
  const kw = s / cols;
  const kh = s / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isSpace = r === rows - 1 && c >= 4 && c <= 9;
      if (!(isSpace && c !== 4)) {
        ctx.fillStyle = emissive ? "rgba(0,229,255,0.10)" : "#1b242e";
        roundedRect(ctx, x + c * kw + 5, y + r * kh + 6, (isSpace ? kw * 6 : kw) - 10, kh - 12, 8);
        ctx.fill();
        ctx.strokeStyle = emissive ? "rgba(0,229,255,0.05)" : "rgba(160,185,200,0.28)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (!emissive && rng() > 0.72) {
        ctx.fillStyle = rng() > 0.5 ? css(theme.primaryColor) : css(theme.accentColor);
        ctx.fillRect(x + c * kw + kw * 0.32, y + r * kh + kh * 0.38, kw * 0.36, 6);
      }
    }
  }
}

function paintStone(ctx: Ctx, x: number, y: number, s: number): void {
  const rng = mulberry32(1515);
  verticalGradient(ctx, x, y, s, "#5a574f", "#33312c");
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const ry = y + (r * s) / rows;
    const offset = r % 2 === 0 ? 0 : s / 6;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, ry, s, 5);
    for (let cx = x - s / 3 + offset; cx < x + s; cx += s / 3) {
      ctx.fillRect(cx, ry, 4, s / rows);
    }
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(x, ry + 5, s, 4);
  }
  ctx.strokeStyle = "rgba(15,14,12,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    let px = x + rng() * s;
    let py = y + rng() * s * 0.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let seg = 0; seg < 4; seg++) {
      px += (rng() - 0.5) * 70;
      py += 18 + rng() * 30;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  speckle(ctx, rng, x, y, s, 500, "rgba(0,0,0,0.3)");
  speckle(ctx, rng, x, y + s * 0.75, s, 160, "rgba(86,110,60,0.35)");
}

function paintGlassTower(ctx: Ctx, x: number, y: number, s: number, theme: ArenaAtlasTheme, emissive: boolean): void {
  ctx.fillStyle = emissive ? "#000000" : "#04070b";
  ctx.fillRect(x, y, s, s);
  if (!emissive) {
    verticalGradient(ctx, x, y, s, "#0a141e", "#04070b");
    ctx.strokeStyle = "rgba(150,180,200,0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 14, y + 14, s - 28, s - 28);
  }
  const fans: Array<[number, number, number]> = [
    [0.3, 0.3, theme.primaryColor],
    [0.7, 0.3, theme.accentColor],
    [0.5, 0.68, theme.primaryColor],
  ];
  fans.forEach(([fx, fy, color]) => {
    const cx = x + s * fx;
    const cy = y + s * fy;
    const r = s * 0.16;
    ctx.strokeStyle = css(color);
    ctx.lineWidth = 6;
    if (emissive) {
      ctx.shadowColor = css(color);
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 0.82, a, a + 0.55);
      ctx.closePath();
      ctx.fillStyle = hexToRgbaString(color, emissive ? 0.85 : 0.4);
      ctx.fill();
    }
    ctx.fillStyle = css(color);
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = css(theme.primaryColor);
  ctx.lineWidth = 5;
  if (emissive) {
    ctx.shadowColor = css(theme.primaryColor);
    ctx.shadowBlur = 14;
  }
  ctx.beginPath();
  ctx.moveTo(x + s * 0.12, y + s * 0.9);
  ctx.bezierCurveTo(x + s * 0.35, y + s * 0.6, x + s * 0.65, y + s * 0.95, x + s * 0.88, y + s * 0.7);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

/* ----------------------------------------------------------------- atlas */

const EMISSIVE_TILES: ReadonlySet<number> = new Set([
  ATLAS_TILES.SCREEN_CODE,
  ATLAS_TILES.SCREEN_MAP,
  ATLAS_TILES.SCREEN_RADAR,
  ATLAS_TILES.SERVER,
  ATLAS_TILES.KEYBOARD,
  ATLAS_TILES.GLASS_TOWER,
]);

function paintTile(
  ctx: Ctx,
  tile: number,
  ox: number,
  oy: number,
  s: number,
  theme: ArenaAtlasTheme,
  emissive: boolean,
): void {
  if (emissive && !EMISSIVE_TILES.has(tile)) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(ox, oy, s, s);
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, s, s);
  ctx.clip();
  switch (tile) {
    case ATLAS_TILES.PANEL: paintPanel(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.HAZARD: paintHazard(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.DIAMOND: paintDiamond(ctx, ox, oy, s); break;
    case ATLAS_TILES.WOOD: paintWood(ctx, ox, oy, s); break;
    case ATLAS_TILES.LEATHER: paintLeather(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.CONTAINER: paintContainer(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.SCREEN_CODE: paintScreenCode(ctx, ox, oy, s, theme, emissive); break;
    case ATLAS_TILES.SCREEN_MAP: paintScreenMap(ctx, ox, oy, s, theme, emissive); break;
    case ATLAS_TILES.SCREEN_RADAR: paintScreenRadar(ctx, ox, oy, s, theme, emissive); break;
    case ATLAS_TILES.SERVER: paintServer(ctx, ox, oy, s, theme, emissive); break;
    case ATLAS_TILES.FAN: paintFan(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.BARREL: paintBarrel(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.BANNER: paintBanner(ctx, ox, oy, s, theme); break;
    case ATLAS_TILES.KEYBOARD: paintKeyboard(ctx, ox, oy, s, theme, emissive); break;
    case ATLAS_TILES.STONE: paintStone(ctx, ox, oy, s); break;
    case ATLAS_TILES.GLASS_TOWER: paintGlassTower(ctx, ox, oy, s, theme, emissive); break;
    default: break;
  }
  ctx.restore();
}

function paintAtlas(canvas: HTMLCanvasElement, theme: ArenaAtlasTheme, emissive: boolean): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let tile = 0; tile < ATLAS_COLS * ATLAS_ROWS; tile++) {
    const col = tile % ATLAS_COLS;
    const row = Math.floor(tile / ATLAS_COLS);
    paintTile(ctx, tile, col * ATLAS_TILE_PIXELS, row * ATLAS_TILE_PIXELS, ATLAS_TILE_PIXELS, theme, emissive);
  }
}

function createAtlasCanvas(theme: ArenaAtlasTheme, emissive: boolean): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  if (!canvas.getContext("2d")) return null;
  canvas.width = ATLAS_PIXELS;
  canvas.height = ATLAS_PIXELS;
  paintAtlas(canvas, theme, emissive);
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement | null): THREE.CanvasTexture | null {
  if (!canvas) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export interface ArenaAtlasTextures {
  readonly diffuse: THREE.CanvasTexture | null;
  readonly emissive: THREE.CanvasTexture | null;
}

/**
 * Paint the diffuse + emissive atlases for one archetype. Returns null maps
 * (not a black texture) when 2D canvas is unavailable, so callers can fall
 * back to plain materials instead of rendering black props.
 */
export function createArenaAtlasTextures(theme: ArenaAtlasTheme): ArenaAtlasTextures {
  const diffuseCanvas = createAtlasCanvas(theme, false);
  const emissiveCanvas = createAtlasCanvas(theme, true);
  const diffuse = toTexture(diffuseCanvas);
  const emissive = toTexture(emissiveCanvas);
  // Hangul mottos must not fall back to a system font (or tofu) just because
  // the atlas was painted before the Korean webfont arrived: repaint once
  // the font is ready, exactly like the neon signs do.
  if (diffuseCanvas && emissiveCanvas) {
    const fontSpec = `900 48px ${FONT_FAMILY.KOREAN}`;
    const sample = `${theme.mottoKorean}${theme.secondaryText}${theme.tertiaryText}`;
    try {
      document.fonts?.load(fontSpec, sample).then(() => {
        paintAtlas(diffuseCanvas, theme, false);
        paintAtlas(emissiveCanvas, theme, true);
        if (diffuse) diffuse.needsUpdate = true;
        if (emissive) emissive.needsUpdate = true;
      }, () => undefined);
    } catch {
      // FontFaceSet unavailable (jsdom, very old browsers): first paint stands.
    }
  }
  return { diffuse, emissive };
}

/**
 * Subtle neutral detail map (panel seams, rivets, grime) multiplied over the
 * merged matte structures. Painted near-white so vertex colors still define
 * each part; world-planar UVs (see rooftopGeometry) give it a consistent
 * real-world scale on every box and cylinder.
 */
export function createStructureDetailTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const s = 512;
  canvas.width = s;
  canvas.height = s;
  const rng = mulberry32(4242);
  ctx.fillStyle = "#d9d9d9";
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = "rgba(70,76,82,0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, s - 4, s - 4);
  ctx.beginPath();
  ctx.moveTo(s / 2, 0);
  ctx.lineTo(s / 2, s);
  ctx.moveTo(0, s / 2);
  ctx.lineTo(s, s / 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(90,98,105,0.65)";
  for (const [rx, ry] of [[22, 22], [s / 2, 22], [s - 22, 22], [22, s / 2], [s - 22, s / 2], [22, s - 22], [s / 2, s - 22], [s - 22, s - 22]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, rng, 0, 0, s, 900, "rgba(60,66,72,0.16)");
  speckle(ctx, rng, 0, 0, s, 500, "rgba(255,255,255,0.20)");
  scratches(ctx, rng, 0, 0, s, 22);
  const texture = toTexture(canvas);
  if (texture) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}
