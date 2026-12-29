/**
 * Tests for the trigram guard pose map.
 *
 * The applicator helpers that consumed this map were deleted with
 * their only (test-only) caller; the map itself stays because
 * HandPoseSelection reads poses from it in production. These tests
 * pin its contract: every stance maps to its canonical catalog pose.
 */

import { describe, it, expect } from "vitest";
import { TrigramStance } from "@/types/common";
import { TRIGRAM_GUARD_POSES } from "./TrigramGuardApplicator";
import {
  GAM_WATER_GUARD_POSE,
  GAN_MOUNTAIN_GUARD_POSE,
  GEON_HIGH_GUARD_POSE,
  GON_EARTH_GUARD_POSE,
  JIN_THUNDER_GUARD_POSE,
  LI_FIRE_GUARD_POSE,
  SON_WIND_GUARD_POSE,
  TAE_FLUID_GUARD_POSE,
} from "../catalogs/StanceGuardPoses";

describe("TRIGRAM_GUARD_POSES", () => {
  it("covers all eight trigram stances", () => {
    expect(Object.keys(TRIGRAM_GUARD_POSES).sort()).toEqual(
      Object.values(TrigramStance).sort(),
    );
  });

  it("maps each stance to its canonical guard pose", () => {
    expect(TRIGRAM_GUARD_POSES[TrigramStance.GEON]).toBe(GEON_HIGH_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.TAE]).toBe(TAE_FLUID_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.LI]).toBe(LI_FIRE_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.JIN]).toBe(JIN_THUNDER_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.SON]).toBe(SON_WIND_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.GAM]).toBe(GAM_WATER_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.GAN]).toBe(GAN_MOUNTAIN_GUARD_POSE);
    expect(TRIGRAM_GUARD_POSES[TrigramStance.GON]).toBe(GON_EARTH_GUARD_POSE);
  });
});
