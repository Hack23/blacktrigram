import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { createInitialHandAnimationState } from "../../../../../systems/animation/builders/HandPoses";
import { ALL_TRIGRAM_IDLE_ANIMATIONS } from "../../../../../systems/animation/catalogs/StanceIdleAnimations";
import { PlayerArchetype } from "../../../../../types/common";
import { HandPoseType } from "../../../../../types/hand-animation";
import { BoneName, type SkeletalAnimation } from "../../../../../types/skeletal";
import { applyFighterCostumeXray, createFighterCostume, disposeFighterCostume, FINGER_CURL_SPLIT, getBootSupportHeight, THUMB_CURL, updateFighterCostume } from "../fighterCostume";
import { getFighterHead } from "../fighterHead";
import { FighterMeshGeometry } from "../fighterMeshGeometry";
import {
  CANONICAL_COMBAT_ANIMATIONS,
  CANONICAL_TECHNIQUE_ID_ANIMATIONS,
  canonicalIsOneLegged,
  getCanonicalCombatFamily,
  resolveCanonicalKickStyle,
} from "../../../../../systems/animation/catalogs/StanceAttackAnimations";
import { getElbowStyle } from "../../../../../data/elbowStyles";
import { getThrowStyle, ThrowStyle } from "../../../../../data/throwStyles";
import { KICK_STYLE_INFO } from "../../../../../data/kickStyles";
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
      expect(flat).toBe(normals.count / 2);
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
        expect(vertices).toBeLessThan(8_000);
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
      // Thumb sweeps across the palm toward the curled fingers.
      expect(first.mesh.skeleton.getBoneByName("thumb_R")?.rotation.y).toBeCloseTo(
        -open.currentFingerCurl.thumb * THUMB_CURL.wrap,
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

  it("keeps both boots beneath the fighter throughout all eight idle poses", () => {
    const { rig, mesh, dispose } = createCostume(PlayerArchetype.MUSA);
    try {
      const open = createInitialHandAnimationState(HandPoseType.OPEN);
      const probe = new Vector3();
      const left = mesh.skeleton.getBoneByName(BoneName.FOOT_L);
      const right = mesh.skeleton.getBoneByName(BoneName.FOOT_R);
      if (!left || !right) throw new Error("Missing foot rig");
      for (const clip of ALL_TRIGRAM_IDLE_ANIMATIONS) {
        for (const frame of clip.keyframes) {
          expect(frame.bonePositions?.has(BoneName.FOOT_L) ?? false).toBe(false);
          expect(frame.bonePositions?.has(BoneName.FOOT_R) ?? false).toBe(false);
          for (const [name, bone] of rig.bones) {
            bone.rotation.copy(frame.boneRotations.get(name) ?? bone.restRotation);
            bone.position.copy(bone.restPosition);
            const offset = frame.bonePositions?.get(name);
            if (offset) bone.position.add(offset);
          }
          updateFighterCostume(mesh, rig, open, open);
          mesh.updateMatrixWorld(true);
          const leftSole = getBootSupportHeight(left, probe);
          const rightSole = getBootSupportHeight(right, probe);
          if (clip.name === "stance_son") {
            // 손 Son's guard is 학다리서기 (Hakdari Seogi): a one-legged crane
            // stance. The raised boot tucks ~0.34m above the grounded standing
            // boot by design; both boots stay beneath the fighter.
            const grounded = Math.min(leftSole, rightSole);
            const raised = Math.max(leftSole, rightSole);
            expect(grounded, clip.name).toBeGreaterThanOrEqual(-0.03);
            expect(grounded, clip.name).toBeLessThanOrEqual(0.02);
            expect(raised, clip.name).toBeGreaterThan(0.16);
            expect(raised, clip.name).toBeLessThan(0.45);
          } else {
            expect(Math.abs(leftSole - rightSole), clip.name).toBeLessThan(0.16);
          }
        }
      }
    } finally {
      dispose();
    }
  });
});

describe("canonical combat costume FK grounding & elbow mechanics", () => {
  const archetypes = Object.values(PlayerArchetype);

  it("keeps support boot soles within [-0.03, 0.01]m at guard and peak on all 5 archetypes", () => {
    const allClips = [
      ...CANONICAL_COMBAT_ANIMATIONS,
      ...CANONICAL_TECHNIQUE_ID_ANIMATIONS,
    ];
    expect(allClips.length).toBe(280);
    const instances = archetypes.map((arch) => {
      const c = createCostume(arch);
      return {
        arch,
        ...c,
        pb: new SkeletalPosePlayback(c.rig),
      };
    });
    const open = createInitialHandAnimationState(HandPoseType.OPEN);
    const point = new Vector3();

    try {
      for (const [name, clip] of allClips) {
        const family = getCanonicalCombatFamily(name);
        const oneLegged = canonicalIsOneLegged(family);
        const prep = prepareSkeletalPose(clip);
        const pkKf = peakKeyframeOf(name, clip);

        for (const inst of instances) {
          const footL = inst.mesh.skeleton.getBoneByName(BoneName.FOOT_L);
          const footR = inst.mesh.skeleton.getBoneByName(BoneName.FOOT_R);
          if (!footL || !footR) throw new Error("Missing foot bones");

          // Guard keyframe (t=0): both soles planted.
          inst.pb.apply(prep, 0);
          updateFighterCostume(inst.mesh, inst.rig, open, open);
          inst.mesh.updateMatrixWorld(true);
          for (const sole of [
            getBootSupportHeight(footL, point),
            getBootSupportHeight(footR, point),
          ]) {
            expect(
              sole,
              `${name} guard ${inst.arch} sole`,
            ).toBeGreaterThanOrEqual(-0.03);
            expect(sole, `${name} guard ${inst.arch} sole`).toBeLessThanOrEqual(0.01);
          }

          // Peak keyframe: support sole stays grounded (airborne kicking foot is
          // free) — except aerial kicks (도약: jumping/flying/tornado), whose
          // support sole must genuinely leave the floor at the peak, and
          // fall-back sacrifice throws (희생던지기), whose feet plant into the
          // opponent's hips at peak instead of the floor.
          inst.pb.apply(prep, pkKf.time);
          updateFighterCostume(inst.mesh, inst.rig, open, open);
          inst.mesh.updateMatrixWorld(true);
          // Airborne status comes from the kick taxonomy (도약), so a flying
          // knee is judged by the same rule as a flying side kick.
          const kickStyle = resolveCanonicalKickStyle(name);
          const airborne =
            ((family === "kick" ||
              family === "low_kick" ||
              family === "knee") &&
              (kickStyle
                ? KICK_STYLE_INFO[kickStyle].aerial
                : /jump|flying|tornado/.test(name))) ||
            // Sacrifice-style throws (incl. silent_takedown) plant the
            // feet into the opponent at peak — no floor contact by design.
            (family === "throw" && getThrowStyle(name) === ThrowStyle.SACRIFICE);
          if (airborne) {
            expect(
              getBootSupportHeight(footL, point),
              `${name} peak ${inst.arch} airborne support sole`,
            ).toBeGreaterThan(0.05);
          } else {
            const supportSoles = oneLegged
              ? [getBootSupportHeight(footL, point)]
              : [
                  getBootSupportHeight(footL, point),
                  getBootSupportHeight(footR, point),
                ];
            for (const sole of supportSoles) {
              expect(
                sole,
                `${name} peak ${inst.arch} support sole`,
              ).toBeGreaterThanOrEqual(-0.03);
              expect(
                sole,
                `${name} peak ${inst.arch} support sole`,
              ).toBeLessThanOrEqual(0.01);
            }
          }
        }
      }
    } finally {
      for (const inst of instances) inst.dispose();
    }
  });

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
