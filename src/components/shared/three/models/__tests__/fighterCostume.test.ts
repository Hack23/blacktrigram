import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { createInitialHandAnimationState } from "../../../../../systems/animation/builders/HandPoses";
import { PlayerArchetype } from "../../../../../types/common";
import { HandPoseType } from "../../../../../types/hand-animation";
import { BoneName, type SkeletalAnimation } from "../../../../../types/skeletal";
import { applyFighterCostumeXray, createFighterCostume, disposeFighterCostume, FINGER_CURL_SPLIT, getBootSupportHeight, getFighterCostumeXrayOpacity, THUMB_CURL, updateFighterCostume } from "../fighterCostume";
import { getFighterHead } from "../fighterHead";
import { FighterMeshGeometry, getFighterGeometryTier } from "../fighterMeshGeometry";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  getCanonicalCombatFamily,
} from "../../../../../systems/animation/catalogs/StanceAttackAnimations";
import { getElbowStyle } from "../../../../../data/elbowStyles";
import {
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../../../../../systems/animation/core/SkeletalPosePlayback";
import {
  findPeakKeyframe,
  getAnimationHitTiming,
} from "../../../../../systems/animation/core/AnimationHitTiming";
import { getAnimationTypeForTechnique } from "../../../../../data/techniqueMappings";
import type { AnimationType } from "../../../../../systems/animation/builders/MartialArtsConstants";

function createCostume(archetype: PlayerArchetype, mobile = false) {
  const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
  const mesh = createFighterCostume(rig, archetype, mobile);
  return {
    rig, mesh,
    dispose: () => disposeFighterCostume(mesh),
  };
}

/** Peak keyframe located by declared hit time (8-key staged clips). */
function peakKeyframeOf(name: string, clip: SkeletalAnimation) {
  const type = CANONICAL_COMBAT_ANIMATIONS.has(name)
    ? (name as AnimationType)
    : getAnimationTypeForTechnique(name);
  const peakTime = type
    ? getAnimationHitTiming(type)?.hitWindow.peakTime
    : undefined;
  if (peakTime === undefined) throw new Error(`no hit timing for ${name}`);
  const kf = findPeakKeyframe(clip.keyframes, peakTime);
  if (!kf) throw new Error(`no peak keyframe for ${name}`);
  return kf;
}

describe("fighter costumes", () => {
  it("restores body and head materials after the anatomy x-ray mode", () => {
    const { mesh, dispose } = createCostume(PlayerArchetype.MUSA);
    const head = getFighterHead(mesh);
    if (!head) throw new Error("Missing fighter head");
    const parts = [mesh, head];
    const original = parts.map((part) => ({
      transparent: part.material.transparent,
      opacity: part.material.opacity,
      depthWrite: part.material.depthWrite,
    }));

    try {
      const restore = applyFighterCostumeXray(mesh, 0.2);
      for (const part of parts) {
        expect(part.material.transparent).toBe(true);
        expect(part.material.opacity).toBe(0.2);
        expect(part.material.depthWrite).toBe(false);
      }
      restore();
      parts.forEach((part, index) => {
        expect(part.material.transparent).toBe(original[index].transparent);
        expect(part.material.opacity).toBe(original[index].opacity);
        expect(part.material.depthWrite).toBe(original[index].depthWrite);
      });
    } finally {
      dispose();
    }
  });

  it("maps anatomy overlay strength to a readable costume x-ray opacity", () => {
    // Default training slider (60%): the costume stays a visible silhouette.
    expect(getFighterCostumeXrayOpacity(0.6)).toBeGreaterThanOrEqual(0.24);
    expect(getFighterCostumeXrayOpacity(0.6)).toBeLessThanOrEqual(0.3);
    // Stronger overlay => fainter costume, but never below the depth-cue floor.
    expect(getFighterCostumeXrayOpacity(1)).toBeLessThan(getFighterCostumeXrayOpacity(0.15));
    expect(getFighterCostumeXrayOpacity(1)).toBeGreaterThanOrEqual(0.16);
    // Out-of-range input is clamped instead of producing invisible/opaque cloth.
    expect(getFighterCostumeXrayOpacity(-1)).toBe(getFighterCostumeXrayOpacity(0));
    expect(getFighterCostumeXrayOpacity(2)).toBe(getFighterCostumeXrayOpacity(1));
  });

  it.each([-1, 1])("keeps flat sleeve caps and smooth outward walls on side %i", (side) => {
    const body = new FighterMeshGeometry(new Map([["arm", 0], ["elbow", 1]]), new Map(), 8);
    body.tube({
      joints: ["arm", "elbow"], axis: "x", color: 0xffffff, capped: true,
      rings: [
        { center: new Vector3(), radius: [1, 1], blend: 0 },
        { center: new Vector3(side, 0, 0), radius: [1, 1], blend: 1 },
      ],
    });
    const mesh = body.finish();
    try {
      const normals = mesh.getAttribute("normal");
      const positions = mesh.getAttribute("position");
      const weights = mesh.getAttribute("skinWeight");
      let flat = 0;
      for (let i = 0; i < normals.count; i++) {
        const x = positions.getX(i);
        expect(weights.getY(i)).toBe(Math.abs(x));
        if (Math.abs(normals.getX(i)) > 0.001) {
          expect(normals.getX(i)).toBe(x === 0 ? -side : side);
          flat++;
        } else {
          expect(normals.getY(i) * positions.getY(i) + normals.getZ(i) * positions.getZ(i)).toBeGreaterThan(0.95);
        }
      }
      // Flat-shaded vertices are exactly the two duplicated cap rings
      // (8 sides each); the sidewall is subdivided into interpolated rings,
      // so it no longer makes up half the vertex count.
      expect(flat).toBe(16);
      expect(normals.count).toBeGreaterThan(2 * 8 + 16);
    } finally {
      mesh.dispose();
    }
  });

  it("graduates skinning blend across a long authored segment instead of creasing at its ends", () => {
    const body = new FighterMeshGeometry(new Map([["arm", 0], ["elbow", 1]]), new Map(), 4);
    body.tube({
      joints: ["arm", "elbow"], axis: "x", color: 0xffffff,
      rings: [
        { center: new Vector3(), radius: [0.05, 0.05], blend: 0 },
        { center: new Vector3(0.3, 0, 0), radius: [0.04, 0.04], blend: 1 },
      ],
    });
    const mesh = body.finish();
    try {
      const positions = mesh.getAttribute("position");
      const weights = mesh.getAttribute("skinWeight");
      // Two authored rings at 4 sides would be 8 vertices; subdivision
      // inserts interpolated rings between them.
      expect(positions.count).toBeGreaterThan(8);
      const blends = new Set<number>();
      for (let i = 0; i < positions.count; i++) {
        blends.add(Number(weights.getY(i).toFixed(3)));
        // Blend tracks axial position, so a bent pose bends along the whole
        // segment instead of kinking at the authored rings.
        expect(weights.getY(i)).toBeCloseTo(positions.getX(i) / 0.3, 5);
      }
      expect(blends.has(0)).toBe(true);
      expect(blends.has(1)).toBe(true);
      expect([...blends].some((value) => value > 0 && value < 1)).toBe(true);
    } finally {
      mesh.dispose();
    }
  });

  it("binds the full roster with normalized weights and distinct silhouettes at both detail levels", () => {
    const sizes = new Set<number>();
    for (const archetype of Object.values(PlayerArchetype)) {
      const desktop = createCostume(archetype);
      const mobile = createCostume(archetype, true);
      try {
        desktop.mesh.geometry.computeBoundingBox();
        const bounds = desktop.mesh.geometry.boundingBox;
        if (!bounds) throw new Error("Missing costume geometry bounds");
        sizes.add(Number(bounds.max.y.toFixed(3)));
        const vertices = desktop.mesh.geometry.getAttribute("position").count;
        const weights = desktop.mesh.geometry.getAttribute("skinWeight");
        const joints = desktop.mesh.geometry.getAttribute("skinIndex");
        // Body+head must fit the desktop tier budget (see fighterMeshGeometry).
        const head = getFighterHead(desktop.mesh);
        const totalVertices = vertices + (head?.geometry.getAttribute("position").count ?? 0);
        expect(totalVertices).toBeLessThan(getFighterGeometryTier(false).vertexBudget);
        expect(mobile.mesh.geometry.getAttribute("position").count).toBeLessThan(vertices);
        expect(Array.isArray(desktop.mesh.material)).toBe(false);
        for (let i = 0; i < vertices; i++) {
          expect(weights.getX(i) + weights.getY(i)).toBeCloseTo(1);
          expect(joints.getX(i)).toBeLessThan(desktop.mesh.skeleton.bones.length);
          expect(joints.getY(i)).toBeLessThan(desktop.mesh.skeleton.bones.length);
        }
      } finally {
        desktop.dispose();
        mobile.dispose();
      }
    }
    expect(sizes.size).toBe(Object.values(PlayerArchetype).length);
  });

  it.each([false, true])("places contact at the center of the flat rendered sole (mobile: %s)", (mobile) => {
    const { mesh, dispose } = createCostume(PlayerArchetype.MUSA, mobile);
    try {
      mesh.position.set(2, 0.3, -1);
      mesh.rotation.y = 1.1;
      mesh.scale.set(-0.9, 0.9, 0.9);
      mesh.updateMatrixWorld(true);
      const joints = mesh.geometry.getAttribute("skinIndex");
      const probe = new Vector3();
      const contact = new Vector3();
      for (const name of [BoneName.FOOT_L, BoneName.FOOT_R]) {
        const foot = mesh.skeleton.getBoneByName(name);
        if (!foot) throw new Error("Missing boot");
        const height = getBootSupportHeight(foot, probe, contact);
        const index = mesh.skeleton.bones.indexOf(foot);
        const center = new Vector3();
        let count = 0;
        for (let i = 0; i < joints.count; i++) {
          if (joints.getX(i) !== index) continue;
          mesh.getVertexPosition(i, probe).applyMatrix4(mesh.matrixWorld);
          expect(probe.y).toBeGreaterThanOrEqual(height - 1e-6);
          if (Math.abs(probe.y - height) < 1e-6) {
            center.add(probe);
            count++;
          }
        }
        expect(count).toBeGreaterThanOrEqual(4);
        expect(center.divideScalar(count).distanceTo(contact)).toBeLessThan(1e-6);
      }
    } finally {
      dispose();
    }
  });

  it("deforms the actual boot geometry and keeps each fighter's visual rig independent", () => {
    const first = createCostume(PlayerArchetype.MUSA);
    const second = createCostume(PlayerArchetype.MUSA);
    try {
      const leg = first.rig.bones.get(BoneName.THIGH_L);
      const foot = first.mesh.skeleton.getBoneByName(BoneName.FOOT_L);
      if (!leg || !foot) throw new Error("Missing leg bones");
      const point = new Vector3();
      const restHeight = getBootSupportHeight(foot, point);
      const joints = first.mesh.geometry.getAttribute("skinIndex");
      const footIndex = first.mesh.skeleton.bones.indexOf(foot);
      let bootVertex = 0;
      while (bootVertex < joints.count && joints.getX(bootVertex) !== footIndex) bootVertex++;
      expect(bootVertex).toBeLessThan(joints.count);
      const originalVertex = first.mesh.getVertexPosition(bootVertex, new Vector3());
      const open = createInitialHandAnimationState(HandPoseType.OPEN);
      const fist = createInitialHandAnimationState(HandPoseType.FIST);
      const sourceFoot = first.rig.bones.get(BoneName.FOOT_L);
      if (!sourceFoot) throw new Error("Missing source boot");
      sourceFoot.position.x += 0.5;
      leg.rotation.x = -1;
      updateFighterCostume(first.mesh, first.rig, fist, open);
      first.mesh.updateMatrixWorld(true);
      expect(foot.position.x).toBe(sourceFoot.restPosition.x);
      expect(getBootSupportHeight(foot, point)).toBeGreaterThan(restHeight + 0.1);
      expect(first.mesh.getVertexPosition(bootVertex, point).distanceTo(originalVertex)).toBeGreaterThan(0.1);
      expect(second.mesh.getVertexPosition(bootVertex, point).distanceTo(originalVertex)).toBeCloseTo(0);
      // Fingers curl in two stages: knuckle first, distal joint past it.
      // Left hand holds the fist pose here, the right stays open.
      expect(first.mesh.skeleton.getBoneByName("index_L")?.rotation.z).toBeCloseTo(
        fist.currentFingerCurl.index * FINGER_CURL_SPLIT.proximal,
      );
      expect(first.mesh.skeleton.getBoneByName("index_R")?.rotation.z).toBeCloseTo(
        -open.currentFingerCurl.index * FINGER_CURL_SPLIT.proximal,
      );
      expect(first.mesh.skeleton.getBoneByName("index2_R")?.rotation.z).toBeCloseTo(
        -open.currentFingerCurl.index * FINGER_CURL_SPLIT.distal,
      );
      // Thumb sweeps across the palm toward the curled fingers. Both hands
      // carry their thumb on the +Z (forward) side, so the wrap is a positive
      // Y rotation on the right hand.
      expect(first.mesh.skeleton.getBoneByName("thumb_R")?.rotation.y).toBeCloseTo(
        open.currentFingerCurl.thumb * THUMB_CURL.wrap,
      );
    } finally {
      first.dispose();
      second.dispose();
    }
  });

  it("tucks the fingertips inside the palm outline when the hand closes", () => {
    const { rig, mesh, dispose } = createCostume(PlayerArchetype.MUSA);
    try {
      const fist = createInitialHandAnimationState(HandPoseType.FIST);
      updateFighterCostume(mesh, rig, fist, fist);
      mesh.updateMatrixWorld(true);

      const skinIndex = mesh.geometry.getAttribute("skinIndex");
      const skinWeight = mesh.geometry.getAttribute("skinWeight");
      const bones = mesh.skeleton.bones;
      const bounds = () => ({
        minX: Infinity, maxX: -Infinity,
        minY: Infinity, maxY: -Infinity,
      });
      const palm = bounds();
      const tip = bounds();
      const point = new Vector3();

      for (let i = 0; i < skinIndex.count; i++) {
        // The dominant bone tells us which part of the hand this vertex is.
        let dominant = 0;
        let weight = -1;
        for (let channel = 0; channel < 4; channel++) {
          const w = skinWeight.getComponent(i, channel);
          if (w > weight) {
            weight = w;
            dominant = skinIndex.getComponent(i, channel);
          }
        }
        const name = bones[dominant]?.name;
        if (name !== "hand_R" && name !== "index2_R") continue;
        mesh.getVertexPosition(i, point);
        const box = name === "hand_R" ? palm : tip;
        box.minX = Math.min(box.minX, point.x);
        box.maxX = Math.max(box.maxX, point.x);
        box.minY = Math.min(box.minY, point.y);
        box.maxY = Math.max(box.maxY, point.y);
      }

      expect(tip.maxX).toBeLessThan(palm.maxX);
      expect(tip.minX).toBeGreaterThan(palm.minX);
      // Past the knuckle the distal phalanx curls onto the palmar half of
      // the hand instead of stopping at a right angle above it, and its
      // centre stays pressed against the palm face rather than punching
      // through it.
      expect(tip.maxY).toBeLessThan((palm.minY + palm.maxY) / 2);
      expect((tip.minY + tip.maxY) / 2).toBeGreaterThan(palm.minY - 0.005);
    } finally {
      dispose();
    }
  });

});

describe("canonical combat costume FK grounding & elbow mechanics", () => {
  const archetypes = Object.values(PlayerArchetype);

  it("drives every elbow style along its authored path at peak on all 5 archetypes", () => {
    const elbowClips = [
      ...[...CANONICAL_COMBAT_ANIMATIONS].filter(([k]) => getCanonicalCombatFamily(k) === "elbow"),
      ...[...CANONICAL_TECHNIQUE_ID_ANIMATIONS].filter(([k]) => getCanonicalCombatFamily(k) === "elbow"),
    ];
    // 8 elbow AnimationTypes + geon_elbow_smash, son_spinning_elbow
    // (li_temple_strike is a Taekwondo backfist, so it is a punch now)
    expect(elbowClips.length).toBe(10);
    const instances = archetypes.map((arch) => {
      const c = createCostume(arch);
      return { arch, ...c, pb: new SkeletalPosePlayback(c.rig) };
    });
    const open = createInitialHandAnimationState(HandPoseType.OPEN);

    try {
      for (const [name, clip] of elbowClips) {
        const style = getElbowStyle(name);
        expect(style, `${name} elbow style`).not.toBeNull();
        const prep = prepareSkeletalPose(clip);
        const pkKf = peakKeyframeOf(name, clip);
        const pkTime = pkKf.time;
        const pelvisYaw =
          pkKf.boneRotations.get(BoneName.PELVIS)?.y ?? 0;
        for (const inst of instances) {
          inst.pb.apply(prep, pkTime);
          updateFighterCostume(inst.mesh, inst.rig, open, open);
          inst.mesh.updateMatrixWorld(true);
          const pos = (boneName: string) => {
            const bone = inst.mesh.skeleton.getBoneByName(boneName);
            if (!bone) throw new Error(`Missing bone ${boneName}`);
            return new Vector3().setFromMatrixPosition(bone.matrixWorld);
          };
          const shoulderR = pos("shoulder_R");
          const elbowR = pos("elbow_R");
          const handR = pos("hand_R");
          const label = `${name} (${style}) ${inst.arch}`;

          switch (style) {
            case "horizontal":
              // Elbow point leads the hand straight through the centre line at
              // shoulder height.
              expect(elbowR.z - handR.z, `${label} elbow ahead of hand`).toBeGreaterThan(0.2);
              expect(elbowR.z, `${label} elbow forward`).toBeGreaterThan(0.5);
              expect(
                Math.abs(elbowR.y - shoulderR.y),
                `${label} elbow level with shoulder`,
              ).toBeLessThan(0.05);
              break;
            case "uppercut":
              // Elbow climbs above the shoulder and above the hand.
              expect(elbowR.y - shoulderR.y, `${label} elbow rises`).toBeGreaterThan(0.12);
              expect(elbowR.y - handR.y, `${label} elbow above hand`).toBeGreaterThan(0.05);
              expect(elbowR.z, `${label} elbow forward`).toBeGreaterThan(0.4);
              break;
            case "spinning":
              // Hips and shoulders turn through the strike (돌려팔꿈치) while
              // the elbow still leads the hand.
              expect(pelvisYaw, `${label} pelvis turns through`).toBeLessThan(-0.7);
              expect(elbowR.z - handR.z, `${label} elbow ahead of hand`).toBeGreaterThan(0.2);
              expect(elbowR.z, `${label} elbow forward`).toBeGreaterThan(0.5);
              break;
            case "back":
              // Torso turns away and the elbow is thrown behind the hand.
              expect(pelvisYaw, `${label} pelvis turns away`).toBeGreaterThan(0.5);
              expect(elbowR.z - handR.z, `${label} elbow behind hand`).toBeLessThan(-0.1);
              expect(elbowR.z, `${label} elbow behind the torso plane`).toBeLessThan(0.35);
              break;
            case "downward":
              // Elbow is cocked high and driven down past the hand.
              expect(elbowR.y - handR.y, `${label} elbow above hand`).toBeGreaterThan(0.2);
              expect(handR.y, `${label} hand drops`).toBeLessThan(1.4);
              expect(elbowR.z, `${label} elbow forward`).toBeGreaterThan(0.4);
              break;
            default:
              throw new Error(`unhandled elbow style ${style}`);
          }
        }
      }
    } finally {
      for (const inst of instances) inst.dispose();
    }
  });
});

/** Roster members whose fingertips are bare and therefore carry nails. */
const BARE_HANDS = new Set([
  PlayerArchetype.HACKER,
  PlayerArchetype.JEONGBO_YOWON,
  PlayerArchetype.JOJIK_POKRYEOKBAE,
]);

describe("fighter surface detail", () => {
  const roster = Object.values(PlayerArchetype);

  /** Distinct vertex tints in a window — a proxy for layered garment parts. */
  const sample = (mesh: ReturnType<typeof createCostume>["mesh"], minY: number, maxY: number, front: number) => {
    const position = mesh.geometry.getAttribute("position");
    const color = mesh.geometry.getAttribute("color");
    const vertex = new Vector3();
    const tints = new Set<string>();
    let count = 0;
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i);
      if (vertex.y <= minY || vertex.y >= maxY || vertex.z <= front || Math.abs(vertex.x) >= 0.2) continue;
      count++;
      tints.add([color.getX(i), color.getY(i), color.getZ(i)].map((v) => v.toFixed(3)).join(","));
    }
    return { count, tints: tints.size };
  };

  it.each([false, true])("layers seams, a placket, pockets and loops on every chest (mobile: %s)", (mobile) => {
    for (const archetype of roster) {
      const { mesh, dispose } = createCostume(archetype, mobile);
      try {
        // The jacket front used to be a single smooth tube: one hue and no
        // raised construction. Stitched seams, pocket flaps, yoke, closure
        // teeth and belt loops now put several distinct tints on the torso.
        const chest = sample(mesh, 1.28, 1.54, 0.085);
        expect(chest.tints, `${archetype} chest tints`).toBeGreaterThanOrEqual(6);
        expect(chest.count, `${archetype} chest vertices`).toBeGreaterThan(mobile ? 900 : 1700);
      } finally {
        dispose();
      }
    }
  });

  it.each([false, true])("gives the distal phalanges nails, creases or seams (mobile: %s)", (mobile) => {
    for (const archetype of roster) {
      const { mesh, dispose } = createCostume(archetype, mobile);
      try {
        const position = mesh.geometry.getAttribute("position");
        const color = mesh.geometry.getAttribute("color");
        const joints = mesh.geometry.getAttribute("skinIndex");
        const bones = mesh.skeleton.bones;
        const tints = new Set<string>();
        let count = 0;
        for (let i = 0; i < position.count; i++) {
          const name = bones[joints.getX(i)]?.name ?? "";
          if (!/2_[LR]$/.test(name)) continue;
          count++;
          tints.add([color.getX(i), color.getY(i), color.getZ(i)].map((v) => v.toFixed(3)).join(","));
        }
        expect(count, `${archetype} fingertip vertices`).toBeGreaterThan(2000);
        // Bare hands: skin + nail + joint crease. Gloves/wraps: fabric + seam.
        expect(tints.size, `${archetype} fingertip tints`).toBeGreaterThanOrEqual(
          BARE_HANDS.has(archetype) ? 3 : 2,
        );
      } finally {
        dispose();
      }
    }
  });
});
