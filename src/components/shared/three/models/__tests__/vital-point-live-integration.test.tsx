import { createRoot, extend, type ReconcilerRoot } from "@react-three/fiber";
import { act } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { KOREAN_VITAL_POINTS } from "../../../../../systems/vitalpoint/KoreanVitalPoints";
import { getVitalPointAttachment } from "../../../../../systems/vitalpoint/VitalPointBodyMapping";
import { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import type { Player3DUnifiedProps } from "../../../../../types/player-visual";
import { AnatomyOverlay3D } from "../../../../screens/training/components/AnatomyOverlay3D";
import { VitalPointMarkers3D } from "../../effects/VitalPointMarkers3D";
import { SkeletalPlayer3D } from "../SkeletalPlayer3D";

extend(THREE as unknown as Parameters<typeof extend>[0]);

const playerProps = {
  playerId: "vital-point-integration",
  archetype: PlayerArchetype.MUSA,
  stance: TrigramStance.GEON,
  position: [0, 0, 0],
  rotation: 0,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  ki: 100,
  pain: 0,
  balance: "READY",
  consciousness: 100,
  bloodLoss: 0,
  currentAnimation: "idle",
  isBlocking: false,
  isMobile: false,
  showDetails: false,
  showStanceIndicator: false,
} satisfies Player3DUnifiedProps;

describe("live vital-point costume attachments", () => {
  let root: ReconcilerRoot<HTMLCanvasElement>;
  let scene: THREE.Scene;
  let advance: (time: number) => void;

  beforeEach(async () => {
    scene = new THREE.Scene();
    root = createRoot(document.createElement("canvas"));
    const gl = { render: vi.fn(), setSize: vi.fn(), setPixelRatio: vi.fn() };
    await root.configure({
      scene,
      gl: gl as unknown as THREE.WebGLRenderer,
      frameloop: "never",
    });
  });

  afterEach(async () => {
    await act(async () => { root.unmount(); });
    vi.restoreAllMocks();
  });

  const show = async (
    currentAnimation: "idle" | "attack" = "idle",
    archetype: PlayerArchetype = PlayerArchetype.MUSA,
    withAnatomy = false,
  ) => {
    await act(async () => {
      advance = root.render(
        <SkeletalPlayer3D
          {...playerProps}
          archetype={archetype}
          currentAnimation={currentAnimation}
          attackAnimation={currentAnimation === "attack" ? "jab" : undefined}
          playbackKey={currentAnimation === "attack" ? 1 : 0}
        >
          <VitalPointMarkers3D showLabels={false} animated={false} />
          {withAnatomy && (
            <AnatomyOverlay3D
              visibleLayers={["skeleton", "nerves", "vascular", "surface"]}
            />
          )}
        </SkeletalPlayer3D>,
      ).getState().advance;
    });
  };

  const getCostume = (): THREE.SkinnedMesh => {
    let costume: THREE.SkinnedMesh | undefined;
    scene.traverse((object) => {
      if (!costume && object instanceof THREE.SkinnedMesh) costume = object;
    });
    if (!costume) throw new Error("The real fighter costume did not mount");
    return costume;
  };

  const expectAllMarkersOnCostumeBones = (archetype: PlayerArchetype, bind = false) => {
    const costume = getCostume();
    const physicalAttributes = getArchetypePhysicalAttributes(archetype);
    scene.updateMatrixWorld(true);
    for (const point of KOREAN_VITAL_POINTS) {
      const attachment = getVitalPointAttachment(point, {
        physicalAttributes,
        archetype,
      });
      const group = scene.getObjectByName(`vital-point-attachment-${point.id}`);
      expect(group, point.id).toBeInstanceOf(THREE.Group);
      const bone = costume.skeleton.getBoneByName(attachment.bone);
      expect(bone, point.id).toBeDefined();
      expect(group?.parent, point.id).toBe(bone);
      expect(group?.position.toArray(), point.id).toEqual(attachment.offsetLocal);
      const actual = group?.getWorldPosition(new THREE.Vector3());
      const expected = new THREE.Vector3(...attachment.offsetLocal)
        .applyMatrix4(bone!.matrixWorld);
      expect(actual?.distanceTo(expected), point.id).toBeLessThan(1e-6);
      if (bind) {
        const expectedBind = new THREE.Vector3(...attachment.bindPosition);
        expect(actual?.distanceTo(expectedBind), `${point.id} canonical bind position`)
          .toBeLessThan(1e-6);
      }
    }
    return costume;
  };

  it.each(Object.values(PlayerArchetype))(
    "mounts all 70 portal markers on the %s costume bind skeleton",
    async (archetype) => {
      await show("idle", archetype);
      expectAllMarkersOnCostumeBones(archetype, true);
    },
  );

  it("keeps all 70 costume attachments aligned through an attack pose", async () => {
    await show();
    const costume = expectAllMarkersOnCostumeBones(PlayerArchetype.MUSA);
    const hand = scene.getObjectByName("vital-point-attachment-arm_right_hand");
    const bindPosition = hand?.getWorldPosition(new THREE.Vector3()).clone();
    expect(bindPosition).toBeDefined();

    await show("attack");
    await act(async () => {
      for (let frame = 1; frame <= 45; frame += 1) advance(frame / 60);
    });
    expectAllMarkersOnCostumeBones(PlayerArchetype.MUSA);
    expect(getCostume()).toBe(costume);
    const posedPosition = hand?.getWorldPosition(new THREE.Vector3());
    expect(posedPosition?.distanceTo(bindPosition!), "attack moves the hand marker")
      .toBeGreaterThan(1e-4);
  });
  it("mounts the live anatomy layers on the same costume bones", async () => {
    await show("idle", PlayerArchetype.MUSA, true);
    const costume = getCostume();
    scene.updateMatrixWorld(true);
    const heart = KOREAN_VITAL_POINTS.find((point) => point.id === "torso_heart")!;
    const heartAttachment = getVitalPointAttachment(heart, {
      physicalAttributes: getArchetypePhysicalAttributes(PlayerArchetype.MUSA),
      archetype: PlayerArchetype.MUSA,
    });
    const cases = [
      ["anatomy-joint-head", "head"],
      ["anatomy-organ-torso_heart", heartAttachment.bone],
      ["anatomy-surface-head", "head"],
      ["anatomy-limb-nerve-upper_arm_R", "upper_arm_R"],
    ] as const;
    for (const [name, boneName] of cases) {
      const group = scene.getObjectByName(name);
      expect(group, name).toBeInstanceOf(THREE.Group);
      expect(group?.parent, name).toBe(costume.skeleton.getBoneByName(boneName));
    }
    const limb = scene.getObjectByName("anatomy-limb-nerve-upper_arm_R");
    const bindPosition = limb?.getWorldPosition(new THREE.Vector3()).clone();
    expect(bindPosition).toBeDefined();

    await show("attack", PlayerArchetype.MUSA, true);
    await act(async () => {
      for (let frame = 1; frame <= 45; frame += 1) advance(frame / 60);
    });
    for (const [name, boneName] of cases) {
      const group = scene.getObjectByName(name);
      expect(group?.parent, name).toBe(costume.skeleton.getBoneByName(boneName));
    }
    const posedPosition = limb?.getWorldPosition(new THREE.Vector3());
    expect(posedPosition?.distanceTo(bindPosition!), "attack moves anatomy geometry")
      .toBeGreaterThan(1e-4);
  });
});
