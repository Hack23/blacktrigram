import { act, renderHook } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { useStreamedTexture } from "./useStreamedTexture";

const PATH = "/assets/visual/bg/rooftop/rooftop_floor_tile.webp";

describe("useStreamedTexture", () => {
  let load: MockInstance<THREE.TextureLoader["load"]>;
  beforeEach(() => {
    load = vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation(() => new THREE.Texture());
  });
  afterEach(() => { vi.restoreAllMocks(); });

  const finish = (texture: THREE.Texture, call = 0): void =>
    act(() => load.mock.calls[call][1]?.(texture as THREE.Texture<HTMLImageElement>));

  it("returns null first and the configured texture once loaded", () => {
    const { result, unmount } = renderHook(() => useStreamedTexture(PATH, { repeatX: 3, repeatY: 2 }));
    expect(result.current).toBeNull();
    const texture = new THREE.Texture();
    finish(texture);
    expect(result.current).toBe(texture);
    expect(texture.repeat.toArray()).toEqual([3, 2]);
    expect(texture.wrapT).toBe(THREE.MirroredRepeatWrapping);
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
    unmount();
  });

  it("supports data maps and custom vertical wrapping", () => {
    const { unmount } = renderHook(() =>
      useStreamedTexture(PATH, { wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }));
    const texture = new THREE.Texture();
    finish(texture);
    expect(texture.wrapT).toBe(THREE.RepeatWrapping);
    expect(texture.colorSpace).toBe(THREE.NoColorSpace);
    unmount();
  });

  it("downloads nothing for a null path", () => {
    const { result } = renderHook(() => useStreamedTexture(null));
    expect(result.current).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("keeps the fallback when the image is missing and retries on the next mount", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result, unmount } = renderHook(() => useStreamedTexture(PATH));
    act(() => load.mock.calls[0][3]?.(new Error("404")));
    expect(result.current).toBeNull();
    const retry = renderHook(() => useStreamedTexture(PATH));
    expect(load).toHaveBeenCalledTimes(2);
    unmount();
    retry.unmount();
  });

  it("shares one texture between users and disposes it with the last one", () => {
    const texture = new THREE.Texture();
    const dispose = vi.spyOn(texture, "dispose");
    const first = renderHook(() => useStreamedTexture(PATH));
    const second = renderHook(() => useStreamedTexture(PATH));
    finish(texture);
    const third = renderHook(() => useStreamedTexture(PATH));
    expect(load).toHaveBeenCalledOnce();
    for (const user of [first, second, third]) expect(user.result.current).toBe(texture);
    first.unmount();
    second.unmount();
    expect(dispose).not.toHaveBeenCalled();
    third.unmount();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("disposes a texture that arrives after everyone left, without touching a newer one", () => {
    const late = new THREE.Texture();
    const disposeLate = vi.spyOn(late, "dispose");
    renderHook(() => useStreamedTexture(PATH)).unmount();
    const next = renderHook(() => useStreamedTexture(PATH));
    finish(late, 0);
    expect(disposeLate).toHaveBeenCalledOnce();
    expect(next.result.current).toBeNull();
    const fresh = new THREE.Texture();
    finish(fresh, 1);
    expect(next.result.current).toBe(fresh);
    next.unmount();
  });
});
