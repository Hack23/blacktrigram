/**
 * Guard-aware versions of movement and action clips.
 *
 * A fighter never leaves their stance: they walk, step, strike and recover from
 * the guard of the current trigram and lead side. The catalogs hold neutral
 * clips; this module fits them to a guard and caches the result.
 *
 * - Locomotion keeps its legs and wears the guard's arms and spine
 * - Steps and side switches are built from the guard's own foot placement
 * - Techniques, blocks and hits start and end in the guard; hand techniques
 *   and blocks also keep the stance's feet planted throughout
 *
 * @module systems/animation/catalogs/GuardedMotion
 * @category Animation
 * @korean 방어자세유지동작
 */

import { Euler, Quaternion, Vector3 } from "three";
import type { TrigramStance } from "@/types/common";
import type { PlayerAnimation } from "@/types/player-visual";
import {
  BoneName,
  type AnimationKeyframe,
  type SkeletalAnimation,
} from "@/types/skeletal";
import {
  getStepSpec,
  getStanceStepRange,
  MOVE_DIRECTION_VECTORS,
  stepArcOffset,
  stepProgress,
  type MoveDirection,
  type StepSpec,
} from "../../movement/StepMotion";
import {
  createScaledHumanoidRig,
  DEFAULT_LEG_GEOMETRY,
  getBoneWorldPosition,
  solveLegRotations,
  type LegGeometry,
  type LegTargets,
} from "../builders/SkeletonRig";
import { applyLaterality } from "../core/LateralityTransform";
import type { PhysicalAttributes } from "@/types";
import { DEFAULT_BODY_ATTRIBUTES } from "@/systems/vitalpoint/VitalPointBodyMapping";
import {
  getBiomechanicalAuthoredTimes,
  markBiomechanicalClip,
  prepareSkeletalPose,
  SkeletalPosePlayback,
} from "../core/SkeletalPosePlayback";
import { getEasingFunction } from "../builders/KeyframeInterpolation";
import { DEFAULT_ANIMATION_CONFIGS } from "../core/AnimationStateMachine";
import type { AnimationState } from "../core/types";
import {
  getGuardFootPlacement,
  getGroundedGuardFootPlacement,
} from "./GuardFootPlacement";
import { STANCE_GUARD_CONFIGS } from "./StanceGuardPoses";
import { GEON_IDLE_ANIMATION, getTrigramIdleAnimation } from "./StanceIdleAnimations";
import { getDirectionalGait } from "./StanceLocomotionAnimations";

type Laterality = "left" | "right";
type Vec3 = LegTargets["leftFoot"];

/** The fighter's current guard: stance plus lead side. @korean 현재방어자세 */
export interface GuardContext {
  readonly stance: TrigramStance;
  readonly laterality: Laterality;
  /** Travel relative to the fighter; defaults to the clip's own direction. */
  readonly moveDirection?: MoveDirection;
  /**
   * Leg geometry of the body playing the clip. When given, leg IK is solved
   * for that archetype's proportions instead of the default Musa rig.
   */
  readonly legGeometry?: LegGeometry;
  /**
   * Attributes `legGeometry` was derived from. Foot probing runs on a rig
   * scaled from these so probed targets and IK solves share one skeleton;
   * defaults to {@link DEFAULT_BODY_ATTRIBUTES} (the measurement rig).
   */
  readonly attributes?: PhysicalAttributes;
}

const LOWER_BODY: ReadonlySet<string> = new Set([
  BoneName.PELVIS,
  BoneName.HIP_L, BoneName.THIGH_L, BoneName.KNEE_L, BoneName.SHIN_L, BoneName.FOOT_L,
  BoneName.HIP_R, BoneName.THIGH_R, BoneName.KNEE_R, BoneName.SHIN_R, BoneName.FOOT_R,
]);
/** Torso bones a hit reaction may move; the limbs stay in guard. */
const HIT_REACTION_BONES: ReadonlySet<string> = new Set([
  BoneName.PELVIS, BoneName.SPINE_UPPER, BoneName.HEAD,
]);

const STEP_SAMPLES = 10;
const WALK_SEAM_SECONDS = 0.05;
const SIDE_SWITCH_HOP = 0.05;

const propagateBiomechanicalLimits = (
  source: SkeletalAnimation,
  target: SkeletalAnimation,
): SkeletalAnimation => {
  const authoredTimes = getBiomechanicalAuthoredTimes(source);
  if (authoredTimes) markBiomechanicalClip(target, [...authoredTimes]);
  return target;
};

const mirrored = new WeakMap<SkeletalAnimation, SkeletalAnimation>();
const walkCycles = new WeakMap<SkeletalAnimation, SkeletalAnimation>();
const fitted = new WeakMap<SkeletalAnimation, Map<string, SkeletalAnimation>>();
const built = new Map<string, SkeletalAnimation>();

/** Swap lead sides. Mirroring twice returns the original clip. @korean 좌우반전 */
export function mirrorClip(clip: SkeletalAnimation): SkeletalAnimation {
  const cached = mirrored.get(clip);
  if (cached) return propagateBiomechanicalLimits(clip, cached);
  const result = propagateBiomechanicalLimits(clip, applyLaterality(clip, "left"));
  mirrored.set(clip, result);
  mirrored.set(result, clip);
  return result;
}

const orient = (clip: SkeletalAnimation, side: Laterality): SkeletalAnimation =>
  side === "left" ? mirrorClip(clip) : clip;

/** Stance walks are single strides; alternate leads instead of snapping back. */
export function loopWalk(clip: SkeletalAnimation): SkeletalAnimation {
  const first = clip.keyframes[0];
  if (clip.loop || !first) return clip;
  const cached = walkCycles.get(clip);
  if (cached) return cached;
  const secondStride = clip.duration + WALK_SEAM_SECONDS;
  const duration = secondStride * 2;
  const cycle: SkeletalAnimation = {
    ...clip,
    loop: true,
    duration,
    keyframes: [
      ...clip.keyframes,
      ...mirrorClip(clip).keyframes.map((key) => ({
        ...key,
        time: key.time + secondStride,
      })),
      { ...first, time: duration },
    ],
  };
  walkCycles.set(clip, cycle);
  return cycle;
}

const getGuardClip = (stance: TrigramStance): SkeletalAnimation =>
  getTrigramIdleAnimation(stance) ?? GEON_IDLE_ANIMATION;

/** Resting frame of a guard for the given lead side. */
const getGuardFrame = (
  { stance, laterality }: Pick<GuardContext, "stance" | "laterality">,
): AnimationKeyframe => orient(getGuardClip(stance), laterality).keyframes[0];

function fit(
  clip: SkeletalAnimation,
  kind: string,
  { stance, laterality, legGeometry, attributes }: GuardContext,
  build: () => SkeletalAnimation,
): SkeletalAnimation {
  let variants = fitted.get(clip);
  if (!variants) {
    variants = new Map();
    fitted.set(clip, variants);
  }
  const probeKey = attributes
    ? `|${[
        attributes.totalHeight,
        attributes.legLength,
        attributes.armLength,
        attributes.shoulderWidth,
        attributes.torsoLength,
        attributes.neckLength,
        attributes.headSize,
      ].join("-")}`
    : "";
  const key = `${kind}|${stance}|${laterality}|${legGeometry?.id ?? "default"}${probeKey}`;
  const cached = variants.get(key);
  if (cached) return cached;
  const result = build();
  variants.set(key, result);
  return result;
}

/** Keep a clip's legs and pelvis; hold the guard with everything above. */
function wearGuard(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "wear", guard, () => {
    const upperBody = [...getGuardFrame(guard).boneRotations].filter(
      ([bone]) => !LOWER_BODY.has(bone),
    );
    return {
      ...clip,
      keyframes: clip.keyframes.map((key) => ({
        ...key,
        boneRotations: new Map([
          ...[...key.boneRotations].filter(([bone]) => LOWER_BODY.has(bone)),
          ...upperBody,
        ]),
        bonePositions: new Map(
          [...key.bonePositions].filter(([bone]) => bone === BoneName.PELVIS),
        ),
      })),
    };
  });
}

interface ProbeRig {
  readonly rig: ReturnType<typeof createScaledHumanoidRig>;
  readonly playback: SkeletalPosePlayback;
}

/**
 * FK probe rigs keyed by the leg-bearing attribute dims. Probing must run
 * on the same scaled skeleton the playback/measurement rigs use — the old
 * unscaled default rig sat ~0.05-0.1 m away frame-wise, so re-solved swing
 * feet clamped short of their probed targets (side-kick forward reach
 * measured 0.88 m instead of 0.99 m). Keys mirror the geometry id dims, so
 * the cache stays tiny (one entry per archetype).
 */
const probeRigs = new Map<string, ProbeRig>();

function getProbeRig(attributes?: PhysicalAttributes): ProbeRig {
  const attrs = attributes ?? DEFAULT_BODY_ATTRIBUTES;
  const key = [
    attrs.totalHeight,
    attrs.legLength,
    attrs.armLength,
    attrs.shoulderWidth,
    attrs.torsoLength,
    attrs.neckLength,
    attrs.headSize,
  ].join("|");
  let probe = probeRigs.get(key);
  if (!probe) {
    const rig = createScaledHumanoidRig(attrs);
    probe = { rig, playback: new SkeletalPosePlayback(rig) };
    probeRigs.set(key, probe);
  }
  return probe;
}

/** Rise/travel span of each foot across probed frames (0 = left, 1 = right). */
function footSpans(frames: readonly Vector3[][]): { rise: number; travel: number }[] {
  return [0, 1].map((side) => {
    const ys = frames.map((feet) => feet[side].y);
    const rise = Math.max(...ys) - Math.min(...ys);
    const travel = Math.max(
      ...frames.map(
        (feet) => Math.hypot(feet[side].x - frames[0][side].x, feet[side].z - frames[0][side].z),
      ),
    );
    return { rise, travel };
  });
}

/**
 * Whether both feet stay grounded through the clip (hand techniques,
 * blocks): neither foot rises, and neither drifts farther than a weight
 * shift. Authored feet may drift toward the generic base mid-clip (the
 * cross's rear foot slides ~0.14 m in authored space) — that drift is an
 * artifact, not a step, so the planted branch below re-solves both feet to
 * the stance guard's own placements.
 */
function keepsFeetGrounded(frames: readonly Vector3[][]): boolean {
  return footSpans(frames).every(
    (span) => span.rise <= SUPPORT_GROUND_TOLERANCE && span.travel <= SUPPORT_MAX_TRAVEL,
  );
}

/** Bone-pair world positions of a clip at every keyframe, probed on the rig. */
function probeChainPositions(
  clip: SkeletalAnimation,
  probe: ProbeRig,
  bones: readonly [BoneName, BoneName],
): Vector3[][] {
  const objs = bones.map((name) => probe.rig.bones.get(name));
  const prepared = prepareSkeletalPose(clip);
  return clip.keyframes.map(({ time }) => {
    probe.playback.apply(prepared, time);
    return objs.map((obj) => (obj ? getBoneWorldPosition(obj) : new Vector3()));
  });
}

/** Foot world positions of a clip at every keyframe, probed on the rig. */
function probeFootPositions(clip: SkeletalAnimation, probe: ProbeRig): Vector3[][] {
  return probeChainPositions(clip, probe, [BoneName.FOOT_L, BoneName.FOOT_R]);
}

/**
 * Authored knee-pole direction (pelvis frame) for one leg at one keyframe,
 * recovered from the probed knee offset off the hip→foot axis. Re-solving
 * legs in the guard fit without the authored pole collapses raised-knee
 * techniques onto the solver's forward default — a knee strike from a deep
 * stance folded its knee to ankle height even though the authored pole
 * pointed up-forward. The offset direction (not the thigh direction) is
 * what survives the stance fit: from a low pelvis the hip→foot axis itself
 * rotates upward, and a thigh-direction pole ends up parallel to it.
 */
function legPoleFor(
  knee: Vector3,
  hip: Vector3,
  foot: Vector3,
  pelvisRot: Euler | undefined,
): Vec3 | undefined {
  if (!pelvisRot) return undefined;
  // Plain component math (no Vector3 method chains): this runs inside
  // render paths whose environments may stub three with partial fakes.
  const dx = knee.x - (hip.x + foot.x) / 2;
  const dy = knee.y - (hip.y + foot.y) / 2;
  const dz = knee.z - (hip.z + foot.z) / 2;
  if (dx * dx + dy * dy + dz * dz < 1e-8) return undefined;
  // Rotate by the inverse pelvis quaternion (conjugate of the unit quat).
  const q = new Quaternion().setFromEuler(pelvisRot);
  const ix = -q.x, iy = -q.y, iz = -q.z, iw = q.w;
  const tx = 2 * (iy * dz - iz * dy);
  const ty = 2 * (iz * dx - ix * dz);
  const tz = 2 * (ix * dy - iy * dx);
  return [
    dx + iw * tx + (iy * tz - iz * ty),
    dy + iw * ty + (iz * tx - ix * tz),
    dz + iw * tz + (ix * ty - iy * tx),
  ];
}

/**
 * Maximum authored pelvis bob-down preserved by the guard anchoring below.
 * Deeper authored dips are builder-vs-guard base mismatch, not technique
 * intent: left unclamped they lever the solved support leg through the
 * floor next to deep-stance keyframes.
 */
const SUPPORT_BOB_DOWN_MAX = 0.06;

/**
 * Subdivide every keyframe segment into `parts` equal-time slices, sampling
 * rotations/positions on the segment's own eased path (linear-eased
 * midpoints). Planting below re-solves the legs at every keyframe, but
 * playback interpolates between them — with sparse 5-keyframe clips a
 * two-link slerp between pinned poses sags the support foot through the
 * floor mid-segment (measured −0.09 m on the Gon ssireum throw even though
 * every keyframe was planted). Dense keyframes shrink that deviation
 * quadratically (~1/9 at 3 parts) while the original keyframes, and with
 * them every peak pose, stay verbatim.
 *
 * Callers must subdivide the clip AS SETTLED (bookends already replaced by
 * the guard frame): midpoints sampled toward the authored starter/neutral
 * frames would encode motion toward poses settleIntoGuard discards (the
 * recovery segment's pelvis rises to authored standing height and sinks
 * the feet through the floor). plantInStance aligns the settled pelvis
 * offsets back into authored space so the guard anchoring math stays
 * uniform across the densified clip.
 */
function subdivideClip(clip: SkeletalAnimation, parts = 3): SkeletalAnimation {
  if (clip.loop || parts < 2 || clip.keyframes.length < 2) return clip;
  const out: AnimationKeyframe[] = [];
  const qFrom = new Quaternion();
  const qTo = new Quaternion();
  const qMid = new Quaternion();
  for (let index = 0; index < clip.keyframes.length - 1; index++) {
    const a = clip.keyframes[index];
    const b = clip.keyframes[index + 1];
    out.push(a);
    const segment = b.time - a.time;
    if (segment <= 0) continue;
    const ease = getEasingFunction(b.easing);
    for (let part = 1; part < parts; part++) {
      const fraction = part / parts;
      const alpha = ease(fraction);
      const boneRotations = new Map<string, Euler>();
      for (const [name, from] of a.boneRotations) {
        const to = b.boneRotations.get(name);
        if (!to) continue;
        qFrom.setFromEuler(from);
        let targetY = to.y;
        if (name === BoneName.PELVIS) {
          // Euler yaw can carry an authored full revolution (0 → 2π). Choose
          // the equivalent target yaw nearest the preceding key before making
          // a quaternion, otherwise slerp takes the short way backwards and
          // destroys the spin before the guard fit sees it.
          targetY = to.y + Math.round((from.y - to.y) / (Math.PI * 2)) * Math.PI * 2;
          qTo.setFromEuler(new Euler(to.x, targetY, to.z, to.order));
        } else {
          qTo.setFromEuler(to);
        }
        qMid.slerpQuaternions(qFrom, qTo, alpha);
        const midpoint = new Euler().setFromQuaternion(qMid, to.order);
        if (name === BoneName.PELVIS) {
          // setFromQuaternion normalizes yaw to [-π, π]. Restore the authored
          // revolution without changing the sampled orientation.
          const expectedY = from.y + (targetY - from.y) * alpha;
          midpoint.y += Math.round((expectedY - midpoint.y) / (Math.PI * 2)) * Math.PI * 2;
        }
        boneRotations.set(name, midpoint);
      }
      const bonePositions = new Map<string, Vector3>();
      for (const [name, from] of a.bonePositions) {
        const to = b.bonePositions.get(name);
        if (!to) continue;
        bonePositions.set(name, from.clone().lerp(to, alpha));
      }
      out.push({
        time: a.time + segment * fraction,
        boneRotations,
        bonePositions,
        easing: "linear",
      });
    }
  }
  out.push(clip.keyframes[clip.keyframes.length - 1]);
  return { ...clip, keyframes: out };
}

/**
 * Re-anchor a clip's pelvis motion onto the guard's pelvis offset, keeping
 * only the clip's own bob/shift relative to its first frame. Shared by both
 * planting paths so a kick in Gon (곤, deep horse guard) settles to guard
 * height smoothly instead of popping ~0.45 m at the bookend keyframes.
 */
function anchorPelvisOffset(
  offset: Vector3 | undefined,
  guardOffset: Vec3,
  base: Vec3,
): Vec3 {
  return [
    guardOffset[0] + (offset ? offset.x - base[0] : 0),
    // Bob-down clamped to SUPPORT_BOB_DOWN_MAX, matching pinSupportFoot:
    // deep authored dips otherwise sink the planted feet below the floor
    // between keyframes (the clamp bounds the dip; densified keyframes
    // above bound the interpolation sag).
    Math.max(
      guardOffset[1] + (offset ? offset.y - base[1] : 0),
      guardOffset[1] - SUPPORT_BOB_DOWN_MAX,
    ),
    guardOffset[2] + (offset ? offset.z - base[2] : 0),
  ];
}

/**
 * Rewrite a settled clip's bookend pelvis offsets to the AUTHORED clip's
 * first-frame pelvis offset (authored space). plantInStance anchors pelvis
 * motion relative to that authored base; the guard frame settleIntoGuard
 * installs at the bookends lives in guard space, which would corrupt the
 * relative math (and any densified midpoint lerping across the seam).
 * In authored space the anchored bookends map exactly onto the guard
 * pelvis offset, and the outer settle pass replaces them wholesale anyway.
 */
function alignSettledPelvis(
  settled: SkeletalAnimation,
  authored: SkeletalAnimation,
): SkeletalAnimation {
  if (settled.keyframes.length < 2) return settled;
  const base = authored.keyframes[0]?.bonePositions.get(BoneName.PELVIS);
  if (!base) return settled;
  const swap = (key: AnimationKeyframe): AnimationKeyframe => ({
    ...key,
    bonePositions: new Map([
      ...key.bonePositions,
      [BoneName.PELVIS, base.clone()],
    ]),
  });
  const keyframes = [...settled.keyframes];
  keyframes[0] = swap(keyframes[0]);
  keyframes[keyframes.length - 1] = swap(keyframes[keyframes.length - 1]);
  return { ...settled, keyframes };
}

/**
 * Keep the stance under a hand technique: the clip's hips turn and drive over
 * the guard's own feet instead of a generic base.
 *
 * The pelvis is anchored to the guard's height and weight depth, keeping only
 * the clip's own bob/shift *relative to its first frame* — a jab in Jin (진)
 * now launches from a low horse stance instead of standing height. The
 * written pelvis position is rewritten to the anchored offset so the IK legs
 * are solved for the pelvis that is actually rendered.
 */
function plantInStance(
  clip: SkeletalAnimation,
  ctx: GuardContext,
): SkeletalAnimation {
  const { stance, legGeometry, attributes } = ctx;
  return fit(clip, "plant", { stance, laterality: "right", legGeometry, attributes }, () => {
    const probe = getProbeRig(attributes);
    // The planted-vs-pinned branch is a property of the authored
    // keyframes: evaluating it on densified midpoints flips techniques
    // whose authored feet drift slightly between keyframes into the
    // unanchored path. Decide on the original, process the dense clip.
    // Both feet grounded takes the planted branch even when the authored
    // feet drift (cross rear foot): exactly-one-planted is the *kick*
    // support signature, and "both planted-ish" must not fall through to
    // the unanchored path, which left the pelvis popping ~0.14 m between
    // the guard bookend and the authored middle keys.
    const authoredFrames = probeFootPositions(subdivideClip(clip), probe);
    const planted = keepsFeetGrounded(authoredFrames);
    // Both feet leave the floor (a jump: the aerial spin kicks). Such a clip
    // takes off from the guard, not from its authored first-frame height, so
    // its bookends keep the guard pelvis (see alignSettledPelvis).
    const airborne = !planted && detectSupportSide(authoredFrames) < 0;
    // Settle first so densification samples toward the guard bookends the
    // clip will actually play between, then densify so the pin/anchor
    // below re-solves legs at sub-segment samples too — see subdivideClip
    // (support-foot and swing-foot floor sag in sparse segments).
    const settled = settleIntoGuard(clip, ctx);
    const dense = subdivideClip(
      airborne ? settled : alignSettledPelvis(settled, clip),
      4,
    );
    // Grounded placement: a stance whose ready posture raises a leg (Son's
    // crane stance) still strikes from two planted feet — idle/steps keep
    // the verbatim crane, attack clips ground the cocked leg.
    const guard = getGroundedGuardFootPlacement(
      STANCE_GUARD_CONFIGS[stance].guardPose,
    );
    if (!planted) {
      return pinSupportFoot(dense, guard, legGeometry, probe, detectSupportSide(authoredFrames));
    }
    const first = dense.keyframes[0]?.bonePositions.get(BoneName.PELVIS);
    const base: Vec3 = first ? [first.x, first.y, first.z] : guard.pelvisOffset;
    const knees = probeChainPositions(dense, probe, [BoneName.KNEE_L, BoneName.KNEE_R]);
    const hips = probeChainPositions(dense, probe, [BoneName.HIP_L, BoneName.HIP_R]);
    const feet = probeFootPositions(dense, probe);
    return {
      ...dense,
      keyframes: dense.keyframes.map((key, index) => {
        const offset = key.bonePositions.get(BoneName.PELVIS);
        const anchored = anchorPelvisOffset(
          offset,
          guard.pelvisOffset,
          base,
        );
        const turn = key.boneRotations.get(BoneName.PELVIS);
        const legs = solveLegRotations(
          {
            ...guard,
            pelvisOffset: anchored,
            pelvisRot: turn ? [turn.x, turn.y, turn.z] : guard.pelvisRot,
            leftLegPole: legPoleFor(knees[index][0], hips[index][0], feet[index][0], turn),
            rightLegPole: legPoleFor(knees[index][1], hips[index][1], feet[index][1], turn),
          },
          legGeometry,
        );
        return {
          ...key,
          boneRotations: new Map([...key.boneRotations, ...legs]),
          bonePositions: new Map([
            ...key.bonePositions,
            [BoneName.PELVIS, new Vector3(...anchored)],
          ]),
        };
      }),
    };
  });
}

/**
 * A pivoting support foot (축발회전) lifts/rotates its ankle origin by
 * ~0.12-0.17 m while its ball stays planted (rig-dependent), hence the
 * tolerance above a flat plant. Used comparatively (see pinSupportFoot):
 * exactly one side may read as planted for the pin to engage.
 */
const SUPPORT_GROUND_TOLERANCE = 0.22;
const SUPPORT_MAX_TRAVEL = 0.3;

/**
 * Which foot (0 = left, 1 = right) stays planted through a clip, or -1
 * when neither side reads as the clear support. Measured on AUTHORED-space
 * frames: travel is relative to the first sampled foot position, and the
 * settled clip's guard-frame bookend sits up to ~0.5 m from the authored
 * foot placements, which would defeat the travel test.
 *
 * Comparative planted-vs-swing detection: absolute rise thresholds are
 * rig-sensitive (a pivoting support ankle rises 0.12 m on the unscaled
 * rig but 0.17 m on scaled rigs, which silently disengaged the pin and
 * restored the pelvis pop). Exactly one side must stay on the ground; the
 * other leaves the ground (kicks rise ~1 m+, jumps lift both feet).
 *
 * Travel is deliberately not part of the test. A support foot that pivots
 * under a turning body (뒤차기 back kick) travels across the floor while its
 * heel stays down; that is the slide the pin exists to hold, so it must still
 * count as the support. Stepping throws are untouched: their support foot is
 * not the only grounded side (see the sacrifice throw in the gate probe).
 */
function detectSupportSide(frames: Vector3[][]): 0 | 1 | -1 {
  const spans = footSpans(frames);
  const plantedish = (span: { rise: number; travel: number }): boolean =>
    span.rise <= SUPPORT_GROUND_TOLERANCE;
  const leftPlanted = plantedish(spans[0]);
  const rightPlanted = plantedish(spans[1]);
  return leftPlanted && !rightPlanted ? 0 : rightPlanted && !leftPlanted ? 1 : -1;
}

/**
 * Pin the support foot of a grounded kick (뒷발 고정) to the guard's foot for
 * the whole technique. Authored clips start and settle in the guard but their
 * middle frames drift back to a generic base, sliding the planted foot; the
 * swinging leg keeps its probed trajectory. Airborne techniques (both feet
 * leave the ground) and stepping throws (support foot travels) are untouched.
 */
function pinSupportFoot(
  clip: SkeletalAnimation,
  guard: ReturnType<typeof getGuardFootPlacement>,
  geometry: LegGeometry | undefined,
  probe: ProbeRig,
  support: 0 | 1 | -1,
): SkeletalAnimation {
  if (clip.keyframes.length < 2 || support < 0) return clip;
  const frames = probeFootPositions(clip, probe);
  const knees = probeChainPositions(clip, probe, [BoneName.KNEE_L, BoneName.KNEE_R]);
  const hips = probeChainPositions(clip, probe, [BoneName.HIP_L, BoneName.HIP_R]);

  const supportFoot = support === 0 ? guard.leftFoot : guard.rightFoot;
  const supportYaw = support === 0 ? guard.leftFootYaw : guard.rightFootYaw;
  const swingYaw = support === 0 ? guard.rightFootYaw : guard.leftFootYaw;
  const swingFootBone = support === 0 ? BoneName.FOOT_R : BoneName.FOOT_L;
  // The pelvis HEIGHT is anchored onto the guard (as in the planted-feet
  // branch) so a kick thrown from a deep stance (Gon) does not pop ~0.45 m
  // between the settle bookends and the authored middle. X/Z stay authored:
  // full-axis anchoring dragged tuned kick contacts (axe/side kicks lost
  // ~0.1 m of measured height/reach to the guard's weight-commit shift).
  // Both legs re-solve against the anchored pelvis: the support foot to the
  // guard's target, the swinging foot to its probed absolute target — only
  // the swinging FOOT rotation is kept authored (toe point/chamber
  // orientation), hip and knee re-solve.
  const first = clip.keyframes[0]?.bonePositions.get(BoneName.PELVIS);
  const base: Vec3 = first ? [first.x, first.y, first.z] : guard.pelvisOffset;
  // Contact key = the swing foot's maximum forward reach. Recovery keys
  // after it are not aimed at a vital, so their goals are carried
  // pelvis-relative from the anchored hip: an absolute rechamber goal
  // authored against a standing pelvis lands inside the hip socket of a
  // deep stance and folds the knee forward past the strike peak.
  let peakIndex = 0;
  for (let i = 1; i < frames.length; i++) {
    if (frames[i][1 - support].z > frames[peakIndex][1 - support].z) {
      peakIndex = i;
    }
  }
  return {
    ...clip,
    keyframes: clip.keyframes.map((key, index) => {
      const offset = key.bonePositions.get(BoneName.PELVIS);
      const anchored: Vec3 = [
        offset ? offset.x : base[0],
        // Bob-down clamped: authored dips (deep-stance drives) otherwise
        // lever the solved support leg through the floor between keyframes
        // (measured −0.05 m on the Gon sweep from the −0.10 m authored dip).
        Math.max(
          guard.pelvisOffset[1] + (offset ? offset.y - base[1] : 0),
          guard.pelvisOffset[1] - SUPPORT_BOB_DOWN_MAX,
        ),
        offset ? offset.z : base[2],
      ];
      const turn = key.boneRotations.get(BoneName.PELVIS);
      const probed = frames[index][1 - support];
      // The probed foot target is absolute (builder-authored against the
      // opponent's vitals), so it must NOT follow the pelvis anchor — a
      // deep-stance sweep would bury its foot underground. When the
      // anchored pelvis moved far enough that the leg cannot reach the
      // target, solveLeg clamps along the pelvis→target direction,
      // preserving the height/forward ratio of the authored strike.
      let swing: Vec3 = [probed.x, probed.y, probed.z];
      // …but a target INSIDE minimum leg reach of the anchored hip (a
      // rechambered foot beside a deep-stance pelvis) folds the knee
      // forward past the strike peak along an unstable near-zero axis.
      // Push the goal out to a reachable tuck along the hip→target line.
      const geo = geometry ?? DEFAULT_LEG_GEOMETRY;
      const pelvisPos = new Vector3(
        anchored[0],
        geo.pelvisRestY + anchored[1],
        anchored[2],
      );
      const hipRest = new Vector3(
        (support === 0 ? 1 : -1) * geo.hipHalfWidth,
        -geo.hipDrop,
        0,
      ).applyQuaternion(
        new Quaternion().setFromEuler(
          turn ?? new Euler(...guard.pelvisRot),
        ),
      );
      const hipPos = pelvisPos.add(hipRest);
      if (index > peakIndex) {
        const goal = hipPos
          .clone()
          .add(new Vector3(...swing).sub(hips[index][1 - support]));
        goal.y = Math.max(goal.y, 0.045);
        swing = goal.toArray() as Vec3;
      }
      const toFoot = new Vector3(...swing).sub(hipPos);
      const minReach = 0.4;
      if (toFoot.length() < minReach) {
        const dir =
          toFoot.lengthSq() > 1e-6
            ? toFoot.normalize()
            : new Vector3(0, -0.3, 0.9).normalize();
        swing = hipPos
          .add(dir.multiplyScalar(minReach))
          .toArray() as Vec3;
      }
      const legs = solveLegRotations(
        {
          pelvisOffset: anchored,
          pelvisRot: turn ? [turn.x, turn.y, turn.z] : guard.pelvisRot,
          leftFoot: support === 0 ? supportFoot : swing,
          rightFoot: support === 1 ? supportFoot : swing,
          leftFootYaw: support === 0 ? supportYaw : swingYaw,
          rightFootYaw: support === 1 ? supportYaw : swingYaw,
          // Preserve the authored knee bend plane: re-solving the swing leg
          // with the default forward pole folds chambered knees under the
          // thigh from deep stances (see legPoleFor).
          leftLegPole: legPoleFor(knees[index][0], hips[index][0], frames[index][0], turn),
          rightLegPole: legPoleFor(knees[index][1], hips[index][1], frames[index][1], turn),
        },
        geometry,
      );
      const authoredSwingFoot = key.boneRotations.get(swingFootBone);
      return {
        ...key,
        boneRotations: new Map([
          ...key.boneRotations,
          ...legs.filter(([bone]) => bone !== swingFootBone),
          ...(authoredSwingFoot
            ? [[swingFootBone, authoredSwingFoot] as const]
            : []),
        ]),
        bonePositions: new Map([
          ...key.bonePositions,
          [BoneName.PELVIS, new Vector3(...anchored)],
        ]),
      };
    }),
  };
}

/**
 * Choose the equivalent guard yaw closest to the preceding pose. A spinning
 * technique must finish at guard yaw + 2π (or the mirrored equivalent), not
 * snap backwards to the shortest Euler representation of the same orientation.
 */
function continuousGuardFrame(
  clip: SkeletalAnimation,
  guard: GuardContext,
): AnimationKeyframe {
  const frame = getGuardFrame(guard);
  const previous = clip.keyframes[clip.keyframes.length - 2];
  const from = previous?.boneRotations.get(BoneName.PELVIS);
  const to = frame.boneRotations.get(BoneName.PELVIS);
  if (!from || !to) return frame;
  const turns = Math.round((from.y - to.y) / (Math.PI * 2));
  if (turns === 0) return frame;
  const rotation = new Euler(
    to.x,
    to.y + turns * Math.PI * 2,
    to.z,
    to.order,
  );
  return {
    ...frame,
    boneRotations: new Map(
      [...frame.boneRotations].map(([name, value]) => [
        name,
        name === BoneName.PELVIS ? rotation : value,
      ]),
    ),
  };
}

/** Start and/or end a one-shot clip in the fighter's guard. */
function settleIntoGuard(
  clip: SkeletalAnimation,
  guard: GuardContext,
  startsInGuard = true,
): SkeletalAnimation {
  if (clip.loop || clip.keyframes.length < 2) return clip;
  return fit(clip, startsInGuard ? "settle" : "recover", guard, () => {
    const startFrame = getGuardFrame(guard);
    const endFrame = continuousGuardFrame(clip, guard);
    const last = clip.keyframes.length - 1;
    return {
      ...clip,
      keyframes: clip.keyframes.map((key, index) => {
        const frame = index === last
          ? endFrame
          : startsInGuard && index === 0 ? startFrame : undefined;
        return frame
          ? {
              ...key,
              boneRotations: frame.boneRotations,
              bonePositions: frame.bonePositions,
            }
          : key;
      }),
    };
  });
}

/** Rock the torso of a fighter whose limbs stay in guard. */
function reactFromGuard(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "react", guard, () => {
    const { bonePositions } = getGuardFrame(guard);
    return settleIntoGuard(
      {
        ...clip,
        keyframes: clip.keyframes.map((key) => ({
          ...key,
          boneRotations: new Map(
            [...key.boneRotations].filter(([bone]) => HIT_REACTION_BONES.has(bone)),
          ),
          bonePositions,
        })),
      },
      guard,
    );
  });
}

/**
 * Walk or run cycle in the current guard. The cycle is authored leading with
 * the right foot (the canonical right-lead frame used by the kick and guard
 * catalogs); a left-lead fighter plays its mirror. The first stride therefore
 * always starts on the guard's own front foot, the same lead the H-key shift
 * sets, and the two strides alternate which foot leads. The upper body never
 * swaps sides mid-stride.
 */
function getGait(kind: "walk" | "run", guard: GuardContext): SkeletalAnimation {
  const { stance, laterality, moveDirection = "forward" } = guard;
  const gait = getDirectionalGait(kind, stance, moveDirection, guard.legGeometry);
  return fit(gait, "gait", guard, () => {
    const cycle = loopWalk(laterality === "right" ? gait : mirrorClip(gait));
    return { ...wearGuard(cycle, guard), name: orient(gait, laterality).name };
  });
}

/** Raise the block from the guard and keep it up until released. */
function holdBlock(clip: SkeletalAnimation, guard: GuardContext): SkeletalAnimation {
  return fit(clip, "hold", guard, () => {
    const raised = settleIntoGuard(clip, guard);
    const peak = Math.floor(raised.keyframes.length / 2);
    return {
      ...raised,
      duration: raised.keyframes[peak].time,
      keyframes: raised.keyframes.slice(0, peak + 1),
    };
  });
}

/** Clamp a time to the 0-1 progress of one foot's window inside a step. */
const windowed = (time: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));

/** One frame with planted or travelling feet; the upper body stays unkeyed. */
function legFrame(
  time: number,
  targets: LegTargets,
  geometry?: LegGeometry,
): AnimationKeyframe {
  return {
    time,
    easing: "linear",
    boneRotations: new Map([
      [BoneName.PELVIS, new Euler(...targets.pelvisRot)],
      ...solveLegRotations(targets, geometry),
    ]),
    bonePositions: new Map([
      [BoneName.PELVIS, new Vector3(...targets.pelvisOffset)],
    ]),
  };
}

/**
 * Biomechanics of one Korean footwork pattern (보법).
 *
 * Each pattern has its own foot sequencing, ankle contact, hip turn and weight
 * transfer instead of one generic alternating walk. Terminology follows
 * `<korean> (<Romanization>, <English>)`:
 * - 디딤발 (Didimbal): stepping foot, heel-first on advance
 * - 축발 (Chukbal): pivot/support foot, rotates on the ball
 * - 체중이동 (Chejung Idong): smooth transfer of center of mass
 */
interface StepMechanics {
  readonly koreanName: string;
  /** Progress window [from, to] of the first (leading) foot's swing. */
  readonly firstWindow: readonly [number, number];
  /** Progress window of the following foot's swing (or its follow-to-guard). */
  readonly secondWindow: readonly [number, number];
  /** Ankle pitch of the leading/following foot (+ = heel first, - = ball first). */
  readonly leadPitch: number;
  readonly followPitch: number;
  /** Center-of-mass dip during weight transfer (m). */
  readonly sink: number;
  /** Lateral/depth weight shift toward the support foot before transfer (m). */
  readonly weightShift: number;
  /** Peak pelvis yaw toward the direction of travel (rad). */
  readonly hipTurn: number;
  /** Upper-body forward (+)/back (-) lean during the step (rad). */
  readonly lean: number;
  /** Ball-of-foot rotation of the pivot/support foot (rad). */
  readonly pivotYaw: number;
  /**
   * Ball-of-foot yaw of the ANCHOR foot after it plants (rad, pivots only):
   * the 축발 rotates under the body as the fighter turns around it.
   */
  readonly anchorYaw?: number;
  /** Multiplier of the spec's peak foot lift. */
  readonly liftScale: number;
}

/** 전진보법 (Jeonjin Bobeop): lead foot heel strike, then weight transfer. */
const ADVANCE_MECHANICS: StepMechanics = {
  koreanName: "전진보법",
  firstWindow: [0, 0.6],
  secondWindow: [0.4, 1],
  leadPitch: 0.18,
  followPitch: 0.03,
  sink: 0.025,
  weightShift: 0.025,
  hipTurn: 0.06,
  lean: 0.025,
  pivotYaw: 0.04,
  liftScale: 1,
};

/** 후진보법 (Hujin Bobeop): rear foot ball-first retreat, guard stays forward. */
const RETREAT_MECHANICS: StepMechanics = {
  koreanName: "후진보법",
  firstWindow: [0, 0.6],
  secondWindow: [0.4, 1],
  leadPitch: -0.16,
  followPitch: -0.02,
  sink: 0.022,
  weightShift: 0.022,
  hipTurn: 0.05,
  lean: -0.012,
  pivotYaw: 0.04,
  liftScale: 0.85,
};

/** 측면보법 (Cheugmyeon Bobeop): near-side foot leads, feet never cross. */
const LATERAL_MECHANICS: StepMechanics = {
  koreanName: "측면보법",
  firstWindow: [0, 0.58],
  secondWindow: [0.42, 1],
  leadPitch: 0.06,
  followPitch: 0.02,
  sink: 0.024,
  weightShift: 0.025,
  hipTurn: 0.08,
  lean: 0.012,
  pivotYaw: 0.05,
  liftScale: 0.9,
};

/** 원형보 (Wonhyeongbo): arc around the opponent on a turning 축발 (Chukbal). */
const CIRCULAR_MECHANICS: StepMechanics = {
  koreanName: "원형보",
  firstWindow: [0, 0.62],
  // Pivot on the ball (축발) through the arc, then follow into the guard.
  secondWindow: [0.62, 1],
  leadPitch: 0.05,
  followPitch: 0,
  sink: 0.02,
  weightShift: 0.018,
  // Hips turn visibly toward the travel side (~29°) while the support foot
  // rotates on its ball (~32°), so the step reads as circling, not sliding.
  hipTurn: 0.5,
  lean: 0.012,
  pivotYaw: 0.55,
  liftScale: 0.8,
};

/**
 * 미끄럼보 (Mikkeureombo): BOTH feet glide together as one unit — no
 * alternating lift, stance width never changes, feet stay within a scuff
 * of the floor. (A sequenced lead/rear glide reads as a step, not a slide.)
 */
const SLIDE_MECHANICS: StepMechanics = {
  koreanName: "미끄럼보",
  firstWindow: [0, 1],
  secondWindow: [0, 1],
  leadPitch: 0,
  followPitch: 0,
  sink: 0.012,
  weightShift: 0.005,
  hipTurn: 0.05,
  lean: 0.008,
  pivotYaw: 0,
  liftScale: 0.9,
};

/**
 * 축족회전 (Chukjok Hoejeon): the support foot (축발) anchors on its ball and
 * rotates under the body while the travel-side foot sweeps around it and
 * the hips turn a quarter-turn over the anchored ball. Hip yaw peaks at
 * ~77° mid-pivot; the anchor foot's world-space IK target stays planted
 * (its window opens only at the end) while the pelvis rotates over it.
 */
const PIVOT_MECHANICS: StepMechanics = {
  koreanName: "축족회전",
  // Sweep foot glides around the anchor through the whole arc.
  firstWindow: [0, 1],
  // Anchor foot stays planted through the turn, then steps into the guard.
  secondWindow: [0.68, 1],
  leadPitch: 0,
  followPitch: 0,
  sink: 0.018,
  weightShift: 0.012,
  // Hips swing ~77° through the turn (envelope peak) on top of the anchor
  // foot's ~57° ball rotation — the body visibly rotates a quarter-turn
  // around the opponent instead of just translating sideways.
  hipTurn: 1.35,
  lean: 0.01,
  pivotYaw: 0.15,
  anchorYaw: 1.0,
  liftScale: 0.35,
};

/** 섞음보 (Seokkeumbo): tight lead-foot creep with the rear foot following. */
const SHUFFLE_MECHANICS: StepMechanics = {
  koreanName: "섞음보",
  firstWindow: [0, 0.45],
  secondWindow: [0.5, 1],
  leadPitch: 0.07,
  followPitch: 0.02,
  sink: 0.015,
  weightShift: 0.01,
  hipTurn: 0.04,
  lean: 0.008,
  pivotYaw: 0.02,
  liftScale: 0.8,
};

/**
 * L자 미끄럼보 (L-slide): glide forward as a unit (front foot sets the pace),
 * then, once the corner is reached at mid-clip, glide sideways as a unit.
 * Both feet skim throughout; the offset path turns the corner in buildStep.
 */
const L_SLIDE_MECHANICS: StepMechanics = {
  koreanName: "L미끄럼보",
  firstWindow: [0, 0.5],
  secondWindow: [0.12, 0.6],
  leadPitch: 0,
  followPitch: 0,
  sink: 0.012,
  weightShift: 0.005,
  hipTurn: 0.05,
  lean: 0.008,
  pivotYaw: 0,
  liftScale: 0.9,
};

function stepMechanics(
  state: PlayerAnimation,
  direction: MoveDirection,
): StepMechanics {
  // L-slides must be checked before the generic slide prefix (note the
  // trailing underscore: "footwork_slide_left" must NOT match).
  if (state.startsWith("footwork_slide_l_")) return L_SLIDE_MECHANICS;
  if (state.startsWith("footwork_slide")) return SLIDE_MECHANICS;
  if (state.startsWith("footwork_circular")) return CIRCULAR_MECHANICS;
  if (state.startsWith("footwork_pivot")) return PIVOT_MECHANICS;
  if (state.startsWith("footwork_shuffle")) return SHUFFLE_MECHANICS;
  if (direction.startsWith("forward")) return ADVANCE_MECHANICS;
  if (direction.startsWith("back")) return RETREAT_MECHANICS;
  return LATERAL_MECHANICS;
}

/** Which foot (0 = left, 1 = right) moves first for this pattern and direction. */
function firstMovingFoot(
  state: PlayerAnimation,
  direction: MoveDirection,
  guard: LegTargets,
): 0 | 1 {
  const mechanics = stepMechanics(state, direction);
  const pureLateral = direction === "left" || direction === "right";
  if (
    mechanics === CIRCULAR_MECHANICS ||
    mechanics === PIVOT_MECHANICS ||
    mechanics === LATERAL_MECHANICS ||
    // A lateral slide (미끄럼보 sideways) also leads with the near-side foot.
    (mechanics === SLIDE_MECHANICS && pureLateral)
  ) {
    // The foot on the side of travel leads; the opposite foot is the 축발.
    return direction.includes("left") ? 0 : 1;
  }
  if (direction.startsWith("back")) {
    // Retreat, slide-back and shuffle-back: the rear foot leads out first.
    return guard.leftFoot[2] <= guard.rightFoot[2] ? 0 : 1;
  }
  // Advance and forward slide/shuffle: the forward foot sets the distance.
  return guard.rightFoot[2] >= guard.leftFoot[2] ? 1 : 0;
}

/**
 * Build a pattern-specific right-lead step whose feet stay planted in the world.
 *
 * The caller moves the body by `stepProgress`; each foot is placed relative to
 * that moving body, so a planted foot slides back exactly as fast as the body
 * advances and both feet arrive in the guard.
 */
function buildStep(
  state: PlayerAnimation,
  stance: TrigramStance,
  spec: StepSpec,
  direction: MoveDirection,
  duration: number,
  geometry?: LegGeometry,
): SkeletalAnimation {
  const mechanics = stepMechanics(state, direction);
  const guard = getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);
  const travel = MOVE_DIRECTION_VECTORS[direction];
  const first = firstMovingFoot(state, direction, guard);

  // Same stance-scaled distance the world plan uses, so clip and tracker
  // travel together. Circling steps (원형보·축발회전) bow toward the opponent
  // (+Z in clip space) instead of translating in a straight line.
  const range = getStanceStepRange(stance);
  const chord = {
    x: travel.x * spec.distance * range,
    z: travel.z * spec.distance * range,
  };
  let bulge = { x: -travel.z, z: travel.x };
  if (bulge.z < 0) bulge = { x: -bulge.x, z: -bulge.z };
  // Two-leg L path (L자 미끄럼보): the offset turns the corner at mid-clip —
  // first leg forward, then the sideways leg — mirroring the tracker plan.
  const legOffsets = spec.legs?.map((leg) => {
    const v = MOVE_DIRECTION_VECTORS[leg.direction];
    return { x: v.x * leg.distance * range, z: v.z * leg.distance * range };
  });
  const offsetAt = (u: number) => {
    if (legOffsets?.length === 2) {
      const [first, second] = legOffsets;
      return u < 0.5
        ? { x: first.x * (u * 2), z: first.z * (u * 2) }
        : {
            x: first.x + second.x * ((u - 0.5) * 2),
            z: first.z + second.z * ((u - 0.5) * 2),
          };
    }
    return spec.arcAngle
      ? stepArcOffset(chord, bulge, spec.arcAngle, u)
      : { x: chord.x * u, z: chord.z * u };
  };

  const turnSign = direction.includes("left")
    ? -1
    : direction.includes("right")
      ? 1
      : first === 0
        ? -1
        : 1;

  const placeFoot = (home: Vec3, side: 0 | 1, t: number): Vec3 => {
    const isFirst = side === first;
    const window = isFirst ? mechanics.firstWindow : mechanics.secondWindow;
    const swing = windowed(t, window[0], window[1]);
    const ahead = offsetAt(stepProgress(swing));
    const now = offsetAt(stepProgress(t));
    // Foot targets are world-space IK targets (see legFrame): the pelvis
    // yaw does not drag a planted target with it, so the anchor foot stays
    // fixed simply by holding its target (swing = 0 until its window opens)
    // while the hips rotate over it.
    return [
      home[0] + ahead.x - now.x,
      home[1] + spec.lift * mechanics.liftScale * Math.sin(Math.PI * swing),
      home[2] + ahead.z - now.z,
    ];
  };

  const footPitch = (side: 0 | 1, t: number): number => {
    const isFirst = side === first;
    const window = isFirst ? mechanics.firstWindow : mechanics.secondWindow;
    const swing = windowed(t, window[0], window[1]);
    return (isFirst ? mechanics.leadPitch : mechanics.followPitch) *
      Math.sin(Math.PI * swing);
  };

  const footYaw = (side: 0 | 1, t: number, base: number): number => {
    // Pivot (축족회전): the ANCHOR foot (second foot) rotates on its ball in
    // the direction of the turn through the middle of the pivot, then
    // re-plants square at the end.
    if (mechanics.anchorYaw && side !== first) {
      const anchorTurn = windowed(t, 0.2, 0.85);
      return base + turnSign * mechanics.anchorYaw * Math.sin(Math.PI * anchorTurn);
    }
    if (side === first) return base;
    return base - Math.sign(base || 1) * mechanics.pivotYaw * Math.sin(Math.PI * t);
  };

  const [px, py, pz] = guard.pelvisOffset;
  // Center of mass loads the support foot first (준비), then follows the
  // stepping foot (체중이동); both offsets vanish at the guard boundaries.
  const support = first === 0 ? guard.rightFoot : guard.leftFoot;
  const supportLen = Math.hypot(support[0] - px, support[2] - pz) || 1;

  return {
    name: state,
    koreanName: mechanics.koreanName,
    duration,
    loop: false,
    type: "movement",
    keyframes: Array.from({ length: STEP_SAMPLES + 1 }, (_, index) => {
      const t = index / STEP_SAMPLES;
      const envelope = Math.sin(Math.PI * t);
      const shift = mechanics.weightShift * envelope * (1 - 2 * t);
      return legFrame(
        duration * t,
        {
          ...guard,
          pelvisOffset: [
            px + ((support[0] - px) / supportLen) * shift,
            py - mechanics.sink * envelope,
            pz + ((support[2] - pz) / supportLen) * shift,
          ],
          pelvisRot: [
            guard.pelvisRot[0],
            guard.pelvisRot[1] + mechanics.hipTurn * envelope * turnSign,
            guard.pelvisRot[2],
          ],
          leftFoot: placeFoot(guard.leftFoot, 0, t),
          rightFoot: placeFoot(guard.rightFoot, 1, t),
          leftFootYaw: footYaw(0, t, guard.leftFootYaw ?? 0.1),
          rightFootYaw: footYaw(1, t, guard.rightFootYaw ?? -0.12),
          leftFootPitch: footPitch(0, t),
          rightFootPitch: footPitch(1, t),
        },
        geometry,
      );
    }),
  };
}

/**
 * Counter-rotate the spine against the hips and lean subtly with the step,
 * keeping the hands and head in the guard (상하분리).
 */
function addStepTorsoDynamics(
  clip: SkeletalAnimation,
  guard: GuardContext,
  lean: number,
): SkeletalAnimation {
  return fit(clip, "torso", guard, () => {
    const basePelvisY = clip.keyframes[0]?.boneRotations.get(BoneName.PELVIS)?.y ?? 0;
    const last = clip.keyframes.length - 1;
    return {
      ...clip,
      keyframes: clip.keyframes.map((key, index) => {
        const t = last > 0 ? index / last : 0;
        // Counter-rotation (상하분리): shares below sum to 1.5×, so 0.67
        // keeps the chest (and guard hands) facing the opponent even when
        // the hips make a large turn (pivot ~77°).
        const counter = -((key.boneRotations.get(BoneName.PELVIS)?.y ?? 0) - basePelvisY) * 0.67;
        const bow = lean * Math.sin(Math.PI * t);
        const adjust = (bone: BoneName, share: number): [BoneName, Euler] => {
          const base = key.boneRotations.get(bone) ?? new Euler();
          return [
            bone,
            new Euler(base.x + bow * share, base.y + counter * share, base.z, base.order),
          ];
        };
        return {
          ...key,
          boneRotations: new Map([
            ...key.boneRotations,
            adjust(BoneName.SPINE_LOWER, 1),
            adjust(BoneName.SPINE_MIDDLE, 0.5),
          ]),
        };
      }),
    };
  });
}

function getStep(
  state: PlayerAnimation,
  spec: StepSpec,
  guard: GuardContext,
): SkeletalAnimation {
  const { stance, laterality } = guard;
  const travel = guard.moveDirection ?? spec.direction;
  // Steps are built right-lead; mirror the travel so it survives the mirroring.
  const direction = laterality === "left" ? flipSide(travel) : travel;
  const key = `${state}|${stance}|${direction}|${guard.legGeometry?.id ?? "default"}`;
  let step = built.get(key);
  if (!step) {
    step = buildStep(
      state,
      stance,
      spec,
      direction,
      getStateDuration(state),
      guard.legGeometry,
    );
    built.set(key, step);
  }
  return addStepTorsoDynamics(
    wearGuard(orient(step, laterality), guard),
    guard,
    stepMechanics(state, direction).lean,
  );
}

function flipSide(direction: MoveDirection): MoveDirection {
  if (direction.includes("left")) {
    return direction.replace("left", "right") as MoveDirection;
  }
  return direction.replace("right", "left") as MoveDirection;
}

function getStateDuration(state: PlayerAnimation): number {
  return DEFAULT_ANIMATION_CONFIGS.get(state as AnimationState)?.duration ?? 0.3;
}

/** Hop from the opposite lead into the current one. @korean 발바꿈 */
function getSideSwitch({ stance, laterality, legGeometry }: GuardContext): SkeletalAnimation {
  const key = `side_switch|${stance}|${legGeometry?.id ?? "default"}`;
  let clip = built.get(key);
  if (!clip) {
    const duration = getStateDuration("stance_side_switch");
    const guard = getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);
    const [px, py, pz] = guard.pelvisOffset;
    const passing = (foot: Vec3): Vec3 => [foot[0], foot[1] + SIDE_SWITCH_HOP, pz];
    clip = {
      name: "stance_side_switch",
      koreanName: "발바꿈",
      duration,
      loop: false,
      type: "movement",
      keyframes: [
        { ...getGuardFrame({ stance, laterality: "left" }), time: 0 },
        legFrame(
          duration * 0.5,
          {
            ...guard,
            pelvisOffset: [px, py + SIDE_SWITCH_HOP / 2, pz],
            pelvisRot: [0, 0, 0],
            leftFoot: passing(guard.leftFoot),
            rightFoot: passing(guard.rightFoot),
          },
          legGeometry,
        ),
        {
          ...getGuardFrame({ stance, laterality: "right" }),
          time: duration,
          easing: "ease-out",
        },
      ],
    };
    built.set(key, clip);
  }
  return orient(clip, laterality);
}

/**
 * Fit a visual state to the fighter's guard.
 *
 * @param state - Visual state being played
 * @param clip - Neutral clip selected for that state, right-lead
 * @param guard - Current stance, lead side and travel direction
 * @param holding - Whether a block is being held
 * @returns The clip to play, already oriented for the lead side
 * @korean 방어자세동작선택
 */
export function resolveGuardedClip(
  state: PlayerAnimation,
  clip: SkeletalAnimation,
  guard: GuardContext,
  holding = false,
): SkeletalAnimation {
  const { stance, laterality } = guard;
  const withBiomechanicalLimits = (resolved: SkeletalAnimation) =>
    propagateBiomechanicalLimits(clip, resolved);
  if (state === "walk" || state === "run") return getGait(state, guard);
  if (state === "stance_side_switch") return getSideSwitch(guard);
  if (state === "idle" || state.startsWith("stance_")) {
    return orient(getGuardClip(stance), laterality);
  }

  const step = getStepSpec(state);
  if (step) return getStep(state, step, guard);

  // Falls and turns name a side of the arena, not of the stance.
  if (/^(fall|ground)_/.test(state)) return clip;
  if (state.startsWith("turn_")) {
    return withBiomechanicalLimits(settleIntoGuard(clip, guard));
  }
  if (state === "hit") {
    return withBiomechanicalLimits(reactFromGuard(clip, guard));
  }

  if (state === "death") {
    return withBiomechanicalLimits(orient(clip, laterality));
  }
  if (state.startsWith("recovery_")) {
    return withBiomechanicalLimits(
      settleIntoGuard(orient(clip, laterality), guard, false),
    );
  }

  const oriented = orient(plantInStance(clip, guard), laterality);
  return withBiomechanicalLimits(
    holding ? holdBlock(oriented, guard) : settleIntoGuard(oriented, guard),
  );
}
