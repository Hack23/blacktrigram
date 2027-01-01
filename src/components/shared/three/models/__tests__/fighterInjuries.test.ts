import type { BufferAttribute } from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { BodyRegion, PlayerArchetype } from "../../../../../types/common";
import { InjuryType, type Injury } from "../../../../../types/injury";
import { createFighterCostume, disposeFighterCostume } from "../fighterCostume";
import { getFighterHead } from "../fighterHead";
import { paintFighterInjuries } from "../fighterInjuries";

/** The part has a geometry whose `color` attribute the painter writes. */
interface Paintable {
  readonly geometry: { getAttribute: (name: string) => unknown };
}

function createCostume(archetype = PlayerArchetype.MUSA) {
  const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(archetype));
  return createFighterCostume(rig, archetype, false);
}

function injury(overrides: Partial<Injury> = {}): Injury {
  return {
    id: "injury-1",
    region: BodyRegion.TORSO,
    type: InjuryType.BRUISE,
    position: [0, 0, 0],
    severity: 0.5,
    hitCount: 1,
    timestamp: 0,
    ...overrides,
  };
}

/**
 * Vertex colours are stored linear (the material colour space converts them),
 * so the values are only ever compared against each other rather than read as
 * sRGB bytes.
 */
function palette(part: Paintable): BufferAttribute {
  return part.geometry.getAttribute("color") as BufferAttribute;
}

/** A copy of the part's current vertex colours, as a flat array. */
function snapshot(part: Paintable): Float32Array {
  const color = palette(part);
  const copy = new Float32Array(color.count * 3);
  for (let index = 0; index < color.count; index++) {
    copy[index * 3] = color.getX(index);
    copy[index * 3 + 1] = color.getY(index);
    copy[index * 3 + 2] = color.getZ(index);
  }
  return copy;
}

/** Largest single-channel change between a snapshot and the part's colours. */
function worstChange(part: Paintable, before: Float32Array): number {
  const color = palette(part);
  let worst = 0;
  for (let index = 0; index < color.count; index++) {
    worst = Math.max(
      worst,
      Math.abs(before[index * 3] - color.getX(index)),
      Math.abs(before[index * 3 + 1] - color.getY(index)),
      Math.abs(before[index * 3 + 2] - color.getZ(index)),
    );
  }
  return worst;
}

/** Meaningful darkening/reddening; a hair of float noise is not a wound. */
const VISIBLE = 0.02;

describe("fighter injury painting", () => {
  it("leaves the costume untouched when there are no injuries", () => {
    const costume = createCostume();
    try {
      const before = snapshot(costume);
      paintFighterInjuries(costume, [], false);
      expect(worstChange(costume, before)).toBe(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("marks the body it is anchored to and leaves the head alone", () => {
    const costume = createCostume();
    try {
      const bodyBefore = snapshot(costume);
      const head = getFighterHead(costume);
      expect(head, "costume must carry its sculpted head").toBeDefined();
      const headBefore = snapshot(head!);
      paintFighterInjuries(costume, [injury()], false);
      // A torso bruise darkens the chest.
      expect(worstChange(costume, bodyBefore)).toBeGreaterThan(VISIBLE);
      // The head is a separate mesh and a torso hit must not bleed onto it.
      expect(worstChange(head!, headBefore)).toBe(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("paints every body region its anchor names", () => {
    for (const region of Object.values(BodyRegion)) {
      const costume = createCostume();
      try {
        const before = snapshot(costume);
        paintFighterInjuries(costume, [injury({ region, severity: 1 })], false);
        expect(worstChange(costume, before), `${region} marks its own body part`).toBeGreaterThan(
          VISIBLE,
        );
      } finally {
        disposeFighterCostume(costume);
      }
    }
  });

  it("repaints from the original colours, so a healed wound fades out", () => {
    const costume = createCostume();
    try {
      const pristine = snapshot(costume);
      paintFighterInjuries(costume, [injury({ severity: 1, hitCount: 5 })], false);
      expect(worstChange(costume, pristine)).toBeGreaterThan(VISIBLE);
      // Healed: repainting with no injuries restores the fighter exactly,
      // rather than compounding the bruise on top of itself.
      paintFighterInjuries(costume, [], false);
      expect(worstChange(costume, pristine)).toBe(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("does not compound a bruise when refreshed every frame", () => {
    const costume = createCostume();
    try {
      const wounds = [injury({ severity: 0.8, hitCount: 3 })];
      paintFighterInjuries(costume, wounds, false);
      const once = snapshot(costume);
      for (let frame = 0; frame < 5; frame++) paintFighterInjuries(costume, wounds, false);
      expect(worstChange(costume, once)).toBeCloseTo(0, 6);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("deepens a wound that is hit again without widening it", () => {
    const mark = (hitCount: number) => {
      const costume = createCostume();
      try {
        const before = snapshot(costume);
        paintFighterInjuries(costume, [injury({ severity: 1, hitCount })], false);
        const color = palette(costume);
        let changed = 0;
        let darkest = 0;
        for (let index = 0; index < color.count; index++) {
          const delta = Math.abs(before[index * 3] - color.getX(index));
          if (delta > 1e-6) changed++;
          darkest = Math.max(darkest, delta);
        }
        return { changed, darkest };
      } finally {
        disposeFighterCostume(costume);
      }
    };
    const once = mark(1);
    const repeated = mark(5);
    // Severity sets the radius, so both marks reach the same vertices; the hit
    // count sets how much colour each of them takes.
    expect(repeated.changed).toBe(once.changed);
    expect(repeated.darkest).toBeGreaterThan(once.darkest);
  });

  it("paints the head white under a photographic face and its own skin otherwise", () => {
    const withFace = createCostume();
    const plain = createCostume();
    try {
      paintFighterInjuries(withFace, [injury({ region: BodyRegion.HEAD, severity: 1 })], true);
      paintFighterInjuries(plain, [injury({ region: BodyRegion.HEAD, severity: 1 })], false);
      const faceColor = palette(getFighterHead(withFace)!);
      // White base: any bruise is a pure tint, so the wound keeps a red channel
      // far brighter than the authored skin's.
      let faceRed = 0;
      for (let index = 0; index < faceColor.count; index++) {
        faceRed = Math.max(faceRed, faceColor.getX(index));
      }
      expect(faceRed).toBeGreaterThan(0.8);
      const plainColor = palette(getFighterHead(plain)!);
      let plainRed = 0;
      for (let index = 0; index < plainColor.count; index++) {
        plainRed = Math.max(plainRed, plainColor.getX(index));
      }
      expect(plainRed).toBeLessThan(0.9);
    } finally {
      disposeFighterCostume(withFace);
      disposeFighterCostume(plain);
    }
  });

  it("paints a body-only costume without needing a head to paint", () => {
    const costume = createCostume();
    try {
      const head = getFighterHead(costume)!;
      costume.remove(head);
      try {
        expect(getFighterHead(costume)).toBeUndefined();
        const before = snapshot(costume);
        expect(() =>
          paintFighterInjuries(costume, [injury({ region: BodyRegion.TORSO })], true),
        ).not.toThrow();
        expect(worstChange(costume, before)).toBeGreaterThan(VISIBLE);
      } finally {
        costume.add(head);
      }
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("skips an injury whose anchor bone is absent instead of throwing", () => {
    const costume = createCostume();
    try {
      // Drop the spine bone: a torso mark has nowhere to anchor.
      const bones = costume.skeleton.bones;
      const spine = bones.findIndex((bone) => bone.name === "spine_upper");
      expect(spine).toBeGreaterThanOrEqual(0);
      const removed = bones.splice(spine, 1);
      try {
        const before = snapshot(costume);
        expect(() =>
          paintFighterInjuries(costume, [injury({ region: BodyRegion.TORSO })], false),
        ).not.toThrow();
        expect(worstChange(costume, before)).toBe(0);
      } finally {
        bones.splice(spine, 0, ...removed);
      }
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("bleeds for cuts and lacerations, and only bruises for the rest", () => {
    const redness = (type: InjuryType) => {
      const costume = createCostume();
      try {
        const before = snapshot(costume);
        paintFighterInjuries(
          costume,
          [injury({ region: BodyRegion.LEFT_ARM, type, severity: 1, hitCount: 4 })],
          false,
        );
        const color = palette(costume);
        let total = 0;
        let changed = 0;
        for (let index = 0; index < color.count; index++) {
          const red = color.getX(index);
          const blue = color.getZ(index);
          if (Math.abs(before[index * 3] - red) < 1e-6 && Math.abs(before[index * 3 + 2] - blue) < 1e-6) {
            continue;
          }
          total += red - blue;
          changed++;
        }
        expect(changed, `${type} marks the arm`).toBeGreaterThan(0);
        return total / changed;
      } finally {
        disposeFighterCostume(costume);
      }
    };
    const cut = redness(InjuryType.CUT);
    const laceration = redness(InjuryType.LACERATION);
    const bruise = redness(InjuryType.BRUISE);
    // Blood is redder than it is blue; a bruise keeps its own cooler hue.
    expect(cut).toBeGreaterThan(bruise);
    expect(laceration).toBeCloseTo(cut, 6);
    expect(redness(InjuryType.FRACTURE)).toBeCloseTo(bruise, 6);
  });
});
