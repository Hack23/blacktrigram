/**
 * Layout of the archetype dojangs (원형별 지하도장): distinct fight environments
 * built around the same physical fight area.
 *
 * Everything static is described as plain data in meters, relative to the
 * physical fight area. The renderer merges the parts into a few draw calls and
 * tests can check placement without a GPU.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 옥상도장배치
 */

import { KOREAN_COLORS } from "../../../../../types/constants/colors";
import {
  createArchetypeArchitecture,
  DOJANG_ARCHITECTURE_STYLES,
  type DojangArchitecture,
  type DojangArchitectureStyle,
} from "./dojangArchitecture";

export type Vec3 = readonly [number, number, number];

/** A primitive that is baked into one of the merged arena meshes. */
export interface StructurePart {
  readonly shape: "box" | "cylinder";
  /** Box: width, height, depth. Cylinder: top radius, height, bottom radius */
  readonly size: Vec3;
  readonly position: Vec3;
  readonly rotation?: Vec3;
  readonly color: number;
}

export interface SignSpec {
  readonly id: "dojang" | "underground" | "vital-strike" | "discipline";
  readonly text: string;
  readonly color: number;
  /** Center of the sign face, which always looks toward +z */
  readonly position: Vec3;
  readonly width: number;
  readonly height: number;
  readonly vertical?: boolean;
  /** Slightly unstable tube, like a sign that was never repaired */
  readonly flicker?: boolean;
}

/** What the dojang is used for right now; shown on the billboard. */
export type ArenaDiscipline = "combat" | "training";

/** Neon colors supplied by an archetype's dojang theme. */
export interface RooftopSignagePalette {
  readonly primaryColor: number;
  readonly accentColor: number;
  /** Optional archetype-specific text for the three main signs. */
  readonly signText?: {
    readonly primary: string;
    readonly secondary: string;
    readonly tertiary: string;
  };
}

const DEFAULT_NEON_PALETTE: RooftopSignagePalette = {
  primaryColor: KOREAN_COLORS.PRIMARY_CYAN,
  accentColor: KOREAN_COLORS.KOREAN_RED,
};

export interface RooftopLayout {
  readonly architecture: DojangArchitecture;
  readonly deck: { readonly width: number; readonly depth: number; readonly centerZ: number };
  readonly bulkhead: { readonly size: Vec3; readonly position: Vec3 };
  readonly gateRoof: { readonly width: number; readonly depth: number; readonly position: Vec3 } | null;
  readonly solids: readonly StructurePart[];
  /** Unlit parts bright enough to bloom */
  readonly neon: readonly StructurePart[];
  readonly lanterns: readonly Vec3[];
  readonly signs: readonly SignSpec[];
  /** Radius of the eight-trigram ring */
  readonly trigramRadius: number;
}

const PALETTE = {
  RUBBER: 0x15181a,
  WOOD: 0x5b3a22,
  LEATHER: 0x3a1416,
} as const;

/** Clear walkway between the fight boundary and the first structure. */
export const BACK_MARGIN = 2.4;
const SIDE_MARGIN = 9;
/** The camera stands on the deck, so it must reach far behind the fighters. */
const FRONT_MARGIN = 26;
const PARAPET_HEIGHT = 0.8;
const GATE_WIDTH = 4.8;
const GATE_HEIGHT = 2.75;
export const GATE_EAVE_LIFT = 0.34;
export const GATE_ROOF_RISE = 0.62;

/** Height of the upturned eave (처마) at a normalized position along the roof. */
export function getEaveLift(u: number): number {
  return GATE_EAVE_LIFT * Math.abs(u) ** 3;
}

/** Thin boxes that follow a polyline in a plane of constant z. */
export function createPolylineParts(
  points: readonly Vec3[],
  thickness: number,
  color: number,
): readonly StructurePart[] {
  return points.slice(1).map((end, index) => {
    const start = points[index];
    const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
    return {
      shape: "box",
      size: [Math.hypot(dx, dy) + thickness, thickness, thickness],
      position: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, start[2]],
      rotation: [0, 0, Math.atan2(dy, dx)],
      color,
    };
  });
}

/** Points on a cable that sags between two anchors. */
export function createCablePoints(
  from: Vec3,
  to: Vec3,
  sag: number,
  segments: number,
): readonly Vec3[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    return [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    ];
  });
}

/** Outline of the physical fight area, so its edge is readable in play. */
function createBoundary(
  width: number,
  depth: number,
  palette: RooftopSignagePalette = DEFAULT_NEON_PALETTE,
): readonly StructurePart[] {
  const line = 0.05;
  const y = 0.004; // below the fighters' contact shadows
  const edge = (size: Vec3, position: Vec3, color: number): StructurePart => ({
    shape: "box", size, position, color,
  });
  return [
    edge([width, 0.006, line], [0, y, -depth / 2], palette.accentColor),
    edge([width, 0.006, line], [0, y, depth / 2], palette.accentColor),
    edge([line, 0.006, depth], [-width / 2, y, 0], palette.primaryColor),
    edge([line, 0.006, depth], [width / 2, y, 0], palette.primaryColor),
  ];
}

/** Centers of the four boundary pylons just outside the fight-area corners. */
export function getCornerPylonPositions(width: number, depth: number): readonly Vec3[] {
  return [-1, 1].flatMap((x) =>
    [-1, 1].map((z): Vec3 => [x * (width / 2 + 0.3), 0, z * (depth / 2 + 0.3)]));
}

/**
 * Boundary pylons marking the four corners of the fight area: bolted base,
 * tapered shaft with a collar, glowing ring and beacon cap. The textured
 * hazard band wrapped around the shaft lives in the archetype props mesh;
 * these matte parts give it a complete silhouette on every quality tier.
 */
function createCornerPosts(
  width: number,
  depth: number,
  structureColor: number,
  neonColor: number,
  metalColor: number,
): {
  readonly solids: readonly StructurePart[];
  readonly neon: readonly StructurePart[];
} {
  const solids: StructurePart[] = [];
  const neon: StructurePart[] = [];
  for (const [x, , z] of getCornerPylonPositions(width, depth)) {
    solids.push(
      { shape: "box", size: [0.38, 0.08, 0.38], position: [x, 0.04, z], color: metalColor },
      { shape: "cylinder", size: [0.085, 0.72, 0.115], position: [x, 0.44, z], color: structureColor },
      { shape: "cylinder", size: [0.13, 0.07, 0.13], position: [x, 0.14, z], color: metalColor },
      { shape: "cylinder", size: [0.03, 0.14, 0.1], position: [x, 0.87, z], color: metalColor },
    );
    neon.push(
      { shape: "cylinder", size: [0.102, 0.045, 0.102], position: [x, 0.68, z], color: neonColor },
      { shape: "cylinder", size: [0.055, 0.09, 0.055], position: [x, 0.98, z], color: neonColor },
    );
  }
  return { solids, neon };
}

function createGate(
  z: number,
  roofWidth: number,
  roofDepth: number,
  palette: RooftopSignagePalette,
  style: DojangArchitectureStyle,
): {
  readonly solids: readonly StructurePart[];
  readonly neon: readonly StructurePart[];
} {
  const pillarX = GATE_WIDTH / 2;
  const pillars = [-pillarX, pillarX].flatMap((x): StructurePart[] => [
    { shape: "cylinder", size: [0.15, GATE_HEIGHT, 0.17], position: [x, GATE_HEIGHT / 2, z], color: style.structureColor },
    { shape: "cylinder", size: [0.24, 0.3, 0.3], position: [x, 0.15, z], color: style.metalColor },
    { shape: "box", size: [0.62, 0.16, 0.5], position: [x, GATE_HEIGHT - 0.06, z], color: style.secondaryColor },
  ]);
  const beams: StructurePart[] = [
    { shape: "box", size: [GATE_WIDTH + 0.7, 0.18, 0.2], position: [0, GATE_HEIGHT - 0.72, z], color: style.structureColor },
    { shape: "box", size: [GATE_WIDTH + 1, 0.2, 0.26], position: [0, GATE_HEIGHT + 0.08, z], color: style.secondaryColor },
    { shape: "box", size: [roofWidth * 0.94, 0.07, roofDepth * 0.8], position: [0, GATE_HEIGHT + 0.2, z], color: style.structureColor },
  ];
  // Rafter ends give the shaded underside of the roof its hanok rhythm.
  const rafters = Array.from({ length: 21 }, (_, index): StructurePart => ({
    shape: "box",
    size: [0.07, 0.07, 0.34],
    position: [((index - 10) / 10) * roofWidth * 0.45, GATE_HEIGHT + 0.2, z + roofDepth * 0.42],
    color: index % 2 === 0 ? style.secondaryColor : style.structureColor,
  }));
  const eave = Array.from({ length: 17 }, (_, index): Vec3 => {
    const u = index / 8 - 1;
    return [(u * roofWidth) / 2, GATE_HEIGHT + 0.27 + getEaveLift(u), z + roofDepth / 2 + 0.02];
  });
  const neon: StructurePart[] = [
    ...createPolylineParts(eave, 0.028, palette.primaryColor),
    ...[-pillarX, pillarX].map((x): StructurePart => ({
      shape: "box", size: [0.035, GATE_HEIGHT - 1.15, 0.03], position: [x, GATE_HEIGHT / 2 - 0.2, z + 0.17], color: palette.accentColor,
    })),
  ];
  return { solids: [...pillars, ...beams, ...rafters], neon };
}

/** Low roof wall with a light strip; no front wall, the camera stands there. */
function createParapet(
  deckWidth: number,
  backZ: number,
  palette: RooftopSignagePalette,
  style: DojangArchitectureStyle,
): {
  readonly solids: readonly StructurePart[];
  readonly neon: readonly StructurePart[];
} {
  const sideDepth = 18;
  const sideX = deckWidth / 2;
  const wall = (size: Vec3, position: Vec3, color: number): StructurePart => ({ shape: "box", size, position, color });
  // Recessed wall panels along the back wall, alternating two matte tones so
  // the long run reads as cladding instead of one flat slab.
  const panelCount = 14;
  const panelWidth = deckWidth / panelCount;
  const panels = Array.from({ length: panelCount }, (_, index) =>
    wall(
      [panelWidth - 0.34, PARAPET_HEIGHT - 0.3, 0.04],
      [(-panelCount / 2 + index + 0.5) * panelWidth, PARAPET_HEIGHT / 2, backZ + 0.17],
      index % 2 === 0 ? style.secondaryColor : style.wallColor,
    ));
  return {
    solids: [
      wall([deckWidth, PARAPET_HEIGHT, 0.3], [0, PARAPET_HEIGHT / 2, backZ], style.wallColor),
      wall([deckWidth, 0.08, 0.42], [0, PARAPET_HEIGHT + 0.04, backZ], style.metalColor),
      // Scuffed kick plate along the base of the back wall.
      wall([deckWidth, 0.14, 0.36], [0, 0.07, backZ + 0.03], style.metalColor),
      ...panels,
      ...[-sideX, sideX].map((x) =>
        wall([0.3, PARAPET_HEIGHT, sideDepth], [x, PARAPET_HEIGHT / 2, backZ + sideDepth / 2], style.wallColor)),
      // Buttresses break up the long back wall.
      ...Array.from({ length: 9 }, (_, index) =>
        wall([0.22, PARAPET_HEIGHT, 0.2], [((index - 4) / 4) * (sideX - 0.5), PARAPET_HEIGHT / 2, backZ + 0.24], style.metalColor)),
    ],
    neon: [
      wall([deckWidth, 0.03, 0.03], [0, PARAPET_HEIGHT - 0.06, backZ + 0.17], palette.primaryColor),
      // Low accent strip washes the walkway in front of the wall.
      wall([deckWidth, 0.025, 0.025], [0, 0.18, backZ + 0.2], palette.accentColor),
    ],
  };
}

/** Billboard below the lantern cable, so nothing hangs in front of its text. */
const BOARD = { width: 1.96, height: 1.02, y: 1.98 } as const;
const VITAL_SIGN = { width: 0.52, height: 1.5, y: 2.5 } as const;

/**
 * Sign column beside the gate. Its place does not depend on the arena size,
 * because the camera frames the fighters equally close in every arena.
 */
const VITAL_SIGN_X = GATE_WIDTH / 2 + 0.5;
const BOARD_X = VITAL_SIGN_X + (VITAL_SIGN.width + BOARD.width) / 2 + 0.08;

/** Backing and supports keep every sign attached in every architecture. */
function createSignMounts(z: number, style: DojangArchitectureStyle): readonly StructurePart[] {
  const post = (x: number, height: number, partZ: number): StructurePart => ({
    shape: "cylinder", size: [0.045, height, 0.045], position: [x, height / 2, partZ], color: style.metalColor,
  });
  const vitalZ = z - 0.75;
  return [
    {
      shape: "box",
      size: [VITAL_SIGN.width + 0.12, VITAL_SIGN.height + 0.12, 0.08],
      position: [VITAL_SIGN_X, VITAL_SIGN.y, vitalZ - 0.06],
      color: style.secondaryColor,
    },
    post(VITAL_SIGN_X + VITAL_SIGN.width / 2 + 0.06, VITAL_SIGN.y + VITAL_SIGN.height / 2, vitalZ),
    // Billboard mast and its dark backing.
    post(BOARD_X - 0.75, BOARD.y + BOARD.height / 2, z - 0.75),
    post(BOARD_X + 0.75, BOARD.y + BOARD.height / 2, z - 0.75),
    { shape: "box", size: [BOARD.width, BOARD.height, 0.12], position: [BOARD_X, BOARD.y, z - 0.7], color: PALETTE.RUBBER },
  ];
}

/** Training gear and roof machinery that frame the fight without entering it. */
function createProps(halfWidth: number, z: number, style: DojangArchitectureStyle): readonly StructurePart[] {
  const bagX = -halfWidth + 1.05;
  const dummyX = VITAL_SIGN_X;
  const tankX = Math.max(halfWidth + 2.4, BOARD_X + BOARD.width / 2 + 1.1);
  const post = (x: number, height: number, partZ = z): StructurePart => ({
    shape: "cylinder", size: [0.045, height, 0.045], position: [x, height / 2, partZ], color: style.metalColor,
  });
  return [
    // Heavy bag on a steel frame
    post(bagX - 0.62, 2.35), post(bagX + 0.62, 2.35),
    { shape: "box", size: [1.34, 0.08, 0.08], position: [bagX, 2.35, z], color: style.metalColor },
    { shape: "cylinder", size: [0.012, 0.42, 0.012], position: [bagX, 2.12, z], color: style.metalColor },
    { shape: "cylinder", size: [0.18, 1.12, 0.19], position: [bagX, 1.36, z], color: PALETTE.LEATHER },
    { shape: "cylinder", size: [0.196, 0.07, 0.196], position: [bagX, 1.62, z], color: PALETTE.RUBBER },
    // Wooden dummy (목인장)
    { shape: "cylinder", size: [0.12, 1.62, 0.13], position: [dummyX, 0.86, z], color: PALETTE.WOOD },
    { shape: "box", size: [0.7, 0.1, 0.7], position: [dummyX, 0.05, z], color: style.metalColor },
    ...[[1.36, 0.42], [1.22, -0.42], [0.92, 0]].map(([y, yaw]): StructurePart => ({
      shape: "cylinder", size: [0.025, 0.5, 0.04], position: [dummyX + yaw * 0.45, y, z + 0.28], rotation: [Math.PI / 2, 0, -yaw], color: PALETTE.WOOD,
    })),
    // Water tank and air handling units
    { shape: "cylinder", size: [0.95, 1.9, 0.95], position: [tankX, 1.75, z - 0.4], color: style.metalColor },
    { shape: "cylinder", size: [0.1, 0.5, 1.02], position: [tankX, 2.95, z - 0.4], color: style.metalColor },
    ...[-0.6, 0.6].map((x) => post(tankX + x, 0.9, z - 0.2)),
    { shape: "box", size: [1.9, 1.05, 1.1], position: [tankX + 2.4, 0.53, z], color: style.metalColor },
    { shape: "box", size: [1.5, 0.06, 0.02], position: [tankX + 2.4, 0.75, z + 0.56], color: PALETTE.RUBBER },
    { shape: "box", size: [1.5, 0.06, 0.02], position: [tankX + 2.4, 0.55, z + 0.56], color: PALETTE.RUBBER },
  ];
}

const DISCIPLINE_SIGN: Readonly<Record<ArenaDiscipline, string>> = {
  combat: "전투",
  training: "수련",
};

/**
 * Describe the complete rooftop for a fight area.
 *
 * @param worldWidth - Physical arena width in meters
 * @param worldDepth - Physical arena depth in meters
 * @param signage - Optional archetype neon palette and sign text; the default
 *                  keeps the original Black Trigram cyan/red treatment.
 * @param architecture - Foreground silhouette; defaults to the legacy palace
 *                       layout for callers that do not specify an archetype.
 */
export function createRooftopLayout(
  worldWidth: number,
  worldDepth: number,
  discipline: ArenaDiscipline = "combat",
  signage?: RooftopSignagePalette,
  architecture: DojangArchitecture = "palace",
): RooftopLayout {
  const palette = signage ?? DEFAULT_NEON_PALETTE;
  const style = DOJANG_ARCHITECTURE_STYLES[architecture];
  const halfWidth = worldWidth / 2;
  const backZ = -(worldDepth / 2 + BACK_MARGIN);
  const deckWidth = worldWidth + SIDE_MARGIN * 2;
  const deckDepth = worldDepth + BACK_MARGIN + FRONT_MARGIN;
  const gateZ = backZ + 0.7;
  const propsZ = backZ + 1.1;
  const roofWidth = GATE_WIDTH + 1.7;
  const roofDepth = 1.5;

  const bulkheadSize: Vec3 = [5.4, 3.7, 2.2];
  const bulkheadPosition: Vec3 = [-(halfWidth + 2.6), bulkheadSize[1] / 2, backZ - 0.2];
  const bulkheadFront = bulkheadPosition[2] + bulkheadSize[2] / 2;
  const doorX = bulkheadPosition[0] + 1.75;

  const boundary = createBoundary(worldWidth, worldDepth, palette);
  const posts = createCornerPosts(
    worldWidth,
    worldDepth,
    style.structureColor,
    signage ? palette.primaryColor : KOREAN_COLORS.ACCENT_GOLD,
    style.metalColor,
  );
  const gate: { solids: readonly StructurePart[]; neon: readonly StructurePart[] } = architecture === "palace"
    ? createGate(gateZ, roofWidth, roofDepth, palette, style)
    : { solids: [], neon: [] };
  const parapet = createParapet(deckWidth, backZ, palette, style);
  const props: readonly StructurePart[] = architecture === "palace"
    ? createProps(halfWidth, propsZ, style)
    : [];
  const signMounts = createSignMounts(propsZ, style);
  const signature = createArchetypeArchitecture({
    architecture,
    halfWidth,
    backZ,
    gateZ,
    propsZ,
    palette,
  });

  const eaveX = roofWidth / 2;
  const eaveY = GATE_HEIGHT + 0.25 + GATE_EAVE_LIFT;
  const cables = architecture === "palace" ? [
    createCablePoints([-eaveX, eaveY, gateZ], [bulkheadPosition[0] + 2.7, 3.35, gateZ], 0.34, 10),
    createCablePoints([eaveX, eaveY, gateZ], [halfWidth + 1.6, 3.2, gateZ], 0.34, 10),
  ] : [];
  const signText = signage?.signText;

  return {
    architecture,
    deck: {
      width: deckWidth,
      depth: deckDepth,
      centerZ: backZ + deckDepth / 2,
    },
    bulkhead: { size: bulkheadSize, position: bulkheadPosition },
    gateRoof: architecture === "palace" ? {
      width: roofWidth,
      depth: roofDepth,
      position: [0, GATE_HEIGHT + 0.24, gateZ],
    } : null,
    solids: [
      ...posts.solids,
      ...gate.solids,
      ...parapet.solids,
      ...props,
      ...signMounts,
      ...signature.solids,
      ...cables.flatMap((cable) => createPolylineParts(cable, 0.014, PALETTE.RUBBER)),
      // Stairwell door down to the underground club
      { shape: "box", size: [1.1, 2.1, 0.08], position: [doorX, 1.05, bulkheadFront + 0.03], color: style.metalColor },
      { shape: "box", size: [bulkheadSize[0] + 0.3, 0.14, bulkheadSize[2] + 0.4], position: [bulkheadPosition[0], bulkheadSize[1] + 0.05, bulkheadPosition[2]], color: style.metalColor },
    ],
    neon: [
      ...boundary,
      ...posts.neon,
      ...gate.neon,
      ...parapet.neon,
      ...signature.neon,
      { shape: "box", size: [1.18, 0.035, 0.03], position: [doorX, 2.16, bulkheadFront + 0.06], color: signage ? palette.primaryColor : KOREAN_COLORS.ACCENT_GOLD },
    ],
    // Every second cable point carries a silk lantern; only the palace uses them.
    lanterns: architecture === "palace" ? cables.flatMap((cable) =>
      cable
        .filter((_, index) => index % 2 === 1)
        .map(([x, y, z]): Vec3 => [x, y - 0.24, z])) : [],
    signs: [
      { id: "dojang", text: signText?.primary ?? "흑괘", color: signage ? signage.primaryColor : KOREAN_COLORS.ACCENT_GOLD, position: [0, GATE_HEIGHT - 0.32, gateZ + 0.16], width: 1.5, height: 0.6 },
      { id: "underground", text: signText?.secondary ?? "지하도장", color: signage ? signage.accentColor : KOREAN_COLORS.PRIMARY_RED, position: [doorX - 0.45, 2.75, bulkheadFront + 0.08], width: 2.5, height: 0.72, flicker: true },
      { id: "vital-strike", text: signText?.tertiary ?? "급소격", color: signage ? signage.accentColor : KOREAN_COLORS.PRIMARY_RED, position: [VITAL_SIGN_X, VITAL_SIGN.y, propsZ - 0.75], width: VITAL_SIGN.width, height: VITAL_SIGN.height, vertical: true },
      { id: "discipline", text: DISCIPLINE_SIGN[discipline], color: signage ? signage.primaryColor : KOREAN_COLORS.PRIMARY_CYAN, position: [BOARD_X, BOARD.y, propsZ - 0.62], width: BOARD.width - 0.12, height: BOARD.height - 0.12 },
    ],
    trigramRadius: Math.min(worldWidth, worldDepth) * 0.36,
  };
}
