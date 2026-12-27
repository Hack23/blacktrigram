/**
 * SkeletalRigContext - exposes a fighter's live skeletal rig to overlays
 * rendered inside SkeletalPlayer3D.
 *
 * SkeletalPlayer3D provides this context around its `children`, which are
 * mounted inside the fighter's transformed root group alongside the costume.
 * Bone-attached overlays (vital point markers) consume it to place
 * themselves at `anchorBoneWorldMatrix × offsetLocal` every frame, so they
 * follow the rendered pose (crouch, kick, turn) instead of hovering at a
 * static standing-pose offset.
 *
 * `physicalAttributes` is the exact build the rig was created with, so
 * attachments computed from it stay consistent with the rendered body.
 * Outside a SkeletalPlayer3D the context is null and overlays fall back to
 * their static bind-pose positions.
 *
 * @module components/shared/three/models/SkeletalRigContext
 * @korean 골격컨텍스트
 */

import { createContext, useContext } from "react";
import type * as THREE from "three";
import type { PhysicalAttributes, PlayerArchetype } from "../../../../types/common";
import type { SkeletalRig } from "../../../../types/skeletal";

export interface SkeletalRigContextValue {
  /** Live rig whose bone transforms the active animation writes each frame. */
  readonly rig: SkeletalRig;
  /** Physical attributes the rig was scaled with. */
  readonly physicalAttributes: PhysicalAttributes;
  /** Actual costume skeleton; preferred over the custom animation rig. */
  readonly skeleton?: THREE.Skeleton | null;
  /** Archetype used to resolve the rendered costume's proportions. */
  readonly archetype?: PlayerArchetype;
}

export const SkeletalRigContext =
  createContext<SkeletalRigContextValue | null>(null);

/**
 * Read the enclosing fighter's rig, or null when rendered outside a
 * SkeletalPlayer3D (static bind-pose fallback).
 */
export function useSkeletalRigContext(): SkeletalRigContextValue | null {
  return useContext(SkeletalRigContext);
}
