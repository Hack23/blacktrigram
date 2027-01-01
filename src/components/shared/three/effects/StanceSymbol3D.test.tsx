/**
 * StanceSymbol3D component tests.
 *
 * The trigram symbol is an `Html` overlay, so the R3F tree is stubbed down to
 * plain elements: the DOM assertions cover the symbol, its stance colour and
 * its scale, and the motion is asserted against the pure `stanceSymbolPose`
 * helper the frame callback drives.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { TrigramStance } from "../../../../types/common";
import {
  getStanceColorHex,
  getStanceKoreanName,
  getTrigramSymbol,
} from "../../../../utils/stanceHelpers";
import { StanceSymbol3D } from "./StanceSymbol3D";
import { stanceSymbolPose } from "./stanceSymbolPose";

/** Frame callbacks registered by the component, driven by the tests. */
const frames: ((state: { clock: { elapsedTime: number } }) => void)[] = [];

/**
 * The component's `<group>` is a fiber element, not a DOM node, so the mock
 * hands it back as a plain element whose props the tests can read. That is
 * enough to drive the frame callback against a real THREE.Group and check the
 * transform it writes.
 */
const groupProps: { ref?: { current: THREE.Group | null } }[] = [];

vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: (state: { clock: { elapsedTime: number } }) => void) => {
    frames.push(callback);
  },
}));

/** Record the props of every `group` element JSX creates. */
function captureGroups(render: (...args: never[]) => unknown) {
  return (type: unknown, props: unknown, ...rest: unknown[]) => {
    if (type === "group" && props && typeof props === "object" && "ref" in props) {
      groupProps.push(props as (typeof groupProps)[number]);
    }
    return render(type as never, props as never, ...(rest as never[]));
  };
}

vi.mock("react/jsx-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-runtime")>();
  return { ...actual, jsx: captureGroups(actual.jsx), jsxs: captureGroups(actual.jsxs) };
});

vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-dev-runtime")>();
  return { ...actual, jsxDEV: captureGroups(actual.jsxDEV) };
});

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div data-testid="html">{children}</div>,
}));

const stances = Object.values(TrigramStance);

/** The browser normalises `#rrggbb` to `rgb()` on the style property. */
function rgbOf(hex: string): string {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return `rgb(${(value >> 16) & 0xff}, ${(value >> 8) & 0xff}, ${value & 0xff})`;
}

describe("StanceSymbol3D", () => {
  it.each(stances)("shows the %s trigram, its colour and its Korean name", (stance) => {
    render(<StanceSymbol3D stance={stance} />);
    const symbol = screen.getByTestId("trigram-symbol");
    expect(symbol.textContent).toBe(getTrigramSymbol(stance));
    expect(symbol.style.color).toBe(rgbOf(getStanceColorHex(stance)));
    // The glow is built from the same stance colour, so it can never drift.
    expect(symbol.style.textShadow).toContain(rgbOf(getStanceColorHex(stance)));
    const name = screen.getByTestId("stance-korean-name");
    expect(name.textContent).toBe(getStanceKoreanName(stance));
    expect(name.style.color).toBe(rgbOf(getStanceColorHex(stance)));
    expect(name.style.textShadow).toContain(rgbOf(getStanceColorHex(stance)));
  });

  it("hides the Korean name when asked to", () => {
    render(<StanceSymbol3D stance={TrigramStance.GEON} showName={false} />);
    expect(screen.queryByTestId("stance-korean-name")).toBeNull();
    expect(screen.getByTestId("trigram-symbol").textContent).toBe(getTrigramSymbol(TrigramStance.GEON));
  });

  it("scales the symbol and its name together", () => {
    const { unmount } = render(<StanceSymbol3D stance={TrigramStance.TAE} scale={1} />);
    expect(screen.getByTestId("trigram-symbol").style.fontSize).toBe("48px");
    expect(screen.getByTestId("stance-korean-name").style.fontSize).toBe("16px");
    unmount();
    render(<StanceSymbol3D stance={TrigramStance.TAE} scale={0.5} />);
    expect(screen.getByTestId("trigram-symbol").style.fontSize).toBe("24px");
    expect(screen.getByTestId("stance-korean-name").style.fontSize).toBe("8px");
  });

  it("writes the pose onto its group each frame", () => {
    frames.length = 0;
    const { unmount } = render(<StanceSymbol3D stance={TrigramStance.LI} heightOffset={2.5} />);
    expect(frames).toHaveLength(1);
    const group = new THREE.Group();
    const props = groupProps.at(-1);
    expect(props?.ref, "the component must hold a ref to its group").toBeDefined();
    props!.ref!.current = group;
    frames[0]({ clock: { elapsedTime: Math.PI / 4 } });
    // Quarter of a bob period in: the symbol has turned and is at its highest.
    expect(group.rotation.y).toBeCloseTo((Math.PI / 4) * 0.5, 6);
    expect(group.position.y).toBeCloseTo(2.6, 6);
    frames[0]({ clock: { elapsedTime: (3 * Math.PI) / 4 } });
    expect(group.position.y).toBeCloseTo(2.4, 6);
    unmount();
  });

  it("leaves the symbol's transform alone when animation is off", () => {
    frames.length = 0;
    const { unmount } = render(<StanceSymbol3D stance={TrigramStance.LI} animated={false} />);
    expect(frames).toHaveLength(1);
    const group = new THREE.Group();
    groupProps.at(-1)!.ref!.current = group;
    frames[0]({ clock: { elapsedTime: 3 } });
    expect(group.rotation.y).toBe(0);
    expect(group.position.y).toBe(0);
    unmount();
  });

  it("pulses the symbol through a stylesheet animation", () => {
    const { container } = render(<StanceSymbol3D stance={TrigramStance.GAM} />);
    const keyframes = container.querySelector("style")?.textContent ?? "";
    expect(keyframes).toContain("@keyframes pulse");
    expect(keyframes).toContain("scale(1.1)");
  });

  it("turns and bobs the symbol as the clock runs", () => {
    // Half a radian per second, bobbing 10 cm at 2 rad/s around its height.
    expect(stanceSymbolPose(0, 2.5)).toEqual({ rotationY: 0, y: 2.5 });
    expect(stanceSymbolPose(2, 2.5).rotationY).toBeCloseTo(1, 6);
    expect(stanceSymbolPose(Math.PI / 4, 2.5).y).toBeCloseTo(2.6, 6);
    expect(stanceSymbolPose((3 * Math.PI) / 4, 2.5).y).toBeCloseTo(2.4, 6);
    // A full bob period later it is back where it started, a full turn later
    // it points the same way.
    expect(stanceSymbolPose(Math.PI, 2.5).y).toBeCloseTo(2.5, 6);
    expect(stanceSymbolPose(4 * Math.PI, 2.5).rotationY).toBeCloseTo(4 * Math.PI * 0.5, 6);
    // The height it was given offsets the whole bob, it never replaces it.
    expect(stanceSymbolPose(Math.PI / 4, 1).y).toBeCloseTo(1.1, 6);
  });
});
