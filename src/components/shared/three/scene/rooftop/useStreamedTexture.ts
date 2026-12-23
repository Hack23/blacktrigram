/**
 * Texture that streams in after the first frame.
 *
 * Unlike drei's `useTexture` it neither suspends nor throws: the arena is
 * playable immediately and keeps its flat fallback color if an image is
 * missing or the player is offline.
 *
 * @module components/shared/three/scene/rooftop
 */

import { useEffect, useState } from "react";
import * as THREE from "three";
import { resolveAssetPath } from "../../../../../utils/assetConfig";

const MAX_ANISOTROPY = 8; // three.js clamps this to the device limit

export function useStreamedTexture(
  path: string,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let isActive = true;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader().load(
      resolveAssetPath(path),
      (result) => {
        if (!isActive) {
          result.dispose();
          return;
        }
        // Mirroring hides seams, so any image tiles cleanly.
        result.wrapS = THREE.MirroredRepeatWrapping;
        result.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping;
        result.repeat.set(repeatX, repeatY);
        result.colorSpace = THREE.SRGBColorSpace;
        result.anisotropy = MAX_ANISOTROPY;
        loaded = result;
        setTexture(result);
      },
      undefined,
      () => {
        if (import.meta.env.DEV) console.warn(`Arena texture not available: ${path}`);
      },
    );
    return () => {
      isActive = false;
      loaded?.dispose();
      setTexture(null);
    };
  }, [path, repeatX, repeatY]);

  return texture;
}
