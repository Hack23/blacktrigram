/**
 * AnatomyOverlay3D - live anatomical layers for the rendered fighter.
 *
 * The overlay must be rendered inside `SkeletalPlayer3D` (normally through
 * `TrainingDummy3D`). Its geometry is portalled into the costume's actual
 * `THREE.Bone` objects, so bones, nerves, vessels, surface volumes and vital
 * markers all follow the same pose and root transforms.
 *
 * There is intentionally no hard-coded standing-body fallback: displaying an
 * anatomy chart beside an animated fighter would teach the wrong locations.
 * Skeleton-debug mode uses the existing custom-rig `BoneRenderer` for the
 * skeleton layer; the other layers require the rendered costume skeleton.
 *
 * @korean 실시간해부학오버레이
 */

import React, { useMemo } from "react";
import * as THREE from "three";
import { KOREAN_COLORS } from "../../../../types/constants";
import { BoneName } from "../../../../types/skeletal";
import type { PhysicalAttributes, PlayerArchetype } from "../../../../types/common";
import type { SkeletalRig } from "../../../../types/skeletal";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import {
  getVitalPointAttachment,
  VITAL_POINT_ANATOMY,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import BoneRenderer from "../../../shared/three/anatomy/BoneRenderer";
import { BonePortalGroup } from "../../../shared/three/models/BoneAttachedGroup";
import { useSkeletalRigContext } from "../../../shared/three/models/SkeletalRigContext";

const SKELETON_EMISSIVE_INTENSITY = 1.0;
const NERVE_EMISSIVE_INTENSITY = 1.5;
const VASCULAR_EMISSIVE_INTENSITY = 2.0;

export type AnatomyLayer = "skeleton" | "nerves" | "vascular" | "surface";

export const ANATOMY_LAYER_ORDER: readonly AnatomyLayer[] = [
  "skeleton",
  "nerves",
  "vascular",
  "surface",
];

const ANATOMY_RENDER_ORDER: Readonly<Record<AnatomyLayer, number>> = {
  surface: 10,
  skeleton: 20,
  nerves: 21,
  vascular: 22,
};

export interface AnatomyOverlay3DProps {
  /**
   * Legacy standalone position. Live overlays ignore it because their parent
   * bone supplies the fighter transform; it is retained for API compatibility.
   */
  readonly position?: [number, number, number];
  readonly visibleLayers: readonly AnatomyLayer[];
  readonly opacity?: number;
  readonly isMobile?: boolean;
}

type Vec3 = readonly [number, number, number];

const vec = (value: THREE.Vector3): Vec3 => [value.x, value.y, value.z];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
interface SegmentProps {
  readonly bone: THREE.Bone;
  readonly start: Vec3;
  readonly end: Vec3;
  readonly radius: number;
  readonly color: number;
  readonly opacity: number;
  readonly emissiveIntensity?: number;
  readonly name?: string;
  readonly radialSegments?: number;
  readonly renderOrder?: number;
}

/** A cylinder between two points in one bone's local coordinate system. */
const AnatomySegment: React.FC<SegmentProps> = ({
  bone,
  start,
  end,
  radius,
  color,
  opacity,
  emissiveIntensity = 0.8,
  name,
  radialSegments = 8,
  renderOrder = ANATOMY_RENDER_ORDER.skeleton,
}) => {
  const transform = useMemo(() => {
    const from = new THREE.Vector3(...start);
    const to = new THREE.Vector3(...end);
    const direction = to.clone().sub(from);
    const length = direction.length();
    if (length < 1e-5) return null;
    const midpoint = from.clone().add(to).multiplyScalar(0.5);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    return { midpoint, quaternion, length };
  }, [start, end]);

  if (!transform) return null;
  const { midpoint, quaternion, length } = transform;
  return (
    <BonePortalGroup bone={bone} name={name}>
      <mesh
        position={vec(midpoint)}
        quaternion={[quaternion.x, quaternion.y, quaternion.z, quaternion.w]}
        renderOrder={renderOrder}
      >
        <cylinderGeometry args={[radius, radius, length, radialSegments]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          transparent
          opacity={opacity}
          depthTest={false}
          depthWrite={false}
          roughness={0.45}
        />
      </mesh>
    </BonePortalGroup>
  );
};

interface VolumeProps {
  readonly bone: THREE.Bone;
  readonly position: Vec3;
  readonly size: Vec3;
  readonly color: number;
  readonly opacity: number;
  readonly name?: string;
  readonly renderOrder?: number;
}

/** Ellipsoidal surface/organ volume attached to a bone. */
const AnatomyVolume: React.FC<VolumeProps> = ({
  bone,
  position,
  size,
  color,
  opacity,
  name,
  renderOrder = ANATOMY_RENDER_ORDER.surface,
}) => (
  <BonePortalGroup bone={bone} name={name}>
    <mesh position={position} scale={size} renderOrder={renderOrder}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.25}
        transparent
        opacity={opacity}
        depthTest={false}
        depthWrite={false}
        roughness={0.7}
      />
    </mesh>
  </BonePortalGroup>
);

const skeletalNames = new Set<string>(Object.values(BoneName));

interface LiveAnatomyProps {
  readonly skeleton: THREE.Skeleton;
  readonly physicalAttributes: PhysicalAttributes;
  readonly archetype?: PlayerArchetype;
  readonly visibleLayers: readonly AnatomyLayer[];
  readonly opacity: number;
  readonly isMobile: boolean;
}

/** Build bone segments from parent/child joint offsets, never world heights. */
function useLiveAnatomyGeometry(skeleton: THREE.Skeleton) {
  return useMemo(() => {
    const bones = new Map(skeleton.bones.map((bone) => [bone.name, bone]));
    const skeletalSegments: SegmentProps[] = [];
    const joints: { bone: THREE.Bone; name: string }[] = [];

    for (const bone of skeleton.bones) {
      if (!skeletalNames.has(bone.name)) continue;
      joints.push({ bone, name: `anatomy-joint-${bone.name}` });
      for (const child of bone.children) {
        if (!skeletalNames.has(child.name)) continue;
        skeletalSegments.push({
          bone,
          start: [0, 0, 0],
          end: vec(child.position),
          radius: 0.018,
          color: KOREAN_COLORS.WHITE_SOLID,
          opacity: 0.9,
          emissiveIntensity: SKELETON_EMISSIVE_INTENSITY,
          name: `anatomy-bone-${bone.name}-${child.name}`,
        });
      }
    }

    const chain = (names: readonly string[]): SegmentProps[] =>
      names.flatMap((name, index) => {
        const bone = bones.get(name);
        const next = bones.get(names[index + 1]);
        if (!bone || !next) return [];
        return [{
          bone,
          start: [0, 0, -0.075],
          end: add(vec(next.position), [0, 0, -0.075]),
          radius: 0.012,
          color: KOREAN_COLORS.SECONDARY_YELLOW,
          opacity: 0.85,
          emissiveIntensity: NERVE_EMISSIVE_INTENSITY,
          name: `anatomy-nerve-${name}`,
        }];
      });

    const nerveSegments = chain([
      BoneName.SPINE_LOWER,
      BoneName.SPINE_MIDDLE,
      BoneName.SPINE_UPPER,
      BoneName.NECK,
      BoneName.HEAD,
    ]);
    const vesselSegments = chain([
      BoneName.PELVIS,
      BoneName.SPINE_LOWER,
      BoneName.SPINE_MIDDLE,
      BoneName.SPINE_UPPER,
      BoneName.NECK,
    ]).map((segment) => ({
      ...segment,
      start: add(segment.start, [0, 0, 0.055]),
      end: add(segment.end, [0, 0, 0.055]),
      radius: 0.009,
      color: KOREAN_COLORS.ACCENT_RED,
      emissiveIntensity: VASCULAR_EMISSIVE_INTENSITY,
      name: `anatomy-vessel-${segment.bone.name}`,
    }));

    // Limb nerve/vessel paths run along the actual bone axes. Each segment
    // ends at the child joint, which is fixed in the parent bone's local space.
    const limbPaths: SegmentProps[] = [];
    for (const bone of skeleton.bones) {
      const match = /^(upper_arm|forearm|thigh|shin)_([LR])$/.exec(bone.name);
      if (!match) continue;
      const child = bone.children.find((item) => skeletalNames.has(item.name));
      if (!child) continue;
      const sign = match[2] === "L" ? -1 : 1;
      const along: Vec3 = match[1].startsWith("upper") || match[1] === "forearm"
        ? [sign * 0.02, 0, 0]
        : [0, -0.02, 0];
      const end = add(vec(child.position), along);
      const start = along;
      const isLeg = match[1] === "thigh" || match[1] === "shin";
      limbPaths.push({
        bone,
        start: add(start, [0, 0, isLeg ? 0.04 : 0.035]),
        end: add(end, [0, 0, isLeg ? 0.04 : 0.035]),
        radius: 0.006,
        color: KOREAN_COLORS.ACCENT_GOLD,
        opacity: 0.75,
        emissiveIntensity: NERVE_EMISSIVE_INTENSITY,
        name: `anatomy-limb-nerve-${bone.name}`,
      });
      limbPaths.push({
        bone,
        start: add(start, [0, 0, isLeg ? -0.04 : -0.035]),
        end: add(end, [0, 0, isLeg ? -0.04 : -0.035]),
        radius: 0.005,
        color: KOREAN_COLORS.ACCENT_RED,
        opacity: 0.7,
        emissiveIntensity: VASCULAR_EMISSIVE_INTENSITY,
        name: `anatomy-limb-vessel-${bone.name}`,
      });
    }

    return { bones, skeletalSegments, joints, nerveSegments, vesselSegments, limbPaths };
  }, [skeleton]);
}

const LiveAnatomyOverlay: React.FC<LiveAnatomyProps> = ({
  skeleton,
  physicalAttributes,
  archetype,
  visibleLayers,
  opacity,
  isMobile,
}) => {
  const geometry = useLiveAnatomyGeometry(skeleton);
  const show = (layer: AnatomyLayer) => visibleLayers.includes(layer);
  const radialSegments = isMobile ? 6 : 8;

  const nervePoints = useMemo(
    () => KOREAN_VITAL_POINTS.filter((point) => point.id.includes("nerve")),
    [],
  );
  const organIds = [
    "torso_heart",
    "torso_liver",
    "torso_spleen",
    "torso_kidney_left",
    "torso_kidney_right",
  ] as const;

  return (
    <group name="live-anatomy-overlay">
      {show("skeleton") && (
        <group name="anatomy-skeleton-layer">
          {geometry.skeletalSegments.map((segment) => (
            <AnatomySegment
              key={segment.name}
              {...segment}
              opacity={opacity}
              radialSegments={radialSegments}
              renderOrder={ANATOMY_RENDER_ORDER.skeleton}
            />
          ))}
          {geometry.joints.map(({ bone, name }) => (
            <BonePortalGroup key={name} bone={bone} name={name}>
              <mesh renderOrder={ANATOMY_RENDER_ORDER.skeleton}>
                <sphereGeometry args={[0.025, radialSegments, radialSegments]} />
                <meshStandardMaterial
                  color={KOREAN_COLORS.WHITE_SOLID}
                  emissive={KOREAN_COLORS.PRIMARY_CYAN}
                  emissiveIntensity={SKELETON_EMISSIVE_INTENSITY}
                  transparent
                  opacity={opacity}
                  depthTest={false}
                  depthWrite={false}
                />
              </mesh>
            </BonePortalGroup>
          ))}
        </group>
      )}

      {show("nerves") && (
        <group name="anatomy-nerves-layer">
          {[...geometry.nerveSegments, ...geometry.limbPaths.filter((segment) => segment.color === KOREAN_COLORS.ACCENT_GOLD)].map((segment) => (
            <AnatomySegment key={segment.name} {...segment} opacity={opacity} radialSegments={radialSegments} renderOrder={ANATOMY_RENDER_ORDER.nerves} />
          ))}
          {nervePoints.map((point) => {
            const attachment = getVitalPointAttachment(point, { physicalAttributes, archetype });
            const bone = geometry.bones.get(attachment.bone);
            if (!bone || !VITAL_POINT_ANATOMY[point.id]) return null;
            return (
              <BonePortalGroup key={point.id} bone={bone} name={`anatomy-nerve-point-${point.id}`}>
                <mesh position={attachment.offsetLocal} renderOrder={ANATOMY_RENDER_ORDER.nerves}>
                  <sphereGeometry args={[0.018, 8, 8]} />
                  <meshStandardMaterial
                    color={KOREAN_COLORS.ACCENT_GOLD}
                    emissive={KOREAN_COLORS.ACCENT_GOLD}
                    emissiveIntensity={NERVE_EMISSIVE_INTENSITY}
                    transparent
                    opacity={opacity}
                    depthTest={false}
                    depthWrite={false}
                  />
                </mesh>
              </BonePortalGroup>
            );
          })}
        </group>
      )}

      {show("vascular") && (
        <group name="anatomy-vascular-layer">
          {[...geometry.vesselSegments, ...geometry.limbPaths.filter((segment) => segment.color === KOREAN_COLORS.ACCENT_RED)].map((segment) => (
            <AnatomySegment key={segment.name} {...segment} opacity={opacity} radialSegments={radialSegments} renderOrder={ANATOMY_RENDER_ORDER.vascular} />
          ))}
          {organIds.map((id) => {
            const point = KOREAN_VITAL_POINTS.find((item) => item.id === id);
            if (!point) return null;
            const attachment = getVitalPointAttachment(point, { physicalAttributes, archetype });
            const bone = geometry.bones.get(attachment.bone);
            if (!bone) return null;
            return (
              <BonePortalGroup key={id} bone={bone} name={`anatomy-organ-${id}`}>
                <mesh position={attachment.offsetLocal} scale={[0.032, 0.026, 0.022]} renderOrder={ANATOMY_RENDER_ORDER.vascular}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshStandardMaterial
                    color={id.includes("kidney") ? KOREAN_COLORS.ACCENT_PURPLE : KOREAN_COLORS.ACCENT_RED}
                    emissive={KOREAN_COLORS.ACCENT_RED}
                    emissiveIntensity={VASCULAR_EMISSIVE_INTENSITY}
                    transparent
                    opacity={opacity}
                    depthTest={false}
                    depthWrite={false}
                  />
                </mesh>
              </BonePortalGroup>
            );
          })}
        </group>
      )}

      {show("surface") && (
        <group name="anatomy-surface-layer">
          {(["pelvis", "spine_lower", "spine_middle", "spine_upper", "neck", "head"] as const).map((name) => {
            const bone = geometry.bones.get(name);
            if (!bone) return null;
            const sizes: Record<string, Vec3> = {
              pelvis: [0.15, 0.13, 0.12],
              spine_lower: [0.16, 0.13, 0.11],
              spine_middle: [0.18, 0.14, 0.12],
              spine_upper: [0.19, 0.14, 0.12],
              neck: [0.06, 0.08, 0.06],
              head: [0.075, 0.12, 0.085],
            };
            return (
              <AnatomyVolume
                key={name}
                bone={bone}
                position={name === "pelvis" ? [0, -0.03, 0] : [0, 0, 0]}
                size={sizes[name]}
                color={KOREAN_COLORS.ACCENT_CYAN}
                opacity={opacity * 0.22}
                name={`anatomy-surface-${name}`}
              />
            );
          })}
          {geometry.limbPaths.filter((segment) => segment.radius === 0.006).map((segment) => (
            <AnatomySegment
              key={`surface-${segment.name}`}
              {...segment}
              renderOrder={ANATOMY_RENDER_ORDER.surface}
              radius={segment.bone.name.startsWith("thigh") ? 0.085 : segment.bone.name.startsWith("shin") ? 0.065 : segment.bone.name.startsWith("upper_arm") ? 0.07 : 0.055}
              color={KOREAN_COLORS.ACCENT_CYAN}
              opacity={opacity * 0.2}
              emissiveIntensity={0.1}
              radialSegments={radialSegments}
            />
          ))}
        </group>
      )}
    </group>
  );
};

/** Public anatomy overlay; see module comment for the live-context requirement. */
export const AnatomyOverlay3D: React.FC<AnatomyOverlay3DProps> = ({
  position = [0, 0, 0],
  visibleLayers,
  opacity = 0.6,
  isMobile = false,
}) => {
  const context = useSkeletalRigContext();
  if (!context) return null;

  if (context.skeleton) {
    return (
      <LiveAnatomyOverlay
        skeleton={context.skeleton}
        physicalAttributes={context.physicalAttributes}
        archetype={context.archetype}
        visibleLayers={visibleLayers}
        opacity={THREE.MathUtils.clamp(opacity, 0, 1)}
        isMobile={isMobile}
      />
    );
  }

  // Skeleton-debug mode has no costume skeleton. Keep its skeleton layer live
  // through the existing custom-rig renderer, but do not show unrelated static
  // nerve/vessel/surface geometry as if it belonged to that fighter.
  if (visibleLayers.includes("skeleton")) {
    return (
      <group position={position} name="anatomy-skeleton-debug-layer">
        <BoneRenderer
          rig={context.rig as SkeletalRig}
          color={KOREAN_COLORS.WHITE_SOLID}
          renderMode="debug"
          showBones
        />
      </group>
    );
  }
  return null;
};

export default AnatomyOverlay3D;
