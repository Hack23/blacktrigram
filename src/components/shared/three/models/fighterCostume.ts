import * as THREE from "three";
import { PlayerArchetype } from "../../../../types/common";
import { KOREAN_COLORS as COLORS } from "../../../../types/constants";
import type { HandAnimationState } from "../../../../types/hand-animation";
import type { SkeletalRig } from "../../../../types/skeletal";
import { getArchetypeSkinTone } from "../../../../utils/colorUtils";
import type { FighterWeave } from "./fighterAtlas";
import { createFighterHead, getFighterHead, headScale, type FighterCostume } from "./fighterHead";
import { bindFighterRig, FIGHTER_FINGERS, FighterMeshGeometry, type ShellRow } from "./fighterMeshGeometry";

/** Color plus the atlas column that gives it creases, grain and shine. */
interface Fabric {
  readonly color: number;
  readonly weave: FighterWeave;
}

interface Costume {
  readonly jacket: Fabric;
  readonly panels: Fabric;
  readonly pants: Fabric;
  readonly accent: number;
  readonly build: number;
  readonly hem: number;
}

const fabric = (color: number, weave: FighterWeave): Fabric => ({ color, weave });

const COSTUMES: Readonly<Record<PlayerArchetype, Costume>> = {
  [PlayerArchetype.MUSA]: {
    jacket: fabric(COLORS.UI_STEEL_GRAY_DARK, "tech"), panels: fabric(COLORS.UI_STEEL_GRAY, "armor"),
    pants: fabric(COLORS.UI_DISABLED_BORDER, "tech"), accent: COLORS.ACCENT_GOLD, build: 1.07, hem: 0.09,
  },
  [PlayerArchetype.AMSALJA]: {
    jacket: fabric(COLORS.TRIGRAM_GON_PRIMARY, "cloth"), panels: fabric(COLORS.UI_DISABLED_FILL, "leather"),
    pants: fabric(COLORS.UI_DISABLED_BORDER, "cloth"), accent: COLORS.ACCENT_CYAN, build: 0.91, hem: 0.13,
  },
  [PlayerArchetype.HACKER]: {
    jacket: fabric(COLORS.UI_DISABLED_BORDER, "leather"), panels: fabric(COLORS.UI_STEEL_GRAY_DARK, "tech"),
    pants: fabric(COLORS.UI_BACKGROUND_LIGHT, "cloth"), accent: COLORS.TRIGRAM_TAE_PRIMARY, build: 0.96, hem: 0.07,
  },
  [PlayerArchetype.JEONGBO_YOWON]: {
    jacket: fabric(COLORS.UI_STEEL_GRAY_DARK, "cloth"), panels: fabric(COLORS.UI_DISABLED_BORDER, "cloth"),
    pants: fabric(COLORS.UI_DISABLED_FILL, "cloth"), accent: COLORS.TEXT_SECONDARY, build: 1, hem: 0.15,
  },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    jacket: fabric(COLORS.UI_DISABLED_BG, "leather"), panels: fabric(COLORS.UI_STEEL_GRAY_DARK, "leather"),
    pants: fabric(COLORS.UI_BACKGROUND_LIGHT, "cloth"), accent: COLORS.ACCENT_RED, build: 1.16, hem: 0.08,
  },
};

/** Matches bare hands to the photographic faces. */
const HAND_TINT = new THREE.Color(0.6, 0.46, 0.41);

type Offset = readonly [number, number, number];

const FOOT_OFFSET = { sole: -0.035, heel: -0.068, toe: 0.158 } as const;
const SOLE_CENTER = (FOOT_OFFSET.heel + FOOT_OFFSET.toe) / 2;
const SIDES = [
  { suffix: "L", sign: -1 },
  { suffix: "R", sign: 1 },
] as const;

function addTorso(body: FighterMeshGeometry, costume: Costume): void {
  const { build, jacket, hem, pants } = costume;
  const chestWidth = Math.abs(body.at("upper_arm_R").x) - 0.026;
  const waist = chestWidth * 0.76;
  const depth = 0.12 * build;
  const hips = body.at("hip_R").x + 0.064 * build;
  body.tube({ joints: ["pelvis", "spine_lower"], axis: "y", ...pants, capped: true, rings: [
    { center: body.at("pelvis", 0, -0.185), radius: [waist * 0.55, depth * 0.48], blend: 0, shade: 0.45 },
    { center: body.at("pelvis", 0, -0.14, -0.012), radius: [hips * 0.9, depth], blend: 0, shade: 0.72 },
    { center: body.at("pelvis", 0, -0.08, -0.012), radius: [hips, depth * 1.08], blend: 0 },
    { center: body.at("pelvis", 0, 0.018), radius: [waist, depth * 0.94], blend: 0.1 },
  ] });
  const upper = ["spine_middle", "spine_upper"] as const;
  body.tube({ joints: ["pelvis", "spine_middle"], axis: "y", ...jacket, profile: 0.82, rings: [
    { center: body.at("pelvis", 0, -hem), radius: [hips + 0.01, depth * 1.23], blend: 0, shade: 0.52 },
    { center: body.at("pelvis", 0, -hem + 0.012), radius: [hips + 0.012, depth * 1.24], blend: 0 },
    { center: body.at("pelvis"), radius: [waist + 0.016, depth * 1.08], blend: 0, shade: 0.65 },
    { center: body.at("pelvis", 0, 0.042), radius: [waist + 0.024, depth * 1.13], blend: 0.1 },
    { center: body.at("spine_lower"), radius: [waist, depth], blend: 0.3 },
    { center: body.at("spine_middle", 0, -0.045), radius: [chestWidth * 0.89, depth * 1.14], blend: 1 },
    { center: body.at("spine_upper", 0, -0.075), radius: [chestWidth, depth * 1.21], joints: upper, blend: 0.58, shade: 1.14 },
    { center: body.at("spine_upper", 0, 0.02), radius: [chestWidth * 1.04, depth], joints: upper, blend: 1 },
    { center: body.at("neck", 0, -0.004), radius: [0.1 * build, 0.092 * build], joints: upper, blend: 1, shade: 0.82 },
    { center: body.at("neck", 0, 0.02), radius: [0.082 * build, 0.08 * build], joints: upper, blend: 1, color: costume.panels.color },
    { center: body.at("neck", 0, 0.021), radius: [0.054 * build, 0.052 * build], joints: upper, blend: 1, shade: 0.35 },
  ] });
}

function addLimbs(
  body: FighterMeshGeometry,
  costume: Costume,
  shape: THREE.BufferGeometry,
  skin: number,
  bareHands: boolean,
): void {
  const { build, jacket, pants, panels, accent } = costume;
  for (const { suffix, sign } of SIDES) {
    const upper = `upper_arm_${suffix}`, elbow = `elbow_${suffix}`;
    const forearm = `forearm_${suffix}`, wrist = `wrist_${suffix}`, hand = `hand_${suffix}`;
    const hip = `hip_${suffix}`, thigh = `thigh_${suffix}`, knee = `knee_${suffix}`;
    const shin = `shin_${suffix}`, foot = `foot_${suffix}`;
    body.tube({ joints: [upper, elbow], axis: "x", ...jacket, rings: [
      { center: body.at(upper, -sign * 0.109, -0.035), radius: [0.054 * build, 0.074 * build], joints: ["spine_upper", upper], blend: 0 },
      { center: body.at(upper, -sign * 0.05, -0.024), radius: [0.072 * build, 0.084 * build], joints: ["spine_upper", upper], blend: 0.55 },
      { center: body.at(upper, sign * 0.01), radius: [0.099 * build, 0.094 * build], blend: 0, shade: 1.15 },
      { center: body.at(upper, sign * 0.066), radius: [0.093 * build, 0.091 * build], blend: 0 },
      { center: body.at(upper, sign * 0.115), radius: [0.072 * build, 0.076 * build], blend: 0 },
      { center: body.at(upper).lerp(body.at(elbow), 0.51), radius: [0.081 * build, 0.074 * build], blend: 0 },
      { center: body.at(elbow, -sign * 0.091), radius: [0.063 * build, 0.062 * build], blend: 0, shade: 0.72 },
      { center: body.at(elbow, -sign * 0.072), radius: [0.069 * build, 0.068 * build], blend: 0.06 },
      { center: body.at(elbow, -sign * 0.048), radius: [0.058 * build, 0.059 * build], blend: 0.2 },
      { center: body.at(elbow), radius: [0.056 * build, 0.056 * build], blend: 0.68, shade: 0.81 },
      { center: body.at(forearm), radius: [0.065 * build, 0.067 * build], blend: 1 },
    ] });
    body.tube({ joints: [elbow, forearm], axis: "x", ...panels, rings: [
      { center: body.at(forearm), radius: [0.065 * build, 0.067 * build], blend: 0 },
      { center: body.at(forearm, sign * 0.07), radius: [0.072 * build, 0.07 * build], blend: 1 },
      { center: body.at(wrist, -sign * 0.145), radius: [0.056 * build, 0.055 * build], blend: 1 },
      { center: body.at(wrist, -sign * 0.085), radius: [0.045 * build, 0.047 * build], blend: 1, shade: 0.72 },
      { center: body.at(wrist, -sign * 0.08), radius: [0.051 * build, 0.052 * build], blend: 1, color: COLORS.UI_BACKGROUND_MEDIUM },
      { center: body.at(wrist, -sign * 0.022), radius: [0.046 * build, 0.048 * build], blend: 1, color: COLORS.UI_BACKGROUND_MEDIUM },
      { center: body.at(wrist, -sign * 0.016), radius: [0.046 * build, 0.048 * build], blend: 1, color: accent },
      { center: body.at(wrist, -sign * 0.01), radius: [0.046 * build, 0.048 * build], blend: 1, color: accent },
      { center: body.at(wrist, sign * 0.012), radius: [0.035 * build, 0.039 * build], blend: 1, color: COLORS.UI_BACKGROUND_MEDIUM },
    ] });
    const palm: Fabric = bareHands ? fabric(new THREE.Color(skin).multiply(HAND_TINT).getHex(), "skin") : fabric(COLORS.UI_DISABLED_BORDER, "leather");
    body.detail({ joint: hand, geometry: shape, at: body.at(hand, sign * 0.012), size: [0.053, 0.027 * build, 0.046], ...palm });
    body.detail({ joint: hand, geometry: shape, at: body.at(hand, sign * 0.02, -0.014, -0.037), size: [0.036, 0.017, 0.016], ...palm });
    FIGHTER_FINGERS.forEach((finger, index) => {
      const joint = `${finger}_${suffix}`;
      const length = [0.028, 0.032, 0.029, 0.022][index];
      body.detail({ joint, geometry: shape, at: body.at(joint, sign * length * 0.62), size: [length, 0.013, 0.011], ...palm });
    });

    body.tube({ joints: [hip, thigh], axis: "y", ...pants, rings: [
      { center: body.at(hip, -sign * 0.057, 0.042), radius: [0.072 * build, 0.085 * build], joints: ["pelvis", hip], blend: 0 },
      { center: body.at(hip, -sign * 0.035, -0.018), radius: [0.1 * build, 0.11 * build], joints: ["pelvis", hip], blend: 0.42 },
      { center: body.at(thigh, 0, 0.035), radius: [0.1 * build, 0.106 * build], blend: 0.33 },
      { center: body.at(thigh, 0, -0.045), radius: [0.105 * build, 0.115 * build], blend: 1 },
      { center: body.at(thigh, 0, -0.15, 0.008), radius: [0.103 * build, 0.112 * build], blend: 1 },
      { center: body.at(knee, 0, 0.145, 0.009), radius: [0.085 * build, 0.091 * build], blend: 1 },
      { center: body.at(knee, 0, 0.108), radius: [0.09 * build, 0.094 * build], blend: 1, shade: 1.24 },
      { center: body.at(knee, 0, 0.079), radius: [0.076 * build, 0.08 * build], blend: 1, shade: 0.62 },
      { center: body.at(knee, 0, 0.055), radius: [0.082 * build, 0.086 * build], blend: 1 },
      { center: body.at(knee), radius: [0.073 * build, 0.081 * build], joints: [thigh, knee], blend: 0.58, shade: 0.81 },
      { center: body.at(shin), radius: [0.072 * build, 0.076 * build], joints: [thigh, knee], blend: 1 },
    ] });
    body.tube({ joints: [knee, shin], axis: "y", ...pants, rings: [
      { center: body.at(shin), radius: [0.072 * build, 0.076 * build], blend: 0 },
      { center: body.at(shin, 0, -0.09, -0.012), radius: [0.085 * build, 0.093 * build], blend: 1 },
      { center: body.at(shin, 0, -0.155, -0.015), radius: [0.083 * build, 0.088 * build], blend: 1 },
      { center: body.at(foot, 0, 0.18, -0.025), radius: [0.06 * build, 0.065 * build], blend: 1, shade: 0.62 },
      { center: body.at(foot, 0, 0.153, -0.025), radius: [0.064 * build, 0.067 * build], blend: 1 },
      { center: body.at(foot, 0, 0.08, -0.02), radius: [0.05 * build, 0.052 * build], joints: [shin, foot], blend: 0.6, shade: 0.75 },
    ] });
    const mid = SOLE_CENTER;
    const length = FOOT_OFFSET.toe - mid;
    body.tube({ joints: [foot, shin], axis: "y", color: COLORS.UI_BACKGROUND_MEDIUM, weave: "leather", capped: true, profile: 0.66, rings: [
      { center: body.at(foot, 0, FOOT_OFFSET.sole, mid), radius: [0.064 * build, length], blend: 0 },
      { center: body.at(foot, 0, -0.016, mid), radius: [0.067 * build, length + 0.003], blend: 0 },
      { center: body.at(foot, 0, -0.01, mid), radius: [0.065 * build, length], blend: 0, color: panels.color },
      { center: body.at(foot, 0, 0.024, mid), radius: [0.062 * build, length - 0.007], blend: 0, color: panels.color, shade: 0.66 },
      { center: body.at(foot, 0, 0.042, 0.029), radius: [0.057 * build, 0.091], blend: 0 },
      { center: body.at(foot, 0, 0.087, -0.012), radius: [0.059 * build, 0.068], blend: 0.52 },
      { center: body.at(foot, 0, 0.145, -0.023), radius: [0.069 * build, 0.072 * build], blend: 1, color: panels.color, shade: 0.62 },
      { center: body.at(foot, 0, 0.16, -0.023), radius: [0.07 * build, 0.073 * build], blend: 1 },
    ] });
  }
}

/** Headgear and eyewear; the face itself is the photographic skin from `fighterHead`. */
function addHeadgear(body: FighterMeshGeometry, shape: THREE.BufferGeometry, archetype: PlayerArchetype): void {
  const { accent, jacket, build, panels } = COSTUMES[archetype];
  const detail = (offset: Offset, size: Offset, { color, weave }: Fabric, roll = 0) =>
    body.detail({ joint: "head", geometry: shape, at: body.at("head", ...offset), size, color, weave, roll });
  const frame = fabric(COLORS.UI_BACKGROUND_MEDIUM, "armor");
  const face = headScale(build);
  switch (archetype) {
    case PlayerArchetype.MUSA:
      body.tube({ joints: ["head", "head"], axis: "y", ...panels, capped: true, rings: [
        { center: body.at("head", 0, 0.05, -0.004), radius: [0.1, 0.118], blend: 0, shade: 0.38 },
        { center: body.at("head", 0, 0.059, -0.004), radius: [0.101, 0.12], blend: 0, shade: 0.7 },
        { center: body.at("head", 0, 0.069, -0.004), radius: [0.095, 0.11], blend: 0 },
        { center: body.at("head", 0, 0.105, -0.004), radius: [0.086, 0.099], blend: 0 },
        { center: body.at("head", 0, 0.136, -0.004), radius: [0.06, 0.071], blend: 0 },
        { center: body.at("head", 0, 0.148, -0.004), radius: [0.03, 0.037], blend: 0 },
      ] });
      body.shell({ joints: ["head", "head"], ...panels, rows: [
        { center: body.at("head", 0, 0.062, -0.004), radius: [0.096, 0.111], opening: 1.3 },
        { center: body.at("head", 0, 0.02, -0.006), radius: [0.095, 0.108], opening: 1.36 },
        { center: body.at("head", 0, -0.02, -0.006), radius: [0.093, 0.104], opening: 1.75 },
        { center: body.at("head", 0, -0.045, -0.008), radius: [0.096, 0.107], opening: 1.95, shade: 0.7 },
      ] });
      detail([0, 0.082, 0.106], [0.022, 0.019, 0.014], fabric(accent, "skin"));
      for (const { sign } of SIDES) {
        detail([sign * 0.084 * face, 0.012, -0.02], [0.02, 0.042, 0.036], panels);
        detail([sign * 0.075 * face, -0.048, 0.03], [0.006, 0.05, 0.007], frame, sign * -0.12);
      }
      // Headset microphone
      detail([-0.05 * face, -0.066, 0.07], [0.034, 0.005, 0.005], frame);
      break;
    case PlayerArchetype.AMSALJA:
      body.shell({ joints: ["neck", "head"], ...jacket, rows: [
        { center: body.at("head", 0, 0.146, -0.012), radius: [0.016, 0.02], opening: 0, blend: 1 },
        { center: body.at("head", 0, 0.138, -0.008), radius: [0.05, 0.066], opening: 0, blend: 1 },
        { center: body.at("head", 0, 0.118, -0.002), radius: [0.079, 0.098], opening: 0, blend: 1 },
        { center: body.at("head", 0, 0.088, 0.002), radius: [0.096, 0.121], opening: 0.02, blend: 1 },
        { center: body.at("head", 0, 0.066, 0.002), radius: [0.102, 0.126], opening: 0.5, blend: 1 },
        { center: body.at("head", 0, 0.03, 0), radius: [0.106, 0.124], opening: 0.74, blend: 1 },
        { center: body.at("head", 0, -0.02, -0.002), radius: [0.108, 0.12], opening: 0.8, blend: 1 },
        { center: body.at("head", 0, -0.07, -0.002), radius: [0.108, 0.115], opening: 0.72, blend: 0.8 },
        { center: body.at("head", 0, -0.115, 0), radius: [0.116, 0.112], opening: 0.5, blend: 0.45 },
        { center: body.at("head", 0, -0.155, 0), radius: [0.145, 0.124], opening: 0.24, blend: 0.1, shade: 0.85 },
        { center: body.at("head", 0, -0.2, 0), radius: [0.18, 0.13], opening: 0.04, blend: 0, shade: 0.7 },
      ] });
      break;
    case PlayerArchetype.HACKER:
    case PlayerArchetype.JEONGBO_YOWON: {
      const isHacker = archetype === PlayerArchetype.HACKER;
      for (const { sign } of SIDES) {
        if (isHacker) {
          detail([sign * 0.035 * face, 0.011, 0.083], [0.034, 0.016, 0.011], fabric(COLORS.UI_BACKGROUND_DARK, "leather"), sign * 0.05);
          detail([sign * 0.035 * face, 0.025, 0.082], [0.036, 0.004, 0.013], frame, sign * -0.06);
        } else {
          // Slim browline frame; the eyes stay visible.
          detail([sign * 0.033 * face, 0.024, 0.086], [0.028, 0.0028, 0.006], frame);
          detail([sign * 0.033 * face, -0.002, 0.085], [0.024, 0.0014, 0.004], frame);
          detail([sign * 0.06 * face, 0.011, 0.076], [0.0018, 0.014, 0.004], frame);
          detail([sign * 0.009 * face, 0.011, 0.093], [0.0016, 0.012, 0.004], frame);
        }
        detail([sign * 0.073 * face, 0.021, 0.026], [0.004, 0.005, 0.056], frame);
      }
      detail([0, 0.018, 0.097], [0.011, 0.003, 0.004], frame);
      break;
    }
    default:
      break;
  }
}

/** Raised collars from the selection portraits: leather, lapels and high neck. */
function addCollar(body: FighterMeshGeometry, box: THREE.BufferGeometry, archetype: PlayerArchetype): void {
  const { accent, jacket, panels, build } = COSTUMES[archetype];
  if (archetype === PlayerArchetype.AMSALJA) return;
  const [height, opening, flare] = {
    [PlayerArchetype.MUSA]: [0.07, 0.35, 0.004],
    [PlayerArchetype.HACKER]: [0.118, 0.62, 0.03],
    [PlayerArchetype.JEONGBO_YOWON]: [0.07, 0.75, 0.006],
    [PlayerArchetype.JOJIK_POKRYEOKBAE]: [0.095, 0.7, 0.026],
  }[archetype];
  const ring = (y: number, spread: number, gap: number, shade = 1): ShellRow => ({
    center: body.at("neck", 0, y, -0.012), radius: [0.082 * build + spread, 0.084 * build + spread], opening: gap, blend: 1, shade,
  });
  body.shell({ joints: ["spine_upper", "spine_upper"], ...(archetype === PlayerArchetype.HACKER ? jacket : panels), rows: [
    ring(height, flare, opening + 0.16, 1.25),
    ring(height - 0.012, flare * 0.9, opening + 0.08),
    ring(height * 0.55, flare * 0.35, opening * 0.8),
    ring(0.012, 0.014, opening * 0.55, 0.75),
    ring(-0.02, 0.04, opening * 0.4, 0.6),
  ] });
  if (archetype !== PlayerArchetype.JEONGBO_YOWON) return;
  const chest = 0.135 * build;
  body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.6, color: accent, weave: "cloth", capped: true, rings: [
    { center: body.at("spine_upper", 0, -0.15, chest + 0.004), radius: [0.006, 0.008], blend: 0.35 },
    { center: body.at("spine_upper", 0, -0.06, chest + 0.004), radius: [0.034, 0.01], blend: 0.6 },
    { center: body.at("spine_upper", 0, 0.02, chest * 0.84), radius: [0.05, 0.014], blend: 1 },
    { center: body.at("neck", 0, 0.034, 0.066 * build), radius: [0.034, 0.016], blend: 1 },
  ] });
  body.detail({ joint: "spine_upper", geometry: box, at: body.at("spine_upper", 0, -0.06, chest + 0.022),
    size: [0.026, 0.16, 0.012], color: COLORS.UI_BACKGROUND_MEDIUM, weave: "cloth" });
  body.detail({ joint: "spine_upper", geometry: box, at: body.at("neck", 0, 0.004, 0.096 * build),
    size: [0.034, 0.03, 0.02], color: COLORS.UI_BACKGROUND_MEDIUM, weave: "cloth" });
}

function addTailoring(body: FighterMeshGeometry, box: THREE.BufferGeometry, archetype: PlayerArchetype): void {
  const { accent, panels, build } = COSTUMES[archetype];
  const isMusa = archetype === PlayerArchetype.MUSA;
  const isBrawler = archetype === PlayerArchetype.JOJIK_POKRYEOKBAE;
  const chest = 0.135 * build;
  for (const { suffix, sign } of SIDES) {
    const x = sign * build;
    if (isMusa) {
      body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.56, ...panels, capped: true, rings: [
        { center: body.at("spine_upper", x * 0.086, -0.172, chest), radius: [0.055, 0.018], blend: 0.28, shade: 0.5 },
        { center: body.at("spine_upper", x * 0.099, -0.136, chest), radius: [0.086, 0.036], blend: 0.42 },
        { center: body.at("spine_upper", x * 0.096, -0.064, chest), radius: [0.092, 0.041], blend: 0.66 },
        { center: body.at("spine_upper", x * 0.096, 0.018, chest * 0.79), radius: [0.083, 0.032], blend: 1 },
        { center: body.at("spine_upper", x * 0.126, 0.045, chest * 0.58), radius: [0.042, 0.016], blend: 1 },
      ] });
    } else {
      body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.54, ...panels, capped: true, rings: [
        { center: body.at("spine_upper", x * 0.009, -0.176, chest * 1.03), radius: [0.009, 0.008], blend: 0.25 },
        { center: body.at("spine_upper", x * 0.054, -0.072, chest * 1.07), radius: [isBrawler ? 0.039 : 0.024, 0.013], blend: 0.58 },
        { center: body.at("spine_upper", x * 0.094, 0.008, chest * 0.91), radius: [0.038, 0.017], blend: 0.95 },
        { center: body.at("spine_upper", x * 0.081, 0.059, chest * 0.6), radius: [0.02, 0.014], blend: 1 },
      ] });
    }
    const arm = `upper_arm_${suffix}`;
    // Armor stands proud of the sleeve; fabric yokes lie on it.
    const cap = isMusa ? build : build * 0.94;
    body.tube({ joints: [arm, arm], axis: "x", ...panels, profile: 0.81, capped: true, rings: [
      { center: body.at(arm, -sign * 0.054), radius: [0.069 * cap, 0.076 * cap], blend: 0 },
      { center: body.at(arm, sign * 0.006), radius: [0.11 * cap, 0.109 * cap], blend: 0 },
      { center: body.at(arm, sign * 0.079), radius: [0.1 * cap, 0.099 * cap], blend: 0 },
      { center: body.at(arm, sign * 0.112), radius: [0.09 * cap, 0.088 * cap], blend: 0, shade: 0.72 },
      { center: body.at(arm, sign * 0.117), radius: [0.068 * cap, 0.07 * cap], blend: 0, shade: 0.44 },
    ] });
    if (isMusa || isBrawler) {
      const knee = `knee_${suffix}`;
      body.tube({ joints: [`thigh_${suffix}`, knee], axis: "y", profile: 0.68, ...panels, capped: true, rings: [
        { center: body.at(knee, 0, 0.083, 0.053 * build), radius: [0.061 * build, 0.037], blend: 0, shade: 0.65 },
        { center: body.at(knee, 0, 0.045, 0.057 * build), radius: [0.074 * build, 0.049], blend: 0.18 },
        { center: body.at(knee, 0, -0.032, 0.058 * build), radius: [0.067 * build, 0.045], blend: 0.86 },
        { center: body.at(knee, 0, -0.087, 0.047 * build), radius: [0.045 * build, 0.03], blend: 1, shade: 0.53 },
      ] });
    }
  }
  const belt = body.at("hip_R").x + 0.078 * build;
  body.tube({ joints: ["pelvis", "pelvis"], axis: "y", profile: 0.8, color: COLORS.UI_BACKGROUND_MEDIUM, weave: "leather", rings: [
    { center: body.at("pelvis", 0, -0.062), radius: [belt, 0.151 * build], blend: 0 },
    { center: body.at("pelvis", 0, -0.056), radius: [belt + 0.004, 0.155 * build], blend: 0, shade: 1.8 },
    { center: body.at("pelvis", 0, -0.004), radius: [belt - 0.014, 0.14 * build], blend: 0 },
    { center: body.at("pelvis", 0, 0.002), radius: [belt - 0.03, 0.127 * build], blend: 0 },
  ] });
  body.detail({ joint: "pelvis", geometry: box, at: body.at("pelvis", 0, -0.03, 0.151 * build),
    size: [0.083, 0.053, 0.022], color: panels.color, weave: "armor" });
  for (let row = 0; row < 3; row++) {
    body.detail({ joint: "spine_upper", geometry: box, at: body.at("spine_upper", -0.105 * build, -0.059 - 0.013 * row, chest + (isMusa ? 0.042 : 0.006)),
      size: [0.035, 0.005, 0.008], color: accent });
  }
  // Shoulder-side patch stays legible when the fighters face each other.
  body.detail({ joint: "upper_arm_L", geometry: box, at: body.at("upper_arm_L", -0.063, 0.007, 0.102 * build),
    size: [0.052, 0.019, 0.014], color: accent, roll: 0.15 });
}

/** Generates the roster costume in bind space and binds it to the existing pose rig. */
export function createFighterCostume(rig: SkeletalRig, archetype: PlayerArchetype, mobile: boolean): FighterCostume {
  const bind = bindFighterRig(rig);
  const body = new FighterMeshGeometry(bind.indices, bind.positions, mobile ? 8 : 16);
  const shape = new THREE.SphereGeometry(1, mobile ? 8 : 12, mobile ? 6 : 8);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const skin = getArchetypeSkinTone(archetype);
  try {
    addTorso(body, COSTUMES[archetype]);
    addLimbs(body, COSTUMES[archetype], shape, skin, archetype === PlayerArchetype.JEONGBO_YOWON || archetype === PlayerArchetype.JOJIK_POKRYEOKBAE);
    addHeadgear(body, shape, archetype);
    addCollar(body, box, archetype);
    addTailoring(body, box, archetype);
    const mesh = new THREE.SkinnedMesh(body.finish(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.72, metalness: 0.06,
    }));
    mesh.name = `fighter-costume-${archetype}`;
    mesh.add(bind.root);
    mesh.bind(new THREE.Skeleton(bind.bones));
    // The small fixed roster can lunge past the bind-pose frustum bounds.
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(createFighterHead(bind, mesh.skeleton, archetype, COSTUMES[archetype].build, mobile));
    return mesh;
  } finally {
    shape.dispose();
    box.dispose();
  }
}

/** Releases body, head and skeleton. Streamed textures belong to their hook. */
export function disposeFighterCostume(costume: FighterCostume): void {
  for (const part of [costume, getFighterHead(costume)]) {
    part?.geometry.dispose();
    part?.material.dispose();
  }
  costume.skeleton.dispose();
}

/** Lowest sole height and optional shadow center in world or fighter-local space. */
export function getBootSupportHeight(
  foot: THREE.Bone,
  point: THREE.Vector3,
  contact?: THREE.Vector3,
  worldToFighter?: THREE.Matrix4,
): number {
  point.set(0, FOOT_OFFSET.sole, FOOT_OFFSET.heel).applyMatrix4(foot.matrixWorld);
  if (worldToFighter) point.applyMatrix4(worldToFighter);
  const heel = point.y;
  contact?.copy(point);
  point.set(0, FOOT_OFFSET.sole, FOOT_OFFSET.toe).applyMatrix4(foot.matrixWorld);
  if (worldToFighter) point.applyMatrix4(worldToFighter);
  const toe = point.y;
  contact?.lerp(point, 0.5);
  return Math.min(heel, toe);
}

/** Copies the sampled animation pose into the mesh's independent skin rig. */
export function updateFighterCostume(
  mesh: THREE.SkinnedMesh,
  rig: SkeletalRig,
  leftHand: HandAnimationState,
  rightHand: HandAnimationState,
): void {
  for (const bone of mesh.skeleton.bones) {
    const source = rig.bones.get(bone.name);
    if (!source) continue;
    // Keep costume segments at bind length; only the root can translate.
    // Legacy clips also contain independent screen-sized ankle offsets.
    bone.position.copy(source.parent ? source.restPosition : source.position);
    bone.rotation.copy(source.rotation);
  }
  for (const { suffix, sign } of SIDES) {
    const { currentFingerCurl, currentFingerSpread } = suffix === "L" ? leftHand : rightHand;
    FIGHTER_FINGERS.forEach((finger, index) => {
      const bone = mesh.skeleton.getBoneByName(`${finger}_${suffix}`);
      if (!bone) return;
      const spread = index < 2 ? currentFingerSpread.indexMiddle : currentFingerSpread.ringPinky;
      bone.rotation.set(0, -sign * (index - 1.5) * 0.23 * spread, -sign * currentFingerCurl[finger] * 1.6);
    });
  }
}
