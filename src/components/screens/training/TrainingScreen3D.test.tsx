/**
 * Unit tests for TrainingScreen3D component
 * Tests the Three.js-based training screen with 3D dummy and HUD overlays
 *
 * @korean TrainingScreen3D 단위 테스트 - 3D 훈련용 더미와 HUD 오버레이 테스트
 */

import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype } from "../../../types/common";
import { getTrainingMobileLayoutMetrics } from "../../../utils/trainingMobileLayout";
import { TrainingScreen3D } from "./TrainingScreen3D";

// Cleanup after each test to prevent memory leaks and state pollution
afterEach(() => {
  cleanup();
});

// Mock AudioProvider
vi.mock("../../../audio/AudioProvider", () => ({
  useAudio: () => ({
    isInitialized: true,
    isAudioReady: true,
    playMusic: vi.fn(),
    stopMusic: vi.fn(),
    playSFX: vi.fn(),
    setSFXVolume: vi.fn(),
    setMusicVolume: vi.fn(),
    fadeIn: vi.fn(() => Promise.resolve()),
    fadeOut: vi.fn(() => Promise.resolve()),
  }),
}));

// Mock Three.js Canvas and related components
vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="three-canvas">{children}</div>
  ),
  useFrame: vi.fn(),
  useThree: () => ({
    gl: {},
    scene: {},
    camera: {},
  }),
}));

// The arena has its own scene test; here only the props it receives matter.
vi.mock("../../shared/three/scene/CombatArena3D", () => ({
  CombatArena3D: (props: Record<string, unknown>) => (
    <output data-testid="combat-arena">{JSON.stringify(props)}</output>
  ),
}));

// Mock @react-three/drei
vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="html-overlay">{children}</div>
  ),
  OrbitControls: () => null,
  Environment: () => null,
  Text: ({ children }: { children: React.ReactNode }) => (
    <mesh>{children}</mesh>
  ),
  PerspectiveCamera: () => null,
}));

// The vital-point markers use real bone matrices; the mocked canvas has no rig.
// The player rig is likewise stubbed (as in CombatScreen3D.test): it has its
// own scene/rig tests, and rendering the real SkeletalPlayer3D here — bone
// clothing, procedural fabric textures, costume geometry — made every screen
// render take seconds, pushing cumulative renders past the 10s test timeout
// (all-archetypes renders five full screens in one test).
vi.mock("../../shared/three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../shared/three")>()),
  VitalPointMarkers3D: () => <div data-testid="vital-point-markers-3d" />,
  Player3DWithTransitions: (props: Record<string, unknown>) => (
    <div
      data-testid="training-player-3d"
      data-stance={String(props.stance ?? "")}
      data-current-animation={String(props.currentAnimation ?? "")}
    />
  ),
}));

// The dummy renders a second real SkeletalPlayer3D rig (with the dummy
// archetype following the selected archetype), doubling the render cost
// above. It has its own component tests; here we only need its slot and
// children (vital-point/anatomy overlays) mounted.
vi.mock("./components/TrainingDummy3D", () => ({
  default: ({
    archetype,
    children,
  }: {
    archetype?: unknown;
    children?: React.ReactNode;
  }) => (
    <div
      data-testid="training-dummy-3d"
      data-archetype={String(archetype ?? "")}
    >
      {children}
    </div>
  ),
}));

// Mock @react-three/postprocessing
vi.mock("@react-three/postprocessing", () => ({
  EffectComposer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="effect-composer">{children}</div>
  ),
  Bloom: () => null,
  SSAO: () => null,
  Vignette: () => null,
  ChromaticAberration: () => null,
  Noise: () => null,
}));

// Mock device detection for deterministic desktop/high-tier assertions
vi.mock("../../../utils/deviceDetection", () => ({
  shouldUseMobileControls: () => false,
}));

// The costume geometry is tested with real Three.js in fighterCostume.test.ts.
vi.mock("../../shared/three/models/fighterCostume", () => ({
  createFighterCostume: () => null,
  disposeFighterCostume: vi.fn(),
  getBootSupportHeight: vi.fn(),
  updateFighterCostume: vi.fn(),
}));
vi.mock("../../shared/three/models/useFighterAppearance", () => ({
  useFighterAppearance: vi.fn(),
}));

// Mock Three.js
vi.mock("three", () => ({
  Group: class MockGroup {},
  Mesh: class MockMesh {},
  Vector3: class MockVector3 {
    constructor(
      public x = 0,
      public y = 0,
      public z = 0,
    ) {}
    clone() {
      return new MockVector3(this.x, this.y, this.z);
    }
    add(v: MockVector3) {
      this.x += v.x;
      this.y += v.y;
      this.z += v.z;
      return this;
    }
    lerpVectors(a: MockVector3, b: MockVector3, t: number) {
      this.x = a.x + (b.x - a.x) * t;
      this.y = a.y + (b.y - a.y) * t;
      this.z = a.z + (b.z - a.z) * t;
      return this;
    }
    lerp(v: MockVector3, t: number) {
      this.x += (v.x - this.x) * t;
      this.y += (v.y - this.y) * t;
      this.z += (v.z - this.z) * t;
      return this;
    }
    sub(v: MockVector3) {
      return new MockVector3(this.x - v.x, this.y - v.y, this.z - v.z);
    }
    toArray() {
      return [this.x, this.y, this.z];
    }
    length() {
      return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }
    normalize() {
      const len = this.length();
      if (len > 0) {
        return new MockVector3(this.x / len, this.y / len, this.z / len);
      }
      return new MockVector3(0, 0, 0);
    }
    set(x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    copy(v: MockVector3) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    }
    multiplyScalar(scalar: number) {
      return new MockVector3(this.x * scalar, this.y * scalar, this.z * scalar);
    }
    distanceTo(v: MockVector3) {
      const dx = this.x - v.x;
      const dy = this.y - v.y;
      const dz = this.z - v.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
  },
  Matrix4: class MockMatrix4 {
    elements = new Array(16).fill(0);
    identity() {
      return this;
    }
    copy() {
      return this;
    }
    multiply() {
      return this;
    }
    decompose() {
      return this;
    }
    makeRotationFromEuler() {
      return this;
    }
    compose() {
      return this;
    }
  },
  Euler: class MockEuler {
    constructor(
      public x = 0,
      public y = 0,
      public z = 0,
      public order = "XYZ",
    ) {}
    clone() {
      return new MockEuler(this.x, this.y, this.z, this.order);
    }
    copy(e: MockEuler) {
      this.x = e.x;
      this.y = e.y;
      this.z = e.z;
      this.order = e.order;
      return this;
    }
    toArray() {
      return [this.x, this.y, this.z, this.order];
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    setFromQuaternion(__q: { x: number; y: number; z: number; w: number }) {
      return this;
    }
  },
  Quaternion: class MockQuaternion {
    constructor(
      public x = 0,
      public y = 0,
      public z = 0,
      public w = 1,
    ) {}
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    setFromEuler(__e: { x: number; y: number; z: number; order?: string }) {
      return this;
    }
    slerpQuaternions(
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __qa: { x: number; y: number; z: number; w: number },
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __qb: { x: number; y: number; z: number; w: number },
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __t: number,
    ) {
      return this;
    }
    setFromUnitVectors(
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __vFrom: { x: number; y: number; z: number },
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __vTo: { x: number; y: number; z: number },
    ) {
      return this;
    }
  },
  Raycaster: class MockRaycaster {
    set(
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __origin: { x: number; y: number; z: number },
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      __direction: { x: number; y: number; z: number },
    ) {
      return this;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    intersectObject(__object: object) {
      return [];
    }
    far = 1000;
  },
  MeshStandardMaterial: class MockMeshStandardMaterial {
    dispose() {}
  },
  MeshPhysicalMaterial: class MockMeshPhysicalMaterial {
    dispose() {}
  },
  MeshBasicMaterial: class MockMeshBasicMaterial {
    dispose() {}
  },
  DoubleSide: 2,
  Color: class MockColor {
    constructor(public color?: number | string) {}
    set(value: number | string) {
      this.color = value;
      return this;
    }
  },
  BufferAttribute: class MockBufferAttribute {},
  AdditiveBlending: 1,
  Fog: class MockFog {
    constructor(
      public color: number,
      public near: number,
      public far: number,
    ) {}
  },
  BoxGeometry: class MockBoxGeometry {
    dispose() {}
  },
  SphereGeometry: class MockSphereGeometry {
    dispose() {}
  },
  CapsuleGeometry: class MockCapsuleGeometry {
    dispose() {}
  },
  CylinderGeometry: class MockCylinderGeometry {
    dispose() {}
  },
  RingGeometry: class MockRingGeometry {
    dispose() {}
  },
  PlaneGeometry: class MockPlaneGeometry {
    dispose() {}
  },
  CircleGeometry: class MockCircleGeometry {
    dispose() {}
  },
  TorusGeometry: class MockTorusGeometry {
    dispose() {}
  },
  BufferGeometry: class MockBufferGeometry {
    attributes: Record<string, unknown> = {};
    setAttribute(name: string, attribute: unknown) {
      this.attributes[name] = attribute;
      return this;
    }
    getAttribute(name: string) {
      return this.attributes[name];
    }
    dispose() {}
  },
  Float32BufferAttribute: class MockFloat32BufferAttribute {},
  Points: class MockPoints {},
  PointsMaterial: class MockPointsMaterial {
    dispose() {}
  },
  FrontSide: 0,
  BackSide: 1,
  // Texture classes/constants used by BoneClothing's fabric generation
  // (src/utils/fabricTextures). Without these, Vitest's mock guard throws
  // "No \"CanvasTexture\" export is defined on the \"three\" mock" on access.
  CanvasTexture: class MockCanvasTexture {
    wrapS = 1001;
    wrapT = 1001;
    needsUpdate = false;
    colorSpace = "";
    repeat = {
      x: 1,
      y: 1,
      set: (x: number, y: number) => {
        this.repeat.x = x;
        this.repeat.y = y;
      },
    };
    constructor(public image?: unknown) {}
    dispose() {}
  },
  DataTexture: class MockDataTexture {
    wrapS = 1001;
    wrapT = 1001;
    needsUpdate = false;
    colorSpace = "";
    repeat = {
      x: 1,
      y: 1,
      set: (x: number, y: number) => {
        this.repeat.x = x;
        this.repeat.y = y;
      },
    };
    constructor(
      public data?: unknown,
      public width?: number,
      public height?: number,
      public format?: number,
    ) {}
    dispose() {}
  },
  Texture: class MockTexture {
    wrapS = 1001;
    wrapT = 1001;
    needsUpdate = false;
    colorSpace = "";
    repeat = {
      x: 1,
      y: 1,
      set: (x: number, y: number) => {
        this.repeat.x = x;
        this.repeat.y = y;
      },
    };
    dispose() {}
  },
  Vector2: class MockVector2 {
    constructor(
      public x = 0,
      public y = 0,
    ) {}
    set(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }
    clone() {
      return new MockVector2(this.x, this.y);
    }
    copy(v: MockVector2) {
      this.x = v.x;
      this.y = v.y;
      return this;
    }
  },
  RepeatWrapping: 1000,
  MirroredRepeatWrapping: 1008,
  ClampToEdgeWrapping: 1001,
  RGBAFormat: 1028,
  SRGBColorSpace: "srgb",
  NoColorSpace: "",
  MathUtils: {
    lerp: (a: number, b: number, t: number) => a + (b - a) * t,
    clamp: (val: number, min: number, max: number) =>
      Math.max(min, Math.min(max, val)),
    degToRad: (deg: number) => (deg * Math.PI) / 180,
    radToDeg: (rad: number) => (rad * 180) / Math.PI,
  },
}));

// Mock ThreeObjectPools to return mock Color and Vector3 objects
vi.mock("../../../utils/threeObjectPool", () => {
  const MockColor = class {
    constructor(public color?: number | string) {}
    set(value: number | string) {
      this.color = value;
      return this;
    }
    clone() {
      return new MockColor(this.color);
    }
  };

  const MockVector3 = class {
    constructor(
      public x = 0,
      public y = 0,
      public z = 0,
    ) {}
    set(x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    clone() {
      return new MockVector3(this.x, this.y, this.z);
    }
  };

  return {
    ThreeObjectPools: {
      color: {
        acquire: () => new MockColor(),
        release: vi.fn(),
      },
      vector3: {
        acquire: () => new MockVector3(),
        release: vi.fn(),
      },
    },
  };
});

describe("TrainingScreen3D", () => {
  let mockOnPlayerUpdate: (updates: Partial<unknown>) => void;
  let mockOnReturnToMenu: () => void;

  beforeEach(() => {
    mockOnPlayerUpdate = vi.fn();
    mockOnReturnToMenu = vi.fn();
  });

  describe("Basic Rendering", () => {
    it("should render without crashing", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(container).toBeTruthy();
    });

    it("uses the shared arena as a training dojang", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={1300}
          height={800}
        />,
      );

      expect(JSON.parse(screen.getByTestId("combat-arena").textContent ?? "")).toEqual({
        worldWidthMeters: 10,
        worldDepthMeters: 7.5,
        performanceTier: "high",
        discipline: "training",
        activeStance: "geon",
        opponentArchetype: "musa",
      });
    });

    it("should render Three.js canvas", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
    });

    it("should render training screen container", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
    });

    it("should render HUD overlay outside Canvas", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      // UI overlay is now outside Canvas in absolute-positioned div
      expect(screen.getByTestId("training-hud-overlay")).toBeInTheDocument();
    });
  });

  describe("Dimensions", () => {
    it("should render with custom dimensions", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={1920}
          height={1080}
        />,
      );

      const screenDiv = container.querySelector(
        '[data-testid="training-screen-3d"]',
      );
      expect(screenDiv).toHaveStyle({ width: "1920px", height: "1080px" });
    });

    it("should render with default dimensions", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      const screenDiv = container.querySelector(
        '[data-testid="training-screen-3d"]',
      );
      expect(screenDiv).toHaveStyle({ width: "1200px", height: "800px" });
    });

    it("should render with mobile dimensions", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={667}
        />,
      );

      const screenDiv = container.querySelector(
        '[data-testid="training-screen-3d"]',
      );
      expect(screenDiv).toHaveStyle({ width: "375px", height: "667px" });
    });

    it("renders the mobile HUD instead of the four desktop HUDs", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={667}
        />,
      );

      // Portrait mobile is force-promoted to the mobile layout, which replaces
      // the four desktop HUDs with one non-overlapping grid.
      expect(screen.getByTestId("training-mobile-hud")).toBeInTheDocument();
      expect(screen.queryByTestId("training-top-hud")).not.toBeInTheDocument();
      expect(screen.queryByTestId("training-bottom-hud")).not.toBeInTheDocument();

      // The canvas stays full-bleed; the HUD bands own the reserved rows.
      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
      const layout = getTrainingMobileLayoutMetrics(375, 667);
      expect(layout.hudTopInset + layout.bottomBandHeight).toBeLessThan(667);
    });

    it("shows the live stats rail the desktop side panels used to own", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={667}
        />,
      );

      const rail = screen.getByTestId("training-mobile-status-rail");
      expect(rail).toHaveTextContent("더미");
      expect(rail).toHaveTextContent("정확");
      expect(screen.getByTestId("training-mobile-mode-chip")).toBeInTheDocument();
      expect(screen.getByTestId("training-toggle-setup")).toBeInTheDocument();

      // Audio lives in the setup sheet so it can no longer sit on top of the
      // last technique card.
      fireEvent.click(screen.getByTestId("training-toggle-setup"));
      expect(screen.getByTestId("volume-control")).toBeInTheDocument();
    });

    it("should keep anatomy controls available in the mobile drawer", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={667}
        />,
      );

      const toggle = screen.getByTestId("training-toggle-anatomy");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByTestId("anatomy-controls-html")).not.toBeInTheDocument();
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();
      expect(
        screen.getByLabelText("불투명도 조절 | Anatomy opacity"),
      ).toBeInTheDocument();
    });
  });

  describe("Archetype Selection", () => {
    it("should render with default MUSA archetype", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
    });

    it("should render with AMSALJA archetype", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          initialArchetype={PlayerArchetype.AMSALJA}
        />,
      );

      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
    });

    it("should render with HACKER archetype", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          initialArchetype={PlayerArchetype.HACKER}
        />,
      );

      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
    });

    it("should render with all archetypes", () => {
      const archetypes = Object.values(PlayerArchetype);

      archetypes.forEach((archetype) => {
        const { unmount } = render(
          <TrainingScreen3D
            onPlayerUpdate={mockOnPlayerUpdate}
            onReturnToMenu={mockOnReturnToMenu}
            initialArchetype={archetype}
          />,
        );

        expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
        unmount();
      });
    });
  });

  describe("UI Components", () => {
    it("should render return to menu button", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(screen.getByTestId("return-to-menu-button")).toBeInTheDocument();
    });

    it("should call onReturnToMenu when button is clicked", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      const returnButton = screen.getByTestId("return-to-menu-button");
      fireEvent.click(returnButton);

      expect(mockOnReturnToMenu).toHaveBeenCalledTimes(1);
    });

    it("should render volume control", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      expect(screen.getByTestId("volume-control")).toBeInTheDocument();
    });
  });

  describe("Training Mode", () => {
    it("should render training mode selector", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      // Check for training mode related elements
      expect(screen.getByTestId("training-hud-overlay")).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have accessible return to menu button", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      const returnButton = screen.getByTestId("return-to-menu-button");
      expect(returnButton).toHaveAttribute("aria-label");
    });

    it("should have proper test IDs for key components", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
        />,
      );

      // Verify essential test IDs exist
      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
      expect(screen.getByTestId("three-canvas")).toBeInTheDocument();
      expect(screen.getByTestId("training-hud-overlay")).toBeInTheDocument();
    });
  });

  describe("Responsive Behavior", () => {
    it("should render correctly at desktop resolution", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={1920}
          height={1080}
        />,
      );

      expect(container).toBeTruthy();
      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
      expect(screen.getByTestId("effect-composer")).toBeInTheDocument();
    });

    it("should render correctly at tablet resolution", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={768}
          height={1024}
        />,
      );

      expect(container).toBeTruthy();
      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
      expect(screen.queryByTestId("effect-composer")).not.toBeInTheDocument();
    });

    it("renders the desktop HUD set on a wide viewport", () => {
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={1440}
          height={900}
        />,
      );

      expect(screen.getByTestId("training-top-hud")).toBeInTheDocument();
      expect(screen.getByTestId("training-bottom-hud")).toBeInTheDocument();
      expect(screen.getByTestId("training-left-hud")).toBeInTheDocument();
      expect(screen.getByTestId("training-right-hud")).toBeInTheDocument();
      expect(screen.queryByTestId("training-mobile-hud")).not.toBeInTheDocument();
      expect(screen.getByTestId("archetype-selection-buttons")).toBeInTheDocument();
    });

    it("should render correctly at mobile resolution", () => {
      const { container } = render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={812}
        />,
      );

      expect(container).toBeTruthy();
      expect(screen.getByTestId("training-screen-3d")).toBeInTheDocument();
      expect(screen.queryByTestId("effect-composer")).not.toBeInTheDocument();
    });
  });

  describe("Mobile HUD integration", () => {
    const renderMobile = () =>
      render(
        <TrainingScreen3D
          onPlayerUpdate={mockOnPlayerUpdate}
          onReturnToMenu={mockOnReturnToMenu}
          width={375}
          height={667}
        />,
      );

    it("starts and stops a session from the mobile toolbar", () => {
      renderMobile();

      // The screen auto-starts the session on mount.
      expect(
        screen.getByTestId("training-mobile-status-pill"),
      ).toHaveAttribute("data-active", "true");

      fireEvent.click(screen.getByTestId("training-toggle-button"));
      expect(
        screen.getByTestId("training-mobile-status-pill"),
      ).toHaveAttribute("data-active", "false");

      fireEvent.click(screen.getByTestId("training-toggle-button"));
      expect(
        screen.getByTestId("training-mobile-status-pill"),
      ).toHaveAttribute("data-active", "true");
    });

    it("switches the training mode from the mobile setup sheet", () => {
      renderMobile();

      fireEvent.click(screen.getByTestId("training-mobile-mode-chip"));
      fireEvent.click(screen.getByTestId("mode-vital_point"));

      expect(screen.getByTestId("training-mobile-mode-chip")).toHaveTextContent(
        "급소",
      );
      // vital-point mode opens the overlay controls over the mobile HUD.
      expect(screen.getByTestId("vital-point-overlay-controls")).toBeInTheDocument();
    });

    it("opens the archetype picker from the mobile status rail", () => {
      renderMobile();

      const chip = screen.getByTestId("training-mobile-archetype-chip");
      expect(chip).toHaveTextContent("무사");

      fireEvent.click(chip);
      expect(
        screen.getByTestId("training-mobile-archetype-grid"),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("training-mobile-tab-archetype"),
      ).toHaveAttribute("aria-selected", "true");

      fireEvent.click(
        screen.getByTestId(`training-mobile-archetype-${PlayerArchetype.HACKER}`),
      );

      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("training-mobile-archetype-chip")).toHaveTextContent(
        "해커",
      );
    });

    it("positions the vital point panel between the mobile HUD bands", () => {
      renderMobile();

      fireEvent.click(screen.getByTestId("training-toggle-targets"));

      const layout = getTrainingMobileLayoutMetrics(375, 667);
      const panel = screen.getByTestId("vital-point-overlay-controls");
      expect(panel.style.top).toBe(`${layout.hudTopInset + 4}px`);
      expect(panel.style.bottom).toBe(`${layout.bottomBandHeight + 4}px`);
    });

    it("selects an archetype from the mobile setup sheet", () => {
      renderMobile();

      fireEvent.click(screen.getByTestId("training-toggle-setup"));
      fireEvent.click(screen.getByTestId("training-mobile-tab-archetype"));
      fireEvent.click(
        screen.getByTestId(`training-mobile-archetype-${PlayerArchetype.AMSALJA}`),
      );

      expect(
        screen.queryByTestId("training-mobile-setup-sheet"),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("training-mobile-hud")).toBeInTheDocument();
    });

    it("toggles anatomy layers from the mobile sheet", () => {
      renderMobile();

      fireEvent.click(screen.getByTestId("training-toggle-anatomy"));
      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("anatomy-layer-skeleton"));
      fireEvent.change(
        screen.getByLabelText("불투명도 조절 | Anatomy opacity"),
        {
        target: { value: "0.4" },
      });
      fireEvent.click(screen.getByTestId("anatomy-show-all"));
      fireEvent.click(screen.getByTestId("anatomy-hide-all"));

      expect(screen.getByTestId("anatomy-controls-html")).toBeInTheDocument();
    });

    it("opens the compact stance grid and changes stance", () => {
      renderMobile();

      const toggle = screen.getByTestId("stance-wheel-pure-toggle");
      fireEvent.pointerDown(toggle, { pointerId: 1, clientX: 0, clientY: 0 });
      fireEvent.mouseDown(toggle, { clientX: 0, clientY: 0 });
      expect(screen.getByTestId("stance-wheel-pure-expanded")).toBeInTheDocument();

      const stanceButton = screen.getByTestId("stance-button-pure-3");
      fireEvent.pointerDown(stanceButton, { pointerId: 2, clientX: 0, clientY: 0 });
      fireEvent.mouseDown(stanceButton, { clientX: 0, clientY: 0 });

      // The grid collapses once a stance is picked.
      expect(
        screen.queryByTestId("stance-wheel-pure-expanded"),
      ).not.toBeInTheDocument();
    });

    it("forwards the mobile action buttons to the training session", () => {
      renderMobile();

      fireEvent.mouseDown(screen.getByTestId("mobile-attack-button"));
      fireEvent.mouseUp(screen.getByTestId("mobile-attack-button"));
      fireEvent.mouseDown(screen.getByTestId("mobile-block-button"));
      fireEvent.mouseUp(screen.getByTestId("mobile-block-button"));
      fireEvent.mouseDown(screen.getByTestId("mobile-switch-side-button"));
      fireEvent.mouseUp(screen.getByTestId("mobile-switch-side-button"));

      expect(screen.getByTestId("training-mobile-hud")).toBeInTheDocument();
    });
  });
});
