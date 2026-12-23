/**
 * Neon Hangul signs drawn with the 2D canvas.
 *
 * Uses the fonts the UI already ships, so signs need no font file download and
 * no third-party request at runtime.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 네온간판텍스처
 */

import * as THREE from "three";
import { FONT_FAMILY } from "../../../../../types/constants/typography";
import { hexToRgbaString } from "../../../../../utils/colorUtils";
import type { SignSpec } from "./rooftopLayout";

const PIXELS_PER_METER = 200;
const FONT = (size: number): string => `900 ${size}px ${FONT_FAMILY.KOREAN}`;

function drawNeonSign(canvas: HTMLCanvasElement, sign: SignSpec): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas;
  const glyphs = [...sign.text];
  const [columns, rows] = sign.vertical ? [1, glyphs.length] : [glyphs.length, 1];
  const cell = Math.min((width * 0.88) / columns, (height * 0.92) / rows);
  const border = Math.round(PIXELS_PER_METER * 0.02);
  const color = hexToRgbaString(sign.color, 1);

  context.shadowBlur = 0;
  context.fillStyle = "#05080a";
  context.fillRect(0, 0, width, height);
  context.fillStyle = hexToRgbaString(sign.color, 0.1);
  context.fillRect(0, 0, width, height);

  context.strokeStyle = color;
  context.shadowColor = color;
  context.shadowBlur = cell * 0.12;
  context.lineWidth = border;
  context.strokeRect(border * 2, border * 2, width - border * 4, height - border * 4);

  context.font = FONT(cell * 0.78);
  context.textAlign = "center";
  context.textBaseline = "middle";
  glyphs.forEach((glyph, index) => {
    const offset = (index - (glyphs.length - 1) / 2) * cell;
    const x = width / 2 + (sign.vertical ? 0 : offset);
    const y = height / 2 + (sign.vertical ? offset : 0) + cell * 0.04;
    context.shadowBlur = cell * 0.28;
    context.fillStyle = color;
    context.fillText(glyph, x, y);
    // White-hot gas inside the tube
    context.shadowBlur = 0;
    context.fillStyle = "rgba(255, 255, 255, 0.38)";
    context.fillText(glyph, x, y);
  });
}

/**
 * Create the texture of a sign. It is redrawn once the Korean web font is
 * ready, so the first frame is never blocked by font loading.
 */
export function createNeonSignTexture(sign: SignSpec): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sign.width * PIXELS_PER_METER);
  canvas.height = Math.round(sign.height * PIXELS_PER_METER);
  drawNeonSign(canvas, sign);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const redraw = (): void => {
    drawNeonSign(canvas, sign);
    texture.needsUpdate = true;
  };
  // jsdom and older browsers have no FontFaceSet; the fallback font stays.
  document.fonts?.load(FONT(48), sign.text).then(redraw, () => undefined);
  return texture;
}

/**
 * Brightness of a worn neon tube. Dips are short but shallow and rare, well
 * below the three flashes per second limit of WCAG 2.3.1.
 */
export function getNeonFlicker(time: number): number {
  const phase = time % 5.3;
  if (phase > 0.24) return 1;
  return 0.72 + 0.28 * Math.abs(Math.cos((phase / 0.24) * Math.PI));
}
