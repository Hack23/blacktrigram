/**
 * Tests for the shared sceneDisposal helpers extracted from
 * DefeatAnimation3D/VictoryAnimation3D (which previously carried three
 * duplicated copies of the disposal walk).
 *
 * @module screens/endscreen/components/sceneDisposal.test
 * @category Tests
 * @korean 장면정리도우미테스트
 */

import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { disposeChildObjects, disposeObject3D } from "./sceneDisposal";

function makeMesh(material?: THREE.Material | THREE.Material[]) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.Mesh(
    geometry,
    material ?? new THREE.MeshBasicMaterial(),
  );
  return { mesh, geometry };
}

function makePoints() {
  const geometry = new THREE.BufferGeometry();
  const material = new THREE.PointsMaterial();
  const points = new THREE.Points(geometry, material);
  return { points, geometry, material };
}

describe("disposeObject3D", () => {
  it("disposes mesh geometry and material", () => {
    const { mesh, geometry } = makeMesh();
    const geoSpy = vi.spyOn(geometry, "dispose");
    const matSpy = vi.spyOn(mesh.material as THREE.Material, "dispose");
    disposeObject3D(mesh);
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });

  it("disposes points geometry and material", () => {
    const { points, geometry, material } = makePoints();
    const geoSpy = vi.spyOn(geometry, "dispose");
    const matSpy = vi.spyOn(material, "dispose");
    disposeObject3D(points);
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });

  it("disposes every material in a multi-material array", () => {
    const m1 = new THREE.MeshBasicMaterial();
    const m2 = new THREE.MeshBasicMaterial();
    const { mesh } = makeMesh([m1, m2]);
    const spy1 = vi.spyOn(m1, "dispose");
    const spy2 = vi.spyOn(m2, "dispose");
    disposeObject3D(mesh);
    expect(spy1).toHaveBeenCalledTimes(1);
    expect(spy2).toHaveBeenCalledTimes(1);
  });

  it("ignores groups, lights, and non-objects", () => {
    expect(() => disposeObject3D(new THREE.Group())).not.toThrow();
    expect(() => disposeObject3D(new THREE.PointLight())).not.toThrow();
    expect(() => disposeObject3D(null)).not.toThrow();
    expect(() => disposeObject3D(undefined)).not.toThrow();
    expect(() => disposeObject3D({ children: [] })).not.toThrow();
  });

  it("tolerates a mesh whose material was cleared", () => {
    const { mesh } = makeMesh();
    (mesh as { material: unknown }).material = undefined;
    expect(() => disposeObject3D(mesh)).not.toThrow();
  });
});

describe("disposeChildObjects", () => {
  it("disposes mesh and points children, skipping groups", () => {
    const a = makeMesh();
    const b = makePoints();
    const group = new THREE.Group();
    const geoA = vi.spyOn(a.geometry, "dispose");
    const geoB = vi.spyOn(b.geometry, "dispose");
    disposeChildObjects([a.mesh, group, b.points]);
    expect(geoA).toHaveBeenCalledTimes(1);
    expect(geoB).toHaveBeenCalledTimes(1);
  });

  it("skips excluded children (already disposed via their parent)", () => {
    const excluded = makeMesh();
    const included = makeMesh();
    const geoExcluded = vi.spyOn(excluded.geometry, "dispose");
    const geoIncluded = vi.spyOn(included.geometry, "dispose");
    disposeChildObjects([excluded.mesh, included.mesh], [excluded.mesh]);
    expect(geoExcluded).not.toHaveBeenCalled();
    expect(geoIncluded).toHaveBeenCalledTimes(1);
  });

  it("tolerates undefined and non-array children", () => {
    expect(() => disposeChildObjects(undefined)).not.toThrow();
    expect(() =>
      disposeChildObjects("nope" as unknown as unknown[]),
    ).not.toThrow();
    expect(() => disposeChildObjects([], [])).not.toThrow();
  });
});
