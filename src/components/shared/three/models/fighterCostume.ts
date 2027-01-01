import * as THREE from "three";
import { PlayerArchetype } from "../../../../types/common";
import { KOREAN_COLORS as COLORS } from "../../../../types/constants";
import type { HandAnimationState } from "../../../../types/hand-animation";
import type { SkeletalRig } from "../../../../types/skeletal";
import { getArchetypeSkinTone } from "../../../../utils/colorUtils";
import { FIGHTER_FOOT_SOLE_OFFSET_Y } from "../../../../utils/characterScaling";
import { FIGHTER_COSTUME_BUILD } from "../../../../data/archetypePhysicalAttributes";
import type { FighterWeave } from "./fighterAtlas";
import { ARCHETYPE_ACCENT_COLORS, createFighterAccents, getFighterAccents, type FighterAccentMesh } from "./fighterAccents";
import { createFighterHead, getFighterHead, headScale, skullSection, skullSurfacePoint, type FighterCostume } from "./fighterHead";
import {
  COSTUME_HEMS,
  collarFrontDepth,
  collarProfile,
  hackerVisorBottom,
  hackerVisorTop,
  HACKER_VISOR,
  helmetBrowProfile,
  helmetProfile,
  hoodProfile,
  type ProfileRow,
} from "./fighterHeadgear";
import {
  createTorsoGarment,
  JACKET_PROFILE,
  sectionFrontDepth,
  sectionHalfWidth,
  sectionPointAtX,
  type TorsoGarment,
} from "./fighterGarment";
import { bindFighterRig, FIGHTER_FINGERS, FINGER_SEGMENTS, FighterMeshGeometry, getFighterGeometryTier, type ShellRow } from "./fighterMeshGeometry";

/** Shared primitives that `detail()` clones; `small` keeps tiny parts cheap. */
type Pair = readonly [number, number];

interface DetailShapes {
  readonly sphere: THREE.BufferGeometry;
  readonly small: THREE.BufferGeometry;
  /** Low-poly nub for knuckles and other sub-2 cm bumps. */
  readonly nub: THREE.BufferGeometry;
  readonly box: THREE.BufferGeometry;
}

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

/**
 * Cloth tones as sRGB hex, midtone and saturated.
 *
 * Vertex tints multiply the shared atlas, whose weave averages 80% gray, and
 * the shaded rings then scale the result down again. The UI panel grays used
 * before (0x2a2a3e and darker) consumed over half the albedo before lighting
 * and rendered as near-black cloth, so the palette carries its own midtones.
 */
const CLOTH = {
  // Steel tunic over indigo trousers, gold trim (무사). Trouser tones sit a
  // step lighter than the first pass: against the dark arena floor and near-
  // black boots the old pants rendered as one silhouette with the legs
  // merged together, so the two legs (and the boot below the hem) need the
  // luminance gap to read as separate garments.
  musaJacket: 0x4f6280, musaPanels: 0x8a9cb2, musaPants: 0x4a5c7e,
  // Moss-dyed linen with dark leather guards (암살자).
  amsaljaJacket: 0x44796a, amsaljaPanels: 0x2c4a43, amsaljaPants: 0x4c5c50,
  // Teal techwear shell over graphite cargo trousers (해커).
  hackerJacket: 0x2f7d90, hackerPanels: 0x1f4d5e, hackerPants: 0x46566a,
  // Slate suit with a pale shirt (정보요원).
  jeongboJacket: 0x556583, jeongboPanels: 0x394352, jeongboPants: 0x506073,
  // Worn oxblood leather and charcoal cargo (조직폭력배).
  jojikJacket: 0x5a453d, jojikPanels: 0x766b64, jojikPants: 0x4b525e,
  // Shared hardware and leather tones (still readable against the floor).
  gloveBrown: 0x5c4a3f, gloveCharcoal: 0x3c4048, gloveSlate: 0x4d5665,
  wrapLinen: 0x9a9488, bootLeather: 0x4a3f37, bootCharcoal: 0x33373f,
  bootBrown: 0x55463c, hardwareSteel: 0x7c8798, hardwareDark: 0x3d4a57,
  frame: 0x39424c,
} as const;

export const COSTUMES: Readonly<Record<PlayerArchetype, Costume>> = {
  [PlayerArchetype.MUSA]: {
    jacket: fabric(CLOTH.musaJacket, "tech"), panels: fabric(CLOTH.musaPanels, "armor"),
    // Trousers use the cloth weave, not tech: the tech column's webbing rows
    // repeat every ~22 cm and landed across the trouser legs as raised strap
    // bands (visible as stacked rings in the belt-down screenshots). The
    // jacket and sleeves keep tech, where webbing belongs.
    pants: fabric(CLOTH.musaPants, "cloth"), accent: ARCHETYPE_ACCENT_COLORS[PlayerArchetype.MUSA], build: FIGHTER_COSTUME_BUILD[PlayerArchetype.MUSA], hem: COSTUME_HEMS[PlayerArchetype.MUSA],
  },
  [PlayerArchetype.AMSALJA]: {
    jacket: fabric(CLOTH.amsaljaJacket, "cloth"), panels: fabric(CLOTH.amsaljaPanels, "leather"),
    pants: fabric(CLOTH.amsaljaPants, "cloth"), accent: ARCHETYPE_ACCENT_COLORS[PlayerArchetype.AMSALJA], build: FIGHTER_COSTUME_BUILD[PlayerArchetype.AMSALJA], hem: COSTUME_HEMS[PlayerArchetype.AMSALJA],
  },
  [PlayerArchetype.HACKER]: {
    jacket: fabric(CLOTH.hackerJacket, "tech"), panels: fabric(CLOTH.hackerPanels, "armor"),
    // Cloth trousers for the same reason as Musa above: no webbing rows
    // strapping the legs every 22 cm.
    pants: fabric(CLOTH.hackerPants, "cloth"), accent: ARCHETYPE_ACCENT_COLORS[PlayerArchetype.HACKER], build: FIGHTER_COSTUME_BUILD[PlayerArchetype.HACKER], hem: COSTUME_HEMS[PlayerArchetype.HACKER],
  },
  [PlayerArchetype.JEONGBO_YOWON]: {
    jacket: fabric(CLOTH.jeongboJacket, "cloth"), panels: fabric(CLOTH.jeongboPanels, "cloth"),
    pants: fabric(CLOTH.jeongboPants, "cloth"), accent: ARCHETYPE_ACCENT_COLORS[PlayerArchetype.JEONGBO_YOWON], build: FIGHTER_COSTUME_BUILD[PlayerArchetype.JEONGBO_YOWON], hem: COSTUME_HEMS[PlayerArchetype.JEONGBO_YOWON],
  },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    jacket: fabric(CLOTH.jojikJacket, "leather"), panels: fabric(CLOTH.jojikPanels, "leather"),
    pants: fabric(CLOTH.jojikPants, "cloth"), accent: ARCHETYPE_ACCENT_COLORS[PlayerArchetype.JOJIK_POKRYEOKBAE], build: FIGHTER_COSTUME_BUILD[PlayerArchetype.JOJIK_POKRYEOKBAE], hem: COSTUME_HEMS[PlayerArchetype.JOJIK_POKRYEOKBAE],
  },
};

/**
 * Bare hands are slightly more weathered than the face, not a different skin
 * colour: the old 0.6/0.46/0.41 multiplier rendered them ~40% darker than
 * the photographic face (dark gloves on a bare-handed fighter).
 */
const HAND_TINT = new THREE.Color(0.88, 0.84, 0.82);

type Offset = readonly [number, number, number];

const FOOT_OFFSET = { sole: -FIGHTER_FOOT_SOLE_OFFSET_Y, heel: -0.08, toe: 0.185 } as const;
const SOLE_CENTER = (FOOT_OFFSET.heel + FOOT_OFFSET.toe) / 2;

/**
 * Finger flexion at full curl, split across the proximal and distal bones
 * (radians). The distal joint keeps bending after the knuckle so the tips
 * tuck against the palm instead of stopping at a right angle.
 */
export const FINGER_CURL_SPLIT = { proximal: 1.55, distal: 2.5 } as const;

/** Thumb motion at full curl (radians): sweep across, tip fold, palmar press. */
export const THUMB_CURL = { wrap: 1.15, tip: 0.75, palmarTilt: 0.45 } as const;
const SIDES = [
  { suffix: "L", sign: -1 },
  { suffix: "R", sign: 1 },
] as const;

/** Surfaces of one hand: palm face, glove back, exposed tips, thumb. */
interface HandStyle {
  readonly palm: Fabric;
  readonly back: Fabric;
  readonly tip: Fabric;
  readonly thumb: Fabric;
}

/** Gloves, wraps and tape per roster member, resolved against skin tone. */
function getHandStyle(archetype: PlayerArchetype, skin: number): HandStyle {
  const bare = fabric(new THREE.Color(skin).multiply(HAND_TINT).getHex(), "skin");
  switch (archetype) {
    case PlayerArchetype.MUSA:
      // Tactical gloves with an armor-weave knuckle plate.
      return {
        palm: fabric(CLOTH.gloveBrown, "leather"),
        back: fabric(CLOTH.hardwareSteel, "armor"),
        tip: fabric(CLOTH.gloveBrown, "leather"),
        thumb: fabric(CLOTH.gloveBrown, "leather"),
      };
    case PlayerArchetype.AMSALJA:
      // Cloth hand wraps (붕대) up the wrist for silent grip work.
      return {
        palm: fabric(CLOTH.wrapLinen, "cloth"),
        back: fabric(CLOTH.wrapLinen, "cloth"),
        tip: fabric(CLOTH.wrapLinen, "cloth"),
        thumb: fabric(CLOTH.wrapLinen, "cloth"),
      };
    case PlayerArchetype.HACKER:
      // Fingerless gloves: leather palm, tech back, bare fingertips.
      return {
        palm: fabric(CLOTH.gloveCharcoal, "leather"),
        back: fabric(CLOTH.hardwareDark, "tech"),
        tip: bare,
        thumb: bare,
      };
    case PlayerArchetype.JEONGBO_YOWON:
      return { palm: bare, back: bare, tip: bare, thumb: bare };
    case PlayerArchetype.JOJIK_POKRYEOKBAE:
    default:
      // Taped fists (주먹기 탭): red wrap over the knuckles, bare tips.
      return {
        palm: bare,
        back: fabric(COLORS.ACCENT_RED, "cloth"),
        tip: bare,
        thumb: bare,
      };
  }
}

/** Footwear per archetype: layered sole, ankle height and reinforcements. */
interface Footwear {
  /** Rubber slab that carries the ground contact plane. */
  readonly outsole: number;
  /** Stripe between outsole and upper; the read that says "boot". */
  readonly midsole: number;
  readonly upper: Fabric;
  /** Top ring color; doubles as the padded collar. */
  readonly collar: number;
  /** Height of the boot collar. The trouser hem overlaps the shaft below
   * this height (see the cuff stations in `addLimbs`), so the collar ring
   * itself is mostly covered and the shaft below the hem needs its own
   * read: the strap band. */
  readonly shaft: number;
  /** Buckle strap around the shaft, visible between hem and foot. */
  readonly strap: Fabric;
  readonly toeCap?: Fabric;
  /** Rows of laces across the instep (0 = slip-on). */
  readonly laceRows: number;
}

const FOOTWEAR: Readonly<Record<PlayerArchetype, Footwear>> = {
  [PlayerArchetype.MUSA]: {
    outsole: 0x23262c,
    midsole: CLOTH.hardwareSteel,
    upper: fabric(CLOTH.bootLeather, "leather"),
    collar: COLORS.ACCENT_GOLD,
    shaft: 0.185,
    strap: fabric(CLOTH.gloveSlate, "armor"),
    toeCap: fabric(CLOTH.gloveSlate, "armor"),
    laceRows: 2,
  },
  [PlayerArchetype.AMSALJA]: {
    outsole: 0x23262c,
    midsole: 0x2c3138,
    upper: fabric(CLOTH.bootCharcoal, "cloth"),
    collar: CLOTH.bootCharcoal,
    shaft: 0.14,
    strap: fabric(CLOTH.hardwareDark, "cloth"),
    laceRows: 0,
  },
  [PlayerArchetype.HACKER]: {
    outsole: 0x23262c,
    midsole: COLORS.TRIGRAM_TAE_PRIMARY,
    upper: fabric(CLOTH.bootCharcoal, "tech"),
    collar: COLORS.TRIGRAM_TAE_PRIMARY,
    shaft: 0.17,
    strap: fabric(CLOTH.hardwareDark, "tech"),
    laceRows: 3,
  },
  [PlayerArchetype.JEONGBO_YOWON]: {
    outsole: 0x23262c,
    midsole: 0x2c3138,
    upper: fabric(CLOTH.bootBrown, "leather"),
    collar: CLOTH.bootBrown,
    shaft: 0.14,
    strap: fabric(CLOTH.bootLeather, "leather"),
    laceRows: 0,
  },
  [PlayerArchetype.JOJIK_POKRYEOKBAE]: {
    outsole: 0x23262c,
    midsole: CLOTH.bootLeather,
    upper: fabric(CLOTH.bootBrown, "leather"),
    collar: COLORS.ACCENT_RED,
    shaft: 0.17,
    strap: fabric(CLOTH.gloveCharcoal, "leather"),
    toeCap: fabric(CLOTH.gloveSlate, "armor"),
    laceRows: 2,
  },
};

/**
 * Lace row centres on the instep face, ordered ankle → toe. The instep front
 * runs from (y 0.036, z 0.116) at the toe box up/back to (y 0.075, z 0.051)
 * at the shaft blend in `addFoot`; each row centre sits ~2 mm proud of that
 * line. The old rows were authored against a steeper instep and the top row
 * floated ~9 mm above the boot as a stray tick.
 */
const LACE_ROWS: readonly Offset[] = [
  [0, 0.073, 0.055],
  [0, 0.062, 0.073],
  [0, 0.05, 0.093],
];

/**
 * Emits the torso garment and returns it for detail placement.
 *
 * The rings themselves live in `createTorsoGarment` (fighterGarment) so the
 * emissive layer resolves the same cloth instead of restating it.
 */
function addTorso(body: FighterMeshGeometry, costume: Costume, archetype: PlayerArchetype): TorsoGarment {
  const { jacket, hem, pants, panels } = costume;
  const { pelvisRings, jacketRings, garment } = createTorsoGarment(
    (name, x, y, z) => body.at(name, x, y, z),
    archetype,
    hem,
    panels.color,
  );
  body.tube({ joints: ["pelvis", "spine_lower"], axis: "y", ...pants, capped: true, rings: pelvisRings });
  body.tube({
    joints: ["pelvis", "spine_middle"], axis: "y", ...jacket, profile: JACKET_PROFILE,
    rings: jacketRings,
  });
  return garment;
}

/**
 * Palm, knuckles, thumb and two-segment fingers of one hand.
 *
 * The knuckle ridge and thenar pad stay on the hand bone while the fingers
 * curl on their proximal and distal bones, so a fist closes like a fist:
 * knuckles out, fingertips tucked against the palm, thumb wrapped over.
 */
function addHand(
  body: FighterMeshGeometry,
  shapes: DetailShapes,
  suffix: string,
  sign: number,
  style: HandStyle,
  build: number,
): void {
  const hand = `hand_${suffix}`;
  const thumb = `thumb_${suffix}`;
  const thumbTip = `thumb2_${suffix}`;
  const bare = style.tip.weave === "skin";
  const nail = new THREE.Color(style.tip.color).lerp(new THREE.Color(0xf0d2c8), 0.4).getHex();
  const seam = CLOTH.gloveCharcoal;
  /**
   * Metacarpal block: a tapered tube from the wrist to the knuckle line.
   *
   * The palm used to be three overlapping ellipsoids (slab, heel, back plate),
   * which is why a closed fist read as stacked discs with a visible step at the
   * wrist. One tube from the wrist to just past the knuckles gives the hand a
   * single continuous silhouette — narrow at the wrist, widest at the knuckles,
   * flattened through the palm — and closes into the wrist cuff so there is no
   * seam between sleeve and hand.
   */
  // The hand bone points away from the wrist, which is −x on the left hand and
  // +x on the right, so every offset along the hand carries `sign`. Without it
  // the left palm ran back toward the wrist while the right one ran out to the
  // knuckles.
  body.tube({ joints: [hand, hand], axis: "x", profile: 0.72, color: style.back.color, weave: style.back.weave, capped: true, rings: [
    // Into the cuff: 6 mm inside the sleeve's own wrist ring.
    { center: body.at(hand, -sign * 0.018), radius: [0.026 * build, 0.031 * build], blend: 0, shade: 0.86 },
    // Wrist: the narrowest part of the hand.
    { center: body.at(hand, sign * 0.004), radius: [0.03 * build, 0.034 * build], blend: 0 },
    { center: body.at(hand, sign * 0.022, -0.001), radius: [0.034 * build, 0.036 * build], blend: 0 },
    // Knuckle line: widest and flattest, so MCP bumps read on the ridge.
    { center: body.at(hand, sign * 0.045, 0.001), radius: [0.039 * build, 0.036 * build], blend: 0 },
    { center: body.at(hand, sign * 0.058, 0.001), radius: [0.037 * build, 0.034 * build], blend: 0, shade: 0.94 },
  ] });
  // Palmar pad: the fleshy side of the palm, slightly proud under the
  // metacarpals. Kept separate so the palm face can carry its own fabric.
  body.detail({ joint: hand, geometry: shapes.sphere, at: body.at(hand, sign * 0.036, -0.0095 * build, 0.004), size: [0.03 * build, 0.009, 0.03 * build], ...style.palm });
  // Thenar pad on the thumb (+Z) side of the palm, slightly palmar.
  body.detail({ joint: hand, geometry: shapes.sphere, at: body.at(hand, sign * 0.018, -0.008, 0.024), size: [0.026, 0.011, 0.015], ...style.palm });
  // Back-of-hand plate: the glove's dorsal panel. Its edge is bevelled by
  // stacking a smaller second plate, so the back of the glove reads as leather
  // over a hand instead of a bare ellipsoid.
  body.detail({ joint: hand, geometry: shapes.sphere, at: body.at(hand, sign * 0.03, 0.0125 * build, 0), size: [0.03 * build, 0.006 * build, 0.028 * build], ...style.back });
  // Knuckle ridge rides the hand just proud of the back; it must not travel
  // with the fingers, so it stays a hand-bone detail at the MCP line. Four
  // knuckle bumps, one per finger, instead of one 7 cm slab.
  FIGHTER_FINGERS.forEach((_, index) => {
    body.detail({
      joint: hand, geometry: shapes.nub,
      at: body.at(hand, sign * 0.054, 0.0135 * build, (1.5 - index) * 0.0185),
      size: [0.011, 0.0065, 0.0078], ...style.back,
    });
  });
  // Thumb metacarpal and tip ride their own bones for the wrap over a fist.
  body.detail({ joint: thumb, geometry: shapes.sphere, at: body.at(thumb, sign * 0.011, -0.001, 0), size: [0.013, 0.012, 0.012], ...style.thumb });
  body.detail({ joint: thumbTip, geometry: shapes.sphere, at: body.at(thumbTip, sign * 0.008, 0, 0), size: [0.014, 0.011, 0.011], ...style.thumb });
  // Extensor tendons on the back of the hand: four shallow ridges fanning from
  // the wrist to each knuckle, so a closed fist has anatomy instead of a slab.
  // Each ridge is a thin tapered tube rather than a box, so it follows the
  // hand's own curvature and never shows a square end.
  FIGHTER_FINGERS.forEach((_, index) => {
    const line = (1.5 - index) * 0.0185;
    const color = bare ? new THREE.Color(style.back.color).multiplyScalar(0.82).getHex() : seam;
    body.tube({ joints: [hand, hand], axis: "x", sides: 6, color, weave: bare ? "skin" : "cloth", rings: [
      { center: body.at(hand, sign * 0.004, 0.0115 * build, line * 0.35), radius: [0.0018, 0.0022], blend: 0 },
      { center: body.at(hand, sign * 0.028, 0.0135 * build, line * 0.72), radius: [0.0022, 0.0026], blend: 0 },
      { center: body.at(hand, sign * 0.052, 0.0132 * build, line), radius: [0.0018, 0.0022], blend: 0 },
    ] });
  });
  if (bare) {
    // Thumb nail sits on the thumb's own tip bone, so it wraps with the fist.
    body.detail({ joint: thumbTip, geometry: shapes.box,
      at: body.at(thumbTip, sign * 0.012, 0.0105, 0), size: [0.012, 0.002, 0.009],
      color: nail, weave: "skin" });
  }
  FIGHTER_FINGERS.forEach((finger, index) => {
    const { total, proximal } = FINGER_SEGMENTS[index];
    const knuckle = `${finger}_${suffix}`;
    const joint = `${finger}2_${suffix}`;
    body.detail({ joint: knuckle, geometry: shapes.small, at: body.at(knuckle, sign * (proximal * 0.5 + 0.003)), size: [proximal * 0.5 + 0.004, 0.0085, 0.0078], ...style.back });
    const distal = total - proximal;
    body.detail({ joint, geometry: shapes.small, at: body.at(joint, sign * (distal * 0.5 + 0.002)), size: [distal * 0.5 + 0.004, 0.008, 0.0074], ...style.tip });
    // A crease at the distal joint reads as a real hinge when the fist curls.
    body.detail({ joint, geometry: shapes.box,
      at: body.at(joint, sign * 0.002, 0.0074, 0), size: [0.004, 0.0016, 0.012],
      color: bare ? seam : CLOTH.hardwareDark, weave: bare ? "skin" : "cloth" });
    if (bare) {
      // Fingernail: a thin dorsal plate on the distal phalanx, plus its
      // cuticle shadow. Gives the bare-handed archetypes a recognisable hand.
      body.detail({ joint, geometry: shapes.box,
        at: body.at(joint, sign * (distal * 0.6), 0.0084, 0),
        size: [distal * 0.52, 0.0018, 0.0095], color: nail, weave: "skin" });
      body.detail({ joint, geometry: shapes.box,
        at: body.at(joint, sign * (distal * 0.3), 0.0084, 0),
        size: [0.0025, 0.0016, 0.009], color: seam, weave: "skin" });
    } else {
      // Gloves and wraps get a stitched seam down the finger instead.
      body.detail({ joint: knuckle, geometry: shapes.box,
        at: body.at(knuckle, sign * (proximal * 0.55), 0.009, 0),
        size: [proximal * 0.8, 0.0016, 0.002], color: seam, weave: "cloth" });
    }
  });
}

/**
 * Layered boot: contact slab, midsole stripe, upper, collar, then the
 * archetype's reinforcements. The bottom ring stays coplanar at
 * `FOOT_OFFSET.sole` so ground contact logic and rendered sole agree.
 */
function addFoot(
  body: FighterMeshGeometry,
  shapes: DetailShapes,
  footwear: Footwear,
  suffix: string,
  build: number,
): void {
  const foot = `foot_${suffix}`;
  const shin = `shin_${suffix}`;
  const { outsole, midsole, upper, collar, shaft } = footwear;
  const mid = SOLE_CENTER;
  const length = FOOT_OFFSET.toe - mid;
  // Boot lasts are ~27 cm long and ~10 cm wide for a 180 cm fighter; the old
  // sole was as wide as it was short, which read as a flipper.
  body.tube({ joints: [foot, shin], axis: "y", color: upper.color, weave: upper.weave, capped: true, profile: 0.66, rings: [
    // Contact ring: keep center, radii and plane exactly as authored.
    { center: body.at(foot, 0, FOOT_OFFSET.sole, mid), radius: [0.05 * build, length], blend: 0, color: outsole },
    { center: body.at(foot, 0, -0.018, mid), radius: [0.052 * build, length + 0.003], blend: 0, color: outsole },
    // Thinner, quieter midsole stripe: the old 1.25-shade band over a taller
    // stack read as a pale platform sole in the screenshots.
    { center: body.at(foot, 0, -0.009, mid), radius: [0.0515 * build, length + 0.001], blend: 0, color: midsole, shade: 1.12 },
    { center: body.at(foot, 0, 0.012, mid), radius: [0.0495 * build, length - 0.006], blend: 0 },
    { center: body.at(foot, 0, 0.036, 0.032), radius: [0.046 * build, 0.084], blend: 0 },
    { center: body.at(foot, 0, 0.075, -0.008), radius: [0.049 * build, 0.059], blend: 0.45 },
    { center: body.at(foot, 0, shaft - 0.015, -0.023), radius: [0.054 * build, 0.058 * build], blend: 1, shade: 0.9 },
    { center: body.at(foot, 0, shaft, -0.023), radius: [0.056 * build, 0.06 * build], blend: 1, color: collar, shade: 1.05 },
  ] });
  // Shaft strap: the trouser hem now overlaps the collar, so the visible
  // boot below the hem gets a strap band to read as boot hardware instead
  // of a plain tube disappearing under the cuff. Blends track the shaft
  // rings above (mostly shin-attached), radii sit ~3 mm proud of the shaft.
  // Profile 0.66 matches the boot tube so the strap stands proud all
  // around instead of sinking into the boot's diagonal faces.
  body.tube({ joints: [foot, shin], axis: "y", profile: 0.66, sides: 24, ...footwear.strap, rings: [
    { center: body.at(foot, 0, shaft * 0.48, -0.022), radius: [0.0545 * build, 0.0605 * build], blend: 0.85 },
    { center: body.at(foot, 0, shaft * 0.62, -0.022), radius: [0.0555 * build, 0.0615 * build], blend: 0.92 },
  ] });
  if (footwear.toeCap) {
    // Flattened toe cap low on the toe box: the old taller dome read as a
    // blob/disc sitting on top of the boot in a front view.
    body.detail({ joint: foot, geometry: shapes.sphere, at: body.at(foot, 0.0, 0.026, 0.13), size: [0.044 * build, 0.019, 0.048], ...footwear.toeCap });
  }
  LACE_ROWS.slice(0, footwear.laceRows).forEach((offset) => {
    body.detail({
      joint: foot,
      geometry: shapes.box,
      at: body.at(foot, offset[0], offset[1], offset[2]),
      // A lace bar spans most of the instep width; the old 12 mm studs read
      // as stray ticks on the boot front at training-camera distance.
      size: [0.034, 0.0045, 0.015],
      color: 0x8e9198,
      weave: "cloth",
      // Lay the lace along the instep slope: rotating +0.54 rad about X puts
      // the box's length along the down-forward instep tangent and its
      // thickness along the surface normal. The old −0.65 stood the bars
      // edge-on, poking out of the boot like pegs.
      rotation: [0.54, 0, 0],
    });
  });
}

function addLimbs(
  body: FighterMeshGeometry,
  costume: Costume,
  handStyle: HandStyle,
  footwear: Footwear,
  shapes: DetailShapes,
): void {
  const { build, jacket, pants, panels, accent } = costume;
  for (const { suffix, sign } of SIDES) {
    const upper = `upper_arm_${suffix}`, elbow = `elbow_${suffix}`;
    const forearm = `forearm_${suffix}`, wrist = `wrist_${suffix}`;
    const hip = `hip_${suffix}`, thigh = `thigh_${suffix}`, knee = `knee_${suffix}`;
    const shin = `shin_${suffix}`, foot = `foot_${suffix}`;
    // Sleeve rings follow an adult arm rather than a padded tube: the deltoid
    // ring is widest, the bicep tapers to the elbow, and the forearm guard
    // narrows again toward the wrist. Radii are (vertical, front-back).
    body.tube({ joints: [upper, elbow], axis: "x", ...jacket, rings: [
      // Deltoid: starts inside the jacket's shoulder ring, so the arm and the
      // torso meet in a rounded mass instead of two cylinders butting together.
      // The blend runs spine_upper → upper_arm across the joint, so the top of
      // the sleeve follows the torso when the arm swings.
      { center: body.at(upper, -sign * 0.132, 0.004), radius: [0.046 * build, 0.05 * build], joints: ["spine_upper", upper], blend: 0 },
      { center: body.at(upper, -sign * 0.062, -0.008), radius: [0.058 * build, 0.058 * build], joints: ["spine_upper", upper], blend: 0.42 },
      { center: body.at(upper, sign * 0.006, -0.004), radius: [0.067 * build, 0.063 * build], joints: ["spine_upper", upper], blend: 0.86, shade: 1.1 },
      { center: body.at(upper, sign * 0.062), radius: [0.062 * build, 0.059 * build], blend: 0 },
      { center: body.at(upper, sign * 0.115), radius: [0.052 * build, 0.051 * build], blend: 0 },
      { center: body.at(upper).lerp(body.at(elbow), 0.51), radius: [0.054 * build, 0.052 * build], blend: 0 },
      { center: body.at(elbow, -sign * 0.091), radius: [0.048 * build, 0.047 * build], blend: 0, shade: 0.72 },
      { center: body.at(elbow, -sign * 0.072), radius: [0.051 * build, 0.05 * build], blend: 0.06 },
      { center: body.at(elbow, -sign * 0.048), radius: [0.045 * build, 0.045 * build], blend: 0.2 },
      { center: body.at(elbow), radius: [0.043 * build, 0.043 * build], blend: 0.68, shade: 0.81 },
      { center: body.at(forearm), radius: [0.047 * build, 0.048 * build], blend: 1 },
    ] });
    body.tube({ joints: [elbow, forearm], axis: "x", ...panels, rings: [
      { center: body.at(forearm), radius: [0.047 * build, 0.048 * build], blend: 0 },
      { center: body.at(forearm, sign * 0.07), radius: [0.051 * build, 0.05 * build], blend: 1 },
      { center: body.at(wrist, -sign * 0.145), radius: [0.043 * build, 0.042 * build], blend: 1 },
      { center: body.at(wrist, -sign * 0.085), radius: [0.036 * build, 0.037 * build], blend: 1, shade: 0.72 },
      { center: body.at(wrist, -sign * 0.08), radius: [0.039 * build, 0.041 * build], blend: 1, color: CLOTH.gloveCharcoal },
      { center: body.at(wrist, -sign * 0.022), radius: [0.035 * build, 0.037 * build], blend: 1, color: CLOTH.gloveCharcoal },
      { center: body.at(wrist, -sign * 0.016), radius: [0.035 * build, 0.037 * build], blend: 1, color: accent },
      { center: body.at(wrist, -sign * 0.01), radius: [0.035 * build, 0.037 * build], blend: 1, color: accent },
      { center: body.at(wrist, sign * 0.012), radius: [0.028 * build, 0.031 * build], blend: 1, color: CLOTH.gloveCharcoal },
    ] });
    addHand(body, shapes, suffix, sign, handStyle, build);

    // Trouser-leg profile: one gentle taper from mid-thigh to ankle. The old
    // authored radii zig-zagged around the knee (0.085→0.09→0.076→0.082→0.073
    // with shades swinging 1.24/0.62/0.81) and pinched at the cuff, which
    // shaded as stacked horizontal bands — the segmented legs in the
    // belt-down screenshots. Radii now descend monotonically after the
    // mid-thigh/calf peaks and shades stay at 1.
    body.tube({ joints: [hip, thigh], axis: "y", profile: 0.94, ...pants, rings: [
      { center: body.at(hip, -sign * 0.057, 0.042), radius: [0.076 * build, 0.086 * build], joints: ["pelvis", hip], blend: 0.02, shade: 0.96 },
      { center: body.at(hip, -sign * 0.033, -0.018), radius: [0.099 * build, 0.109 * build], joints: ["pelvis", hip], blend: 0.45 },
      { center: body.at(thigh, 0, 0.035), radius: [0.102 * build, 0.112 * build], blend: 0.1 },
      { center: body.at(thigh, 0, -0.055, 0.006), radius: [0.104 * build, 0.113 * build], blend: 0.3 },
      { center: body.at(thigh, 0, -0.17, 0.008), radius: [0.098 * build, 0.106 * build], blend: 0.58 },
      { center: body.at(knee, 0, 0.14, 0.008), radius: [0.088 * build, 0.095 * build], blend: 0.8 },
      { center: body.at(knee, 0, 0.07, 0.006), radius: [0.083 * build, 0.09 * build], blend: 0.93 },
      { center: body.at(knee, 0, 0.032, 0.004), radius: [0.079 * build, 0.086 * build], joints: [thigh, knee], blend: 0.28 },
      { center: body.at(knee, 0, 0.002), radius: [0.076 * build, 0.083 * build], joints: [thigh, knee], blend: 0.6 },
      { center: body.at(shin), radius: [0.075 * build, 0.081 * build], joints: [knee, shin], blend: 0.05 },
    ] });
    // The lower stations are foot-relative so the cuff lands at the same
    // height over the boot shaft on every archetype: shaft heights vary
    // 0.14–0.185 m while shin lengths vary independently, so a shin-relative
    // cuff ended mid-boot on some fighters and above the collar on others.
    const shaft = footwear.shaft;
    body.tube({ joints: [knee, shin], axis: "y", ...pants, rings: [
      { center: body.at(shin), radius: [0.075 * build, 0.081 * build], blend: 0.05 },
      { center: body.at(shin, 0, -0.085, -0.01), radius: [0.083 * build, 0.088 * build], blend: 0.22 },
      { center: body.at(foot, 0, shaft + 0.13, -0.016), radius: [0.074 * build, 0.079 * build], blend: 0.5 },
      { center: body.at(foot, 0, shaft + 0.095, -0.019), radius: [0.069 * build, 0.074 * build], joints: [shin, foot], blend: 0.04 },
      { center: body.at(foot, 0, shaft + 0.055, -0.021), radius: [0.065 * build, 0.069 * build], joints: [shin, foot], blend: 0.04 },
      // Hem band: trouser fabric draped OVER the boot shaft, ending 28 mm
      // below the collar with a flared, darker hem edge. The old tube ran
      // down inside the boot (radius below the shaft's at its end), so no
      // hem edge was ever visible and the leg read as tights tucked into a
      // sock. The blends stay shin-heavy on purpose: the boot shaft's upper
      // rings are themselves shin-weighted (blend 0.45→1 up the shaft in
      // `addFoot`), so a cuff that follows the foot shears away from the
      // shaft when the ankle bends and exposes the collar behind the leg.
      // Mirroring the shaft's blends at the same heights keeps the hem
      // glued over the shaft at every ankle angle.
      { center: body.at(foot, 0, shaft + 0.014, -0.024), radius: [0.067 * build, 0.071 * build], joints: [shin, foot], blend: 0.08, shade: 0.9 },
      { center: body.at(foot, 0, shaft - 0.028, -0.025), radius: [0.069 * build, 0.073 * build], joints: [shin, foot], blend: 0.12, shade: 0.82 },
    ] });
    // Outer-leg seam cord: a raised stitch line down the outside of the
    // trouser leg. Without it the leg is a smooth tube and the crossed
    // stance legs merge into one mass; the cord catches the rim light and
    // gives the eye the leg's outer silhouette. Centres sit 1.5 mm inside
    // the leg surface above, so the 6.4 mm cord stands ~2 mm proud.
    const seamColor = new THREE.Color(pants.color).multiplyScalar(0.72).getHex();
    const seamRing = (
      centre: THREE.Vector3,
      rx: number,
      blend: number,
      joints?: readonly [string, string],
    ) => ({
      center: centre.add(new THREE.Vector3(sign * (rx * build - 0.0015), 0, 0)),
      radius: [0.0032, 0.0032] as const,
      blend,
      ...(joints ? { joints } : {}),
    });
    body.tube({ joints: [hip, thigh], axis: "y", sides: 8, color: seamColor, weave: pants.weave, rings: [
      seamRing(body.at(hip, -sign * 0.033, -0.018), 0.099, 0.45, ["pelvis", hip]),
      seamRing(body.at(thigh, 0, 0.035), 0.102, 0.12),
      seamRing(body.at(thigh, 0, -0.055, 0.006), 0.104, 0.3),
      seamRing(body.at(thigh, 0, -0.17, 0.008), 0.098, 0.58),
      seamRing(body.at(knee, 0, 0.07, 0.006), 0.083, 0.9),
      seamRing(body.at(knee, 0, 0.002), 0.076, 0.6, [thigh, knee]),
    ] });
    body.tube({ joints: [knee, shin], axis: "y", sides: 8, color: seamColor, weave: pants.weave, rings: [
      seamRing(body.at(shin), 0.075, 0.08),
      seamRing(body.at(shin, 0, -0.085, -0.01), 0.083, 0.24),
      seamRing(body.at(foot, 0, shaft + 0.13, -0.016), 0.074, 0.5),
      seamRing(body.at(foot, 0, shaft + 0.055, -0.021), 0.065, 0.04, [shin, foot]),
      seamRing(body.at(foot, 0, shaft - 0.02, -0.025), 0.068, 0.1, [shin, foot]),
    ] });
    addFoot(body, shapes, footwear, suffix, build);
  }
}

/** Costume shell rows from a shared garment profile. */
function shellRows(body: FighterMeshGeometry, rows: readonly ProfileRow[]): ShellRow[] {
  return rows.map((row) => ({
    center: body.at("head", 0, row.y, row.z),
    radius: row.radius,
    opening: row.opening,
    blend: row.blend,
    shade: row.shade,
  }));
}

/**
 * Costume tube rings from a shared garment profile.
 *
 * Profiles are authored top-first (the order a shell walks them); a tube walks
 * its rings bottom-up, so the list is reversed here instead of at every use.
 */
function tubeRings(body: FighterMeshGeometry, rows: readonly ProfileRow[]) {
  return [...rows].reverse().map((row) => ({
    center: body.at("head", 0, row.y, row.z),
    radius: row.radius,
    blend: row.blend,
    shade: row.shade,
  }));
}

/** Headgear and eyewear; the face itself is the photographic skin from `fighterHead`. */
function addHeadgear(body: FighterMeshGeometry, shape: THREE.BufferGeometry, archetype: PlayerArchetype): void {
  const { accent, jacket, build, panels } = COSTUMES[archetype];
  const detail = (offset: Offset, size: Offset, { color, weave }: Fabric, roll = 0) =>
    body.detail({ joint: "head", geometry: shape, at: body.at("head", ...offset), size, color, weave, roll });
  const frame = fabric(CLOTH.frame, "armor");
  const face = headScale(build);
  switch (archetype) {
    case PlayerArchetype.MUSA: {
      const dome = helmetProfile(build);
      body.tube({ joints: ["head", "head"], axis: "y", ...panels, capped: true, rings: tubeRings(body, dome) });
      body.shell({ joints: ["head", "head"], ...panels, rows: shellRows(body, helmetBrowProfile(build)) });
      // Circular forehead optic from the selection portrait: dark housing, metal
      // bezel and a lit lens. Placed on the dome's own brow ring (`dome[3]`), so
      // it rides the shell's front instead of the old fixed 10.6 cm plane that
      // floated off a slim-build head.
      const brow = dome[3];
      const optic = brow.z + brow.radius[1];
      detail([0, brow.y + 0.006, optic - 0.004], [0.026, 0.023, 0.008], frame);
      detail([0, brow.y + 0.006, optic + 0.003], [0.018, 0.017, 0.005], fabric(CLOTH.hardwareSteel, "armor"));
      detail([0, brow.y + 0.006, optic + 0.007], [0.0085, 0.0085, 0.004], fabric(accent, "skin"));
      for (const { sign } of SIDES) {
        // Ear cup rides the skull's own temple width at ear height. Sizing it
        // from the dome ring at the *brow* would lift it 5 cm onto the temple,
        // where it reads as a bulge on the helmet instead of a headset.
        const ear = skullSection(0.012, face);
        detail([sign * (ear.width + 0.014), 0.012, -0.02], [0.018, 0.04, 0.034], panels);
        // Cheek guard: the brow band's jaw ring, not the bare skull, so the
        // guard sits outside the helmet it is bolted to.
        const cheek = helmetBrowProfile(build)[3];
        detail(
          [sign * (cheek.radius[0] + 0.006), cheek.y, cheek.z + 0.03],
          [0.006, 0.048, 0.007],
          frame,
          sign * -0.12,
        );
      }
      // Headset microphone boom reaches the mouth from the closest ear cup.
      detail([-0.05 * face, -0.066, brow.z + brow.radius[1] * 0.85], [0.034, 0.005, 0.005], frame);
      break;
    }
    case PlayerArchetype.AMSALJA:
      // Close-fitting hood over the skull: the shared `hoodProfile` also drives
      // the glowing rim in `fighterAccents`, so cloth and light cannot drift.
      body.shell({ joints: ["neck", "head"], ...jacket, rows: shellRows(body, hoodProfile(build)) });
      break;
    case PlayerArchetype.HACKER: {
      // Angular wrap-around visor built on the skull's own profile, so the lens
      // band hugs the face. The frame shape lives in `HACKER_VISOR` (shared with
      // the purple rim light in `fighterAccents`): each lens is tallest over the
      // eye, thins across the nose bridge and tapers to a strap at the temples,
      // with a steel brow bar and a lit lower edge.
      const lensColor = 0x121b25;
      const browColor = CLOTH.hardwareSteel;
      const columns = HACKER_VISOR.columns;
      const angles: number[] = [];
      for (let i = 0; i < columns; i++) {
        angles.push(-HACKER_VISOR.span + (i / (columns - 1)) * HACKER_VISOR.span * 2);
      }
      // t is the position down the band: a thin brow, a tall dark lens, a low rim.
      const rows = [
        { t: 0.0, color: browColor, shade: 1.14, offset: 0.0062 },
        { t: 0.14, color: browColor, shade: 1.0, offset: 0.0072 },
        { t: 0.26, color: lensColor, shade: 1.0, offset: 0.0068 },
        { t: 0.52, color: lensColor, shade: 0.95, offset: 0.0058 },
        { t: 0.8, color: lensColor, shade: 0.9, offset: 0.0048 },
        { t: 1.0, color: browColor, shade: 0.95, offset: 0.004 },
      ] as const;
      const origin = body.at("head");
      const point = new THREE.Vector3();
      body.grid({
        joints: ["head", "head"],
        rows: rows.length,
        columns,
        blend: () => 0,
        point: (row, column, target) => {
          const angle = angles[column];
          const top = hackerVisorTop(angle);
          const bottom = hackerVisorBottom(angle);
          const y = top + rows[row].t * (bottom - top);
          skullSurfacePoint(y, angle, face, rows[row].offset, point);
          target.set(origin.x + point.x, origin.y + point.y, origin.z + point.z);
        },
        uv: (row, column) => [column / (columns - 1), row / (rows.length - 1)],
        color: (row, column, target) => {
          const { color, shade } = rows[row];
          target.setHex(color).multiplyScalar(shade);
          void column;
        },
      });
      // Ear modules: an armoured cup on the head's own width at ear height plus
      // the cyan status strip, which the accent layer lights.
      const ear = skullSection(0.007, face);
      for (const { sign } of SIDES) {
        detail([sign * (ear.width + 0.008), 0.007, -0.008], [0.0078, 0.019, 0.023], fabric(panels.color, "armor"));
        detail([sign * (ear.width + 0.014), 0.009, -0.001], [0.0018, 0.007, 0.009], fabric(accent, "armor"));
      }
      break;
    }
    case PlayerArchetype.JEONGBO_YOWON: {
      // Slim browline frame; the eyes stay visible.
      for (const { sign } of SIDES) {
        detail([sign * 0.033 * face, 0.024, 0.086], [0.028, 0.0028, 0.006], frame);
        detail([sign * 0.033 * face, -0.002, 0.085], [0.024, 0.0014, 0.004], frame);
        detail([sign * 0.06 * face, 0.011, 0.076], [0.0018, 0.014, 0.004], frame);
        detail([sign * 0.009 * face, 0.011, 0.093], [0.0016, 0.012, 0.004], frame);
        detail([sign * 0.073 * face, 0.021, 0.026], [0.004, 0.005, 0.056], frame);
      }
      detail([0, 0.018, 0.097], [0.011, 0.003, 0.004], frame);
      break;
    }
    default:
      break;
  }
}

/** Distance from the neck joint up to the head joint for a build. */
function neckGap(body: FighterMeshGeometry): number {
  return body.at("head").y - body.at("neck").y;
}

/** Raised collars from the selection portraits: leather, lapels and high neck. */
function addCollar(
  body: FighterMeshGeometry,
  box: THREE.BufferGeometry,
  archetype: PlayerArchetype,
  garment: TorsoGarment,
): void {
  const { accent, jacket, panels, build } = COSTUMES[archetype];
  const rows = collarProfile(archetype, build, neckGap(body));
  if (rows.length === 0) return;
  body.shell({
    joints: ["spine_upper", "spine_upper"],
    ...(archetype === PlayerArchetype.HACKER ? jacket : panels),
    rows: shellRows(body, rows),
  });
  if (archetype !== PlayerArchetype.JEONGBO_YOWON) return;
  // Selection portrait: white shirt collar under a dark suit tie. Both lie on
  // the jacket's own front (`sectionPointAtX`), so the shirt V follows the
  // chest instead of hovering over it.
  const frontAt = (y: number, x: number, proud: number) =>
    sectionPointAtX(garment.jacket, y, x, proud);
  const neckX = 0.024 * build;
  for (const { sign } of SIDES) {
    body.detail({
      joint: "spine_upper", geometry: box,
      at: frontAt(body.at("spine_upper").y - 0.026, sign * neckX, 0.006),
      size: [0.03, 0.052, 0.008],
      color: 0xd4d8dc, weave: "cloth",
      rotation: [0.3, 0, sign * -0.5],
    });
  }
  // Tie: a narrow blade from the knot down the placket, following the chest.
  const tieRows = [body.at("spine_upper").y - 0.15, body.at("spine_upper").y - 0.06, body.at("spine_upper").y + 0.02];
  body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.6, color: CLOTH.hardwareDark, weave: "cloth", capped: true, rings: [
    { center: frontAt(tieRows[0], 0, 0.006), radius: [0.006, 0.008], blend: 0.35 },
    { center: frontAt(tieRows[1], 0, 0.006), radius: [0.034, 0.01], blend: 0.6 },
    { center: frontAt(tieRows[2], 0, 0.01), radius: [0.046, 0.012], blend: 1 },
    { center: body.at("neck", 0, 0.03, collarFrontDepth(rows)), radius: [0.032, 0.015], blend: 1 },
  ] });
  body.detail({
    joint: "spine_upper", geometry: box,
    at: frontAt(body.at("spine_upper").y - 0.06, 0, 0.02),
    size: [0.026, 0.14, 0.011], color: CLOTH.hardwareDark, weave: "cloth",
  });
  // Knot sits on the collar's front edge, not on the old 9.6 cm plane.
  body.detail({
    joint: "spine_upper", geometry: box,
    at: body.at("neck", 0, 0.012, collarFrontDepth(rows) + 0.004),
    size: [0.032, 0.026, 0.018], color: CLOTH.hardwareDark, weave: "cloth",
  });
  body.detail({
    joint: "spine_upper", geometry: box,
    at: frontAt(body.at("spine_upper").y - 0.108, 0, 0.028),
    size: [0.024, 0.006, 0.006], color: accent, weave: "armor",
  });
}

function addTailoring(body: FighterMeshGeometry, box: THREE.BufferGeometry, archetype: PlayerArchetype, garment: TorsoGarment): void {
  const { accent, panels, build } = COSTUMES[archetype];
  const isMusa = archetype === PlayerArchetype.MUSA;
  const isBrawler = archetype === PlayerArchetype.JOJIK_POKRYEOKBAE;
  // Tailoring rides the jacket itself: every strap, panel and edge is resolved
  // against the garment section (`sectionPointAtX`) so a chest strap stays a
  // constant ~6 mm proud of a chest whose depth changes by 3 cm from hem to
  // shoulder. The constant `chest` plane these used to share sat inside the
  // cloth at the waist and outside it at the sternum.
  const chestAt = (y: number, x: number, proud: number) => sectionPointAtX(garment.jacket, y, x, proud);
  const shoulderY = body.at("spine_upper").y;
  for (const { suffix, sign } of SIDES) {
    const x = sign * build;
    if (isMusa) {
      // Chest cuirass panel: four stacked rows that follow the chest.
      body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.56, ...panels, capped: true, rings: [
        { center: chestAt(shoulderY - 0.172, x * 0.086, 0.004), radius: [0.055, 0.018], blend: 0.28, shade: 0.5 },
        { center: chestAt(shoulderY - 0.136, x * 0.099, 0.004), radius: [0.086, 0.036], blend: 0.42 },
        { center: chestAt(shoulderY - 0.064, x * 0.096, 0.004), radius: [0.092, 0.041], blend: 0.66 },
        { center: chestAt(shoulderY + 0.018, x * 0.096, 0.004), radius: [0.083, 0.032], blend: 1 },
        { center: chestAt(shoulderY + 0.045, x * 0.126, 0.002), radius: [0.042, 0.016], blend: 1 },
      ] });
    } else {
      // Shoulder-to-chest strap: a narrow panel from the collar down to the
      // chest, following the jacket front at every row.
      body.tube({ joints: ["spine_middle", "spine_upper"], axis: "y", profile: 0.54, ...panels, capped: true, rings: [
        { center: chestAt(shoulderY - 0.176, x * 0.009, 0.004), radius: [0.009, 0.008], blend: 0.25 },
        { center: chestAt(shoulderY - 0.072, x * 0.054, 0.004), radius: [isBrawler ? 0.039 : 0.024, 0.013], blend: 0.58 },
        { center: chestAt(shoulderY + 0.008, x * 0.094, 0.002), radius: [0.038, 0.017], blend: 0.95 },
        { center: chestAt(shoulderY + 0.059, x * 0.081, 0.0), radius: [0.02, 0.014], blend: 1 },
      ] });
    }
    const arm = `upper_arm_${suffix}`;
    // Armor stands proud of the sleeve; fabric yokes lie on it.
    const cap = isMusa ? build : build * 0.94;
    /**
     * Shoulder cap: an elliptical dome that wraps the deltoid.
     *
     * The old pauldron was a `profile: 0.81` superellipse tube whose widest
     * ring (0.073 × 0.064 m) ended in a flat shaded cap — squared shoulders
     * with a hard rim, which is exactly what the screenshots showed. This
     * version is a true ellipse that peaks over the joint, closes to a small
     * radius at the outer end (no flat disc left to catch the light) and
     * reaches inward over the trapezius so cap, jacket top and sleeve read as
     * one rounded shoulder mass instead of three abutting cylinders.
     */
    body.tube({ joints: [arm, arm], axis: "x", ...panels, capped: true, rings: [
      // Inner edge: tucked inside the torso so the cap never shows a back face.
      { center: body.at(arm, -sign * 0.096), radius: [0.03 * cap, 0.034 * cap], blend: 0 },
      { center: body.at(arm, -sign * 0.062), radius: [0.056 * cap, 0.056 * cap], blend: 0 },
      // Peak over the deltoid: taller than deep, so the shoulder rounds up and
      // inward instead of ballooning sideways.
      { center: body.at(arm, -sign * 0.02), radius: [0.071 * cap, 0.063 * cap], blend: 0 },
      { center: body.at(arm, sign * 0.026), radius: [0.073 * cap, 0.064 * cap], blend: 0, shade: 1.1 },
      { center: body.at(arm, sign * 0.072), radius: [0.067 * cap, 0.06 * cap], blend: 0 },
      { center: body.at(arm, sign * 0.108), radius: [0.056 * cap, 0.053 * cap], blend: 0, shade: 0.88 },
      // Outer end closes to a nub: no flat rim, so the transition into the
      // sleeve is a soft lip instead of a lid.
      { center: body.at(arm, sign * 0.13), radius: [0.042 * cap, 0.041 * cap], blend: 0, shade: 0.74 },
      { center: body.at(arm, sign * 0.146), radius: [0.022 * cap, 0.022 * cap], blend: 0, shade: 0.6 },
    ] });
    // Deltoid bridge: the sleeve's own top, rounded from the trapezius into the
    // upper arm so the arm is visibly attached to the shoulder. Without it the
    // sleeve tube started as a capped cylinder beside the jacket.
    body.tube({ joints: ["spine_upper", arm], axis: "x", ...jacketFabricOf(archetype), rings: [
      { center: body.at(arm, -sign * 0.124, 0.004), radius: [0.062 * cap, 0.058 * cap], blend: 0 },
      { center: body.at(arm, -sign * 0.09, 0.002), radius: [0.068 * cap, 0.062 * cap], blend: 0.35 },
      { center: body.at(arm, -sign * 0.05), radius: [0.066 * cap, 0.06 * cap], blend: 0.72 },
      { center: body.at(arm), radius: [0.062 * cap, 0.056 * cap], blend: 1 },
    ] });
    addKneeGuard(body, archetype, suffix);
  }
  // Sash sits on the jacket, not 4 cm proud of it: the old 0.155 m depth
  // radius made the hips read 34 cm deep front-to-back. Its rings resolve from
  // the jacket's own hem section, so the sash hugs whatever hem the archetype
  // has instead of a fixed ellipse that sank into the cloth on the slim builds.
  const sashY = body.at("pelvis").y - 0.062;
  const sashHalfWidth = sectionHalfWidth(garment.jacket, sashY, 0.006);
  const sashHalfDepth = sectionFrontDepth(garment.jacket, sashY, 0.006);
  const sashRadii: Pair = [sashHalfWidth, sashHalfDepth];
  body.tube({ joints: ["pelvis", "pelvis"], axis: "y", profile: 0.8, color: CLOTH.gloveCharcoal, weave: "leather", rings: [
    { center: body.at("pelvis", 0, -0.062), radius: [sashRadii[0] * 0.93, sashRadii[1] * 0.93], blend: 0 },
    { center: body.at("pelvis", 0, -0.056), radius: sashRadii, blend: 0, shade: 1.6 },
    { center: body.at("pelvis", 0, -0.004), radius: [sashRadii[0] * 0.93, sashRadii[1] * 0.93], blend: 0 },
    { center: body.at("pelvis", 0, 0.002), radius: [sashRadii[0] * 0.86, sashRadii[1] * 0.84], blend: 0 },
  ] });
  // Buckle rides the sash front, not the old fixed 12 cm plane.
  body.detail({ joint: "pelvis", geometry: box, at: body.at("pelvis", 0, -0.03, sashRadii[1] * 1.03),
    size: [0.083, 0.053, 0.022], color: panels.color, weave: "armor" });
  for (const { sign } of SIDES) {
    for (let row = 0; row < 3; row++) {
      // Chest bars on the jacket's own front, mirrored across the placket: they
      // used to sit at a fixed -0.105 m, so only the fighter's left chest was
      // lit and the right one bare. The old `chest + 0.042` for Musa floated
      // 4 cm off the cuirass.
      body.detail({
        joint: "spine_upper", geometry: box,
        at: chestAt(shoulderY - 0.059 - 0.013 * row, sign * 0.105 * build, isMusa ? 0.03 : 0.006),
        size: [0.035, 0.005, 0.008], color: accent,
      });
    }
  }
  // Shoulder-side patches on both caps: they stay legible when the fighters
  // face each other from either side. Each rides its own cap's outer face at
  // the sleeve's own depth, and the roll mirrors with the arm so the patch
  // angles the same way on the right shoulder as on the left.
  for (const { suffix, sign } of SIDES) {
    const arm = `upper_arm_${suffix}`;
    body.detail({
      joint: arm, geometry: box,
      at: body.at(arm, sign * 0.063, 0.007, 0.074 * build),
      size: [0.052, 0.019, 0.014], color: accent, roll: sign * 0.15,
    });
  }
}

/** Fabric of the jacket body, for parts that have to match the torso cloth. */
function jacketFabricOf(archetype: PlayerArchetype): Fabric {
  return COSTUMES[archetype].jacket;
}

/**
 * Knee guard/panel, crossing the joint.
 *
 * Upper rings ride thigh→knee and the rings below the joint switch to
 * knee→shin, so the panel wraps the bend instead of swinging behind the shin
 * when the knee flexes (the old thigh-only guard ended up plastered on the back
 * of the calf in stance screenshots). Armor archetypes get a slimmer guard
 * toned halfway to the trouser cloth — the old pale panels colour at 20 mm
 * proud read as a metal blob stuck on the knee. Everyone else gets a quiet
 * trouser-cloth reinforcement panel so the knee reads as garment, not a
 * pinched tube. End rings taper inside the leg surface, so the panel edges
 * emerge from the trouser instead of ending in a hard rim.
 */
function addKneeGuard(body: FighterMeshGeometry, archetype: PlayerArchetype, suffix: string): void {
  const { panels, pants, build } = COSTUMES[archetype];
  const armored = archetype === PlayerArchetype.MUSA || archetype === PlayerArchetype.JOJIK_POKRYEOKBAE;
  const knee = `knee_${suffix}`;
  const shinJoint = `shin_${suffix}`;
  const kneeColor = armored
    ? new THREE.Color(panels.color).lerp(new THREE.Color(pants.color), 0.5).getHex()
    : new THREE.Color(pants.color).multiplyScalar(0.9).getHex();
  const guardScale = armored ? 1 : 0.95;
  body.tube({ joints: [`thigh_${suffix}`, knee], axis: "y", profile: 0.68, sides: 20, color: kneeColor, weave: panels.weave, capped: true, rings: [
    { center: body.at(knee, 0, 0.082, 0.05 * build), radius: [0.056 * build * guardScale, 0.034 * guardScale], blend: 0.12, shade: 0.85 },
    { center: body.at(knee, 0, 0.042, 0.056 * build), radius: [0.068 * build * guardScale, 0.044 * guardScale], blend: 0.38 },
    { center: body.at(knee, 0, -0.004, 0.056 * build), radius: [0.07 * build * guardScale, 0.045 * guardScale], blend: 0.68, shade: 1.06 },
    { center: body.at(knee, 0, -0.05, 0.048 * build), radius: [0.062 * build * guardScale, 0.04 * guardScale], joints: [knee, shinJoint], blend: 0.3 },
    { center: body.at(shinJoint, 0, -0.055, 0.04 * build), radius: [0.05 * build * guardScale, 0.033 * guardScale], joints: [knee, shinJoint], blend: 0.72, shade: 0.82 },
  ] });
}

/**
 * Garment construction on the torso: stitched seams, a centre placket,
 * pocket flaps, a yoke and belt loops.
 *
 * The jacket was a single smooth tube, which is what made the chest look
 * simplified no matter how many radial sides it had. Real clothing reads
 * through raised seams and layered panels catching the light. Every element
 * here is placed with `sectionPointAtX` against the jacket's own profile, so a
 * seam stays ~3 mm proud over the whole curve of the chest instead of hovering
 * at the sternum and sinking in at the ribs.
 */
function addTorsoDetail(body: FighterMeshGeometry, box: THREE.BufferGeometry, archetype: PlayerArchetype, garment: TorsoGarment): void {
  const { accent, panels, build } = COSTUMES[archetype];
  const seam = CLOTH.gloveCharcoal;
  const SEAM_SIDES = 8;
  const shoulderY = body.at("spine_upper").y;
  const front = (y: number, x: number, proud: number) => sectionPointAtX(garment.jacket, y, x, proud);
  // Princess seams shape the chest and waist: two stitched lines from the
  // hem's front quarter up to the shoulder.
  for (const { sign } of SIDES) {
    body.tube({
      joints: ["spine_middle", "spine_upper"], axis: "y", sides: SEAM_SIDES,
      color: seam, weave: "cloth",
      rings: [
        { center: front(shoulderY - 0.17, sign * 0.062 * build, 0.002), radius: [0.003, 0.003], blend: 0.25 },
        { center: front(shoulderY - 0.09, sign * 0.082 * build, 0.003), radius: [0.0035, 0.003], blend: 0.6 },
        { center: front(shoulderY - 0.01, sign * 0.095 * build, 0.003), radius: [0.0035, 0.003], blend: 1 },
        { center: front(shoulderY + 0.035, sign * 0.105 * build, 0.003), radius: [0.003, 0.003], blend: 1 },
      ],
    });
    // Flap of a chest pocket, angled with the jacket front.
    body.detail({
      joint: "spine_upper", geometry: box,
      at: front(shoulderY - 0.132, sign * 0.1 * build, 0.007),
      size: [0.062, 0.02, 0.012], color: panels.color, weave: "leather",
      rotation: [0.12, 0, sign * -0.08],
    });
    body.detail({
      joint: "spine_upper", geometry: box,
      at: front(shoulderY - 0.145, sign * 0.1 * build, 0.013),
      size: [0.01, 0.008, 0.004], color: accent, weave: "armor",
    });
  }
  // Horizontal yoke seam across the upper chest (axis x: rings march sideways).
  body.tube({
    joints: ["spine_upper", "spine_upper"], axis: "x", sides: SEAM_SIDES,
    color: seam, weave: "cloth",
    rings: [-0.13, -0.06, 0, 0.06, 0.13].map((fraction) => ({
      center: front(shoulderY - 0.055, fraction * build, 0.003),
      radius: [0.003, 0.003] as const,
      blend: 0,
    })),
  });
  // Centre closure: a placket with evenly spaced teeth/buttons.
  for (let row = 0; row < 7; row++) {
    body.detail({
      joint: row < 3 ? "spine_middle" : "spine_upper", geometry: box,
      at: front(shoulderY - 0.185 + row * 0.032, 0, 0.006),
      size: [0.014, 0.011, 0.006],
      color: row % 2 === 0 ? seam : CLOTH.hardwareSteel, weave: "armor",
    });
  }
  // Belt loops keep the sash attached to the jacket instead of floating: they
  // wrap the sash section, so they stay welded at any hem flare.
  const sashY = body.at("pelvis").y - 0.03;
  const sashHalfWidth = sectionHalfWidth(garment.jacket, body.at("pelvis").y - 0.062, 0.008);
  const sashHalfDepth = sectionFrontDepth(garment.jacket, body.at("pelvis").y - 0.062, 0.008);
  for (let index = 0; index < 4; index++) {
    const x = (index - 1.5) * 0.058 * build;
    const reach = Math.min(1, Math.abs(x) / sashHalfWidth);
    const depth = sashHalfDepth * Math.sqrt(Math.max(0, 1 - reach * reach)) + 0.004;
    body.detail({
      joint: "pelvis", geometry: box,
      at: body.at("pelvis", x, sashY - body.at("pelvis").y, depth),
      size: [0.012, 0.05, 0.012], color: seam, weave: "leather",
    });
  }
}

/**
 * Trouser front below the belt: fly seam and hip pocket flaps.
 *
 * The pelvis trouser tube was a smooth shell between the jacket hem and the
 * thigh tubes, so from belt level down the hip read as bare geometry with
 * no garment construction. The fly cord runs down the front centre and the
 * pocket flaps sit on the front hips, both resolved against the pelvis tube's
 * own profile so they emerge below the jacket hem on the short-jacketed
 * archetypes and are covered by the hem on the long ones, like real tailoring.
 */
function addPelvisDetail(body: FighterMeshGeometry, box: THREE.BufferGeometry, archetype: PlayerArchetype, garment: TorsoGarment): void {
  const { panels, pants, build } = COSTUMES[archetype];
  const pelvisY = body.at("pelvis").y;
  const front = (y: number, x: number, proud: number) => sectionPointAtX(garment.pelvis, y, x, proud);
  body.tube({ joints: ["pelvis", "pelvis"], axis: "y", sides: 8, color: CLOTH.gloveCharcoal, weave: pants.weave, rings: [
    { center: front(pelvisY - 0.045, 0, 0.002), radius: [0.003, 0.003], blend: 0 },
    { center: front(pelvisY - 0.1, 0, 0.002), radius: [0.003, 0.003], blend: 0 },
    { center: front(pelvisY - 0.155, 0, 0.002), radius: [0.003, 0.003], blend: 0 },
  ] });
  const pocketColor = new THREE.Color(panels.color).multiplyScalar(0.85).getHex();
  for (const { sign } of SIDES) {
    // Front-hip pocket at 58% of the pelvis half width, on the pelvis surface.
    const fx = 0.58;
    const halfWidthAtHip = sectionHalfWidth(garment.pelvis, pelvisY - 0.118);
    body.detail({
      joint: "pelvis", geometry: box,
      at: front(pelvisY - 0.118, sign * halfWidthAtHip * fx, 0.004),
      size: [0.072 * build, 0.03, 0.012],
      color: pocketColor, weave: panels.weave,
      rotation: [0.12, sign * -0.35, sign * -0.08],
    });
  }
}

/** Generates the roster costume in bind space and binds it to the existing pose rig. */
export function createFighterCostume(rig: SkeletalRig, archetype: PlayerArchetype, mobile: boolean): FighterCostume {
  const tier = getFighterGeometryTier(mobile);
  const bind = bindFighterRig(rig);
  const body = new FighterMeshGeometry(
    bind.indices,
    bind.positions,
    tier.tubeSides,
    tier.tubeRingSpacing,
    tier.tubeRingBlendStep,
  );
  const shape = new THREE.SphereGeometry(1, ...tier.detailSphere);
  // Small parts (finger segments) drop a subdivision: a finger is ~1.5 cm
  // across, so the small tier still reads round at a fraction of the cost.
  const small = new THREE.SphereGeometry(1, ...tier.smallSphere);
  // Knuckle bumps are ~2 cm nubs: the nub tier keeps them round cheaply.
  const nub = new THREE.SphereGeometry(1, ...tier.nubSphere);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const skin = getArchetypeSkinTone(archetype);
  try {
    const garment = addTorso(body, COSTUMES[archetype], archetype);
    addLimbs(
      body,
      COSTUMES[archetype],
      getHandStyle(archetype, skin),
      FOOTWEAR[archetype],
      { sphere: shape, small, nub, box },
    );
    addHeadgear(body, shape, archetype);
    addCollar(body, box, archetype, garment);
    addTailoring(body, box, archetype, garment);
    addTorsoDetail(body, box, archetype, garment);
    addPelvisDetail(body, box, archetype, garment);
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
    mesh.add(createFighterAccents(bind, mesh.skeleton, archetype, COSTUMES[archetype].build, mobile));
    return mesh;
  } finally {
    shape.dispose();
    small.dispose();
    nub.dispose();
    box.dispose();
  }
}

/**
 * Costume opacity for an anatomy-overlay strength in [0, 1].
 *
 * The training slider ("Anatomy opacity") previously drove only the
 * overlay while the costume was hard-coded to 16% — at the default 60%
 * overlay the dummy's silhouette nearly vanished and only the emissive
 * overlay lines remained (the "ghost stick figure" in bug screenshots).
 * Inverse coupling keeps a readable body at every slider position:
 * a faint overlay leaves a mostly-present costume, a strong overlay
 * fades it, but never below a 16% floor that preserves pose depth cues.
 */
export function getFighterCostumeXrayOpacity(anatomyOpacity: number): number {
  const overlay = THREE.MathUtils.clamp(anatomyOpacity, 0, 1);
  return THREE.MathUtils.clamp(0.42 - 0.26 * overlay, 0.16, 0.38);
}

/** The costume's own render parts: body, sculpted head and emissive accents. */
export interface FighterCostumeParts {
  readonly body: FighterCostume;
  readonly head: FighterCostume | undefined;
  readonly accents: FighterAccentMesh | undefined;
}

/**
 * Every skinned part of a costume. Shared by the x-ray fade and disposal so a
 * new part cannot be added without being faded and released too.
 */
export function getFighterCostumeParts(costume: FighterCostume): FighterCostumeParts {
  return {
    body: costume,
    head: getFighterHead(costume),
    accents: getFighterAccents(costume),
  };
}

/**
 * Make the rendered costume translucent while an anatomical overlay is active.
 * The returned cleanup restores the exact material state, including when the
 * training screen switches back to the normal costume or unmounts.
 */
export function applyFighterCostumeXray(
  costume: FighterCostume,
  opacity = 0.16,
): () => void {
  const parts = Object.values(getFighterCostumeParts(costume)).filter(
    (part): part is FighterCostume => part !== undefined,
  );
  const original = parts.map((part) => ({
    material: part.material,
    transparent: part.material.transparent,
    opacity: part.material.opacity,
    depthWrite: part.material.depthWrite,
  }));
  const visibleOpacity = THREE.MathUtils.clamp(opacity, 0, 1);

  for (const { material } of original) {
    material.transparent = true;
    material.opacity = visibleOpacity;
    material.depthWrite = false;
    material.needsUpdate = true;
  }

  return () => {
    for (const state of original) {
      state.material.transparent = state.transparent;
      state.material.opacity = state.opacity;
      state.material.depthWrite = state.depthWrite;
      state.material.needsUpdate = true;
    }
  };
}

/** Releases body, head, accents and skeleton. Streamed textures belong to their hook. */
export function disposeFighterCostume(costume: FighterCostume): void {
  for (const part of Object.values(getFighterCostumeParts(costume))) {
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
      const curl = currentFingerCurl[finger];
      const spread = index < 2 ? currentFingerSpread.indexMiddle : currentFingerSpread.ringPinky;
      // The costume binds its own finger bones (`bindFighterRig`), so a missing
      // one is a broken rig, not a reason to leave a hand half-posed: fail loudly
      // rather than rendering a hand with some fingers frozen.
      // Knuckle flexes first; spread only abducts at the MCP joint. The index
      // sits on the thumb (+Z) side for both hands, so a positive spread swings
      // the index outward and the pinky the other way.
      fingerBone(mesh, `${finger}_${suffix}`).rotation.set(
        0,
        sign * (index - 1.5) * 0.23 * spread,
        -sign * curl * FINGER_CURL_SPLIT.proximal,
      );
      fingerBone(mesh, `${finger}2_${suffix}`).rotation.set(
        0,
        0,
        -sign * curl * FINGER_CURL_SPLIT.distal,
      );
    });
    // Sweep toward the ulnar side, then press onto the curled fingers.
    // Wrap crosses the palm toward the little-finger side (−Z): a positive
    // Y rotation swings the +X thumb axis toward −Z on the right hand and
    // the −X thumb axis toward −Z on the left, so the sign follows `sign`.
    fingerBone(mesh, `thumb_${suffix}`).rotation.set(
      currentFingerCurl.thumb * THUMB_CURL.palmarTilt,
      sign * currentFingerCurl.thumb * THUMB_CURL.wrap,
      0,
    );
    fingerBone(mesh, `thumb2_${suffix}`).rotation.set(
      0,
      sign * currentFingerCurl.thumb * THUMB_CURL.tip,
      0,
    );
  }
}

/**
 * Finger bone of a bound costume, by name.
 *
 * Every costume builds the full finger chain (see `bindFighterRig`), so the
 * lookups cannot miss; a missing bone means the rig and the costume were built
 * from different skeletons, which is a bug worth failing on.
 */
function fingerBone(mesh: THREE.SkinnedMesh, name: string): THREE.Bone {
  const bone = mesh.skeleton.getBoneByName(name);
  if (!bone) throw new Error(`Fighter costume is missing its ${name} bone`);
  return bone;
}
