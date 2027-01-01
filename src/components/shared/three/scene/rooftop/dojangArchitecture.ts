/**
 * Signature foreground architecture for each archetype's dojang.
 *
 * All parts are plain data and are merged by the rooftop renderer. Keeping the
 * silhouettes here makes the environments different without adding draw calls.
 *
 * @module components/shared/three/scene/rooftop
 */

import { KOREAN_COLORS } from "../../../../../types/constants/colors";
import type {
  RooftopSignagePalette,
  StructurePart,
  Vec3,
} from "./rooftopLayout";

export type DojangArchitecture = "neon-rooftop" | "palace" | "penthouse" | "command" | "dock";

export interface DojangArchitectureStyle {
  readonly structureColor: number;
  readonly secondaryColor: number;
  readonly metalColor: number;
  readonly wallColor: number;
  readonly roofColor: number;
  readonly roughness: number;
  readonly metalness: number;
  readonly skylineTint: number;
  readonly floorTint: number;
}

export const DOJANG_ARCHITECTURE_STYLES: Readonly<Record<DojangArchitecture, DojangArchitectureStyle>> = {
  "neon-rooftop": {
    structureColor: 0x17272d,
    secondaryColor: 0x0c151b,
    metalColor: 0x35434a,
    wallColor: 0x14232a,
    roofColor: 0x101b22,
    roughness: 0.58,
    metalness: 0.48,
    skylineTint: 0xd7ffff,
    floorTint: 0xb8f4ff,
  },
  palace: {
    structureColor: 0x7d1420,
    secondaryColor: 0x14564f,
    metalColor: 0x4a3528,
    wallColor: 0x2b1c18,
    roofColor: 0x24191a,
    roughness: 0.82,
    metalness: 0.08,
    skylineTint: 0xffe7bd,
    floorTint: 0xffd9a0,
  },
  penthouse: {
    structureColor: 0x101c28,
    secondaryColor: 0x0a121b,
    metalColor: 0x263b4a,
    wallColor: 0x0b1722,
    roofColor: 0x07131d,
    roughness: 0.3,
    metalness: 0.72,
    skylineTint: 0xc4f7ff,
    floorTint: 0xa8f4ff,
  },
  command: {
    structureColor: 0x26333b,
    secondaryColor: 0x17232b,
    metalColor: 0x45515a,
    wallColor: 0x1b2832,
    roofColor: 0x18232b,
    roughness: 0.48,
    metalness: 0.58,
    skylineTint: 0xd4e2f2,
    floorTint: 0xc0d8ef,
  },
  dock: {
    structureColor: 0x3b2420,
    secondaryColor: 0x21191a,
    metalColor: 0x514039,
    wallColor: 0x25191a,
    roofColor: 0x211416,
    roughness: 0.9,
    metalness: 0.22,
    skylineTint: 0xffc0a8,
    floorTint: 0xffb18f,
  },
};

export interface ArchetypeArchitectureOptions {
  readonly architecture: DojangArchitecture;
  readonly halfWidth: number;
  readonly backZ: number;
  readonly gateZ: number;
  readonly propsZ: number;
  readonly palette: RooftopSignagePalette;
}

export interface ArchetypeArchitectureResult {
  readonly solids: readonly StructurePart[];
  readonly neon: readonly StructurePart[];
}

const point = (x: number, y: number, z: number): Vec3 => [x, y, z];

const box = (
  size: Vec3,
  position: Vec3,
  color: number,
  rotation?: Vec3,
): StructurePart => ({
  shape: "box",
  size,
  position,
  color,
  ...(rotation ? { rotation } : {}),
});

const cylinder = (
  size: Vec3,
  position: Vec3,
  color: number,
  rotation?: Vec3,
): StructurePart => ({
  shape: "cylinder",
  size,
  position,
  color,
  ...(rotation ? { rotation } : {}),
});

const combine = (...parts: readonly ArchetypeArchitectureResult[]): ArchetypeArchitectureResult => ({
  solids: parts.flatMap(({ solids }) => solids),
  neon: parts.flatMap(({ neon }) => neon),
});

/** A simple frame keeps the existing sign anchors useful in modern arenas. */
const createSignFrame = (
  gateZ: number,
  palette: RooftopSignagePalette,
  style: DojangArchitectureStyle,
): ArchetypeArchitectureResult => ({
  solids: [
    box([2.2, 0.14, 0.18], point(0, 2.82, gateZ), style.metalColor),
    box([0.12, 2.7, 0.18], point(-1.05, 1.35, gateZ), style.structureColor),
    box([0.12, 2.7, 0.18], point(1.05, 1.35, gateZ), style.structureColor),
  ],
  neon: [
    box([1.8, 0.035, 0.035], point(0, 2.82, gateZ + 0.11), palette.primaryColor),
  ],
});

/** Amsalja: a rain-slick rooftop with antenna masts and hard cyan/red strips. */
const createNeonRooftop = ({
  halfWidth,
  backZ,
  gateZ,
  propsZ,
  palette,
}: ArchetypeArchitectureOptions): ArchetypeArchitectureResult => {
  const style = DOJANG_ARCHITECTURE_STYLES["neon-rooftop"];
  // Keep the masts on the rear walkway, in front of the stairwell volume.
  const mastZ = backZ + 1.2;
  const mastXs = [-halfWidth - 1.8, halfWidth + 1.8];
  const frame = createSignFrame(gateZ, palette, style);

  return combine(frame, {
    solids: [
      ...mastXs.flatMap((x) => [
        cylinder([0.07, 4.6, 0.07], point(x, 2.3, mastZ), style.metalColor),
        box([1.3, 0.07, 0.07], point(x, 3.4, mastZ), style.metalColor),
        box([0.9, 0.06, 0.06], point(x, 4.1, mastZ), style.metalColor),
        // Guy-wire anchors and a junction cabinet at each mast foot.
        box([0.5, 0.9, 0.4], point(x, 0.45, mastZ + 0.55), style.secondaryColor),
        cylinder([0.02, 2.6, 0.02], point(x + (x < 0 ? 0.55 : -0.55), 1.5, mastZ + 0.5), style.metalColor, [0, 0, x < 0 ? -0.5 : 0.5]),
      ]),
      box([1.4, 1.0, 1.3], point(-halfWidth - 1.7, 0.5, propsZ + 1.1), style.structureColor),
      box([1.4, 1.0, 1.3], point(halfWidth + 1.7, 0.5, propsZ + 1.1), style.metalColor),
      box([0.9, 0.55, 0.7], point(-2.8, 0.275, mastZ + 0.6), style.secondaryColor),
      box([0.9, 0.55, 0.7], point(2.8, 0.275, mastZ + 0.6), style.secondaryColor),
      // Louver slats on the electrical cabinets.
      ...[-2.8, 2.8].flatMap((x) => [0.18, 0.3, 0.42].map((y) =>
        box([0.6, 0.035, 0.03], point(x, y, mastZ + 0.97), style.metalColor))),
      // Vent stack with rain cap on the right walkway.
      cylinder([0.16, 1.1, 0.16], point(halfWidth + 2.9, 0.55, propsZ + 2.8), style.metalColor),
      cylinder([0.04, 0.26, 0.27], point(halfWidth + 2.9, 1.23, propsZ + 2.8), style.structureColor),
      // Pipe run along the parapet with two drop legs.
      cylinder([0.05, halfWidth * 2, 0.05], point(0, 0.2, backZ + 0.5), style.metalColor, [0, 0, Math.PI / 2]),
      cylinder([0.05, 0.2, 0.05], point(-halfWidth + 0.6, 0.1, backZ + 0.5), style.metalColor),
      cylinder([0.05, 0.2, 0.05], point(halfWidth - 0.6, 0.1, backZ + 0.5), style.metalColor),
      // Crate stack filling the left foreground.
      box([0.95, 0.6, 0.8], point(-halfWidth - 1.8, 0.3, propsZ + 3.2), style.secondaryColor),
      box([0.75, 0.5, 0.65], point(-halfWidth - 1.75, 0.85, propsZ + 3.15), style.structureColor, [0, 0.18, 0]),
    ],
    neon: [
      ...mastXs.flatMap((x, index) => [
        box([0.045, 2.8, 0.045], point(x + (index === 0 ? 0.12 : -0.12), 2.5, mastZ + 0.08), index === 0 ? palette.primaryColor : palette.accentColor),
        box([1.0, 0.035, 0.035], point(x, 3.4, mastZ + 0.08), palette.primaryColor),
      ]),
      box([1.0, 0.035, 0.035], point(-halfWidth - 1.7, 0.82, propsZ + 1.77), palette.primaryColor),
      box([1.0, 0.035, 0.035], point(halfWidth + 1.7, 0.82, propsZ + 1.77), palette.accentColor),
      box([0.7, 0.035, 0.035], point(-2.8, 0.48, mastZ + 0.97), palette.accentColor),
      box([0.7, 0.035, 0.035], point(2.8, 0.48, mastZ + 0.97), palette.primaryColor),
    ],
  });
};

/** Musa: stone lanterns and banners complement the traditional palace gate. */
const createPalace = ({
  halfWidth,
  backZ,
  propsZ,
  palette,
}: ArchetypeArchitectureOptions): ArchetypeArchitectureResult => {
  const style = DOJANG_ARCHITECTURE_STYLES.palace;
  const lanternXs = [-halfWidth - 1.5, halfWidth + 1.5];
  const bannerXs = [-halfWidth - 2.4, halfWidth + 2.4];
  const bannerZ = backZ + 1.2;

  const wood = 0x5b3a22;
  const stone = 0x55534c;
  const rackX = halfWidth + 2.6;
  const rackZ = propsZ + 2.6;
  return {
    solids: [
      ...lanternXs.flatMap((x) => [
        cylinder([0.28, 0.18, 0.34], point(x, 0.09, propsZ + 2), style.metalColor),
        cylinder([0.12, 0.65, 0.12], point(x, 0.45, propsZ + 2), style.structureColor),
        box([0.55, 0.12, 0.55], point(x, 0.85, propsZ + 2), style.metalColor),
        box([0.42, 0.12, 0.42], point(x, 1.28, propsZ + 2), style.structureColor),
      ]),
      ...bannerXs.flatMap((x) => [
        cylinder([0.045, 3.2, 0.045], point(x, 1.6, bannerZ), style.metalColor),
        box([0.55, 1.3, 0.06], point(x, 2.15, bannerZ + 0.05), KOREAN_COLORS.PRIMARY_RED),
        box([0.62, 0.05, 0.05], point(x, 2.85, bannerZ + 0.05), style.metalColor),
      ]),
      // Weapon rack (무기대) with training staffs leaning on the crossbar.
      cylinder([0.04, 1.6, 0.04], point(rackX - 0.55, 0.8, rackZ), wood),
      cylinder([0.04, 1.6, 0.04], point(rackX + 0.55, 0.8, rackZ), wood),
      cylinder([0.035, 1.25, 0.035], point(rackX, 1.45, rackZ), wood, [0, 0, Math.PI / 2]),
      ...[-0.3, 0, 0.3].map((dx) =>
        cylinder([0.025, 1.7, 0.025], point(rackX + dx, 0.85, rackZ + 0.1), wood, [0.12, 0, dx * 0.1])),
      // Low training bench and water jars on the left walkway.
      box([1.6, 0.08, 0.42], point(-halfWidth + 1.9, 0.45, propsZ + 0.9), wood),
      box([0.08, 0.42, 0.36], point(-halfWidth + 1.25, 0.21, propsZ + 0.9), wood),
      box([0.08, 0.42, 0.36], point(-halfWidth + 2.55, 0.21, propsZ + 0.9), wood),
      cylinder([0.2, 0.55, 0.26], point(-halfWidth - 2.8, 0.275, propsZ + 3.4), stone),
      cylinder([0.16, 0.44, 0.2], point(-halfWidth - 2.2, 0.22, propsZ + 3.7), stone),
      // Drum on a stand at the right foreground.
      cylinder([0.32, 0.4, 0.32], point(halfWidth + 2.2, 0.52, propsZ + 3.6), KOREAN_COLORS.PRIMARY_RED, [Math.PI / 2, 0, 0]),
      box([0.5, 0.08, 0.3], point(halfWidth + 2.2, 0.18, propsZ + 3.6), wood),
      box([0.08, 0.36, 0.08], point(halfWidth + 2.05, 0.18, propsZ + 3.6), wood),
      box([0.08, 0.36, 0.08], point(halfWidth + 2.35, 0.18, propsZ + 3.6), wood),
    ],
    neon: [
      ...lanternXs.flatMap((x) => box([0.32, 0.28, 0.32], point(x, 1.05, propsZ + 2), palette.primaryColor)),
      ...bannerXs.flatMap((x) => box([0.58, 0.045, 0.07], point(x, 2.15, bannerZ + 0.09), KOREAN_COLORS.ACCENT_GOLD)),
    ],
  };
};

/** Hacker: server racks, a glowing console, and a cyan ceiling light bridge. */
const createPenthouse = ({
  halfWidth,
  backZ,
  gateZ,
  propsZ,
  palette,
}: ArchetypeArchitectureOptions): ArchetypeArchitectureResult => {
  const style = DOJANG_ARCHITECTURE_STYLES.penthouse;
  const rackZ = backZ - 1;
  const bridgeZ = backZ + 1.2;
  const rackXs = Array.from({ length: 4 }, (_, index) => (index - 1.5) * 1.45);
  const consoleX = halfWidth + 2;
  const consoleZ = propsZ + 1;
  const frame = createSignFrame(gateZ, palette, style);

  return combine(frame, {
    solids: [
      ...rackXs.flatMap((x) => [
        box([1.25, 2.8, 0.9], point(x, 1.4, rackZ), style.structureColor),
        box([1.3, 0.12, 1], point(x, 2.86, rackZ), style.metalColor),
      ]),
      box([1.8, 0.18, 1.1], point(consoleX, 1, consoleZ), style.metalColor),
      box([1.55, 0.75, 0.08], point(consoleX, 1.65, consoleZ - 0.35), style.secondaryColor, [-0.25, 0, 0]),
      cylinder([0.06, 1, 0.06], point(consoleX - 0.65, 0.5, consoleZ), style.metalColor),
      cylinder([0.06, 1, 0.06], point(consoleX + 0.65, 0.5, consoleZ), style.metalColor),
      box([halfWidth * 2 + 3, 0.12, 0.14], point(0, 3.4, bridgeZ), style.metalColor),
      // Cable tray above the light bridge with hanging drops to the racks.
      // Shifted right so it never meets the stairwell bulkhead at small sizes.
      box([halfWidth * 2 - 1, 0.06, 0.34], point(1.2, 3.58, bridgeZ - 0.5), style.secondaryColor),
      ...[-halfWidth + 1, 0, halfWidth - 1].map((x) =>
        cylinder([0.02, 0.2, 0.02], point(x, 3.48, bridgeZ - 0.2), style.metalColor)),
      // Tall cabinet right of the racks and a shelving unit on the left walkway.
      box([1.0, 2.2, 0.8], point(halfWidth + 3.1, 1.1, rackZ), style.secondaryColor),
      box([1.2, 2.0, 0.7], point(-halfWidth - 2.0, 1.0, propsZ + 2.5), style.structureColor),
      ...[0.45, 1.0, 1.55].map((y) =>
        box([1.1, 0.05, 0.62], point(-halfWidth - 2.0, y, propsZ + 2.5), style.metalColor)),
      // Floor cable ramp from the console toward the server row.
      box([3.6, 0.05, 0.5], point(2.6, 0.025, backZ + 1.7), style.metalColor),
    ],
    neon: [
      ...rackXs.flatMap((x, index) => [
        box([0.035, 2.1, 0.035], point(x - 0.42, 1.45, rackZ + 0.48), index % 2 === 0 ? palette.primaryColor : palette.accentColor),
        box([0.035, 2.1, 0.035], point(x + 0.42, 1.45, rackZ + 0.48), index % 2 === 0 ? palette.accentColor : palette.primaryColor),
        box([0.9, 0.035, 0.035], point(x, 2.45, rackZ + 0.49), palette.primaryColor),
      ]),
      box([1.35, 0.035, 0.035], point(consoleX, 1.65, consoleZ - 0.28), palette.primaryColor),
      box([3.4, 0.025, 0.03], point(2.6, 0.06, backZ + 1.96), palette.accentColor),
      box([halfWidth * 2 + 2.6, 0.035, 0.04], point(0, 3.4, bridgeZ + 0.1), palette.primaryColor),
    ],
  });
};

/** Jeongbo Yowon: radar, map table, equipment cases, and a tactical railing. */
const createCommand = ({
  halfWidth,
  backZ,
  gateZ,
  propsZ,
  palette,
}: ArchetypeArchitectureOptions): ArchetypeArchitectureResult => {
  const style = DOJANG_ARCHITECTURE_STYLES.command;
  const mastX = halfWidth + 2.3;
  const mastZ = backZ - 0.8;
  const tableX = -halfWidth - 2;
  const tableZ = propsZ + 1.4;
  const railZ = backZ + 1.2;
  const railXs = Array.from({ length: 5 }, (_, index) => (index - 2) * (halfWidth + 1) / 2);
  const frame = createSignFrame(gateZ, palette, style);

  return combine(frame, {
    solids: [
      cylinder([0.09, 5.2, 0.09], point(mastX, 2.6, mastZ), style.metalColor),
      box([1.5, 0.07, 0.07], point(mastX, 3.5, mastZ), style.metalColor),
      box([1.1, 0.07, 0.07], point(mastX, 4.4, mastZ), style.metalColor),
      // The radar dish itself is a textured prop; the mast keeps its feed arm.
      cylinder([0.03, 0.7, 0.03], point(mastX, 3.95, mastZ + 0.45), style.metalColor, [Math.PI / 2.6, 0, 0]),
      box([2, 0.16, 1.2], point(tableX, 1, tableZ), style.metalColor),
      ...[-0.7, 0.7].flatMap((x) => [-0.35, 0.35].map((z) =>
        cylinder([0.045, 0.9, 0.045], point(tableX + x, 0.45, tableZ + z), style.metalColor))),
      box([1.4, 0.7, 0.8], point(-halfWidth + 1.5, 0.35, backZ - 0.8), style.secondaryColor),
      box([1.4, 0.7, 0.8], point(halfWidth - 1.5, 0.35, backZ - 0.8), style.structureColor),
      ...railXs.map((x) => cylinder([0.045, 1.1, 0.045], point(x, 0.55, railZ), style.metalColor)),
      box([halfWidth * 2 + 2, 0.06, 0.06], point(0, 1.1, railZ), style.metalColor),
      // Monitor stands on the left walkway (textured screens mount on these).
      cylinder([0.05, 1.6, 0.05], point(-halfWidth - 2.2, 0.8, propsZ + 2.6), style.metalColor),
      box([1.35, 0.85, 0.06], point(-halfWidth - 2.2, 1.75, propsZ + 2.6), style.secondaryColor, [0, 0.25, 0]),
      cylinder([0.3, 0.05, 0.35], point(-halfWidth - 2.2, 0.025, propsZ + 2.6), style.metalColor),
      // Equipment-case stacks and concrete barriers framing the deck.
      box([0.95, 0.45, 0.65], point(halfWidth + 1.7, 0.225, propsZ + 2.3), style.secondaryColor, [0, 0.16, 0]),
      box([0.85, 0.4, 0.6], point(halfWidth + 1.72, 0.65, propsZ + 2.3), style.structureColor, [0, -0.1, 0]),
      box([1.6, 0.5, 0.4], point(-halfWidth - 1.3, 0.25, propsZ + 3.1), style.metalColor),
      box([1.6, 0.5, 0.4], point(halfWidth + 1.3, 0.25, propsZ + 3.1), style.metalColor),
    ],
    neon: [
      box([0.12, 0.12, 0.12], point(mastX, 3.8, mastZ + 0.38), palette.accentColor),
      box([1.7, 0.025, 0.9], point(tableX, 1.1, tableZ), palette.primaryColor),
      box([1.1, 0.035, 0.035], point(-halfWidth + 1.5, 0.72, backZ - 0.38), palette.accentColor),
      box([1.1, 0.035, 0.035], point(halfWidth - 1.5, 0.72, backZ - 0.38), palette.primaryColor),
      box([halfWidth * 2 + 1.8, 0.035, 0.035], point(0, 1.1, railZ + 0.06), palette.accentColor),
      box([0.9, 0.035, 0.035], point(mastX, 4.4, mastZ + 0.08), palette.primaryColor),
    ],
  });
};

/** Jojik Pokryeokbae: stacked containers, barrels, and an industrial crane. */
const createDock = ({
  halfWidth,
  backZ,
  gateZ,
  propsZ,
  palette,
}: ArchetypeArchitectureOptions): ArchetypeArchitectureResult => {
  const style = DOJANG_ARCHITECTURE_STYLES.dock;
  const containerZ = backZ - 1.1;
  // The smallest decks do not have room for a third container beside the stairwell.
  const containerXs = halfWidth < 5 ? [0, 3] : [-3, 0, 3];
  const containerColors = [0x6b2d22, 0x3b2420, 0x4b2530];
  const sideX = halfWidth + 2.2;
  const sideZ = propsZ + 2;
  const craneZ = backZ + 1.2;
  const craneWidth = halfWidth * 2 + 3.6;
  const frame = createSignFrame(gateZ, palette, style);

  return combine(frame, {
    solids: [
      ...containerXs.flatMap((x, index) => [
        box([2.7, 1.45, 1.1], point(x, 0.725, containerZ), containerColors[index]),
        box([2.7, 0.12, 1.15], point(x, 1.5, containerZ), style.metalColor),
        ...(x === 0 ? [] : [box([2.7, 1.45, 1.1], point(x, 2.2, containerZ), containerColors[index])]),
      ]),
      box([1.4, 2.2, 2.8], point(-sideX, 1.1, sideZ), style.secondaryColor),
      box([1.4, 2.2, 2.8], point(sideX, 1.1, sideZ), style.structureColor),
      // Barrels are textured props now; only their glowing bands stay here.
      cylinder([0.09, 4.2, 0.09], point(-halfWidth - 1.8, 2.1, craneZ), style.metalColor),
      cylinder([0.09, 4.2, 0.09], point(halfWidth + 1.8, 2.1, craneZ), style.metalColor),
      box([craneWidth, 0.18, 0.25], point(0, 4.2, craneZ), style.metalColor),
      cylinder([0.07, 0.8, 0.07], point(0, 3.65, craneZ), style.metalColor),
      // Tripod work light on the right walkway, aimed across the pit.
      cylinder([0.025, 1.6, 0.025], point(halfWidth + 2.65, 0.75, propsZ + 3.3), style.metalColor, [0.32, 0, -0.3]),
      cylinder([0.025, 1.6, 0.025], point(halfWidth + 2.95, 0.75, propsZ + 3.3), style.metalColor, [0.32, 0, 0.3]),
      cylinder([0.025, 1.6, 0.025], point(halfWidth + 2.8, 0.75, propsZ + 3.55), style.metalColor, [-0.38, 0, 0]),
      box([0.36, 0.26, 0.18], point(halfWidth + 2.8, 1.58, propsZ + 3.4), style.metalColor),
      // Crate stack and a pallet of salvage on the left walkway.
      box([0.9, 0.55, 0.75], point(-halfWidth - 2.1, 0.275, propsZ + 2.2), style.secondaryColor, [0, -0.14, 0]),
      box([0.8, 0.5, 0.7], point(-halfWidth - 2.05, 0.8, propsZ + 2.2), 0x4b3325, [0, 0.1, 0]),
      box([1.3, 0.1, 1.0], point(-1.6, 0.05, containerZ + 1.3), 0x5b3a22),
    ],
    neon: [
      ...containerXs.flatMap((x, index) => [
        box([2.35, 0.045, 0.04], point(x, 0.25, containerZ + 0.58), index === 1 ? palette.accentColor : 0xff6b2b),
        box([2.35, 0.045, 0.04], point(x, 1.25, containerZ + 0.58), palette.accentColor),
      ]),
      box([1.1, 0.04, 0.04], point(-sideX, 1.8, sideZ + 1.42), palette.primaryColor),
      box([1.1, 0.04, 0.04], point(sideX, 1.8, sideZ + 1.42), palette.accentColor),
      // Work-light face and the glowing bands of the textured barrels.
      box([0.28, 0.18, 0.03], point(halfWidth + 2.8, 1.58, propsZ + 3.5), 0xffc46b),
      cylinder([0.35, 0.04, 0.35], point(-halfWidth - 1.25, 0.66, propsZ + 3.4), palette.accentColor),
      cylinder([0.35, 0.04, 0.35], point(halfWidth + 1.25, 0.66, propsZ + 3.4), 0xff6b2b),
      box([craneWidth - 0.4, 0.04, 0.04], point(0, 4.2, craneZ + 0.15), 0xff6b2b),
    ],
  });
};

export function createArchetypeArchitecture(
  options: ArchetypeArchitectureOptions,
): ArchetypeArchitectureResult {
  switch (options.architecture) {
    case "neon-rooftop": return createNeonRooftop(options);
    case "palace": return createPalace(options);
    case "penthouse": return createPenthouse(options);
    case "command": return createCommand(options);
    case "dock": return createDock(options);
  }
}
