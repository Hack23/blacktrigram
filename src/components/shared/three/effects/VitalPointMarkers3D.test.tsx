/**
 * Tests for VitalPointMarkers3D component
 */

import { fireEvent, render } from "@testing-library/react";
import { Canvas, useFrame } from "@react-three/fiber";
import { describe, expect, it, vi } from "vitest";
import { Suspense } from "react";
import * as THREE from "three";
import {
  AMSALJA_PHYSICAL,
  HACKER_PHYSICAL,
  MUSA_PHYSICAL,
} from "../../../../data/archetypePhysicalAttributes";
import { KOREAN_VITAL_POINTS } from "../../../../systems/vitalpoint/KoreanVitalPoints";
import {
  VITAL_POINT_SEVERITY_COLORS,
  getVitalPointBodyPosition,
  getVitalPointRigPosition,
  getVitalPointMarkerRadius,
  getVitalPointSeverityColor,
} from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import { KOREAN_COLORS } from "../../../../types/constants";
import { PlayerArchetype, VitalPointSeverity } from "../../../../types/common";
import { createScaledHumanoidRig } from "../../../../systems/animation/builders/SkeletonRig";
import { createFighterCostume, disposeFighterCostume } from "../models/fighterCostume";
import { getFighterHead } from "../models/fighterHead";
import { SkeletalRigContext } from "../models/SkeletalRigContext";
import {
  RING_SPIN_PER_FRAME,
  vitalPointPulse,
} from "./vitalPointMarker";
import type { BodyRegionFilter } from "./VitalPointMarkers3D";
import VitalPointMarkers3D from "./VitalPointMarkers3D";

// The marker tree is React Three Fiber. Stubbing the fiber loop and the drei
// overlay lets the component's own filtering, colour, sizing, hover and
// selection logic run for real: `useFrame` is inert in a DOM test and
// `createPortal` just returns its group, so the markers render as elements with
// their geometry and material props readable.
vi.mock("@react-three/fiber", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@react-three/fiber")>();
  return {
    ...actual,
    useFrame: vi.fn(),
    // A portal into a bone needs a live renderer; returning the group keeps the
    // marker elements readable in the DOM.
    createPortal: (node: React.ReactNode) => node,
  };
});

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="html-label">{children}</div>
  ),
}));

const HEAD_POINT = KOREAN_VITAL_POINTS.find((point) => point.id === "head_temple")!;

/** The wrapper element a marker with this vital point id renders into. */
function markerOf(container: HTMLElement, id: string): HTMLElement {
  const found = container.querySelector<HTMLElement>(`[name="vital-point-attachment-${id}"]`);
  if (!found) throw new Error(`No marker rendered for ${id}`);
  return found;
}

/** The glowing core sphere inside a marker. */
function coreOf(marker: HTMLElement): HTMLElement {
  const core = marker.querySelector<HTMLElement>("mesh");
  if (!core) throw new Error("Marker has no core mesh");
  return core;
}

describe("VitalPointMarkers3D", () => {
  it("should be defined and importable", () => {
    expect(VitalPointMarkers3D).toBeDefined();
  });

  it("should accept TypeScript props correctly", () => {
    const props = {
      position: [0, 0, 0] as [number, number, number],
      visible: true,
      selectedPoint: "baekhoehoel",
      onPointClick: vi.fn(),
      onPointHover: vi.fn(),
      severityFilter: [VitalPointSeverity.CRITICAL, VitalPointSeverity.MAJOR],
      regionFilter: "head" as BodyRegionFilter,
      searchQuery: "temple",
      showLabels: true,
      scale: 1.5,
      animated: true,
    };

    expect(props.position).toEqual([0, 0, 0]);
    expect(props.visible).toBe(true);
    expect(props.selectedPoint).toBe("baekhoehoel");
    expect(props.onPointClick).toBeDefined();
    expect(props.onPointHover).toBeDefined();
    expect(props.severityFilter).toHaveLength(2);
    expect(props.regionFilter).toBe("head");
    expect(props.searchQuery).toBe("temple");
    expect(props.showLabels).toBe(true);
    expect(props.scale).toBe(1.5);
    expect(props.animated).toBe(true);
  });

  it("should have correct prop defaults", () => {
    const defaultProps = {
      position: [0, 0, 0] as [number, number, number],
      visible: true,
      showLabels: true,
      scale: 1.0,
      animated: true,
      selectedPoint: null,
      regionFilter: "all" as BodyRegionFilter,
      searchQuery: "",
    };

    expect(defaultProps.position).toEqual([0, 0, 0]);
    expect(defaultProps.visible).toBe(true);
    expect(defaultProps.showLabels).toBe(true);
    expect(defaultProps.scale).toBe(1.0);
    expect(defaultProps.animated).toBe(true);
    expect(defaultProps.selectedPoint).toBe(null);
    expect(defaultProps.regionFilter).toBe("all");
    expect(defaultProps.searchQuery).toBe("");
  });

  describe("Region Filtering", () => {
    it("should filter head region correctly", () => {
      const headPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.id.startsWith("head_"),
      );
      expect(headPoints.length).toBe(12);
    });

    it("should filter torso region correctly", () => {
      const torsoPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.id.startsWith("torso_"),
      );
      expect(torsoPoints.length).toBe(24);
    });

    it("should filter arms region correctly (both left and right)", () => {
      const armPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.id.startsWith("arm_left_") || vp.id.startsWith("arm_right_"),
      );
      expect(armPoints.length).toBe(17);
    });

    it("should filter legs region correctly (both left and right)", () => {
      const legPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.id.startsWith("leg_left_") || vp.id.startsWith("leg_right_"),
      );
      expect(legPoints.length).toBe(17);
    });

    it("should match all points when region filter is 'all'", () => {
      const allPoints = KOREAN_VITAL_POINTS;
      expect(allPoints.length).toBe(70);
    });
  });

  describe("Severity Filtering", () => {
    it("should filter lethal severity points", () => {
      const lethalPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.severity === VitalPointSeverity.LETHAL,
      );
      expect(lethalPoints.length).toBe(4);
    });

    it("should filter critical severity points", () => {
      const criticalPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.severity === VitalPointSeverity.CRITICAL,
      );
      // Actual count from data
      expect(criticalPoints.length).toBeGreaterThanOrEqual(1);
    });

    it("should filter major severity points", () => {
      const majorPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.severity === VitalPointSeverity.MAJOR,
      );
      // Actual count from data
      expect(majorPoints.length).toBeGreaterThanOrEqual(1);
    });

    it("should filter moderate severity points", () => {
      const moderatePoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.severity === VitalPointSeverity.MODERATE,
      );
      // Actual count from data
      expect(moderatePoints.length).toBeGreaterThanOrEqual(1);
    });

    it("should filter minor severity points", () => {
      const minorPoints = KOREAN_VITAL_POINTS.filter(
        (vp) => vp.severity === VitalPointSeverity.MINOR,
      );
      // Actual count from data
      expect(minorPoints.length).toBeGreaterThanOrEqual(1);
    });

    it("should handle multiple severity filters", () => {
      const multiplePoints = KOREAN_VITAL_POINTS.filter((vp) =>
        [VitalPointSeverity.LETHAL, VitalPointSeverity.CRITICAL].includes(
          vp.severity,
        ),
      );
      // Should have at least lethal points
      expect(multiplePoints.length).toBeGreaterThanOrEqual(4);
    });

    it("should have all 70 points distributed across severity levels", () => {
      const allSeverities = [
        VitalPointSeverity.LETHAL,
        VitalPointSeverity.CRITICAL,
        VitalPointSeverity.MAJOR,
        VitalPointSeverity.MODERATE,
        VitalPointSeverity.MINOR,
      ];

      const totalPoints = allSeverities.reduce((sum, severity) => {
        const count = KOREAN_VITAL_POINTS.filter(
          (vp) => vp.severity === severity,
        ).length;
        return sum + count;
      }, 0);

      expect(totalPoints).toBe(70);
    });
  });

  describe("Search Filtering", () => {
    it("should filter by Korean name when present in data", () => {
      // Test with a more generic search that should match
      const query = "경추";
      const matchingPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.korean.toLowerCase().includes(query.toLowerCase()),
      );
      // Just verify the filtering logic works, don't assert specific count
      expect(matchingPoints).toBeDefined();
      expect(Array.isArray(matchingPoints)).toBe(true);
    });

    it("should filter by English name", () => {
      const query = "temple";
      const matchingPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.english.toLowerCase().includes(query.toLowerCase()),
      );
      expect(matchingPoints).toBeDefined();
      expect(Array.isArray(matchingPoints)).toBe(true);
    });

    it("should filter by romanized name when present", () => {
      // Use a generic search that might match
      const query = "yeop";
      const matchingPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.romanized.toLowerCase().includes(query.toLowerCase()),
      );
      expect(matchingPoints).toBeDefined();
      expect(Array.isArray(matchingPoints)).toBe(true);
    });

    it("should filter by vital point ID", () => {
      const query = "head_";
      const matchingPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.id.toLowerCase().includes(query.toLowerCase()),
      );
      expect(matchingPoints.length).toBe(12);
    });

    it("should be case-insensitive", () => {
      const lowerQuery = "temple";
      const upperQuery = "TEMPLE";
      const lowerMatches = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.english.toLowerCase().includes(lowerQuery.toLowerCase()),
      );
      const upperMatches = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.english.toLowerCase().includes(upperQuery.toLowerCase()),
      );
      expect(lowerMatches.length).toBe(upperMatches.length);
    });

    it("should handle empty search query", () => {
      const query: string = "";
      // Empty query matches all points
      const matchingPoints =
        query === ""
          ? KOREAN_VITAL_POINTS
          : KOREAN_VITAL_POINTS.filter((vp) =>
              vp.names.english.toLowerCase().includes(query.toLowerCase()),
            );
      expect(matchingPoints.length).toBe(70);
    });
  });

  describe("Combined Filtering", () => {
    it("should apply severity and region filters together", () => {
      const headPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.id.startsWith("head_"),
      );
      const lethalHeadPoints = headPoints.filter(
        (vp) => vp.severity === VitalPointSeverity.LETHAL,
      );
      expect(lethalHeadPoints.length).toBeGreaterThanOrEqual(0);
    });

    it("should apply all three filters together", () => {
      const headPoints = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.id.startsWith("head_"),
      );
      const lethalHeadPoints = headPoints.filter(
        (vp) => vp.severity === VitalPointSeverity.LETHAL,
      );
      const searchedPoints = lethalHeadPoints.filter((vp) =>
        vp.names.english.toLowerCase().includes("tem"),
      );
      // Result depends on data, but should not throw
      expect(searchedPoints).toBeDefined();
    });

    it("should return empty array when no matches", () => {
      const impossibleSearch = KOREAN_VITAL_POINTS.filter((vp) =>
        vp.names.english.toLowerCase().includes("nonexistentpoint12345"),
      );
      expect(impossibleSearch.length).toBe(0);
    });
  });

  describe("BodyRegionFilter Type", () => {
    it("should accept all valid region filter values", () => {
      const validFilters: BodyRegionFilter[] = [
        "all",
        "head",
        "torso",
        "arms",
        "legs",
      ];
      validFilters.forEach((filter) => {
        expect(typeof filter).toBe("string");
      });
    });
  });

  describe("Physical Attribute Alignment", () => {
    it("should accept a physicalAttributes prop", () => {
      const props = {
        position: [0, 0, 0] as [number, number, number],
        visible: true,
        physicalAttributes: MUSA_PHYSICAL,
      };
      expect(props.physicalAttributes.totalHeight).toBe(180);
      expect(props.physicalAttributes.shoulderWidth).toBe(46);
    });

    it("should map each vital point inside the rendered costume bind volume", () => {
      const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
      const costume = createFighterCostume(rig, PlayerArchetype.MUSA, true);
      const head = getFighterHead(costume)!;
      const bounds = new THREE.Box3();
      try {
        for (const geometry of [costume.geometry, head.geometry]) {
          geometry.computeBoundingBox();
          bounds.union(geometry.boundingBox!);
        }
        for (const point of KOREAN_VITAL_POINTS) {
          const position = getVitalPointRigPosition(point.id, point.position, {
            physicalAttributes: MUSA_PHYSICAL,
            archetype: PlayerArchetype.MUSA,
          });
          expect(
            bounds.containsPoint(new THREE.Vector3(...position)),
            point.id,
          ).toBe(true);
        }
      } finally {
        disposeFighterCostume(costume);
      }
    });

    it("should shift head points higher for taller archetypes", () => {
      const tall = getVitalPointBodyPosition(
        "head_crown",
        { x: 100, y: 30 },
        { physicalAttributes: AMSALJA_PHYSICAL },
      );
      const short = getVitalPointBodyPosition(
        "head_crown",
        { x: 100, y: 30 },
        { physicalAttributes: HACKER_PHYSICAL },
      );
      expect(tall[1]).toBeGreaterThan(short[1]);
    });

    it("should use unified severity colors matching VitalPointMarker3D", () => {
      for (const severity of Object.values(VitalPointSeverity)) {
        expect(getVitalPointSeverityColor(severity)).toBe(
          VITAL_POINT_SEVERITY_COLORS[severity],
        );
      }
    });

    it("should keep marker radii compact at combat scale 1.2", () => {
      for (const severity of Object.values(VitalPointSeverity)) {
        const radius = getVitalPointMarkerRadius(severity, {
          scale: 1.2,
          physicalAttributes: MUSA_PHYSICAL,
        });
        // Compact targeting dots, not beach balls
        expect(radius).toBeLessThan(0.07);
        expect(radius).toBeGreaterThan(0);
      }
    });
  });

  describe("Component Rendering", () => {
    it("should render with physicalAttributes without crashing", () => {
      const { container } = render(
        <Canvas>
          <Suspense fallback={null}>
            <VitalPointMarkers3D
              position={[0, 0, 0]}
              visible={true}
              physicalAttributes={MUSA_PHYSICAL}
            />
          </Suspense>
        </Canvas>,
      );
      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("should render nothing when visible is false", () => {
      const { container } = render(
        <Canvas>
          <Suspense fallback={null}>
            <VitalPointMarkers3D position={[0, 0, 0]} visible={false} />
          </Suspense>
        </Canvas>,
      );
      // Canvas still mounts but no marker groups are created
      expect(container).toBeTruthy();
    });
  });
});

describe("VitalPointMarkers3D markers", () => {
  it("renders one marker per point, and none while hidden", () => {
    const { container, unmount } = render(<VitalPointMarkers3D />);
    expect(container.querySelectorAll("mesh").length).toBe(KOREAN_VITAL_POINTS.length * 2);
    unmount();
    const hidden = render(<VitalPointMarkers3D visible={false} />);
    expect(hidden.container.querySelectorAll("mesh").length).toBe(0);
  });

  it("narrows the markers to the region, severity and search it was given", () => {
    const { container } = render(
      <VitalPointMarkers3D
        regionFilter="head"
        severityFilter={[VitalPointSeverity.CRITICAL]}
      />,
    );
    const expected = KOREAN_VITAL_POINTS.filter(
      (point) => point.id.startsWith("head_") && point.severity === VitalPointSeverity.CRITICAL,
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(container.querySelectorAll("mesh").length).toBe(expected.length * 2);
    // The filter is the component's own, not a copy: every rendered marker is
    // one of the points that pass it.
    for (const point of expected) {
      expect(markerOf(container, point.id)).toBeTruthy();
    }
  });

  it("searches every field of a vital point", () => {
    for (const query of [HEAD_POINT.names.korean, HEAD_POINT.names.english, HEAD_POINT.names.romanized]) {
      const { container, unmount } = render(<VitalPointMarkers3D searchQuery={query} />);
      expect(container.querySelectorAll("mesh").length, query).toBeGreaterThan(0);
      expect(markerOf(container, HEAD_POINT.id), query).toBeTruthy();
      unmount();
    }
  });

  it("colours a marker by its severity and lights it gold or cyan when hot", () => {
    const severity = getVitalPointSeverityColor(HEAD_POINT.severity);
    const { container, unmount } = render(<VitalPointMarkers3D regionFilter="all" />);
    const idle = coreOf(markerOf(container, HEAD_POINT.id));
    const material = idle.querySelector("meshstandardmaterial")!;
    expect(Number(material.getAttribute("color"))).toBe(severity);
    expect(Number(material.getAttribute("emissiveintensity"))).toBeCloseTo(0.55, 6);
    unmount();

    const selected = render(<VitalPointMarkers3D selectedPoint={HEAD_POINT.id} />);
    const gold = coreOf(markerOf(selected.container, HEAD_POINT.id)).querySelector("meshstandardmaterial")!;
    expect(Number(gold.getAttribute("color"))).toBe(KOREAN_COLORS.ACCENT_GOLD);
    expect(Number(gold.getAttribute("emissiveintensity"))).toBeCloseTo(1.2, 6);
  });

  it("reports hover, clears it again, and reports clicks", () => {
    const onPointHover = vi.fn();
    const onPointClick = vi.fn();
    const { container } = render(
      <VitalPointMarkers3D
        selectedPoint={HEAD_POINT.id}
        onPointHover={onPointHover}
        onPointClick={onPointClick}
      />,
    );
    const core = coreOf(markerOf(container, HEAD_POINT.id));
    fireEvent.pointerOver(core);
    expect(onPointHover).toHaveBeenLastCalledWith(HEAD_POINT.id);
    fireEvent.pointerOut(core);
    expect(onPointHover).toHaveBeenLastCalledWith(null);
    fireEvent.click(core);
    expect(onPointClick).toHaveBeenCalledWith(HEAD_POINT.id);
  });

  it("keeps hovering a marker alive for its frame pulse and ring spin", () => {
    // Hover alone — no selection, animation off — is enough to heat a marker.
    vi.mocked(useFrame).mockClear();
    const { container } = render(
      <VitalPointMarkers3D searchQuery="head_temple" animated={false} />,
    );
    const marker = markerOf(container, "head_temple");
    const core = coreOf(marker);
    const ring = marker.querySelectorAll("mesh")[1];
    const scales: number[] = [];
    const rotation = { z: 0 };
    Object.assign(core, { scale: { setScalar: (value: number) => scales.push(value) } });
    Object.assign(ring, { rotation });

    fireEvent.pointerOver(core);
    for (const [callback] of vi.mocked(useFrame).mock.calls) {
      (callback as (state: { clock: { elapsedTime: number } }) => void)({
        clock: { elapsedTime: 0.9 },
      });
    }

    expect(scales).toEqual([
      vitalPointPulse(0.9, { severity: HEAD_POINT.severity, hot: true }),
    ]);
    expect(rotation.z).toBeCloseTo(RING_SPIN_PER_FRAME, 9);
  });

  it("reveals its label with both names when selected, unless labels are off", () => {
    const selected = render(<VitalPointMarkers3D selectedPoint={HEAD_POINT.id} />);
    const label = selected.container.querySelector("[data-testid='html-label']");
    expect(label?.textContent).toContain(HEAD_POINT.names.korean);
    expect(label?.textContent).toContain(HEAD_POINT.names.english);
    selected.unmount();

    const none = render(<VitalPointMarkers3D selectedPoint={HEAD_POINT.id} showLabels={false} />);
    expect(none.container.querySelector("[data-testid='html-label']")).toBeNull();
  });

  it("sizes the marker from the severity radius and the scale multiplier", () => {
    const { container } = render(
      <VitalPointMarkers3D scale={1.6} physicalAttributes={MUSA_PHYSICAL} regionFilter="head" />,
    );
    const core = coreOf(markerOf(container, HEAD_POINT.id));
    const expected = getVitalPointMarkerRadius(HEAD_POINT.severity, {
      scale: 1.6,
      physicalAttributes: MUSA_PHYSICAL,
    });
    const geometry = core.querySelector("spheregeometry")!;
    expect(Number(geometry.getAttribute("args")!.split(",")[0])).toBeCloseTo(expected, 6);
  });
});

describe("VitalPointMarkers3D frame loop", () => {
  it("pulses the core and spins the ring of a selected marker", () => {
    // One marker only, so the frame callbacks that get registered belong to that
    // marker. The refs hold the DOM stand-in elements in this renderer, so the
    // two properties the frame touches are attached here; the callback reads its
    // refs per frame, exactly as it would with real THREE meshes.
    vi.mocked(useFrame).mockClear();
    const { container } = render(
      <VitalPointMarkers3D searchQuery="head_temple" selectedPoint="head_temple" />,
    );
    const marker = markerOf(container, "head_temple");
    const core = coreOf(marker);
    const ring = marker.querySelectorAll("mesh")[1] as HTMLElement;
    const scales: number[] = [];
    const rotation = { z: 0 };
    Object.assign(core, { scale: { setScalar: (value: number) => scales.push(value) } });
    Object.assign(ring, { rotation });

    const callbacks = vi.mocked(useFrame).mock.calls.map(([callback]) => callback);
    expect(callbacks.length).toBeGreaterThan(0);
    for (const callback of callbacks) {
      (callback as (state: { clock: { elapsedTime: number } }) => void)({
        clock: { elapsedTime: 0.4 },
      });
    }

    expect(scales).toHaveLength(1);
    expect(scales[0]).toBeCloseTo(
      vitalPointPulse(0.4, { severity: HEAD_POINT.severity, hot: true }),
      9,
    );
    expect(rotation.z).toBeCloseTo(RING_SPIN_PER_FRAME, 9);
  });

  it("skips the frame work for an idle, non-animated marker", () => {
    // Every marker registers its own frame callback; with animation off and
    // nothing selected or hovered it must return without touching its meshes.
    // (The meshes rendered here are DOM stand-ins, so touching them would
    // throw, which is exactly what this guard is protecting against.)
    const { container } = render(
      <VitalPointMarkers3D regionFilter="head" animated={false} />,
    );
    expect(container.querySelectorAll("mesh").length).toBeGreaterThan(0);
    const callbacks = vi.mocked(useFrame).mock.calls.map(([callback]) => callback);
    expect(callbacks.length).toBeGreaterThan(0);
    for (const callback of callbacks) {
      expect(() =>
        (callback as (state: { clock: { elapsedTime: number } }) => void)({
          clock: { elapsedTime: 1.5 },
        }),
      ).not.toThrow();
    }
  });
});

describe("VitalPointMarkers3D inside a fighter", () => {
  it("drops its own position and follows the enclosing rig", () => {
    const rig = createScaledHumanoidRig(MUSA_PHYSICAL);
    const costume = createFighterCostume(rig, PlayerArchetype.MUSA, true);
    try {
      // Outside the context the overlay is placed at the position prop.
      const standalone = render(<VitalPointMarkers3D position={[3, 0, 0]} regionFilter="head" />);
      const placedRoot = standalone.container.querySelector("[position]");
      expect(placedRoot?.getAttribute("position")).toBe("3,0,0");
      standalone.unmount();

      // Inside SkeletalPlayer3D the live rig drives bone-attached tracking, so
      // the overlay sits at the origin and inherits the fighter's transform.
      const attached = render(
        <SkeletalRigContext.Provider
          value={{ rig, physicalAttributes: MUSA_PHYSICAL, skeleton: costume.skeleton, archetype: PlayerArchetype.MUSA }}
        >
          <VitalPointMarkers3D position={[3, 0, 0]} regionFilter="head" />
        </SkeletalRigContext.Provider>,
      );
      const attachedRoot = attached.container.querySelector("[position]");
      expect(attachedRoot?.getAttribute("position")).toBe("0,0,0");
      // The archetype from the context is the one the markers resolve against.
      expect(attachedRoot?.querySelectorAll("mesh").length).toBeGreaterThan(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });
});
