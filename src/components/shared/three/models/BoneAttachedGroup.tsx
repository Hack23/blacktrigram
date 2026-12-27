/**
 * BoneAttachedGroup - attach React Three Fiber content to a live fighter bone.
 *
 * Normal fighter costumes own a `THREE.Skeleton`. Rendering through a portal
 * into that skeleton's bone lets Three.js compose the complete animated
 * hierarchy (including root motion, grounding, facing and scale) without a
 * second hand-written world-transform calculation.
 *
 * The custom animation rig is still useful for skeleton-debug mode, where no
 * costume skeleton exists. In that case the group follows the same canonical
 * attachment through `getLiveVitalPointPosition`.
 *
 * @module components/shared/three/models/BoneAttachedGroup
 */

import { createPortal, useFrame } from "@react-three/fiber";
import React, { useRef } from "react";
import * as THREE from "three";
import {
  getLiveVitalPointPosition,
  type VitalPointAttachment,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import type { SkeletalRig } from "../../../../types/skeletal";

export interface BonePortalGroupProps {
  readonly bone: THREE.Bone;
  readonly position?: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly scale?: readonly [number, number, number] | number;
  readonly name?: string;
  readonly children: React.ReactNode;
}

/** Render content as a direct Three.js child of an existing bone. */
export const BonePortalGroup: React.FC<BonePortalGroupProps> = ({
  bone,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  name,
  children,
}) =>
  createPortal(
    <group name={name} position={position} rotation={rotation} scale={scale}>
      {children}
    </group>,
    bone,
  );

export interface BoneAttachedGroupProps {
  readonly attachment: VitalPointAttachment;
  /** Actual skeleton used by the rendered costume, when available. */
  readonly skeleton?: THREE.Skeleton | null;
  /** Custom animation rig fallback for skeleton-debug rendering. */
  readonly rig?: SkeletalRig | null;
  /** Bind-pose fallback when no live rig is available. */
  readonly fallbackPosition?: readonly [number, number, number];
  readonly name?: string;
  readonly children: React.ReactNode;
}

/**
 * A group whose position is in the anchor bone's local bind space.
 *
 * Keeping this as a shared primitive prevents the two marker implementations
 * from drifting into different attachment behavior.
 */
export const BoneAttachedGroup: React.FC<BoneAttachedGroupProps> = ({
  attachment,
  skeleton,
  rig,
  fallbackPosition,
  name,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const livePosition = useRef(new THREE.Vector3());
  const bone = skeleton?.getBoneByName(attachment.bone) ?? null;

  useFrame(() => {
    // A portalled group needs no frame work: Three.js updates its bone and all
    // ancestors automatically. Only the custom-rig debug fallback needs this.
    if (bone || !rig || !groupRef.current) return;
    const live = getLiveVitalPointPosition(
      attachment,
      rig,
      livePosition.current,
    );
    groupRef.current.position.copy(live);
  });

  const group = (
    <group
      ref={groupRef}
      name={name}
      position={bone ? attachment.offsetLocal : (fallbackPosition ?? attachment.desired)}
    >
      {children}
    </group>
  );

  return bone ? createPortal(group, bone) : group;
};

export default BoneAttachedGroup;
