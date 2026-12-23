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

  const finish = (texture: THREE.Texture): void =>
    act(() => load.mock.calls[0][1]?.(texture as THREE.Texture<HTMLImageElement>));

  it("returns null first and the configured texture once loaded", () => {
    const { result } = renderHook(() => useStreamedTexture(PATH, 3, 2));
    expect(result.current).toBeNull();
    const texture = new THREE.Texture();
    finish(texture);
    expect(result.current).toBe(texture);
    expect(texture.repeat.toArray()).toEqual([3, 2]);
    expect(texture.wrapT).toBe(THREE.MirroredRepeatWrapping);
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
  });

  it("keeps the fallback when the image is missing", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useStreamedTexture(PATH));
    act(() => load.mock.calls[0][3]?.(new Error("404")));
    expect(result.current).toBeNull();
  });

  it("disposes the texture on unmount, also when it arrives late", () => {
    const loaded = new THREE.Texture();
    const disposeLoaded = vi.spyOn(loaded, "dispose");
    const first = renderHook(() => useStreamedTexture(PATH));
    finish(loaded);
    first.unmount();
    expect(disposeLoaded).toHaveBeenCalledOnce();

    load.mockClear();
    const late = new THREE.Texture();
    const disposeLate = vi.spyOn(late, "dispose");
    renderHook(() => useStreamedTexture(PATH)).unmount();
    finish(late);
    expect(disposeLate).toHaveBeenCalledOnce();
  });
});
