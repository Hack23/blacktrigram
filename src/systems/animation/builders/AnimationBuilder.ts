/**
 * Animation Builder - Fluent API for creating skeletal animations
 *
 * Provides a cleaner, more maintainable way to define animations with
 * reduced boilerplate and better readability.
 *
 * @module systems/animation/AnimationBuilder
 * @category Animation System
 * @korean 애니메이션빌더
 */

import * as THREE from "three";
import type { AnimationKeyframe, SkeletalAnimation } from "@/types/skeletal";
import { BoneName } from "@/types/skeletal";

/**
 * Keyframe builder for fluent keyframe construction
 * @korean 키프레임빌더
 */
class KeyframeBuilder {
  private time: number;
  private easing: string;
  private boneRotations: Map<BoneName, THREE.Euler>;
  private bonePositions: Map<BoneName, THREE.Vector3>;
  private parentBuilder: AnimationBuilder | null = null;

  constructor(time: number, easing: string = "linear") {
    this.time = time;
    this.easing = easing;
    this.boneRotations = new Map();
    this.bonePositions = new Map();
  }

  /**
   * Set parent animation builder (for chaining)
   * @internal
   */
  setParent(parent: AnimationBuilder): this {
    this.parentBuilder = parent;
    return this;
  }

  /**
   * Add bone rotation to keyframe
   * @param bone - Bone to rotate
   * @param x - X rotation in radians
   * @param y - Y rotation in radians
   * @param z - Z rotation in radians
   * @param order - Rotation order (default: XYZ)
   * @returns This builder for chaining
   */
  rotate(
    bone: BoneName,
    x: number,
    y: number,
    z: number,
    order: THREE.EulerOrder = "XYZ",
  ): this {
    this.boneRotations.set(bone, new THREE.Euler(x, y, z, order));
    return this;
  }

  /**
   * Add bone position to keyframe
   * @param bone - Bone to position
   * @param x - X position
   * @param y - Y position
   * @param z - Z position
   * @returns This builder for chaining
   */
  position(bone: BoneName, x: number, y: number, z: number): this {
    this.bonePositions.set(bone, new THREE.Vector3(x, y, z));
    return this;
  }

  /**
   * Build the keyframe and return to animation builder
   * @returns Animation builder for chaining
   */
  build(): AnimationBuilder {
    const keyframe: AnimationKeyframe = {
      time: this.time,
      easing: this.easing as "linear" | "ease-in" | "ease-out" | "ease-in-out",
      boneRotations: this.boneRotations,
      bonePositions: this.bonePositions,
    };

    if (this.parentBuilder) {
      this.parentBuilder.addKeyframe(keyframe);
      return this.parentBuilder;
    }

    // This indicates incorrect usage of the builder API; parent must be set via setParent(...)
    throw new Error(
      "KeyframeBuilder.build() called without a parent AnimationBuilder. Ensure setParent(...) is called before build().",
    );
  }
}

/**
 * Animation builder for fluent animation construction
 * @korean 애니메이션빌더
 */
export class AnimationBuilder {
  private animationName: string;
  private koreanName: string;
  private duration: number;
  private loop: boolean;
  private type: "attack" | "defense" | "movement" | "idle";
  private keyframes: AnimationKeyframe[];

  private constructor(name: string) {
    this.animationName = name;
    this.koreanName = name;
    this.duration = 1.0;
    this.loop = false;
    this.type = "idle";
    this.keyframes = [];
  }

  /**
   * Create a new animation builder
   * @param name - Animation name
   * @returns New animation builder
   */
  static create(name: string): AnimationBuilder {
    return new AnimationBuilder(name);
  }

  /**
   * Set Korean name for animation
   * @param name - Korean name
   * @returns This builder for chaining
   */
  withKoreanName(name: string): this {
    this.koreanName = name;
    return this;
  }

  /**
   * Set animation duration
   * @param seconds - Duration in seconds
   * @returns This builder for chaining
   */
  withDuration(seconds: number): this {
    this.duration = seconds;
    return this;
  }

  /**
   * Set animation loop behavior
   * @param shouldLoop - Whether animation should loop
   * @returns This builder for chaining
   */
  withLoop(shouldLoop: boolean): this {
    this.loop = shouldLoop;
    return this;
  }

  /**
   * Set animation type
   * @param animType - Animation type
   * @returns This builder for chaining
   */
  withType(animType: "attack" | "defense" | "movement" | "idle"): this {
    this.type = animType;
    return this;
  }

  /**
   * Add a keyframe to the animation
   * @param time - Time of keyframe in seconds
   * @param easing - Easing function name
   * @returns Keyframe builder for defining keyframe contents
   */
  keyframe(time: number, easing: string = "linear"): KeyframeBuilder {
    const kfBuilder = new KeyframeBuilder(time, easing);
    kfBuilder.setParent(this);
    return kfBuilder;
  }

  /**
   * Add a pre-built keyframe directly
   * @param keyframe - Complete keyframe
   * @returns This builder for chaining
   */
  addKeyframe(keyframe: AnimationKeyframe): this {
    this.keyframes.push(keyframe);
    return this;
  }

  /**
   * Build the complete animation
   * @returns Complete skeletal animation
   */
  build(): SkeletalAnimation {
    return {
      name: this.animationName,
      koreanName: this.koreanName,
      duration: this.duration,
      loop: this.loop,
      type: this.type,
      keyframes: this.keyframes,
    };
  }
}

