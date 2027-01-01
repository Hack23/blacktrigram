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

/**
 * Per-face relief baked from the skin itself (see
 * `scripts/generate_fighter_heads.ts`): a tangent-space normal map and the
 * red/green/blue occlusion, roughness and metalness channels. The face used
 * to be the only surface on a fighter without any of these, which is why it
 * read as a flat printed mask under the arena lights.
 */
export const FIGHTER_HEAD_RELIEF_TEXTURES: Readonly<Record<PlayerArchetype, {
  readonly normal: string;
  readonly surface: string;
}>> = {
  [PlayerArchetype.MUSA]: {
    normal: "/assets/visual/fighters/head_musa_normal.webp",
    surface: "/assets/visual/fighters/head_musa_orm.webp",
  },
  [PlayerArchetype.AMSALJA]: {
    normal: "/assets/visual/fighters/head_amsalja_normal.webp",
    surface: "/assets/visual/fighters/head_amsalja_orm.webp",
  },
  [PlayerArchetype.HACKER]: {
    normal: "/assets/visual/fighters/head_hacker_normal.webp",
    surface: "/assets/visual/fighters/head_hacker_orm.webp",
  },
  [PlayerArchetype.JEONGBO_YOWON]: {
    normal: "/assets/visual/fighters/head_jeongbo_yowon_normal.webp",
    surface: "/assets/visual/fighters/head_jeongbo_yowon_orm.webp",
  },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    normal: "/assets/visual/fighters/head_jojik_pokryeokbae_normal.webp",
    surface: "/assets/visual/fighters/head_jojik_pokryeokbae_orm.webp",
  },
};

export interface FighterTextures {
  readonly color: THREE.Texture | null;
  readonly normal: THREE.Texture | null;
  readonly surface: THREE.Texture | null;
  readonly head: THREE.Texture | null;
  /** Tangent-space relief derived from the face image. */
  readonly headNormal: THREE.Texture | null;
  /** Red occlusion, green roughness, blue metalness of the face. */
  readonly headSurface: THREE.Texture | null;
}

/** The atlas averages 80% gray; this keeps the tint as bright as the plain color. */
const ATLAS_GAIN = 1.25;
const UNHURT: readonly Injury[] = [];
const PLAIN_SURFACE = { roughness: 0.72, metalness: 0.06 } as const;
/** Matte dielectric skin until the face ORM map arrives. */
const PLAIN_HEAD = { roughness: 0.58, metalness: 0 } as const;
const COLOR_WRAP = { wrapT: THREE.RepeatWrapping } as const;
const DATA_WRAP = { wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace } as const;

/** Applies whatever has arrived; every missing map leaves its plain fallback. */
export function applyFighterTextures(costume: FighterCostume, textures: FighterTextures): void {
  const { color, normal, surface, head: face, headNormal, headSurface } = textures;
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
  // Relief maps are only useful on top of their own color bake: if the face
  // has not streamed in yet (or failed), leave the plain sculpted fallback.
  head.normalMap = face ? headNormal : null;
  head.aoMap = face ? headSurface : null;
  head.roughnessMap = face ? headSurface : null;
  head.roughness = face && headSurface ? 1 : PLAIN_HEAD.roughness;
  head.metalness = PLAIN_HEAD.metalness;
  head.needsUpdate = true;
}

/** Desktop streams the fabric and face relief; mobile keeps color and face. */
export function useFighterAppearance(
  costume: FighterCostume | null,
  archetype: PlayerArchetype,
  isMobile: boolean,
  injuries: readonly Injury[] = UNHURT,
): void {
  const hasRelief = costume !== null && !isMobile;
  const relief = FIGHTER_HEAD_RELIEF_TEXTURES[archetype];
  const color = useStreamedTexture(costume ? FIGHTER_MATERIAL_TEXTURES.color : null, COLOR_WRAP);
  const normal = useStreamedTexture(hasRelief ? FIGHTER_MATERIAL_TEXTURES.normal : null, DATA_WRAP);
  const surface = useStreamedTexture(hasRelief ? FIGHTER_MATERIAL_TEXTURES.surface : null, DATA_WRAP);
  const head = useStreamedTexture(costume ? FIGHTER_HEAD_TEXTURES[archetype] : null);
  const headNormal = useStreamedTexture(hasRelief ? relief.normal : null, DATA_WRAP);
  const headSurface = useStreamedTexture(hasRelief ? relief.surface : null, DATA_WRAP);
  useLayoutEffect(() => {
    if (costume) applyFighterTextures(costume, { color, normal, surface, head, headNormal, headSurface });
  }, [costume, color, normal, surface, head, headNormal, headSurface]);
  const hasFace = head !== null;
  useLayoutEffect(() => {
    if (costume) paintFighterInjuries(costume, injuries, hasFace);
  }, [costume, injuries, hasFace]);
}
