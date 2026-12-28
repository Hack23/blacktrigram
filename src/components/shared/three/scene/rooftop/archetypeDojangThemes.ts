/**
 * Per-archetype dojang arena themes for Black Trigram (흑괘).
 *
 * Each opponent archetype fights in its own signature location with bespoke
 * backdrop/floor textures, lighting colors, ambient haze, and neon signage.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 원형별도장테마
 */

import { PlayerArchetype } from "../../../../../types/common";
import { KOREAN_COLORS } from "../../../../../types/constants/colors";

export interface DojangTextures {
  readonly skyline: string;
  readonly floor: string;
  readonly wall: string;
}

export interface DojangLighting {
  readonly hemisphereSky: number;
  readonly hemisphereGround: number;
  readonly hemisphereIntensity: number;
  readonly keyColor: number;
  readonly keyIntensity: number;
  readonly cityRimColor: number;
  readonly cityRimIntensity: number;
  readonly neonRimColor: number;
  readonly neonRimIntensity: number;
}

export interface DojangSignageTheme {
  /** Primary neon sign color (hex). */
  readonly primaryColor: number;
  /** Accent neon sign color (hex). */
  readonly accentColor: number;
  /** Short Hangul motto representing the archetype's dojang. */
  readonly mottoKorean: string;
  /** English translation of the motto. */
  readonly mottoEnglish: string;
}

export interface ArchetypeDojangTheme {
  readonly archetype: PlayerArchetype;
  readonly nameKorean: string;
  readonly nameEnglish: string;
  readonly textures: DojangTextures;
  /** Distant haze / fallback backdrop color while the panorama loads. */
  readonly hazeColor: number;
  /** Whether the arena has outdoor rain streaks. */
  readonly hasRain: boolean;
  /** Whether air-traffic lights drift across the background. */
  readonly hasAirTraffic: boolean;
  readonly lighting: DojangLighting;
  readonly signage: DojangSignageTheme;
}

const DEFAULT_WALL_TEXTURE = "/assets/visual/bg/rooftop/rooftop_bulkhead_wall.webp";

export const ARCHETYPE_DOJANG_THEMES: Readonly<Record<PlayerArchetype, ArchetypeDojangTheme>> = {
  [PlayerArchetype.AMSALJA]: {
    archetype: PlayerArchetype.AMSALJA,
    nameKorean: "비 내리는 네온 옥상",
    nameEnglish: "Neon Rain Rooftop",
    textures: {
      skyline: "/assets/visual/bg/rooftop/seoul_skyline_panorama.webp",
      floor: "/assets/visual/bg/rooftop/rooftop_floor_tile.webp",
      wall: DEFAULT_WALL_TEXTURE,
    },
    hazeColor: 0x0b2226,
    hasRain: true,
    hasAirTraffic: true,
    lighting: {
      hemisphereSky: 0xcfe6ee,
      hemisphereGround: KOREAN_COLORS.UI_STEEL_GRAY_DARK,
      hemisphereIntensity: 1.45,
      keyColor: 0xfff4e2,
      keyIntensity: 2.3,
      cityRimColor: KOREAN_COLORS.PRIMARY_CYAN,
      cityRimIntensity: 2.0,
      neonRimColor: KOREAN_COLORS.PRIMARY_RED,
      neonRimIntensity: 1.5,
    },
    signage: {
      primaryColor: KOREAN_COLORS.PRIMARY_CYAN,
      accentColor: KOREAN_COLORS.PRIMARY_RED,
      mottoKorean: "암살",
      mottoEnglish: "Shadow Strike",
    },
  },
  [PlayerArchetype.MUSA]: {
    archetype: PlayerArchetype.MUSA,
    nameKorean: "달빛 궁궐 옥상 도장",
    nameEnglish: "Moonlit Palace Roof",
    textures: {
      skyline: "/assets/visual/bg/dojang/musa/panorama.png",
      floor: "/assets/visual/bg/dojang/musa/floor.png",
      wall: "/assets/visual/bg/dojang/musa/wall.png",
    },
    hazeColor: 0x0e1928,
    hasRain: true,
    hasAirTraffic: false,
    lighting: {
      hemisphereSky: 0xb8cde8,
      hemisphereGround: 0x2a1f1c,
      hemisphereIntensity: 1.4,
      keyColor: 0xffe8c2,
      keyIntensity: 2.35,
      cityRimColor: 0xd9a441,
      cityRimIntensity: 1.9,
      neonRimColor: KOREAN_COLORS.PRIMARY_RED,
      neonRimIntensity: 1.35,
    },
    signage: {
      primaryColor: 0xffd166,
      accentColor: KOREAN_COLORS.PRIMARY_RED,
      mottoKorean: "무도",
      mottoEnglish: "Way of Honor",
    },
  },
  [PlayerArchetype.HACKER]: {
    archetype: PlayerArchetype.HACKER,
    nameKorean: "복층 해커 펜트하우스",
    nameEnglish: "Cyberpunk Hacker Penthouse",
    textures: {
      skyline: "/assets/visual/bg/dojang/hacker/panorama.png",
      floor: "/assets/visual/bg/dojang/hacker/floor.png",
      wall: "/assets/visual/bg/dojang/hacker/wall.png",
    },
    hazeColor: 0x06131f,
    hasRain: false,
    hasAirTraffic: true,
    lighting: {
      hemisphereSky: 0x9be7ff,
      hemisphereGround: 0x101820,
      hemisphereIntensity: 1.5,
      keyColor: 0xdbf4ff,
      keyIntensity: 2.2,
      cityRimColor: 0x00e5ff,
      cityRimIntensity: 2.2,
      neonRimColor: 0x00ff9c,
      neonRimIntensity: 1.6,
    },
    signage: {
      primaryColor: 0x00e5ff,
      accentColor: 0x00ff9c,
      mottoKorean: "해킹",
      mottoEnglish: "Cyber Breach",
    },
  },
  [PlayerArchetype.JEONGBO_YOWON]: {
    archetype: PlayerArchetype.JEONGBO_YOWON,
    nameKorean: "비밀 작전 지휘 데크",
    nameEnglish: "Tactical Command Deck",
    textures: {
      skyline: "/assets/visual/bg/dojang/jeongbo_yowon/panorama.png",
      floor: "/assets/visual/bg/dojang/jeongbo_yowon/floor.png",
      wall: "/assets/visual/bg/dojang/jeongbo_yowon/wall.png",
    },
    hazeColor: 0x0f1a24,
    hasRain: true,
    hasAirTraffic: true,
    lighting: {
      hemisphereSky: 0xc2d4e6,
      hemisphereGround: 0x1d232a,
      hemisphereIntensity: 1.4,
      keyColor: 0xeef3f8,
      keyIntensity: 2.25,
      cityRimColor: 0x5ca4d9,
      cityRimIntensity: 2.0,
      neonRimColor: 0xffa726,
      neonRimIntensity: 1.3,
    },
    signage: {
      primaryColor: 0x5ca4d9,
      accentColor: 0xffa726,
      mottoKorean: "작전",
      mottoEnglish: "Black Ops",
    },
  },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    archetype: PlayerArchetype.JOJIK_POKRYEOKBAE,
    nameKorean: "지하 부두 투기장",
    nameEnglish: "Underground Dock Pit",
    textures: {
      skyline: "/assets/visual/bg/dojang/jojik_pokryeokbae/panorama.png",
      floor: "/assets/visual/bg/dojang/jojik_pokryeokbae/floor.png",
      wall: "/assets/visual/bg/dojang/jojik_pokryeokbae/wall.png",
    },
    hazeColor: 0x1c1218,
    hasRain: true,
    hasAirTraffic: false,
    lighting: {
      hemisphereSky: 0xd9b8a6,
      hemisphereGround: 0x1f1715,
      hemisphereIntensity: 1.35,
      keyColor: 0xffd1a3,
      keyIntensity: 2.35,
      cityRimColor: 0xff6b2b,
      cityRimIntensity: 2.0,
      neonRimColor: 0xd81b60,
      neonRimIntensity: 1.7,
    },
    signage: {
      primaryColor: 0xff6b2b,
      accentColor: 0xd81b60,
      mottoKorean: "투기",
      mottoEnglish: "Syndicate Pit",
    },
  },
};

export function getDojangTheme(archetype?: PlayerArchetype): ArchetypeDojangTheme {
  return ARCHETYPE_DOJANG_THEMES[archetype ?? PlayerArchetype.AMSALJA];
}
