# Fighter models

How the 3D fighter is built, dressed and lit. The fighter is **one skeleton
with three skinned layers**, all authored in the same bind space so they move
together through every pose, grounding correction and turn.

```
SkeletalPlayer3D
└── costume (SkinnedMesh, merged body + fabric atlas)   fighterCostume.ts
    ├── head (SkinnedMesh, sculpted skull + photo skin) fighterHead.ts
    └── accents (SkinnedMesh, emissive trim)            fighterAccents.ts
```

## Layers

| Layer | Module | Material | Draw calls |
| --- | --- | --- | --- |
| Body | `fighterCostume.ts` | `MeshStandardMaterial`, vertex colours × shared fabric atlas | 1 |
| Head | `fighterHead.ts` | `MeshStandardMaterial`, vertex colours × per-archetype skin | 1 |
| Accents | `fighterAccents.ts` | `MeshStandardMaterial`, emissive archetype accent | 1 |

The body is a single merged `SkinnedMesh`: torso, limbs, hands, boots,
headgear, collar and tailoring are emitted as rings/grids/details into one
`FighterMeshGeometry` and merged, so the whole wardrobe costs one draw call.
The head is separate because it carries a photographic skin; the accents are
separate because a merged material cannot carry a per-archetype glow.

## Bind space and rig

`bindFighterRig` (`fighterMeshGeometry.ts`) instantiates independent `THREE.Bone`
objects in the animation rig's bind pose and records each joint's **world**
position. Every layer then places parts with `geometry.at(joint, x, y, z)`,
which resolves a joint name to that bind-space point. Because all layers share
the same skeleton and bind space, a part added to any layer follows the same
pose.

`FighterMeshGeometry` also subdivides long authored tube segments
(`tubeRingSpacing`, `tubeRingBlendStep`) so skinning blends graduate across a
joint instead of creasing at an elbow or knee.

## Geometry budget

`FIGHTER_GEOMETRY_TIERS` is the single source of truth for resolution and cost:

| Tier | Tube sides | Head columns | Vertex budget | Triangle budget |
| --- | --- | --- | --- | --- |
| desktop | 24 | 41 | 17 500 | 29 000 |
| mobile | 12 | 25 | 8 100 | 12 400 |

Budgets count **body + head + accents**. `__tests__/fighterGeometryBudget.test.ts`
builds every archetype at both tiers and fails when a layer pushes the total
over its tier, so raising a tier's resolution without revisiting its budget is
a test failure rather than a silent cost regression.

## Accent identity

Accent colours come from the wardrobe data, not a second palette:

```ts
ARCHETYPE_ACCENT_COLORS[a] = ARCHETYPE_CLOTHING[a].themeColors.secondary;
```

The same source tints the costume's non-emissive trim, so the 3D fighter, the
selection portraits and the anatomy view agree on the archetype.

Each archetype carries its own light-carrying parts:

- **무사 (Musa)** — gold pauldron rims, diamond chest emblem, belt buckle.
- **암살자 (Amsalja)** — cyan eye slit, lit hood rim, arm/leg piping, lit soles.
- **해커 (Hacker)** — purple visor under-glow, circuit traces, ear strips, lit soles.
- **정보요원 (Jeongbo Yowon)** — blue placket line, browline glint, chest badge.
- **조직폭력배 (Jojik Pokryeokbae)** — red knuckle studs, collar spikes, belt studs, toe caps.

`getAccentEnergy` modulates the emissive strength from combat state: charged Ki
burns brighter, wounds dim, and a stunned fighter drops to an ember.

## Lifecycle

`createFighterCostume` builds all three layers; `getFighterCostumeParts` is the
single accessor used by the rest of the codebase. Keep new skinned parts flowing
through that helper so they are covered by:

- **Textures** — `useFighterAppearance` streams the fabric atlas and the face
  (accents intentionally carry no texture).
- **Injuries** — `paintFighterInjuries` repaints body and head vertex colours;
  accents are light, not flesh, so they are left alone.
- **Anatomy x-ray** — `applyFighterCostumeXray` fades body, head and accents
  together and restores the exact previous material state.
- **Disposal** — `disposeFighterCostume` releases every layer's geometry and
  material plus the skeleton.

## Tests

```
npx vitest run src/components/shared/three/models
```

- `fighterCostume.test.ts` — sleeve caps, skinning graduation, roster binding,
  sole contact, boot deformation, x-ray restore.
- `fighterAppearance.test.ts` — atlas mapping, head UV/seams, texture streaming,
  injury painting and healing.
- `fighterGeometryBudget.test.ts` — per-tier cost for every archetype.
- `fighterAccents.test.ts` — accent identity, budget, pose deformation, injury
  immunity, x-ray fade and accent energy.

---

**흑괘의 길을 걸어라** — _Walk the Path of the Black Trigram_
