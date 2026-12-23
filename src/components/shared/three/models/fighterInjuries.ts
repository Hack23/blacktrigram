/**
 * Paints injuries onto the fighter's own vertex colors.
 *
 * The marks bend and fall with the body and cost no draw call. On the face they
 * multiply the photographic skin, on clothing they read as a torn, stained area.
 *
 * @module components/shared/three/models
 */

import * as THREE from "three";
import { BodyRegion } from "../../../../types/common";
import { InjuryType, type Injury } from "../../../../types/injury";
import { getFighterHead, type FighterCostume } from "./fighterHead";

/** Where each region is marked: a bone plus an offset toward the opponent. */
const ANCHORS: Readonly<Record<BodyRegion, readonly [bone: string, x: number, y: number, z: number]>> = {
  [BodyRegion.HEAD]: ["head", 0.045, -0.012, 0.075],
  [BodyRegion.NECK]: ["neck", 0.03, 0.03, 0.05],
  [BodyRegion.TORSO]: ["spine_upper", 0, -0.08, 0.14],
  [BodyRegion.CORE]: ["spine_lower", 0, 0.02, 0.12],
  [BodyRegion.LEFT_ARM]: ["elbow_L", 0.1, 0, 0.06],
  [BodyRegion.RIGHT_ARM]: ["elbow_R", -0.1, 0, 0.06],
  [BodyRegion.LEFT_LEG]: ["knee_L", 0, 0.16, 0.09],
  [BodyRegion.RIGHT_LEG]: ["knee_R", 0, 0.16, 0.09],
};

const BRUISE = new THREE.Color(0x4a1c2c);
const BLOOD = new THREE.Color(0x7a0c0c);
const WHITE = new THREE.Color(0xffffff);
/** Even the worst mark leaves some of the fighter visible. */
const MAX_COVER = 0.8;

const originals = new WeakMap<THREE.BufferGeometry, Float32Array>();

interface Mark {
  readonly center: THREE.Vector3;
  readonly radius: number;
  readonly cover: number;
  readonly tint: THREE.Color;
}

function createMark({ skeleton }: FighterCostume, injury: Injury): Mark | null {
  const [name, x, y, z] = ANCHORS[injury.region];
  const bone = skeleton.bones.findIndex((candidate) => candidate.name === name);
  if (bone < 0) return null;
  const center = new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[bone].clone().invert());
  // The stored hit position only carries a small random offset; reuse it as scatter.
  const scatter = THREE.MathUtils.clamp(injury.position[2], -0.05, 0.05);
  center.add(new THREE.Vector3(x + scatter * 2, y - scatter, z));
  const severity = THREE.MathUtils.clamp(injury.severity, 0, 1);
  return {
    center,
    radius: 0.09 + severity * 0.08,
    cover: Math.min(MAX_COVER, 0.3 + severity * 0.4 + (injury.hitCount - 1) * 0.06),
    tint: injury.type === InjuryType.CUT || injury.type === InjuryType.LACERATION ? BLOOD : BRUISE,
  };
}

function paint(geometry: THREE.BufferGeometry, marks: readonly Mark[], base: THREE.Color | null): void {
  const colors = geometry.getAttribute("color") as THREE.BufferAttribute;
  const positions = geometry.getAttribute("position");
  let original = originals.get(geometry);
  if (!original) {
    original = Float32Array.from(colors.array);
    originals.set(geometry, original);
  }
  const color = new THREE.Color();
  const vertex = new THREE.Vector3();
  for (let i = 0; i < colors.count; i++) {
    if (base) color.copy(base);
    else color.fromArray(original, i * 3);
    vertex.fromBufferAttribute(positions, i);
    for (const { center, radius, cover, tint } of marks) {
      const falloff = 1 - THREE.MathUtils.smoothstep(vertex.distanceTo(center), radius * 0.25, radius);
      if (falloff > 0) color.lerp(tint, falloff * cover);
    }
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  colors.needsUpdate = true;
}

/**
 * Repaints body and head from their original colors.
 *
 * @param hasFace whether the photographic skin is loaded; the head is then
 * white below it instead of using its plain skin and hair colors
 */
export function paintFighterInjuries(costume: FighterCostume, injuries: readonly Injury[], hasFace: boolean): void {
  const marks = injuries.map((injury) => createMark(costume, injury)).filter((mark) => mark !== null);
  paint(costume.geometry, marks, null);
  const head = getFighterHead(costume);
  if (head) paint(head.geometry, marks, hasFace ? WHITE : null);
}
