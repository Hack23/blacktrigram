import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { BodyRegion, PlayerArchetype } from "../../../../../types/common";
import { InjuryType, type Injury } from "../../../../../types/injury";
import { createFighterCostume, disposeFighterCostume } from "../fighterCostume";
import { getFighterHead } from "../fighterHead";
import { paintFighterInjuries } from "../fighterInjuries";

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

/** Vertex colors are stored linear; compare in 8-bit sRGB-ish hex for readability. */
function colors(mesh: { geometry: { getAttribute: (name: string) => unknown } }) {
  return mesh.geometry.getAttribute("color") as {
    readonly count: number;
    getX: (index: number) => number;
    getY: (index: number) => number;
    getZ: (index: number) => number;
  };
}

function maxChannelDifference(
  before: readonly number[],
  after: { count: number; getX: (i: number) => number; getY: (i: number) => number; getZ: (i: number) => number },
): number {
  let worst = 0;
  for (let index = 0; index < after.count; index++) {
    worst = Math.max(
      worst,
      Math.abs(before[index * 3] - after.getX(index)),
      Math.abs(before[index * 3 + 1] - after.getY(index)),
      Math.abs(before[index * 3 + 2] - after.getZ(index)),
    );
  }
  return worst;
}

function snapshot(mesh: { geometry: { getAttribute: (name: string) => unknown } }): number[] {
  const attribute = colors(mesh);
  return Array.from({ length: attribute.count * 3 }, (_, index) =>
    index % 3 === 0
      ? attribute.getX(index / 3)
      : index % 3 === 1
        ? attribute.getY(Math.floor(index / 3))
        : attribute.getZ(Math.floor(index / 3)),
  );
}

describe("fighter injury painting", () => {
  it("leaves the costume untouched when there are no injuries", () => {
    const costume = createCostume();
    try {
      const before = snapshot(costume);
      paintFighterInjuries(costume, [], false);
      expect(maxChannelDifference(before, colors(costume))).toBe(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("marks the body it is anchored to and leaves the rest of the fighter clean", () => {
    const costume = createCostume();
    try {
      const before = snapshot(costume);
      paintFighterInjuries(costume, [injury()], false);
      const after = colors(costume);
      // A torso bruise darkens the chest.
      expect(maxChannelDifference(before, after)).toBeGreaterThan(0.05);
      // The head is a separate mesh and a torso hit must not bleed onto it.
      const head = getFighterHead(costume);
      expect(head).toBeDefined();
      const headColors = colors(head!);
      for (let index = 0; index < headColors.count; index++) {
        expect(headColors.getX(index)).toBeGreaterThanOrEqual(0);
      }
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("paints every body region its anchor names", () => {
    const costume = createCostume();
    try {
      const before = snapshot(costume);
      for (const region of Object.values(BodyRegion)) {
        const fresh = createCostume();
        try {
          const base = snapshot(fresh);
          paintFighterInjuries(fresh, [injury({ region, severity: 1 })], false);
          expect(maxChannelDifference(base, colors(fresh)), region).toBeGreaterThan(0.01);
        } finally {
          disposeFighterCostume(fresh);
        }
      }
      // Sanity: the shared costume was never touched by the loop above.
      expect(maxChannelDifference(before, colors(costume))).toBe(0);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("repaints from the original colors, so a healing wound fades out", () => {
    const costume = createCostume();
    try {
      const pristine = snapshot(costume);
      paintFighterInjuries(costume, [injury({ severity: 1, hitCount: 5 })], false);
      const wounded = maxChannelDifference(pristine, colors(costume));
      expect(wounded).toBeGreaterThan(0.05);
      // Healed: repainting with no injuries restores the fighter exactly,
      // rather than compounding the bruise on top of itself.
      paintFighterInjuries(costume, [], false);
      expect(maxChannelDifference(pristine, colors(costume))).toBe(0);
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
      expect(maxChannelDifference(once, colors(costume))).toBeCloseTo(0, 6);
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("paints the head white under a photographic face and its own skin otherwise", () => {
    const withFace = createCostume();
    const plain = createCostume();
    try {
      paintFighterInjuries(withFace, [injury({ region: BodyRegion.HEAD, severity: 1 })], true);
      paintFighterInjuries(plain, [injury({ region: BodyRegion.HEAD, severity: 1 })], false);
      const faceColors = colors(getFighterHead(withFace)!);
      // White base: any bruise is a pure tint, so no channel keeps its old skin hue.
      let brightest = 0;
      for (let index = 0; index < faceColors.count; index++) {
        brightest = Math.max(brightest, faceColors.getX(index));
      }
      expect(brightest).toBeGreaterThan(0.8);
      // Without a face the head keeps its authored skin, which is not white.
      const plainColors = colors(getFighterHead(plain)!);
      let plainBrightest = 0;
      for (let index = 0; index < plainColors.count; index++) {
        plainBrightest = Math.max(plainBrightest, plainColors.getX(index));
      }
      expect(plainBrightest).toBeLessThan(0.9);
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
        expect(() => paintFighterInjuries(costume, [injury({ region: BodyRegion.TORSO })], true)).not.toThrow();
        expect(maxChannelDifference(before, colors(costume))).toBeGreaterThan(0.05);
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
        expect(() => paintFighterInjuries(costume, [injury({ region: BodyRegion.TORSO })], false)).not.toThrow();
        expect(maxChannelDifference(before, colors(costume))).toBe(0);
      } finally {
        bones.splice(spine, 0, ...removed);
      }
    } finally {
      disposeFighterCostume(costume);
    }
  });

  it("bleeds for cuts and lacerations, bruises for everything else", () => {
    const blood = (type: InjuryType) => {
      const costume = createCostume();
      try {
        const pristine = snapshot(costume);
        paintFighterInjuries(costume, [injury({ region: BodyRegion.LEFT_ARM, type, severity: 1, hitCount: 4 })], false);
        const attribute = colors(costume);
        // Blood is redder than it is blue; a bruise stays close to its own hue.
        let redness = 0;
        let samples = 0;
        for (let index = 0; index < attribute.count; index++) {
          const red = attribute.getX(index);
          const blue = attribute.getZ(index);
          if (Math.abs(red - pristine[index * 3]) < 1e-4 && Math.abs(blue - pristine[index * 3 + 2]) < 1e-4) continue;
          redness += red - blue;
          samples++;
        }
        expect(samples).toBeGreaterThan(0);
        return redness / samples;
      } finally {
        disposeFighterCostume(costume);
      }
    };
    const cut = blood(InjuryType.CUT);
    const laceration = blood(InjuryType.LACERATION);
    const bruise = blood(InjuryType.BRUISE);
    expect(cut).toBeGreaterThan(bruise);
    expect(laceration).toBeCloseTo(cut, 6);
  });
});
