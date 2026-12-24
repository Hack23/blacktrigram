/**
 * Guard foot placement must reflect each stance's authored biomechanics:
 * foot spacing, pelvis drop, weight committed over the weighted foot, and
 * Son's raised crane leg. Regressions here are what made deep stances look
 * like tall, straight-legged stands.
 *
 * @module systems/animation/catalogs/GuardFootPlacement.test
 * @category Animation Tests
 * @korean 방어자세발위치테스트
 */

import { describe, expect, it } from "vitest";
import { TrigramStance } from "@/types/common";
import { GROUND_FOOT_Y } from "../builders/SkeletonRig";
import { getGuardFootPlacement } from "./GuardFootPlacement";
import { STANCE_GUARD_CONFIGS } from "./StanceGuardPoses";
import { mirrorGuardPose } from "@/types/skeletal";

const placementFor = (stance: TrigramStance) =>
  getGuardFootPlacement(STANCE_GUARD_CONFIGS[stance].guardPose);

describe("getGuardFootPlacement", () => {
  it("places the feet at the authored stance width and depth", () => {
    // 건 Geon 앞서기 (Ap Seogi): 0.55 m wide, 0.65 m front-to-back, right lead.
    const geon = placementFor(TrigramStance.GEON);
    expect(geon.rightFoot[0] - geon.leftFoot[0]).toBeCloseTo(0.55, 3);
    expect(geon.rightFoot[2] - geon.leftFoot[2]).toBeCloseTo(0.65, 3);
    expect(geon.rightFoot[1]).toBeCloseTo(GROUND_FOOT_Y, 3);
    expect(geon.leftFoot[1]).toBeCloseTo(GROUND_FOOT_Y, 3);
  });

  it("applies the authored pelvis drop in full so deep stances sit low", () => {
    // 진 Jin 주춤서기 (Juchum Seogi): -0.28 m drop, square and parallel.
    const jin = placementFor(TrigramStance.JIN);
    expect(jin.pelvisOffset[1]).toBeCloseTo(-0.31, 3);
    expect(jin.rightFoot[0] - jin.leftFoot[0]).toBeCloseTo(0.95, 3);
    expect(jin.rightFoot[2]).toBeCloseTo(jin.leftFoot[2], 3);

    // 곤 Gon 씨름 deep squat: -0.48 m drop on a 1.35 m base.
    const gon = placementFor(TrigramStance.GON);
    expect(gon.pelvisOffset[1]).toBeCloseTo(-0.51, 3);
    expect(gon.rightFoot[0] - gon.leftFoot[0]).toBeCloseTo(1.35, 3);
  });

  it("commits the pelvis over the weighted foot", () => {
    // Geon is 70% front-weighted: pelvis sits 70% of the way to the front foot.
    const geon = placementFor(TrigramStance.GEON);
    expect(geon.pelvisOffset[2]).toBeCloseTo(-0.325 + 0.7 * 0.65, 2);

    // 태 Tae 범서기 (Beom Seogi) is 90% back-weighted.
    const tae = placementFor(TrigramStance.TAE);
    expect(tae.pelvisOffset[2]).toBeLessThan(-0.15);

    // 감 Gam 뒷발서기 (Dwitseogi) is 70% back-weighted.
    const gam = placementFor(TrigramStance.GAM);
    expect(gam.pelvisOffset[2]).toBeLessThan(-0.05);
    expect(gam.pelvisOffset[2]).toBeGreaterThan(tae.pelvisOffset[2]);

    // Square stances stay centred.
    expect(placementFor(TrigramStance.JIN).pelvisOffset[2]).toBeCloseTo(0, 3);
    expect(placementFor(TrigramStance.GAN).pelvisOffset[2]).toBeCloseTo(0, 3);
  });

  it("keeps Son's crane leg (학다리서기) raised with weight on the standing leg", () => {
    const son = placementFor(TrigramStance.SON);
    // Left leg raised/tucked, right leg planted under the pelvis.
    expect(son.leftFoot[1]).toBeGreaterThan(0.3);
    expect(son.rightFoot[1]).toBeCloseTo(GROUND_FOOT_Y, 3);
    expect(son.pelvisOffset[0]).toBeGreaterThan(0.05);

    // Mirrored Son swaps the raised leg.
    const mirrored = getGuardFootPlacement(
      mirrorGuardPose(STANCE_GUARD_CONFIGS[TrigramStance.SON].guardPose),
    );
    expect(mirrored.rightFoot[1]).toBeGreaterThan(0.3);
    expect(mirrored.leftFoot[1]).toBeCloseTo(GROUND_FOOT_Y, 3);
    expect(mirrored.pelvisOffset[0]).toBeLessThan(-0.05);
  });

  it("mirrors a forward stance to the opposite lead foot", () => {
    const mirrored = getGuardFootPlacement(
      mirrorGuardPose(STANCE_GUARD_CONFIGS[TrigramStance.GEON].guardPose),
    );
    // Left foot now front, pelvis still committed 70% onto it.
    expect(mirrored.leftFoot[2]).toBeGreaterThan(mirrored.rightFoot[2]);
    expect(mirrored.pelvisOffset[2]).toBeCloseTo(-0.325 + 0.7 * 0.65, 2);
  });
});
