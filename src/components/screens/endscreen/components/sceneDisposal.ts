/**
 * Shared Three.js disposal helpers for end-screen animations.
 *
 * DefeatAnimation3D and VictoryAnimation3D previously carried three
 * near-identical copies of the "walk children and dispose geometry +
 * material" cleanup. Extracting it here keeps the disposal semantics in
 * one place (and makes them unit-testable with real THREE objects,
 * which the DOM-based R3F harness cannot provide).
 *
 * @module screens/endscreen/components/sceneDisposal
 * @category Utilities
 * @korean 장면정리도우미
 */

import * as THREE from "three";

/**
 * Dispose the geometry and material(s) of a single scene object.
 * Only meshes and points own disposable GPU resources for our purposes;
 * groups/lights and non-object children are ignored. Material arrays
 * (multi-material meshes) are disposed element-wise.
 */
export function disposeObject3D(object: unknown): void {
  if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.Points)) {
    return;
  }
  object.geometry?.dispose();
  const material = object.material as THREE.Material | THREE.Material[] | undefined;
  if (Array.isArray(material)) {
    material.forEach((m) => m?.dispose());
  } else {
    material?.dispose();
  }
}

/**
 * Dispose every mesh/points child in `children`, skipping any object in
 * `exclude` (typically subtrees already disposed via their own parent).
 * Non-array children (unmounted/DOM-renderer refs) are tolerated.
 */
export function disposeChildObjects(
  children: readonly unknown[] | undefined,
  exclude?: readonly unknown[],
): void {
  if (!children || !Array.isArray(children)) return;
  const excluded = exclude ? new Set(exclude) : null;
  children.forEach((child) => {
    if (excluded?.has(child)) return;
    disposeObject3D(child);
  });
}
