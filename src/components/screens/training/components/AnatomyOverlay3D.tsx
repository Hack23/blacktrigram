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
import {
  getAnatomyJointRadius,
  getBoneSegmentRadii,
  getLimbSurfaceRadius,
} from "../../../shared/three/anatomy/anatomyRadii";
import BoneRenderer from "../../../shared/three/anatomy/BoneRenderer";
import { BonePortalGroup } from "../../../shared/three/models/BoneAttachedGroup";
import { useSkeletalRigContext } from "../../../shared/three/models/SkeletalRigContext";
import type { AnatomyLayer } from "./anatomyLayers";
export type { AnatomyLayer };

// Emissive levels are deliberately below the previous 1.0/1.5/2.0 stack:
// with all four layers on, three full-strength emissive systems drawn over
// a near-invisible costume blew out into a single glowing stick figure.
const SKELETON_EMISSIVE_INTENSITY = 0.85;
const NERVE_EMISSIVE_INTENSITY = 1.15;
const VASCULAR_EMISSIVE_INTENSITY = 1.35;

/**
 * Overlay materials depth-test against the opaque scene (floor, walls, the
 * other fighter). They do not depth-write, and the x-ray costume writes no
 * depth either, so anatomy stays readable through the dummy's own body
 * while no longer glowing through opaque geometry behind it.
 */
const ANATOMY_DEPTH_TEST = true;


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
  /** Radius at the start (parent) end. */
  readonly radius: number;
  /** Radius at the end (child) end; defaults to `radius` (untapered). */
  readonly endRadius?: number;
  readonly color: number;
  readonly opacity: number;
  readonly emissiveIntensity?: number;
  readonly name?: string;
  readonly radialSegments?: number;
  readonly renderOrder?: number;
}

/** Which physiological system a limb path belongs to (never filtered by color/radius). */
export type LimbPathKind = "nerve" | "vessel";

export interface LimbPathSegment extends SegmentProps {
  readonly kind: LimbPathKind;
}

/** Ellipsoidal skeleton volume (skull, ribcage, pelvis) in bone-local space. */
export interface AnatomyVolumeSpec {
  readonly bone: THREE.Bone;
  readonly name: string;
  readonly position: Vec3;
  readonly size: Vec3;
}

/** A cylinder between two points in one bone's local coordinate system. */
const AnatomySegment: React.FC<SegmentProps> = ({
  bone,
  start,
  end,
  radius,
  endRadius,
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
        {/* Cylinder +Y (top) is mapped onto start→end, so the top radius is the end radius. */}
        <cylinderGeometry args={[endRadius ?? radius, radius, length, radialSegments]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          transparent
          opacity={opacity}
          depthTest={ANATOMY_DEPTH_TEST}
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
        depthTest={ANATOMY_DEPTH_TEST}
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

export interface LiveAnatomyGeometry {
  readonly bones: ReadonlyMap<string, THREE.Bone>;
  readonly skeletalSegments: SegmentProps[];
  readonly joints: { bone: THREE.Bone; name: string; radius: number }[];
  readonly skeletonVolumes: AnatomyVolumeSpec[];
  readonly nerveSegments: SegmentProps[];
  readonly vesselSegments: SegmentProps[];
  readonly limbPaths: LimbPathSegment[];
}

/**
 * Build bone segments from parent/child joint offsets, never world heights.
 *
 * Pure function of the skeleton's bind hierarchy (all offsets are local to
 * the parent bone, so nothing here depends on the animated pose). Exported
 * so the geometry policy — tapered radii, joint sizes, skeleton volumes,
 * limb-path kinds — is unit-testable without rendering WebGL.
 */
// eslint-disable-next-line react-refresh/only-export-components -- pure geometry builder shared with unit tests
export function buildLiveAnatomyGeometry(skeleton: THREE.Skeleton): LiveAnatomyGeometry {
  const bones = new Map(skeleton.bones.map((bone) => [bone.name, bone]));
  const skeletalSegments: SegmentProps[] = [];
  const joints: { bone: THREE.Bone; name: string; radius: number }[] = [];

  for (const bone of skeleton.bones) {
    if (!skeletalNames.has(bone.name)) continue;
    joints.push({
      bone,
      name: `anatomy-joint-${bone.name}`,
      radius: getAnatomyJointRadius(bone.name),
    });
    for (const child of bone.children) {
      if (!skeletalNames.has(child.name)) continue;
      const radii = getBoneSegmentRadii(child.name);
      skeletalSegments.push({
        bone,
        start: [0, 0, 0],
        end: vec(child.position),
        radius: radii.start,
        endRadius: radii.end,
        color: KOREAN_COLORS.WHITE_SOLID,
        opacity: 0.9,
        emissiveIntensity: SKELETON_EMISSIVE_INTENSITY,
        name: `anatomy-bone-${bone.name}-${child.name}`,
      });
    }
  }

  // Skull / ribcage / pelvis volumes: what makes the overlay read as a
  // skeleton instead of a stick figure once every layer is enabled.
  const volumeSpecs = [
    { boneName: BoneName.HEAD, name: "anatomy-skull", position: [0, 0.015, -0.005] as Vec3, size: [0.07, 0.1, 0.082] as Vec3 },
    { boneName: BoneName.SPINE_UPPER, name: "anatomy-ribcage", position: [0, -0.03, 0] as Vec3, size: [0.155, 0.115, 0.1] as Vec3 },
    { boneName: BoneName.PELVIS, name: "anatomy-pelvis-volume", position: [0, -0.03, 0] as Vec3, size: [0.13, 0.085, 0.095] as Vec3 },
  ] as const;
  const skeletonVolumes: AnatomyVolumeSpec[] = volumeSpecs.flatMap((spec) => {
    const bone = bones.get(spec.boneName);
    return bone ? [{ bone, name: spec.name, position: spec.position, size: spec.size }] : [];
  });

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
  const limbPaths: LimbPathSegment[] = [];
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
      kind: "nerve",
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
      kind: "vessel",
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

  return { bones, skeletalSegments, joints, skeletonVolumes, nerveSegments, vesselSegments, limbPaths };
}

function useLiveAnatomyGeometry(skeleton: THREE.Skeleton): LiveAnatomyGeometry {
  return useMemo(() => buildLiveAnatomyGeometry(skeleton), [skeleton]);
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
          {geometry.joints.map(({ bone, name, radius }) => (
            <BonePortalGroup key={name} bone={bone} name={name}>
              <mesh renderOrder={ANATOMY_RENDER_ORDER.skeleton}>
                <sphereGeometry args={[radius, radialSegments, radialSegments]} />
                <meshStandardMaterial
                  color={KOREAN_COLORS.WHITE_SOLID}
                  emissive={KOREAN_COLORS.PRIMARY_CYAN}
                  emissiveIntensity={SKELETON_EMISSIVE_INTENSITY}
                  transparent
                  opacity={opacity}
                  depthTest={ANATOMY_DEPTH_TEST}
                  depthWrite={false}
                />
              </mesh>
            </BonePortalGroup>
          ))}
          {geometry.skeletonVolumes.map((volume) => (
            <AnatomyVolume
              key={volume.name}
              bone={volume.bone}
              position={volume.position}
              size={volume.size}
              color={KOREAN_COLORS.WHITE_SOLID}
              opacity={opacity * 0.3}
              name={volume.name}
              renderOrder={ANATOMY_RENDER_ORDER.skeleton}
            />
          ))}
        </group>
      )}

      {show("nerves") && (
        <group name="anatomy-nerves-layer">
          {[...geometry.nerveSegments, ...geometry.limbPaths.filter((segment) => segment.kind === "nerve")].map((segment) => (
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
                    depthTest={ANATOMY_DEPTH_TEST}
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
          {[...geometry.vesselSegments, ...geometry.limbPaths.filter((segment) => segment.kind === "vessel")].map((segment) => (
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
                    depthTest={ANATOMY_DEPTH_TEST}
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
          {geometry.limbPaths.filter((segment) => segment.kind === "nerve").map((segment) => (
            <AnatomySegment
              key={`surface-${segment.name}`}
              {...segment}
              renderOrder={ANATOMY_RENDER_ORDER.surface}
              radius={getLimbSurfaceRadius(segment.bone.name)}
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
