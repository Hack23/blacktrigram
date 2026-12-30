/**
 * Tests for AnatomyOverlay3D component
 */

import { render } from "@testing-library/react";
import { Canvas } from "@react-three/fiber";
import { describe, expect, it } from "vitest";
import { Suspense } from "react";
import * as THREE from "three";
import { AnatomyOverlay3D, buildLiveAnatomyGeometry } from "./AnatomyOverlay3D";
import type { AnatomyLayer } from "./anatomyLayers";

// Helper to render Three.js components
function render3D(component: React.ReactElement) {
  return render(
    <Canvas>
      <Suspense fallback={null}>
        {component}
      </Suspense>
    </Canvas>
  );
}

describe("AnatomyOverlay3D", () => {
  const testPosition: [number, number, number] = [5, 0, 0];

  it("should render without crashing", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={[]}
        opacity={0.7}
      />
    );

    expect(container.querySelector("canvas")).toBeInTheDocument();
  });

  it("should render with skeleton layer", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={["skeleton"]}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with nerves layer", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={["nerves"]}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with vascular layer", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={["vascular"]}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with surface layer", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={["surface"]}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with multiple layers", () => {
    const layers: AnatomyLayer[] = ["skeleton", "nerves", "vascular", "surface"];
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={layers}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with different opacity values", () => {
    [0.3, 0.5, 0.7, 1.0].forEach((opacity) => {
      const { container } = render3D(
        <AnatomyOverlay3D
          position={testPosition}
          visibleLayers={["skeleton"]}
          opacity={opacity}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  it("should render at different positions", () => {
    const positions: [number, number, number][] = [
      [0, 0, 0],
      [5, 0, 0],
      [10, 2, 5],
    ];

    positions.forEach((pos) => {
      const { container } = render3D(
        <AnatomyOverlay3D
          position={pos}
          visibleLayers={["skeleton"]}
          opacity={0.7}
        />
      );

      expect(container).toBeTruthy();
    });
  });

  it("should render for mobile with all layers", () => {
    const layers: AnatomyLayer[] = ["skeleton", "nerves", "vascular", "surface"];
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={layers}
        opacity={0.6}
        isMobile={true}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with empty layer list", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={[]}
        opacity={0.7}
      />
    );

    expect(container).toBeTruthy();
  });

  it("should render with test ID", () => {
    const { container } = render3D(
      <AnatomyOverlay3D
        position={testPosition}
        visibleLayers={["skeleton"]}
        opacity={0.7}
      />
    );

    expect(container.querySelector("canvas")).toBeInTheDocument();
  });
});

/**
 * Pure geometry-builder tests: the overlay's radii/volumes/kinds policy is
 * verifiable from the bind hierarchy alone, without rendering WebGL.
 */
function buildFakeSkeleton(): THREE.Skeleton {
  const all: THREE.Bone[] = [];
  const bone = (
    name: string,
    parent: THREE.Bone | null,
    x: number,
    y: number,
    z: number,
  ): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent?.add(b);
    all.push(b);
    return b;
  };

  const pelvis = bone("pelvis", null, 0, 1, 0);
  const spineLower = bone("spine_lower", pelvis, 0, 0.12, 0);
  const spineMiddle = bone("spine_middle", spineLower, 0, 0.11, 0);
  const spineUpper = bone("spine_upper", spineMiddle, 0, 0.12, 0);
  const neck = bone("neck", spineUpper, 0, 0.14, 0);
  bone("head", neck, 0, 0.08, 0);

  for (const [suffix, sign] of [["L", -1], ["R", 1]] as const) {
    const shoulder = bone(`shoulder_${suffix}`, spineUpper, sign * 0.07, 0.06, 0);
    const upperArm = bone(`upper_arm_${suffix}`, shoulder, sign * 0.09, 0, 0);
    const elbow = bone(`elbow_${suffix}`, upperArm, sign * 0.26, 0, 0);
    const forearm = bone(`forearm_${suffix}`, elbow, sign * 0.06, 0, 0);
    const wrist = bone(`wrist_${suffix}`, forearm, sign * 0.24, 0, 0);
    const hand = bone(`hand_${suffix}`, wrist, sign * 0.06, 0, 0);
    // Costume finger bones are not anatomical rig bones and must be ignored.
    bone(`index_${suffix}`, hand, sign * 0.055, 0, 0);

    const hip = bone(`hip_${suffix}`, pelvis, sign * 0.1, -0.04, 0);
    const thigh = bone(`thigh_${suffix}`, hip, 0, -0.06, 0);
    const knee = bone(`knee_${suffix}`, thigh, 0, -0.4, 0);
    const shin = bone(`shin_${suffix}`, knee, 0, -0.05, 0);
    bone(`foot_${suffix}`, shin, 0, -0.38, 0);
  }

  return new THREE.Skeleton(all);
}

describe("buildLiveAnatomyGeometry", () => {
  const geometry = buildLiveAnatomyGeometry(buildFakeSkeleton());
  const segment = (name: string) =>
    geometry.skeletalSegments.find((item) => item.name === name);

  it("tapers bone segments instead of one uniform stick radius", () => {
    const thigh = segment("anatomy-bone-hip_L-thigh_L");
    const shin = segment("anatomy-bone-knee_L-shin_L");
    expect(thigh?.radius).toBeGreaterThan(shin?.radius ?? 0);
    // Limb long-bone segments taper parent→child; the clavicle→humeral-head
    // segment intentionally flares into the shoulder joint instead.
    for (const name of [
      "anatomy-bone-hip_L-thigh_L",
      "anatomy-bone-thigh_L-knee_L",
      "anatomy-bone-knee_L-shin_L",
      "anatomy-bone-upper_arm_L-elbow_L",
      "anatomy-bone-forearm_L-wrist_L",
    ]) {
      const item = segment(name);
      expect(item, name).toBeDefined();
      expect(item?.endRadius, name).toBeLessThan(item?.radius ?? 0);
    }
  });

  it("scales joint spheres by joint and ignores costume finger bones", () => {
    const byBone = new Map(
      geometry.joints.map((joint) => [joint.bone.name, joint.radius]),
    );
    expect(byBone.get("hip_L")).toBeGreaterThan(byBone.get("wrist_L") ?? 0);
    expect(byBone.has("index_L")).toBe(false);
    expect(
      geometry.skeletalSegments.some((item) => item.name?.includes("index")),
    ).toBe(false);
  });

  it("adds skull, ribcage and pelvis volumes to the skeleton layer", () => {
    const names = geometry.skeletonVolumes.map((volume) => volume.name);
    expect(names).toContain("anatomy-skull");
    expect(names).toContain("anatomy-ribcage");
    expect(names).toContain("anatomy-pelvis-volume");
    const skull = geometry.skeletonVolumes.find(
      (volume) => volume.name === "anatomy-skull",
    );
    expect(skull?.bone.name).toBe("head");
  });

  it("tags limb paths by kind so layers never filter by color or radius", () => {
    const limbBones = new Set(geometry.limbPaths.map((path) => path.bone.name));
    expect(limbBones).toEqual(
      new Set([
        "upper_arm_L", "upper_arm_R", "forearm_L", "forearm_R",
        "thigh_L", "thigh_R", "shin_L", "shin_R",
      ]),
    );
    expect(
      geometry.limbPaths.filter((path) => path.kind === "nerve"),
    ).toHaveLength(limbBones.size);
    expect(
      geometry.limbPaths.filter((path) => path.kind === "vessel"),
    ).toHaveLength(limbBones.size);
  });
});
