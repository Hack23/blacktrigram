/**
 * CombatArena3D - fight environment shared by the combat and training screens.
 *
 * Lights the fighters and places them in the rooftop dojang: an underground
 * fight club on top of a futuristic Seoul skyscraper. All dimensions are
 * physical meters, so the drawn boundary is the real edge of the fight area.
 *
 * @korean 전투경기장3D
 */

import React, { useMemo } from "react";
import { usePrefersReducedMotion } from "../../../../hooks/usePrefersReducedMotion";
import { TRIGRAM_DATA } from "../../../../systems/trigram/types";
import type { PlayerArchetype, TrigramStance } from "../../../../types/common";
import type { PerformanceTier } from "../../../../types/constants/performance";
import AtmosphericParticles3D from "./AtmosphericParticles3D";
import { ARENA_QUALITY } from "./rooftop/arenaQuality";
import { getDojangTheme, type DojangLighting } from "./rooftop/archetypeDojangThemes";
import { RooftopDojang3D } from "./rooftop/RooftopDojang3D";
import type { ArenaDiscipline } from "./rooftop/rooftopLayout";

export interface CombatArena3DProps {
  /** Lighting theme affecting ambiance and colors. Defaults to "cyberpunk" */
  readonly lighting?: "cyberpunk" | "traditional" | "neutral";
  /** Physical arena width in meters. Defaults to 10m (desktop standard) */
  readonly worldWidthMeters?: number;
  /** Physical arena depth in meters. Defaults to worldWidthMeters */
  readonly worldDepthMeters?: number;
  /** Device tier that selects the visual budget. Defaults to "high" */
  readonly performanceTier?: PerformanceTier;
  /** Current use of the dojang, shown on the billboard. Defaults to "combat" */
  readonly discipline?: ArenaDiscipline;
  /** Player stance whose floor trigram lights up */
  readonly activeStance?: TrigramStance;
  /** Opponent archetype whose bespoke dojang arena is loaded */
  readonly opponentArchetype?: PlayerArchetype;
}

/** Key, fill and two rims tuned to the opponent's dojang theme. */
const CyberpunkLighting: React.FC<{ readonly lighting: DojangLighting }> = ({ lighting }) => (
  <>
    <hemisphereLight
      args={[lighting.hemisphereSky, lighting.hemisphereGround, lighting.hemisphereIntensity]}
    />
    <directionalLight
      name="key-light"
      position={[-4, 6, 6]}
      intensity={lighting.keyIntensity}
      color={lighting.keyColor}
    />
    <directionalLight
      name="city-rim"
      position={[4, 4, -5]}
      intensity={lighting.cityRimIntensity}
      color={lighting.cityRimColor}
    />
    <directionalLight
      name="neon-rim"
      position={[-6, 3, -4]}
      intensity={lighting.neonRimIntensity}
      color={lighting.neonRimColor}
    />
  </>
);

export const CombatArena3D: React.FC<CombatArena3DProps> = ({
  lighting = "cyberpunk",
  worldWidthMeters = 10,
  worldDepthMeters = worldWidthMeters,
  performanceTier = "high",
  discipline,
  activeStance,
  opponentArchetype,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  // Weak GPUs benefit from a static environment as much as accessibility settings do.
  const freezeAmbientMotion = reducedMotion || performanceTier === "low";
  const quality = ARENA_QUALITY[performanceTier];
  const theme = useMemo(() => getDojangTheme(opponentArchetype), [opponentArchetype]);
  const stanceColor = activeStance
    ? TRIGRAM_DATA[activeStance]?.theme.primary ?? theme.signage.primaryColor
    : theme.signage.primaryColor;

  const lightingElement =
    lighting === "cyberpunk" ? (
      <CyberpunkLighting lighting={theme.lighting} />
    ) : lighting === "traditional" ? (
      <>
        <ambientLight intensity={0.6} color={0xffffee} />
        <directionalLight position={[5, 10, 5]} intensity={0.8} />
      </>
    ) : (
      <>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
      </>
    );

  return (
    <>
      {/* Fog is attached at the scene root, not the arena group, so it affects
          every fighter and prop consistently as the camera moves. The far
          plane stays beyond the skyline instead of erasing the panorama. */}
      <fog attach="fog" args={[theme.hazeColor, theme.fogNear, theme.fogFar]} />
      <group name="combat-arena">
        {lightingElement}
        {activeStance && performanceTier !== "low" && (
          <pointLight
            name="stance-fill-light"
            position={[0, 3.2, 0]}
            color={stanceColor}
            intensity={quality.wetReflections ? 0.85 : 0.35}
            distance={9}
            decay={2}
          />
        )}
        <RooftopDojang3D
          worldWidth={worldWidthMeters}
          worldDepth={worldDepthMeters}
          quality={quality}
          discipline={discipline}
          activeStance={activeStance}
          reducedMotion={freezeAmbientMotion}
          opponentArchetype={opponentArchetype}
        />
        {theme.hasRain && quality.rainDrops > 0 && !reducedMotion && (
          <AtmosphericParticles3D
            count={quality.rainDrops}
            spread={Math.max(worldWidthMeters + 18, worldDepthMeters + 12)}
          />
        )}
      </group>
    </>
  );
};
