/**
 * Texture that streams in after the first frame.
 *
 * Unlike drei's `useTexture` it neither suspends nor throws: the scene is
 * playable immediately and keeps its untextured fallback if an image is
 * missing or the player is offline.
 *
 * Components that ask for the same image with the same settings share one GPU
 * texture, which is released when the last of them unmounts.
 *
 * @module hooks/useStreamedTexture
 */

import { useEffect, useState } from "react";
import * as THREE from "three";
import { resolveAssetPath } from "../utils/assetConfig";

const MAX_ANISOTROPY = 8; // three.js clamps this to the device limit

export interface StreamedTextureOptions {
  readonly repeatX?: number;
  readonly repeatY?: number;
  /** Vertical wrapping. Mirroring hides seams, so any image tiles cleanly. */
  readonly wrapT?: THREE.Wrapping;
  /** Use `THREE.NoColorSpace` for normal, roughness and other data maps. */
  readonly colorSpace?: THREE.ColorSpace;
}

interface SharedTexture {
  readonly listeners: Set<(texture: THREE.Texture) => void>;
  texture: THREE.Texture | null;
}

const shared = new Map<string, SharedTexture>();

function subscribe(
  path: string,
  options: Required<StreamedTextureOptions>,
  onReady: (texture: THREE.Texture) => void,
): () => void {
  const { repeatX, repeatY, wrapT, colorSpace } = options;
  const key = [path, repeatX, repeatY, wrapT, colorSpace].join("|");
  const existing = shared.get(key);
  const entry: SharedTexture = existing ?? { listeners: new Set(), texture: null };
  entry.listeners.add(onReady);

  if (entry.texture) onReady(entry.texture);
  if (!existing) {
    shared.set(key, entry);
    new THREE.TextureLoader().load(
      resolveAssetPath(path),
      (texture) => {
        if (entry.listeners.size === 0) {
          texture.dispose();
          return;
        }
        texture.wrapS = THREE.MirroredRepeatWrapping;
        texture.wrapT = wrapT;
        texture.repeat.set(repeatX, repeatY);
        texture.colorSpace = colorSpace;
        texture.anisotropy = MAX_ANISOTROPY;
        entry.texture = texture;
        entry.listeners.forEach((listener) => listener(texture));
      },
      undefined,
      () => {
        // Forget the failure, so the next screen can try again.
        if (shared.get(key) === entry) shared.delete(key);
        if (import.meta.env.DEV) console.warn(`Texture not available: ${path}`);
      },
    );
  }

  return () => {
    entry.listeners.delete(onReady);
    if (entry.listeners.size > 0) return;
    entry.texture?.dispose();
    if (shared.get(key) === entry) shared.delete(key);
  };
}

/** Pass `null` as the path to skip the download, for example on low-end tiers. */
export function useStreamedTexture(
  path: string | null,
  {
    repeatX = 1,
    repeatY = 1,
    wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping,
    colorSpace = THREE.SRGBColorSpace,
  }: StreamedTextureOptions = {},
): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (path === null) return undefined;
    const onReady = (ready: THREE.Texture): void => setTexture(ready);
    const release = subscribe(path, { repeatX, repeatY, wrapT, colorSpace }, onReady);
    return () => {
      release();
      setTexture(null);
    };
  }, [path, repeatX, repeatY, wrapT, colorSpace]);

  return texture;
}
