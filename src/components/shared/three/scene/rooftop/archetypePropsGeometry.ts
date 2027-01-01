/**
 * Textured hero props for each archetype dojang, baked into one geometry.
 *
 * The matte architecture in `dojangArchitecture` gives every arena its
 * silhouette; this builder adds the surfaces players actually look at:
 * glowing monitors, server fronts, container doors, the heavy bag, banners,
 * barrels, radar dish and the boundary-pylon hazard bands. UVs are remapped
 * into the shared texture atlas (see `arenaSurfaceTextures`), so all of it
 * renders as a single draw call. Placement is plain data and is tested
 * without a GPU, like the rest of the rooftop layout.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 원형별소품형상
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ATLAS_TILES, getAtlasTileRect, type AtlasTile } from "./arenaSurfaceTextures";
import type { DojangArchitecture } from "./dojangArchitecture";
import { BACK_MARGIN, getCornerPylonPositions, type Vec3 } from "./rooftopLayout";

export interface PropLed {
  readonly position: Vec3;
  readonly color: number;
  /** Box size multiplier (lamp bulbs and beacons are larger than LEDs). */
  readonly scale: number;
  /** Phase offset of the breathing pulse. */
  readonly phase: number;
}

export interface PracticalLight {
  readonly position: Vec3;
  readonly color: number;
  readonly intensity: number;
  readonly distance: number;
}

export interface ArchetypePropsBuild {
  readonly geometry: THREE.BufferGeometry;
  readonly leds: readonly PropLed[];
  /** Hacker desk: rotating holo ring above the monitors. */
  readonly holoRing?: { readonly position: Vec3; readonly color: number };
  /** Command deck: rotating scanner bar across the radar dish. */
  readonly radarScanner?: { readonly position: Vec3; readonly color: number };
  readonly practicalLight?: PracticalLight;
}

export interface ArchetypePropsOptions {
  readonly architecture: DojangArchitecture;
  readonly worldWidth: number;
  readonly worldDepth: number;
  readonly primaryColor: number;
  readonly accentColor: number;
}

type Part = THREE.BufferGeometry;

/** Remap a geometry's 0-1 UVs into one atlas tile. */
function toTile(geometry: Part, tile: AtlasTile): Part {
  const rect = getAtlasTileRect(tile);
  const uv = geometry.getAttribute("uv");
  if (uv) {
    // Clamp first: some primitives (sphere poles) emit slightly out-of-range
    // UVs, which would sample the neighboring tile across the atlas edge.
    const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        rect.u0 + clamp01(uv.getX(i)) * (rect.u1 - rect.u0),
        rect.v0 + clamp01(uv.getY(i)) * (rect.v1 - rect.v0),
      );
    }
    uv.needsUpdate = true;
  }
  return geometry;
}

const transform = new THREE.Object3D();
function place(geometry: Part, position: Vec3, rotation: Vec3 = [0, 0, 0]): Part {
  transform.position.set(...position);
  transform.rotation.set(...rotation);
  transform.updateMatrix();
  geometry.applyMatrix4(transform.matrix);
  return geometry;
}

function box(size: Vec3, position: Vec3, tile: AtlasTile, rotation: Vec3 = [0, 0, 0]): Part {
  return place(toTile(new THREE.BoxGeometry(...size), tile), position, rotation);
}

function cylinder(
  radii: readonly [number, number],
  height: number,
  position: Vec3,
  tile: AtlasTile,
  rotation: Vec3 = [0, 0, 0],
  openEnded = false,
  segments = 18,
): Part {
  return place(
    toTile(new THREE.CylinderGeometry(radii[0], radii[1], height, segments, 1, openEnded), tile),
    position,
    rotation,
  );
}

function plane(size: readonly [number, number], position: Vec3, tile: AtlasTile, rotation: Vec3 = [0, 0, 0]): Part {
  return place(toTile(new THREE.PlaneGeometry(...size), tile), position, rotation);
}

/** Cylinder stretched between two points (cables, legs, feed arms). */
function tubeBetween(from: Vec3, to: Vec3, radius: number, tile: AtlasTile): Part {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const length = dir.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 6);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );
  const matrix = new THREE.Matrix4().compose(mid, quaternion, new THREE.Vector3(1, 1, 1));
  geometry.applyMatrix4(matrix);
  return toTile(geometry, tile);
}

interface Ctx {
  readonly halfWidth: number;
  readonly backZ: number;
  readonly gateZ: number;
  readonly propsZ: number;
  readonly primaryColor: number;
  readonly accentColor: number;
}

interface Build {
  readonly parts: Part[];
  readonly leds: PropLed[];
  holoRing?: ArchetypePropsBuild["holoRing"];
  radarScanner?: ArchetypePropsBuild["radarScanner"];
  practicalLight?: PracticalLight;
}

/** Hazard-wrapped pylons (every archetype) plus two traffic cones at the back. */
function addCornerDressing(build: Build, ctx: Ctx, worldWidth: number, worldDepth: number): void {
  for (const [x, , z] of getCornerPylonPositions(worldWidth, worldDepth)) {
    // Textured hazard band around the tapered shaft, between collar and ring.
    build.parts.push(cylinder([0.1, 0.112], 0.2, [x, 0.42, z], ATLAS_TILES.HAZARD, [0, 0, 0], true));
  }
  for (const side of [-1, 1]) {
    const x = side * (ctx.halfWidth + 1.1);
    const z = ctx.backZ + 1.0;
    build.parts.push(box([0.32, 0.04, 0.32], [x, 0.02, z], ATLAS_TILES.PANEL));
    build.parts.push(place(toTile(new THREE.ConeGeometry(0.17, 0.44, 18), ATLAS_TILES.HAZARD), [x, 0.26, z]));
    build.parts.push(cylinder([0.095, 0.115], 0.09, [x, 0.3, z], ATLAS_TILES.BANNER, [0, 0, 0], true));
  }
}

/** Hacker penthouse: triple-monitor workstation, glass PC, server wall. */
function buildPenthouse(ctx: Ctx): Build {
  const { halfWidth, backZ, propsZ, primaryColor, accentColor } = ctx;
  const parts: Part[] = [];
  const leds: PropLed[] = [];
  const rackZ = backZ - 1;
  const consoleX = halfWidth + 2;
  const consoleZ = propsZ + 1;

  // Server fronts over the matte rack boxes, with a cable run to the desk.
  const rackXs = Array.from({ length: 4 }, (_, i) => (i - 1.5) * 1.45);
  rackXs.forEach((x, i) => {
    parts.push(plane([1.18, 2.62], [x, 1.42, rackZ + 0.46], ATLAS_TILES.SERVER));
    leds.push(
      { position: [x - 0.42, 2.25, rackZ + 0.5], color: 0x2eff8f, scale: 1, phase: i * 1.3 },
      { position: [x - 0.3, 1.7, rackZ + 0.5], color: primaryColor, scale: 1, phase: i * 0.7 + 2 },
      { position: [x - 0.18, 1.05, rackZ + 0.5], color: i % 2 ? accentColor : 0xffb03a, scale: 1, phase: i * 2.1 + 4 },
    );
  });
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(consoleX - 0.7, 0.3, consoleZ - 0.3),
    new THREE.Vector3(consoleX - 1.9, 0.07, consoleZ - 0.7),
    new THREE.Vector3(3.4, 0.07, rackZ + 0.9),
    new THREE.Vector3(2.5, 0.25, rackZ + 0.55),
  ]);
  parts.push(toTile(new THREE.TubeGeometry(cable, 24, 0.028, 6), ATLAS_TILES.PANEL));
  // Drops from the cable tray down to the racks.
  parts.push(tubeBetween([1.4, 3.55, backZ + 0.7], [1.4, 2.9, rackZ + 0.2], 0.018, ATLAS_TILES.PANEL));
  parts.push(tubeBetween([-1.4, 3.55, backZ + 0.7], [-1.4, 2.9, rackZ + 0.2], 0.018, ATLAS_TILES.PANEL));

  // Desk: diamond-plate top, paneled body, hazard kick strip.
  parts.push(box([2.0, 0.08, 0.95], [consoleX, 0.98, consoleZ], ATLAS_TILES.DIAMOND));
  parts.push(box([1.9, 0.9, 0.82], [consoleX, 0.48, consoleZ], ATLAS_TILES.PANEL));
  parts.push(box([1.7, 0.05, 0.02], [consoleX, 0.82, consoleZ + 0.42], ATLAS_TILES.HAZARD));
  parts.push(box([1.7, 0.04, 0.02], [consoleX, 0.1, consoleZ + 0.42], ATLAS_TILES.HAZARD));

  // Three monitors: PANEL shells with glowing screen faces.
  const monitor = (x: number, y: number, z: number, w: number, h: number, tile: AtlasTile, ry: number): void => {
    parts.push(cylinder([0.03, 0.03], 0.42, [x, y - h / 2 - 0.18, z - 0.06], ATLAS_TILES.PANEL, [0, ry, 0]));
    parts.push(box([w, h, 0.05], [x, y, z], ATLAS_TILES.PANEL, [-0.1, ry, 0]));
    const face = new THREE.PlaneGeometry(w - 0.1, h - 0.1);
    face.translate(0, 0, 0.031);
    parts.push(place(toTile(face, tile), [x, y, z], [-0.1, ry, 0]));
  };
  monitor(consoleX, 1.66, consoleZ - 0.3, 1.62, 0.74, ATLAS_TILES.SCREEN_CODE, 0);
  monitor(consoleX - 1.08, 1.62, consoleZ - 0.12, 1.05, 0.62, ATLAS_TILES.SCREEN_MAP, 0.52);
  monitor(consoleX + 1.08, 1.62, consoleZ - 0.12, 1.05, 0.62, ATLAS_TILES.SCREEN_RADAR, -0.52);

  // Keyboard, mouse, mug and the glass PC tower with lit fans.
  parts.push(plane([0.98, 0.36], [consoleX, 1.05, consoleZ + 0.2], ATLAS_TILES.KEYBOARD, [-1.25, 0, 0]));
  const mouse = new THREE.SphereGeometry(0.055, 12, 8);
  mouse.scale(1, 0.45, 1.5);
  parts.push(place(toTile(mouse, ATLAS_TILES.PANEL), [consoleX + 0.74, 1.045, consoleZ + 0.22]));
  parts.push(cylinder([0.045, 0.04], 0.1, [consoleX - 0.82, 1.07, consoleZ + 0.18], ATLAS_TILES.HAZARD));
  parts.push(box([0.36, 0.66, 0.8], [consoleX + 1.5, 0.33, consoleZ + 0.2], ATLAS_TILES.GLASS_TOWER, [0, -0.12, 0]));
  parts.push(box([0.38, 0.05, 0.82], [consoleX + 1.5, 0.68, consoleZ + 0.2], ATLAS_TILES.PANEL, [0, -0.12, 0]));
  leds.push(
    { position: [consoleX - 0.5, 0.12, consoleZ + 0.44], color: primaryColor, scale: 1.4, phase: 0.4 },
    { position: [consoleX + 1.33, 0.45, consoleZ + 0.62], color: 0x2eff8f, scale: 1.2, phase: 2.2 },
  );

  // Operator chair pulled up to the desk.
  const chairZ = consoleZ + 1.05;
  parts.push(box([0.56, 0.07, 0.5], [consoleX, 0.62, chairZ], ATLAS_TILES.PANEL));
  parts.push(box([0.56, 0.8, 0.07], [consoleX, 1.18, chairZ + 0.3], ATLAS_TILES.PANEL, [0.12, 0, 0]));
  parts.push(cylinder([0.035, 0.035], 0.58, [consoleX, 0.32, chairZ], ATLAS_TILES.PANEL));
  parts.push(cylinder([0.3, 0.34], 0.05, [consoleX, 0.03, chairZ], ATLAS_TILES.PANEL));

  return {
    parts,
    leds,
    holoRing: { position: [consoleX, 2.42, consoleZ - 0.15], color: primaryColor },
    practicalLight: {
      position: [consoleX, 1.75, consoleZ + 0.45],
      color: primaryColor,
      intensity: 7,
      distance: 5.5,
    },
  };
}

/** Command deck: tactical map table, monitor stand, radar dish, cases. */
function buildCommand(ctx: Ctx): Build {
  const { halfWidth, backZ, propsZ, primaryColor, accentColor } = ctx;
  const parts: Part[] = [];
  const leds: PropLed[] = [];
  const mastX = halfWidth + 2.3;
  const mastZ = backZ - 0.8;
  const tableX = -halfWidth - 2;
  const tableZ = propsZ + 1.4;

  // Glowing tactical map inset into the table top.
  parts.push(plane([1.8, 1.0], [tableX, 1.09, tableZ], ATLAS_TILES.SCREEN_MAP, [-Math.PI / 2, 0, 0]));
  parts.push(box([1.9, 0.03, 0.04], [tableX, 1.09, tableZ + 0.52], ATLAS_TILES.HAZARD));
  parts.push(box([1.9, 0.03, 0.04], [tableX, 1.09, tableZ - 0.52], ATLAS_TILES.HAZARD));

  // Monitor on the stand at the left walkway: data terminal face.
  const monX = -halfWidth - 2.2;
  const monZ = propsZ + 2.6;
  const face = new THREE.PlaneGeometry(1.2, 0.7);
  face.translate(0, 0, 0.045);
  parts.push(place(toTile(face, ATLAS_TILES.SCREEN_CODE), [monX, 1.75, monZ], [0, 0.25, 0]));
  leds.push({ position: [monX + 0.55, 1.42, monZ + 0.18], color: 0x2eff8f, scale: 1, phase: 1.1 });

  // Radar dish (spherical cap) with feed arm over the placeholder cylinder.
  const dish = new THREE.SphereGeometry(1.15, 24, 10, 0, Math.PI * 2, 0, 0.92);
  dish.scale(1, 1, 0.42);
  parts.push(place(toTile(dish, ATLAS_TILES.PANEL), [mastX, 4.42, mastZ - 0.18], [2.35, 0, 0]));
  parts.push(tubeBetween([mastX, 3.8, mastZ], [mastX, 4.15, mastZ + 0.32], 0.025, ATLAS_TILES.PANEL));
  parts.push(box([0.16, 0.16, 0.16], [mastX, 4.18, mastZ + 0.36], ATLAS_TILES.HAZARD));
  leds.push(
    { position: [mastX, 4.62, mastZ], color: accentColor, scale: 2.2, phase: 0 },
    { position: [mastX, 3.5, mastZ + 0.08], color: primaryColor, scale: 1.2, phase: 3 },
  );

  // Equipment cases with hazard latches, stacked at the right walkway.
  const caseStack = (x: number, z: number, ry: number): void => {
    parts.push(box([0.95, 0.45, 0.65], [x, 0.225, z], ATLAS_TILES.PANEL, [0, ry, 0]));
    parts.push(box([0.85, 0.4, 0.6], [x, 0.65, z], ATLAS_TILES.DIAMOND, [0, ry - 0.22, 0]));
    parts.push(box([0.7, 0.04, 0.02], [x, 0.45, z + 0.34], ATLAS_TILES.HAZARD, [0, ry, 0]));
  };
  caseStack(halfWidth + 1.7, propsZ + 2.3, 0.16);
  caseStack(-halfWidth - 1.7, propsZ + 3.9, -0.3);
  leds.push({ position: [halfWidth + 1.7, 0.87, propsZ + 2.62], color: primaryColor, scale: 1, phase: 5 });

  // Barrier faces get a stenciled container-style wrap.
  parts.push(plane([1.5, 0.42], [-halfWidth - 1.3, 0.25, propsZ + 3.31], ATLAS_TILES.CONTAINER));
  parts.push(plane([1.5, 0.42], [halfWidth + 1.3, 0.25, propsZ + 3.31], ATLAS_TILES.CONTAINER));

  return {
    parts,
    leds,
    radarScanner: { position: [mastX, 4.3, mastZ + 0.12], color: accentColor },
    practicalLight: {
      position: [tableX, 1.7, tableZ + 0.3],
      color: primaryColor,
      intensity: 5,
      distance: 5,
    },
  };
}

/** Dock pit: container faces, barrel cluster, tires, crates, crane hook. */
function buildDock(ctx: Ctx): Build {
  const { halfWidth, backZ, propsZ, accentColor } = ctx;
  const parts: Part[] = [];
  const leds: PropLed[] = [];
  const containerZ = backZ - 1.1;
  const containerXs = halfWidth < 5 ? [0, 3] : [-3, 0, 3];
  const craneZ = backZ + 1.2;
  const craneWidth = halfWidth * 2 + 3.6;

  // Corrugated, rust-streaked faces over the matte container boxes.
  for (const x of containerXs) {
    parts.push(plane([2.62, 1.36], [x, 0.74, containerZ + 0.56], ATLAS_TILES.CONTAINER));
    if (x !== 0) {
      parts.push(plane([2.62, 1.36], [x, 2.2, containerZ + 0.56], ATLAS_TILES.CONTAINER));
    }
  }

  // Hazard strip along the crane beam and its hanging hook block.
  parts.push(box([craneWidth - 0.4, 0.15, 0.02], [0, 4.2, craneZ + 0.14], ATLAS_TILES.HAZARD));
  parts.push(cylinder([0.022, 0.022], 1.05, [1.2, 3.6, craneZ], ATLAS_TILES.PANEL));
  parts.push(box([0.2, 0.28, 0.12], [1.2, 2.95, craneZ], ATLAS_TILES.HAZARD));
  parts.push(place(toTile(new THREE.TorusGeometry(0.11, 0.035, 8, 14, Math.PI * 1.4), ATLAS_TILES.PANEL), [1.2, 2.72, craneZ], [0, 0, Math.PI * 0.85]));

  // Textured barrel cluster (the matte solids were removed with the upgrade).
  const barrel = (x: number, z: number): void => {
    parts.push(cylinder([0.335, 0.335], 0.9, [x, 0.45, z], ATLAS_TILES.BARREL));
    parts.push(cylinder([0.345, 0.345], 0.05, [x, 0.9, z], ATLAS_TILES.PANEL));
  };
  barrel(-halfWidth - 1.25, propsZ + 3.4);
  barrel(halfWidth + 1.25, propsZ + 3.4);
  barrel(halfWidth + 1.85, propsZ + 3.85);

  // Tire stacks flanking the pit.
  const tires = (x: number, z: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      const tire = new THREE.TorusGeometry(0.3, 0.115, 10, 22);
      parts.push(place(toTile(tire, ATLAS_TILES.PANEL), [x, 0.13 + i * 0.23, z], [Math.PI / 2, 0, i * 0.4]));
    }
  };
  tires(-halfWidth - 2.0, propsZ + 2.4, 3);
  tires(halfWidth + 2.5, propsZ + 4.1, 2);

  // Wooden crate stack and pallet slats near the containers.
  parts.push(box([0.9, 0.55, 0.75], [-halfWidth - 2.1, 0.275, propsZ + 2.2], ATLAS_TILES.WOOD, [0, -0.14, 0]));
  parts.push(box([0.8, 0.5, 0.7], [-halfWidth - 2.05, 0.8, propsZ + 2.2], ATLAS_TILES.WOOD, [0, 0.1, 0]));
  for (let i = 0; i < 4; i++) {
    parts.push(box([1.3, 0.035, 0.16], [-1.6, 0.1, containerZ + 0.95 + i * 0.24], ATLAS_TILES.WOOD));
  }
  parts.push(box([1.3, 0.04, 0.9], [-1.6, 0.02, containerZ + 1.3], ATLAS_TILES.PANEL));

  // The tripod work light (matte head in the architecture) gets a warm bulb.
  leds.push(
    { position: [halfWidth + 2.8, 1.58, propsZ + 3.52], color: 0xffc46b, scale: 3.2, phase: 0 },
    { position: [-halfWidth - 1.25, 0.68, propsZ + 3.76], color: accentColor, scale: 1.3, phase: 2 },
  );

  return {
    parts,
    leds,
    practicalLight: {
      position: [halfWidth + 2.8, 1.6, propsZ + 3.6],
      color: 0xffb45e,
      intensity: 9,
      distance: 7,
    },
  };
}

/** Palace dojang: leather bag, wooden dummy, stone lanterns, banners, rack. */
function buildPalace(ctx: Ctx): Build {
  const { halfWidth, backZ, propsZ, primaryColor } = ctx;
  const parts: Part[] = [];
  const leds: PropLed[] = [];
  const bagX = -halfWidth + 1.05;
  const dummyX = 2.9; // VITAL_SIGN_X in rooftopLayout
  const lanternXs = [-halfWidth - 1.5, halfWidth + 1.5];
  const bannerXs = [-halfWidth - 2.4, halfWidth + 2.4];
  const bannerZ = backZ + 1.2;

  // Leather heavy-bag wrap with steel cap rings over the matte bag.
  parts.push(cylinder([0.192, 0.198], 1.14, [bagX, 1.36, propsZ], ATLAS_TILES.LEATHER));
  parts.push(cylinder([0.2, 0.2], 0.07, [bagX, 1.92, propsZ], ATLAS_TILES.PANEL));
  parts.push(cylinder([0.2, 0.2], 0.07, [bagX, 0.8, propsZ], ATLAS_TILES.PANEL));

  // Wooden dummy (목인장) wrap + arms.
  parts.push(cylinder([0.128, 0.138], 1.64, [dummyX, 0.87, propsZ], ATLAS_TILES.WOOD));
  for (const [y, yaw] of [[1.36, 0.42], [1.22, -0.42], [0.92, 0]] as const) {
    parts.push(cylinder(
      [0.042, 0.048],
      0.52,
      [dummyX + yaw * 0.45, y, propsZ + 0.28],
      ATLAS_TILES.WOOD,
      [Math.PI / 2, 0, -yaw],
    ));
  }

  // Stone lantern housings around the glowing cores.
  for (const x of lanternXs) {
    const z = propsZ + 2;
    parts.push(box([0.52, 0.18, 0.52], [x, 0.09, z], ATLAS_TILES.STONE));
    parts.push(cylinder([0.125, 0.14], 0.68, [x, 0.5, z], ATLAS_TILES.STONE));
    parts.push(box([0.46, 0.1, 0.46], [x, 1.36, z], ATLAS_TILES.STONE));
    parts.push(box([0.34, 0.05, 0.34], [x, 0.95, z], ATLAS_TILES.STONE));
    leds.push({ position: [x, 1.06, z], color: primaryColor, scale: 3.4, phase: x > 0 ? 0 : 2.4 });
  }

  // Painted banner faces on the matte banner boards.
  for (const x of bannerXs) {
    parts.push(plane([0.52, 1.24], [x, 2.15, bannerZ + 0.09], ATLAS_TILES.BANNER));
  }

  // Weapon rack staffs and bench get the wood treatment over matte parts.
  const rackX = halfWidth + 2.6;
  const rackZ = propsZ + 2.6;
  for (const dx of [-0.3, 0, 0.3]) {
    parts.push(cylinder([0.03, 0.03], 1.72, [rackX + dx, 0.86, rackZ + 0.1], ATLAS_TILES.WOOD, [0.12, 0, dx * 0.1]));
  }
  parts.push(box([1.6, 0.09, 0.42], [-halfWidth + 1.9, 0.46, propsZ + 0.9], ATLAS_TILES.WOOD));

  // Folded training mats (cloth banner tile) stacked on the bench, safely
  // behind the fight boundary like every other prop.
  const matX = -halfWidth + 1.9;
  [0.57, 0.7, 0.83].forEach((y, i) => {
    parts.push(box([1.0, 0.12, 0.62], [matX, y, propsZ + 0.9], ATLAS_TILES.BANNER, [0, i * 0.06 - 0.06, 0]));
  });

  return {
    parts,
    leds,
    practicalLight: {
      position: [-(halfWidth + 1.5), 1.15, propsZ + 2.2],
      color: primaryColor,
      intensity: 6,
      distance: 6,
    },
  };
}

/** Amsalja rooftop: AC fan faces, vent stack, pipe run, mast cabinets. */
function buildNeonRooftop(ctx: Ctx): Build {
  const { halfWidth, backZ, propsZ, primaryColor, accentColor } = ctx;
  const parts: Part[] = [];
  const leds: PropLed[] = [];
  const mastZ = backZ + 1.2;
  const mastXs = [-halfWidth - 1.8, halfWidth + 1.8];

  // Fan-grille faces on the rooftop AC units (front + top).
  for (const side of [-1, 1]) {
    const x = side * (halfWidth + 1.7);
    parts.push(plane([1.2, 0.82], [x, 0.5, propsZ + 1.77], ATLAS_TILES.FAN));
    parts.push(plane([1.1, 1.0], [x, 1.01, propsZ + 1.1], ATLAS_TILES.FAN, [-Math.PI / 2, 0, 0]));
  }

  // Electrical cabinets get paneled faces with hazard handles.
  for (const side of [-1, 1]) {
    const x = side * 2.8;
    parts.push(plane([0.82, 0.48], [x, 0.28, mastZ + 0.97], ATLAS_TILES.PANEL));
    parts.push(box([0.3, 0.05, 0.03], [x, 0.3, mastZ + 0.99], ATLAS_TILES.HAZARD));
    leds.push({ position: [x + 0.3, 0.46, mastZ + 0.99], color: side > 0 ? primaryColor : accentColor, scale: 1, phase: side });
  }

  // Mast feet wrapped in hazard bands; beacons pulse at the mast tops.
  mastXs.forEach((x, i) => {
    parts.push(cylinder([0.1, 0.12], 0.34, [x, 0.17, mastZ], ATLAS_TILES.HAZARD, [0, 0, 0], true));
    leds.push({ position: [x, 4.66, mastZ], color: i === 0 ? primaryColor : accentColor, scale: 2.4, phase: i * 2.8 });
  });

  // Paneled vent stack and the parapet pipe run.
  parts.push(cylinder([0.165, 0.165], 1.12, [halfWidth + 2.9, 0.56, propsZ + 2.8], ATLAS_TILES.PANEL));
  parts.push(cylinder([0.05, 0.28], 0.26, [halfWidth + 2.9, 1.24, propsZ + 2.8], ATLAS_TILES.HAZARD));
  parts.push(tubeBetween([-halfWidth + 0.6, 0.2, backZ + 0.5], [halfWidth - 0.6, 0.2, backZ + 0.5], 0.052, ATLAS_TILES.DIAMOND));

  // Diamond-plate crates in the left foreground.
  parts.push(box([0.95, 0.6, 0.8], [-halfWidth - 1.8, 0.3, propsZ + 3.2], ATLAS_TILES.DIAMOND));
  parts.push(box([0.75, 0.5, 0.65], [-halfWidth - 1.75, 0.85, propsZ + 3.15], ATLAS_TILES.PANEL, [0, 0.18, 0]));

  return {
    parts,
    leds,
    practicalLight: {
      position: [halfWidth + 1.7, 1.35, propsZ + 1.6],
      color: primaryColor,
      intensity: 5,
      distance: 6,
    },
  };
}

const BUILDERS: Record<DojangArchitecture, (ctx: Ctx) => Build> = {
  "neon-rooftop": buildNeonRooftop,
  palace: buildPalace,
  penthouse: buildPenthouse,
  command: buildCommand,
  dock: buildDock,
};

/**
 * Build the merged textured-prop geometry for one archetype arena.
 * All parts sit outside the fight rectangle (fighters never touch them).
 */
export function createArchetypePropsBuild(options: ArchetypePropsOptions): ArchetypePropsBuild {
  const ctx: Ctx = {
    halfWidth: options.worldWidth / 2,
    backZ: -(options.worldDepth / 2 + BACK_MARGIN),
    gateZ: -(options.worldDepth / 2 + BACK_MARGIN) + 0.7,
    propsZ: -(options.worldDepth / 2 + BACK_MARGIN) + 1.1,
    primaryColor: options.primaryColor,
    accentColor: options.accentColor,
  };
  const build = BUILDERS[options.architecture](ctx);
  const parts = [...build.parts];
  const pending: Build = { parts, leds: [...build.leds] };
  addCornerDressing(pending, ctx, options.worldWidth, options.worldDepth);
  // Corner beacon LEDs pulse with the rest of the prop lighting.
  getCornerPylonPositions(options.worldWidth, options.worldDepth).forEach(([x, , z], i) => {
    pending.leds.push({ position: [x, 0.98, z], color: options.primaryColor, scale: 1.5, phase: i * 1.57 });
  });
  const geometry = parts.length > 0 ? mergeGeometries(parts) : new THREE.BufferGeometry();
  for (const part of parts) part.dispose();
  return {
    geometry,
    leds: pending.leds,
    ...(build.holoRing ? { holoRing: build.holoRing } : {}),
    ...(build.radarScanner ? { radarScanner: build.radarScanner } : {}),
    ...(build.practicalLight ? { practicalLight: build.practicalLight } : {}),
  };
}
