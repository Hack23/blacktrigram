/**
 * Geometry builders for the rooftop dojang.
 *
 * Static parts are baked into single vertex-colored geometries, so dozens of
 * props cost one draw call each for lit and unlit surfaces.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 옥상도장형상
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GATE_ROOF_RISE, getEaveLift, type StructurePart } from "./rooftopLayout";

const CYLINDER_SEGMENTS = 14;

function setVertexColor(geometry: THREE.BufferGeometry, color: number): void {
  const { r, g, b } = new THREE.Color(color);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

/** Merge geometries and free the sources. */
function mergeAndDispose(sources: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (sources.length === 0) return new THREE.BufferGeometry();
  const merged = mergeGeometries(sources);
  for (const source of sources) source.dispose();
  return merged;
}

/**
 * Replace UVs with world-planar coordinates: each vertex projects onto the
 * plane facing its normal, scaled to meters. A detail texture multiplied
 * over the matte structures then keeps one real-world scale on a 30 m
 * parapet and a 0.2 m vent alike, instead of stretching per part.
 */
export function applyWorldPlanarUVs(
  geometry: THREE.BufferGeometry,
  scale = 0.35,
): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uvs = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const ax = Math.abs(normal.getX(i));
    const ay = Math.abs(normal.getY(i));
    const az = Math.abs(normal.getZ(i));
    let u: number;
    let v: number;
    if (ax >= ay && ax >= az) {
      u = z; v = y;
    } else if (ay >= az) {
      u = x; v = z;
    } else {
      u = x; v = y;
    }
    uvs[i * 2] = u * scale;
    uvs[i * 2 + 1] = v * scale;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/** Bake all parts, including their transform and color, into one geometry. */
export function createStructureGeometry(
  parts: readonly StructurePart[],
): THREE.BufferGeometry {
  const transform = new THREE.Object3D();
  return mergeAndDispose(parts.map((part) => {
    const [a, b, c] = part.size;
    const geometry = part.shape === "box"
      ? new THREE.BoxGeometry(a, b, c)
      : new THREE.CylinderGeometry(a, c, b, CYLINDER_SEGMENTS);
    transform.position.set(...part.position);
    transform.rotation.set(...(part.rotation ?? [0, 0, 0]));
    transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    setVertexColor(geometry, part.color);
    return applyWorldPlanarUVs(geometry);
  }));
}

/** Tiled hanok roof (기와지붕) with a sagging slope and upturned eaves. */
export function createGiwaRoofGeometry(width: number, depth: number): THREE.BufferGeometry {
  const ribs = 26;
  const geometry = new THREE.PlaneGeometry(width, depth, ribs * 4, 12);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const u = (position.getX(i) / width) * 2;
    const v = Math.abs((position.getZ(i) / depth) * 2);
    const slope = GATE_ROOF_RISE * (1 - v) ** 1.4;
    const tiles = Math.abs(Math.sin((u * ribs * Math.PI) / 2)) * 0.045;
    position.setY(i, slope + getEaveLift(u) + tiles);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Red and blue halves of the taegeuk (태극), lying flat on the floor. */
export function createTaegeukGeometry(
  radius: number,
  upperColor: number,
  lowerColor: number,
): THREE.BufferGeometry {
  const half = new THREE.Shape()
    .absarc(0, 0, radius, 0, Math.PI, false)
    .absarc(-radius / 2, 0, radius / 2, Math.PI, Math.PI * 2, false)
    .absarc(radius / 2, 0, radius / 2, Math.PI, 0, true);
  const upper = new THREE.ShapeGeometry(half, 32);
  const lower = upper.clone().rotateZ(Math.PI);
  setVertexColor(upper, upperColor);
  setVertexColor(lower, lowerColor);
  return mergeAndDispose([upper, lower]).rotateX(-Math.PI / 2);
}

/** Concentric floor rings around the trigrams. */
export function createRingsGeometry(
  radii: readonly number[],
  thickness: number,
): THREE.BufferGeometry {
  return mergeAndDispose(
    radii.map((radius) => new THREE.RingGeometry(radius, radius + thickness, 96)),
  ).rotateX(-Math.PI / 2);
}

/** Broken concentric arcs used by the animated stance-energy ring. */
export function createSegmentedRingGeometry(
  radius: number,
  thickness: number,
  segments = 16,
): THREE.BufferGeometry {
  const arc = (Math.PI * 2) / segments;
  return mergeAndDispose(
    Array.from({ length: segments }, (_, index) =>
      new THREE.RingGeometry(radius, radius + thickness, 8, 1, index * arc, arc * 0.72),
    ),
  ).rotateX(-Math.PI / 2);
}

/** Cheongsachorong (청사초롱): red over blue silk with dark caps. */
export function createLanternGeometry(
  primaryColor = 0xff3b30,
  secondaryColor = 0x1f6fff,
): THREE.BufferGeometry {
  const cylinder = (radius: number, height: number, y: number, color: number) => {
    const geometry = new THREE.CylinderGeometry(radius, radius, height, 10);
    geometry.translate(0, y, 0);
    setVertexColor(geometry, color);
    return geometry;
  };
  return mergeAndDispose([
    cylinder(0.095, 0.15, 0.075, primaryColor),
    cylinder(0.095, 0.15, -0.075, secondaryColor),
    cylinder(0.07, 0.03, 0.165, 0x140a08),
    cylinder(0.07, 0.03, -0.165, 0x140a08),
    cylinder(0.008, 0.12, 0.22, 0x140a08),
  ]);
}

/** Shape of the skyline image, shared by the backdrop and its reflection. */
export const SKYLINE = {
  radius: 90,
  /** Horizontal angle covered by one copy of the image */
  arc: (95 * Math.PI) / 180,
  height: 64,
  /** Texture v coordinate of the horizon */
  horizon: 0.55,
  eyeHeight: 2,
} as const;

/** Curved backdrop facing the arena; mirrored beyond the image edges. */
export function createSkylineGeometry(): THREE.BufferGeometry {
  const { radius, arc, height, horizon, eyeHeight } = SKYLINE;
  const span = (230 * Math.PI) / 180;
  const columns = 64;
  // Above the image the last cloud row is stretched and fades into the night.
  const rows = [
    { v: 0, light: 0.35 },
    { v: 0.3, light: 0.8 },
    { v: 0.55, light: 1 },
    { v: 1, light: 0.75 },
    { v: 1.7, light: 0 },
  ];
  const [positions, uvs, colors, indices]: [number[], number[], number[], number[]] = [[], [], [], []];
  rows.forEach(({ v, light }, row) => {
    for (let column = 0; column <= columns; column++) {
      const angle = (column / columns - 0.5) * span;
      positions.push(Math.sin(angle) * radius, eyeHeight + (v - horizon) * height, -Math.cos(angle) * radius);
      uvs.push(0.5 + angle / arc, v);
      colors.push(light, light, light);
      if (row === 0 || column === 0) continue;
      const current = row * (columns + 1) + column;
      const below = current - columns - 1;
      indices.push(below - 1, below, current, below - 1, current, current - 1);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}
