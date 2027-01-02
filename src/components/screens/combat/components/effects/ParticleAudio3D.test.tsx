/**
 * Tests for ParticleAudio3D (previously had no dedicated suite; its
 * debounce/dedup logic only ran incidentally through screen tests).
 *
 * @module screens/combat/components/effects/ParticleAudio3D.test
 * @category Tests
 * @korean 입자오디오테스트
 */

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ParticleAudio3D,
  getParticleAudioVolume,
  type ParticleAudioTrigger,
  type ParticleEffectType,
} from "./ParticleAudio3D";

const audioState = vi.hoisted(() => ({
  playSFX: vi.fn(),
  isInitialized: true,
}));

vi.mock("../../../../../audio/AudioProvider", () => ({
  useAudio: () => audioState,
}));

const trigger = (
  effectType: ParticleEffectType,
  timestamp: number,
): ParticleAudioTrigger => ({ effectType, intensity: 0.8, timestamp });

describe("ParticleAudio3D", () => {
  let nowMs = 1_000_000;

  beforeEach(() => {
    nowMs = 1_000_000;
    audioState.playSFX.mockClear();
    audioState.isInitialized = true;
    vi.spyOn(Date, "now").mockImplementation(() => nowMs);
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders nothing", () => {
    const { container } = render(<ParticleAudio3D triggers={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("plays the first mapped variant and acknowledges the trigger", () => {
    const onTriggerProcessed = vi.fn();
    render(
      <ParticleAudio3D
        triggers={[trigger("bone", 1)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    expect(audioState.playSFX).toHaveBeenCalledWith("block_break", 0.85);
    expect(onTriggerProcessed).toHaveBeenCalledWith(1);
  });

  it("selects the last variant when Math.random nears 1", () => {
    vi.mocked(Math.random).mockReturnValue(0.999);
    render(<ParticleAudio3D triggers={[trigger("arterial", 2)]} />);
    expect(audioState.playSFX).toHaveBeenCalledWith("ki_release_4", 0.85);
  });

  it("plays nothing while disabled or uninitialized, but still renders", () => {
    const onTriggerProcessed = vi.fn();
    const disabled = render(
      <ParticleAudio3D
        triggers={[trigger("bone", 3)]}
        enabled={false}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    expect(audioState.playSFX).not.toHaveBeenCalled();
    expect(onTriggerProcessed).not.toHaveBeenCalled();
    disabled.unmount();

    audioState.isInitialized = false;
    render(
      <ParticleAudio3D
        triggers={[trigger("bone", 3)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    expect(audioState.playSFX).not.toHaveBeenCalled();
    expect(onTriggerProcessed).not.toHaveBeenCalled();
  });

  it("drops (and acknowledges) a second same-type trigger inside the debounce window", () => {
    const onTriggerProcessed = vi.fn();
    const { rerender } = render(
      <ParticleAudio3D
        triggers={[trigger("bone", 10)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);

    nowMs += 50; // inside the 100ms debounce window
    rerender(
      <ParticleAudio3D
        triggers={[trigger("bone", 11)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    // No second sound, but the trigger is acknowledged so the parent drops
    // it instead of replaying it stale on a later effect run.
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);
    expect(onTriggerProcessed).toHaveBeenCalledWith(11);
  });

  it("does not debounce across different effect types", () => {
    render(
      <ParticleAudio3D
        triggers={[trigger("bone", 20), trigger("organ", 21)]}
      />,
    );
    expect(audioState.playSFX).toHaveBeenCalledTimes(2);
    expect(audioState.playSFX).toHaveBeenNthCalledWith(1, "block_break", 0.85);
    expect(audioState.playSFX).toHaveBeenNthCalledWith(2, "hit_flesh", 0.85);
  });

  it("plays again for the same type after the debounce window", () => {
    const { rerender } = render(
      <ParticleAudio3D triggers={[trigger("nerve", 30)]} />,
    );
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);

    nowMs += 150;
    rerender(<ParticleAudio3D triggers={[trigger("nerve", 31)]} />);
    expect(audioState.playSFX).toHaveBeenCalledTimes(2);
    expect(audioState.playSFX).toHaveBeenLastCalledWith("energy_pulse", 0.85);
  });

  it("ignores already-processed timestamps on re-render", () => {
    const { rerender } = render(
      <ParticleAudio3D triggers={[trigger("viscosity", 40)]} />,
    );
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);

    nowMs += 500;
    rerender(<ParticleAudio3D triggers={[trigger("viscosity", 40)]} />);
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);
  });

  it("warns and still acknowledges when playSFX throws", () => {
    audioState.playSFX.mockImplementationOnce(() => {
      throw new Error("audio device gone");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onTriggerProcessed = vi.fn();
    render(
      <ParticleAudio3D
        triggers={[trigger("organ", 50)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    expect(warn).toHaveBeenCalledWith(
      "Failed to play particle audio: hit_flesh",
      expect.any(Error),
    );
    expect(onTriggerProcessed).toHaveBeenCalledWith(50);
  });

  it("handles a >1000-trigger burst without throwing and acknowledges all", () => {
    const onTriggerProcessed = vi.fn();
    const types: ParticleEffectType[] = ["bone", "organ", "nerve", "viscosity", "arterial"];
    const triggers = Array.from({ length: 1005 }, (_, i) =>
      trigger(types[i % types.length], 10_000 + i),
    );
    expect(() =>
      render(
        <ParticleAudio3D triggers={triggers} onTriggerProcessed={onTriggerProcessed} />,
      ),
    ).not.toThrow();
    // Every trigger is acknowledged exactly once (played or debounce-dropped),
    // which also drives the processed-set prune past its 1000 cap.
    expect(onTriggerProcessed).toHaveBeenCalledTimes(1005);
    // Only the first trigger per type within the same instant actually plays.
    expect(audioState.playSFX.mock.calls.length).toBeLessThanOrEqual(5);
  });

  it("scales playback volume from trigger intensity (clamped, floored)", () => {
    expect(getParticleAudioVolume(0)).toBeCloseTo(0.25, 10);
    expect(getParticleAudioVolume(0.5)).toBeCloseTo(0.625, 10);
    expect(getParticleAudioVolume(1)).toBeCloseTo(1, 10);
    expect(getParticleAudioVolume(2.5)).toBeCloseTo(1, 10);
    expect(getParticleAudioVolume(-1)).toBeCloseTo(0.25, 10);
    expect(getParticleAudioVolume(Number.NaN)).toBeCloseTo(0.25, 10);
    expect(getParticleAudioVolume(Number.POSITIVE_INFINITY)).toBeCloseTo(0.25, 10);
  });

  it("passes the intensity-derived volume to playSFX", () => {
    render(
      <ParticleAudio3D
        triggers={[{ effectType: "bone", intensity: 0, timestamp: 70 }]}
      />,
    );
    expect(audioState.playSFX).toHaveBeenCalledWith("block_break", 0.25);
  });

  it("plays the first trigger even when the clock is near zero", () => {
    nowMs = 10;
    render(<ParticleAudio3D triggers={[trigger("bone", 80)]} />);
    expect(audioState.playSFX).toHaveBeenCalledTimes(1);
  });

  it("warns (not unhandled rejection) when playSFX rejects asynchronously", async () => {
    audioState.playSFX.mockImplementationOnce(() =>
      Promise.reject(new Error("device gone")),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onTriggerProcessed = vi.fn();
    render(
      <ParticleAudio3D
        triggers={[trigger("bone", 90)]}
        onTriggerProcessed={onTriggerProcessed}
      />,
    );
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(warn).toHaveBeenCalledWith(
      "Failed to play particle audio: block_break",
      expect.any(Error),
    );
    expect(onTriggerProcessed).toHaveBeenCalledWith(90);
  });
});
