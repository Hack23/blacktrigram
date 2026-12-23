/**
 * CombatArena3D - fight environment shared by the combat and training screens.
 *
 * Lights the fighters and places them in the rooftop dojang: an underground
 * fight club on top of a futuristic Seoul skyscraper. All dimensions are
 * physical meters, so the drawn boundary is the real edge of the fight area.
 *
 * @korean 전투경기장3D
 */

import React from "react";
import { usePrefersReducedMotion } from "../../../../hooks/usePrefersReducedMotion";
import type { TrigramStance } from "../../../../types/common";
import { KOREAN_COLORS } from "../../../../types/constants/colors";
import type { PerformanceTier } from "../../../../types/constants/performance";
import AtmosphericParticles3D from "./AtmosphericParticles3D";
import { ARENA_QUALITY } from "./rooftop/arenaQuality";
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
}

/** Key, fill and two rims: cyan from the city, red from the neon signs. */
const CyberpunkLighting: React.FC = () => (
  <>
    <hemisphereLight args={[0xcfe6ee, KOREAN_COLORS.UI_STEEL_GRAY_DARK, 1.45]} />
    <directionalLight name="key-light" position={[-4, 6, 6]} intensity={2.3} color={0xfff4e2} />
    <directionalLight name="city-rim" position={[4, 4, -5]} intensity={2} color={KOREAN_COLORS.PRIMARY_CYAN} />
    <directionalLight name="neon-rim" position={[-6, 3, -4]} intensity={1.5} color={KOREAN_COLORS.PRIMARY_RED} />
  </>
);

const LIGHTING: Readonly<Record<NonNullable<CombatArena3DProps["lighting"]>, React.ReactElement>> = {
  cyberpunk: <CyberpunkLighting />,
  traditional: (
    <>
      <ambientLight intensity={0.6} color={0xffffee} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
    </>
  ),
  neutral: (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
    </>
  ),
};

export const CombatArena3D: React.FC<CombatArena3DProps> = ({
  lighting = "cyberpunk",
  worldWidthMeters = 10,
  worldDepthMeters = worldWidthMeters,
  performanceTier = "high",
  discipline,
  activeStance,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const quality = ARENA_QUALITY[performanceTier];

  return (
    <group name="combat-arena">
      {LIGHTING[lighting]}
      <RooftopDojang3D
        worldWidth={worldWidthMeters}
        worldDepth={worldDepthMeters}
        quality={quality}
        discipline={discipline}
        activeStance={activeStance}
        reducedMotion={reducedMotion}
      />
      {quality.rainDrops > 0 && !reducedMotion && (
        <AtmosphericParticles3D count={quality.rainDrops} />
      )}
    </group>
  );
};

export default CombatArena3D;
