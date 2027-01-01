import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { SkeletalRig } from "../../../../types/skeletal";
import { fighterAtlasU, FIGHTER_TILE_METERS, type FighterWeave } from "./fighterAtlas";

type Pair = readonly [first: number, second: number];

/**
 * Resolution tiers for one fighter costume (body + sculpted head).
 *
 * The old single 8,000-vertex cap counted only the body mesh and forced
 * 16-sided tubes / 12x8 spheres on desktop, where the faceting is visible
 * on limbs at training-camera distance. A costume is one merged
 * `SkinnedMesh` plus one head mesh — two draw calls — so the binding
 * rendering cost is per-fighter triangles, not draw calls, and even two
 * fighters at the desktop tier stay well under 50k triangles per scene.
 * The budgets below therefore count body **and** head vertices and
 * triangles, with the mobile tier roughly half the desktop tier. Tests
 * import these constants instead of duplicating a magic cap.
 */
export interface FighterGeometryTier {
  /** Radial sides of every costume tube (torso, limbs, boots, shells). */
  readonly tubeSides: number;
  /** Width/height segments of the main detail spheres (palms, jaw, ...). */
  readonly detailSphere: Pair;
  /** Width/height segments of finger-segment spheres. */
  readonly smallSphere: Pair;
  /** Width/height segments of sub-2 cm nubs (knuckles). */
  readonly nubSphere: Pair;
  /** Around-head columns of the sculpted head grid. */
  readonly headColumns: number;
  /** Interpolated rows between each pair of sculpted skull profile rows. */
  readonly headRowSteps: number;
  /**
   * Max bind-space distance (m) between emitted tube rings. Authored
   * segments longer than this are subdivided with interpolated rings.
   */
  readonly tubeRingSpacing: number;
  /**
   * Max skinning-blend step between adjacent emitted tube rings. This is
   * what actually smooths joint bends: a 0→1 blend over one authored
   * segment collapses volume at the elbow/knee, graduated steps don't.
   */
  readonly tubeRingBlendStep: number;
  /** Cap on body + head vertices for one fighter at this tier. */
  readonly vertexBudget: number;
  /** Cap on body + head triangles for one fighter at this tier. */
  readonly triangleBudget: number;
}

export const FIGHTER_GEOMETRY_TIERS = {
  desktop: {
    // Second detail pass: the first raised tier ran comfortably inside the
    // frame budget, so the whole game can afford another step up. 44-sided
    // tubes and an 81-column / 89-row skull keep facets below a pixel at
    // training-camera distance, and the small primitives (fingers, nubs)
    // scale with the same ratio so a close-up fist still reads round.
    tubeSides: 44,
    detailSphere: [32, 24],
    smallSphere: [20, 14],
    nubSphere: [16, 10],
    headColumns: 81,
    headRowSteps: 3,
    tubeRingSpacing: 0.016,
    tubeRingBlendStep: 0.06,
    // Measured roster max (body + head + accents): 61,603 verts / 110,792
    // tris at jeongbo_yowon. The cap keeps ~5% headroom as a regression
    // guard; the whole game can afford this at the current frame times.
    vertexBudget: 65_000,
    triangleBudget: 117_000,
  },
  mobile: {
    tubeSides: 28,
    detailSphere: [20, 15],
    smallSphere: [14, 10],
    nubSphere: [10, 7],
    headColumns: 57,
    headRowSteps: 2,
    tubeRingSpacing: 0.026,
    tubeRingBlendStep: 0.1,
    // Measured roster max (body + head + accents): 28,972 verts / 48,912
    // tris at jeongbo_yowon.
    vertexBudget: 30_000,
    triangleBudget: 51_000,
  },
} as const satisfies Record<"desktop" | "mobile", FighterGeometryTier>;

/** Resolve the geometry tier for a fighter build. */
export function getFighterGeometryTier(mobile: boolean): FighterGeometryTier {
  return mobile ? FIGHTER_GEOMETRY_TIERS.mobile : FIGHTER_GEOMETRY_TIERS.desktop;
}

export const FIGHTER_FINGERS = ["index", "middle", "ring", "pinky"] as const;

/**
 * Finger segment lengths (index..pinky) in meters, measured from the knuckle.
 * The distal bone sits at `proximal` from the MCP so a fist closes in two
 * stages like a real finger instead of hinging once like a doll.
 */
export const FINGER_SEGMENTS = [
  { total: 0.072, proximal: 0.039 },
  { total: 0.079, proximal: 0.042 },
  { total: 0.073, proximal: 0.039 },
  { total: 0.058, proximal: 0.032 },
] as const;

/**
 * Distance from the hand bone origin to the MCP knuckle line. The hand bone
 * sits at the wrist joint; the palm then runs about 6 cm to the knuckles and
 * the middle finger another ~8 cm, giving the ~10.5 % stature of a real hand.
 */
export const MCP_OFFSET = 0.055;

/** Half the palm breadth at the knuckles: 2 cm between each finger. */
export const FINGER_SPACING = 0.02;

/**
 * Thumb bones: metacarpal base at the palm's radial corner, then the tip.
 *
 * In the bind pose both palms face −Y with the fingers along ±X, so the thumb
 * side is +Z for BOTH hands (thumbs forward in a T-pose). `z` is therefore
 * never mirrored: mirroring it put each thumb on the little-finger side and
 * on top of the index knuckle.
 */
export const THUMB_BIND = {
  base: { x: 0.018, y: -0.008, z: 0.028 },
  tip: { x: 0.03, y: -0.002, z: 0.013 },
} as const;

export interface CostumeRing {
  readonly center: THREE.Vector3;
  readonly radius: Pair;
  readonly blend: number;
  readonly shade?: number;
  readonly color?: number;
  readonly joints?: readonly [string, string];
}

/** One height of an open garment (hood, collar) that wraps around the back. */
export interface ShellRow {
  readonly center: THREE.Vector3;
  readonly radius: Pair;
  /** Half-angle in radians of the gap at the front; 0 closes the garment. */
  readonly opening: number;
  readonly blend?: number;
  readonly shade?: number;
}

export interface GridOptions {
  readonly joints: readonly [string, string];
  readonly rows: number;
  readonly columns: number;
  /** Writes the bind-space vertex. Rows run downward, columns to the fighter's left. */
  readonly point: (row: number, column: number, target: THREE.Vector3) => void;
  readonly uv: (row: number, column: number) => Pair;
  readonly blend: (row: number) => number;
  readonly color: (row: number, column: number, target: THREE.Color) => void;
}

/** Cloth thickness of open garments. */
const SHELL_THICKNESS = 0.012;

/**
 * Collects indexed costume surfaces in bind space. Each ring can blend between
 * two neighboring bones; rigid details use a single influence.
 */
export class FighterMeshGeometry {
  private readonly surfaces: THREE.BufferGeometry[] = [];
  private readonly color = new THREE.Color();
  private readonly transform = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly axisU = new THREE.Vector3();
  private readonly axisV = new THREE.Vector3();

  constructor(
    private readonly bones: ReadonlyMap<string, number>,
    private readonly bindPositions: ReadonlyMap<string, THREE.Vector3>,
    private readonly sides: number,
    private readonly ringSpacing = 0.04,
    private readonly ringBlendStep = 0.15,
  ) {}

  /** Position a costume detail relative to a named joint in bind space. */
  /**
   * A fresh vector `(x, y, z)` metres from a `joint` bind position.
   *
   * Every call allocates a new vector, so the result is safe to mutate —
   * callers that loop reuse their own scratch vector instead.
   */
  at(name: string, x = 0, y = 0, z = 0): THREE.Vector3 {
    const origin = this.bindPositions.get(name);
    if (!origin) throw new Error(`Missing fighter bind joint: ${name}`);
    return new THREE.Vector3(origin.x + x, origin.y + y, origin.z + z);
  }

  /** Moves each part along the fabric, so neighbors do not share a crease. */
  private fabricOffset(): number {
    return (this.surfaces.length * 0.37) % 1;
  }

  private index(name: string): number {
    const index = this.bones.get(name);
    if (index === undefined) throw new Error(`Missing fighter skin joint: ${name}`);
    return index;
  }

  tube(options: {
    readonly joints: readonly [string, string];
    readonly rings: readonly CostumeRing[];
    readonly axis: "x" | "y";
    readonly color: number;
    readonly weave?: FighterWeave;
    /** Exponents below one flatten the faces of tailored panels and soles. */
    readonly profile?: number;
    readonly capped?: boolean;
    /**
     * Radial sides for this tube only. Glowing trim and piping are thin
     * bands where the full costume resolution is wasted, so they opt down.
     */
    readonly sides?: number;
  }): void {
    const { joints, rings, axis, color, weave = "cloth" } = options;
    const sides = options.sides ?? this.sides;
    this.axisU.set(axis === "y" ? 1 : 0, axis === "x" ? 1 : 0, 0);
    const first = rings[0];
    const last = rings[rings.length - 1];
    // Choose the second axis so the same index winding faces outward on
    // descending legs, ascending torso surfaces, and both mirrored sleeves.
    const sign = last.center[axis] >= first.center[axis] ? 1 : -1;
    this.axisV.set(0, 0, axis === "y" ? -sign : sign);

    const positions: number[] = [];
    const indices: number[] = [];
    const skinIndices: number[] = [];
    const weights: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    // An even number of mirrored folds closes the fabric without a seam column.
    const folds = Math.max(...rings.map(({ radius }) => radius[0] + radius[1])) > 0.23 ? 4 : 2;
    let along = this.fabricOffset();
    const profile = options.profile ?? 1;
    const contour = (value: number) => Math.sign(value) * Math.abs(value) ** profile;
    // Subdivide authored segments with interpolated rings. Skinning blends
    // positions linearly between the two bones of a ring pair, so a long
    // segment whose blend jumps 0.2→0.68 (the authored rings approaching an
    // elbow or knee) bends as two straight stretches with a crease between
    // them. Interpolated rings graduate the blend (and the radius profile)
    // so the bend distributes like a limb instead of kinking. Only segments
    // sharing one bone pair can interpolate with two influences; pair
    // changes keep their authored adjacency, which is already clustered
    // around the joint.
    // Keep the ceiling above the finest tier's needs: at 0.016 m spacing a
    // 0.3 m limb segment needs 19 rings, and clamping it would create long
    // flat stretches right where a bent elbow needs the most samples.
    const MAX_RING_SUBDIVISIONS = 24;
    interface ExpandedRing {
      readonly center: THREE.Vector3;
      readonly radius: Pair;
      readonly blend: number;
      readonly pair: readonly [string, string];
      readonly tint: THREE.Color;
    }
    const authored = rings.map((ring) => ({
      center: ring.center,
      radius: ring.radius,
      blend: ring.blend,
      pair: ring.joints ?? joints,
      tint: new THREE.Color(ring.color ?? color).multiplyScalar(ring.shade ?? 1),
    }));
    const expandedRings: ExpandedRing[] = [];
    authored.forEach((ring, index) => {
      if (index === 0) {
        expandedRings.push(ring);
        return;
      }
      const previous = authored[index - 1];
      const samePair =
        previous.pair[0] === ring.pair[0] && previous.pair[1] === ring.pair[1];
      const distance = previous.center.distanceTo(ring.center);
      const subdivisions = samePair
        ? Math.min(
            MAX_RING_SUBDIVISIONS,
            Math.max(
              1,
              Math.ceil(distance / this.ringSpacing),
              Math.ceil(Math.abs(ring.blend - previous.blend) / this.ringBlendStep),
            ),
          )
        : 1;
      for (let step = 1; step <= subdivisions; step++) {
        if (step === subdivisions) {
          expandedRings.push(ring);
          continue;
        }
        const t = step / subdivisions;
        expandedRings.push({
          center: previous.center.clone().lerp(ring.center, t),
          radius: [
            previous.radius[0] + (ring.radius[0] - previous.radius[0]) * t,
            previous.radius[1] + (ring.radius[1] - previous.radius[1]) * t,
          ],
          blend: previous.blend + (ring.blend - previous.blend) * t,
          pair: ring.pair,
          tint: previous.tint.clone().lerp(ring.tint, t),
        });
      }
    });
    expandedRings.forEach(({ center, radius, blend, pair, tint }, row) => {
      const firstIndex = this.index(pair[0]);
      const secondIndex = this.index(pair[1]);
      this.color.copy(tint);
      if (row > 0) {
        const previous = expandedRings[row - 1];
        along += Math.hypot(center.distanceTo(previous.center), radius[0] - previous.radius[0]) / FIGHTER_TILE_METERS;
      }
      for (let column = 0; column < sides; column++) {
        const angle = (column / sides) * Math.PI * 2;
        const u = contour(Math.cos(angle)) * radius[0];
        const v = contour(Math.sin(angle)) * radius[1];
        positions.push(center.x + u * this.axisU.x, center.y + u * this.axisU.y, center.z + v * this.axisV.z);
        skinIndices.push(firstIndex, secondIndex, 0, 0);
        weights.push(1 - blend, blend, 0, 0);
        colors.push(this.color.r, this.color.g, this.color.b);
        uvs.push(fighterAtlasU(weave, (column / sides) * folds), along);
        if (row === 0) continue;
        const a = (row - 1) * sides + column;
        const b = (row - 1) * sides + (column + 1) % sides;
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    });
    if (options.capped) {
      // Keep the flat cap normals out of the curved sidewall's smooth shading.
      const start = positions.length / 3;
      const end = start + sides;
      const copyEnds = (values: number[], stride: number) => {
        const count = sides * stride;
        values.push(...values.slice(0, count), ...values.slice(-count));
      };
      copyEnds(positions, 3);
      copyEnds(colors, 3);
      copyEnds(uvs, 2);
      copyEnds(skinIndices, 4);
      copyEnds(weights, 4);
      for (let i = 1; i < sides - 1; i++) {
        indices.push(start, start + i + 1, start + i, end, end + i, end + i + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    this.addSurface(geometry, colors, uvs, skinIndices, weights);
  }

  /** Free-form surface that closes on itself: the last column repeats the first. */
  grid({ joints, rows, columns, point, uv, blend, color }: GridOptions): void {
    const target = new THREE.Vector3();
    const positions: number[] = [];
    const indices: number[] = [];
    const skinIndices: number[] = [];
    const weights: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const pair = [this.index(joints[0]), this.index(joints[1])] as const;
    for (let row = 0; row < rows; row++) {
      const share = blend(row);
      for (let column = 0; column < columns; column++) {
        point(row, column, target);
        color(row, column, this.color);
        positions.push(target.x, target.y, target.z);
        colors.push(this.color.r, this.color.g, this.color.b);
        uvs.push(...uv(row, column));
        skinIndices.push(...pair, 0, 0);
        weights.push(1 - share, share, 0, 0);
        if (row === 0 || column === 0) continue;
        const d = row * columns + column;
        const b = d - columns;
        indices.push(b - 1, d - 1, b, b, d - 1, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    // Smooth over the seam between the first and the repeated last column.
    const normals = geometry.getAttribute("normal");
    const other = new THREE.Vector3();
    for (let row = 0; row < rows; row++) {
      const first = row * columns;
      const last = first + columns - 1;
      target.fromBufferAttribute(normals, first).add(other.fromBufferAttribute(normals, last)).normalize();
      normals.setXYZ(first, target.x, target.y, target.z);
      normals.setXYZ(last, target.x, target.y, target.z);
    }
    this.addSurface(geometry, colors, uvs, skinIndices, weights);
  }

  /** Open garment with a lining: the outer surface wraps back around the inside. */
  shell({ joints, rows, color, weave = "cloth" }: {
    readonly joints: readonly [string, string];
    readonly rows: readonly ShellRow[];
    readonly color: number;
    readonly weave?: FighterWeave;
  }): void {
    const half = this.sides;
    const columns = half * 2 + 1;
    const offset = this.fabricOffset();
    const top = rows[0].center.y;
    const isOutside = (column: number) => column < half || column === columns - 1;
    this.grid({
      joints, columns, rows: rows.length,
      blend: (row) => rows[row].blend ?? 0,
      point: (row, column, target) => {
        const { center, radius, opening } = rows[row];
        const isOuter = isOutside(column);
        const step = column === columns - 1 ? 0 : isOuter ? column : columns - 2 - column;
        const angle = opening + (step / (half - 1)) * (Math.PI - opening) * 2;
        const inset = isOuter ? 0 : SHELL_THICKNESS;
        target.set(center.x + Math.sin(angle) * (radius[0] - inset), center.y, center.z + Math.cos(angle) * (radius[1] - inset));
      },
      uv: (row, column) => [
        fighterAtlasU(weave, (column / (columns - 1)) * 4),
        offset + (top - rows[row].center.y) / FIGHTER_TILE_METERS,
      ],
      color: (row, column, target) => {
        target.setHex(color).multiplyScalar((rows[row].shade ?? 1) * (isOutside(column) ? 1 : 0.35));
      },
    });
  }

  detail(options: {
    readonly joint: string;
    readonly geometry: THREE.BufferGeometry;
    readonly at: THREE.Vector3;
    readonly size: readonly [number, number, number];
    readonly color: number;
    readonly weave?: FighterWeave;
    /** Euler XYZ applied before placement; `roll` is shorthand for its Z. */
    readonly rotation?: readonly [number, number, number];
    readonly roll?: number;
  }): void {
    const { joint, geometry, at, size, color, weave = "leather", roll = 0 } = options;
    const [rx, ry, rz] = options.rotation ?? [0, 0, roll];
    const surface = geometry.clone();
    surface.scale(...size);
    if (rx !== 0 || ry !== 0 || rz !== 0) {
      this.transform.setFromEuler(this.euler.set(rx, ry, rz));
      surface.applyQuaternion(this.transform);
    }
    surface.translate(at.x, at.y, at.z);
    const source = geometry.getAttribute("uv");
    const offset = this.fabricOffset();
    const uvs: number[] = [];
    // Small parts show a small piece of the fabric instead of a squeezed copy.
    const across = 2 * Math.min(1, (size[0] * 16) / FIGHTER_TILE_METERS);
    const index = this.index(joint);
    const colors: number[] = [];
    const skinIndices: number[] = [];
    const weights: number[] = [];
    this.color.setHex(color);
    for (let i = 0; i < surface.getAttribute("position").count; i++) {
      colors.push(this.color.r, this.color.g, this.color.b);
      skinIndices.push(index, 0, 0, 0);
      weights.push(1, 0, 0, 0);
      uvs.push(
        fighterAtlasU(weave, source.getX(i) * across),
        offset + (source.getY(i) * 2 * size[1]) / FIGHTER_TILE_METERS,
      );
    }
    this.addSurface(surface, colors, uvs, skinIndices, weights);
  }

  private addSurface(
    geometry: THREE.BufferGeometry,
    colors: number[],
    uvs: number[],
    skinIndices: number[],
    weights: number[],
  ): void {
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndices, 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    this.surfaces.push(geometry);
  }

  /** Merge surfaces into one draw and release all construction geometry. */
  finish(): THREE.BufferGeometry {
    // Merging nothing is a bug, not an empty garment: the caller expects a
    // skinned geometry and would render nothing at all. `mergeGeometries`
    // reads `geometries[0]` unguarded and would throw a bare TypeError here.
    if (this.surfaces.length === 0) throw new Error("Fighter costume has no surfaces to merge");
    const merged = mergeGeometries(this.surfaces);
    this.surfaces.forEach((surface) => surface.dispose());
    this.surfaces.length = 0;
    if (!merged) throw new Error("Fighter costume surfaces use incompatible attributes");
    return merged;
  }
}

/** Create independent Three.js bones in the animation rig's bind pose. */
export function bindFighterRig(rig: SkeletalRig): {
  readonly root: THREE.Bone;
  readonly bones: THREE.Bone[];
  readonly indices: ReadonlyMap<string, number>;
  readonly positions: ReadonlyMap<string, THREE.Vector3>;
} {
  const bones: THREE.Bone[] = [];
  const byName = new Map<string, THREE.Bone>();
  const indices = new Map<string, number>();
  const positions = new Map<string, THREE.Vector3>();
  for (const [name, source] of rig.bones) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.copy(source.restPosition);
    bone.rotation.copy(source.restRotation);
    if (source.parent) {
      const parent = byName.get(source.parent.name);
      if (!parent) throw new Error(`Fighter bind hierarchy is not parent-first: ${name}`);
      parent.add(bone);
    }
    byName.set(name, bone);
    indices.set(name, bones.length);
    bones.push(bone);
  }
  const root = byName.get(rig.root.name);
  if (!root) throw new Error("Fighter rig has no root");
  const addBone = (name: string, parent: THREE.Bone, position: readonly [number, number, number]) => {
    const joint = new THREE.Bone();
    joint.name = name;
    joint.position.set(position[0], position[1], position[2]);
    parent.add(joint);
    indices.set(name, bones.length);
    bones.push(joint);
    return joint;
  };
  for (const [suffix, sign] of [["L", -1], ["R", 1]] as const) {
    const hand = byName.get(`hand_${suffix}`);
    if (!hand) throw new Error(`Fighter rig has no ${suffix} hand`);
    // Thumb: base at the palm's radial corner, tip bone for the wrap across
    // the curled fingers (주먹 should show the thumb lying over the fist).
    const thumb = addBone(`thumb_${suffix}`, hand, [
      sign * THUMB_BIND.base.x, THUMB_BIND.base.y, THUMB_BIND.base.z,
    ]);
    addBone(`thumb2_${suffix}`, thumb, [
      sign * THUMB_BIND.tip.x, THUMB_BIND.tip.y, THUMB_BIND.tip.z,
    ]);
    FIGHTER_FINGERS.forEach((finger, index) => {
      const joint = addBone(`${finger}_${suffix}`, hand, [
        sign * MCP_OFFSET, 0, (1.5 - index) * FINGER_SPACING,
      ]);
      addBone(`${finger}2_${suffix}`, joint, [
        sign * FINGER_SEGMENTS[index].proximal, 0, 0,
      ]);
    });
  }
  root.updateMatrixWorld(true);
  for (const bone of bones) {
    positions.set(bone.name, new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld));
  }
  return { root, bones, indices, positions };
}
