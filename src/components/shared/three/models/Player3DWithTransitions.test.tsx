import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../../../types/common";
import type { StanceTransitionEffectProps } from "../effects/StanceTransitionEffect";
import {
  Player3DWithTransitions,
  type Player3DWithTransitionsProps,
} from "./Player3DWithTransitions";

const { playSFX, ring, player, symbol } = vi.hoisted(() => ({
  playSFX: vi.fn(),
  ring: vi.fn<(props: StanceTransitionEffectProps) => React.JSX.Element>(() => <div data-testid="ring" />),
  player: vi.fn<(props: Player3DWithTransitionsProps) => null>(() => null),
  symbol: vi.fn(() => null),
}));

vi.mock("../../../../audio/AudioProvider", () => ({ useAudio: () => ({ playSFX }) }));
vi.mock("../effects/StanceTransitionEffect", () => ({ default: ring }));
vi.mock("../effects/StanceSymbol3D", () => ({ default: symbol }));
vi.mock("./SkeletalPlayer3D", () => ({ SkeletalPlayer3D: player }));

const { GEON, TAE, LI } = TrigramStance;
const start = vi.fn();
const complete = vi.fn();
const base: Player3DWithTransitionsProps = {
  playerId: "p1",
  archetype: PlayerArchetype.MUSA,
  stance: GEON,
  position: [1, 0, 2],
  rotation: 0,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  ki: 80,
  pain: 0,
  balance: "READY",
  consciousness: 100,
  isBlocking: false,
  currentAnimation: "idle",
  isMobile: false,
  onStanceTransitionStart: start,
  onStanceTransitionComplete: complete,
};

function fighter(props: Partial<Player3DWithTransitionsProps> = {}) {
  return <Player3DWithTransitions {...base} {...props} />;
}

describe("Player3DWithTransitions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("forwards attack playback without starting a transition on mount or movement", () => {
    const { rerender } = render(fighter());
    rerender(fighter({
      position: [2, 0, 3], currentAnimation: "attack", attackAnimation: "jab",
      clipTimeSeconds: 0.12, ki: 54,
    }));
    expect(player.mock.lastCall?.[0]).toMatchObject({
      position: [2, 0, 3], currentAnimation: "attack", attackAnimation: "jab",
      clipTimeSeconds: 0.12, ki: 54, stance: GEON,
    });
    expect(start).not.toHaveBeenCalled();
    expect(playSFX).not.toHaveBeenCalled();
    expect(ring).not.toHaveBeenCalled();
  });

  it("plays once and lets only the latest ring complete after rapid changes", () => {
    const { rerender, queryByTestId } = render(fighter());
    rerender(fighter({ stance: TAE }));
    const stale = ring.mock.lastCall?.[0].onTransitionComplete;
    expect(start).toHaveBeenCalledWith(GEON, TAE);
    expect(playSFX).toHaveBeenCalledExactlyOnceWith("stance_change");
    rerender(fighter({ stance: LI, transitionDuration: 0.3 }));
    rerender(fighter({ stance: LI, transitionDuration: 0.3, health: 90 }));
    expect(start).toHaveBeenCalledTimes(2);
    expect(playSFX).toHaveBeenCalledTimes(2);
    const latest = ring.mock.lastCall?.[0];
    expect(latest).toMatchObject({ fromStance: TAE, toStance: LI, duration: 0.3 });
    act(() => stale?.());
    expect(complete).not.toHaveBeenCalled();
    expect(queryByTestId("ring")).toBeInTheDocument();
    act(() => {
      latest?.onTransitionComplete?.();
      latest?.onTransitionComplete?.();
    });
    expect(complete).toHaveBeenCalledExactlyOnceWith(LI);
    expect(queryByTestId("ring")).not.toBeInTheDocument();
  });

  it.each([0, -1, NaN, Infinity])("finishes without a ring for duration %s", (transitionDuration) => {
    const { rerender } = render(fighter());
    rerender(fighter({ stance: TAE, transitionDuration }));
    expect(start).toHaveBeenCalledExactlyOnceWith(GEON, TAE);
    expect(complete).toHaveBeenCalledExactlyOnceWith(TAE);
    expect(ring).not.toHaveBeenCalled();
  });

  it("completes mobile changes without replaying them on desktop", () => {
    const mobile = { isMobile: true, enableTransitionEffects: false,
      enableStanceSymbol: false, enableStanceAudio: false };
    const { rerender } = render(fighter(mobile));
    rerender(fighter({ ...mobile, stance: TAE }));
    expect(symbol).not.toHaveBeenCalled();
    expect(playSFX).not.toHaveBeenCalled();
    expect(complete).toHaveBeenCalledExactlyOnceWith(TAE);
    rerender(fighter({ stance: TAE }));
    expect(ring).not.toHaveBeenCalled();
  });

  it("settles an active transition when effects turn off and resets for another player", () => {
    const { rerender, queryByTestId } = render(fighter());
    rerender(fighter({ stance: TAE }));
    rerender(fighter({ stance: TAE, enableTransitionEffects: false }));
    expect(complete).toHaveBeenCalledExactlyOnceWith(TAE);
    rerender(fighter({ stance: LI, playerId: "p2" }));
    expect(queryByTestId("ring")).not.toBeInTheDocument();
    expect(start).toHaveBeenCalledTimes(1);
    expect(playSFX).toHaveBeenCalledTimes(1);
  });
});
