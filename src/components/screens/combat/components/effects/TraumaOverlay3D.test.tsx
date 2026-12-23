import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BodyRegion } from "../../../../../types/common";
import { InjuryType, TraumaOverlay3D, type Injury, type TraumaOverlay3DProps } from "./TraumaOverlay3D";

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const injury = (type: InjuryType, id: string, playerId?: string): Injury => ({
  id, type, playerId, region: BodyRegion.TORSO, position: [0, 0.8, 0], severity: 0.8, hitCount: 1, timestamp: 0,
});

function show(props: Partial<TraumaOverlay3DProps>): void {
  // React warns about lower-case three.js elements outside a Canvas.
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<TraumaOverlay3D playerId="player" health={20} injuries={[]} characterPosition={[0, 0, 0]} {...props} />);
}

describe("TraumaOverlay3D", () => {
  it("marks fractures and warns once health is critical", () => {
    show({ injuries: [injury(InjuryType.FRACTURE, "a")], health: 29 });
    expect(screen.getByTestId("injury-a")).toBeInTheDocument();
    expect(screen.getByTestId("fracture-warning")).toHaveTextContent("골절위험 | Bone Fracture Risk");
  });

  it.each<[string, Partial<TraumaOverlay3DProps>]>([
    ["health is 30% or more", { health: 30 }],
    ["fracture display is off", { showFractures: false }],
  ])("shows nothing when %s", (_reason, props) => {
    show({ injuries: [injury(InjuryType.FRACTURE, "a")], ...props });
    expect(screen.queryByTestId("injury-a")).not.toBeInTheDocument();
    expect(screen.queryByTestId("fracture-warning")).not.toBeInTheDocument();
  });

  it("leaves bruises and cuts to the fighter's own surface", () => {
    show({ injuries: [injury(InjuryType.BRUISE, "b"), injury(InjuryType.CUT, "c"), injury(InjuryType.LACERATION, "l")] });
    expect(screen.getByTestId("trauma-overlay-player")).toBeEmptyDOMElement();
  });

  it("ignores the other fighter's fractures", () => {
    show({ injuries: [injury(InjuryType.FRACTURE, "mine", "player"), injury(InjuryType.FRACTURE, "theirs", "enemy")] });
    expect(screen.getByTestId("injury-mine")).toBeInTheDocument();
    expect(screen.queryByTestId("injury-theirs")).not.toBeInTheDocument();
  });
});
