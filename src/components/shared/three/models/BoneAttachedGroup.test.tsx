import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { MUSA_PHYSICAL } from "../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../systems/animation/builders/SkeletonRig";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import { getVitalPointAttachment } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { PlayerArchetype } from "../../../../types/common";
import type { HandAnimationState } from "../../../../types/hand-animation";
import { createFighterCostume, updateFighterCostume } from "./fighterCostume";

const neutralHand = {
  currentFingerCurl: { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 },
  currentFingerSpread: { thumbIndex: 0, indexMiddle: 0, middleRing: 0, ringPinky: 0 },
} as HandAnimationState;

function markerWorldPosition(
  costume: THREE.SkinnedMesh,
  attachment: ReturnType<typeof getVitalPointAttachment>,
): THREE.Vector3 {
  const bone = costume.skeleton.getBoneByName(attachment.bone);
  if (!bone) throw new Error(`missing costume bone ${attachment.bone}`);
  costume.updateMatrixWorld(true);
  return new THREE.Vector3(...attachment.offsetLocal).applyMatrix4(bone.matrixWorld);
}

describe("fighter bone attachments", () => {
  it("matches every canonical point to the actual costume bind skeleton", () => {
    const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
    const costume = createFighterCostume(rig, PlayerArchetype.MUSA, true);
    try {
      for (const point of KOREAN_VITAL_POINTS) {
        const attachment = getVitalPointAttachment(point, {
          physicalAttributes: MUSA_PHYSICAL,
          archetype: PlayerArchetype.MUSA,
        });
        const actual = markerWorldPosition(costume, attachment);
        const expected = new THREE.Vector3(...attachment.bindPosition);
        expect(actual.distanceTo(expected), point.id).toBeLessThan(1e-6);
      }
    } finally {
      costume.geometry.dispose();
      costume.material.dispose();
      costume.skeleton.dispose();
    }
  });

  it("inherits root translation through the real skeleton hierarchy", () => {
    const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
    const costume = createFighterCostume(rig, PlayerArchetype.MUSA, true);
    const point = KOREAN_VITAL_POINTS.find((item) => item.id === "leg_right_shin")!;
    const attachment = getVitalPointAttachment(point, {
      physicalAttributes: MUSA_PHYSICAL,
      archetype: PlayerArchetype.MUSA,
    });
    try {
      const bind = markerWorldPosition(costume, attachment);
      rig.root.position.add(new THREE.Vector3(0.2, 0.1, -0.1));
      updateFighterCostume(costume, rig, neutralHand, neutralHand);
      const moved = markerWorldPosition(costume, attachment);
      expect(moved.x - bind.x).toBeCloseTo(0.2, 6);
      expect(moved.y - bind.y).toBeCloseTo(0.1, 6);
      expect(moved.z - bind.z).toBeCloseTo(-0.1, 6);
    } finally {
      costume.geometry.dispose();
      costume.material.dispose();
      costume.skeleton.dispose();
    }
  });

  it("keeps a limb point in its bone-local frame under non-identity rotations", () => {
    const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
    const costume = createFighterCostume(rig, PlayerArchetype.MUSA, true);
    const point = KOREAN_VITAL_POINTS.find((item) => item.id === "arm_right_hand")!;
    const attachment = getVitalPointAttachment(point, {
      physicalAttributes: MUSA_PHYSICAL,
      archetype: PlayerArchetype.MUSA,
    });
    try {
      const bind = markerWorldPosition(costume, attachment);
      rig.bones.get(attachment.bone)!.rotation.set(0.4, -0.3, 0.8);
      rig.bones.get("forearm_R")!.rotation.z = -0.65;
      updateFighterCostume(costume, rig, neutralHand, neutralHand);
      const posed = markerWorldPosition(costume, attachment);
      const bone = costume.skeleton.getBoneByName(attachment.bone)!;
      const local = bone.worldToLocal(posed.clone());
      expect(local.toArray()[0]).toBeCloseTo(attachment.offsetLocal[0], 6);
      expect(local.toArray()[1]).toBeCloseTo(attachment.offsetLocal[1], 6);
      expect(local.toArray()[2]).toBeCloseTo(attachment.offsetLocal[2], 6);
      expect(posed.distanceTo(bind)).toBeGreaterThan(0.05);
    } finally {
      costume.geometry.dispose();
      costume.material.dispose();
      costume.skeleton.dispose();
    }
  });
});
