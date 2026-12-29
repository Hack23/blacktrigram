import { Matrix4, Quaternion, Vector3 } from "three";
import {
  BoneName,
  type Bone,
  type SkeletalAnimation,
  type SkeletalRig,
} from "../../../types/skeletal";
import { getEasingFunction } from "../builders/KeyframeInterpolation";

type Easing = ReturnType<typeof getEasingFunction>;

interface TrackKey<T> {
  readonly time: number;
  readonly value: T;
  readonly easing: Easing;
}

interface BoneTracks {
  readonly rotations: TrackKey<Quaternion>[];
  readonly offsets: TrackKey<Vector3>[];
}

export interface PreparedSkeletalPose {
  readonly tracks: ReadonlyMap<string, BoneTracks>;
  readonly start: number;
  readonly end: number;
}

const preparedClips = new WeakMap<SkeletalAnimation, PreparedSkeletalPose>();
const biomechanicalClips = new WeakMap<
  SkeletalAnimation,
  ReadonlySet<number>
>();
const limbPoses = new WeakMap<
  PreparedSkeletalPose,
  ReadonlySet<number>
>();
const zeroOffset = new Vector3();

/**
 * Enable continuous two-bone joint limits for a resolved canonical clip.
 * Protected authored times are supplied by the resolver so strike/guard poses
 * remain verbatim. The neutral final key is intentionally not protected: its
 * zero rotations would otherwise collapse both limb chains at playback.
 */
export function markBiomechanicalClip(
  clip: SkeletalAnimation,
  authoredTimes?: readonly number[],
): void {
  biomechanicalClips.set(
    clip,
    new Set(authoredTimes ?? clip.keyframes.map((key) => key.time)),
  );
  preparedClips.delete(clip);
}

/** Original protected times to carry through canonical clip transforms. */
export function getBiomechanicalAuthoredTimes(
  clip: SkeletalAnimation,
): ReadonlySet<number> | undefined {
  return biomechanicalClips.get(clip);
}

/** Cache authored tracks, not quantized samples or rig-dependent transforms. */
export function prepareSkeletalPose(clip: SkeletalAnimation): PreparedSkeletalPose {
  const cached = preparedClips.get(clip);
  if (cached) return cached;

  const tracks = new Map<string, BoneTracks>();
  const getBoneTracks = (name: string): BoneTracks => {
    let channels = tracks.get(name);
    if (!channels) {
      channels = { rotations: [], offsets: [] };
      tracks.set(name, channels);
    }
    return channels;
  };
  for (const key of clip.keyframes) {
    const { time } = key;
    const easing = getEasingFunction(key.easing);
    for (const [name, rotation] of key.boneRotations) {
      getBoneTracks(name).rotations.push({
        time,
        easing,
        value: new Quaternion().setFromEuler(rotation),
      });
    }
    for (const [name, offset] of key.bonePositions) {
      getBoneTracks(name).offsets.push({ time, easing, value: offset });
    }
  }
  const prepared = {
    tracks,
    start: clip.keyframes[0]?.time ?? 0,
    end: clip.keyframes.at(-1)?.time ?? 0,
  };
  preparedClips.set(clip, prepared);
  const authoredTimes = biomechanicalClips.get(clip);
  if (authoredTimes) {
    limbPoses.set(prepared, authoredTimes);
  }
  return prepared;
}

/** Internal holes are unkeyed; missing track endpoints use the rig's rest pose. */
function sampleTrack<T extends Quaternion | Vector3>(
  keys: readonly TrackKey<T>[] | undefined,
  rest: T,
  clock: { readonly time: number; readonly start: number; readonly end: number },
  write: (from: T, to: T, alpha: number) => void,
): void {
  const { time, start, end } = clock;
  const first = keys?.[0];
  if (!keys || !first) {
    write(rest, rest, 0);
    return;
  }

  let prev: TrackKey<T> | undefined;
  for (const next of keys) {
    if (time < next.time) {
      const fromTime = prev?.time ?? start;
      write(
        prev?.value ?? rest,
        next.value,
        next.easing((time - fromTime) / (next.time - fromTime)),
      );
      return;
    }
    prev = next;
  }
  if (prev && prev.time < end) {
    write(prev.value, rest, (time - prev.time) / (end - prev.time));
  } else {
    write(prev?.value ?? rest, prev?.value ?? rest, 0);
  }
}

function boneChain(bone: Bone): Bone[] {
  const chain: Bone[] = [];
  let current: Bone | null = bone;
  while (current) {
    chain.unshift(current);
    current = current.parent;
  }
  return chain;
}

function worldPosition(bone: Bone): Vector3 {
  const matrix = new Matrix4();
  for (const part of boneChain(bone)) {
    matrix.multiply(
      new Matrix4().compose(
        part.position,
        new Quaternion().setFromEuler(part.rotation),
        part.scale,
      ),
    );
  }
  return new Vector3().setFromMatrixPosition(matrix);
}

function worldQuaternion(bone: Bone): Quaternion {
  const result = new Quaternion();
  for (const part of boneChain(bone)) {
    result.multiply(new Quaternion().setFromEuler(part.rotation));
  }
  return result;
}

interface LimbChain {
  readonly proximal: BoneName;
  readonly middle: BoneName;
  readonly end: BoneName;
  readonly upperRotator: BoneName;
  readonly lowerRotator: BoneName;
  readonly terminal: BoneName;
  readonly pole: Vector3;
}

const LIMB_CHAINS: readonly LimbChain[] = [
  {
    proximal: BoneName.UPPER_ARM_L,
    middle: BoneName.ELBOW_L,
    end: BoneName.HAND_L,
    upperRotator: BoneName.UPPER_ARM_L,
    lowerRotator: BoneName.ELBOW_L,
    terminal: BoneName.HAND_L,
    pole: new Vector3(-0.45, -1, -0.15).normalize(),
  },
  {
    proximal: BoneName.UPPER_ARM_R,
    middle: BoneName.ELBOW_R,
    end: BoneName.HAND_R,
    upperRotator: BoneName.UPPER_ARM_R,
    lowerRotator: BoneName.ELBOW_R,
    terminal: BoneName.HAND_R,
    pole: new Vector3(0.45, -1, -0.15).normalize(),
  },
  {
    proximal: BoneName.HIP_L,
    middle: BoneName.KNEE_L,
    end: BoneName.FOOT_L,
    upperRotator: BoneName.HIP_L,
    lowerRotator: BoneName.KNEE_L,
    terminal: BoneName.FOOT_L,
    pole: new Vector3(-0.12, 0.15, 1).normalize(),
  },
  {
    proximal: BoneName.HIP_R,
    middle: BoneName.KNEE_R,
    end: BoneName.FOOT_R,
    upperRotator: BoneName.HIP_R,
    lowerRotator: BoneName.KNEE_R,
    terminal: BoneName.FOOT_R,
    pole: new Vector3(0.12, 0.15, 1).normalize(),
  },
];

// Keep a small margin away from singular IK poses only between authored keys.
// A fully extended strike key is allowed to remain straight; an intermediate
// sample must not collapse or hyperextend through the singular configuration.
const MIN_INTERMEDIATE_ANGLE = 0.2;
const MAX_INTERMEDIATE_ANGLE = Math.PI - 0.25;

// Lightweight Three.js test doubles can omit parts of the transform API. The
// original playback path remains usable with those rigs; real Three.js rigs
// always satisfy this check and receive the continuous correction.
const canApplyBiomechanicalLimits =
  typeof Matrix4 === "function" &&
  typeof Matrix4.prototype.compose === "function" &&
  typeof Matrix4.prototype.multiply === "function" &&
  typeof Vector3.prototype.setFromMatrixPosition === "function" &&
  typeof Vector3.prototype.addScaledVector === "function" &&
  typeof Vector3.prototype.applyQuaternion === "function" &&
  typeof Vector3.prototype.lengthSq === "function" &&
  typeof Quaternion.prototype.setFromUnitVectors === "function" &&
  typeof Quaternion.prototype.invert === "function";

function isAuthoredTime(
  authoredTimes: ReadonlySet<number>,
  time: number,
): boolean {
  for (const authored of authoredTimes) {
    if (Math.abs(authored - time) < 1e-7) return true;
  }
  return false;
}

/** Per-rig scratch space for exact pose sampling and interrupted crossfades. */
export class SkeletalPosePlayback {
  private readonly bones;
  private readonly rotation = new Quaternion();
  private readonly position = new Vector3();
  private readonly clock = { time: 0, start: 0, end: 0 };
  private readonly writeRotation = (from: Quaternion, to: Quaternion, t: number) => {
    this.rotation.slerpQuaternions(from, to, t);
  };
  private readonly writeOffset = (from: Vector3, to: Vector3, t: number) => {
    this.position.lerpVectors(from, to, t);
  };

  constructor(private readonly rig: SkeletalRig) {
    this.bones = Array.from(rig.bones, ([name, bone]) => ({
      name,
      bone,
      rest: new Quaternion().setFromEuler(bone.restRotation),
      fromRotation: new Quaternion(),
      fromPosition: new Vector3(),
    }));
  }

  /** Capture the displayed pose at a handoff, even during another blend. */
  capture(): void {
    for (const { bone, fromRotation, fromPosition } of this.bones) {
      fromRotation.setFromEuler(bone.rotation);
      fromPosition.copy(bone.position);
    }
  }

  private clampLimb(chain: LimbChain): void {
    const proximal = this.rig.bones.get(chain.proximal);
    const middle = this.rig.bones.get(chain.middle);
    const end = this.rig.bones.get(chain.end);
    const lowerBone = this.rig.bones.get(chain.lowerRotator);
    const upperBone = this.rig.bones.get(chain.upperRotator);
    const terminal = this.rig.bones.get(chain.terminal);
    if (
      !proximal ||
      !middle ||
      !end ||
      !lowerBone ||
      !upperBone ||
      !terminal ||
      !lowerBone.parent
    ) {
      return;
    }

    const proximalPosition = worldPosition(proximal);
    const middlePosition = worldPosition(middle);
    const endPosition = worldPosition(end);
    const upperVector = middlePosition.clone().sub(proximalPosition);
    const lowerVector = endPosition.clone().sub(middlePosition);
    const targetVector = endPosition.clone().sub(proximalPosition);
    const upperLength = upperVector.length();
    const lowerLength = lowerVector.length();
    const targetLength = targetVector.length();
    if (
      upperLength < 1e-6 ||
      lowerLength < 1e-6 ||
      targetLength < 1e-6
    ) {
      return;
    }

    const upper = upperVector.clone().normalize();
    const lower = lowerVector.clone().normalize();
    const angle = Math.acos(
      Math.max(-1, Math.min(1, -upper.dot(lower))),
    );
    if (angle >= MIN_INTERMEDIATE_ANGLE && angle <= MAX_INTERMEDIATE_ANGLE) {
      return;
    }

    // The interior angle and proximal-to-end distance are related by the
    // two-bone triangle. Move the end only along its existing direction, by
    // the smallest distance that makes the requested angle feasible.
    const targetDirection = targetVector.clone().normalize();
    const distanceAtAngle = (value: number) => Math.sqrt(Math.max(
      0,
      upperLength * upperLength +
        lowerLength * lowerLength -
        2 * upperLength * lowerLength * Math.cos(value),
    ));
    const limitedDistance = Math.max(
      distanceAtAngle(MIN_INTERMEDIATE_ANGLE),
      Math.min(distanceAtAngle(MAX_INTERMEDIATE_ANGLE), targetLength),
    );

    // Keep the existing bend side. At a singular pose its perpendicular is
    // zero, so use the anatomical pole (with a deterministic fallback) rather
    // than allowing an arbitrary zero vector to choose a fold direction.
    let perpendicular = upperVector
      .clone()
      .addScaledVector(targetDirection, -upperVector.dot(targetDirection));
    if (perpendicular.lengthSq() < 1e-8) {
      const parent = upperBone.parent;
      const pole = chain.pole
        .clone()
        .applyQuaternion(parent ? worldQuaternion(parent) : new Quaternion());
      perpendicular = pole.addScaledVector(
        targetDirection,
        -pole.dot(targetDirection),
      );
      if (perpendicular.lengthSq() < 1e-8) {
        const alternate = Math.abs(targetDirection.y) < 0.9
          ? new Vector3(0, 1, 0)
          : new Vector3(1, 0, 0);
        perpendicular = alternate.addScaledVector(
          targetDirection,
          -alternate.dot(targetDirection),
        );
      }
    }
    if (perpendicular.lengthSq() < 1e-12) return;
    perpendicular.normalize();

    const along = (
      upperLength * upperLength -
      lowerLength * lowerLength +
      limitedDistance * limitedDistance
    ) / (2 * limitedDistance);
    const height = Math.sqrt(Math.max(
      0,
      upperLength * upperLength - along * along,
    ));
    const desiredUpper = targetDirection
      .clone()
      .multiplyScalar(along / upperLength)
      .addScaledVector(perpendicular, height / upperLength)
      .normalize();
    const desiredLower = targetDirection
      .clone()
      .multiplyScalar((limitedDistance - along) / lowerLength)
      .addScaledVector(perpendicular, -height / lowerLength)
      .normalize();

    const terminalWorld = worldQuaternion(terminal);
    const rotateWorld = (bone: Bone, delta: Quaternion): void => {
      const parentWorld = bone.parent ? worldQuaternion(bone.parent) : new Quaternion();
      const boneWorld = worldQuaternion(bone);
      const corrected = parentWorld
        .clone()
        .invert()
        .multiply(delta)
        .multiply(boneWorld)
        .normalize();
      bone.rotation.setFromQuaternion(corrected, bone.restRotation.order);
    };

    // Rotate the proximal chain first, then the lower chain in its new parent
    // frame. Both segment lengths and the proximal joint stay fixed; the end
    // lands on the corrected two-bone triangle rather than on an arbitrary arc.
    rotateWorld(
      upperBone,
      new Quaternion().setFromUnitVectors(upper, desiredUpper),
    );
    const rotatedLower = worldPosition(end)
      .sub(worldPosition(middle))
      .normalize();
    if (rotatedLower.lengthSq() > 1e-12) {
      rotateWorld(
        lowerBone,
        new Quaternion().setFromUnitVectors(rotatedLower, desiredLower),
      );
    }

    // Preserve the authored hand/foot orientation while its origin follows
    // the corrected lower segment.
    if (terminal.parent) {
      const terminalLocal = worldQuaternion(terminal.parent)
        .invert()
        .multiply(terminalWorld)
        .normalize();
      terminal.rotation.setFromQuaternion(
        terminalLocal,
        terminal.restRotation.order,
      );
    }
  }

  private applyLimbLimits(
    pose: PreparedSkeletalPose,
    time: number,
    blendWeight: number,
  ): void {
    const protectedTimes = limbPoses.get(pose);
    if (!protectedTimes || !canApplyBiomechanicalLimits) return;
    // A blend is a new pose even when its target clock is exactly on an
    // authored key. Correct it (and the captured handoff at weight zero), but
    // leave a fully displayed strike/guard key untouched to preserve reach.
    if (blendWeight === 1 && isAuthoredTime(protectedTimes, time)) return;
    for (const chain of LIMB_CHAINS) this.clampLimb(chain);
  }

  apply(pose: PreparedSkeletalPose, time: number, blendWeight = 1): void {
    this.clock.time = Math.min(Math.max(time, pose.start), pose.end);
    this.clock.start = pose.start;
    this.clock.end = pose.end;
    for (const { name, bone, rest, fromRotation, fromPosition } of this.bones) {
      const tracks = pose.tracks.get(name);
      sampleTrack(tracks?.rotations, rest, this.clock, this.writeRotation);
      sampleTrack(tracks?.offsets, zeroOffset, this.clock, this.writeOffset);
      this.position.add(bone.restPosition);
      if (blendWeight < 1) {
        this.rotation.slerp(fromRotation, 1 - blendWeight);
        this.position.lerp(fromPosition, 1 - blendWeight);
      }
      bone.rotation.setFromQuaternion(this.rotation, bone.restRotation.order);
      bone.position.copy(this.position);
    }
    this.applyLimbLimits(pose, this.clock.time, blendWeight);
  }
}
