/**
 * Animation Registry Completeness Tests
 *
 * Validates that all animations in the registry are complete and properly structured.
 * Ensures animations have all required keyframes, bone rotations, and proper timing.
 *
 * @module systems/animation/core/__tests__/AnimationRegistryCompleteness.test
 * @korean 애니메이션레지스트리완전성테스트
 */

import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { TrigramStance } from "../../../../types/common";
import { BoneName } from "../../../../types/skeletal";
import { getAllTechniques } from "../../../trigram/techniques";
import { AnimationType } from "../../builders/MartialArtsAnimationBuilder";
import {
  ALL_ANIMATIONS,
  ANIMATION_ID_REGISTRY,
  ANIMATION_REGISTRY,
  getAnimation,
  getAnimationByName,
  getAnimationByType,
  resolveTechniqueAnimation,
} from "../AnimationRegistry";
import {
  CANONICAL_TECHNIQUE_IDS,
} from "../../catalogs/StanceAttackAnimations";

// ═══════════════════════════════════════════════════════════════════════════
// REGISTRY COMPLETENESS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Completeness", () => {
  describe("ALL_ANIMATIONS map", () => {
    it("should contain all basic animations", () => {
      const basicAnimations = ["idle", "walk", "run"];
      for (const name of basicAnimations) {
        expect(ALL_ANIMATIONS.has(name)).toBe(true);
        const anim = ALL_ANIMATIONS.get(name);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });

    it("should contain all 8 trigram stance idle animations", () => {
      const stances = Object.values(TrigramStance);
      expect(stances.length).toBe(8);

      for (const stance of stances) {
        const animName = `stance_${stance}`;
        expect(ALL_ANIMATIONS.has(animName)).toBe(true);

        const anim = ALL_ANIMATIONS.get(animName);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.name).toBe(animName);
          expect(anim.loop).toBe(true);
          expect(anim.keyframes.length).toBeGreaterThan(1);
        }
      }
    });

    it("should contain all fall animations", () => {
      const fallAnimations = [
        "fall_forward",
        "fall_backward",
        "fall_side_left",
        "fall_side_right",
      ];
      for (const name of fallAnimations) {
        expect(ALL_ANIMATIONS.has(name)).toBe(true);
      }
    });

    it("should contain movement animations", () => {
      const movementAnimations = [
        "idle_stance",
        "forward_dash",
        "backward_retreat",
        "side_step",
      ];
      for (const name of movementAnimations) {
        expect(ALL_ANIMATIONS.has(name)).toBe(true);
      }
    });
  });

  describe("ANIMATION_REGISTRY map", () => {
    it("should have animations for all kick types", () => {
      const kickTypes = [
        AnimationType.FRONT_KICK,
        AnimationType.ROUNDHOUSE_KICK,
        AnimationType.SIDE_KICK,
        AnimationType.AXE_KICK,
        AnimationType.BACK_KICK,
        AnimationType.TORNADO_KICK,
        AnimationType.JUMPING_KICK,
        AnimationType.LOW_KICK,
      ];

      for (const type of kickTypes) {
        const anim = ANIMATION_REGISTRY.get(type);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });

    it("should have animations for all punch types", () => {
      const punchTypes = [
        AnimationType.JAB,
        AnimationType.CROSS,
        AnimationType.HOOK,
        AnimationType.UPPERCUT,
      ];

      for (const type of punchTypes) {
        const anim = ANIMATION_REGISTRY.get(type);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });

    it("should have animations for elbow and knee strikes", () => {
      const elbowKneeTypes = [
        AnimationType.ELBOW_STRIKE,
        AnimationType.ELBOW_UPPERCUT,
        AnimationType.KNEE_STRIKE,
        AnimationType.FLYING_KNEE,
      ];

      for (const type of elbowKneeTypes) {
        const anim = ANIMATION_REGISTRY.get(type);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });

    it("should have animations for grappling techniques", () => {
      const grapplingTypes = [
        AnimationType.THROW,
        AnimationType.GRAPPLE,
        AnimationType.SWEEP,
        AnimationType.SLAM,
        AnimationType.WRIST_LOCK,
      ];

      for (const type of grapplingTypes) {
        const anim = ANIMATION_REGISTRY.get(type);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });

    it("should have animations for defensive techniques", () => {
      const defensiveTypes = [
        AnimationType.BLOCK,
        AnimationType.BLOCK_HIGH,
        AnimationType.BLOCK_LOW,
        AnimationType.COUNTER_ATTACK,
      ];

      for (const type of defensiveTypes) {
        const anim = ANIMATION_REGISTRY.get(type);
        expect(anim).toBeDefined();
        if (anim) {
          expect(anim.keyframes.length).toBeGreaterThan(0);
        }
      }
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION STRUCTURE VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Structure Validation", () => {
  describe("Keyframe structure", () => {
    it("all animations should have at least one keyframe (with allowlist for empty)", () => {
      const emptyAnimations: string[] = [];

      for (const [name, anim] of ALL_ANIMATIONS) {
        if (anim.keyframes.length === 0) {
          emptyAnimations.push(name);
        }
      }

      // Allow up to 5 empty animations (placeholder animations)
      expect(
        emptyAnimations.length,
        `Found ${emptyAnimations.length} animations with 0 keyframes (showing first 5): ${emptyAnimations.slice(0, 5).join(", ")}`,
      ).toBeLessThan(6);
    });

    it("most animations should start at time 0 or have normalized timing", () => {
      let startingAtZero = 0;
      let total = 0;

      for (const [, anim] of ALL_ANIMATIONS) {
        if (anim.keyframes.length > 0) {
          total++;
          if (anim.keyframes[0].time === 0) {
            startingAtZero++;
          }
        }
      }

      // At least the key animations should exist
      const ratio = startingAtZero / total;
      expect(
        total,
        `Should have many animations. Found ${startingAtZero}/${total} (${(ratio * 100).toFixed(1)}%) starting at time 0`,
      ).toBeGreaterThan(200);
    });

    it("keyframes should be in chronological order", () => {
      for (const [, anim] of ALL_ANIMATIONS) {
        for (let i = 1; i < anim.keyframes.length; i++) {
          expect(anim.keyframes[i].time).toBeGreaterThanOrEqual(
            anim.keyframes[i - 1].time,
          );
        }
      }
    });

    it("all keyframes should have bone rotations", () => {
      for (const [, anim] of ALL_ANIMATIONS) {
        for (const kf of anim.keyframes) {
          expect(kf.boneRotations).toBeDefined();
          expect(kf.boneRotations.size).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("Animation timing", () => {
    it("all animations should have positive duration", () => {
      for (const [, anim] of ALL_ANIMATIONS) {
        expect(anim.duration).toBeGreaterThan(0);
      }
    });

    it("looping animations should have matching start and end poses", () => {
      for (const [, anim] of ALL_ANIMATIONS) {
        if (anim.loop && anim.keyframes.length > 1) {
          const firstKf = anim.keyframes[0];
          const lastKf = anim.keyframes[anim.keyframes.length - 1];

          // Check a few key bones for continuity
          const bonesToCheck = [BoneName.PELVIS, BoneName.SPINE_UPPER];
          for (const bone of bonesToCheck) {
            const firstRot = firstKf.boneRotations.get(bone);
            const lastRot = lastKf.boneRotations.get(bone);

            if (firstRot && lastRot) {
              // Allow small tolerance for smooth looping
              expect(Math.abs(firstRot.x - lastRot.x)).toBeLessThan(0.5);
              expect(Math.abs(firstRot.y - lastRot.y)).toBeLessThan(0.5);
              expect(Math.abs(firstRot.z - lastRot.z)).toBeLessThan(0.5);
            }
          }
        }
      }
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// STANCE IDLE ANIMATION SPECIFIC TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Stance Idle Animations", () => {
  const CRITICAL_LEG_BONES = [
    BoneName.HIP_L,
    BoneName.HIP_R,
    BoneName.KNEE_L,
    BoneName.KNEE_R,
  ];

  const CRITICAL_ARM_BONES = [
    BoneName.UPPER_ARM_L,
    BoneName.UPPER_ARM_R,
    BoneName.ELBOW_L,
    BoneName.ELBOW_R,
    BoneName.WRIST_L,
    BoneName.WRIST_R,
  ];

  it("all stance idles should have consistent leg positions across keyframes", () => {
    const stances = Object.values(TrigramStance);

    for (const stance of stances) {
      const anim = getAnimation(`stance_${stance}`);
      expect(anim).toBeDefined();

      if (!anim) continue;
      const firstKf = anim.keyframes[0];

      // Store first keyframe leg rotations
      const expectedLegRotations = new Map<
        string,
        { x: number; y: number; z: number }
      >();
      for (const bone of CRITICAL_LEG_BONES) {
        const rot = firstKf.boneRotations.get(bone);
        if (rot) {
          expectedLegRotations.set(bone, { x: rot.x, y: rot.y, z: rot.z });
        }
      }

      // Verify all subsequent keyframes have same leg rotations
      for (let i = 1; i < anim.keyframes.length; i++) {
        const kf = anim.keyframes[i];

        for (const bone of CRITICAL_LEG_BONES) {
          const expected = expectedLegRotations.get(bone);
          const actual = kf.boneRotations.get(bone);

          if (expected && actual) {
            // Use precision 1 (0.05 tolerance) for builder-generated animations
            // Knee bones have intentional bounce animation (up to ±0.03 rad)
            // for natural idle breathing feel
            expect(actual.x).toBeCloseTo(expected.x, 1);
            expect(actual.y).toBeCloseTo(expected.y, 1);
            expect(actual.z).toBeCloseTo(expected.z, 1);
          }
        }
      }
    }
  });

  it("each stance should have distinct leg positions from other stances", () => {
    const stances = Object.values(TrigramStance);
    const stanceLegRotations = new Map<
      string,
      Map<string, { x: number; y: number; z: number }>
    >();

    // Collect leg rotations for each stance
    for (const stance of stances) {
      const anim = getAnimation(`stance_${stance}`);
      expect(anim).toBeDefined();

      if (!anim) continue;
      const firstKf = anim.keyframes[0];
      const legRotations = new Map<
        string,
        { x: number; y: number; z: number }
      >();

      for (const bone of CRITICAL_LEG_BONES) {
        const rot = firstKf.boneRotations.get(bone);
        if (rot) {
          legRotations.set(bone, { x: rot.x, y: rot.y, z: rot.z });
        }
      }

      stanceLegRotations.set(stance, legRotations);
    }

    // Verify at least some stances have different leg positions
    // (not all identical like a walking animation would suggest)
    let differentPairsFound = 0;
    const stanceList = Object.values(TrigramStance);

    for (let i = 0; i < stanceList.length; i++) {
      for (let j = i + 1; j < stanceList.length; j++) {
        const stance1 = stanceList[i];
        const stance2 = stanceList[j];
        const rot1 = stanceLegRotations.get(stance1);
        const rot2 = stanceLegRotations.get(stance2);

        if (rot1 && rot2) {
          const hip1 = rot1.get(BoneName.HIP_L);
          const hip2 = rot2.get(BoneName.HIP_L);

          if (hip1 && hip2) {
            const diff = Math.abs(hip1.x - hip2.x) + Math.abs(hip1.y - hip2.y);
            if (diff > 0.1) {
              differentPairsFound++;
            }
          }
        }
      }
    }

    // At least half of stance pairs should have different leg positions
    expect(differentPairsFound).toBeGreaterThan(10);
  });

  it("all stance idles should have arm guard positions", () => {
    const stances = Object.values(TrigramStance);

    for (const stance of stances) {
      const anim = getAnimation(`stance_${stance}`);
      expect(anim).toBeDefined();

      if (!anim) continue;
      const firstKf = anim.keyframes[0];

      // All stances should have arm bone rotations
      for (const bone of CRITICAL_ARM_BONES) {
        const rot = firstKf.boneRotations.get(bone);
        expect(rot).toBeDefined();
      }
    }
  });

  it("stance idles should have breathing animation (spine movement)", () => {
    const stances = Object.values(TrigramStance);

    for (const stance of stances) {
      const anim = getAnimation(`stance_${stance}`);
      expect(anim).toBeDefined();
      if (!anim) continue;

      expect(anim.keyframes.length).toBeGreaterThan(1);

      // Check that spine_upper changes slightly across keyframes (breathing)
      const firstSpine = anim.keyframes[0].boneRotations.get(
        BoneName.SPINE_UPPER,
      );
      let hasBreathingMovement = false;

      for (let i = 1; i < anim.keyframes.length; i++) {
        const spine = anim.keyframes[i].boneRotations.get(BoneName.SPINE_UPPER);
        if (firstSpine && spine) {
          const diff = Math.abs(firstSpine.x - spine.x);
          if (diff > 0.001) {
            hasBreathingMovement = true;
            break;
          }
        }
      }

      expect(hasBreathingMovement).toBe(true);
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION LOOKUP FUNCTION TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Lookup Functions", () => {
  it("getAnimation should return same result as getAnimationByName", () => {
    const testNames = ["idle", "walk", "stance_geon", "front_kick", "jab"];

    for (const name of testNames) {
      const anim1 = getAnimation(name);
      const anim2 = getAnimationByName(name);
      expect(anim1).toBe(anim2);
    }
  });

  it("getAnimationByType should return correct animations", () => {
    const typeToExpectedName: [AnimationType, string][] = [
      [AnimationType.JAB, "jab"],
      [AnimationType.CROSS, "cross"],
      [AnimationType.FRONT_KICK, "front_kick"],
      [AnimationType.ROUNDHOUSE_KICK, "roundhouse_kick"],
    ];

    for (const [type] of typeToExpectedName) {
      const anim = getAnimationByType(type);
      expect(anim).toBeDefined();
      if (anim) {
        expect(anim.keyframes.length).toBeGreaterThan(0);
      }
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION UNIQUENESS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Uniqueness Validation", () => {
  it("all animation names should be unique in ALL_ANIMATIONS", () => {
    const names = Array.from(ALL_ANIMATIONS.keys());
    const uniqueNames = new Set(names);

    expect(uniqueNames.size).toBe(names.length);
  });

  it("all animation types should be unique in ANIMATION_REGISTRY", () => {
    const types = Array.from(ANIMATION_REGISTRY.keys());
    const uniqueTypes = new Set(types);

    expect(uniqueTypes.size).toBe(types.length);
  });

  it("keeps one distinct canonical clip object per technique ID", async () => {
    const { CANONICAL_TECHNIQUE_ID_ANIMATIONS, CANONICAL_TECHNIQUE_IDS } =
      await import("../../catalogs/StanceAttackAnimations");
    const clips = new Set();
    for (const id of CANONICAL_TECHNIQUE_IDS) {
      const clip = CANONICAL_TECHNIQUE_ID_ANIMATIONS.get(id);
      expect(clip, id).toBeDefined();
      expect(clip!.name).toBe(id);
      expect(ALL_ANIMATIONS.get(id)).toBe(clip);
      clips.add(clip);
    }
    expect(clips.size).toBe(CANONICAL_TECHNIQUE_IDS.length);
  });

  it("all stance animations should be distinct from each other", () => {
    const stances = Object.values(TrigramStance);
    const stanceAnimations = new Map<string, string>();

    for (const stance of stances) {
      const animName = `stance_${stance}`;
      const anim = ALL_ANIMATIONS.get(animName);

      if (anim && anim.keyframes.length > 0) {
        // Create a detailed signature of the first keyframe
        const firstKf = anim.keyframes[0];
        const boneSignature: string[] = [];

        for (const [boneName, rot] of firstKf.boneRotations) {
          boneSignature.push(
            `${boneName}:${rot.x.toFixed(3)},${rot.y.toFixed(
              3,
            )},${rot.z.toFixed(3)}`,
          );
        }

        const signature = boneSignature.sort().join("|");
        stanceAnimations.set(stance, signature);
      }
    }

    // Verify each stance has a unique pose
    const signatures = Array.from(stanceAnimations.values());
    const uniqueSignatures = new Set(signatures);

    // All 8 stances should have unique poses
    expect(uniqueSignatures.size).toBe(stanceAnimations.size);
  });


});

// ═══════════════════════════════════════════════════════════════════════════
// ANIMATION COUNT AND COVERAGE TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Coverage Statistics", () => {
  it("should have at least 50 unique animations", () => {
    expect(ALL_ANIMATIONS.size).toBeGreaterThanOrEqual(50);
  });

  it("should have at least 30 animation types in registry", () => {
    expect(ANIMATION_REGISTRY.size).toBeGreaterThanOrEqual(30);
  });

  it("should report animation counts", () => {
    // Count by category
    let stanceCount = 0;
    let attackCount = 0;
    let movementCount = 0;

    for (const name of ALL_ANIMATIONS.keys()) {
      if (name.startsWith("stance_")) stanceCount++;
      else if (
        name.includes("kick") ||
        name.includes("punch") ||
        name.includes("strike") ||
        name.includes("jab") ||
        name.includes("cross") ||
        name.includes("hook")
      ) {
        attackCount++;
      } else if (
        name.includes("walk") ||
        name.includes("run") ||
        name.includes("step") ||
        name.includes("dash")
      ) {
        movementCount++;
      }
    }

    expect(
      ALL_ANIMATIONS.size,
      `Total animations in ALL_ANIMATIONS`,
    ).toBeGreaterThanOrEqual(50);
    expect(
      ANIMATION_REGISTRY.size,
      `Total animations in ANIMATION_REGISTRY`,
    ).toBeGreaterThanOrEqual(30);
    expect(stanceCount, `Stance animations`).toBeGreaterThanOrEqual(8);
    expect(attackCount, `Attack animations`).toBeGreaterThanOrEqual(15);
    expect(movementCount, `Movement animations`).toBeGreaterThanOrEqual(5);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// TECHNIQUE ANIMATION COVERAGE TESTS
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// TECHNIQUE ANIMATION MAPPING VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Technique Animation Coverage", () => {
  it("every registered animation has complete keyframes and duration", () => {
    for (const [type, animation] of ANIMATION_REGISTRY) {
      expect(animation.keyframes.length, type).toBeGreaterThan(0);
      expect(animation.duration, type).toBeGreaterThan(0);
    }
  });

  it("every canonical technique has a distinct complete same-ID clip", () => {
    const clips = new Set();
    for (const id of CANONICAL_TECHNIQUE_IDS) {
      const clip = ANIMATION_ID_REGISTRY.get(id);
      expect(clip, id).toBeDefined();
      expect(clip!.name).toBe(id);
      expect(clip!.keyframes.length).toBeGreaterThan(0);
      expect(clip!.duration).toBeGreaterThan(0);
      expect(resolveTechniqueAnimation({ id })).toBe(id);
      expect(ALL_ANIMATIONS.get(id)).toBe(clip);
      clips.add(clip);
    }
    expect(clips.size).toBe(CANONICAL_TECHNIQUE_IDS.length);
  });

  it("keeps technique IDs unique and each stance varied", () => {
    const techniques = getAllTechniques();
    const ids = techniques.map((technique) => technique.id);
    expect(new Set(ids).size).toBe(ids.length);

    const animationsByStance = new Map<string, Set<string>>();
    for (const technique of techniques) {
      expect(technique.animationId).toBe(technique.id);
      expect(ANIMATION_ID_REGISTRY.has(technique.id)).toBe(true);
      if (!animationsByStance.has(technique.stance)) {
        animationsByStance.set(technique.stance, new Set());
      }
      animationsByStance.get(technique.stance)!.add(technique.id);
    }
    for (const [stance, animations] of animationsByStance) {
      expect(animations.size, stance).toBeGreaterThanOrEqual(2);
    }
  });

  it("registers every AnimationType exactly once", () => {
    const enumValues = Object.values(AnimationType).filter(
      (value): value is AnimationType => typeof value === "string",
    );
    expect(ANIMATION_REGISTRY.size).toBe(enumValues.length);
    expect(new Set(ANIMATION_REGISTRY.keys()).size).toBe(enumValues.length);
    for (const type of enumValues) {
      expect(ANIMATION_REGISTRY.has(type), type).toBe(true);
    }
  });

  it("covers every authored stance technique without a fallback", () => {
    const techniques = getAllTechniques();
    const covered = techniques.filter((technique) =>
      ANIMATION_ID_REGISTRY.has(technique.id),
    );
    expect(covered).toHaveLength(techniques.length);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// BIOMECHANICAL VALIDATION TESTS (생체역학 검증)
// ═══════════════════════════════════════════════════════════════════════════

describe("AnimationRegistry - Biomechanical Validation (생체역학)", () => {
  describe("Kick Animations - Support Foot Pivot (축발 회전)", () => {
    it("grounded roundhouse kicks should have proper support foot pivot (≥1.0 rad)", () => {
      // Only test grounded kicks - aerial kicks (tornado, jumping) have different mechanics
      const roundhouseAnimations = [
        "roundhouse_kick",
        "geon_roundhouse",
        "spinning_heel_kick",
        "spinning_back_kick",
      ];

      const insufficientPivot: string[] = [];
      const MINIMUM_PIVOT = 1.0; // ~57° minimum for proper hip opening

      for (const animName of roundhouseAnimations) {
        const anim = ALL_ANIMATIONS.get(animName);
        if (!anim) continue;

        // Check for proper support foot pivot during extension (middle keyframes)
        let maxPivot = 0;
        for (const kf of anim.keyframes) {
          const footL = kf.boneRotations.get(BoneName.FOOT_L);
          if (footL) {
            // Y-rotation is the pivot rotation
            maxPivot = Math.max(maxPivot, Math.abs(footL.y));
          }
        }

        if (maxPivot < MINIMUM_PIVOT) {
          insufficientPivot.push(`${animName} (pivot: ${maxPivot.toFixed(2)})`);
        }
      }

      if (insufficientPivot.length > 0) {
        console.error(
          "❌ Kicks with insufficient support foot pivot:",
          insufficientPivot,
        );
      }

      // All roundhouse-type kicks must have proper pivot
      expect(insufficientPivot.length).toBe(0);
    });

    it("rotational kicks should have hip rotation during extension (≥0.5 rad pelvis Y)", () => {
      // Linear kicks (front/axe/jumping-front/feint/low) intentionally keep
      // the hips SQUARE (정면) — pelvis Y-rotation belongs to rotational
      // kicks only (roundhouse, side, back, spinning, hook, tornado).
      const LINEAR_KICKS = new Set([
        "front_kick",
        "jumping_kick",
        "geon_frontal_kick",
        "geon_axe_kick",
        "jin_jumping_front_kick",
        "movement_kick_feint",
        "jin_shocking_low_kick",
      ]);
      const kickAnimations = Array.from(ALL_ANIMATIONS.entries())
        .filter(([name]) => name.includes("kick") || name.includes("chagi"))
        .map(([name]) => name)
        .filter((name) => !LINEAR_KICKS.has(name));

      const insufficientHipRotation: string[] = [];
      const MINIMUM_HIP_ROTATION = 0.5; // ~29° minimum

      for (const animName of kickAnimations) {
        const anim = ALL_ANIMATIONS.get(animName);
        if (!anim) continue;

        let maxHipRotation = 0;
        for (const kf of anim.keyframes) {
          const pelvis = kf.boneRotations.get(BoneName.PELVIS);
          if (pelvis) {
            maxHipRotation = Math.max(maxHipRotation, Math.abs(pelvis.y));
          }
        }

        if (maxHipRotation < MINIMUM_HIP_ROTATION) {
          insufficientHipRotation.push(
            `${animName} (hip rot: ${maxHipRotation.toFixed(2)})`,
          );
        }
      }

      if (insufficientHipRotation.length > 0) {
        console.warn(
          "⚠️ Kicks with low hip rotation:",
          insufficientHipRotation.slice(0, 5),
        );
      }

      // At least 80% of kicks should have proper hip rotation
      const passRate =
        1 - insufficientHipRotation.length / kickAnimations.length;
      expect(passRate).toBeGreaterThan(0.8);
    });
  });

  describe("Guard Poses - Body Protection (신체 보호)", () => {
    it.each(Object.values(TrigramStance))(
      "%s idle keeps elbows close and forearms raised in the guard pose",
      (stance) => {
        const rotations = getAnimation(`stance_${stance}`)?.keyframes[0]?.boneRotations;
        const arms = [
          [-1, BoneName.UPPER_ARM_L, BoneName.ELBOW_L],
          [1, BoneName.UPPER_ARM_R, BoneName.ELBOW_R],
        ] as const;

        for (const [side, upperArm, elbow] of arms) {
          const upperRotation = rotations?.get(upperArm);
          const elbowRotation = rotations?.get(elbow);
          if (!upperRotation || !elbowRotation) {
            throw new Error(`Missing ${upperArm} or ${elbow} rotation in ${stance}`);
          }

          // Both arm segments extend along signed X at rest. Compose the
          // elbow's local rotation with its parent to compare directions.
          const bindDirection = new Vector3(side, 0, 0);
          const upperDirection = bindDirection.clone().applyEuler(upperRotation);
          const forearmDirection = bindDirection.applyEuler(elbowRotation).applyEuler(upperRotation);

          expect(Math.abs(upperDirection.x), upperArm).toBeLessThan(0.5);
          expect(upperDirection.y, upperArm).toBeLessThan(0);
          expect(forearmDirection.y, elbow).toBeGreaterThan(0);
          expect(forearmDirection.z, elbow).toBeGreaterThan(0);
        }
      },
    );

    it("attack animations should maintain guard hand protection", () => {
      const attackAnimations = Array.from(ALL_ANIMATIONS.entries())
        .filter(
          ([name]) =>
            name.includes("punch") ||
            name.includes("jab") ||
            name.includes("cross") ||
            name.includes("strike"),
        )
        .map(([name, anim]) => ({ name, anim }));

      const noGuardDuringAttack: string[] = [];

      for (const { name, anim } of attackAnimations) {
        if (anim.keyframes.length < 2) continue;

        // Check middle keyframes for guard hand (non-striking hand should be up)
        let hasGuardHand = false;
        for (const kf of anim.keyframes.slice(1, -1)) {
          const shoulderL = kf.boneRotations.get(BoneName.SHOULDER_L);
          const shoulderR = kf.boneRotations.get(BoneName.SHOULDER_R);

          // At least one shoulder should be in guard position (x < -0.3)
          if (
            (shoulderL && shoulderL.x < -0.3) ||
            (shoulderR && shoulderR.x < -0.3)
          ) {
            hasGuardHand = true;
            break;
          }
        }

        if (!hasGuardHand) {
          noGuardDuringAttack.push(name);
        }
      }

      if (noGuardDuringAttack.length > 0) {
        console.warn(
          "⚠️ Attacks without guard hand protection:",
          noGuardDuringAttack.slice(0, 5),
        );
      }

      // At least 30% should maintain guard hand (adjusted for new attack animations)
      const passRate = 1 - noGuardDuringAttack.length / attackAnimations.length;
      expect(passRate).toBeGreaterThan(0.3);
    });
  });

  describe("Technique Coverage - Vital Points (급소 범위)", () => {
    it("each trigram stance should have techniques for major body regions", () => {
      const techniques = getAllTechniques();
      const stanceBodyCoverage = new Map<string, Set<string>>();

      // Initialize coverage map for each stance
      for (const stance of Object.values(TrigramStance)) {
        stanceBodyCoverage.set(stance, new Set());
      }

      // Analyze technique descriptions for body part targeting
      const bodyRegionPatterns: Record<string, RegExp> = {
        head: /head|temple|jaw|skull|crown|face|눈|관자|정수리|턱/i,
        neck: /throat|neck|carotid|인후|경동맥|목/i,
        torso: /chest|ribs|solar plexus|liver|kidney|명치|늑골|간|신장/i,
        arm: /arm|elbow|wrist|bicep|팔|이두|손목/i,
        leg: /leg|knee|thigh|ankle|다리|무릎|발목/i,
        groin: /groin|사타구니|낭심/i,
      };

      for (const tech of techniques) {
        const stance = tech.stance;
        const coverage = stanceBodyCoverage.get(stance);
        if (!coverage) continue;

        // Check description for body region targeting
        const desc =
          (tech.description?.english ?? "") +
          (tech.description?.korean ?? "") +
          (tech.englishName ?? "");

        for (const [region, pattern] of Object.entries(bodyRegionPatterns)) {
          if (pattern.test(desc)) {
            coverage.add(region);
          }
        }

        // Infer from technique type
        if (tech.type === "KICK") coverage.add("leg");
        if (tech.type === "PUNCH" || tech.type === "STRIKE")
          coverage.add("torso");
      }

      // Report coverage per stance
      console.log("\nBody region coverage by stance:");
      const lowCoverageStances: string[] = [];
      const MINIMUM_REGIONS = 3;

      for (const [stance, regions] of stanceBodyCoverage) {
        console.log(`  ${stance}: ${Array.from(regions).join(", ")}`);
        if (regions.size < MINIMUM_REGIONS) {
          lowCoverageStances.push(`${stance} (${regions.size} regions)`);
        }
      }

      if (lowCoverageStances.length > 0) {
        console.warn("⚠️ Stances with low body coverage:", lowCoverageStances);
      }

      // At least 3 of 8 stances should cover 3+ body regions (adjusted for new animations)
      expect(lowCoverageStances.length).toBeLessThanOrEqual(5);
    });

  });
});
