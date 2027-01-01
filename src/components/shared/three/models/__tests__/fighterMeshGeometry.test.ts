import { BufferGeometry, Color, Euler, Float32BufferAttribute, SphereGeometry, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getArchetypePhysicalAttributes } from "../../../../../data/archetypePhysicalAttributes";
import { createScaledHumanoidRig } from "../../../../../systems/animation";
import { PlayerArchetype } from "../../../../../types/common";
import type { Bone, SkeletalRig } from "../../../../../types/skeletal";
import { bindFighterRig, FighterMeshGeometry, type ShellRow } from "../fighterMeshGeometry";

/**
 * A rig with the given named bones. A bone's second tuple entry names its
 * parent, which is attached in the order the spec lists it — so a child listed
 * before its parent produces the out-of-order rig `bindFighterRig` rejects.
 */
function rigOf(spec: readonly (readonly [name: string, parent?: string])[], root = spec[0]?.[0] ?? "root"): SkeletalRig {
  const bones = new Map<string, Bone>();
  for (const [name] of spec) {
    bones.set(name, {
      name,
      parent: null,
      position: new Vector3(),
      rotation: new Euler(),
      scale: new Vector3(1, 1, 1),
      children: [],
      length: 0.1,
      restPosition: new Vector3(),
      restRotation: new Euler(),
    });
  }
  for (const [name, parent] of spec) {
    if (parent) bones.get(name)!.parent = bones.get(parent) ?? null;
  }
  return { root: bones.get(root)!, bones, boneCount: bones.size };
}

describe("FighterMeshGeometry guards", () => {
  it("names the joint it cannot resolve instead of reading past the map", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const { bones, positions } = bindFighterRig(rig);
    const mesh = new FighterMeshGeometry(
      new Map(bones.map((bone, index) => [bone.name, index])),
      positions,
      12,
    );
    expect(() => mesh.at("coccyx")).toThrow(/Missing fighter bind joint: coccyx/);
    // The joints the costume actually asks for are all present.
    expect(mesh.at("spine_lower").x).toBeCloseTo(positions.get("spine_lower")!.x, 6);
    expect(mesh.at("spine_lower", 0.1, 0.2, 0.3).y).toBeCloseTo(positions.get("spine_lower")!.y + 0.2, 6);
  });

  it("names the skin joint it cannot resolve instead of skinning to bone 0", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const { positions } = bindFighterRig(rig);
    // An empty index map: every joint lookup must fail loudly rather than
    // skinning the whole part to bone 0 (the pelvis) and leaving it floating.
    const mesh = new FighterMeshGeometry(new Map(), positions, 12);
    expect(() =>
      mesh.detail({
        joint: "head",
        geometry: new SphereGeometry(1, 8, 6),
        at: new Vector3(),
        size: [0.01, 0.01, 0.01],
        color: 0xffffff,
        weave: "skin",
      }),
    ).toThrow(/Missing fighter skin joint: head/);
  });

  it("refuses to bind a rig whose parent is declared after its child", () => {
    const inverted = rigOf([["child", "parent"], ["parent"]]);
    expect(() => bindFighterRig(inverted)).toThrow(/not parent-first: child/);
  });

  it("refuses to bind a rig whose root is not one of its bones", () => {
    const full = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    expect(bindFighterRig(full).root.name).toBe(full.root.name);
    // `SkeletalRig` is a plain interface, so a rig can claim a root that is not
    // in its bone map. Binding must catch that here rather than parent the
    // hands under a bare `undefined`.
    const stranger = rigOf([["not-in-this-rig"]], "not-in-this-rig").root;
    const broken: SkeletalRig = { ...full, root: stranger };
    expect(() => bindFighterRig(broken)).toThrow(/no root/);
  });

  it("refuses to bind a rig missing either hand", () => {
    const full = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    expect(() => bindFighterRig(full)).not.toThrow();
    for (const suffix of ["L", "R"] as const) {
      const bones = new Map(full.bones);
      const hand = bones.get(`hand_${suffix}`)!;
      for (const [name, bone] of bones) {
        if (bone === hand) bones.delete(name);
      }
      const trimmed: SkeletalRig = { root: full.root, bones, boneCount: bones.size };
      expect(() => bindFighterRig(trimmed)).toThrow(new RegExp(`no ${suffix} hand`));
    }
  });
});

describe("FighterMeshGeometry surfaces", () => {
  it("refuses to finish a mesh with no surfaces to merge", () => {
    const mesh = new FighterMeshGeometry(new Map(), new Map(), 12);
    // Finishing an empty build is a bug, not an empty garment: the caller
    // expects a skinned geometry and would render nothing at all. The message
    // names the cause instead of leaking three's `geometries[0]` TypeError.
    expect(() => mesh.finish()).toThrow(/no surfaces to merge/);
  });

  it("names the mismatch when two surfaces cannot share one draw", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const { bones, positions } = bindFighterRig(rig);
    const mesh = new FighterMeshGeometry(
      new Map(bones.map((bone, index) => [bone.name, index])),
      positions,
      12,
    );
    const sphere = new SphereGeometry(1, 6, 4);
    mesh.detail({
      joint: "spine_lower", geometry: sphere, at: mesh.at("spine_lower"),
      size: [0.05, 0.05, 0.05], color: 0x8b1a1a, weave: "cloth",
    });
    // A source geometry with no normals: `mergeGeometries` needs every surface
    // to carry the same attributes, so the merge reports the mismatch.
    const bare = new BufferGeometry();
    bare.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    bare.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    mesh.detail({
      joint: "spine_lower", geometry: bare, at: mesh.at("spine_lower"),
      size: [0.05, 0.05, 0.05], color: 0x8b1a1a, weave: "cloth",
    });
    expect(() => mesh.finish()).toThrow(/incompatible attributes/);
  });

  it("builds a closed shell whose inner face is darker than its outer", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const { bones, positions } = bindFighterRig(rig);
    const mesh = new FighterMeshGeometry(
      new Map(bones.map((bone, index) => [bone.name, index])),
      positions,
      8,
    );
    // `opening` is the half-angle of the gap at the front; 0 closes the
    // garment, which is what a shell wrapping the torso does.
    const rows: ShellRow[] = [
      { center: mesh.at("spine_lower", 0, 0.0), radius: [0.15, 0.12], opening: 0, shade: 0.9 },
      { center: mesh.at("spine_lower", 0, 0.2), radius: [0.14, 0.11], opening: 0 },
    ];
    mesh.shell({ joints: ["spine_lower", "spine_lower"], rows, color: 0x8899aa });
    const geometry = mesh.finish();
    const position = geometry.getAttribute("position");
    const color = geometry.getAttribute("color");
    // 8 sides -> 17 columns, 2 rows.
    expect(position.count).toBe(17 * rows.length);
    const shadeAt = (row: number, column: number) => {
      const index = row * 17 + column;
      return color.getX(index);
    };
    const base = new Color(0x8899aa).r;
    // Outer columns carry the row's own shade (0.9 on the first row).
    expect(shadeAt(0, 0)).toBeCloseTo(base * 0.9, 5);
    // The return trip down the inside of the shell is dimmed to 35%, which is
    // what reads as cloth thickness from the front.
    expect(shadeAt(0, 8)).toBeCloseTo(base * 0.9 * 0.35, 5);
    // A row without a shade uses the full colour.
    expect(shadeAt(1, 0)).toBeCloseTo(base, 5);
  });

  it("merges a detail and a tube into one skinned, coloured geometry", () => {
    const rig = createScaledHumanoidRig(getArchetypePhysicalAttributes(PlayerArchetype.MUSA));
    const { bones, positions } = bindFighterRig(rig);
    const mesh = new FighterMeshGeometry(
      new Map(bones.map((bone, index) => [bone.name, index])),
      positions,
      12,
    );
    mesh.detail({
      joint: "spine_lower",
      geometry: new SphereGeometry(1, 8, 6),
      at: mesh.at("spine_lower", 0, 0.1),
      size: [0.05, 0.05, 0.05],
      color: 0x8b1a1a,
      weave: "cloth",
    });
    mesh.tube({
      joints: ["spine_lower", "spine_lower"],
      axis: "y",
      color: 0x8b1a1a,
      weave: "cloth",
      rings: [
        { center: mesh.at("spine_lower", 0, 0.0), radius: [0.1, 0.08], blend: 0 },
        { center: mesh.at("spine_lower", 0, 0.2), radius: [0.09, 0.07], blend: 0 },
      ],
    });
    const geometry = mesh.finish();
    // The four attributes the skinned material and shader need, and only those
    // the builder writes: a stray attribute would change the merge contract.
    expect(Object.keys(geometry.attributes).sort()).toEqual([
      "color", "normal", "position", "skinIndex", "skinWeight", "uv",
    ]);
    const position = geometry.getAttribute("position");
    expect(position.count).toBeGreaterThan(0);
    // Every per-vertex attribute has to match the position count or the draw
    // reads past the end of the shorter buffer.
    for (const name of ["color", "skinIndex", "skinWeight", "uv"]) {
      expect(geometry.getAttribute(name).count, name).toBe(position.count);
    }
    // Both parts ride the one joint they were authored against, fully weighted:
    // a stray index would skin the piece to the wrong bone and leave it behind.
    const spine = bones.findIndex((bone) => bone.name === "spine_lower");
    expect(spine).toBeGreaterThanOrEqual(0);
    for (let vertex = 0; vertex < position.count; vertex++) {
      expect(geometry.getAttribute("skinIndex").getX(vertex)).toBe(spine);
      expect(geometry.getAttribute("skinWeight").getX(vertex)).toBe(1);
    }
    // Surfaces are handed over, so a second finish cannot double the costume.
    expect(() => mesh.finish()).toThrow(/no surfaces to merge/);
  });
});
