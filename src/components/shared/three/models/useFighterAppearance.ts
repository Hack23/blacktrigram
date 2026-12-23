/**
 * Everything that changes on a costume after it was built: the streamed fabric
 * atlas, the archetype's face and the injuries of the match.
 *
 * @module components/shared/three/models
 */

import { useLayoutEffect } from "react";
import * as THREE from "three";
import { useStreamedTexture } from "../../../../hooks/useStreamedTexture";
import { PlayerArchetype } from "../../../../types/common";
import type { Injury } from "../../../../types/injury";
import { getFighterHead, type FighterCostume } from "./fighterHead";
import { paintFighterInjuries } from "./fighterInjuries";

export const FIGHTER_MATERIAL_TEXTURES = {
  color: "/assets/visual/fighters/materials_color.webp",
  normal: "/assets/visual/fighters/materials_normal.webp",
  /** Red: occlusion, green: roughness, blue: metalness */
  surface: "/assets/visual/fighters/materials_orm.webp",
} as const;

export const FIGHTER_HEAD_TEXTURES: Readonly<Record<PlayerArchetype, string>> = {
  [PlayerArchetype.MUSA]: "/assets/visual/fighters/head_musa.webp",
  [PlayerArchetype.AMSALJA]: "/assets/visual/fighters/head_amsalja.webp",
  [PlayerArchetype.HACKER]: "/assets/visual/fighters/head_hacker.webp",
  [PlayerArchetype.JEONGBO_YOWON]: "/assets/visual/fighters/head_jeongbo_yowon.webp",
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: "/assets/visual/fighters/head_jojik_pokryeokbae.webp",
};

export interface FighterTextures {
  readonly color: THREE.Texture | null;
  readonly normal: THREE.Texture | null;
  readonly surface: THREE.Texture | null;
  readonly head: THREE.Texture | null;
}

/** The atlas averages 80% gray; this keeps the tint as bright as the plain color. */
const ATLAS_GAIN = 1.25;
const UNHURT: readonly Injury[] = [];
const PLAIN_SURFACE = { roughness: 0.72, metalness: 0.06 } as const;
const COLOR_WRAP = { wrapT: THREE.RepeatWrapping } as const;
const DATA_WRAP = { wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace } as const;

/** Applies whatever has arrived; every missing map leaves its plain fallback. */
export function applyFighterTextures(costume: FighterCostume, textures: FighterTextures): void {
  const { color, normal, surface, head: face } = textures;
  const body = costume.material;
  body.map = color;
  body.color.setScalar(color ? ATLAS_GAIN : 1);
  body.normalMap = normal;
  body.aoMap = surface;
  body.roughnessMap = surface;
  body.metalnessMap = surface;
  // With a map these values scale it, without one they are the value itself.
  body.roughness = surface ? 1 : PLAIN_SURFACE.roughness;
  body.metalness = surface ? 0.6 : PLAIN_SURFACE.metalness;
  body.needsUpdate = true;

  const head = getFighterHead(costume)?.material;
  if (!head) return;
  head.map = face;
  head.needsUpdate = true;
}

/** Mobile keeps color and face and skips the per-pixel relief maps. */
export function useFighterAppearance(
  costume: FighterCostume | null,
  archetype: PlayerArchetype,
  isMobile: boolean,
  injuries: readonly Injury[] = UNHURT,
): void {
  const hasRelief = costume !== null && !isMobile;
  const color = useStreamedTexture(costume ? FIGHTER_MATERIAL_TEXTURES.color : null, COLOR_WRAP);
  const normal = useStreamedTexture(hasRelief ? FIGHTER_MATERIAL_TEXTURES.normal : null, DATA_WRAP);
  const surface = useStreamedTexture(hasRelief ? FIGHTER_MATERIAL_TEXTURES.surface : null, DATA_WRAP);
  const head = useStreamedTexture(costume ? FIGHTER_HEAD_TEXTURES[archetype] : null);
  useLayoutEffect(() => {
    if (costume) applyFighterTextures(costume, { color, normal, surface, head });
  }, [costume, color, normal, surface, head]);
  const hasFace = head !== null;
  useLayoutEffect(() => {
    if (costume) paintFighterInjuries(costume, injuries, hasFace);
  }, [costume, injuries, hasFace]);
}
